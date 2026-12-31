#!/usr/bin/env python3
"""Measures the hands against the face. Picture-to-3D draws hands too large.
  hands.py MODEL.glb [--face LENGTH] [--plot OUT.png] [--fix fix.json]
Lengths in units of a figure 1.76 tall. --face is chin to hairline of this model (read it with view.py; default 0.185).
The wrists come from the automatic joints (--fix corrects them, see rig.py)."""
import argparse, json, pathlib
import _env
from common import need, need_module

need_module("numpy")
need_module("PIL", "pillow")
import numpy as np
from PIL import Image, ImageDraw
import glb
from joints import normalise, samples, auto_joints


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model"); a.add_argument("--face", type=float, default=.185); a.add_argument("--plot", type=pathlib.Path); a.add_argument("--fix")
    a = a.parse_args()
    P, UV, F, tex, _ = glb.read(need(a.model, "model"))
    P = normalise(P)
    k, w = samples(P, F, 200000, 3)
    S = (P[F[k]] * w[:, :, None]).sum(1); uv = (UV[F[k]] * w[:, :, None]).sum(1) % 1
    col = tex[(uv[:, 1] * (tex.shape[0] - 1)).astype(int), (uv[:, 0] * (tex.shape[1] - 1)).astype(int)]
    R = auto_joints(S, json.loads(need(a.fix, "joint corrections").read_text()) if a.fix else {})
    out = Image.new("RGB", (1000, 500), (60, 60, 70)); g = ImageDraw.Draw(out)
    lengths = []
    for n, (elbow, wrist, side) in enumerate(((R[6], R[7], 1), (R[9], R[10], -1))):
        d = (wrist - elbow) / np.linalg.norm(wrist - elbow)
        rel = S - wrist; t = rel @ d
        m = (side * S[:, 0] > 0) & (t > 0) & (t < .35) & (np.linalg.norm(rel - np.outer(t, d), axis=1) < .1)
        length = float(np.quantile(t[m], .999)) if m.sum() > 100 else 0.0
        lengths.append(length)
        print(f"{'left' if side > 0 else 'right'} hand: wrist {wrist.round(3).tolist()} length {length:.3f}, hand/face {length / a.face:.2f}")
        # plot in the hand's own frame, seen from the front
        side_axis = np.cross(d, [0, 0, 1.0]); side_axis /= np.linalg.norm(side_axis)
        near = m | ((np.linalg.norm(rel, axis=1) < .08) & (side * S[:, 0] > 0))
        for i in np.nonzero(near)[0][::2]:
            x = 160 + n * 500 + t[i] * 1400; y = 250 + (rel[i] @ side_axis) * 1400
            g.point((x, y), fill=tuple(int(c) for c in col[i]))
        g.line([(160 + n * 500, 100), (160 + n * 500, 400)], fill=(255, 255, 0))
        g.text((20 + n * 500, 10), f"wrist at the yellow line, length {length:.3f}, face {a.face:.3f}", fill=(230, 230, 230))
    mean = float(np.mean(lengths))
    if mean > 1.05 * a.face:
        print(f"hands are longer than the face: set hand: {max(.7, a.face / mean):.2f} for this figure on the stage (rig.py shrinks to 0.9)")
    else:
        print("hands are no longer than the face, no shrinking needed")
    if a.plot:
        a.plot.parent.mkdir(parents=True, exist_ok=True); out.save(a.plot); print(a.plot)


if __name__ == "__main__":
    main()
