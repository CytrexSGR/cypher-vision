# props: stage props and materials

| file | what it does |
|---|---|
| `kit.py` | helpers to model a small prop in Blender by script (box, cylinder, lathe, tube, ring, prism) and `bake()` it into one mesh of height 1 with baked 1k maps |
| `example_prop.py` | a bar stool made with the kit |
| `glbnorm.py` | brings any static GLB to the same form: origin bottom centre, height 1, transforms baked in |
| `preview.py` | two views of a GLB with Blender on the CPU |
| `textures.py` | pictures to tileable colour, normal and ORM maps; optionally generates and upscales pictures on a ComfyUI server |
| `materials.json` | 33 material prompts with tile size in metres, metalness, roughness and relief |
| `memwatch.sh` | cancels ComfyUI jobs and unloads models before a machine with shared memory freezes |

## Example without a graphics card

Needs Blender (on the PATH or in `BLENDER`), numpy and pillow.

```sh
blender -b -P props/example_prop.py -- /tmp/props          # /tmp/props/barstool.glb
python3 props/glbnorm.py /tmp/props/barstool.glb /tmp/props/barstool_norm.glb
python3 props/preview.py /tmp/props/barstool.glb /tmp/props/view.png

# a material from any picture, here a rendered one; loops/render.py --textures can read the result
python3 -c "from PIL import Image; Image.effect_noise((1280, 1280), 40).convert('RGB').save('/tmp/props/stone.png')"
echo '{"stone": {"metres": 2, "rough": 0.8, "relief": 1}}' > /tmp/props/materials.json
python3 props/textures.py maps --materials /tmp/props/materials.json --in /tmp/props --out /tmp/props/tx
```

For a loop, the material names have to be the ones the shader asks for (`tx_<material>_c`).

## With a ComfyUI server

`textures.py gen` takes your own text-to-image workflow in API format, with the strings `%PROMPT%`,
`%SEED%` and `%PREFIX%` where prompt, seed and file prefix go. `textures.py upscale --model NAME`
runs an upscale model you have on the server. The server comes from `--server` or `COMFY_URL`.

## Test

`python3 props/test_props.py` (the Blender test is skipped without Blender).
