#!/usr/bin/env python3
"""Orthographic front and side view of a GLB with a 0.1 grid, to read joint positions.
  view.py IN.glb OUT.png HEIGHT [--rotate RX RY RZ] [--parts]    (--parts also lists the connected components)"""
import argparse, pathlib
import _env
from common import need, need_module

need_module("numpy")
need_module("PIL", "pillow")
import numpy as np
from PIL import Image, ImageDraw
import glb
from joints import samples


def parts(P, UV, F, tex):
    need_module("scipy")
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, inv = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); G = inv[F]
    e = np.r_[G[:, :2], G[:, 1:], G[:, [2, 0]]]; n = inv.max() + 1
    _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)
    fl = lab[G[:, 0]]; u, c = np.unique(fl, return_counts=True)
    for i in np.argsort(-c)[:8]:
        q = P[F[fl == u[i]]]; vol = np.einsum("ij,ij->i", q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() / 6
        mid = UV[F[fl == u[i]]].mean(1) % 1
        col = tex[(mid[:, 1] * (tex.shape[0] - 1)).astype(int), (mid[:, 0] * (tex.shape[1] - 1)).astype(int)]
        print(f"part: {c[i]} faces, volume {vol:.4f}, y {q[..., 1].min():.2f}..{q[..., 1].max():.2f}, x {q[..., 0].min():.2f}..{q[..., 0].max():.2f}, colour {np.median(col, 0).astype(int)}")
    print(len(u), "components")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model"); a.add_argument("out", type=pathlib.Path); a.add_argument("height", type=float)
    a.add_argument("--rotate", nargs=3, type=float, default=[0, 0, 0]); a.add_argument("--parts", action="store_true")
    a = a.parse_args()
    P, UV, F, tex, info = glb.read(need(a.model, "model"))
    H = a.height

    def rot(t, i):
        c, s = np.cos(t), np.sin(t); M = np.eye(3); p, q = (i + 1) % 3, (i + 2) % 3; M[p, p] = M[q, q] = c; M[q, p] = s; M[p, q] = -s; return M
    r = a.rotate
    P = P @ (rot(r[1], 1) @ rot(r[0], 0) @ rot(r[2], 2)).T
    lo, hi = P.min(0), P.max(0); s = H / (hi[1] - lo[1]); P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
    print("triangles", len(F), "vertices", len(P), "node", info, "size", ((hi - lo) * s).round(3))
    if a.parts:
        parts(P, UV, F, tex)
    k, w = samples(P, F, 500000)
    pts = (P[F[k]] * w[:, :, None]).sum(1); uv = (UV[F[k]] * w[:, :, None]).sum(1) % 1
    col = tex[(uv[:, 1] * (tex.shape[0] - 1)).astype(int), (uv[:, 0] * (tex.shape[1] - 1)).astype(int)]
    S = 500; W = int(1.6 * S); Hh = int((H + .1) * S)
    out = Image.new("RGB", (W * 2, Hh), (235, 235, 235))
    for view, (ax, dep, sx) in enumerate([(0, 2, 1), (2, 0, -1)]):
        img = np.full((Hh, W, 3), 235, np.uint8); order = np.argsort(pts[:, dep])
        x = (W / 2 + sx * pts[order, ax] * S).astype(int).clip(0, W - 2); y = (Hh - 2 - (pts[order, 1] + .03) * S).astype(int).clip(0, Hh - 2)
        for dx in (0, 1):
            for dy in (0, 1):
                img[y + dy, x + dx] = col[order]
        im = Image.fromarray(img); d = ImageDraw.Draw(im)
        for g in np.arange(-.8, .81, .1):
            X = W / 2 + sx * g * S; d.line([(X, 0), (X, Hh)], fill=(150, 150, 190) if abs(g) > 1e-6 else (200, 0, 0)); d.text((X + 2, 2), f"{g:.1f}", fill=(0, 0, 0))
        for g in np.arange(0, H + .05, .1):
            Y = Hh - 2 - (g + .03) * S; d.line([(0, Y), (W, Y)], fill=(150, 150, 190)); d.text((2, Y - 11), f"{g:.1f}", fill=(0, 0, 0))
        out.paste(im, (view * W, 0))
    a.out.parent.mkdir(parents=True, exist_ok=True)
    out.save(a.out)
    print(a.out)


if __name__ == "__main__":
    main()
