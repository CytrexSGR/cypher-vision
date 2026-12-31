#!/usr/bin/env python3
"""Cuts short step figures out of long captured loops: L beats, then the same mirrored, so the dance reads as a loop.
A long recorded loop looks unsynchronised because it never repeats inside.
  cut.py [--in tanz_skelett.json] [--out tanz_schritte.json] [--lengths 2,4] [--keep name_2,name_4]
Same format in and out: eight beats a loop, 64 frames; loop names get the length as suffix."""
import argparse, json, os, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from common import MEDIA, die, need, need_module

need_module("numpy")
need_module("scipy")
import numpy as np
from skeleton import J, PARENT, MIRROR

F = 8  # frames per beat


def mul(a, b):
    av, aw, bv, bw = a[..., :3], a[..., 3:], b[..., :3], b[..., 3:]
    return np.concatenate([aw * bv + bw * av + np.cross(av, bv), aw * bw - (av * bv).sum(-1, keepdims=True)], -1)


def rot(q, v):
    u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)


def fk(q, h):
    """like skeleton.fk, on raw quaternions (no renormalisation, so results stay reproducible)."""
    n = len(q); P = np.zeros((n, 17, 3)); Q = np.zeros((n, 17, 4))
    for i, p in enumerate(PARENT):
        if p < 0:
            Q[:, i] = q[:, i]; P[:, i] = h
        else:
            Q[:, i] = mul(Q[:, p], q[:, i]); P[:, i] = P[:, p] + rot(Q[:, p], np.broadcast_to(J[i] - J[p], (n, 3)))
    return P


def mirror(q, h):
    q = q[:, MIRROR].copy(); q[..., 1] *= -1; q[..., 2] *= -1; h = h.copy(); h[:, 0] *= -1; return q, h


def slerp(a, b, k):
    dt = (a * b).sum(-1, keepdims=True); b = np.where(dt < 0, -b, b); dt = np.clip(np.abs(dt), 0, 1); w = np.arccos(dt); s = np.sin(w); k = k[:, None, None]
    r = np.where(s < 1e-4, a * (1 - k) + b * k, (np.sin((1 - k) * w) * a + np.sin(k * w) * b) / np.maximum(s, 1e-9))
    return r / np.linalg.norm(r, axis=-1, keepdims=True)


def build(q, h, b0, L):
    """L beats from beat b0, then mirrored; eight beats in total."""
    n = len(q); ix = lambda a, b: [int(x) % n for x in range(a, b)]; X = F if L == 4 else 6; a = int(b0 * F)
    A = ix(a, a + L * F); q1, h1 = q[A], h[A].copy(); hx0, hxL = h[a % n], h[(a + L * F) % n]
    c = np.array([-(hx0[0] + hxL[0]) / 2, 0, 0]); ramp = np.linspace(0, 1, L * F + 1)[:-1, None]; dz = np.array([0, 0, hxL[2] - hx0[2]])
    zz = lambda t: c - dz * t                                                                          # hip: centred, z closes
    h1 = h1 + zz(ramp)
    B = ix(a - X, a); q0, h0 = mirror(q[B], h[B] + zz(np.arange(-X, 0)[:, None] / (L * F))); k = np.arange(1, X + 1) / X; k = k * k * (3 - 2 * k)
    q1 = q1.copy(); q1[-X:] = slerp(q1[-X:], q0, k); h1[-X:] = h1[-X:] * (1 - k[:, None]) + h0 * k[:, None]
    q2, h2 = mirror(q1, h1); qq = np.concatenate([q1, q2]); hh = np.concatenate([h1, h2])
    if L == 2:
        qq = np.concatenate([qq, qq]); hh = np.concatenate([hh, hh])
    return qq, hh


def seam_distance(q, h, b0, L):
    """how far the figure at the cut is from the mirrored start it has to continue into (cm)."""
    n = len(q); a = int(b0 * F); e = (a + L * F) % n
    m, mh = mirror(q[[a % n, (a + 1) % n]], h[[a % n, (a + 1) % n]]); x = q[[e, (e + 1) % n]]; z = np.zeros((2, 3)); z[:, 1] = h[[e, (e + 1) % n], 1]; mz = np.zeros((2, 3)); mz[:, 1] = mh[:, 1]
    P, Mi = fk(x, z), fk(m, mz)
    return (np.linalg.norm(P[0] - Mi[0], axis=1).mean() + np.linalg.norm((P[1] - P[0]) - (Mi[1] - Mi[0]), axis=1).mean() * 3) * 100


