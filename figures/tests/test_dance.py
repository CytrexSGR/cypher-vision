import json, pathlib, shutil, subprocess, tempfile, unittest
from util import Case, run


class Dance(Case):
    @classmethod
    def setUpClass(c):
        c.tmp = pathlib.Path(tempfile.mkdtemp())
        r = run("dance/synth.py", c.tmp)
        assert r.returncode == 0, r.stderr

    @classmethod
    def tearDownClass(c):
        shutil.rmtree(c.tmp)

    def test_synthetic_motion_has_the_format(self):
        d = json.loads((self.tmp / "synthetic.json").read_text())
        self.assertEqual((d["version"], d["knochen"], len(d["parent"]), len(d["joints"])), (1, 17, 17, 17))
        l = d["loops"][0]
        self.assertEqual((l["beats"], l["frames"], len(l["hip"]), len(l["quat"])), (8, 64, 64, 64 * 17 * 4))

    def test_check_passes_and_draws_a_strip(self):
        out = self.ok("dance/check.py", self.tmp / "synthetic.json", "--out", self.tmp / "strip")
        self.assertIn("synth", out)
        self.assertTrue(list((self.tmp / "strip").glob("*.png")))

    def test_check_fails_when_the_chest_looks_backwards(self):
        d = json.loads((self.tmp / "synthetic.json").read_text())
        q = d["loops"][0]["quat"]
        for f in range(64):
            q[(f * 17 + 2) * 4:(f * 17 + 3) * 4] = [0, 1, 0, 0]
        (self.tmp / "bad.json").write_text(json.dumps(d))
        self.fails("WRONG", "dance/check.py", self.tmp / "bad.json", "--out", self.tmp / "bad")

    def test_bvh_is_retargeted_cut_and_checked(self):
        self.ok("dance/retarget.py", self.tmp / "loops.json", "--out", self.tmp / "skel.json")
        rep = json.loads((self.tmp / "skel.report.json").read_text())["synth"]
        self.assertLess(rep["seam_ratio"], 2)
        self.assertLess(rep["foot_slide_cm_s_after"], 5)
        self.ok("dance/check.py", self.tmp / "skel.json", "--out", self.tmp / "s2")
        self.ok("dance/cut.py", "--in", self.tmp / "skel.json", "--out", self.tmp / "steps.json")
        names = [l["name"] for l in json.loads((self.tmp / "steps.json").read_text())["loops"]]
        self.assertEqual(names, ["synth_2", "synth_4"])
        self.ok("dance/check.py", self.tmp / "steps.json", "--out", self.tmp / "s3")

    def test_calibrate_writes_the_neutral_posture(self):
        self.ok("dance/retarget.py", self.tmp / "loops.json", "--calibrate", "synth", "0", "20", "--calibration", self.tmp / "cal.json")
        self.assertEqual(sorted(json.loads((self.tmp / "cal.json").read_text())), ["chest", "foot", "head", "hips"])

    def test_missing_files_give_a_clear_message(self):
        self.fails("error: loop list not found", "dance/retarget.py", self.tmp / "nope.json")
        self.fails("error: dance file not found", "dance/cut.py", "--in", self.tmp / "nope.json")
        self.fails("error: dance file not found", "dance/check.py", self.tmp / "nope.json")
        self.fails("error: clip not found", "dance/prepare.py", self.tmp / "nope.mp4", self.tmp / "x.mp4")

    def test_prepare_crops_to_the_figure_at_30_fps(self):
        src, out = self.tmp / "clip.mp4", self.tmp / "input.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=black:s=640x360:r=25:d=2",
                        "-vf", "drawbox=x=270:y=60:w=100:h=260:color=white:t=fill", str(src)], check=True)
        self.ok("dance/prepare.py", src, out)
        info = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height,r_frame_rate", "-of", "csv=p=0", str(out)]).decode().strip().split(",")
        self.assertLess(int(info[0]), 260)
        self.assertEqual(info[2], "30/1")

    def test_prepare_says_when_the_server_is_not_there(self):
        src = self.tmp / "clip2.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=white:s=64x64:r=25:d=1", str(src)], check=True)
        self.fails("error: ComfyUI server not reachable", "dance/prepare.py", src, self.tmp / "y.mp4", "--free", "--server", "http://127.0.0.1:1")


if __name__ == "__main__":
    unittest.main()
