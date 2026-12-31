"""Surface sampling, vertex normals and the automatic joints of a mesh standing in A-pose (1.76 tall, feet at 0, facing +z)."""
import numpy as np

HEIGHT = 1.76


def normalise(P, height=HEIGHT):
    lo, hi = P.min(0), P.max(0)
    return (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * height / (hi[1] - lo[1])


def samples(P, F, n, seed=1):
    tri = P[F]; area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1); r = np.random.default_rng(seed)
    k = r.choice(len(F), n, p=area / area.sum()); u = r.random((n, 2)); u[u.sum(1) > 1] = 1 - u[u.sum(1) > 1]
    return k, np.c_[1 - u.sum(1), u]


def vnormals(P, F):
    tri = P[F]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); N = np.zeros_like(P)
    for i in range(3):
        np.add.at(N, F[:, i], fn)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def auto_joints(S, fix):
    """17 joints (numbering of the dance skeleton) from surface samples S; `fix` overrides 'neck': y, 'shoulder': [x, y],
    'hand': [x, y], 'hip': y (both sides mirrored)."""
    H = HEIGHT
    box = lambda m: (S[m].min(0) + S[m].max(0)) / 2
    # neck: the narrowest slab between shoulders and face
    ys = np.arange(.755, .875, .006) * H
    w = [np.ptp(S[(np.abs(S[:, 1] - y) < .008) & (np.abs(S[:, 0]) < .2)][:, 0]) for y in ys]
    neck = fix.get("neck", float(ys[int(np.argmin(w))]))
    out = {}
    for side, key in ((1, "l"), (-1, "r")):
        arm = S[(S[:, 0] * side > .2) & (S[:, 1] > .3 * H)]
        x = arm[:, 0] * side; tip = arm[x > np.quantile(x, .985)].mean(0)
        sch = np.array(fix.get("shoulder", [.19, neck - .075])); shoulder = np.array([sch[0] * side, sch[1], 0])
        tipf = np.array([fix["hand"][0] * side, fix["hand"][1], tip[2]]) if "hand" in fix else tip
        d = tipf - shoulder; wrist = shoulder + d * .76; elbow = shoulder + d * .40
        for p in (wrist, elbow):   # the arm's own depth there
            near = S[(np.abs(S[:, 0] - p[0]) < .03) & (np.abs(S[:, 1] - p[1]) < .03)]
            if len(near) > 10:
                p[2] = (near[:, 2].min() + near[:, 2].max()) / 2
        z = S[(np.abs(S[:, 0]) < .12) & (np.abs(S[:, 1] - sch[1]) < .03)]; shoulder[2] = (z[:, 2].min() + z[:, 2].max()) / 2
        ankle = box((S[:, 0] * side > .02) & (S[:, 1] > .09) & (S[:, 1] < .13)); ankle[1] = .09
        leg = box((S[:, 0] * side > .01) & (np.abs(S[:, 1] - .29 * H) < .02) & (np.abs(S[:, 0]) < .3)); knee = np.array([leg[0], .29 * H, leg[2] + .005])
        hip = np.array([side * min(max(abs(knee[0]) * .85, .085), .13), fix.get("hip", .53 * H), knee[2]])
        out[key] = [shoulder, elbow, wrist, hip, knee, ankle]
    z = lambda y: (lambda m: (S[m][:, 2].min() + S[m][:, 2].max()) / 2)((np.abs(S[:, 1] - y) < .02) & (np.abs(S[:, 0]) < .08))
    hy = out["l"][3][1]
    spine = [[0, hy + .01, z(hy)]] + [[0, hy + (neck - hy) * k, z(hy + (neck - hy) * k)] for k in (.25, .55)] + [[0, neck, z(neck)], [0, neck + .06, z(neck + .02)]]
    return np.array(spine + out["l"][:3] + out["r"][:3] + out["l"][3:] + out["r"][3:], float)
