#!/usr/bin/env python3
"""Bakes the reference picture into the front of the model's base colour texture (the 3D step blurs faces and patterns).
  bake.py IN.glb REFERENCE.png OUT.glb
A perspective camera is fitted by silhouette overlap, a dense optical flow aligns the details (head enlarged four times),
then every texel the camera sees takes the picture's colour. The picture needs a smooth plain background."""
import argparse, pathlib
import _env
from common import die, need, need_module

need_module("numpy")
need_module("scipy")
need_module("cv2", "opencv-python-headless")
import numpy as np, cv2
from scipy.optimize import minimize
import glb


def subject_mask(img):
    """everything away from the smooth background (per row, as it may have a gradient), largest component"""
    rand = np.concatenate([img[:, :8], img[:, -8:]], 1).astype(float)
    bg = np.median(rand, axis=1, keepdims=True)
    m = (np.abs(img - bg).max(2) > 16).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9))); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2:
        die("no figure found in the reference picture (it needs a plain background)")
    return (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model"); a.add_argument("reference"); a.add_argument("out", type=pathlib.Path)
    a.add_argument("--blur", choices=("normalised", "plain"), default="normalised", help="normalised: borders of the UV charts keep their full weight")
    a.add_argument("--only-above", type=float, default=None, metavar="FRACTION",
                   help="bake only above this share of the height, e.g. 0.827 = head and collar (dark clothes pick up the grey background)")
    a.add_argument("--gutter", choices=("nearest", "none"), default="nearest", help="fill between the UV charts with the nearest chart colour")
    a = a.parse_args()
    src = need(a.model, "model")
    P, UV, F, tex, _ = glb.read(src)
    img = cv2.imread(str(need(a.reference, "reference picture")))
    if img is None:
        die(f"not a picture: {a.reference}")
    H, W = img.shape[:2]
    m = subject_mask(img)
    ys, xs = np.nonzero(m); bx = (xs.min(), xs.max(), ys.min(), ys.max())
    lo, hi = P.min(0), P.max(0)
    sx = (bx[1] - bx[0]) / (hi[0] - lo[0]); sy = (bx[3] - bx[2]) / (hi[1] - lo[1])
    XY = np.c_[bx[0] + (P[:, 0] - lo[0]) * sx, bx[2] + (hi[1] - P[:, 1]) * sy]

    def render(XY):
        z = np.full((H, W), -1e9); col = np.zeros((H, W, 3), np.uint8)
        for f in F:
            p = XY[f]; x0, y0 = np.floor(p.min(0)).astype(int).clip(0); x1, y1 = np.ceil(p.max(0)).astype(int); x1, y1 = min(x1, W - 1), min(y1, H - 1)
            if x1 < x0 or y1 < y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); a_, b, c = p
            d = (b[1] - c[1]) * (a_[0] - c[0]) + (c[0] - b[0]) * (a_[1] - c[1])
            if abs(d) < 1e-9:
                continue
            l0 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d; l1 = ((c[1] - a_[1]) * (gx - c[0]) + (a_[0] - c[0]) * (gy - c[1])) / d; l2 = 1 - l0 - l1
            ins = (l0 >= -1e-3) & (l1 >= -1e-3) & (l2 >= -1e-3)
            if not ins.any():
                continue
            dz = l0 * P[f[0], 2] + l1 * P[f[1], 2] + l2 * P[f[2], 2]; ins &= dz > z[gy, gx]
            if not ins.any():
                continue
            uv = (l0[ins][:, None] * UV[f[0]] + l1[ins][:, None] * UV[f[1]] + l2[ins][:, None] * UV[f[2]]) % 1
            z[gy[ins], gx[ins]] = dz[ins]; col[gy[ins], gx[ins]] = tex[(uv[:, 1] * (tex.shape[0] - 1)).astype(int), (uv[:, 0] * (tex.shape[1] - 1)).astype(int)][:, ::-1]
        return z, col

    # fit a perspective camera: yaw, pitch, 1/distance, scales, offsets, by silhouette overlap
    C = (lo + hi) / 2

    def project(q):
        yaw, pit, kd, lsx, lsy, ox, oy = q
        c, s_ = np.cos(yaw), np.sin(yaw); R = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]); c, s_ = np.cos(pit), np.sin(pit); R = np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]]) @ R
        Q = (P - C) @ R.T; f = 1 / (1 - kd * Q[:, 2])
        return np.c_[W / 2 + Q[:, 0] * f * sx * np.exp(lsx) + ox, H / 2 - Q[:, 1] * f * sy * np.exp(lsy) + oy]
    small = cv2.resize(m, (W // 3, H // 3), interpolation=cv2.INTER_NEAREST)

    def error(q):
        pts = (project(q) / 3 * 8).astype(np.int32); sil = np.zeros_like(small)
        for f in F:
            cv2.fillConvexPoly(sil, pts[f], 1, cv2.LINE_8, 3)
        return 1 - (sil & small).sum() / (sil | small).sum()
    q0 = np.array([0, 0, .1, 0, 0, (bx[0] + bx[1]) / 2 - W / 2, (bx[2] + bx[3]) / 2 - H / 2], float)
    step = np.array([.15, .12, .15, .05, .05, 25, 25])
    for k in range(3):
        r = minimize(error, q0, method="Nelder-Mead", options={"initial_simplex": np.vstack([q0, q0 + np.diag(step / (k + 1))]), "maxiter": 500, "xatol": 1e-3, "fatol": 1e-5}); q0 = r.x
    print("camera fit", q0.round(3), "silhouette overlap", round(float(1 - r.fun), 3), "(below 0.85: look at the result closely)")
    XY = project(q0)
    z, col = render(XY)

    # fine alignment: dense flow mesh colour -> reference, once for the whole figure and once enlarged for the head
    def flow(a_, b, cover, sig):
        dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1)
        fl = dis.calc(cv2.equalizeHist(a_), cv2.equalizeHist(b), None)
        return np.dstack([cv2.GaussianBlur(fl[:, :, i] * cover, (0, 0), sig) / np.maximum(cv2.GaussianBlur(cover, (0, 0), sig), 1e-3) for i in range(2)])
    ga = cv2.cvtColor(col, cv2.COLOR_BGR2GRAY); gb = np.where(m > 0, cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), 0).astype(np.uint8)
    cover = (z > -1e8).astype(np.float32); fl = flow(ga, gb, cover, 4)
    # head: the top 16 percent of the figure, four times enlarged
    ys_, xs_ = np.nonzero(cover); y0 = ys_.min(); y1 = int(y0 + .16 * (ys_.max() - y0)); hx = xs_[ys_ < y1]; x0, x1 = max(hx.min() - 20, 0), min(hx.max() + 20, W); y0 = max(y0 - 12, 0)
    big = lambda im, i=cv2.INTER_CUBIC: cv2.resize(im[y0:y1, x0:x1], None, fx=4, fy=4, interpolation=i)
    fk = flow(big(ga), big(gb), big(cover, cv2.INTER_NEAREST), 14)
    fk = cv2.resize(fk, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA) / 4
    ramp = np.clip((y1 - np.arange(y0, y1)) / 25, 0, 1)[:, None, None]
    fl[y0:y1, x0:x1] = fl[y0:y1, x0:x1] * (1 - ramp) + fk * ramp

    # bake: every texel of the base colour that the front camera sees takes the reference's colour
    tri = P[F]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); VN = np.zeros_like(P)
    for k in range(3):
        np.add.at(VN, F[:, k], fn)
    _, inv = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); acc = np.zeros((inv.max() + 1, 3)); np.add.at(acc, inv, VN); VN = acc[inv]
    VN /= np.linalg.norm(VN, axis=1, keepdims=True) + 1e-12
    TH, TW = tex.shape[:2]; pos = np.full((TH, TW, 3), np.nan, np.float32); nz = np.zeros((TH, TW), np.float32); xy = np.zeros((TH, TW, 2), np.float32)
    for f in F:
        p = UV[f] * [TW - 1, TH - 1]; lo_ = np.floor(p.min(0) - 1).astype(int).clip(0); hi_ = np.ceil(p.max(0) + 1).astype(int); hi_ = np.minimum(hi_, [TW - 1, TH - 1])
        gx, gy = np.meshgrid(np.arange(lo_[0], hi_[0] + 1), np.arange(lo_[1], hi_[1] + 1)); A, B, C_ = p
        d = (B[1] - C_[1]) * (A[0] - C_[0]) + (C_[0] - B[0]) * (A[1] - C_[1])
        if abs(d) < 1e-9:
            continue
        l0 = ((B[1] - C_[1]) * (gx - C_[0]) + (C_[0] - B[0]) * (gy - C_[1])) / d; l1 = ((C_[1] - A[1]) * (gx - C_[0]) + (A[0] - C_[0]) * (gy - C_[1])) / d; l2 = 1 - l0 - l1
        ins = (l0 >= -.02) & (l1 >= -.02) & (l2 >= -.02); w = np.stack([l0[ins], l1[ins], l2[ins]], 1)
        pos[gy[ins], gx[ins]] = w @ P[f]; nz[gy[ins], gx[ins]] = w @ VN[f, 2]; xy[gy[ins], gx[ins]] = w @ XY[f]
    ok = ~np.isnan(pos[:, :, 0]); ij = xy.round().astype(int); ij[:, :, 0] = ij[:, :, 0].clip(0, W - 1); ij[:, :, 1] = ij[:, :, 1].clip(0, H - 1)
    T = (xy + fl[ij[:, :, 1], ij[:, :, 0]]).astype(np.float32)
    zs = z.astype(np.float32); vis = np.nan_to_num(pos[:, :, 2], nan=-1e9) >= zs[ij[:, :, 1], ij[:, :, 0]] - .022 * (hi[1] - lo[1])
    sampled = cv2.remap(img, T[:, :, 0], T[:, :, 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    inner = cv2.remap(cv2.erode(m, np.ones((5, 5))).astype(np.float32), T[:, :, 0], T[:, :, 1], cv2.INTER_LINEAR)
    s = np.clip((nz - .2) / .4, 0, 1); weight = s * s * (3 - 2 * s) * (vis & ok) * (inner > .9)
    if a.blur == "normalised":
        cnt = cv2.GaussianBlur(ok.astype(np.float32), (0, 0), 2)
        weight = cv2.GaussianBlur(weight.astype(np.float32), (0, 0), 2) / np.maximum(cnt, 1e-3) * ok
    else:
        weight = cv2.GaussianBlur(weight.astype(np.float32), (0, 0), 2) * ok
    if a.only_above is not None:
        weight *= np.clip(((np.nan_to_num(pos[:, :, 1], nan=-1e9) - lo[1]) / (hi[1] - lo[1]) - a.only_above) * 60, 0, 1)
    new = (tex[:, :, ::-1] * (1 - weight[:, :, None]) + sampled * weight[:, :, None]).clip(0, 255).astype(np.uint8)
    if a.gutter == "nearest":
        _, lab_ = cv2.distanceTransformWithLabels((~ok).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        lut = np.zeros((lab_.max() + 1, 3), np.uint8); lut[lab_[ok]] = new[ok]; new[~ok] = lut[lab_[~ok]]
    print("texels taken from the picture", round(float((weight > .5).sum() / ok.sum()), 3))
    glb.replace_base_colour(src, cv2.imencode(".jpg", new, [cv2.IMWRITE_JPEG_QUALITY, 93])[1].tobytes(), a.out)
    print(a.out)


if __name__ == "__main__":
    main()
