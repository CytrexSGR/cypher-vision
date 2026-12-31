#!/usr/bin/env python3
"""Render a shader world as a seamless video loop, or as single stills.

  render.py --world stadt --out city.mp4                  loop of --duration seconds
  render.py --world stadt --stills 2 9 --out city          stills city_0200.png, city_0900.png

The worlds are the fragment shaders in worlds/. They sample material textures named
tx_<material>_{color,normal,orm}.jpg from --textures (or $LOOP_TEXTURES). Without a texture folder,
plain procedural stand-ins are used, so every world renders out of the box."""
import argparse, json, math, os, re, subprocess, sys, time, zlib

from gl import context, moderngl

try:
    import numpy as np
    from PIL import Image
except ImportError as e:
    sys.exit(f'render.py needs the Python packages moderngl, numpy and pillow (missing: {e.name})')

HERE = os.path.dirname(os.path.abspath(__file__))
WORLDS = os.path.join(HERE, 'worlds')
FPS, BLEND = 30, 30
KINDS = dict(c='color', n='normal', o='orm')
# four colours per world, handed to the shader as uPal
PAL = dict(
    stadt=((.02, .03, .05), (1.0, .55, .12), (.04, .45, .52), (.95, .86, .70)),
    marsch=((.02, .06, .08), (.04, .40, .45), (.72, .76, .80), (.92, .95, .98)),
    drop=((.01, .01, .03), (1.0, .50, .08), (.05, .85, .95), (1.0, .98, .94)),
    jungle=((.01, .03, .01), (.10, .55, .18), (.95, .85, .12), (.85, .98, .65)),
    techstep=((.03, .04, .05), (.42, .48, .55), (1.0, .48, .08), (.82, .86, .90)),
    tief=((.00, .00, .01), (.10, .16, .24), (.60, .85, 1.0), (.90, .96, 1.0)),
    morgen=((.14, .18, .30), (1.0, .76, .35), (.62, .76, .94), (1.0, .95, .84)),
    dub=((.01, .03, .12), (.03, .18, .50), (.10, .80, .75), (.70, .96, .95)),
    neuro=((.05, .01, .10), (.55, .15, .90), (.45, 1.0, .12), (.82, .84, .90)),
    liquid=((.04, .08, .28), (.95, .50, .62), (.98, .74, .30), (.20, .40, .85)),
    jumpup=((.08, .02, .14), (1.0, .10, .75), (.65, 1.0, .10), (.55, .20, .95)))
VS = '''#version 330 core
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.0-1.0,0,1); }'''
HEAD = '#version 330 core\nin vec2 vUv; out vec4 oColor;\n'
BRIGHT = HEAD + '''uniform sampler2D a; void main(){ vec3 c=texture(a,vUv).rgb;
  oColor=vec4(c*smoothstep(0.80,1.0,max(c.r,max(c.g,c.b))),1); }'''
BLUR = HEAD + '''uniform sampler2D a; uniform vec2 d; void main(){ vec3 s=texture(a,vUv).rgb*0.227;
  s+=(texture(a,vUv+d*1.385).rgb+texture(a,vUv-d*1.385).rgb)*0.316;
  s+=(texture(a,vUv+d*3.231).rgb+texture(a,vUv-d*3.231).rgb)*0.070;
  oColor=vec4(s,1); }'''
FINAL = HEAD + '''uniform sampler2D a,glow; uniform float grain;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec3 c=texture(a,vUv).rgb, b=texture(glow,vUv).rgb*0.20;
  c=1.0-(1.0-c)*(1.0-b); vec2 q=vUv-0.5; c*=1.0-0.14*dot(q,q)*2.0;
  c+=(h(gl_FragCoord.xy+grain)-0.5)*0.006*smoothstep(0.0,0.12,max(c.r,max(c.g,c.b)));
  oColor=vec4(clamp(c,0.0,1.0),1); }'''


def worlds():
    return sorted(f[:-5] for f in os.listdir(WORLDS) if f.endswith('.frag'))


def source(world, seed=None):
    """Fragment shader of a world with the shared texture code inserted."""
    if world not in worlds():
        sys.exit(f'unknown world "{world}", there are: {", ".join(worlds())}')
    with open(os.path.join(WORLDS, world + '.frag')) as f:
        s = f.read()
    with open(os.path.join(WORLDS, 'tx.glsl')) as f:
        s = s.replace('//#include tx', f.read())
    if seed is not None and '#ifdef VARIANTE' in s:
        # compile one variant only: a smaller program, else the NVIDIA compiler gives up (C9999)
        x = np.float32(seed) * np.float32(7.31) + np.float32(0.13)
        v = int(np.floor((x - np.floor(x)) * np.float32(6)))
        s = s.replace('#version 330 core\n', f'#version 330 core\n#define VARIANTE {v}\n', 1)
    return s


