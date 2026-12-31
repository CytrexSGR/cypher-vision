#!/usr/bin/env python3
"""Bring a GLB prop to one form, so the stage can place and scale it by a single number:
origin at the bottom centre, height 1, y up, node transforms baked into the vertices.

  glbnorm.py in.glb out.glb

For static meshes with float positions (not for skinned or compressed ones)."""
import json, struct, sys

try:
    import numpy as np
except ImportError:
    sys.exit('glbnorm.py needs numpy')


def die(msg):
    sys.exit(f'glbnorm.py: {msg}')


def read(path):
    try:
        b = open(path, 'rb').read()
    except OSError as e:
        die(f'cannot read {path}: {e.strerror}')
    if b[:4] != b'glTF':
        die(f'{path} is not a binary glTF (.glb) file')
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    r = 20 + n
    if r + 8 > len(b):
        die(f'{path} has no binary chunk')
    return j, bytearray(b[r + 8:r + 8 + struct.unpack('<I', b[r:r + 4])[0]])


def view(j, buf, i):
    """An accessor of floats as a writable array (count, 3 or 4)."""
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    if a['componentType'] != 5126 or a['type'] not in ('VEC3', 'VEC4'):
        die('only float vectors are supported (quantized or compressed mesh?)')
    k = int(a['type'][3])
    return np.ndarray((a['count'], k), '<f4', buf, v.get('byteOffset', 0) + a.get('byteOffset', 0),
                      (v.get('byteStride', 4 * k), 4))


def local(n):
    if 'matrix' in n:
        return np.array(n['matrix'], float).reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    s = 2 / (x * x + y * y + z * z + w * w)
    m = np.eye(4)
    m[:3, :3] = [[1 - s * (y * y + z * z), s * (x * y - z * w), s * (x * z + y * w)],
                 [s * (x * y + z * w), 1 - s * (x * x + z * z), s * (y * z - x * w)],
                 [s * (x * z - y * w), s * (y * z + x * w), 1 - s * (x * x + y * y)]]
    m[:3, :3] *= n.get('scale', [1, 1, 1])
    m[:3, 3] = n.get('translation', [0, 0, 0])
    return m


def normalise(src, dst):
    """Writes dst and returns a summary dict."""
    j, buf = read(src)
    if j.get('skins'):
        die('skinned meshes are not supported')
    world = {}

    def walk(i, m):
        n = j['nodes'][i]
        w = m @ local(n)
        if 'mesh' in n:
            world[n['mesh']] = w
        for c in n.get('children', []):
            walk(c, w)
    for r in j['scenes'][j.get('scene', 0)]['nodes']:
        walk(r, np.eye(4))
    parts, tris = {}, 0
    for mi, w in world.items():
        for p in j['meshes'][mi]['primitives']:
            parts[p['attributes']['POSITION']] = (w, p['attributes'])
            count = j['accessors'][p['indices'] if 'indices' in p else p['attributes']['POSITION']]['count']
            tris += count // 3
    if not parts:
        die('the scene holds no mesh')
    every = []
    for pos, (w, at) in parts.items():
        v = view(j, buf, pos)
        v[:] = v @ w[:3, :3].T + w[:3, 3]
        every.append(v.copy())
        for key in ('NORMAL', 'TANGENT'):
            if key in at:
                u = view(j, buf, at[key])
                y = u[:, :3] @ w[:3, :3].T
                u[:, :3] = y / np.maximum(np.linalg.norm(y, axis=1, keepdims=True), 1e-9)
    a = np.vstack(every)
    lo, hi = a.min(0), a.max(0)
    if hi[1] - lo[1] <= 0:
        die('the mesh has no height')
    s = 1.0 / (hi[1] - lo[1])
    off = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
    for pos in parts:
        v = view(j, buf, pos)
        v[:] = (v - off) * s
        j['accessors'][pos]['min'] = v.min(0).tolist()
        j['accessors'][pos]['max'] = v.max(0).tolist()
    for n in j['nodes']:
        for k in ('matrix', 'rotation', 'translation', 'scale'):
            n.pop(k, None)
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    buf += b'\0' * (-len(buf) % 4)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A)
                + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    images = []
    for im in j.get('images', []):
        v = j['bufferViews'][im['bufferView']] if 'bufferView' in im else None
        if v:
            o = v.get('byteOffset', 0)
            head = bytes(buf[o:o + 24])
            if head[:4] == b'\x89PNG':
                images.append(list(struct.unpack('>II', head[16:24])))
    return dict(triangles=tris, png_textures=images, size=((hi - lo) * s).round(2).tolist(),
                megabytes=round((len(js) + len(buf)) / 1e6, 1))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    print(json.dumps(normalise(sys.argv[1], sys.argv[2])))
