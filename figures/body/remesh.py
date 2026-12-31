#!/usr/bin/env python3
"""Generated models are double shells that cross themselves after simplification: voxel remesh to one outer surface,
decimate, unwrap, transfer the colour. Runs in Blender (BLENDER or PATH).
  remesh.py IN.glb OUT.glb FACES"""
import pathlib, sys
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent.parent)]
from common import die, need, run_in_blender


def main(argv):
    if len(argv) != 3 or not argv[2].isdigit():
        die("usage: remesh.py IN.glb OUT.glb FACES")
    need(argv[0], "model")
    run_in_blender(__file__, argv)


def work(src, out, faces):
    import bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    old = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]

    def active(o):
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    active(old)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    H = max(old.dimensions)
    new = old.copy(); new.data = old.data.copy(); new.parent = None; bpy.context.collection.objects.link(new)
    active(new)
    new.data.remesh_voxel_size = H * .0045; bpy.ops.object.voxel_remesh()
    # keep the outer surfaces: inner walls of the double shell come out as their own inward facing parts
    bm = bmesh.new(); bm.from_mesh(new.data); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    seen = set(); drop = []
    for f in bm.faces:
        if f in seen: continue
        stack = [f]; seen.add(f); part = []
        while stack:
            g = stack.pop(); part.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in seen: seen.add(h); stack.append(h)
        vol = sum(g.verts[0].co.dot(g.verts[1].co.cross(g.verts[2].co)) for g in part) / 6
        print("part", len(part), round(vol, 5))
        if vol < 0 or len(part) < 200: drop += part
    bmesh.ops.delete(bm, geom=drop, context="FACES"); bm.to_mesh(new.data); bm.free()
    m = new.modifiers.new("s", "CORRECTIVE_SMOOTH"); m.factor = .5; m.iterations = 3; m.use_only_smooth = True; bpy.ops.object.modifier_apply(modifier="s")
    m = new.modifiers.new("d", "DECIMATE"); m.ratio = min(1.0, faces / len(new.data.polygons)); bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.object.shade_smooth()
    while new.data.uv_layers: new.data.uv_layers.remove(new.data.uv_layers[0])
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.003); bpy.ops.object.mode_set(mode="OBJECT")
    img = bpy.data.images.new("colour", 2048, 2048)
    mat = bpy.data.materials.new("figure"); mat.use_nodes = True; nt = mat.node_tree
    tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = img; nt.links.new(tx.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = .9; nt.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0
    new.data.materials.clear(); new.data.materials.append(mat); nt.nodes.active = tx
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 1
    sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = True
    sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = H * .012; sc.render.bake.max_ray_distance = H * .03; sc.render.bake.margin = 8
    for s in old.data.materials:   # colour only: a metallic source would bake black
        b = s.node_tree.nodes.get("Principled BSDF")
        for link in list(b.inputs["Metallic"].links): s.node_tree.links.remove(link)
        b.inputs["Metallic"].default_value = 0
    active(new); old.select_set(True)
    bpy.ops.object.bake(type="DIFFUSE")
    img.pack(); bpy.data.objects.remove(old)
    active(new)
    bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format="JPEG")
    print("faces", len(new.data.polygons))


if __name__ == "__main__":
    try:
        import bpy
    except ImportError:
        main(sys.argv[1:])
    else:
        src, out, faces = sys.argv[sys.argv.index("--") + 1:]
        work(src, out, int(faces))