def stand_in(material, kind, size=256):
    """A tileable stand-in texture, the same on every run."""
    if kind == 'normal':
        return Image.new('RGB', (size, size), (128, 128, 255))
    rng = np.random.default_rng(zlib.crc32(material.encode()))
    acc = np.zeros((size, size), np.float32)
    for cells, weight in ((4, .5), (16, .3), (64, .2)):
        g = rng.random((cells, cells), np.float32)
        g = np.pad(g, ((0, 1), (0, 1)), mode='wrap')
        x = np.linspace(0, cells, size, endpoint=False)
        i, f = x.astype(int), (x % 1).astype(np.float32)
        a = g[i][:, i] * (1 - f) + g[i][:, i + 1] * f
        b = g[i + 1][:, i] * (1 - f) + g[i + 1][:, i + 1] * f
        acc += weight * (a * (1 - f[:, None]) + b * f[:, None])
    if kind == 'orm':                                     # occlusion, roughness, metal
        rgb = np.stack([np.full_like(acc, 1.0), .45 + .4 * acc, np.zeros_like(acc)], -1)
    else:
        rgb = (.25 + .45 * acc[..., None]) * np.array((1.0, .96, .92), np.float32)
    return Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8))


def texture_image(folder, material, kind):
    if not folder:
        return stand_in(material, kind)
    path = os.path.join(folder, f'tx_{material}_{kind}.jpg')
    if not os.path.isfile(path):
        sys.exit(f'texture missing: {path} (leave out --textures to use procedural stand-ins)')
    return Image.open(path).convert('RGB')


