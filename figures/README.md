# Figures: your own dancer on the stage

From a reference picture to a figure that dances to the beat. Two halves: `body/` makes the figure, `dance/` makes the motion.
Every step has a check. Do the check before the next step, a mistake is cheap early and expensive later.

## Before you start

| Needed | For | Setting |
|---|---|---|
| Python 3.10+ with `pip install -r figures/requirements.txt` | everything | |
| ffmpeg, ffprobe | `dance/prepare.py`, `dance/check.py --video` | on `PATH` |
| Blender 4 or 5 | `body/remesh.py`, `decimate.py`, `render.py` | `BLENDER` or `PATH` |
| ComfyUI server with a GPU | `body/picture.py`, `to3d.py`, pose estimation | `COMFY_URL` or `--server http://host:8188` |
| Google API key, optional | `body/picture.py --backend gemini` | `GEMINI_API_KEY` |
| the `media/` folder of the stage | default input and output of the dance tools | `CV_MEDIA` (default `../media`) |

Models the server needs: `picture.py` uses Krea2 turbo (`--unet`, `--clip`, `--vae` change the file names). `to3d.py` runs
`body/pixal3d.json` (Pixal3D / Trellis2 nodes of ComfyUI, BiRefNet, DINOv3, MoGe 2); the model file names are in that file.

Run everything from the repository root. Keep your working files outside the repository or in `work/` (ignored by git).

**Who may be a figure.** A figure must read as a clearly adult person, fully dressed. Use invented characters. A likeness of a
real person only with that person's consent. Motion derived from clips of real people stays on your machine: never commit it.

## Try it without a GPU

```
python3 figures/dance/synth.py work/try                                     # a synthetic motion, 8 beats
python3 figures/dance/retarget.py work/try/loops.json --out work/try/skel.json
python3 figures/dance/check.py work/try/skel.json                           # film strip of stick figures
python3 figures/body/synth.py work/try                                      # a generated mannequin and its picture
python3 figures/body/bake.py work/try/body.glb work/try/reference.png work/try/baked.glb
python3 figures/body/rig.py work/try/baked.glb work/try/guest.glb
python3 figures/body/strip.py work/try/guest.glb work/try/skel.json work/try/dance.png
```

Tests (about a minute; parts are skipped when Blender or a package is missing): `python3 -m unittest discover -s figures/tests`

## A figure

**1. Reference picture.** `python3 figures/body/picture.py robin "a woman of about 30 with ..., wearing ..." --out work/robin`
The pose and "adult, fully clothed" are added to your text. With your own character LoRA: `--lora FILE --prefix "trigger, "`.
*Check: open the picture and really look before anything is built from it.* Adult and dressed; arms clear of the body; a gap
between the legs; open hands; whole figure in frame. Every fault here ends up in the mesh and the rig.

**2. Picture to 3D.** `python3 figures/body/to3d.py work/robin/robin_7_0.png work/robin/raw.glb`
*Check:* `python3 figures/body/view.py work/robin/raw.glb work/robin/view.png 1.76 --parts` (front and side with a grid,
list of loose parts). Arms and legs separate, one face, nothing fused to the hips.

**3. Remesh.** `python3 figures/body/remesh.py work/robin/raw.glb work/robin/remeshed.glb 16000`
The raw model is a double shell that crosses itself once simplified.
*Check:* no shards of an inner layer, no dark spots (`render.py`, step 4).

**4. Bake the picture into the front.** `python3 figures/body/bake.py work/robin/remeshed.glb work/robin/robin_7_0.png work/robin/baked.glb`
Dark clothes may pick up the grey background: `--only-above 0.827` bakes head and collar only (with `--blur plain --gutter none`
for the exact behaviour of a plain blur without filling between the charts).
*Check:* the printed silhouette overlap is above 0.85, then `python3 figures/body/render.py work/robin/baked.glb work/robin/still`
and look at face, three-quarter and back.

**5. Hands.** `python3 figures/body/hands.py work/robin/baked.glb --plot work/robin/hands.png`
Picture-to-3D draws hands too large. A hand (wrist to finger tips) is about as long as the face (chin to hairline); read the
face height off `view.py` and pass it as `--face` (lengths on a figure 1.76 tall).
*Check:* the wrist line in the plot sits on the wrist. The tool prints the shrink factor.

**Triangle budget.** Count before you ship: every figure is drawn each frame.

| Figure | Triangles | How |
|---|---|---|
| crowd guest, near and mid | 6000 and 1500 | `rig.py` (`--near`, `--mid`) |
| hero in front of the booth | about 16000 | `remesh.py ... 16000` |
| one big figure close to the camera | 40000: body 24000, head 11000, hands 5000 | `decimate.py IN OUT --budget body=24000,head=11000,hands=5000` |

