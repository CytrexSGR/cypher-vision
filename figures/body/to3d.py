#!/usr/bin/env python3
"""Reference picture -> textured 3D model (Pixal3D / Trellis2 workflow on a ComfyUI server).
  to3d.py PICTURE OUT.glb [--faces 120000] [--server URL] [--workflow pixal3d.json]"""
import argparse, hashlib, json, pathlib
import _env
from common import die, need
from comfy import Comfy, add_server_argument, files_of


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("picture"); a.add_argument("out", type=pathlib.Path)
    a.add_argument("--faces", type=int, default=120000); a.add_argument("--seed", type=int)
    a.add_argument("--workflow", default=pathlib.Path(__file__).resolve().parent / "pixal3d.json")
    a.add_argument("--free-first", action="store_true", help="unload the server's models before")
    add_server_argument(a)
    a = a.parse_args()
    picture = need(a.picture, "picture")
    g = json.loads(need(a.workflow, "workflow").read_text())
    c = Comfy(a.server)
    if a.free_first:
        c.free()
    name = c.upload(picture, f"figure_{hashlib.sha1(picture.read_bytes()).hexdigest()[:10]}{picture.suffix}")
    for v in g.values():
        if v["class_type"] == "LoadImage": v["inputs"]["image"] = name
        if v["class_type"] == "DecimateMesh": v["inputs"]["target_face_count"] = a.faces
        if v["class_type"] == "SaveGLB": v["inputs"]["filename_prefix"] = f"figures/{a.out.stem}"
        if a.seed is not None and "seed" in v["inputs"]: v["inputs"]["seed"] = a.seed
    models = [f for f in files_of(c.run(g)) if str(f["filename"]).endswith(".glb")]
    if not models:
        die("the workflow produced no GLB file")
    print(c.download(models[0], a.out))


if __name__ == "__main__":
    main()
