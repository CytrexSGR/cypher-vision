"""Small ffmpeg helpers shared by the video tools here."""
import os, shutil, subprocess, sys


def need():
    for tool in ('ffmpeg', 'ffprobe'):
        if not shutil.which(tool):
            sys.exit(f'{tool} is not installed')


def probe(path):
    """(width, height, frames per second, seconds) of the first video stream."""
    need()
    if not os.path.isfile(path):
        sys.exit(f'no such file: {path}')
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                        'stream=width,height,r_frame_rate:format=duration', '-of', 'default=nw=1', path],
                       capture_output=True, text=True)
    v = dict(line.split('=', 1) for line in r.stdout.split())
    if r.returncode or 'width' not in v:
        sys.exit(f'not a video: {path} {r.stderr.strip()}')
    num, den = v['r_frame_rate'].split('/')
    return int(v['width']), int(v['height']), int(num) / int(den), float(v.get('duration', 0))


def gray(path, size=None, vf='', start=0, frames=None):
    """Frames as an array (n, height, width) of brightness 0..255. size = (w, h) scales first."""
    import numpy as np
    w, h = probe(path)[:2]
    chain = []
    if vf:                                                # a crop filter: crop=w:h:x:y
        chain.append(vf)
        w, h = (int(x) for x in vf.split('=')[1].split(':')[:2])
    if size:
        w, h = size
        chain.append(f'scale={w}:{h}')
    chain.append('format=gray')
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(start), '-i', path, '-vf', ','.join(chain)]
    if frames:
        cmd += ['-frames:v', str(frames)]
    r = subprocess.run(cmd + ['-f', 'rawvideo', '-'], capture_output=True)
    if r.returncode or len(r.stdout) < w * h:
        sys.exit(f'could not read frames of {path} (start {start}): {r.stderr.decode(errors="replace").strip()}')
    return np.frombuffer(r.stdout, np.uint8).reshape(-1, h, w)