`decimate.py IN OUT --tris N` simplifies an already textured model and keeps its UVs.

**6a. As a hero (no rig needed).** Copy the GLB to `media/m3d_held_<name>.glb`. The stage rigs it at load. In
`src/17f-helden.js` add a `HELDEN.<name>` entry (file, `hoehe` height, `hand` factor from step 5, `kinn` chin height, capsule
radii `rad`, joints `J`) and a spot per set in `PLAETZE`. Read the joint positions off the picture of
`view.py work/robin/baked.glb view.png <hoehe>`. Start from an existing entry.
*Check:* in the browser, `HELDEN.foto("<name>", beat, ...)` at several beats.

**6b. As a crowd guest.** `python3 figures/body/rig.py work/robin/baked.glb media/m3d_gast_1.glb --debug work/robin/joints.png --hand 0.9`
(names `m3d_gast_1.glb` to `_8.glb`, loaded by `src/17h-reihe.js`).
*Check:* the joints picture (shoulders, elbows, wrists, knees on the body; correct with `--fix fix.json`, see `rig.py --help`),
then the film strip `python3 figures/body/strip.py media/m3d_gast_1.glb media/tanz_skelett.json work/robin/dance.png`: no flaps
between arm and hip, no torn shoulders, feet on the floor.

## Motion

The stage plays files in the format of [`dance/FORMAT.md`](dance/FORMAT.md).

**1. Clip.** A single dancer, whole body, fixed camera, music with a steady tempo.
`python3 figures/dance/prepare.py clip.mp4 work/dance/input.mp4 [--free]` (crop, 30 fps, at most 10 s).

**2. Pose estimation** (not part of these tools). Run SAM 3D Body on the input video, for example with its ComfyUI nodes, and
export BVH: the 127-joint skeleton (`joint_002` ...), centimetres, 30 fps. Put it at `work/dance/bvh/<id>/<any>.bvh`.

**3. List the clips** in `work/dance/loops.json` (see `dance/loops.example.json`): `bpm` and `first_beat`, or `beats` in seconds.

**4. Retarget.** `python3 figures/dance/retarget.py work/dance/loops.json`
writes `media/tanz_skelett.json` and a report. It levels the figure (the camera tilt is corrected so the mass sits over the
standing foot), pins the feet and closes the loop. `dance/calibration.json` holds the neutral posture of the pose model; for
another model measure it on frames where the dancer just stands: `--calibrate <id> FROM TO`.
*Check:* in the report, `seam_ratio` (jump at the loop end against the mean step) near 1, `foot_slide_cm_s_after` near 0,
`stance_cm_after` lower than before.

**5. Check.** `python3 figures/dance/check.py media/tanz_skelett.json`
Shoulders, chest and head face the way the hips do; seam against mean step. Look at the strips. With `--video clip.mp4
--beats <the nine "grid" times of the report>` the source frames stand beside the figure.

**6. Cut into steps.** `python3 figures/dance/cut.py` writes `media/tanz_schritte.json`.
A long recorded loop looks unsynchronised because it never repeats inside. Cut 2 or 4 beats and mirror them.
*Check:* `python3 figures/dance/check.py media/tanz_schritte.json`, look at the strips, then keep the good ones:
`cut.py --keep name_2,name_4`.

**7. On the stage.** The order of the steps is `TANZPLAN.folge` in `src/17b-publikum.js`: enter your loop names there.
*Check:* watch it with music for several changes (every 64 beats).

## Putting your figures on the stage: `media/figures.json`

The stage has a step order and two heroes built into the code. A file `figures.json` in the media folder replaces them; without it nothing changes.

```json
{ "plan": ["my_loop_2", "my_loop_4"],
  "heroes": { "me": { "datei": "media/m3d_held_me.glb", "hoehe": 1.8, "hand": 0.9 } },
  "places": { "club": [["me", 0, 0.05, 16.6, 0]] } }
```

- `plan`: loop names from your dance file, a new one every 16 bars. Heroes and crowd dance the same step.
- `heroes`: `datei` (the textured A-pose GLB) and `hoehe` (its height in metres) are required. Every other field of a `HELDEN` entry in
  `src/17f-helden.js` can be set the same way (`hand`, `kinn` = chin height, `spur`, `rad`, ...). The defaults fit a slim adult. If limbs bend in the
  wrong place give `spine` (hips, spine, chest, neck, head) and `side` (shoulder, elbow, wrist, hip, knee, ankle of the left side) as `[x, y, z]`.
- `places`: per set `[name, x, y, z, turn]`; if given, it replaces all built-in places. The crowd keeps the built-in spots free
  (x 0 and 3.7 in front of the booth), so put heroes there or expect somebody to stand in them.
