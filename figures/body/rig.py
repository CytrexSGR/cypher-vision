#!/usr/bin/env python3
"""Textured A-pose model -> rigged crowd figure: a near (6000) and a mid (1500 triangles) mesh, each with its own texture,
brought into the rest skeleton of the dances, two bones per vertex (attribute _SKIN = bone a, bone b, weight of b).
  rig.py IN.glb OUT.glb [--fix fix.json] [--debug joints.png] [--hand 0.9]
fix.json corrects the automatic joints (figure 1.76 tall, feet 0): {"neck": 1.46, "shoulder": [0.19, 1.38], "hand": [0.55, 0.8], "hip": 0.93}
and patches colour where a hole shows the layer beneath: "patches": [[y from, y to, 1 front or -1 back]]
The stage loads them as media/m3d_gast_1.glb ... m3d_gast_8.glb."""
import argparse, json, pathlib
import _env
from common import die, need, need_module

need_module("numpy")
need_module("scipy")
need_module("cv2", "opencv-python-headless")
need_module("skimage", "scikit-image")
xatlas = need_module("xatlas")
fast_simplification = need_module("fast_simplification", "fast-simplification")
import numpy as np, cv2
from scipy.spatial import cKDTree
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage import measure
import glb
from joints import HEIGHT, normalise, samples, vnormals, auto_joints
from skeleton import J, CHILD


def weights(P, F, R):
    """17 weights per vertex from the bones of the A-pose mesh, smoothed over the surface"""
    key = np.round(P * 2000).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); Q = P[first]; m = len(Q)
    E = inv[np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]]; E = np.r_[E, E[:, ::-1]]; E = E[E[:, 0] != E[:, 1]]
    rad = np.array([.17, .16, .18, .07, .2, .075, .065, .06, .075, .065, .06, .11, .09, .09, .11, .09, .09])
    ends = []
    for b in range(17):
        if CHILD[b] >= 0: ends.append(R[CHILD[b]])
        elif b == 4: ends.append(np.array([0, HEIGHT - .1, R[4][2]]))
        elif b in (7, 10): ends.append(R[b] + (R[b] - R[b - 1]) * .6)
        else: ends.append(np.array([R[b][0], .03, R[b][2] + .12]))
    D = np.zeros((m, 17))
    for b in range(17):
        a, e = R[b], ends[b]; ab = e - a; t = np.clip((Q - a) @ ab / (ab @ ab + 1e-12), 0, 1); D[:, b] = np.linalg.norm(Q - a - t[:, None] * ab, axis=1) / rad[b]
    hy = R[11][1]
    for b in range(11, 17): D[(Q[:, 1] > hy + .02) | ((Q[:, 0] < -.01) if b < 14 else (Q[:, 0] > .01)), b] = 1e9
    for b in range(5, 11):
        s = 1 if b < 8 else -1; D[Q[:, 0] * s < abs(R[5][0]) * .72, b] = 1e9
    best = D.argmin(1); best[Q[:, 1] > R[3][1] + .03] = 4
    foot = Q[:, 1] < R[13][1] - .02; best[foot] = np.where(Q[foot, 0] > 0, 13, 16)
    W = np.eye(17)[best]; fixed = foot | (Q[:, 1] > R[3][1] + .07)
    deg = np.bincount(E[:, 0], minlength=m)[:, None]
    for _ in range(14):
        A = np.zeros_like(W); np.add.at(A, E[:, 0], W[E[:, 1]]); X = .4 * W + .6 * A / np.maximum(deg, 1); W = np.where(fixed[:, None] | (deg == 0), W, X)
    return W[inv]


