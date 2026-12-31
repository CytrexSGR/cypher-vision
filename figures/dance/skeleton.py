"""The 17-bone target skeleton (same as J/PARENT in src/17b-publikum.js) and the forward kinematics of the loader."""
import numpy as np
from scipy.spatial.transform import Rotation

# 0 hips 1 spine 2 chest 3 neck 4 head, 5/6/7 left arm (x+), 8/9/10 right arm, 11/12/13 left leg, 14/15/16 right leg
J = [[0, .95, 0], [0, 1.08, 0], [0, 1.24, 0], [0, 1.46, 0], [0, 1.52, 0]]
for _s in (1, -1):
    J += [[_s * .2, 1.41, 0], [_s * .235, 1.13, 0], [_s * .255, .87, .01]]
for _s in (1, -1):
    J += [[_s * .095, .93, 0], [_s * .105, .505, 0], [_s * .11, .085, 0]]
J = np.array(J)
PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15]
MIRROR = [0, 1, 2, 3, 4, 8, 9, 10, 5, 6, 7, 14, 15, 16, 11, 12, 13]
CHILD = [1, 2, 3, 4, -1, 6, 7, -1, 9, 10, -1, 12, 13, -1, 15, 16, -1]
THIGH = np.linalg.norm(J[11] - J[12])
SHIN = np.linalg.norm(J[12] - J[13])
FLOOR = J[13, 1]                                    # height of the ankle of a standing foot


def nz(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def fk(hip, Q):
    """world = parent * T(J) R(q) T(-J); hips: T(hip) R(q) T(-J0). Returns joint positions (n,17,3) and world rotations."""
    n = len(hip); R = [None] * 17; P = np.zeros((n, 17, 3))
    for b in range(17):
        r = Rotation.from_quat(Q[:, b]).as_matrix(); p = PARENT[b]
        if p < 0:
            R[b] = r; P[:, b] = hip
        else:
            R[b] = R[p] @ r; P[:, b] = P[:, p] + np.einsum("tij,j->ti", R[p], J[b] - J[p])
    return P, R


def load_loops(path):
    """Reads a dance file (see FORMAT.md) -> (dict, [(loop, hip (n,3), quat (n,17,4))])."""
    import json
    d = json.loads(path.read_text())
    out = [(l, np.array(l["hip"], float), np.array(l["quat"], float).reshape(l["frames"], 17, 4)) for l in d["loops"]]
    return d, out


def seam(P):
    """Jump from the last frame to the first against the steps inside the loop: (seam cm, median step cm, ratio seam/mean step)."""
    step = np.linalg.norm(np.roll(P, -1, 0) - P, axis=2).mean(1)
    return float(step[-1] * 100), float(np.median(step) * 100), float(step[-1] / max(step.mean(), 1e-9))
