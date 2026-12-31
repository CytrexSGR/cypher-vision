"""Minimal GLB reading and writing for one-figure models (y up)."""
import io, json, pathlib, struct
import numpy as np
from PIL import Image
from common import die

_TYPE = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}
_WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def chunks(path):
    b = pathlib.Path(path).read_bytes()
    if b[:4] != b"glTF":
        die(f"not a GLB file: {path}")
    n = struct.unpack_from("<I", b, 12)[0]
    return json.loads(b[20:20 + n]), b[20 + n + 8:]


def _accessor(j, blob, i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = _TYPE[a["componentType"]]; c = _WIDTH[a["type"]]
    o = v.get("byteOffset", 0) + a.get("byteOffset", 0); size = c * t().itemsize; st = v.get("byteStride") or size
    raw = np.frombuffer(blob, np.uint8, st * (a["count"] - 1) + size, o)
    rows = np.lib.stride_tricks.as_strided(raw, (a["count"], size), (st, 1)).copy()
    return rows.view(t).reshape(a["count"], c).astype(np.float64 if t == np.float32 else np.int64)


def _image_of(j, material):
    m = j["materials"][material]["pbrMetallicRoughness"]
    t = j["textures"][m["baseColorTexture"]["index"]]
    return t["source"] if "source" in t else t["extensions"]["EXT_texture_webp"]["source"]


def read(path):
    """first mesh -> (positions, uv, faces, base colour texture as RGB array, node transforms)"""
    j, blob = chunks(path)
    pr = j["meshes"][0]["primitives"][0]
    if "TEXCOORD_0" not in pr["attributes"]:
        die(f"model has no texture coordinates: {path}")
    P = _accessor(j, blob, pr["attributes"]["POSITION"]); UV = _accessor(j, blob, pr["attributes"]["TEXCOORD_0"]); I = _accessor(j, blob, pr["indices"]).ravel()
    v = j["bufferViews"][j["images"][_image_of(j, pr.get("material", 0))]["bufferView"]]
    start = v.get("byteOffset", 0)
    tex = np.array(Image.open(io.BytesIO(blob[start:start + v["byteLength"]])).convert("RGB"))
    nodes = j.get("nodes", [])
    info = [(k, nodes[0].get(k)) for k in ("rotation", "scale", "translation", "matrix") if nodes and nodes[0].get(k)]
    return P, UV, I.reshape(-1, 3), tex, info


def read_rigged(path):
    """a file written by rig.py -> ({mesh name: {P, UV, F, S, tex}}, scene extras)"""
    j, blob = chunks(path)
    out = {}
    for m in j["meshes"]:
        pr = m["primitives"][0]; a = pr["attributes"]
        if "_SKIN" not in a:
            die(f"model is not rigged (no _SKIN attribute): {path}")
        v = j["bufferViews"][j["images"][_image_of(j, pr["material"])]["bufferView"]]; start = v.get("byteOffset", 0)
        out[m["name"]] = dict(P=_accessor(j, blob, a["POSITION"]), UV=_accessor(j, blob, a["TEXCOORD_0"]), S=_accessor(j, blob, a["_SKIN"]),
                              F=_accessor(j, blob, pr["indices"]).ravel().reshape(-1, 3),
                              tex=np.array(Image.open(io.BytesIO(blob[start:start + v["byteLength"]])).convert("RGB")))
    return out, j["scenes"][0].get("extras", {})


def pack(j, blob):
    while len(blob) % 4:
        blob.append(0)
    j["buffers"] = [{"byteLength": len(blob)}]
    js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    return (struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack("<II", len(js), 0x4E4F534A) + js
            + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))


def replace_base_colour(src, jpg, out):
    """writes src with a new base colour picture (appended to the binary chunk)"""
    j, blob = chunks(src); blob = bytearray(blob)
    iix = _image_of(j, j["meshes"][0]["primitives"][0].get("material", 0))
    while len(blob) % 4:
        blob.append(0)
    j["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(jpg)}); blob += jpg
    j["images"][iix] = {"bufferView": len(j["bufferViews"]) - 1, "mimeType": "image/jpeg"}
    for t in j["textures"]:
        web = t.get("extensions", {}).pop("EXT_texture_webp", None)
        if web:
            t.setdefault("source", web["source"])
    for k in ("extensionsUsed", "extensionsRequired"):
        if k in j and "EXT_texture_webp" in j[k]:
            j[k].remove("EXT_texture_webp")
            if not j[k]:
                del j[k]
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(pack(j, blob))


def write(path, meshes, jpgs, extras=None):
    """meshes: {name: (positions, normals, uv, skin or None, faces)}, one JPEG per mesh"""
    blob = bytearray(); views = []; accs = []

    def view(data):
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)}); blob.extend(data); return len(views) - 1

    def acc(a, typ, ct):
        d = {"bufferView": view(a.tobytes()), "componentType": ct, "count": len(a), "type": typ}
        if typ == "VEC3":
            d["min"] = a.min(0).tolist(); d["max"] = a.max(0).tolist()
        accs.append(d); return len(accs) - 1

    ms = []
    for name, (P, N, U, S, I) in meshes.items():
        if len(P) > 65535:
            die(f"mesh '{name}' has {len(P)} vertices, at most 65535 are written")
        at = {"POSITION": acc(P.astype(np.float32), "VEC3", 5126), "NORMAL": acc(N.astype(np.float32), "VEC3", 5126), "TEXCOORD_0": acc(U.astype(np.float32), "VEC2", 5126)}
        if S is not None:
            at["_SKIN"] = acc(S.astype(np.float32), "VEC3", 5126)
        ms.append({"name": name, "primitives": [{"attributes": at, "indices": acc(I.astype(np.uint16).ravel(), "SCALAR", 5123), "material": len(ms)}]})
    imgs = [view(x) for x in jpgs]
    j = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": list(range(len(ms))), "extras": extras or {}}],
         "nodes": [{"mesh": i, "name": m["name"]} for i, m in enumerate(ms)], "meshes": ms,
         "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": i}, "metallicFactor": 0, "roughnessFactor": .9}} for i in range(len(imgs))],
         "textures": [{"source": i} for i in range(len(imgs))], "images": [{"bufferView": v, "mimeType": "image/jpeg"} for v in imgs],
         "accessors": accs, "bufferViews": views}
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(pack(j, blob))
