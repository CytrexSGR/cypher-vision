#!/usr/bin/env python3
"""Checks a dance file and draws a film strip per loop (front | side view, one tile per step of the loop).
  check.py FILE.json [--out DIR] [--name LOOP ...] [--tiles 16] [--video CLIP --beats t0,t1,...,t8]
Exit code 1 if shoulders, chest or head do not face the way the hips do, or if the seam jumps."""
import argparse, io, json, pathlib, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from common import die, need, need_module, need_program

need_module("numpy")
need_module("scipy")
need_module("PIL", "pillow")
import numpy as np
from PIL import Image, ImageDraw
from skeleton import PARENT, fk, load_loops, seam

MAX_SEAM = 2.0          # seam jump against the mean step of the loop


def facing(P, R):
    """(shoulder line against hip line, chest forward against hips forward, same for the head): medians of the cosine"""
    h = P[:, 11] - P[:, 14]; s = P[:, 5] - P[:, 8]
    cos = np.sum(h * s, 1) / np.linalg.norm(h, axis=1) / np.linalg.norm(s, axis=1)
    z = [float(np.median(np.sum(R[b][:, :, 2] * R[0][:, :, 2], 1))) for b in (2, 4)]
    return float(np.median(cos)), z[0], z[1]


def figure(d, P, R, i, ox, oy, axis, m=150):
    at = lambda p: (ox + p[axis] * m, oy - p[1] * m)
    d.line([(ox - 80, oy), (ox + 80, oy)], fill=(90, 90, 90))
    for b, p in enumerate(PARENT):
        if p < 0:
            continue
        col = (255, 120, 80) if b in (5, 6, 7, 11, 12, 13) else (90, 180, 255) if b in (8, 9, 10, 14, 15, 16) else (230, 230, 230)
        d.line([at(P[i, p]), at(P[i, b])], fill=col, width=4)
    for b in (13, 16):
        d.line([at(P[i, b]), at(P[i, b] + R[b][i] @ np.array([0, -.06, .15]))], fill=(255, 220, 0), width=4)
    x, y = at(P[i, 4]); d.ellipse([x - 13, y - 28, x + 13, y], outline=(230, 230, 230), width=3)


def video_frame(path, t):
    r = subprocess.run([need_program("ffmpeg"), "-v", "error", "-threads", "2", "-ss", f"{t:.3f}", "-i", str(path), "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
    if r.returncode or not r.stdout:
        die(f"no frame at {t:.2f} s in {path}")
    return Image.open(io.BytesIO(r.stdout)).convert("RGB")


def strip(name, P, R, out, tiles, video=None, beats=None):
    n = len(P); W, H, cols = (640 if video else 420), 300, 4
    idx = [int(i * n / tiles) for i in range(tiles)]
    sheet = Image.new("RGB", (W * cols, H * ((tiles + cols - 1) // cols)), (20, 20, 26))
    for z, i in enumerate(idx):
        ox, oy = (z % cols) * W, (z // cols) * H
        d = ImageDraw.Draw(sheet)
        left = 0
        if video:
            f = video_frame(video, float(np.interp(i * 8 / n, np.arange(len(beats)), beats))); f.thumbnail((220, H))
            sheet.paste(f, (ox, oy)); left = 220
        for axis, cx in ((0, ox + left + 100), (2, ox + left + 310)):
            figure(d, P, R, i, cx, oy + H - 15, axis)
        d.text((ox + left + 8, oy + 4), f"{name} frame {i} beat {i * 8 / n:.1f}  front | side", fill=(200, 200, 200))
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{name}.png"; sheet.save(path)
    return path


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("file", type=pathlib.Path)
    a.add_argument("--out", type=pathlib.Path, help="folder for the film strips (default: <file>.strips)")
    a.add_argument("--name", nargs="*", help="only these loops")
    a.add_argument("--tiles", type=int, default=16)
    a.add_argument("--video", type=pathlib.Path, help="source clip, shown beside the figure")
    a.add_argument("--beats", help="times of the loop's 9 beats in the clip, comma separated (the 'grid' in the retarget report)")
    a = a.parse_args()
    d, loops = load_loops(need(a.file, "dance file"))
    if a.name:
        loops = [x for x in loops if x[0]["name"] in a.name] or die(f"no loop named {a.name} in {a.file}")
    beats = None
    if a.video:
        need(a.video, "video")
        beats = [float(x) for x in (a.beats or die("--video needs --beats")).split(",")]
    out = a.out or a.file.with_suffix(".strips")
    bad = 0
    for l, hip, q in loops:
        P, R = fk(hip, q)
        sh, chest, head = facing(P, R)
        gap, median, ratio = seam(P)
        ok = min(sh, chest, head) > .5 and ratio <= MAX_SEAM
        bad += not ok
        print(f"{l['name']:16s} shoulders {sh:+.2f} chest {chest:+.2f} head {head:+.2f} | seam {gap:.1f} cm, median step {median:.1f} cm, "
              f"seam/mean step {ratio:.2f} {'ok' if ok else 'WRONG'}")
        print(" ", strip(l["name"], P, R, out, a.tiles, a.video, beats))
    if bad:
        print(f"{bad} loop(s) WRONG"); sys.exit(1)


if __name__ == "__main__":
    main()
