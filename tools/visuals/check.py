#!/usr/bin/env python3
"""Numbers for what hurts in a background video: flashes, flicker and hard jumps, loop seam included.

  check.py clip.mp4 [more.mp4 ...]                one JSON line per file
  check.py clip.mp4 --map map.png --start 5       picture of where it flickers
  check.py clip.mp4 --strip jump.png              the four frames around the biggest jump"""
import argparse, json, subprocess, sys
from video import gray, probe

try:
    import numpy as np
    from PIL import Image
except ImportError as e:
    sys.exit(f'check.py needs numpy and pillow (missing: {e.name})')


def flashes(path, fps):
    """Largest step of mean brightness and most steps > 20 within one second, across the loop seam."""
    m = gray(path, size=(160, 90)).mean((1, 2))
    second = round(fps)
    steps = np.abs(np.diff(np.concatenate([m, m[:second]])))
    big = steps > 20
    most = max(int(big[i:i + second].sum()) for i in range(max(1, len(big) - second + 1)))
    return round(float(steps.max()), 1), most


def second_difference(a):
    """How far each frame is from the middle of its neighbours: high for flicker, low for smooth motion."""
    a = a.astype(np.float32)
    if len(a) < 3:
        sys.exit('flicker needs at least 3 frames')
    return np.abs(a[1:-1] - (a[:-2] + a[2:]) / 2)


def jumps(path):
    """(frame before the biggest jump, its size, median step, steps more than 3 medians)."""
    d = np.abs(np.diff(gray(path, size=(480, 270)).astype(float), axis=0)).mean((1, 2))
    if not len(d):
        sys.exit(f'only one frame in {path}')
    i, med = int(d.argmax()), float(np.median(d))
    return i, round(float(d[i]), 1), round(med, 1), int((d > 3 * med).sum())


def check(path, start=0, frames=90, crop=None):
    fps = probe(path)[2]
    step, per_second = flashes(path, fps)
    d = second_difference(gray(path, vf=f'crop={crop}' if crop else '', start=start, frames=frames))
    at, size, median, outliers = jumps(path)
    return dict(file=path.rsplit('/', 1)[-1], brightness_step=step, flashes_in_worst_second=per_second,
                flicker=round(float(d.mean()), 3), flicker_area_percent=round(float((d > 12).mean() * 100), 3),
                biggest_jump_frame=at, biggest_jump=size, median_step=median, jumps_over_3x_median=outliers)


def flicker_map(path, out, start=0):
    a = gray(path, start=start, frames=30)
    d = second_difference(a).mean(0)
    both = np.hstack([a[len(a) // 2], np.clip(d * 8, 0, 255).astype(np.uint8)])
    Image.fromarray(both[::2, ::2]).save(out)


def strip(path, out):
    i = jumps(path)[0]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vf',
                    f"select='between(n,{max(0, i - 1)},{i + 2})',scale=480:270,tile=4x1", '-frames:v', '1', out], check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('videos', nargs='+')
    p.add_argument('--start', type=float, default=0, help='second where the flicker measurement starts')
    p.add_argument('--frames', type=int, default=90, help='frames for the flicker number')
    p.add_argument('--crop', metavar='W:H:X:Y', help='measure flicker in this part only')
    p.add_argument('--map', metavar='PNG', help='flicker map of the first video (30 frames from --start)')
    p.add_argument('--strip', metavar='PNG', help='frames around the biggest jump of the first video')
    a = p.parse_args()
    for v in a.videos:
        print(json.dumps(check(v, a.start, a.frames, a.crop)))
    if a.map:
        flicker_map(a.videos[0], a.map, a.start)
    if a.strip:
        strip(a.videos[0], a.strip)


if __name__ == '__main__':
    main()
