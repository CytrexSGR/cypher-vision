# tools/visuals: checks and helpers for background videos

| file | what it does |
|---|---|
| `check.py` | per video: brightness flashes (seam included), flicker number and area, biggest jump between frames; optional flicker map and frame strip |
| `loop.py` | makes a silent, small, seamless loop with a key frame every 15 frames |
| `sheet.py` | contact sheet with one row of frames per clip |
| `video.py` | shared ffmpeg reading |

Needs ffmpeg, numpy and pillow. No graphics card. To measure flashes on a running page instead of a
file, see `tools/flash.py`.

## Example

```sh
ffmpeg -v error -y -f lavfi -i testsrc2=s=1280x720:r=24:d=4 -pix_fmt yuv420p /tmp/in.mp4
python3 tools/visuals/loop.py /tmp/in.mp4 /tmp/loop.mp4
python3 tools/visuals/check.py /tmp/loop.mp4 --map /tmp/map.png --strip /tmp/jump.png
python3 tools/visuals/sheet.py /tmp/sheet.jpg /tmp/in.mp4 /tmp/loop.mp4
```

How to read the numbers: `flashes_in_worst_second` counts steps of mean brightness above 20 (of 255);
more than 3 is a strobe. `flicker` is the mean distance of a frame from the average of its two
neighbours, `flicker_area_percent` the share of pixels where that distance exceeds 12. Compare them
between versions of the same clip; there is no absolute limit for them.

## Test

`python3 tools/visuals/test_visuals.py`
