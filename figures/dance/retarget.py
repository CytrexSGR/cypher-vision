#!/usr/bin/env python3
"""Motion capture (BVH of SAM 3D Body, 127 joints, cm) -> loops of 8 beats on the 17-bone skeleton (FORMAT.md).

Everything works on joint positions; the BVH rotations are only used for its forward kinematics.
  retarget.py loops.json [--out tanz_skelett.json] [--report report.json]
  retarget.py loops.json --calibrate ID FROM TO     measure the neutral posture on standing frames FROM..TO of clip ID
loops.json: see loops.example.json.
"""
import argparse, json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from common import MEDIA, die, need, need_module

for _m in ("numpy", "scipy"):
    need_module(_m)
import numpy as np
from scipy.ndimage import gaussian_filter1d, percentile_filter
from scipy.signal import savgol_filter
from scipy.spatial.transform import Rotation
from skeleton import J, PARENT, THIGH, SHIN, FLOOR, nz, fk
from plumb import FPS, tilt, source_tilt, stance

# ------------------------------------------------------------ BVH
def read_bvh(path):
    head, _, motion = pathlib.Path(path).read_text().partition("MOTION")
    if not motion:
        die(f"not a BVH file (no MOTION block): {path}")
    names, parents, off, chans, stack, last = [], [], [], [], [], -1
    for line in head.split("\n"):
        w = line.split()
        if not w:
            continue
        if w[0] in ("ROOT", "JOINT", "End"):
            names.append(w[-1] if w[0] != "End" else names[stack[-1]] + "_end")
            parents.append(stack[-1] if stack else -1); off.append(None); chans.append([]); last = len(names) - 1
        elif w[0] == "{":
            stack.append(last)
        elif w[0] == "}":
            stack.pop()
        elif w[0] == "OFFSET":
            off[stack[-1]] = list(map(float, w[1:4]))
        elif w[0] == "CHANNELS":
            chans[stack[-1]] = w[2:]
    rows = motion.strip().split("\n")[2:]
    d = np.array([list(map(float, z.split())) for z in rows])
    T = len(d); pos = np.zeros((T, len(names), 3)); rot = np.zeros((T, len(names), 3, 3)); k = 0
    for i in range(len(names)):
        R = np.tile(np.eye(3), (T, 1, 1)); t = np.tile(np.array(off[i]), (T, 1))
        for c in chans[i]:
            v = d[:, k]; k += 1
            a = "XYZ".index(c[0])
            if c.endswith("position"):
                t[:, a] = v
            else:
                r = np.radians(v); M = np.tile(np.eye(3), (T, 1, 1)); p, q = (a + 1) % 3, (a + 2) % 3
                M[:, p, p] = M[:, q, q] = np.cos(r); M[:, q, p] = np.sin(r); M[:, p, q] = -np.sin(r)
                R = R @ M
        e = parents[i]
        if e < 0:
            pos[:, i] = t; rot[:, i] = R
        else:
            pos[:, i] = pos[:, e] + np.einsum("tij,tj->ti", rot[:, e], t); rot[:, i] = rot[:, e] @ R
    if k != d.shape[1]:
        die(f"{path}: {d.shape[1]} values per frame, the hierarchy asks for {k}")
    return {n: pos[:, i] for i, n in enumerate(names)}


# the points we need. a = the side with x+ (left), b = right
POINTS = dict(hipa="joint_002", kna="joint_003", ana="joint_004", toea="joint_008",
              hipb="joint_018", knb="joint_019", anb="joint_020", toeb="joint_024",
              chest="joint_037", sha="joint_075", ela="joint_076", haa="joint_077",
              shb="joint_039", elb="joint_040", hab="joint_041",
              head="joint_113", crown="joint_126", eyea="joint_125", eyeb="joint_123")
I = {n: i for i, n in enumerate(POINTS)}


