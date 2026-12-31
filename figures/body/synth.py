#!/usr/bin/env python3
"""A generated mannequin in A-pose, no real person involved.  synth.py OUTDIR -> body.glb and reference.png
reference.png is its front view on grey with a red emblem on the chest that the texture does not have (to test bake.py)."""
import io, pathlib, sys
import _env
from common import die, need_module

need_module("numpy")
need_module("PIL", "pillow")
import numpy as np
from PIL import Image, ImageDraw
import glb
from joints import vnormals

COL = dict(skin=(196, 150, 120), shirt=(40, 110, 130), trousers=(60, 62, 90), shoes=(70, 48, 40), hair=(50, 34, 28))


def tube(a, b, ra, rb, n=24, m=14):
    """closed capsule from a to b, radius ra to rb -> (vertices, faces, uv in 0..1)"""
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L
    s = np.cross(d, [0, 0, 1.0]); s /= np.linalg.norm(s); t = np.cross(d, s)
    rings = []
    for k in range(5):                                 # cap at a
        w = np.pi / 2 * (1 - k / 5); rings.append((-ra * np.sin(w), ra * np.cos(w)))
    for k in np.linspace(0, 1, m):
        rings.append((L * k, ra + (rb - ra) * k))
    for k in range(1, 6):                              # cap at b
        w = np.pi / 2 * k / 5.2; rings.append((L + rb * np.sin(w), rb * np.cos(w)))
    ang = np.linspace(0, 2 * np.pi, n + 1)
    P = np.array([a + d * h + r * (np.cos(g) * s + np.sin(g) * t) for h, r in rings for g in ang])
    UV = np.array([[i / n, j / (len(rings) - 1)] for j in range(len(rings)) for i in range(n + 1)])
    F = []
    for j in range(len(rings) - 1):
        for i in range(n):
            p = j * (n + 1) + i; q = p + n + 1
            F += [[p, p + 1, q + 1], [p, q + 1, q]]
    F = np.array(F)
    tri = P[F]
    if np.einsum("ij,ij->i", tri[:, 0], np.cross(tri[:, 1], tri[:, 2])).sum() < 0:
        F = F[:, ::-1]
    return P, F, UV


def parts():
    out = [("shirt", (0, 1.00, 0), (0, 1.36, 0), .125, .15), ("trousers", (0, .93, 0), (0, 1.04, 0), .14, .125),
           ("skin", (0, 1.40, 0), (0, 1.52, 0), .05, .048), ("skin", (0, 1.565, .005), (0, 1.63, .005), .095, .10),
           ("hair", (0, 1.67, -.02), (0, 1.69, -.02), .085, .07)]
    for s in (1, -1):
        out += [("shirt", (s * .17, 1.34, 0), (s * .33, 1.12, 0), .062, .048), ("skin", (s * .33, 1.12, 0), (s * .46, .93, .01), .046, .034),
                ("skin", (s * .47, .915, .012), (s * .545, .805, .02), .038, .022),
                ("trousers", (s * .095, .93, 0), (s * .11, .52, 0), .09, .062), ("trousers", (s * .11, .52, 0), (s * .125, .11, -.005), .06, .045),
                ("shoes", (s * .128, .05, -.02), (s * .132, .045, .13), .05, .045)]
    return out


def build():
    ps = parts(); cols = int(np.ceil(np.sqrt(len(ps)))); size = 1024
    tex = Image.new("RGB", (size, size), (128, 128, 128)); d = ImageDraw.Draw(tex)
    P, F, UV = [], [], []; base = 0
    for k, (colour, a, b, ra, rb) in enumerate(ps):
        p, f, uv = tube(a, b, ra, rb)
        cx, cy = k % cols, k // cols; c = size // cols
        d.rectangle([cx * c, cy * c, (cx + 1) * c - 1, (cy + 1) * c - 1], fill=COL[colour])
        UV.append((np.array([cx, cy]) + .04 + uv * .92) / cols); P.append(p); F.append(f + base); base += len(p)
    P, F, UV = np.concatenate(P), np.concatenate(F), np.concatenate(UV)
    P[:, 1] -= P[:, 1].min(); P[:, 1] *= 1.76 / P[:, 1].max()
    return P, F, UV, tex


def reference(P, F, UV, tex):
    W, H, S = 1024, 1536, 700
    px = np.c_[W / 2 + P[:, 0] * S, H - 120 - P[:, 1] * S]
    T = np.array(tex); colours = T[(UV[F].mean(1)[:, 1] * 1023).astype(int), (UV[F].mean(1)[:, 0] * 1023).astype(int)]
    img = Image.new("RGB", (W, H), (200, 200, 200)); d = ImageDraw.Draw(img)
    light = np.clip(vnormals(P, F)[F].mean(1)[:, 2], 0, 1) * .15 + .85
    for i in np.argsort(P[F][:, :, 2].mean(1)):
        d.polygon([tuple(x) for x in px[F[i]]], fill=tuple((colours[i] * light[i]).astype(int)))
    cx, cy = W / 2, H - 120 - 1.24 * S
    d.ellipse([cx - 40, cy - 40, cx + 40, cy + 40], fill=(230, 20, 20))
    return img


def main():
    if len(sys.argv) != 2:
        die("usage: synth.py OUTDIR")
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    P, F, UV, tex = build()
    buf = io.BytesIO(); tex.save(buf, "JPEG", quality=93)
    glb.write(out / "body.glb", {"body": (P, vnormals(P, F), UV, None, F)}, [buf.getvalue()])
    reference(P, F, UV, tex).save(out / "reference.png")
    print(out / "body.glb", out / "reference.png", "triangles", len(F))


if __name__ == "__main__":
    main()
