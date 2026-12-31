#!/usr/bin/env python3
"""Synthetic test motion, no real person involved: 8 beats of bouncing, stepping and arm swinging.
  synth.py OUTDIR  -> synthetic.json (format of FORMAT.md), bvh/synth/synth.bvh (same motion as 127-joint names), loops.json"""
import json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from common import die, need_module

need_module("numpy")
need_module("scipy")
import numpy as np
from scipy.spatial.transform import Rotation
from skeleton import J, PARENT, fk
from retarget import POINTS

BPM = 120.0


def motion(beat):
    """beat: array of beat positions, period 8 -> (hip (n,3), quat (n,17,4))"""
    n = len(beat); hip = np.zeros((n, 3)); Q = np.zeros((n, 17, 4)); Q[..., 3] = 1
    w = 2 * np.pi * beat
    hip[:, 0] = .05 * np.sin(w / 2); hip[:, 1] = J[0, 1] - .03 - .025 * np.cos(w)

    def turn(bone, axis, angle):
        Q[:, bone] = (Rotation.from_quat(Q[:, bone]) * Rotation.from_euler(axis, angle[:, None])).as_quat()

    turn(2, "y", .15 * np.sin(w / 4)); turn(4, "x", .08 * np.cos(w))
    for s, arm, leg in ((1, 5, 11), (-1, 8, 14)):
        turn(arm, "z", s * (.35 + .15 * np.cos(w)))
        turn(arm, "x", -.5 * s * np.sin(w / 2))
        turn(arm + 1, "x", -.7 - .3 * np.sin(w / 2 + s))
        lift = np.maximum(0, s * np.sin(w / 2)) ** 2                # one foot after the other leaves the floor
        turn(leg, "x", -.45 * lift - .09); turn(leg + 1, "x", .9 * lift + .18); turn(leg + 2, "x", -.45 * lift - .09)
    return hip, Q


def skeleton_loop(frames=64):
    hip, Q = motion(np.arange(frames) * 8.0 / frames)
    return dict(name="synth", stil="synthetic", frames=frames, beats=8, energie=.5, geeignet=["lauf", "drop"],
                hip=hip.round(4).tolist(), quat=Q.round(5).reshape(-1).tolist())


def points(hip, Q):
    """the 18 points retarget.py reads, taken from the skeleton"""
    P, R = fk(hip, Q)
    at = lambda bone, off: P[:, bone] + R[bone] @ np.array(off, float)
    pts = dict(hipa=P[:, 11], kna=P[:, 12], ana=P[:, 13], toea=at(13, [0, -.06, .15]),
               hipb=P[:, 14], knb=P[:, 15], anb=P[:, 16], toeb=at(16, [0, -.06, .15]),
               chest=P[:, 2], sha=P[:, 5], ela=P[:, 6], haa=P[:, 7], shb=P[:, 8], elb=P[:, 9], hab=P[:, 10],
               head=P[:, 4], crown=at(4, [0, .2, 0]), eyea=at(4, [.03, .1, .09]), eyeb=at(4, [-.03, .1, .09]))
    return {POINTS[k]: v for k, v in pts.items()}


def write_bvh(path, seconds=10.0, fps=30):
    beat = np.arange(int(seconds * fps)) / fps * BPM / 60
    pts = points(*motion(beat))
    head = "HIERARCHY\nROOT joint_000\n{\n OFFSET 0 0 0\n CHANNELS 3 Xposition Yposition Zposition\n"
    for name in pts:
        head += f" JOINT {name}\n {{\n  OFFSET 0 0 0\n  CHANNELS 3 Xposition Yposition Zposition\n }}\n"
    rows = np.concatenate([np.zeros((len(beat), 3))] + [v * 100 for v in pts.values()], 1)        # centimetres
    body = f"MOTION\nFrames: {len(beat)}\nFrame Time: {1 / fps:.6f}\n" + "\n".join(" ".join(f"{x:.4f}" for x in r) for r in rows)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(head + "}\n" + body + "\n")


def main():
    if len(sys.argv) != 2:
        die("usage: synth.py OUTDIR")
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    (out / "synthetic.json").write_text(json.dumps(dict(version=1, knochen=17, parent=PARENT, joints=J.round(4).tolist(), quat="x y z w, local", loops=[skeleton_loop()])))
    write_bvh(out / "bvh" / "synth" / "synth.bvh")
    (out / "loops.json").write_text(json.dumps([{"id": "synth", "bvh": "bvh/synth", "bpm": BPM, "first_beat": 0.0, "style": "synthetic"}], indent=1))
    print(out / "synthetic.json", out / "loops.json")


if __name__ == "__main__":
    main()
