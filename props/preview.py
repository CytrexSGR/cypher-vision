#!/usr/bin/env python3
"""Look at a GLB without a graphics card: two views with Blender's CPU renderer.

  preview.py prop.glb preview.png        writes preview_0.png (front) and preview_1.png (turned 40 degrees)

Blender is taken from the PATH or from the BLENDER variable. Made for props of about height 1."""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def inside_blender(src, dst):
    import bpy, mathutils
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = 24
    s.cycles.device = 'CPU'
    s.render.resolution_x = s.render.resolution_y = 512
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.35, .35, .36, 1)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN'))
    sun.data.energy = 3
    sun.rotation_euler = (math.radians(45), 0, math.radians(25))
    s.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    cam.data.lens = 70
    s.collection.objects.link(cam)
    s.camera = cam
    corners = [o.matrix_world @ mathutils.Vector(c) for o in s.objects if o.type == 'MESH' for c in o.bound_box]
    dist = max(2.8, 2.6 * max(v.x for v in corners) * 1.3)
    for n, turn in enumerate((0, 40)):
        a = math.radians(turn)
        target = mathutils.Vector((0, 0, .5))
        cam.location = target + mathutils.Vector((math.sin(a) * dist, -math.cos(a) * dist, dist * .18))
        cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
        s.render.filepath = f'{dst[:-4]}_{n}.png'
        bpy.ops.render.render(write_still=True)


def main():
    if len(sys.argv) != 3 or not sys.argv[2].endswith('.png'):
        sys.exit(__doc__)
    sys.path.insert(0, os.path.join(HERE, '..', 'figures'))
    from common import blender, die
    src, dst = (os.path.abspath(a) for a in sys.argv[1:])
    if not os.path.isfile(src):
        die(f'no such file: {src}')
    r = subprocess.run([blender(), '-b', '--python-exit-code', '1', '-P', os.path.abspath(__file__), '--', src, dst],
                       capture_output=True, text=True)
    if r.returncode or not os.path.exists(f'{dst[:-4]}_1.png'):
        die('Blender failed:\n' + (r.stdout + r.stderr)[-2000:])
    print(f'{dst[:-4]}_0.png\n{dst[:-4]}_1.png')


if __name__ == '__main__':
    try:
        import bpy                                        # only there inside Blender
    except ImportError:
        main()
    else:
        inside_blender(*sys.argv[sys.argv.index('--') + 1:])