def quality(q, h):
    """(movement cm/frame, peak step against median, foot slide cm/frame, largest turn in degrees)"""
    P = fk(q, h); v = np.linalg.norm(np.roll(P, -1, 0) - P, axis=2); st = v.mean(1); f = P[:, [13, 16]]; low = f[:, :, 1] < f[:, :, 1].min(0) + .03
    slip = (np.linalg.norm((np.roll(f, -1, 0) - f)[..., [0, 2]], axis=2) * low).sum() / max(low.sum(), 1)
    yaw = [np.degrees(np.arctan2(*(P[i, 5] - P[i, 8])[[2, 0]])) for i in range(0, 64, 8)]
    return st.mean() * 100, st.max() / np.median(st), slip * 100, np.max(np.abs(yaw))


def cut(l, lengths):
    """best figure per length for one 64-frame loop"""
    q = np.array(l["quat"], float).reshape(-1, 17, 4); h = np.array(l["hip"], float)
    g = quality(q, h); found = []
    for L in lengths:
        for b0 in range(8):
            qq, hh = build(q, h, b0, L); found.append((seam_distance(q, h, b0, L), L, b0, quality(qq, hh), qq, hh))
    out = []
    for L in lengths:
        c = sorted([x for x in found if x[1] == L and x[3][0] > .7 * g[0]], key=lambda x: x[0] + 2 * max(0, x[3][2] - g[2]) + 3 * max(0, x[3][1] - 2.5))[:1]
        for m, L, b0, r, qq, hh in c:
            print(f"{l['name']:14} L{L} from {b0} gap {m:5.1f} cm | movement {r[0]:.1f} (source {g[0]:.1f}) peak {r[1]:.1f} ({g[1]:.1f}) "
                  f"foot slide {r[2]:.2f} ({g[2]:.2f}) cm/frame turn {r[3]:.0f} deg ({g[3]:.0f})")
            out.append({"name": f"{l['name']}_{L}", "stil": l["stil"], "frames": 64, "beats": 8, "energie": l["energie"], "geeignet": l["geeignet"],
                        "hip": np.round(hh, 4).tolist(), "quat": np.round(qq, 5).reshape(-1).tolist()})
    return out


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--in", dest="src", type=pathlib.Path, default=MEDIA / "tanz_skelett.json")
    a.add_argument("--out", type=pathlib.Path, default=MEDIA / "tanz_schritte.json")
    a.add_argument("--lengths", default="2,4", help="beats per figure before mirroring: 2, 4 or 2,4")
    a.add_argument("--keep", help="comma list of result names to keep (default all); look at them first with check.py")
    a = a.parse_args()
    lengths = [int(x) for x in a.lengths.split(",")]
    if not set(lengths) <= {2, 4}:
        die("--lengths takes 2 and/or 4")
    d = json.loads(need(a.src, "dance file").read_text())
    out = []
    for l in d["loops"]:
        if l["frames"] != 64:
            print(f"skip {l['name']}: {l['frames']} frames, only 64 are cut"); continue
        out += cut(l, lengths)
    if a.keep:
        keep = a.keep.split(",")
        unknown = set(keep) - {x["name"] for x in out}
        if unknown:
            die(f"--keep names not among the results: {', '.join(sorted(unknown))}")
        out = [x for x in out if x["name"] in keep]
    if not out:
        die("nothing to write: no loop yielded a figure with enough movement")
    a.out.parent.mkdir(parents=True, exist_ok=True)
    tmp = str(a.out) + ".new"
    with open(tmp, "w") as f:
        json.dump({**{k: d[k] for k in ("version", "knochen", "parent", "joints")}, "loops": out}, f)
    os.replace(tmp, a.out)
    print(a.out, len(out), "figures")


if __name__ == "__main__":
    main()
