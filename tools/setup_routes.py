"""Routes of the setup page (/setup, /api/setup/*) and of the stage address (/stage). install(Handler) hooks them into a server.
Rules: answer only to our own address (Host), write only with our Origin and the token of a loaded page, never send a secret
back, never put user input into a shell. The configuration is docs/CONFIG.md."""
import copy, ipaddress, json, os, re, secrets, shutil, subprocess, sys, urllib.parse, urllib.request

import config
from obs_link import Obs, ObsError

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = secrets.token_urlsafe(32)
WORLDS = ("insel", "hoehle", "unterwasser", "visual", "halle", "dach")
PLATFORMS = ("twitch", "youtube", "custom")
SECRETS = config.SECRETS
CROWD = {"none": "aus", "few": "wenig", "normal": "normal", "full": "voll"}
STATIC = {"/setup": ("index.html", "text/html"), "/setup/setup.css": ("setup.css", "text/css"), "/setup/setup.js": ("setup.js", "text/javascript")}
CSP = "default-src 'self'; media-src 'self' blob:; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
TRACKS = (".mp3", ".wav", ".ogg", ".flac", ".m4a")

class Refuse(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message

def live_dir():
    return os.environ.get("CYPHER_VISION_LIVE_DIR") or os.path.join(ROOT, "live")

def live_script(name):
    p = os.path.join(live_dir(), name)
    return p if os.path.isfile(p) and os.access(p, os.X_OK) else None

def tracks():
    d = os.path.join(ROOT, "tracks")
    return sorted(f for f in os.listdir(d) if f.lower().endswith(TRACKS)) if os.path.isdir(d) else []

def settings():
    """(configuration, problem): a file we must not overwrite gives the defaults and says why"""
    try:
        written = config.read_file()
        c = config.load()
    except config.ConfigError:
        return copy.deepcopy(config.DEFAULTS), "broken"
    v = written.get("version", 1)
    if not isinstance(v, int) or v > config.DEFAULTS["version"]:
        return copy.deepcopy(config.DEFAULTS), "newer"
    return c, ""

FRIENDLY = (("secret stream_key_", "stream key"), ("output.channel", "channel name"), ("output.server", "server address"),
            ("sound.input", "a music file"), ("secret obs_password", None))   # an OBS without password is fine

def missing():
    """config.check() in the words of the page"""
    try:
        problems = config.check()
    except config.ConfigError:
        return []
    out = []
    for p in problems:
        word = next((w for start, w in FRIENDLY if p.startswith(start)), p)
        if word:
            out.append(word)
    return out

# ------------------------------------------------------------------ what the page may write
def _need(ok, message):
    if not ok:
        raise Refuse(400, message)

def _one_of(*values):
    return lambda v: (_need(v in values, "Please pick one of the offered choices."), v)[1]

def _int(lo, hi):
    return lambda v: (_need(type(v) is int and lo <= v <= hi, f"Please use a whole number from {lo} to {hi}."), v)[1]

def _bool(v):
    _need(type(v) is bool, "Please use on or off."); return v

def _text(pattern, message):
    return lambda v: (_need(isinstance(v, str) and re.fullmatch(pattern, v), message), v)[1]

_host = _text(r"[A-Za-z0-9_:][A-Za-z0-9._:-]{0,119}", "Use a computer name or address like 127.0.0.1.")   # never starts with "-"

def _private(host):
    if host == "localhost" or host.endswith(".local"):
        return True
    try:
        ip = ipaddress.ip_address(host)
    except ValueError:
        return False
    return ip.is_loopback or ip.is_private

def _studio_url(v):
    u = urllib.parse.urlsplit(v if isinstance(v, str) else "")
    try:
        ok = u.scheme == "http" and u.port and not u.username and not u.query and u.path in ("", "/") and _private(u.hostname or "")
    except ValueError:
        ok = False
    _need(ok, "The studio address looks like http://127.0.0.1:47300 (this computer or your own network).")
    return v.rstrip("/")

def _server(v):
    _need(isinstance(v, str) and (v == "" or re.fullmatch(r"rtmps?://[A-Za-z0-9.-]{1,200}(:\d{1,5})?(/[A-Za-z0-9._~/-]{0,200})?", v)),
          "The server address starts with rtmp:// or rtmps://, without name, password or key. The key has its own field.")
    return v

def _browser(v):
    ok = v == "" or isinstance(v, str) and v.startswith("/") and v.isprintable() and re.fullmatch(
        r"(google-chrome|chromium|chrome|brave|microsoft-edge)[a-z-]*", os.path.basename(v)) and os.access(v, os.X_OK)
    _need(ok, "Give the full path of a Chrome or Chromium program, or leave it empty.")
    return v

def _existing(v):
    ok = v == "" or isinstance(v, str) and len(v) < 400 and v.isprintable() and os.path.isdir(os.path.expanduser(v)) \
        and os.path.expanduser(v).startswith("/")
    _need(ok, "That folder does not exist. Give the full folder, or leave it empty.")
    return v

def _folder(v):
    _need(isinstance(v, str) and len(v) < 400 and v.isprintable(), "That is not a folder name.")
    if not v:
        return v
    p = os.path.expanduser(v)
    _need(p.startswith("/") and ".." not in p.split("/"), "Give the full folder, like /home/you/Videos or ~/Videos.")
    real, own = os.path.realpath(p), os.path.realpath(os.path.dirname(config.config_file()))
    _need(real != own and not real.startswith(own + os.sep), "That folder holds your settings. Choose another one.")
    q = real
    while not os.path.exists(q):
        q = os.path.dirname(q)
    _need(os.path.isdir(q) and os.access(q, os.W_OK | os.X_OK), "Nothing can be written there. Choose a folder of your own.")
    return v

def _captions(v):
    short = lambda x, n: isinstance(x, str) and len(x) <= n and x.isprintable()
    _need(isinstance(v, dict) and set(v) <= {"title", "place", "lines"}, "Unknown setting.")
    _need(short(v.get("title", ""), 80) and short(v.get("place", ""), 80), "Please keep title and place to 80 characters.")
    lines = v.get("lines", [])
    _need(isinstance(lines, list) and len(lines) <= 4 and all(short(x, 140) for x in lines), "Up to four lines, each up to 140 characters.")
    return v

RULES = {
    "stage": {"world": _one_of(*WORLDS), "effects": _one_of("calm", "normal", "off"), "show_code": _bool, "show_titles": _bool, "port": _int(1024, 65534),
              "crowd": _one_of(*CROWD), "captions": _captions},
    "sound": {"source": _one_of("studio", "input", "file"), "studio_url": _studio_url,
              "input": _text(r"[^\x00-\x1f]{0,400}", "That input name is too long."),
              "ports": _text(r"[\w .()-]{1,80}:[\w .()-]{1,80}(,[\w .()-]{1,80}:[\w .()-]{1,80}){0,7}", "Two ports like name:left,name:right.")},
    "output": {"mode": _one_of("off", "obs", "direct"), "platform": _one_of(*PLATFORMS), "server": _server,
               "channel": _text(r"[A-Za-z0-9_.@-]{0,64}", "The channel name is the last part of your channel’s web address: letters, numbers, _ . - @"),
               "width": _int(320, 3840), "height": _int(180, 2160), "fps": _int(10, 60), "video_kbit": _int(500, 20000)},
    "obs": {"enabled": _bool, "host": _host, "port": _int(1, 65535), "scene": _text(r"[^\x00-\x1f]{0,200}", "That scene name is too long.")},
    "record": {"enabled": _bool, "folder": _folder, "segment_min": _int(1, 600)},
    "setup": {"done": _bool},
    "paths": {k: _existing for k in ("data", "media", "world_media", "dj", "reference")},
    "live": {"display": _text(r":\d{1,4}", "A screen number looks like :99."), "browser": _browser},
    "probe": {"host": lambda v: v if v == "" else _host(v)},
}

def change(patch):
    problem = settings()[1]
    if problem:
        raise Refuse(409, "Your settings file was made by a newer Cypher Vision. Update this one; nothing was changed." if problem == "newer"
                     else "The settings file is broken. Press “Start over” first; the old file is kept.")
    _need(isinstance(patch, dict), "Nothing to save.")
    good = []   # all values are checked before the first one is written
    for section, values in patch.items():
        _need(section in RULES and isinstance(values, dict), "Unknown setting.")
        for key, value in values.items():
            _need(key in RULES[section], "Unknown setting.")
            good.append((section + "." + key, RULES[section][key](value)))
    for path, value in good:
        config.set_value(path, value)

def set_secret(name, value):
    _need(name in SECRETS, "Unknown secret.")
    if value is None:
        return config.delete_secret(name)
    what = "password" if name == "obs_password" else "stream key"
    bad = f"That does not look like a {what}. Copy it again, without spaces."
    _need(isinstance(value, str) and len(value) <= 512 and value.isprintable(), bad)
    try:
        config.set_secret(name, value)
    except config.ConfigError:
        raise Refuse(400, bad) from None

def secret(name):
    """only for our own use (OBS) and to strike it from answers"""
    try:
        with open(config.secret_file(name), encoding="utf-8") as f:
            return f.read().strip()
    except OSError:
        return ""

# ------------------------------------------------------------------ what the page may ask
ASKED = None   # cypher-vision --studio: this address and no other

def studio(c):
    """the running cypher-dj: the configured address first, then its usual one"""
    for url in (ASKED,) if ASKED else (c["sound"]["studio_url"], os.environ.get("CYPHER_VISION_STUDIO_FALLBACK", "http://127.0.0.1:47300")):
        try:
            u = json.load(urllib.request.urlopen(_studio_url(url).replace("//localhost", "//127.0.0.1") + "/lage", timeout=1))["uhr"]
            return {"found": True, "url": url, "beat": u["beat"], "bpm": u["bpm"]}
        except (Exception, Refuse):
            pass
    return {"found": False}

def record_info(c):
    folder = p = config.resolved(c)["record"]["folder"]
    while not os.path.exists(p):
        p = os.path.dirname(p) or "/"
    free = shutil.disk_usage(p).free
    per_hour = (c["output"]["video_kbit"] + c["output"]["audio_kbit"]) * 1000 / 8 * 3600
    return {"folder": folder, "exists": os.path.isdir(folder), "free_bytes": free, "hours": round(free / per_hour, 1)}

def obs_client(c):
    o = c["obs"]
    return Obs(_host(o["host"]), _int(1, 65535)(o["port"]), secret("obs_password"))

def status(c):
    """three different things: we send, the platform receives, viewers can watch. Only the last one is "live"."""
    r = {"installed": bool(live_script("check.sh")), "mode": c["output"]["mode"], "sending": None, "receiving": None, "watchable": None, "note": "", "obs": None}
    if r["installed"]:
        try:
            out = subprocess.run([live_script("check.sh")], capture_output=True, text=True, timeout=40, stdin=subprocess.DEVNULL).stdout
            d = json.loads(out)
            for k in ("sending", "receiving", "watchable"):
                r[k] = d[k] if isinstance(d.get(k), bool) else None
            r["note"] = str(d.get("note") or "")[:300]
        except (OSError, ValueError, AttributeError, subprocess.TimeoutExpired):
            r["note"] = "The check did not answer. Run live/check.sh in a terminal to see why."
    if c["output"]["mode"] == "obs" and c["obs"]["enabled"]:
        try:
            with obs_client(c) as o:
                r["obs"] = o.state()
            r["sending"] = r["obs"]["streaming"]
        except (ObsError, Refuse) as e:
            r["sending"], r["note"] = None, str(getattr(e, "message", e))
    r["live"] = r["watchable"] is True
    return r

def direct(c, action):
    _need(action in ("start", "stop"), "Unknown action.")
    script = live_script(action + ".sh")
    if not script:
        raise Refuse(409, "The direct sender is not installed (live/ is missing). Choose OBS, or add the live tools.")
    if action == "start":
        if c["output"]["mode"] != "direct":
            raise Refuse(409, "Choose “Send directly” first.")
        lacking = missing()
        if lacking:
            raise Refuse(409, "Still missing: " + ", ".join(lacking) + ".")
    p = subprocess.Popen([script], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    try:
        code = p.wait(timeout=8)
    except subprocess.TimeoutExpired:
        return   # a sender that stays up is a sender that started
    if code:
        raise Refuse(502, f"Did not {action}. Run live/{action}.sh in a terminal to see why.")

def obs_action(c, body, address):
    action = body.get("action")
    _need(action in ("test", "add", "stream_start", "stream_stop", "record_start", "record_stop"), "Unknown action.")
    try:
        with obs_client(c) as o:
            if action == "add":
                state = o.state()
                _need(body.get("scene") in state["scenes"], "That scene is not in OBS any more. Press “Test connection” again.")
                out = c["output"]
                o.add_stage(body["scene"], address, out["width"], out["height"], out["fps"])
                change({"obs": {"scene": body["scene"]}})
            elif action != "test":
                o.ask({"stream_start": "StartStream", "stream_stop": "StopStream", "record_start": "StartRecord", "record_stop": "StopRecord"}[action])
            return o.state()
    except ObsError as e:
        raise Refuse(502, str(e)) from None

def state(address):
    c, problem = settings()
    return {"config": c, "broken": problem == "broken", "newer": problem == "newer",
            "first_visit": not (c.get("setup") or {}).get("done"),
            "secrets": {n: config.has_secret(n) for n in SECRETS}, "missing": [] if problem else missing(),
            "tracks": tracks(), "tracks_dir": os.path.join(ROOT, "tracks"), "worlds": list(WORLDS), "stage_url": address, "live_installed": bool(live_script("start.sh"))}

def stage_query(query):
    """the stage as configured; ?preview=1 takes unsaved choices from the query and fakes the programme"""
    c, _ = settings()
    q = dict(urllib.parse.parse_qsl(query))
    s, snd, preview = c["stage"], c["sound"], q.get("preview") == "1"
    pick = lambda k, saved, allowed: q[k] if preview and q.get(k) in allowed else saved
    world = pick("welt", s["world"], WORLDS)
    source = pick("source", snd["source"], ("studio", "input", "file"))
    out = {"welt": world, "fx": pick("fx", s["effects"], ("calm", "normal", "off")),
           "gaeste": CROWD[pick("crowd", s["crowd"], tuple(CROWD))]}
    if pick("code", "1" if s["show_code"] else "0", ("0", "1")) == "0":
        out["code"] = "0"
    if pick("titles", "1" if s["show_titles"] else "0", ("0", "1")) == "0":
        out["titles"] = "0"
    if source == "studio":
        out["stream"] = "1"
        if preview:
            out["sim"] = "1"
    else:
        out["ui"] = "0"
        if not preview and source == "input" and snd["input"]:
            out["input"] = snd["input"]
        if not preview and source == "file" and os.path.basename(snd["input"]) in tracks():
            out["track"] = os.path.basename(snd["input"])
    return urllib.parse.urlencode(out)

# ------------------------------------------------------------------ the server side
def _redact(text):
    for n in SECRETS:
        v = secret(n)
        if len(v) >= 4:
            text = text.replace(json.dumps(v)[1:-1], "•••").replace(v, "•••")
    return text

def _send(h, status, body=b"", kind="application/json", extra=()):
    h.send_response(status)
    for k, v in (("Content-Type", kind + "; charset=utf-8"), ("Content-Length", str(len(body))), ("X-Content-Type-Options", "nosniff"),
                 ("Referrer-Policy", "no-referrer"), *extra):
        h.send_header(k, v)
    h.end_headers()
    if h.command != "HEAD":
        h.wfile.write(body)

def _json(h, data, status=200):
    _send(h, status, _redact(json.dumps(data)).encode())

def _names(h):
    port = h.server.server_address[1]
    return {f"127.0.0.1:{port}", f"localhost:{port}"}

def _address(h):
    return f"http://127.0.0.1:{h.server.server_address[1]}/stage"

def _get(h, path, query, studio_too):
    if path in STATIC:
        name, kind = STATIC[path]
        with open(os.path.join(ROOT, "setup", name), "rb") as f:
            body = f.read()
        if name == "index.html":
            body = body.replace(b"__SETUP_TOKEN__", TOKEN.encode())
        return _send(h, 200, body, kind, (("Content-Security-Policy", CSP), ("X-Frame-Options", "DENY")))
    if path == "/api/setup/token":   # for our other pages (recording, markers); another site cannot read the answer
        return _json(h, {"token": TOKEN})
    if path == "/captions":
        return _json(h, config.captions())
    if path == "/stage":
        return _send(h, 302, extra=(("Location", "/index.html?" + stage_query(query)),))
    if path == "/api/setup/state":
        return _json(h, state(_address(h)))
    c, _ = settings()
    if path == "/api/setup/studio":
        return _json(h, dict(studio(c), fixed=bool(ASKED)))
    if path == "/api/setup/status":
        return _json(h, status(c))
    if path == "/api/setup/record":
        return _json(h, record_info(c))
    if studio_too and path in ("/takt", "/stand"):
        s = studio(c)
        if not s["found"]:
            return _json(h, {}, 503)
        if path == "/takt":
            return _json(h, {"beat": s["beat"], "bpm": s["bpm"]})
        bar = s["beat"] / 4 + 1   # no day programme here: one endless chapter, without texts of its own
        return _json(h, {"kapitel": {"id": "live", "name": "", "stil": "", "tonart": "", "bpm": s["bpm"], "welt": c["stage"]["world"],
                                     "start": 1, "takte": 1000000}, "kapitel_takt": bar - 1, "art": "lauf", "kick": True, "an": [], "label": ""})
    if studio_too and path in ("/pegel", "/muster", "/schritte"):
        import stream_server as s
        return _json(h, s.pegel() if path == "/pegel" else s.muster() if path == "/muster" else s.studio("schritte", 1.2) or {})
    _send(h, 404, b"{}")

def own_page(headers, port, token, host_port=None):
    """a write from a page of ours: asked under our address (Host), sent by our page (Origin), with the token it was given.
    host_port: a second listener of the same server (the frame socket of serve.py); the page stays on port."""
    names = lambda p: {f"127.0.0.1:{p}", f"localhost:{p}"}
    return headers.get("Host", "") in names(host_port or port) and headers.get("Origin", "") in {"http://" + n for n in names(port)} \
        and secrets.compare_digest((token or "").encode(), TOKEN.encode())

def may_write(h):
    return own_page(h.headers, h.server.server_address[1], h.headers.get("X-Setup-Token", ""))

def _post(h, path):
    if not may_write(h):
        raise Refuse(403, "This page is out of date. Reload it.")
    if h.headers.get("Content-Type", "").split(";")[0] != "application/json":
        raise Refuse(415, "Unexpected request.")
    n = int(h.headers.get("Content-Length") or 0)
    _need(0 <= n <= 20000, "That is too much text.")
    try:
        body = json.loads(h.rfile.read(n) or b"{}")
    except ValueError:
        raise Refuse(400, "Unexpected request.") from None
    _need(isinstance(body, dict), "Unexpected request.")
    what = path[len("/api/setup/"):]
    if what == "config":
        change(body.get("patch"))
    elif what == "secret":
        set_secret(body.get("name"), body.get("value"))
    elif what == "reset":
        if settings()[1] != "broken":
            raise Refuse(409, "The settings file is fine.")
        os.replace(config.config_file(), config.config_file() + ".broken")
    elif what == "direct":
        direct(settings()[0], body.get("action"))
    elif what == "obs":
        return _json(h, obs_action(settings()[0], body, _address(h)))
    else:
        raise Refuse(404, "Unknown request.")
    _json(h, state(_address(h)))

def install(cls, studio=False, asked=None):
    """hook the routes into a handler class; studio=True also gives the stage the studio's clock (stream_server.py has its own).
    asked: a studio address given on the command line, used instead of the configured one"""
    global ASKED
    ASKED = asked.rstrip("/") if asked else None
    get, post = cls.do_GET, getattr(cls, "do_POST", None)
    ours = lambda p: p in STATIC or p in ("/stage", "/captions") or p.startswith(("/api/setup/", "/setup/")) or studio and p in ("/takt", "/stand", "/pegel", "/muster", "/schritte")

    def run(h, f, *a):
        try:
            if h.headers.get("Host", "") not in _names(h):
                raise Refuse(403, "Open this page as http://127.0.0.1 on this computer.")
            f(h, *a)
        except Refuse as e:
            h.close_connection = True
            _json(h, {"error": e.message}, e.status)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:   # the kind of error only: its text could carry a secret
            print(f"setup: {h.command} {h.path.split('?')[0]}: {type(e).__name__}", file=sys.stderr)
            _json(h, {"error": "That did not work. Look at the terminal of the server."}, 500)

    def do_GET(h):
        u = urllib.parse.urlsplit(h.path)
        p = u.path.rstrip("/") or "/"
        return run(h, _get, p, u.query, studio) if ours(p) else get(h)

    def do_POST(h):
        p = urllib.parse.urlsplit(h.path).path
        if p.startswith("/api/setup/"):
            return run(h, _post, p)
        return post(h) if post else h.send_error(501)

    cls.do_GET, cls.do_POST = do_GET, do_POST