class Scene:
    def __init__(self, world, W, H, seed=None, textures=None, software=False):
        self.world, self.W, self.H = world, W, H
        src = source(world, seed)
        ctx = self.ctx = context(software)

        def target(w, h):
            t = ctx.texture((w, h), 4)
            t.repeat_x = t.repeat_y = False
            return t, ctx.framebuffer([t])

        def prog(fs):
            p = ctx.program(vertex_shader=VS, fragment_shader=fs)
            return p, ctx.vertex_array(p, [])

        self.buf = [target(W, H), target(W, H)]
        self.small = [target(W // 4, H // 4), target(W // 4, H // 4)]
        self.image = target(W, H)
        self.p = prog(src)
        self.bright, self.blur, self.final = prog(BRIGHT), prog(BLUR), prog(FINAL)
        self.tex = []                                     # samplers are tx_<material>_c / _n / _o
        for name in self.p[0]:
            m = re.fullmatch(r'tx_(\w+)_([cno])', name)
            if not m:
                continue
            im = texture_image(textures, m[1], KINDS[m[2]]).transpose(Image.FLIP_TOP_BOTTOM)
            t = ctx.texture(im.size, 3, im.tobytes())
            t.build_mipmaps()
            t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
            t.anisotropy = 16.0
            self.tex.append((name, t))
        self.prev = 0

    def draw(self, p, fbo, textures=(), **u):
        prog, vao = p
        fbo.use()
        for i, (name, t) in enumerate(textures):
            if name in prog:
                prog[name].value = i
                t.use(i)
        for k, v in u.items():
            if k in prog:
                prog[k].value = v
        vao.render(moderngl.TRIANGLES, vertices=3)

    def render(self, t, beat, fade_in, seed, energy, nr, loop):
        now = 1 - self.prev
        pr = self.p[0]
        if 'uPal' in pr:
            pr['uPal'].value = list(PAL[self.world])[:pr['uPal'].array_length]
        # the clip and audio uniforms are those of the live player; here they are quiet constants
        self.draw(self.p, self.buf[now][1], [('uVor', self.buf[self.prev][0])] + self.tex,
                  uLoop=loop, uRes=(self.W, self.H), uT=t, uBeat=beat, uBar=beat / 4, uEin=fade_in, uEnergie=energy,
                  uSeed=seed, uClipAn=0.0, uKick=0.0, uSnare=0.0, uBass=0.3, uMid=0.3, uHigh=0.2, uLoud=0.3)
        self.prev = now
        comp = self.buf[now][0]
        kw, kh = self.W // 4, self.H // 4
        self.draw(self.bright, self.small[0][1], [('a', comp)])
        for r in (1.0, 2.2):
            self.draw(self.blur, self.small[1][1], [('a', self.small[0][0])], d=(r / kw, 0.0))
            self.draw(self.blur, self.small[0][1], [('a', self.small[1][0])], d=(0.0, r / kh))
        self.draw(self.final, self.image[1], [('a', comp), ('glow', self.small[0][0])], grain=float((nr * 37) % 1013))

    def read(self):
        a = np.frombuffer(self.image[1].read(components=3, alignment=1), np.uint8)
        return a.reshape(self.H, self.W, 3)[::-1]


def encoder(name):
    """ffmpeg video options; 'auto' takes NVENC when a test encode works, else x264."""
    if name == 'auto':
        test = subprocess.run(['ffmpeg', '-v', 'quiet', '-f', 'lavfi', '-i', 'color=s=256x256:d=0.1',
                               '-c:v', 'h264_nvenc', '-f', 'null', '-'])
        name = 'h264_nvenc' if test.returncode == 0 else 'libx264'
    if name == 'h264_nvenc':
        return ['-c:v', name, '-preset', 'p6', '-tune', 'hq', '-rc', 'vbr', '-b:v', '12M', '-maxrate', '16M', '-bufsize', '24M']
    return ['-c:v', name, '-preset', 'medium', '-crf', '18']


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--world', required=True, help=', '.join(worlds()))
    p.add_argument('--out', required=True, help='.mp4 for a loop, a file name prefix for stills')
    p.add_argument('--seed', type=float, default=5.62, help='picks the camera variant and the random layout')
    p.add_argument('--textures', default=os.environ.get('LOOP_TEXTURES'), help='folder with tx_<material>_*.jpg')
    p.add_argument('--duration', type=float, default=22.0, help='seconds of the loop')
    p.add_argument('--beats', type=float, default=32.0, help='beats per loop')
    p.add_argument('--energy', type=float, default=0.35)
    p.add_argument('--start-beat', type=float, default=40.0, help='where the camera travel starts')
    p.add_argument('--stills', type=float, nargs='+', metavar='SECOND')
    p.add_argument('--width', type=int, default=1920, help='height is 9/16 of it')
    p.add_argument('--pause', type=float, default=1.5, help='rest after each frame, as a multiple of its render time')
    p.add_argument('--codec', default='auto', help='auto, h264_nvenc or libx264')
    p.add_argument('--software', action='store_true', help='render on the CPU (llvmpipe), also LOOP_SOFTWARE=1')
    a = p.parse_args()
    W, H = a.width, a.width * 9 // 16
    N = round(a.duration * FPS)
    if not a.stills and (N < BLEND or not a.out.endswith('.mp4') or W % 2 or H % 2):
        sys.exit('a loop needs at least 1 s, an --out ending in .mp4 and an even width and height (e.g. --width 640)')
    if not a.textures:
        print('no texture folder, using procedural stand-ins', file=sys.stderr)
    s = Scene(a.world, W, H, a.seed, a.textures, a.software)

    def frame(n):
        t = n / FPS
        t0 = time.time()
        s.render(20.0 + t, a.start_beat + a.beats * t / a.duration,
                 0.45 + 0.25 * math.sin(2 * math.pi * t / a.duration), a.seed, a.energy, n % N, t / a.duration)
        b = s.read().copy()
        d = time.time() - t0
        time.sleep(min(d * a.pause, 0.3))
        return b, d

    if a.stills:
        for sec in a.stills:
            n = int(sec * FPS)
            for k in range(n - 5, n):                     # let the frame feedback settle
                frame(k)
            b, d = frame(n)
            path = f'{a.out}_{round(sec * 100):04d}.png'
            Image.fromarray(b).save(path)
            print(path, f'{d * 1000:.0f} ms')
        return

    part = a.out[:-4] + '.part.mp4'
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                           '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-an',
                           *encoder(a.codec), '-profile:v', 'high', '-g', '15', '-bf', '2',
                           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
                           '-movflags', '+faststart', part], stdin=subprocess.PIPE)
    head, light, diffs, times = [], [], [], []
    first = last = None
    for n in range(-BLEND - 30, N):
        b, d = frame(n)
        times.append(d)
        if n < -BLEND:
            continue
        if n < 0:
            head.append(b)
            continue
        if n >= N - BLEND:                                # blend the end into the pre-roll: seamless
            x = (n - (N - BLEND) + 1) / BLEND
            x = x * x * (3 - 2 * x)
            b = (b * (1 - x) + head[n - (N - BLEND)] * x + 0.5).astype(np.uint8)
        ff.stdin.write(b.tobytes())
        k = b[::4, ::4].astype(np.float32)
        light.append(float((k @ np.array((0.2126, 0.7152, 0.0722), np.float32)).mean()))
        if last is not None:
            diffs.append(float(np.abs(k - last).mean()))
        if first is None:
            first = k
        last = k
        if n and n % 300 == 0:
            time.sleep(3)
    ff.stdin.close()
    if ff.wait():
        sys.exit('ffmpeg failed')
    os.replace(part, a.out)
    jump = max(abs(x - y) for x, y in zip(light, light[1:] + light[:1]))
    print(json.dumps(dict(file=os.path.basename(a.out), seconds=N / FPS, seam=round(float(np.abs(first - last).mean()), 2),
                          diff_median=round(float(np.median(diffs)), 2), diff_max=round(max(diffs), 2),
                          brightness_jump=round(jump, 2), brightness=[round(min(light), 1), round(max(light), 1)],
                          ms_per_frame=round(1000 * float(np.median(times))))))


if __name__ == '__main__':
    main()