def load(path):
    p = read_bvh(path)
    missing = [v for v in POINTS.values() if v not in p]
    if missing:
        die(f"{path}: joints missing: {', '.join(missing)} (expected the 127-joint skeleton of SAM 3D Body)")
    P = np.stack([p[j] for j in POINTS.values()], 1) / 100.0          # metres
    # check the sides: toes point forward, forward = (left - right) x up
    across = P[:, I["hipa"]] - P[:, I["hipb"]]
    front = np.cross(across, [0, 1, 0])
    toes = (P[:, I["toea"]] - P[:, I["ana"]]) + (P[:, I["toeb"]] - P[:, I["anb"]])
    if np.median(np.sum(nz(front) * nz(toes * [1, 0, 1]), 1)) < 0:
        for x, y in (("hipa", "hipb"), ("kna", "knb"), ("ana", "anb"), ("toea", "toeb"), ("sha", "shb"),
                     ("ela", "elb"), ("haa", "hab"), ("eyea", "eyeb")):
            P[:, [I[x], I[y]]] = P[:, [I[y], I[x]]]
        front = -front
    # turn the mean viewing direction to +z
    v = np.median(nz(front), 0); w = -np.arctan2(v[0], v[2])
    R = np.array([[np.cos(w), 0, np.sin(w)], [0, 1, 0], [-np.sin(w), 0, np.cos(w)]])
    return P @ R.T


def normalise(P):
    """Scale to our leg length, smooth, floor at y=FLOOR, hips as the root."""
    leg = np.median(np.linalg.norm(P[:, I["hipa"]] - P[:, I["kna"]], axis=1) + np.linalg.norm(P[:, I["kna"]] - P[:, I["ana"]], axis=1))
    P = P * (THIGH + SHIN) / leg
    root = (P[:, I["hipa"]] + P[:, I["hipb"]]) / 2
    rel = savgol_filter(P - root[:, None], 5, 2, axis=0)        # jitter goes, accents stay
    y = root[:, 1] + np.minimum(rel[:, I["ana"], 1], rel[:, I["anb"], 1])       # lowest ankle
    floor = gaussian_filter1d(percentile_filter(y, 15, size=45), 8)
    w = root.copy()
    w[:, 1] = gaussian_filter1d(root[:, 1], 1.0) - floor + FLOOR
    w[:, 0] = gaussian_filter1d(root[:, 0], 2.0)
    w[:, 2] = gaussian_filter1d(root[:, 2], 5.0)                # depth from one camera is the noisiest
    return w, rel


def sample(a, t):
    x = np.clip(t * FPS, 0, len(a) - 1); i = np.minimum(x.astype(int), len(a) - 2); f = (x - i).reshape((-1,) + (1,) * (a.ndim - 1))
    return a[i] * (1 - f) + a[i + 1] * f


def times(beats, k, n):
    """n points in time over 8 beats from beat k."""
    return np.interp(k + np.arange(n) * 8.0 / n, np.arange(len(beats)), beats)


def choose_start(w, rel, beats, duration):
    """Start beat with the best seam and enough movement; parity such that the deeper hip beat falls on the odd beats."""
    speed = np.linalg.norm(np.diff(rel, axis=0), axis=2).mean(1) * FPS
    cand = []
    for k in range(len(beats) - 8):
        t0, t1 = beats[k], beats[k + 8]
        if t1 > duration - .05 and cand:
            break
        a = sample(rel, np.array([t0 - .1, t0, t0 + .1])); b = sample(rel, np.array([t1 - .1, t1, t1 + .1]))
        pose = np.linalg.norm(a[1] - b[1], axis=1).mean()
        swing = np.linalg.norm((a[2] - a[0]) - (b[2] - b[0]), axis=1).mean()
        lift = sample(w, np.array([t0, t1]))
        life = speed[int(t0 * FPS):int(t1 * FPS)].mean()
        cost = pose + .5 * swing + .3 * abs(lift[0, 1] - lift[1, 1]) + .25 * max(0, 1 - life / np.percentile(speed, 75))
        cand.append((cost, k, life))
    y = sample(w, np.array(beats, float))[:, 1] - np.array([sample(w, np.linspace(b - .24, b + .24, 9))[:, 1].mean() for b in beats])
    deeper = 0 if y[0::2].mean() < y[1::2].mean() else 1          # which row of beats sits lower
    return min([c for c in cand if (c[1] + 1) % 2 == deeper] or cand)