def rot(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


def to_rest(P, W, R, hand):
    """from the A-pose mesh into the rest skeleton of the dances: per bone turn and stretch along the bone, blended by the weights"""
    mats = []
    for b in range(17):
        c = CHILD[b]; src = b
        if c < 0 and b in (7, 10): src, c = b - 1, b
        if c >= 0:
            a, d = R[c] - R[src], J[c] - J[src]; M = rot(a, d)
            u = a / np.linalg.norm(a); S = np.eye(3) + (np.linalg.norm(d) / np.linalg.norm(a) - 1) * np.outer(u, u)
            if b in (7, 10): S = np.eye(3) * hand
            elif b in (0, 1, 2): M = np.eye(3); S = np.diag([1, (J[c][1] - J[src][1]) / a[1], 1])
            elif b == 3: M = np.eye(3); S = np.eye(3)
            mats.append((M @ S, R[b], J[b]))
        elif b in (13, 16): mats.append((np.diag([1, J[b][1] / R[b][1], 1]), R[b], J[b]))
        else: mats.append((np.eye(3), R[b], J[b]))
    mats[4] = (np.eye(3), R[3], J[3])                             # the head follows the neck as one piece
    Q = np.zeros_like(P)
    for b, (M, a, t) in enumerate(mats): Q += W[:, b:b + 1] * ((P - a) @ M.T + t)
    return Q


def bake_colour(nP, nF, nU, T, tree, col, patches=()):
    """every texel of a low mesh takes the colour of the nearest point of the full model (position and normal)"""
    pos = np.zeros((T, T, 6), np.float32); ok = np.zeros((T, T), bool)
    nN = vnormals(nP, nF)
    for f, uv in zip(nF, nU):
        p = np.c_[uv[:, 0], 1 - uv[:, 1]] * T - .5; l = np.floor(p.min(0) - 1).astype(int).clip(0); h = np.minimum(np.ceil(p.max(0) + 1).astype(int), T - 1)
        gx, gy = np.meshgrid(np.arange(l[0], h[0] + 1), np.arange(l[1], h[1] + 1)); a, b, c = p
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        l0 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / den; l1 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / den; l2 = 1 - l0 - l1
        ins = (l0 >= -.05) & (l1 >= -.05) & (l2 >= -.05); ww = np.stack([l0[ins], l1[ins], l2[ins]], 1)
        pos[gy[ins], gx[ins]] = np.c_[ww @ nP[f], ww @ nN[f]]; ok[gy[ins], gx[ins]] = True
    q = pos[ok]; qn = q[:, 3:] / (np.linalg.norm(q[:, 3:], axis=1, keepdims=True) + 1e-12)
    _, i = tree.query(np.c_[q[:, :3], qn * .012], k=9, workers=4)   # median of the nearest: no stray specks
    img = np.zeros((T, T, 3), np.uint8); pick = np.median(col[i], 1)
    head = q[:, 1] > 1.47; pick[head] = np.median(col[i[head, :3]], 1)   # faces keep their detail
    # patches by hand (fix.json 'patches'): where the raw net had a hole, the layer beneath shows; foreign hues get the area's colour
    for y0, y1, side in patches:
        m = (q[:, 1] > y0) & (q[:, 1] < y1) & (q[:, 2] * side > 0) & (np.abs(q[:, 0]) < .22)
        tone = pick[m] / (pick[m].sum(1, keepdims=True) + 1); want = np.median(tone, 0); foreign = np.abs(tone - want).sum(1) > .2
        if foreign.any() and (~foreign).any():
            ref = np.flatnonzero(m)[~foreign]; _, j = cKDTree(q[ref, :3]).query(q[np.flatnonzero(m)[foreign], :3]); pick[np.flatnonzero(m)[foreign]] = pick[ref[j]]
    img[ok] = pick.astype(np.uint8)
    mask = ok.copy()                                              # margins: grow the islands outwards
    for _ in range(8):
        g = cv2.dilate(img, np.ones((3, 3))); gm = cv2.dilate(mask.astype(np.uint8), np.ones((3, 3))) > 0; img[gm & ~mask] = g[gm & ~mask]; mask = gm
    return cv2.imencode(".jpg", img[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 92])[1].tobytes()


def hull(S, h=.005):
    """one closed outer skin from surface samples: generated meshes are double layered and holed. Filled voxel volume,
    softened, marching cubes."""
    lo = S.min(0) - 5 * h; i = ((S - lo) / h).round().astype(int); vol = np.zeros(i.max(0) + 6, bool); vol[tuple(i.T)] = True
    # cuffs, hem and neck are open, so a 3d fill leaks; a horizontal cut through body or limb is a closed ring, so fill slice by slice
    plus = ndimage.generate_binary_structure(2, 1)

    def fill(area):
        ring = np.pad(area, 4); z = ndimage.binary_fill_holes(ndimage.binary_dilation(ring, plus, 3))
        area |= ndimage.binary_erosion(z, plus, 3)[4:-4, 4:-4]
    middle = int(round(-lo[0] / h))
    for y in range(vol.shape[1]):
        # two legs are filled one by one, or closing would web them together
        if lo[1] + y * h < .5 * HEIGHT and not vol[middle - 2:middle + 3, y, :].any(): fill(vol[:middle, y, :]); fill(vol[middle:, y, :])
        else: fill(vol[:, y, :])
    print("volume in litres", round(float(vol.sum()) * h ** 3 * 1000, 1))
    V, G, _, _ = measure.marching_cubes(ndimage.gaussian_filter(vol.astype(np.float32), 1.3), .5); V = V * h + lo; G = G.astype(np.int64)
    n, lab = connected_components(coo_matrix((np.ones(len(G) * 2), (np.r_[G[:, 0], G[:, 1]], np.r_[G[:, 1], G[:, 2]])), shape=(len(V),) * 2), directed=False)
    G = G[lab[G[:, 0]] == np.bincount(lab[G[:, 0]]).argmax()]; used, G = np.unique(G, return_inverse=True); V, G = V[used], G.reshape(-1, 3)
    if np.einsum("ij,ij->i", V[G[:, 0]], np.cross(V[G[:, 1]], V[G[:, 2]])).sum() < 0: G = G[:, ::-1]
    return V, G


def reduce(P, F, n):
    """the net at n faces (quadric error), then its uv charts"""
    Q, G = fast_simplification.simplify(P.astype(np.float32), F.astype(np.int64), target_count=n, agg=5)
    Q = Q.astype(np.float64); G = G.astype(np.int64)
    # the head gets twice the texels per metre, the camera comes close to faces: unwrap a copy with the head blown up
    neck = np.array([0, 1.45, 0]); big = neck + (Q - neck) * (1 + np.clip((Q[:, 1:2] - 1.45) / .05, 0, 1))
    atlas = xatlas.Atlas(); atlas.add_mesh(big.astype(np.float32), G.astype(np.uint32))
    o = xatlas.ChartOptions(); o.max_cost = 16; p = xatlas.PackOptions(); p.resolution = 1024; p.padding = 4; p.bilinear = True
    atlas.generate(o, p); vmap, idx, uv = atlas[0]
    return Q, vmap[idx].astype(np.int64), uv[idx].astype(np.float64)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model"); a.add_argument("out", type=pathlib.Path)
    a.add_argument("--fix", help="JSON with corrected joints"); a.add_argument("--debug", type=pathlib.Path, help="picture of the joints on the model")
    a.add_argument("--hand", type=float, default=.9, help="hand size factor (measure with hands.py)")
    a.add_argument("--near", type=int, default=6000); a.add_argument("--mid", type=int, default=1500)
    a = a.parse_args()
    P, UV, F, tex, _ = glb.read(need(a.model, "model"))
    fix = json.loads(need(a.fix, "joint corrections").read_text()) if a.fix else {}
    P = normalise(P)
    # one outer skin, simplified and unwrapped per level
    ks, w = samples(P, F, 1500000); SP = (P[F[ks]] * w[:, :, None]).sum(1); suv = (UV[F[ks]] * w[:, :, None]).sum(1) % 1
    key = np.round(P * 4000).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); WF = inv[F]
    SN = (vnormals(P[first], WF)[WF[ks]] * w[:, :, None]).sum(1); SN /= np.linalg.norm(SN, axis=1, keepdims=True) + 1e-12
    V, G = hull(SP)
    d = {name: reduce(V, G, n) for name, n in (("nah", a.near), ("mitte", a.mid))}
    col = tex[(suv[:, 1] * (tex.shape[0] - 1)).astype(int), (suv[:, 0] * (tex.shape[1] - 1)).astype(int)]
    # colours only from what lies on the outside; inner layers would show as dark spots
    outside = cKDTree(V).query(SP, workers=4)[0] < .009; print("outer samples", round(float(outside.mean()), 3))
    SP, SN, col = SP[outside], SN[outside], col[outside]
    tree = cKDTree(np.c_[SP, SN * .012])
    patches = fix.get("patches", ())
    jpgs = [bake_colour(*d["nah"], 1024, tree, col, patches), bake_colour(*d["mitte"], 512, tree, col, patches)]
    k2, w2 = samples(P, F, 200000, 3); R = auto_joints((P[F[k2]] * w2[:, :, None]).sum(1), fix)
    if a.debug:                                                   # for the eye: the joints on the front of the model
        front = np.full((940, 800, 3), 235, np.uint8); order = np.argsort(SP[:, 2])[::2]; px = lambda p: (int(400 + p[0] * 500), int(920 - p[1] * 500))
        front[(920 - SP[order, 1] * 500).astype(int).clip(0, 939), (400 + SP[order, 0] * 500).astype(int).clip(0, 799)] = col[order][:, ::-1]
        for b in range(17):
            if CHILD[b] >= 0: cv2.line(front, px(R[b]), px(R[CHILD[b]]), (0, 255, 0), 1)
            cv2.circle(front, px(R[b]), 4, (0, 0, 255), -1)
        a.debug.parent.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(a.debug), front)
    out = {}
    for name in ("nah", "mitte"):
        V, T_, U = d[name]
        W = weights(V, T_, R)
        # where the raw net grew a hand or forearm onto hip or thigh, a raised arm would draw a flap: those faces go
        low = W[:, [6, 7, 9, 10]].sum(1) > .5; trunk = W[:, [0, 1, 11, 12, 13, 14, 15, 16]].sum(1) > .5
        keep = ~(low[T_].any(1) & trunk[T_].any(1)); print(name, "bridges cut", int((~keep).sum()))
        Q = to_rest(V, W, R, a.hand)
        T_, U = T_[keep], U[keep]; N = vnormals(Q, T_)
        two = np.argsort(-W, 1)[:, :2]; wv = np.take_along_axis(W, two, 1); S = np.c_[two, wv[:, 1] / wv.sum(1)]
        corner = np.c_[T_.ravel(), np.round(U.reshape(-1, 2) * 8192)]; uq, ci, cinv = np.unique(corner, axis=0, return_index=True, return_inverse=True)
        vi = T_.ravel()[ci]; uvs = U.reshape(-1, 2)[ci]; uvs = np.c_[uvs[:, 0], 1 - uvs[:, 1]]
        out[name] = (Q[vi], N[vi], uvs, S[vi], cinv.ravel().reshape(-1, 3))
        print(name, len(T_), "triangles", len(vi), "vertices, height", round(float(Q[:, 1].max() - Q[:, 1].min()), 3))
    # how far the arms have to stand off a broad body: half width of the torso under the armpits
    Q = out["nah"][0]; S = out["nah"][3]
    body = Q[(S[:, 0] < 3) & (Q[:, 1] > 1.02) & (Q[:, 1] < 1.24)]; half = float(np.quantile(np.abs(body[:, 0]), .98)) if len(body) else .17
    hip = Q[((S[:, 0] < 3) | (S[:, 0] >= 11)) & (Q[:, 1] > .82) & (Q[:, 1] < 1.)]; hips = float(np.quantile(np.abs(hip[:, 0]), .98)) if len(hip) else .17
    spread = float(np.clip(np.arcsin(np.clip(max((half - .17) / .42, (hips - .2) / .55), 0, .5)), 0, .35))
    print("torso half width", round(half, 3), "arms open", round(spread, 3))
    glb.write(a.out, out, jpgs, {"offen": spread, "breit": half})
    print(a.out)


if __name__ == "__main__":
    main()
