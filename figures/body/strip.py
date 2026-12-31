#!/usr/bin/env python3
"""Film strip of a rigged figure dancing one loop, without Blender and without the stage (front view and side view).
  strip.py RIGGED.glb DANCE.json OUT.png [--loop NAME] [--tiles 8]"""
import argparse, pathlib
import _env
from common import die, need, need_module

need_module("numpy")
need_module("scipy")
need_module("PIL", "pillow")
import numpy as np
from PIL import Image, ImageDraw
import glb
from joints import vnormals
from skeleton import J, fk, load_loops


def skin(P, S, joints, R, i):
    """two bones per vertex, as on the stage: S = bone a, bone b, weight of b"""
    at = lambda b: joints[i, b] + np.einsum("nij,nj->ni", np.stack([R[k][i] for k in range(17)])[b], P - J[b])
    a, b, w = S[:, 0].round().astype(int), S[:, 1].round().astype(int), S[:, 2:3]
    return at(a) * (1 - w) + at(b) * w


def draw(d, Q, F, colours, ox, oy, axis, sx, depth, m=150):
    xy = np.c_[ox + sx * Q[:, axis] * m, oy - Q[:, 1] * m]
    light = .6 + .4 * np.abs(vnormals(Q, F)[F].mean(1)[:, depth])
    for i in np.argsort(Q[F][:, :, depth].mean(1)):
        d.polygon([tuple(p) for p in xy[F[i]]], fill=tuple(int(c) for c in colours[i] * light[i]))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model"); a.add_argument("dance"); a.add_argument("out", type=pathlib.Path)
    a.add_argument("--loop"); a.add_argument("--tiles", type=int, default=16); a.add_argument("--mesh", default="nah")
    a = a.parse_args()
    meshes, _ = glb.read_rigged(need(a.model, "model"))
    _, loops = load_loops(need(a.dance, "dance file"))
    pick = [x for x in loops if a.loop in (None, x[0]["name"])] or die(f"no loop '{a.loop}' in {a.dance}")
    loop, hip, q = pick[0]
    M = meshes.get(a.mesh) or die(f"no mesh '{a.mesh}' in {a.model}")
    mid = M["UV"][M["F"]].mean(1) % 1; t = M["tex"]
    colours = t[(mid[:, 1] * (t.shape[0] - 1)).astype(int), (mid[:, 0] * (t.shape[1] - 1)).astype(int)].astype(float)
    joints, R = fk(hip, q)
    W, H, cols = 420, 320, 4
    sheet = Image.new("RGB", (W * cols, H * ((a.tiles + cols - 1) // cols)), (40, 40, 48)); d = ImageDraw.Draw(sheet)
    for z in range(a.tiles):
        i = int(z * loop["frames"] / a.tiles); ox, oy = (z % cols) * W, (z // cols) * H
        Q = skin(M["P"], M["S"], joints, R, i)
        d.line([(ox + 20, oy + H - 20), (ox + W - 20, oy + H - 20)], fill=(100, 100, 110))
        draw(d, Q, M["F"], colours, ox + 130, oy + H - 20, 0, 1, 2)
        draw(d, Q, M["F"], colours, ox + 310, oy + H - 20, 2, -1, 0)
        d.text((ox + 8, oy + 4), f"{loop['name']} beat {i * 8 / loop['frames']:.1f}  front | side", fill=(220, 220, 220))
    a.out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(a.out)
    print(a.out)


if __name__ == "__main__":
    main()
