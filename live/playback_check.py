#!/usr/bin/env python3
"""playback_check.py [--seconds N] [--likeness]: is the broadcast watchable? Fetches what the platform gives back to a viewer.

Exit 0: it plays (picture and sound arrived). 1: it does not. 2: cannot judge (no channel, no network, yt-dlp missing).
Prints one JSON line {"watchable": true|false|null, "note": "..."}. $CV_PLAYBACK_URL overrides the address.
With --likeness and paths.reference set (a folder of .wav recordings of the sound source) it also says, second by second,
how alike the returned sound is; that never changes the exit code."""
import argparse
import glob
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import config  # noqa: E402

RATE = 48000
NETWORK = ('name resolution', 'network is unreachable', 'timed out', 'connection refused', 'connection reset', 'getaddrinfo')


class Unknown(Exception):
    pass


class NotPlaying(Exception):
    pass


def page_url(c):
    if os.environ.get('CV_PLAYBACK_URL'):
        return os.environ['CV_PLAYBACK_URL']
    platform, channel = c['output']['platform'], c['output']['channel']
    if not channel:
        raise Unknown('no channel name set (output.channel)')
    if '://' in channel:
        return channel
    if platform == 'twitch':
        return 'https://www.twitch.tv/' + channel
    if platform == 'youtube':
        return 'https://www.youtube.com/@%s/live' % channel.lstrip('@')
    raise Unknown('set output.channel to the address viewers play')


def media_url(url):
    if not any(h in url for h in ('twitch.tv/', 'youtube.com/')):
        return url
    try:
        r = subprocess.run(['yt-dlp', '-q', '--no-warnings', '-g', '-f', 'best', url], capture_output=True, text=True, timeout=8)
    except FileNotFoundError:
        raise Unknown('yt-dlp is not installed')
    except subprocess.TimeoutExpired:
        raise Unknown('the platform did not answer in time')
    if r.returncode or not r.stdout.strip():
        last = (r.stderr.strip().splitlines() or ['no stream address'])[-1][:200]
        if any(w in last.lower() for w in NETWORK):
            raise Unknown(last)
        raise NotPlaying(last)
    return r.stdout.split()[0]


def fetch(url, seconds):
    """raw mono sound of the first <seconds>; one video frame must be there too"""
    try:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', url,
                            '-map', '0:a:0', '-t', str(seconds), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', 'pipe:1',
                            '-map', '0:v:0', '-frames:v', '1', '-f', 'null', '-'], capture_output=True, timeout=seconds + 6)
    except FileNotFoundError:
        raise Unknown('ffmpeg is not installed')
    except subprocess.TimeoutExpired:
        raise NotPlaying('no %d seconds of picture and sound in %d seconds' % (seconds, seconds + 6))
    if r.returncode or len(r.stdout) < seconds * RATE * 4 // 2:
        raise NotPlaying('the stream cannot be played: ' + ((r.stderr.decode(errors='replace').strip().splitlines() or ['too short'])[-1][-160:]))
    return r.stdout


def likeness(raw, folder):
    """Finds the returned sound in the newest recording of the source, then compares second by second."""
    import numpy as np
    files = glob.glob(os.path.join(folder, '*.wav'))
    if not files:
        return 'no recording to compare with'
    newest = max(files, key=os.path.getmtime)
    ref = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-ignore_length', '1', '-sseof', '-150', '-i', newest,
                          '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, timeout=60).stdout
    x, y = np.frombuffer(raw, np.float32).astype(float), np.frombuffer(ref[:len(ref) // 4 * 4], np.float32).astype(float)
    if len(y) <= len(x):
        return 'the recording is too short'
    n = 1 << int(np.ceil(np.log2(len(y) + len(x))))
    at = int(np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n)), n)[:len(y) - len(x)].argmax())
    out, width, size = [], 2400, 1 << 18
    for t in range(len(x) // RATE):
        s = x[t * RATE:(t + 1) * RATE]
        z = y[max(0, at + t * RATE - width):at + t * RATE + RATE + width]
        i = int(np.fft.irfft(np.fft.rfft(z, size) * np.conj(np.fft.rfft(s, size)), size)[:2 * width + 1].argmax())
        q = z[i:i + len(s)]
        s = s[:len(q)]
        out.append('%d:%.2f' % (i - width, np.dot(q, s) / (np.linalg.norm(q) * np.linalg.norm(s) + 1e-9)))
    return 'delay jitter in samples and likeness per second: ' + ' '.join(out)


def judge(seconds, compare=False):
    """(True|False|None, note)"""
    try:
        c = config.resolved(config.load())
        raw = fetch(media_url(page_url(c)), seconds)
    except Unknown as e:
        return None, str(e)
    except NotPlaying as e:
        return False, str(e)
    note = 'picture and sound arrive'
    if compare and c['paths']['reference']:
        try:
            note += '; ' + likeness(raw, c['paths']['reference'])
        except Exception as e:
            note += '; no comparison (%s)' % type(e).__name__
    return True, note


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--seconds', type=int, default=6)
    ap.add_argument('--likeness', action='store_true')
    args = ap.parse_args()
    ok, note = judge(args.seconds, args.likeness)
    print(json.dumps({'watchable': ok, 'note': note}))
    return {True: 0, False: 1, None: 2}[ok]


if __name__ == '__main__':
    sys.exit(main())
