# Helpers to build small stage props in Blender by hand and to bake them into one textured mesh.
# Use from a script run by Blender:  blender -b -P my_prop.py  (see example_prop.py).
# Model in metres, Z up, front = -Y (glTF: +Z). bake() gives: origin bottom centre, height 1,
# one material with baked 1k colour, occlusion/roughness/metal, normal and emission maps.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix
PI = math.pi

def mat(name, rgb, rough=.5, metal=0.0, emis=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m["c"] = rgb; m["r"] = rough; m["m"] = metal; m["e"] = emis or (0, 0, 0); return m

# colours are linear and deliberately light: the club is dark
def M(k):
    T = {"black": ((.055, .06, .07), .45, .2), "anthracite": ((.13, .14, .17), .5, .3), "grey": ((.3, .32, .35), .5, .4),
         "aluminium": ((.72, .74, .77), .32, .9), "chrome": ((.82, .83, .85), .14, 1.0), "rubber": ((.045, .045, .05), .85, 0),
         "blue": ((.07, .16, .38), .5, .25), "petrol": ((.03, .27, .3), .48, .25), "red": ((.52, .05, .045), .4, .2),
         "yellow": ((.9, .55, .03), .48, .15), "orange": ((.85, .24, .03), .45, .15), "leather": ((.46, .16, .06), .55, 0),
         "velvet": ((.33, .05, .14), .85, 0), "velvet2": ((.42, .08, .19), .85, 0), "wood": ((.42, .22, .09), .55, 0),
         "brass": ((.83, .6, .22), .25, 1.0), "white": ((.75, .76, .74), .45, 0), "inside": ((.55, .7, .75), .6, 0),
         "grille": ((.16, .17, .19), .55, .6), "copper": ((.8, .42, .24), .3, 1.0)}
    c, r, me = T[k]; return mat(k, c, r, me)
def L(k, rgb, s=1.0):  # self-lit
    return mat(k, tuple(v * .5 for v in rgb), .25, 0, tuple(v * s for v in rgb))

def new(bm, name, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; me.materials.append(m); return o

def box(w, d, h, loc, m, rot=(0, 0, 0), bev=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, .45 * min(w, d, h)), segments=1, affect='EDGES', profile=.5)
    return new(bm, "b", m, loc, rot)

def cyl(r, h, loc, m, seg=16, rot=(0, 0, 0), r2=None, caps=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return new(bm, "c", m, loc, rot)

def lathe(profile, loc, m, seg=12, rot=(0, 0, 0)):  # profile = [(r, z), ...] bottom to top
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(2 * PI * i / seg), r * math.sin(2 * PI * i / seg), z)) for i in range(seg)] if r > 1e-5 else [bm.verts.new((0, 0, z))])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            v = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            u = []
            for x in v:
                if x not in u: u.append(x)
            if len(u) >= 3: bm.faces.new(u)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return new(bm, "l", m, loc, rot)

def tube(pts, r, m, seg=6, closed=False):  # along points, closed=True joins the ends
    bm = bmesh.new(); pts = [Vector(p) for p in pts]; n = len(pts); rings = []; before = None
    for i, p in enumerate(pts):
        t = (pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
        t.normalize()
        a = before - t * before.dot(t) if before else t.orthogonal()
        a.normalize(); b = t.cross(a); before = a
        rings.append([bm.verts.new(p + (a * math.cos(2 * PI * k / seg) + b * math.sin(2 * PI * k / seg)) * r) for k in range(seg)])
    for i in range(n if closed else n - 1):
        a, b = rings[i], rings[(i + 1) % n]
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return new(bm, "r", m)

def ring(R, r, loc, m, n=24, seg=6, axis='Z'):
    P = []
    for i in range(n):
        c, s = R * math.cos(2 * PI * i / n), R * math.sin(2 * PI * i / n)
        P.append(Vector((c, s, 0) if axis == 'Z' else (c, 0, s) if axis == 'Y' else (0, c, s)) + Vector(loc))
    return tube(P, r, m, seg, True)

def prism(pts, width, loc, m, bev=0.0):  # side profile (y, z), extruded along x
    bm = bmesh.new()
    a = [bm.verts.new((-width / 2, y, z)) for y, z in pts]; b = [bm.verts.new((width / 2, y, z)) for y, z in pts]; n = len(pts)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bev, segments=1, affect='EDGES', profile=.5)
    return new(bm, "p", m, loc)

