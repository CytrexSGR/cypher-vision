#!/usr/bin/env python3
"""Reference picture of a figure in A-pose, as input for the 3D step. The figure is described as adult and fully dressed;
that part of the prompt is always appended.
  picture.py NAME "who and what they wear" --out DIR [--n 3] [--seed 7] [--server URL]           local, ComfyUI (Krea2 turbo)
  picture.py NAME "..." --out DIR --lora FILE --prefix "trigger words, "                          with your own character LoRA
  picture.py NAME "..." --out DIR --backend gemini [--ref IMG] [--views front,left,back,right]    Google API (GEMINI_API_KEY)"""
import argparse, base64, json, os, pathlib, urllib.error, urllib.request
import _env
from common import die, need
from comfy import Comfy, add_server_argument

STYLE = (" Full body character shown head to toe with margin, standing straight and upright, symmetrical clear A-pose: "
         "both arms straight and held about 35 degrees away from the body with a clearly visible gap between arms and torso, open relaxed hands "
         "with fingers slightly apart, feet hip-width apart with a clear gap between the legs, eyes open, friendly closed-mouth expression. "
         "High quality stylized 3D animated feature film character render (not a photo), appealing clear silhouette, realistic adult proportions "
         "about 7 heads tall with a fairly small head and long legs, mature facial features, soft detailed fabric, rich harmonious colours. "
         "Adult person, fully clothed, no logos, no text. Even neutral studio lighting, no cast shadows, plain uniform light grey background, "
         "camera straight on at mid-height.")
VIEWS = {"front": "seen exactly from the front, facing the camera",
         "left": "seen exactly from the character's left side (true 90 degree side profile)",
         "back": "seen exactly from behind (true back view)",
         "right": "seen exactly from the character's right side (true 90 degree side profile)"}


def graph(a):
    g = {}
    L = lambda i, k=0: [str(i), k]

    def n(i, t, **k):
        g[str(i)] = {"class_type": t, "inputs": k}
    n(1, "UNETLoader", unet_name=a.unet, weight_dtype="default")
    n(2, "CLIPLoader", clip_name=a.clip, type="krea2", device="default")
    n(3, "VAELoader", vae_name=a.vae)
    model = L(1)
    if a.lora:
        n(10, "LoraLoaderModelOnly", model=L(1), lora_name=a.lora, strength_model=a.lora_strength); model = L(10)
    n(4, "CLIPTextEncode", clip=L(2), text=a.prefix + a.brief + STYLE)
    n(5, "ConditioningZeroOut", conditioning=L(4))
    n(6, "EmptyLatentImage", width=1024, height=1536, batch_size=a.n)
    n(7, "KSampler", model=model, seed=a.seed, steps=8, cfg=1.0, sampler_name="euler", scheduler="simple", positive=L(4), negative=L(5), latent_image=L(6), denoise=1.0)
    n(8, "VAEDecode", samples=L(7), vae=L(3))
    n(9, "SaveImage", images=L(8), filename_prefix=f"figures/{a.name}")
    return g


def with_comfy(a):
    c = Comfy(a.server)
    for i, f in enumerate(c.run(graph(a))["9"]["images"]):
        print(c.download(f, a.out / f"{a.name}_{a.seed}_{i}.png"))


def gemini(key, model, parts):
    body = {"contents": [{"parts": parts}], "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16"}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                 data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            answer = json.load(r)
    except urllib.error.HTTPError as e:
        die(f"Gemini answered {e.code}: {e.read().decode(errors='replace')[:400]}")
    except urllib.error.URLError as e:
        die(f"Gemini not reachable: {e.reason}")
    for c in answer.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            if "inlineData" in p:
                return base64.b64decode(p["inlineData"]["data"])
    die(f"Gemini returned no picture: {json.dumps(answer)[:600]}")


def picture_part(path):
    return {"inlineData": {"mimeType": "image/png", "data": base64.b64encode(pathlib.Path(path).read_bytes()).decode()}}


def with_gemini(a):
    key = os.environ.get("GEMINI_API_KEY") or die("GEMINI_API_KEY is not set")
    views = a.views.split(",")
    if set(views) - set(VIEWS) or views[0] != "front":
        die("--views starts with front and takes front,left,back,right")
    front = a.out / f"{a.name}_front.png"
    for view in views:
        to = a.out / f"{a.name}_{view}.png"
        if to.exists():
            print("kept", to); continue
        if view == "front":
            parts = []
            if a.ref:
                parts += [picture_part(need(a.ref, "reference picture")), {"text": "Use the character in the attached image as the identity. "}]
        else:
            parts = [picture_part(front), {"text": "Render exactly the same character (same face, hair, clothing, colours, proportions, pose) as in the attached image. "}]
        parts.append({"text": a.prefix + a.brief + " " + VIEWS[view] + "." + STYLE})
        data = gemini(key, a.gemini_model, parts)
        a.out.mkdir(parents=True, exist_ok=True); to.write_bytes(data); print(to)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("name"); a.add_argument("brief"); a.add_argument("--out", type=pathlib.Path, required=True)
    a.add_argument("--backend", choices=("comfy", "gemini"), default="comfy")
    a.add_argument("--n", type=int, default=3); a.add_argument("--seed", type=int, default=7)
    a.add_argument("--prefix", default="", help="text before the brief, e.g. LoRA trigger words")
    a.add_argument("--lora"); a.add_argument("--lora-strength", type=float, default=1.0)
    a.add_argument("--unet", default="krea2_turbo_fp8_scaled.safetensors")
    a.add_argument("--clip", default="qwen3vl_4b_fp8_scaled.safetensors")
    a.add_argument("--vae", default="qwen_image_vae.safetensors")
    a.add_argument("--ref"); a.add_argument("--views", default="front"); a.add_argument("--gemini-model", default="gemini-3-pro-image")
    add_server_argument(a)
    a = a.parse_args()
    (with_gemini if a.backend == "gemini" else with_comfy)(a)


if __name__ == "__main__":
    main()
