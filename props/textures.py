#!/usr/bin/env python3
"""Make tileable material sets (colour, normal, occlusion/roughness/metal) from pictures.

  textures.py maps  --materials materials.json --in pictures/ --out textures/ [name ...]
  textures.py gen   --materials materials.json --workflow txt2img.json --out pictures/ [name ...]
  textures.py upscale --model 4x-UltraSharp.pth --out big/ picture.png ...

maps needs no server: it takes <name>.png from --in, makes it tile, evens out its lighting and derives
the normal and ORM maps from the brightness. It writes tx_<name>_color.jpg, _normal.jpg, _orm.jpg,
tx_<name>.json (seam numbers) and tx_<name>_2x2.jpg to look at. loops/render.py --textures reads them.
gen and upscale run on a ComfyUI server (--server or COMFY_URL)."""
import argparse, json, os, pathlib, sys, zlib

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figures'))
from common import die

try:
    import numpy as np
    from PIL import Image, ImageFilter
except ImportError as e:
    die(f'needs numpy and pillow (missing: {e.name})')

HERE = os.path.dirname(os.path.abspath(__file__))
SUFFIX = (', seamless tileable material texture photograph, flat top-down orthographic view, perfectly even diffuse '
          'overcast light, no shadows, no highlights, no reflections, no vignette, the material fills the whole frame, '
          'no objects, no text')
DEFAULTS = dict(metres=1.0, metal=0.0, rough=0.8, relief=1.0, flatten=110, overlap=96, metal_from_colour=False,
                wet=False, seed=0)


def tile(a, axis, overlap):
    """Pick the edge length (the last third or so of the picture) whose continuation fits the start best,
    and crossfade `overlap` pixels there."""
    a = np.moveaxis(a, axis, 0)
    head = a[:overlap:2, ::2]
    n = a.shape[0]
    lengths = range(int(n * 0.6875), n - overlap + 1)
    if not lengths or lengths[0] <= overlap:
        die(f'picture too small to tile: {n} px with an overlap of {overlap}')
    w = min(lengths, key=lambda w: np.abs(a[w:w + overlap:2, ::2] - head).mean())
    t = np.linspace(0, 1, overlap, dtype='float32')[:, None, None]
    out = a[:w].copy()
    out[:overlap] = a[w:w + overlap] * (1 - t) + a[:overlap] * t
    return np.moveaxis(out, 0, axis)


