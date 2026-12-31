#!/usr/bin/env python3
"""Turn a clip into a small silent loop for a video wall: fixed size and rate, a key frame every 15
frames (so a player can seek on the beat), and the seam hidden by a crossfade.

  loop.py in.mp4 out.mp4 [--size 1280x720] [--fps 24] [--blend 0.5]"""
import argparse, subprocess, sys
from video import probe


def loop(src, dst, size=(1280, 720), fps=24, blend=0.5):
    d = probe(src)[3]
    if d <= 2 * blend:
        sys.exit(f'{src} is {d:.2f} s long, a blend of {blend} s needs more than {2 * blend} s')
    w, h = size
    graph = (f'[0:v]scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h},fps={fps},'
             f'format=yuv420p,split[a][b];[a]trim=start={blend},setpts=PTS-STARTPTS[m];'
             f'[b]trim=end={blend},setpts=PTS-STARTPTS[k];'
             f'[m][k]xfade=transition=fade:duration={blend}:offset={d - 2 * blend:.3f}[v]')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-filter_complex', graph, '-map', '[v]', '-an',
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-g', '15', '-keyint_min', '15',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst], check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('src')
    p.add_argument('dst')
    p.add_argument('--size', default='1280x720')
    p.add_argument('--fps', type=int, default=24)
    p.add_argument('--blend', type=float, default=0.5)
    a = p.parse_args()
    loop(a.src, a.dst, tuple(int(x) for x in a.size.split('x')), a.fps, a.blend)


if __name__ == '__main__':
    main()