def blend(full, beats, k, n, width):
    """full(t) on n frames; the end is faded into the material before the start, so the seam closes."""
    t = times(beats, k, n); a = sample(full, t)
    T = beats[k + 8] - beats[k]
    w = int(round(width * n / 8))
    end = beats[k + 8]
    before = k > 0 and t[n - w] - T >= 0
    if not before and t[w] + T > len(full) / FPS:
        # short clip with nothing before or after: spread the difference to the start over the end
        d = sample(full, np.array([end]))[0] - a[0]
        for j in range(n // 4):
            al = (j + 1) / (n // 4 + 1); al = al * al * (3 - 2 * al); a[n - n // 4 + j] -= d * al
        return a
    if before:
        for j in range(w):
            i = n - w + j; al = (j + 1) / (w + 1); al = al * al * (3 - 2 * al)
            a[i] = a[i] * (1 - al) + sample(full, np.array([t[i] - T]))[0] * al
    else:                                                     # no run-up: fade the start into what follows the end
        for j in range(w):
            al = 1 - (j + 1) / (w + 1); al = al * al * (3 - 2 * al)
            a[j] = a[j] * (1 - al) + sample(full, np.array([t[j] + T]))[0] * al
    return a


def contacts(an, dt):
    """an: (n,3) ankle in the world, cyclic. A foot stands = low and slow."""
    v = np.linalg.norm((np.roll(an, -1, 0) - np.roll(an, 1, 0)), axis=1) / (2 * dt)
    k = (v < .45) & (an[:, 1] - FLOOR < .07)
    for _ in range(2):                                            # drop single frames
        n = k.astype(int) + np.roll(k, 1) + np.roll(k, -1); k = n >= 2
    return k


def runs(k):
    n = len(k)
    if k.all():
        return [np.arange(n)]
    s = int(np.argmin(k)); out, cur = [], []
    for j in range(n):
        i = (s + j) % n
        if k[i]:
            cur.append(i)
        elif cur:
            out.append(np.array(cur)); cur = []
    if cur:
        out.append(np.array(cur))
    return out


def slide(an, k, dt):
    pair = k & np.roll(k, -1)
    if not pair.any():
        return 0.0
    return float(np.linalg.norm((np.roll(an, -1, 0) - an)[pair][:, [0, 2]], axis=1).mean() / dt * 100)   # cm/s


def pin(an, k):
    goal = an.copy()
    for s in runs(k):
        if len(s) < 2:
            continue
        goal[s] = np.median(an[s], 0)
    # only the free frames next to a contact are led in softly, contact frames stay exact
    d = goal - an; out = d.copy()
    for i in np.nonzero(~k)[0]:
        g = np.zeros(3); gw = 0.0
        for j, weight in ((-2, .3), (-1, .65), (1, .65), (2, .3)):
            q = (i + j) % len(k)
            if k[q] and weight > gw:
                g = d[q] * weight; gw = weight
        out[i] = g
    return an + out


# ------------------------------------------------------------ rotations
def basis(u, h):
    e1 = nz(u); e2 = nz(h - e1 * np.sum(h * e1, -1, keepdims=True)); e3 = np.cross(e1, e2)
    return np.stack([e1, e2, e3], -1)


def turn(u, h, ru, rh):
    return basis(u, h) @ basis(np.array(ru, float), np.array(rh, float)).T


def rx(a):
    c, s = np.cos(a), np.sin(a); M = np.tile(np.eye(3), (len(a), 1, 1)); M[:, 1, 1] = M[:, 2, 2] = c; M[:, 2, 1] = s; M[:, 1, 2] = -s; return M


def ry(a):
    c, s = np.cos(a), np.sin(a); M = np.tile(np.eye(3), (len(a), 1, 1)); M[:, 0, 0] = M[:, 2, 2] = c; M[:, 0, 2] = s; M[:, 2, 0] = -s; return M


def between(A, B, f):
    a = Rotation.from_matrix(A); d = (a.inv() * Rotation.from_matrix(B)).as_rotvec()
    return (a * Rotation.from_rotvec(d * f)).as_matrix()


def ik(H, A, pole):
    """Two bones: hip H, ankle A, knee towards pole."""
    d = A - H; l = np.clip(np.linalg.norm(d, axis=1), .3, (THIGH + SHIN) * .999); d = nz(d)
    p = nz(pole - d * np.sum(pole * d, 1, keepdims=True))
    c = np.clip((THIGH * THIGH + l * l - SHIN * SHIN) / (2 * THIGH * l), -1, 1)
    K = H + THIGH * (d * c[:, None] + p * np.sqrt(1 - c * c)[:, None])
    return K, H + d * l[:, None], p, d


def trunk(rel):
    g = lambda n: rel[:, I[n]]
    hm = (g("hipa") + g("hipb")) / 2; sm = (g("sha") + g("shb")) / 2
    R0 = turn(g("hipa") - g("hipb"), g("chest") - hm, [1, 0, 0], [0, 1, 0])
    # turn() keeps the first axis exact: x = hip line, y = spine
    R2 = turn(g("sha") - g("shb"), sm - g("chest"), [1, 0, 0], [0, 1, 0])
    R4 = turn(g("eyea") - g("eyeb"), g("crown") - g("head"), [1, 0, 0], [0, 1, 0])
    return R0, R2, R4


def lean(R):
    return np.arctan2(-R[:, 2, 1], R[:, 1, 1])          # positive = bent forward


def foot_pitch(rel, s):
    f = rel[:, I["toe" + s]] - rel[:, I["an" + s]]
    return np.arctan2(-f[:, 1], np.hypot(f[:, 0], f[:, 2]))


def calibrate(rel):
    """The body model has its own zero posture: lean of hips, chest, head and feet in frames where the dancer just stands."""
    R0, R2, R4 = trunk(rel)
    return {"hips": float(np.median(lean(R0))), "chest": float(np.median(lean(R2))), "head": float(np.median(lean(R4))),
            "foot": float(np.median(np.r_[foot_pitch(rel, "a"), foot_pitch(rel, "b")]))}


def solve(w, rel, e, n, dt):
    g = lambda nm: rel[:, I[nm]]
    R0, R2, R4 = trunk(rel)
    R0 = R0 @ rx(np.full(n, -e["hips"])); R2 = R2 @ rx(np.full(n, -e["chest"])); R4 = R4 @ rx(np.full(n, -e["head"]))
    R1 = between(R0, R2, .45); R3 = between(R2, R4, .4)

    # root: on the spot on average
    H = w.copy(); H[:, 0] -= w[:, 0].mean(); H[:, 2] -= w[:, 2].mean()
    local = {s: (J[b] - J[0]) for s, b in (("a", 11), ("b", 14))}
    hips = {s: H + np.einsum("tij,j->ti", R0, local[s]) for s in "ab"}

    # feet: target from the source (relative to the hip, each bone at our length), then pin the contacts
    foot, raw, con, aim = {}, {}, {}, {}
    for s in "ab":
        th = nz(g("kn" + s) - g("hip" + s)) * THIGH; sh = nz(g("an" + s) - g("kn" + s)) * SHIN
        A = hips[s] + th + sh
        f = g("toe" + s) - g("an" + s)
        yaw = np.arctan2(f[:, 0], f[:, 2]); pit = np.clip(foot_pitch(rel, s) - e["foot"], -.5, 1.1)
        A[:, 1] = np.maximum(A[:, 1], FLOOR + .12 * np.sin(np.maximum(pit, 0)))
        raw[s] = A; aim[s] = (yaw, pit, th, sh)
    for s in "ab":
        con[s] = contacts(raw[s], dt)
        foot[s] = pin(raw[s], con[s])
        foot[s][:, 1] = np.where(con[s], np.minimum(foot[s][:, 1], FLOOR + .12 * np.sin(np.maximum(aim[s][1], 0))), foot[s][:, 1])

    # lower the hips where a pinned foot would be out of reach (the knee is never fully straight)
    down = np.zeros(n)
    for s in "ab":
        d = foot[s] - hips[s]; side = np.hypot(d[:, 0], d[:, 2]); m = (THIGH + SHIN) * .995
        high = np.sqrt(np.maximum(m * m - side * side, .04))
        down = np.maximum(down, (hips[s][:, 1] - foot[s][:, 1]) - high)
    if down.any():
        r = gaussian_filter1d(down, 1.0, mode="wrap"); down = np.maximum(down, r)
        H[:, 1] -= down
        for s in "ab":
            hips[s][:, 1] -= down

    world = [None] * 17
    world[0], world[1], world[2], world[3], world[4] = R0, R1, R2, R3, R4
    Z = np.einsum
    for s, b in (("a", 11), ("b", 14)):
        yaw, pit, th, sh = aim[s]
        # knee direction of the source: distance of the knee from the line hip-ankle, plus the foot direction against degeneracy
        line = nz(th + sh); fwd = np.stack([np.sin(yaw), np.zeros(n), np.cos(yaw)], 1)
        pole = th - line * np.sum(th * line, 1, keepdims=True) + .04 * nz(fwd + Z("tij,j->ti", R0, np.array([0, 0, 1.])))
        K, A, p, d = ik(hips[s], foot[s], pole)
        h = np.cross(p, d)
        ru, rs = J[b + 1] - J[b], J[b + 2] - J[b + 1]
        world[b] = basis(K - hips[s], h) @ basis(ru, np.array([1., 0, 0])).T
        world[b + 1] = basis(A - K, h) @ basis(rs, np.array([1., 0, 0])).T
        world[b + 2] = ry(yaw) @ rx(pit)
    for s, b in (("a", 5), ("b", 8)):
        u = nz(g("el" + s) - g("sh" + s)); f = nz(g("ha" + s) - g("el" + s))
        # not into the trunk: the upper arm is at least a little spread
        loc = Z("tji,tj->ti", R2, u); side = 1 if s == "a" else -1
        loc[:, 0] = np.where(loc[:, 1] < -.5, side * np.maximum(side * loc[:, 0], .10), loc[:, 0]); u = nz(Z("tij,tj->ti", R2, loc))
        line = nz(u * .28 + f * .26)
        pole = u - line * np.sum(u * line, 1, keepdims=True) + .06 * Z("tij,j->ti", R2, np.array([0, 0, -1.]))
        pole = nz(pole - line * np.sum(pole * line, 1, keepdims=True))
        h = np.cross(pole, line)
        world[b] = basis(u, h) @ basis(J[b + 1] - J[b], np.array([-1., 0, 0])).T
        world[b + 1] = basis(f, h) @ basis(J[b + 2] - J[b + 1], np.array([-1., 0, 0])).T
        world[b + 2] = world[b + 1]

    Q = np.zeros((n, 17, 4))
    for b in range(17):
        loc = world[b] if PARENT[b] < 0 else np.swapaxes(world[PARENT[b]], 1, 2) @ world[b]
        q = Rotation.from_matrix(loc).as_quat()      # x y z w like three.js
        if q[0, 3] < 0:
            q[0] = -q[0]
        for t in range(1, n):
            if np.dot(q[t], q[t - 1]) < 0:
                q[t] = -q[t]
        Q[:, b] = q
    return H, Q, dict(contact=con, raw=raw)


def measure(H, Q, info, dt, bpm):
    P, _ = fk(H, Q); n = len(H)
    m = {}
    for key, finished in (("before", False), ("after", True)):
        vals = [slide(P[:, b] if finished else info["raw"][s], info["contact"][s], dt)
                for s, b in (("a", 13), ("b", 16)) if info["contact"][s].sum() > 1]
        m["foot_slide_cm_s_" + key] = round(float(np.mean(vals)), 1) if vals else 0.0
    m["contact_share"] = round(float(np.mean([info["contact"][s].mean() for s in "ab"])), 2)
    step = np.linalg.norm(np.roll(P, -1, 0) - P, axis=2).mean(1)
    m["seam_cm"] = round(float(step[-1] * 100), 1); m["step_median_cm"] = round(float(np.median(step) * 100), 1)
    m["seam_ratio"] = round(float(step[-1] / max(step.mean(), 1e-6)), 2)        # seam jump against the mean step
    # accents: feet touching down against the grid of half beats
    off = []
    for s in "ab":
        k = info["contact"][s]
        for i in np.nonzero(k & ~np.roll(k, 1))[0]:
            x = i * 8 / n * 2; off.append(abs(x - round(x)) / 2)
    m["touchdowns"] = len(off)
    m["touchdown_off_ms"] = int(round(float(np.median(off)) * 60000 / bpm)) if off else None
    # bounce of the hips (8 per loop), 0 ms = lowest point on the beat
    f = np.fft.rfft(H[:, 1])[8]
    m["bounce_cm"] = round(float(abs(f) * 2 / n * 100), 1)
    ph = ((np.angle(f) - np.pi + np.pi) % (2 * np.pi)) - np.pi
    m["bounce_off_ms"] = int(round(float(-ph / (2 * np.pi)) * 60000 / bpm))
    m["speed_m_s"] = round(float(step.mean() / dt), 2)
    return m


def clip_beats(c, frames):
    """Beat times in seconds of one clip: given as a list, or as tempo and first beat."""
    if "beats" in c:
        beats = list(c["beats"])
    elif "bpm" in c:
        beats = list(np.arange(c.get("first_beat", 0.0), frames / FPS, 60 / c["bpm"]))
    else:
        die(f"loop '{c['id']}' needs either 'beats' (seconds) or 'bpm' (with optional 'first_beat')")
    per = 60 / c["bpm"] if "bpm" in c else float(np.median(np.diff(beats)))
    while len(beats) < 9:                                         # short clips: extend the grid at the measured tempo
        beats.append(beats[-1] + per)
    return beats


def build(c, roh, e):
    n = c.get("frames", 64)
    a0 = source_tilt(roh, I)
    w, rel = normalise(tilt(roh, a0))
    beats = clip_beats(c, len(w))
    if c.get("double"):                                          # the grid counts half as fast as the dance
        beats = sorted(beats + [(a + b) / 2 for a, b in zip(beats, beats[1:])])
    if c.get("grid_bpm"):
        # measured beats do not fit the dance: grid from the tempo, position from the bounce of the hips (low = on the beat)
        per = 60 / c["grid_bpm"]; t = np.arange(len(w)) / FPS
        z = np.sum((w[:, 1] - w[:, 1].mean()) * np.exp(-2j * np.pi * t / per))
        first = (-(np.angle(z) - np.pi) / (2 * np.pi) * per) % per
        beats = list(np.arange(first, len(w) / FPS, per))
    cost, k, _ = choose_start(w, rel, beats, len(w) / FPS) if c.get("start") is None else (0, c["start"], 0)
    T = beats[k + 8] - beats[k]; bpm = 480 / T

    def calc(a):
        w, rel = normalise(tilt(roh, a))
        wl = blend(w, beats, k, n, c.get("blend", 1.25)); rl = blend(rel, beats, k, n, c.get("blend", 1.25))
        # turn the loop (not the whole clip) to face the front
        v = np.median(nz(np.cross(rl[:, I["hipa"]] - rl[:, I["hipb"]], [0, 1, 0])), 0); g = -np.arctan2(v[0], v[2])
        Y = np.array([[np.cos(g), 0, np.sin(g)], [0, 1, 0], [-np.sin(g), 0, np.cos(g)]])
        return solve(wl @ Y.T, rl @ Y.T, e, n, T / n)

    before = stance(*calc(0.0)[:2])
    a = a0
    for _ in range(4):                                            # plumb: correct on the result
        H, Q, _i = calc(a)
        a = float(np.clip(a + .8 * stance(H, Q)[1], -.7, .7))
    H, Q, info = calc(a)
    after = stance(H, Q)
    m = measure(H, Q, info, T / n, bpm)
    m.update(tilt_deg=round(float(np.degrees(a)), 1), stance_cm_before=round(before[0], 1), stance_cm_after=round(after[0], 1),
             front_back_cm=[round(before[2], 1), round(after[2], 1)])
    m["grid"] = [round(float(b), 3) for b in beats[k:k + 9]]
    m.update(start_beat=k, start_s=round(beats[k], 3), length_s=round(T, 3), bpm=round(bpm, 1), choice_cost=round(float(cost), 3))
    energy = round(float(np.clip((m["speed_m_s"] - .15) / .85, .05, 1)), 2)
    suits = c.get("suits") or (["break"] if energy < .3 else ["lauf", "aufbau"] if energy < .65 else ["lauf", "drop"])
    loop = dict(name=c["id"], stil=c.get("style", ""), frames=n, beats=8, energie=energy, geeignet=suits,
                hip=[[round(float(x), 4) for x in v] for v in H], quat=[round(float(x), 5) for x in Q.reshape(-1)])
    return loop, m


def bvh_of(c, base):
    p = base / c.get("bvh", f"bvh/{c['id']}")
    if p.is_dir():
        p = next(iter(sorted(p.glob("*.bvh"))), p / "*.bvh")
    return need(p, f"BVH of loop '{c['id']}'")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("config", help="list of clips, see loops.example.json; BVH paths are relative to its folder")
    a.add_argument("--out", type=pathlib.Path, default=MEDIA / "tanz_skelett.json")
    a.add_argument("--report", type=pathlib.Path, help="measurements per loop (default: <out>.report.json)")
    a.add_argument("--calibration", type=pathlib.Path, default=HERE / "calibration.json")
    a.add_argument("--calibrate", nargs=3, metavar=("ID", "FROM", "TO"), help="write --calibration from standing frames and stop")
    a = a.parse_args()
    cfg = need(a.config, "loop list")
    entries = json.loads(cfg.read_text())
    if a.calibrate:
        cid, lo, hi = a.calibrate[0], int(a.calibrate[1]), int(a.calibrate[2])
        c = next((c for c in entries if c["id"] == cid), None) or die(f"no loop '{cid}' in {cfg}")
        roh = load(bvh_of(c, cfg.parent))
        e = calibrate(normalise(tilt(roh, source_tilt(roh, I)))[1][lo:hi])
        a.calibration.write_text(json.dumps(e, indent=1)); print(a.calibration, e)
        return
    e = json.loads(need(a.calibration, "calibration").read_text())
    loops, report = [], {}
    for c in entries:
        if c.get("skip"):
            continue
        l, m = build(c, load(bvh_of(c, cfg.parent)), e); loops.append(l); report[c["id"]] = dict(energy=l["energie"], **m)
        print(c["id"], json.dumps(m))
    if not loops:
        die("no loop to build")
    out = dict(version=1, knochen=17, parent=PARENT, joints=J.round(4).tolist(), quat="x y z w, local", loops=loops)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    tmp = a.out.with_suffix(".tmp"); tmp.write_text(json.dumps(out, separators=(",", ":"))); tmp.replace(a.out)
    (a.report or a.out.with_suffix(".report.json")).write_text(json.dumps(report, indent=1))
    print(a.out)


if __name__ == "__main__":
    main()