def blur(x, r):
    """Gaussian blur that wraps around, so a tileable picture stays tileable."""
    k = min(3 * r, x.shape[0] - 1)
    im = Image.fromarray(np.pad(x, k, 'wrap').astype('float32'))
    small = max(1, r // 6)
    a = np.asarray(im.resize((im.width // small, im.height // small), Image.BOX) if small > 1 else im, 'float32')
    lo, hi = a.min(), a.max() + 1e-6
    g = Image.fromarray(((a - lo) / (hi - lo) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r / small))
    if small > 1:
        g = g.resize(im.size, Image.BILINEAR)
    return np.asarray(g, 'float32')[k:-k, k:-k] / 255 * (hi - lo) + lo


def lum(a):
    return a @ np.array([.2126, .7152, .0722], 'float32')


def seam_numbers(f):
    """Step across the wrapped edge against the steps inside the picture (0..255)."""
    edge = (np.abs(f[:, 0] - f[:, -1]).mean() + np.abs(f[0] - f[-1]).mean()) / 2
    cols = np.abs(np.diff(f, axis=1)).mean((0, 2))
    rows = np.abs(np.diff(f, axis=0)).mean((1, 2))
    rank = max((cols < np.abs(f[:, 0] - f[:, -1]).mean()).mean(), (rows < np.abs(f[0] - f[-1]).mean()).mean())
    return dict(edge=round(float(edge), 1), inside=round(float((cols.mean() + rows.mean()) / 2), 1),
                rank=round(float(rank), 3))


def maps(src, out, name, spec, size=1024):
    m = dict(DEFAULTS, **spec)
    px = lambda v: max(1, round(v * size / 1024))         # radii are given for a 1024 px map
    a = np.asarray(Image.open(src).convert('RGB'), 'float32') / 255
    overlap = px(m['overlap'])
    a = tile(tile(a, 1, overlap), 0, overlap)
    a = np.asarray(Image.fromarray((a * 255).round().astype('uint8')).resize((size, size), Image.LANCZOS), 'float32') / 255
    # even out the brightness and lift deep shadows (wrapping, so it stays tileable)
    lm = lum(a)
    far = blur(lm, px(m['flatten']))
    a = a * np.clip((lm.mean() / np.maximum(far, .03)) ** .85, .6, 1.8)[..., None]
    lm = lum(a)
    q = np.percentile(lm, 15)
    target = np.where(lm < q, q - (q - lm) * .6, lm)
    a = np.clip(a * (target / np.maximum(lm, .02))[..., None], 0, 1)
    lm = lum(a)
    relief = m['relief']                                  # negative: bright joints lie deep
    h = (blur(lm, px(2)) - blur(lm, px(30))) * np.sign(relief)
    s = abs(relief) * 7 * min(1.0, .09 / (h.std() + 1e-6))
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    n = np.dstack([-dx, dy, np.ones_like(h)])             # OpenGL: +Y up
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    hn = h / (h.std() + 1e-6)
    ao = np.clip(1 - np.maximum(0, blur(h, px(9)) / (h.std() + 1e-6) - hn) * .12 * min(abs(relief), 1.5), .45, 1)
    rough = np.clip(m['rough'] - hn * .04 * (1 if m['rough'] > .4 else .5), .05, 1)
    metal = np.full_like(lm, m['metal'])
    if m['wet']:                                          # dark = wet = smooth
        soft = blur(lm, px(6))
        wet = np.clip((np.percentile(soft, 55) - soft) / .08, 0, 1)
        rough = np.clip(.78 - .65 * wet, .08, 1)
    if m['metal_from_colour']:                            # rust, paint: grey areas are bare metal
        sat = (a.max(2) - a.min(2)) / np.maximum(a.max(2), .05)
        metal = np.clip((.35 - sat) / .2, 0, 1)
        rough = np.clip(rough - blur(metal, px(2)) * .2, .05, 1)
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    for kind, arr, quality in (('color', a, 90), ('normal', n * .5 + .5, 90), ('orm', np.dstack([ao, rough, metal]), 92)):
        Image.fromarray((np.clip(arr, 0, 1) * 255).round().astype('uint8')).save(
            out / f'tx_{name}_{kind}.jpg', quality=quality, subsampling=0)
    colour = Image.open(out / f'tx_{name}_color.jpg')
    info = dict(metres=m['metres'], metal=round(float(metal.mean()), 2), rough=round(float(rough.mean()), 2),
                **seam_numbers(np.asarray(colour, 'float32')))
    half = colour.resize((size // 2, size // 2))
    four = Image.new('RGB', (size // 2 * 2,) * 2)
    for x in (0, size // 2):
        for y in (0, size // 2):
            four.paste(half, (x, y))
    four.save(out / f'tx_{name}_2x2.jpg')
    (out / f'tx_{name}.json').write_text(json.dumps(info))
    return info


def fill(graph, **values):
    """Replace %NAME% placeholders in a ComfyUI workflow; a value that is only a placeholder keeps its type."""
    if isinstance(graph, dict):
        return {k: fill(v, **values) for k, v in graph.items()}
    if isinstance(graph, list):
        return [fill(v, **values) for v in graph]
    if isinstance(graph, str):
        for k, v in values.items():
            if graph == f'%{k}%':
                return v
            graph = graph.replace(f'%{k}%', str(v))
    return graph


def load_materials(path, names):
    if not os.path.isfile(path):
        die(f'materials file not found: {path}')
    table = json.load(open(path))
    unknown = [n for n in names if n not in table]
    if unknown:
        die(f'not in {path}: {", ".join(unknown)}')
    return {n: table[n] for n in (names or table)}


def fetch(comfy, graph, to):
    from comfy import files_of
    files = files_of(comfy.run(graph))
    if not files:
        die('the workflow saved no file')
    return comfy.download(files[0], to)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='cmd', required=True)
    from comfy import Comfy, add_server_argument
    for cmd in ('maps', 'gen'):
        c = sub.add_parser(cmd)
        c.add_argument('--materials', default=os.path.join(HERE, 'materials.json'))
        c.add_argument('--out', required=True)
        c.add_argument('names', nargs='*')
    sub.choices['maps'].add_argument('--in', dest='src', required=True, help='folder with <name>.png')
    sub.choices['maps'].add_argument('--size', type=int, default=1024)
    sub.choices['gen'].add_argument('--workflow', required=True, help='API-format workflow with %%PROMPT%%, %%SEED%%, %%PREFIX%%')
    add_server_argument(sub.choices['gen'])
    u = sub.add_parser('upscale')
    u.add_argument('--model', required=True, help='upscale model on the server')
    u.add_argument('--out', required=True)
    u.add_argument('pictures', nargs='+')
    add_server_argument(u)
    a = p.parse_args()

    if a.cmd == 'maps':
        for name, spec in load_materials(a.materials, a.names).items():
            src = os.path.join(a.src, name + '.png')
            if not os.path.isfile(src):
                die(f'picture missing: {src}')
            print(name, json.dumps(maps(src, a.out, name, spec, a.size)), flush=True)
    elif a.cmd == 'gen':
        if not os.path.isfile(a.workflow):
            die(f'workflow not found: {a.workflow}')
        comfy, graph = Comfy(a.server), json.load(open(a.workflow))
        for name, spec in load_materials(a.materials, a.names).items():
            to = os.path.join(a.out, name + '.png')
            if not os.path.exists(to):
                fetch(comfy, fill(graph, PROMPT=spec['prompt'] + SUFFIX, PREFIX='tx_' + name,
                                  SEED=zlib.crc32(name.encode()) + spec.get('seed', 0)), to)
            print(to, flush=True)
    else:
        comfy = Comfy(a.server)
        for path in a.pictures:
            if not os.path.isfile(path):
                die(f'picture missing: {path}')
            name = pathlib.Path(path).stem
            graph = {'i': {'class_type': 'LoadImage', 'inputs': {'image': comfy.upload(path)}},
                     'm': {'class_type': 'UpscaleModelLoader', 'inputs': {'model_name': a.model}},
                     'u': {'class_type': 'ImageUpscaleWithModel', 'inputs': {'upscale_model': ['m', 0], 'image': ['i', 0]}},
                     's': {'class_type': 'SaveImage', 'inputs': {'images': ['u', 0], 'filename_prefix': 'up_' + name}}}
            print(fetch(comfy, graph, os.path.join(a.out, name + '.png')), flush=True)


if __name__ == '__main__':
    main()
