"""python3 props/test_props.py   (needs numpy and pillow; the Blender test is skipped without Blender)"""
import json, os, shutil, struct, subprocess, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import glbnorm, textures
import numpy as np
from PIL import Image


def box_glb(path, node):
    """A box 2 x 4 x 2 standing on nothing in particular, placed by the node transform."""
    pts = np.array([[x, y, z] for x in (-1, 1) for y in (-2, 2) for z in (-1, 1)], '<f4')
    tri = np.array([0, 1, 2, 2, 1, 3, 4, 6, 5, 5, 6, 7], '<u2')
    blob = pts.tobytes() + tri.tobytes()
    j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, **node)],
             meshes=[dict(primitives=[dict(attributes=dict(POSITION=0), indices=1)])],
             accessors=[dict(bufferView=0, componentType=5126, count=8, type='VEC3', min=[-1, -2, -1], max=[1, 2, 1]),
                        dict(bufferView=1, componentType=5123, count=12, type='SCALAR')],
             bufferViews=[dict(buffer=0, byteOffset=0, byteLength=96), dict(buffer=0, byteOffset=96, byteLength=24)],
             buffers=[dict(byteLength=len(blob))])
    js = json.dumps(j).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A)
                + js + struct.pack('<II', len(blob), 0x004E4942) + blob)


class Props(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.at = lambda n: os.path.join(self.dir.name, n)

    def tearDown(self):
        self.dir.cleanup()

    def test_glb_gets_height_one_on_the_floor(self):
        # turned 90 degrees about x, so the 4 m side lies along z and the height is 2
        box_glb(self.at('in.glb'), dict(translation=[5, 7, -3], rotation=[0.7071068, 0, 0, 0.7071068]))
        r = glbnorm.normalise(self.at('in.glb'), self.at('out.glb'))
        self.assertEqual((r['triangles'], r['size']), (4, [1.0, 1.0, 2.0]))
        j, buf = glbnorm.read(self.at('out.glb'))
        v = glbnorm.view(j, buf, 0)
        np.testing.assert_allclose(v.min(0), [-.5, 0, -1], atol=1e-5)
        np.testing.assert_allclose(v.max(0), [.5, 1, 1], atol=1e-5)
        self.assertNotIn('translation', j['nodes'][0])

    def test_glb_refuses_other_files(self):
        with open(self.at('x.glb'), 'wb') as f:
            f.write(b'nothing')
        with self.assertRaises(SystemExit) as e:
            glbnorm.normalise(self.at('x.glb'), self.at('y.glb'))
        self.assertIn('not a binary glTF', str(e.exception))

    def test_maps_tile_and_have_the_names_the_renderer_reads(self):
        rng = np.random.default_rng(1)
        noise = Image.fromarray((rng.random((40, 40, 3)) * 255).astype(np.uint8)).resize((320, 320), Image.BICUBIC)
        noise.save(self.at('stone.png'))
        info = textures.maps(self.at('stone.png'), self.dir.name, 'stone', dict(metres=2, rough=.6), size=256)
        for kind in ('color', 'normal', 'orm'):
            with Image.open(self.at(f'tx_stone_{kind}.jpg')) as im:
                self.assertEqual(im.size, (256, 256))
        self.assertLess(info['edge'], info['inside'] * 2 + 2)          # no visible step at the edge
        self.assertAlmostEqual(info['rough'], .6, delta=.05)

    def test_workflow_placeholders(self):
        g = textures.fill({'a': {'text': '%PROMPT%', 'seed': '%SEED%', 'name': 'x_%PREFIX%'}}, PROMPT='p', SEED=7, PREFIX='q')
        self.assertEqual(g, {'a': {'text': 'p', 'seed': 7, 'name': 'x_q'}})

    def test_memory_guard_empties_the_server_when_memory_is_short(self):
        seen = []

        class H(BaseHTTPRequestHandler):
            def do_POST(self):
                seen.append(self.path)
                self.rfile.read(int(self.headers['Content-Length']))
                self.send_response(200)
                self.end_headers()

            def log_message(self, *a):
                pass
        srv = HTTPServer(('127.0.0.1', 0), H)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        with open(self.at('meminfo'), 'w') as f:
            f.write('MemAvailable:    2097152 kB\n')
        r = subprocess.run([os.path.join(HERE, 'memwatch.sh'), f'http://127.0.0.1:{srv.server_port}'],
                           env=dict(os.environ, MEMINFO=self.at('meminfo'), MIN_GB='15'), capture_output=True, text=True, timeout=30)
        srv.shutdown()
        srv.server_close()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertEqual(seen, ['/queue', '/interrupt', '/free'])

    @unittest.skipUnless(shutil.which(os.environ.get('BLENDER') or 'blender'), 'no Blender')
    def test_example_prop_builds_and_renders(self):
        exe = os.environ.get('BLENDER') or 'blender'
        r = subprocess.run([exe, '-b', '--python-exit-code', '1', '-P', os.path.join(HERE, 'example_prop.py'), '--', self.dir.name],
                           capture_output=True, text=True, timeout=300)
        self.assertIn('built barstool', r.stdout, (r.stdout + r.stderr)[-2000:])
        r = subprocess.run([sys.executable, os.path.join(HERE, 'preview.py'), self.at('barstool.glb'), self.at('p.png')],
                           capture_output=True, text=True, timeout=300)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(Image.open(self.at('p_0.png')).size, (512, 512))


if __name__ == '__main__':
    unittest.main()
