"""Plumb correction. The camera that filmed the dancer is tilted and the pose estimate has no plumb line, so the whole
figure leans. Per clip one fixed rotation about the sideways axis is chosen such that, while a foot stands, the centre of
mass sits above the support area."""
import numpy as np
from skeleton import fk, FLOOR

FPS = 30.0


def mass_centre(hips, shoulders, head, knee_a, knee_b, ankle_a, ankle_b):
    trunk = hips * .5 + shoulders * .5
    return .55 * trunk + .10 * hips + .08 * head + .08 * (shoulders) + .14 * ((knee_a + knee_b) / 2 + hips) / 2 + .05 * (ankle_a + ankle_b) / 2


def tilt(P, a):
    """a > 0: upper body to the back."""
    c, s = np.cos(a), np.sin(a)
    R = np.array([[1, 0, 0], [0, c, s], [0, -s, c]])
    return P @ R.T


def source_tilt(P, I):
    """First guess from the captured joints P (t, k, 3), I = name -> column: over all frames with a standing foot."""
    g = lambda n: P[:, I[n]]
    hm = (g("hipa") + g("hipb")) / 2; sm = (g("sha") + g("shb")) / 2
    S = mass_centre(hm, sm, g("head"), g("kna"), g("knb"), g("ana"), g("anb"))
    leg = np.median(np.linalg.norm(g("hipa") - g("kna"), axis=1) * 2)
    ang = []
    for s, o in (("a", "b"), ("b", "a")):
        an, toe = g("an" + s), g("toe" + s)
        v = np.linalg.norm(np.gradient(an - hm, axis=0), axis=1) * FPS
        stands = (v < .5 * leg) & (an[:, 1] < g("an" + o)[:, 1] + .06 * leg)
        d = S - (an + toe) / 2
        ang += list(np.arctan2(d[stands, 2], d[stands, 1]))
    return float(np.clip(np.median(ang), -.6, .6)) if ang else 0.0


def stance(H, Q):
    """Mass centre against the support area (middle of ankle and toes of the feet on the floor) on the finished result:
    (mean horizontal distance cm, remaining angle front/back, median offset front/back cm)."""
    P, R = fk(H, Q)
    S = mass_centre(P[:, 0], (P[:, 5] + P[:, 8]) / 2, P[:, 4] + [0, .08, 0], P[:, 12], P[:, 15], P[:, 13], P[:, 16])
    high = P[:, [13, 16], 1]
    k = ((high < high.min(1, keepdims=True) + .04) & (high < FLOOR + .09)).astype(float)
    mids = np.stack([P[:, b] + np.einsum("tij,j->ti", R[b], np.array([0, -.06, .07])) for b in (13, 16)], 1)
    some = k.sum(1) > 0
    if not some.any():
        return 0.0, 0.0, 0.0
    m = (mids[some] * k[some][:, :, None]).sum(1) / k[some].sum(1)[:, None]
    d = S[some] - m
    return (float(np.hypot(d[:, 0], d[:, 2]).mean() * 100), float(np.median(np.arctan2(d[:, 2], d[:, 1]))),
            float(np.median(d[:, 2]) * 100))
