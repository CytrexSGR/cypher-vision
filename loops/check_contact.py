#!/usr/bin/env python3
"""Measure on the shader code itself that the machines of worlds/techstep.frag do not run through each other.

The block between //CONTACT-BEGIN and //CONTACT-END (positions of press, blocks, pistons, gears) and the
function zahnrad (gear profile) are compiled into small test shaders and read back:
  - the press ram never goes below the top of a block it stands over, over a whole cycle,
  - gear pairs do not overlap and their teeth do mesh,
  - piston heads and the forging ram keep clear of their counterpart.
Exit code 1 if one of these fails. LOOP_SOFTWARE=1 runs it without a graphics card."""
import os, re, sys

from gl import context, moderngl

try:
    import numpy as np
except ImportError:
    sys.exit('check_contact.py needs the Python packages moderngl and numpy')

HERE = os.path.dirname(os.path.abspath(__file__))
VS = '#version 330 core\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.0-1.0,0,1); }'
PRE = '''#version 330 core
out vec4 o;
float sat(float x){ return clamp(x,0.0,1.0); }
float h11(float p){ p=fract(p*0.1031); p*=p+33.33; p*=p+p; return fract(p); }
'''
N = 900
GEARS = '''uniform int pair; uniform float r_;   // r_: time in work cycles
void main(){
  vec2 p=(gl_FragCoord.xy/900.0-0.5)*7.0;
  float a, b;
  if(pair==0){ float w=r_*0.19635;                       // gallery: neighbours along z
    a=zahnrad(vec3(p-vec2(-1.2,0),0),1.15,14.0,radV0(w,-1.0),0.12); b=zahnrad(vec3(p-vec2(1.2,0),0),1.15,14.0,radV0(w,1.0),0.12); }
  else if(pair==1 || pair==2){ vec2 d= pair==1?vec2(RASTER_V1,0):vec2(0,RASTER_V1);      // wall of gears
    a=zahnrad(vec3(p+d*0.5,0),1.1,16.0,radV1(r_,-1.0),0.16); b=zahnrad(vec3(p-d*0.5,0),1.1,16.0,radV1(r_,1.0),0.16); }
  else { float w=r_*0.19635*(pair==3?1.0:-1.0); vec2 d=RAD_V3;                             // forging press, right and left
    a=zahnrad(vec3(p+d*0.5,0),1.3,18.0,w,0.18); b=zahnrad(vec3(p-d*0.5,0),R_KLEIN,13.0,radV3(w),0.18); }
  o=vec4(a,b,0,1);
}'''
PISTONS = '''void main(){ float h=(gl_FragCoord.x-0.5)/1023.0;
  o=vec4(kolbenY(h)-0.32-KOLBEN_AUF, presseY(h)-0.08-presseTop(h), presseTop(h),1); }'''
PRESS = '''void main(){
  float u = (gl_FragCoord.x-0.5)/4096.0*8.0; int j = int(gl_FragCoord.y);   // 5 blocks around the press
  float i = floor(u)+float(j)-1.0;
  vec4 b = block(i,u);   // x: z centre, y: top edge, z: half length in z, w: squash
  o = vec4(stempelUnten(fract(u)), b.y, abs(b.x-PZ)-b.z-STEMPEL_Z, b.x-PZ);
}'''


def blocks(src):
    block = re.search(r'//CONTACT-BEGIN\n(.*?)//CONTACT-END', src, re.S)
    gear = re.search(r'float zahnrad\(vec3 p,.*?\n}\n', src, re.S)
    if not block or not gear or 'kolbenY' not in block[1] or 'RAD_V3' not in block[1]:
        sys.exit('the shader has no //CONTACT block with kolbenY and RAD_V3, or no function zahnrad')
    return block[1], gear[0]


class GL:
    def __init__(self):
        self.ctx = context()

    def run(self, fs, size):
        p = self.ctx.program(vertex_shader=VS, fragment_shader=fs)
        fbo = self.ctx.framebuffer([self.ctx.texture(size, 4, dtype='f4')])
        vao = self.ctx.vertex_array(p, [])

        def draw(**u):
            for k, v in u.items():
                p[k].value = v
            fbo.use()
            vao.render(moderngl.TRIANGLES, vertices=3)
            return np.frombuffer(fbo.read(components=4, dtype='f4'), np.float32).reshape(size[1], size[0], 4)
        return draw


def report(name, good, text):
    print(f'{name:18s} {text}  {"ok" if good else "FAIL"}')
    return good


def main():
    with open(os.path.join(HERE, 'worlds', 'techstep.frag')) as f:
        block, gear = blocks(f.read())
    gl, ok = GL(), True

    draw = gl.run(PRE + block + PRESS, (4096, 5))
    a = draw()
    ys, top, dist, dz = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    clear = np.where(dist < 0, ys - top, np.inf)          # only blocks (partly) under the ram head
    u = (np.arange(4096) + .5) / 4096 * 8
    f = u % 1
    hit = a[2]                                            # block floor(u)+1 is the one being struck
    stroke = (f >= .55) & (f <= .78)
    least = float(clear.min())
    before, after = float(hit[f < .5, 1].min()), float(hit[f > .8, 1].max())
    offset = float(np.abs(hit[stroke, 3]).max())
    touch = float((np.abs(hit[:, 0] - hit[:, 1]) < 2e-3).mean())
    ok &= report('belt press', least >= -1e-4, f'least clearance {least:.4f}')
    ok &= report('belt block', after < before - .25, f'top edge {before:.3f} -> {after:.3f}')
    ok &= report('belt stroke', offset < 1e-3 and touch > .08, f'offset {offset:.4f}, touching {touch:.3f} of the time')

    draw = gl.run(PRE + block + gear + GEARS, (N, N))
    for pair, name in enumerate(['gallery gears', 'wall across', 'wall upright', 'press gears right', 'press gears left']):
        over, near = 0.0, []
        for k in range(240):                              # 8 cycles: more than one tooth step of every pair
            a = draw(pair=pair, r_=k / 30)
            x, y = a[..., 0], a[..., 1]
            both = (x < 0) & (y < 0)
            over = max(over, float(np.minimum(-x, -y)[both].max()) if both.any() else 0.0)
            near.append(float(np.maximum(x, y).min()))    # smallest gap between the two outlines
        ok &= report(name, over <= 0.012 and max(near) < 0.06, f'overlap {over:.3f}, largest tooth gap {max(near):.3f}')

    a = gl.run(PRE + block + PISTONS, (1024, 1))()[0]
    for i, name in enumerate(['piston head', 'forging ram']):
        m = float(a[:, i].min())
        ok &= report(name, m >= -1e-4, f'least clearance {m:.4f}')
    high, flat = float(a[:, 2].max()), float(a[:, 2].min())
    ok &= report('forging blank', high - flat > 0.4, f'top edge {high:.3f} -> {flat:.3f}')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
