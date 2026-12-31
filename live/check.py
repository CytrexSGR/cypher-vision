#!/usr/bin/env python3
"""check.py [--no-platform]: prints one JSON object, never a secret:
{"sending": bool, "receiving": bool|null, "watchable": bool|null, "note": str,
 "checks": {"key"|"encoder"|"sound"|"picture"|"platform": {"ok": bool|null, "detail": str}}}
sending: the transmission runs. receiving: data goes out to the server. watchable: the platform plays it back.
null means: cannot say."""
import json
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

LIVE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(LIVE), 'tools'))
sys.path.insert(0, LIVE)
import config  # noqa: E402
import playback_check  # noqa: E402


def check(ok, detail):
    return {'ok': ok, 'detail': detail}


def lib(command, timeout=12):
    return subprocess.run(['bash', '-c', '. "$1/lib.sh"; ' + command, 'bash', LIVE], capture_output=True, text=True, timeout=timeout)


def key(c):
    platform = c['output']['platform']
    name = 'stream_key_' + platform
    if c['output']['mode'] != 'direct':
        return check(None, 'output.mode is %s: the key is not used by these tools' % c['output']['mode'])
    if config.has_secret(name):
        mode = os.stat(config.secret_file(name)).st_mode & 0o077
        return check(not mode, 'set' if not mode else 'set, but other users may read it (mode must be 0600)')
    return check(True, 'none needed') if platform == 'custom' else check(False, 'no stream key for ' + platform)


def encoder(c):
    r = lib('pick_encoder', 50)
    name = r.stdout.strip()
    return check(bool(name), name or 'no working video encoder')


def sound(c):
    r = lib('audio_input cv-check-$$; trap audio_close EXIT; timeout 8 ffmpeg -hide_banner -nostdin "${AUDIO[@]}" -t 1 -vn -af volumedetect -f null -')
    m = re.search(r'max_volume: (-?[\d.]+|-inf) dB', r.stderr)
    if not m:
        return check(False, 'no sound arrives from the source (%s)' % c['sound']['source'])
    peak = float(m.group(1))
    return check(peak > -70, 'peak %s dB' % m.group(1) if peak > -70 else 'the source is silent')


def picture(c, active):
    if not active:
        return check(None, 'the hidden screen is not running')
    o = c['output']
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-f', 'x11grab', '-video_size', '%dx%d' % (o['width'], o['height']),
                        '-i', c['live']['display'], '-frames:v', '1', '-vf', 'scale=64:36,format=gray', '-f', 'rawvideo', '-'],
                       capture_output=True, timeout=8)
    if len(r.stdout) < 64 * 36:
        return check(False, 'the screen cannot be grabbed')
    flat = max(r.stdout) - min(r.stdout) < 8
    return check(not flat, 'the screen is one flat colour' if flat else 'a picture is there')


def platform(c, skip):
    if skip:
        return check(None, 'not asked')
    return check(*playback_check.judge(4))


def unit_active(name):
    unit = '%s-%s' % (os.environ.get('CV_UNIT_PREFIX', 'cv'), name)
    return subprocess.run(['systemctl', '--user', 'is-active', '-q', unit]).returncode == 0


def main(args):
    c = config.resolved(config.load())
    sending, screen = unit_active('send'), unit_active('screen')
    receiving = None
    if sending:
        try:
            receiving = time.time() - os.path.getmtime(os.path.join(c['paths']['data'], 'push.progress')) < 10
        except OSError:
            receiving = False
    jobs = {'key': lambda: key(c), 'encoder': lambda: encoder(c), 'sound': lambda: sound(c),
            'picture': lambda: picture(c, screen), 'platform': lambda: platform(c, '--no-platform' in args)}
    checks = {}
    with ThreadPoolExecutor(len(jobs)) as pool:
        running = {name: pool.submit(job) for name, job in jobs.items()}
        for name, future in running.items():
            try:
                checks[name] = future.result()
            except Exception as e:
                checks[name] = check(None, 'the check failed (%s)' % type(e).__name__)
    watchable = checks['platform']['ok']
    bad = ['%s: %s' % (n, v['detail']) for n, v in checks.items() if v['ok'] is False]
    if not bad and watchable is None:
        bad = [checks['platform']['detail']]
    print(json.dumps({'sending': sending, 'receiving': receiving, 'watchable': watchable,
                      'note': '; '.join(bad)[:300], 'checks': checks}))


if __name__ == '__main__':
    main(sys.argv[1:])
