#!/usr/bin/env python3
"""Clip -> input video for pose estimation: cropped around the person (bright against dark), 30 fps, at most 10 s.
  prepare.py CLIP OUT.mp4 [--start S] [--duration S] [--free --server URL]"""
import argparse, pathlib, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from common import die, need, need_module, need_program
from comfy import Comfy, add_server_argument


def ffmpeg(args, **k):
    r = subprocess.run([need_program("ffmpeg"), "-v", "error", "-threads", "4", "-y", *args], **k)
    if r.returncode:
        die("ffmpeg failed, see its message above")
    return r


def prepare(src, out, start=0.0, duration=10.0, dark=24):
    np = need_module("numpy")
    probe = subprocess.run([need_program("ffprobe"), "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(src)],
                           capture_output=True, text=True)
    if probe.returncode or not probe.stdout.strip():
        die(f"not a video: {src}")
    w, h = map(int, probe.stdout.strip().split(",")[:2])
    raw = ffmpeg(["-ss", str(start), "-t", str(duration), "-i", str(src), "-vf", "fps=3", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, h, w)
    m = (f > dark).any(0); xs = np.nonzero(m.sum(0) > 3)[0]; ys = np.nonzero(m.sum(1) > 3)[0]
    if not len(xs) or not len(ys):
        die(f"nothing brighter than {dark} in this clip, cannot find the figure")
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    ch = min(h, int((y1 - y0) * 1.08) + 8); cw = min(w, max(int((x1 - x0) * 1.08) + 8, int(ch * .6)))
    ch -= ch % 2; cw -= cw % 2
    cx = int(np.clip((x0 + x1) / 2 - cw / 2, 0, w - cw)); cy = int(np.clip((y0 + y1) / 2 - ch / 2, 0, h - ch))
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    ffmpeg(["-ss", str(start), "-t", str(duration), "-i", str(src), "-vf", f"crop={cw}:{ch}:{cx}:{cy},fps=30", "-an", "-crf", "16", str(out)])
    print(out, f"crop {cw}x{ch}+{cx}+{cy}")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("clip"); a.add_argument("out")
    a.add_argument("--start", type=float, default=0.0)
    a.add_argument("--duration", type=float, default=10.0)
    a.add_argument("--dark", type=int, default=24, help="grey value up to which a pixel counts as background")
    a.add_argument("--free", action="store_true", help="first ask the ComfyUI server to unload its models")
    add_server_argument(a)
    a = a.parse_args()
    need(a.clip, "clip")
    if a.free:
        Comfy(a.server).free()
    prepare(a.clip, a.out, a.start, a.duration, a.dark)


if __name__ == "__main__":
    main()
