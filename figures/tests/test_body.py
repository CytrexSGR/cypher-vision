import json, pathlib, shutil, tempfile, unittest
from util import Case, run, ENV, FIG
import sys
sys.path[:0] = [str(FIG), str(FIG / "body")]


def have(*mods):
    import importlib.util
    return all(importlib.util.find_spec(m) for m in mods)


BLENDER = bool(shutil.which(ENV.get("BLENDER") or "blender"))


class Body(Case):
    @classmethod
    def setUpClass(c):
        c.tmp = pathlib.Path(tempfile.mkdtemp())
        r = run("body/synth.py", c.tmp)
        assert r.returncode == 0, r.stderr
        c.body, c.ref = c.tmp / "body.glb", c.tmp / "reference.png"

    @classmethod
    def tearDownClass(c):
        shutil.rmtree(c.tmp)

    def mesh(self, path):
        import glb
        return glb.read(path)

    def test_synthetic_body_is_a_textured_figure(self):
        P, UV, F, tex, _ = self.mesh(self.body)
        self.assertGreater(len(F), 2000)
        size = P.max(0) - P.min(0)
        self.assertAlmostEqual(float(size[1]), 1.76, delta=.05)

    def test_view_draws_front_and_side(self):
        self.ok("body/view.py", self.body, self.tmp / "view.png", "1.76", "--parts")
        self.assertTrue((self.tmp / "view.png").stat().st_size > 1000)

    @unittest.skipUnless(have("cv2"), "needs opencv")
    def test_bake_takes_the_emblem_of_the_picture_into_the_texture(self):
        import numpy as np
        out = self.tmp / "baked.glb"
        self.ok("body/bake.py", self.body, self.ref, out)
        red = lambda t: int(((t[..., 0] > 170) & (t[..., 1] < 70) & (t[..., 2] < 70)).sum())
        a, b = self.mesh(self.body), self.mesh(out)
        self.assertEqual(red(a[3]), 0)
        self.assertGreater(red(b[3]), 100)
        self.assertEqual((len(a[2]), len(a[0])), (len(b[2]), len(b[0])))
        low = self.tmp / "baked_head.glb"
        self.ok("body/bake.py", self.body, self.ref, low, "--only-above", "0.83", "--blur", "plain", "--gutter", "none")
        self.assertEqual(red(self.mesh(low)[3]), 0)          # the emblem sits on the chest, below the limit

    def test_hands_are_measured_against_the_face(self):
        out = self.ok("body/hands.py", self.body, "--face", "0.19", "--plot", self.tmp / "hands.png")
        self.assertIn("hand/face", out)
        self.assertTrue((self.tmp / "hands.png").exists())

    @unittest.skipUnless(have("cv2", "skimage", "xatlas", "fast_simplification"), "needs the rig packages")
    def test_rig_and_film_strip(self):
        import glb
        self.ok("body/rig.py", self.body, self.tmp / "guest.glb")
        meshes, extras = glb.read_rigged(self.tmp / "guest.glb")
        self.assertEqual(sorted(meshes), ["mitte", "nah"])
        self.assertEqual(sorted(extras), ["breit", "offen"])
        self.assertLessEqual(len(meshes["nah"]["F"]), 6000)
        self.assertLessEqual(len(meshes["mitte"]["F"]), 1500)
        self.assertLess(int(meshes["nah"]["S"][:, :2].max()), 17)
        r = run("dance/synth.py", self.tmp / "m")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.ok("body/strip.py", self.tmp / "guest.glb", self.tmp / "m" / "synthetic.json", self.tmp / "strip.png")
        self.assertTrue((self.tmp / "strip.png").exists())

    @unittest.skipUnless(BLENDER, "needs Blender")
    def test_remesh_and_decimate_keep_the_budget(self):
        self.ok("body/remesh.py", self.body, self.tmp / "remeshed.glb", "8000")
        P, UV, F, tex, _ = self.mesh(self.tmp / "remeshed.glb")
        self.assertLessEqual(len(F), 8100)
        self.ok("body/decimate.py", self.tmp / "remeshed.glb", self.tmp / "low.glb", "--tris", "3000")
        self.assertLessEqual(len(self.mesh(self.tmp / "low.glb")[2]), 3100)
        self.ok("body/decimate.py", self.tmp / "remeshed.glb", self.tmp / "parts.glb", "--budget", "body=2000,head=1000,hands=500")
        self.assertLessEqual(len(self.mesh(self.tmp / "parts.glb")[2]), 4500)

    def test_blender_missing_is_said_clearly(self):
        for script, extra in (("body/remesh.py", ["100"]), ("body/decimate.py", ["--tris", "100"]), ("body/render.py", [])):
            self.fails("error: Blender not found", script, self.body, self.tmp / "o", *extra, env={"BLENDER": "/no/blender"})

    def test_missing_files_and_server_are_said_clearly(self):
        nope = self.tmp / "nope.glb"
        self.fails("error: model not found", "body/view.py", nope, self.tmp / "v.png", "1.7")
        self.fails("error: model not found", "body/hands.py", nope)
        self.fails("error: model not found", "body/remesh.py", nope, self.tmp / "o.glb", "100")
        self.fails("error: no ComfyUI server", "body/picture.py", "x", "a dancer", "--out", self.tmp, env={"COMFY_URL": ""})
        self.fails("error: ComfyUI server not reachable", "body/to3d.py", self.ref, self.tmp / "m.glb", "--server", "http://127.0.0.1:1")
        self.fails("error: GEMINI_API_KEY", "body/picture.py", "x", "a dancer", "--out", self.tmp, "--backend", "gemini", env={"GEMINI_API_KEY": ""})

    def test_picture_and_to3d_talk_to_a_server(self):
        import fake_comfy
        with fake_comfy.serve() as (url, seen):
            self.ok("body/picture.py", "x", "a dancer", "--out", self.tmp / "pics", "--server", url, "--lora", "own.safetensors", "--prefix", "trig, ")
            g = seen[-1]
            text = next(v["inputs"]["text"] for v in g.values() if v["class_type"] == "CLIPTextEncode")
            self.assertTrue(text.startswith("trig, a dancer"))
            self.assertIn("adult", text)
            self.assertIn("fully clothed", text)
            self.assertTrue(any(v["class_type"] == "LoraLoaderModelOnly" for v in g.values()))
            self.assertTrue(list((self.tmp / "pics").glob("x_*.png")))
            self.ok("body/to3d.py", self.ref, self.tmp / "model.glb", "--server", url, "--faces", "5000")
            g = seen[-1]
            self.assertEqual([v["inputs"]["target_face_count"] for v in g.values() if v["class_type"] == "DecimateMesh"], [5000])
            self.assertTrue((self.tmp / "model.glb").exists())


if __name__ == "__main__":
    unittest.main()
