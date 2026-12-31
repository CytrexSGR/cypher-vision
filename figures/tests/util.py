import os, pathlib, subprocess, sys, unittest

FIG = pathlib.Path(__file__).resolve().parent.parent
ENV = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}


def run(script, *args, env=None):
    return subprocess.run([sys.executable, str(FIG / script), *map(str, args)], capture_output=True, text=True, env={**ENV, **(env or {})})


class Case(unittest.TestCase):
    def ok(self, script, *args, **k):
        r = run(script, *args, **k)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        return r.stdout

    def fails(self, words, script, *args, **k):
        r = run(script, *args, **k)
        self.assertNotEqual(r.returncode, 0, r.stdout)
        self.assertIn(words, r.stderr + r.stdout)
        self.assertNotIn("Traceback", r.stderr)
