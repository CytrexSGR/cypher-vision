"""python3 loops/test_loops.py   (runs on the CPU renderer, no graphics card needed)"""
import os, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import render

ENV = dict(os.environ, LOOP_SOFTWARE='1')


def run(*args):
    return subprocess.run([sys.executable, *args], cwd=HERE, env=ENV, capture_output=True, text=True, timeout=120)


class Loops(unittest.TestCase):
    def test_every_world_is_complete_and_has_a_palette(self):
        self.assertEqual(render.worlds(), sorted(render.PAL))
        for w in render.worlds():
            s = render.source(w, 5.62)
            self.assertNotIn('//#include', s)
            self.assertIn('void main', s)

    def test_stand_in_textures_are_the_same_every_time(self):
        a, b = render.stand_in('beton', 'color'), render.stand_in('beton', 'color')
        self.assertEqual(a.tobytes(), b.tobytes())
        self.assertNotEqual(a.tobytes(), render.stand_in('stahl', 'color').tobytes())

    def test_missing_texture_names_the_file(self):
        with self.assertRaises(SystemExit) as e:
            render.texture_image('/nonexistent', 'beton', 'color')
        self.assertIn('tx_beton_color.jpg', str(e.exception))

    def test_still_and_loop(self):
        with tempfile.TemporaryDirectory() as d:
            r = run('render.py', '--world', 'dub', '--stills', '1', '--width', '160', '--pause', '0', '--out', f'{d}/s')
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertGreater(render.np.asarray(render.Image.open(f'{d}/s_0100.png')).std(), 5)
            r = run('render.py', '--world', 'dub', '--duration', '1', '--beats', '2', '--width', '160', '--pause', '0',
                    '--codec', 'libx264', '--out', f'{d}/l.mp4')
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertIn('"seam"', r.stdout)
            self.assertTrue(os.path.getsize(f'{d}/l.mp4') > 1000)

    def test_machines_do_not_run_through_each_other(self):
        r = run('check_contact.py')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == '__main__':
    unittest.main()
