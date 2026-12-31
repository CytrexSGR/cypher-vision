"""python3 tools/visuals/test_visuals.py   (synthetic clips made with ffmpeg)"""
import os, subprocess, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check, loop, sheet, video


def clip(path, source, extra=()):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', source, *extra,
                    '-c:v', 'libx264', '-qp', '0', '-pix_fmt', 'yuv420p', path], check=True)


class Visuals(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        at = lambda n: os.path.join(cls.dir.name, n)
        cls.still, cls.strobe, cls.cut = at('still.mp4'), at('strobe.mp4'), at('cut.mp4')
        cls.at = staticmethod(at)
        clip(cls.still, 'color=c=gray:s=320x180:r=24:d=2')
        clip(cls.strobe, 'color=c=black:s=320x180:r=24:d=2', ['-vf', "drawbox=c=white:t=fill:enable='eq(mod(n,4),0)'"])
        clip(cls.cut, 'color=c=black:s=320x180:r=24:d=2', ['-vf', "drawbox=c=white:t=fill:enable='gte(n,30)'"])

    @classmethod
    def tearDownClass(cls):
        cls.dir.cleanup()

    def test_a_still_picture_is_quiet(self):
        r = check.check(self.still)
        self.assertEqual((r['brightness_step'], r['flashes_in_worst_second'], r['flicker']), (0, 0, 0))

    def test_a_strobe_is_loud(self):
        r = check.check(self.strobe)
        self.assertGreater(r['flashes_in_worst_second'], 6)
        self.assertGreater(r['flicker_area_percent'], 20)

    def test_a_single_cut_is_found(self):
        r = check.check(self.cut)
        self.assertEqual(r['biggest_jump_frame'], 29)     # step from frame 29 to 30
        self.assertEqual(r['flashes_in_worst_second'], 2)   # the cut, and the way back at the loop seam
        check.strip(self.cut, self.at('s.png'))
        check.flicker_map(self.cut, self.at('m.png'), start=1)
        self.assertTrue(os.path.getsize(self.at('s.png')) and os.path.getsize(self.at('m.png')))

    def test_loop_has_the_wanted_form_and_is_shorter_by_the_blend(self):
        loop.loop(self.cut, self.at('l.mp4'), size=(160, 90), fps=24, blend=0.5)
        w, h, fps, seconds = video.probe(self.at('l.mp4'))
        self.assertEqual((w, h, fps), (160, 90, 24))
        self.assertAlmostEqual(seconds, 1.5, delta=0.1)

    def test_sheet_has_one_row_per_clip(self):
        sheet.sheet([self.still, self.cut], self.at('sheet.jpg'), frames=3, cell=(96, 54))
        from PIL import Image
        self.assertEqual(Image.open(self.at('sheet.jpg')).size, (288, 108))

    def test_missing_file_is_named(self):
        with self.assertRaises(SystemExit) as e:
            check.check('/nonexistent.mp4')
        self.assertIn('/nonexistent.mp4', str(e.exception))


if __name__ == '__main__':
    unittest.main()
