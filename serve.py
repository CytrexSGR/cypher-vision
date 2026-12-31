#!/usr/bin/env python3
"""Cypher Vision: serves the page on localhost and lists ./media as media.json."""
import json, os, subprocess, sys
from urllib.parse import urlparse, parse_qs
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
MEDIA = os.path.join(ROOT, "media")
EXT = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".webm", ".mov")

class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)
    def do_GET(self):
        if self.path.split("?")[0] == "/media.json":
            files = sorted(f for f in os.listdir(MEDIA) if f.lower().endswith(EXT)) if os.path.isdir(MEDIA) else []
            # ?welt=<name>: a world with its own folder media/<name>/ shows only that (falls back to media/ while it is empty)
            welt = parse_qs(urlparse(self.path).query).get("welt", [""])[0]
            wd = os.path.join(MEDIA, welt) if welt.isalnum() else ""
            own = sorted(f for f in os.listdir(wd) if f.lower().endswith(EXT)) if wd and os.path.isdir(wd) else []
            # a folder named *_frames is a frame sequence the page plays on the beat
            for d in sorted(os.listdir(MEDIA)) if os.path.isdir(MEDIA) else []:
                p = os.path.join(MEDIA, d)
                if d.endswith('_frames') and os.path.isdir(p):
                    fr = sorted((f for f in os.listdir(p) if f.lower().endswith(('.png', '.jpg', '.webp'))), key=lambda f: int(''.join(c for c in f if c.isdigit()) or 0))
                    if fr: files.append({"name": d, "frames": [f"{d}/{f}" for f in fr]})
            if own: files = [f"{welt}/{f}" for f in own]
            body = json.dumps(files).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
            return
        if self.path.split("?")[0] == "/tracks.json":
            d = os.path.join(ROOT, "tracks")
            body = json.dumps(sorted(f for f in os.listdir(d) if f.lower().endswith((".mp3", ".wav", ".ogg", ".flac", ".m4a"))) if os.path.isdir(d) else []).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
            return
        # marker tool (marken.html): markers per track live in docs/marken/<track>.json, so they sit in git next to the Drehbuch
        if self.path.split("?")[0] == "/marken.json":
            t = os.path.basename(parse_qs(urlparse(self.path).query).get("track", [""])[0])
            fp = os.path.join(ROOT, "docs", "marken", t + ".json")
            body = open(fp, "rb").read() if t and os.path.isfile(fp) else b"null"
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
            return
        # byte ranges: without them the browser cannot seek in clips or tracks (they jump back to 0)
        rng = self.headers.get("Range", "")
        fp = self.translate_path(self.path)
        if rng.startswith("bytes=") and os.path.isfile(fp):
            size = os.path.getsize(fp)
            a, _, b = rng[6:].split(",")[0].partition("-")
            start = int(a) if a else max(0, size - int(b))
            end = min(size - 1, int(b)) if a and b else size - 1
            if start >= size:
                self.send_response(416); self.send_header("Content-Range", f"bytes */{size}"); self.end_headers(); return
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(fp)); self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}"); self.send_header("Content-Length", str(end - start + 1))
            self.end_headers()
            with open(fp, "rb") as f:
                f.seek(start); left = end - start + 1
                while left > 0:
                    chunk = f.read(min(1 << 20, left))
                    if not chunk: break
                    try: self.wfile.write(chunk)
                    except (BrokenPipeError, ConnectionResetError): return
                    left -= len(chunk)
            return
        super().do_GET()
    # recording (src/rec.js): raw RGBA frames in, ffmpeg lays the track underneath and writes work/video/<out>.mp4
    rec = None
    def do_POST(self):
        path = self.path.split("?")[0]
        if not setup_routes.may_write(self):   # Host, Origin and token, the same as /api/setup
            self.close_connection = True
            self.send_response(403); self.send_header("Content-Length", "0"); self.end_headers(); return
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        reply = b"ok"
        if path == "/rec/start":
            if H.rec: H.rec.stdin.close(); H.rec.wait()
            o = json.loads(body)
            name = "".join(c for c in o["out"] if c.isalnum() or c in "-_.") + ".mp4"
            os.makedirs(os.path.join(ROOT, "work", "video"), exist_ok=True)
            H.out = os.path.join(ROOT, "work", "video", name)
            H.rec = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error",
                "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{int(o['w'])}x{int(o['h'])}", "-r", str(int(o["fps"])), "-i", "-",
                "-ss", f"{float(o['ss']):.4f}", "-t", f"{float(o['t']):.4f}", "-i", os.path.join(ROOT, "tracks", os.path.basename(o["track"])),
                "-vf", "vflip", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", H.out], stdin=subprocess.PIPE)
        elif path == "/marken/save":
            o = json.loads(body)
            t = os.path.basename(o["track"])
            os.makedirs(os.path.join(ROOT, "docs", "marken"), exist_ok=True)
            with open(os.path.join(ROOT, "docs", "marken", t + ".json"), "w", encoding="utf-8") as f:
                json.dump(o, f, ensure_ascii=False, indent=1)
            reply = f"docs/marken/{t}.json".encode()
        elif path == "/marken/cues":
            # the stage reports which cues its world offers for a track; marken.html offers them as choices
            o = json.loads(body); fp = os.path.join(ROOT, "docs", "marken", "cues.json")
            allc = json.load(open(fp, encoding="utf-8")) if os.path.isfile(fp) else {}
            allc[os.path.basename(o["track"])] = {"welt": o["welt"], "cues": o["cues"]}
            with open(fp, "w", encoding="utf-8") as f: json.dump(allc, f, ensure_ascii=False, indent=1)
        elif path == "/rec/frame" and H.rec:
            H.rec.stdin.write(body)
        elif path == "/rec/end" and H.rec:
            H.rec.stdin.close(); code = H.rec.wait(); H.rec = None
            reply = f"{os.path.relpath(H.out, ROOT)} (ffmpeg {code})".encode()
        else:
            self.send_response(404); self.end_headers(); return
        self.send_response(200); self.send_header("Content-Length", str(len(reply))); self.end_headers(); self.wfile.write(reply)
    def end_headers(self):
        # no browser cache: a reload always gets the current scripts and media list
        self.send_header("Cache-Control", "no-store"); self.send_header("Accept-Ranges", "bytes")
        super().end_headers()
    def log_message(self, *a): pass

# frames come over a websocket on port+1: one fetch per 8 MB frame made Chrome's renderer grow by 16 MB a frame until it died
def frames(ws):
    for msg in ws:
        if isinstance(msg, bytes) and H.rec:
            H.rec.stdin.write(msg)
        ws.send("k")

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8737
sys.path.insert(0, os.path.join(ROOT, "tools")); import setup_routes; setup_routes.install(H, studio=True)   # /setup and /stage
import threading
from websockets.sync.server import serve as ws_serve
def stranger(ws, request):   # a socket cannot send headers of its own: the token comes in the address
    token = parse_qs(urlparse(request.path).query).get("token", [""])[0]
    if not setup_routes.own_page(request.headers, port, token, host_port=port + 1):
        return ws.respond(403, "not our page\n")
threading.Thread(target=lambda: ws_serve(frames, "127.0.0.1", port + 1, max_size=None, process_request=stranger).serve_forever(), daemon=True).start()
print(f"Cypher Vision: http://localhost:{port}   settings: http://localhost:{port}/setup")
ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
