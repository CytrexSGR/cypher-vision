#!/usr/bin/env python3
"""Contact sheet: one row per clip (or picture), evenly spread frames, the file name on the row.

  sheet.py out.jpg a.mp4 b.mp4 ... [--frames 5] [--cell 320x180]"""
import argparse, os, subprocess, sys
from video import probe

try:
    from PIL import Image, ImageDraw
except ImportError:
    sys.exit('sheet.py needs pillow')


def sheet(clips, out, frames=5, cell=(320, 180)):
    w, h = cell
    im = Image.new('RGB', (w * frames, h * len(clips)))
    for row, clip in enumerate(clips):
        d = probe(clip)[3]                                # 0 for a still picture
        for i in range(frames if d else 1):
            seek = ['-ss', f'{(i + 0.1) * d / frames:.2f}'] if d else []
            raw = subprocess.run(['ffmpeg', '-v', 'error', *seek, '-i', clip, '-frames:v', '1',
                                  '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                                 capture_output=True).stdout
            if len(raw) == w * h * 3:
                im.paste(Image.frombytes('RGB', cell, raw), (w * i, h * row))
        ImageDraw.Draw(im).text((4, h * row + 4), os.path.splitext(os.path.basename(clip))[0], fill=(255, 255, 0))
    im.save(out, quality=85)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('out')
    p.add_argument('clips', nargs='+')
    p.add_argument('--frames', type=int, default=5)
    p.add_argument('--cell', default='320x180')
    a = p.parse_args()
    sheet(a.clips, a.out, a.frames, tuple(int(x) for x in a.cell.split('x')))


if __name__ == '__main__':
    main()
