#!/usr/bin/env python3
"""Stills of a model: front, three-quarter, back, face. Cycles on the CPU, few samples. Runs in Blender (BLENDER or PATH).
  render.py IN.glb OUTPREFIX"""
import math, pathlib, sys
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent.parent)]
from common import die, need, run_in_blender


def work(src, out):
    import mathutils
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    o = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
    cs = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
    lo = min(c.z for c in cs); hi = max(c.z for c in cs); H = hi - lo
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.cycles.device = "CPU"; sc.render.threads_mode = "FIXED"; sc.render.threads = 6
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.45, .45, .5, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.1
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sc.collection.objects.link(sun); sun.data.energy = 2.5; sun.rotation_euler = (math.radians(50), 0, math.radians(25))
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = "ORTHO"

    def shot(name, ang, z, scale, w_, h_):
        cam.data.ortho_scale = scale
        d = mathutils.Vector((math.sin(ang), -math.cos(ang), 0))
        cam.location = d * 5 + mathutils.Vector((0, 0, z)); cam.rotation_euler = (math.radians(90), 0, ang)
        sc.render.resolution_x, sc.render.resolution_y = w_, h_; sc.render.filepath = f"{out}_{name}.png"; bpy.ops.render.render(write_still=True)
    shot("front", 0, lo + H / 2, H * 1.05, 600, 900)
    shot("threequarter", math.radians(40), lo + H / 2, H * 1.05, 600, 900)
    shot("back", math.pi, lo + H / 2, H * 1.05, 600, 900)
    shot("face", math.radians(12), hi - H * .11, H * .25, 800, 800)


if __name__ == "__main__":
    try:
        import bpy
    except ImportError:
        if len(sys.argv) != 3:
            die("usage: render.py IN.glb OUTPREFIX")
        need(sys.argv[1], "model")
        run_in_blender(__file__, [sys.argv[1], str(pathlib.Path(sys.argv[2]).resolve())])
    else:
        work(*sys.argv[sys.argv.index("--") + 1:])
