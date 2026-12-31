#!/usr/bin/env python3
"""Weld and collapse-decimate keeping UVs and textures. Runs in Blender (BLENDER or PATH).
  decimate.py IN.glb OUT.glb --tris 16000
  decimate.py IN.glb OUT.glb --budget body=24000,head=11000,hands=5000     head and hands keep more triangles (A-pose)"""
import argparse, pathlib, sys
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent.parent)]
from common import die, need, run_in_blender


def arguments(argv):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model"); a.add_argument("out")
    g = a.add_mutually_exclusive_group(required=True)
    g.add_argument("--tris", type=int); g.add_argument("--budget")
    a.add_argument("--head-above", type=float, default=.835, help="share of the height")
    a.add_argument("--hands-beyond", type=float, default=.235, help="distance from the middle as share of the height (between .4 and .6 up)")
    a = a.parse_args(argv)
    if a.budget:
        try:
            a.budget = {k: int(v) for k, v in (x.split("=") for x in a.budget.split(","))}
        except ValueError:
            die("--budget looks like body=24000,head=11000,hands=5000")
        if set(a.budget) != {"body", "head", "hands"}:
            die("--budget needs body, head and hands")
    return a


def work(a):
    import bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=a.model)
    o = max((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: len(o.data.polygons))
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if a.budget:
        bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    count = lambda: sum(len(p.vertices) - 2 for p in o.data.polygons)
    before = count()
    if a.budget:
        M = o.matrix_world; pts = [M @ v.co for v in o.data.vertices]
        lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]; H = hi[2] - lo[2]; mx = (lo[0] + hi[0]) / 2

        def part(p):
            y = (p.z - lo[2]) / H
            if y > a.head_above: return "head"
            if abs(p.x - mx) / H > a.hands_beyond and .40 < y < .60: return "hands"
            return "body"
        for name in ("body", "head", "hands"):
            goal = a.budget[name]
            bpy.ops.object.mode_set(mode="EDIT"); bm = bmesh.from_edit_mesh(o.data)
            for seq in (bm.verts, bm.edges, bm.faces):
                for e in seq: e.select = False
            n = 0
            for f in bm.faces:
                if part(M @ f.calc_center_median()) == name: f.select_set(True); n += 1
            bmesh.update_edit_mesh(o.data)
            if n > goal: bpy.ops.mesh.decimate(ratio=goal / n)
            bpy.ops.object.mode_set(mode="OBJECT"); print(name, n, "->", min(n, goal))
    elif before > a.tris:
        m = o.modifiers.new("d", "DECIMATE"); m.ratio = a.tris / before; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=m.name)
    for p in o.data.polygons: p.use_smooth = True
    print("triangles", before, "->", count(), "vertices", len(o.data.vertices))
    bpy.ops.export_scene.gltf(filepath=a.out, export_format="GLB", use_selection=True, export_image_format="JPEG", export_image_quality=92, export_animations=False)


if __name__ == "__main__":
    try:
        import bpy
    except ImportError:
        a = arguments(sys.argv[1:])
        need(a.model, "model")
        run_in_blender(__file__, sys.argv[1:])
    else:
        work(arguments(sys.argv[sys.argv.index("--") + 1:]))
