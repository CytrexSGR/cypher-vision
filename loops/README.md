# loops: shader worlds rendered to seamless video loops

Eleven raymarched or analytic fragment shaders, written for this project, and a small renderer that
turns one of them into a loop that fits a whole number of beats. No browser, no window: EGL and ffmpeg.

| file | what it does |
|---|---|
| `render.py` | renders a world as a loop (.mp4) or as stills, adds bloom, vignette and grain, prints seam and flicker numbers |
| `check_contact.py` | compiles parts of `worlds/techstep.frag` and measures that press, pistons and gears never run through each other |
| `gl.py` | OpenGL context without a window, on the card or on the CPU |
| `worlds/` | the shaders; `tx.glsl` is the shared triplanar texture code |

The worlds: `drop` (tunnel of light), `dub` (deep sea), `jumpup` (rubber creatures), `jungle`
(overgrown concrete), `liquid` (silk and jellyfish), `marsch` (rain and boot), `morgen` (coast at
dawn), `neuro` (nerves and liquid metal), `stadt` (wet city), `techstep` (machine hall), `tief`
(monoliths over black water).

## Example, no graphics card needed

Python with `moderngl`, `numpy`, `pillow`, plus `ffmpeg` and Mesa's EGL.

```sh
python3 loops/render.py --software --world dub --stills 2 9 --width 320 --pause 0 --out /tmp/dub
python3 loops/render.py --software --world liquid --duration 4 --beats 8 --width 320 --pause 0 --out /tmp/liquid.mp4
LOOP_SOFTWARE=1 python3 loops/check_contact.py
```

`--software` takes llvmpipe. Mesa may print a few `libEGL warning` lines while the renderer is picked;
they do no harm. A still takes between 2 and 30 seconds on 8 CPU cores, depending on the world.
Without `--software` the graphics card renders and NVENC encodes if ffmpeg can use it, else x264.

## Textures

Without a texture folder the materials are plain generated stand-ins. For real surfaces put
`tx_<material>_color.jpg`, `_normal.jpg` (OpenGL convention) and `_orm.jpg` (occlusion, roughness,
metal) into one folder and pass `--textures folder` or set `LOOP_TEXTURES`. The material names are
the sampler names in the shader (`uniform sampler2D tx_<material>_c`). `props/textures.py` makes such sets.

`--pause` rests after each frame so that something else can use the card at the same time.

## Test

`python3 loops/test_loops.py`