# ------------------------------------------------------------------ bake
def shader(m, kind):
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new
    out = N("ShaderNodeOutputMaterial")
    if kind == "normal":
        b = N("ShaderNodeBsdfPrincipled"); bev = N("ShaderNodeBevel"); bev.inputs["Radius"].default_value = .006; bev.samples = 8
        nt.links.new(bev.outputs["Normal"], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0])
    else:
        e = N("ShaderNodeEmission")
        if kind == "color":  # colour with contact shadow and a little wear
            ao = N("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .08; ao.samples = 8
            tc = N("ShaderNodeTexCoord"); no = N("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 14; no.inputs["Detail"].default_value = 8
            nt.links.new(tc.outputs["Object"], no.inputs["Vector"])
            def mr(src, a, b_, c, d):
                n = N("ShaderNodeMapRange"); n.inputs[1].default_value = a; n.inputs[2].default_value = b_; n.inputs[3].default_value = c; n.inputs[4].default_value = d
                nt.links.new(src, n.inputs[0]); return n.outputs[0]
            f = N("ShaderNodeMath"); f.operation = "MULTIPLY"
            nt.links.new(mr(ao.outputs["AO"], 0, 1, .5, 1.0), f.inputs[0]); nt.links.new(mr(no.outputs["Fac"], .3, .7, .86, 1.1), f.inputs[1])
            v = N("ShaderNodeVectorMath"); v.operation = "SCALE"; v.inputs[0].default_value = tuple(m["c"])
            nt.links.new(f.outputs[0], v.inputs["Scale"]); nt.links.new(v.outputs[0], e.inputs["Color"])
        elif kind == "orm": e.inputs["Color"].default_value = (1, m["r"], m["m"], 1)
        else: e.inputs["Color"].default_value = (*[min(1, v) for v in m["e"]], 1)
        nt.links.new(e.outputs[0], out.inputs[0])
    return nt

def bake(name, out, finish=None):
    """Join every mesh into one, height 1, origin bottom centre, bake and export <out>/<name>.glb.
    finish(object, lowest corner in metres, height in metres) may add a second mesh, e.g. a glass pane."""
    obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.object; o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = o.data
    lo = Vector([min(v.co[i] for v in me.vertices) for i in range(3)]); hi = Vector([max(v.co[i] for v in me.vertices) for i in range(3)])
    me.transform(Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    h = hi.z - lo.z; me.transform(Matrix.Scale(1 / h, 4))  # height 1
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38))
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.003, area_weight=0.0)
    bpy.ops.uv.pack_islands(margin=.004); bpy.ops.object.mode_set(mode="OBJECT")
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.cycles.device = "CPU"
    sc.render.bake.margin = 6
    images = {}
    for kind in ("color", "orm", "emis", "normal"):
        image = bpy.data.images.new(f"{name}_{kind}", 1024, 1024, alpha=False)
        if kind in ("orm", "normal"): image.colorspace_settings.name = "Non-Color"
        for m in me.materials:
            nt = shader(m, kind); t = nt.nodes.new("ShaderNodeTexImage"); t.image = image; nt.nodes.active = t
        bpy.ops.object.bake(type="NORMAL" if kind == "normal" else "EMIT")
        image.pack(); images[kind] = image
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    def tex(a):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = images[a]; return t
    nt.links.new(tex("color").outputs[0], b.inputs["Base Color"])
    s = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(tex("orm").outputs[0], s.inputs[0])
    nt.links.new(s.outputs["Green"], b.inputs["Roughness"]); nt.links.new(s.outputs["Blue"], b.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(tex("normal").outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    nt.links.new(tex("emis").outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.6
    me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.material_index = 0
    if finish: finish(o, lo, h)
    me.calc_loop_triangles(); n = len(me.loop_triangles)
    os.makedirs(out, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + ".glb"), export_format="GLB", export_image_format="JPEG", export_jpeg_quality=90)
    d = o.dimensions
    print("built", name, n, "triangles, size", [round(d.x, 2), round(d.z, 2), round(d.y, 2)], flush=True)
