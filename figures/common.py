"""Shared by all tools: clear failures, required files, packages, Blender, the media folder."""
import importlib, os, pathlib, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent            # figures/
MEDIA = pathlib.Path(os.environ.get("CV_MEDIA") or ROOT.parent / "media")


def die(msg):
    sys.exit(f"error: {msg}")


def need(path, what="file"):
    p = pathlib.Path(path)
    if not p.exists():
        die(f"{what} not found: {p}")
    return p


def need_module(name, package=None):
    try:
        return importlib.import_module(name)
    except ImportError:
        die(f"Python package '{name}' is missing. Install it with: pip install {package or name} (see figures/requirements.txt)")


def need_program(name):
    if not shutil.which(name):
        die(f"program '{name}' not found on PATH")
    return name


def blender():
    exe = os.environ.get("BLENDER") or "blender"
    found = shutil.which(exe)
    if not found:
        die(f"Blender not found ('{exe}'). Install Blender or set the BLENDER environment variable to its executable.")
    return found


def run_in_blender(script, args):
    """Start `script` inside a headless Blender; fails if the script fails."""
    r = subprocess.run([blender(), "--factory-startup", "-b", "--python-exit-code", "1", "-P", str(script), "--", *map(str, args)])
    if r.returncode:
        die(f"Blender failed (exit code {r.returncode}), see its output above")
