# Camera and staging

## An automatic camera needs hulls, limits and a numeric rule for covering
- **Problem:** new set pieces blocked the lens, moves jerked, one ride past the bar had 42 to 50 % of the frame covered.
- **Solution:** give every large body an ellipsoid hull, look about 2 s ahead, ease the wanted offset before the spring (0.4 s), push out softly along the hull, cap acceleration at 22 units/s² and turning at 34 °/s, and count the frames where a near solid object covers more than 12 %.
- **Measured** in a run without rendering: the bar ride went to 7 % covered, director cost 0.02 to 0.11 ms per frame. The cover figure is the director's own ray estimate, not picture pixels; peaks of 25 % remain and one club spot reaches 100 %.
- **File:** `src/16b-weg.js`, `src/16b-regie.js`

## Test the camera in time lapse and let numbers find the faults
- **Problem:** stills cannot show jerks, turn speed or a camera passing through things.
- **Solution:** drive the director with a fake clock (20 frames a second, 128 bars of groove, break, build and drop) with the same smoothing as live, and report cuts, hull depth, speed, turn rate, jerk and covering per shot. Check covering again after adding a jerk limiter.
- **Measured:** jerks up to 139 units/s² found; turn rate from 86 to 35 °/s. In the club the limiter made covering worse and was turned off there. New rides were only simulated, not watched.
- **File:** `tools/kamera_pruef.js`

## A flash limiter as the last pass, with an exception for camera cuts
- **Problem:** cuts, effects and bright moving things can flash. The limiter, which blends with the previous frame, painted ghosts of the old picture after every cut and trails behind bright lamps.
- **Solution:** limit the change of local brightness (0.45 per second on a grid about 60 cells wide) in the very last pass, and resize its buffers with the window. Let a detected cut (camera moved more than 4 units, or view dot below 0.94) through unlimited, at most once per 0.6 s. Dim lamps that pass close instead of weakening the guard.
- **Seen** on air and in test pictures; the thresholds come from the code. The limiter alone did not stop a scene that failed the flash check: the content had to change (see [testing](testing.md)). It works on brightness only.
- **File:** `src/16z-blitzschutz.js`

## A generated model must not go on air because its file appeared
- **Problem:** ordered 3D models arrived with wrong orientation, missing joints or parts that could not move.
- **Solution:** keep a list of models somebody has rendered from four sides and looked at. Always build your own fallback, load in the background, keep a switch to turn a replacement off. Do not replace a liked animated element with a static model.
- **Seen:** three models were left out. Counterexample from the same day: the prop loader of one set took any file that appeared, checked only by triangle count, and an unreviewed one got on stage.
- **File:** `src/17a-himmelswesen.js` (list `LOOKED_AT`), `src/16l-club-teile.js`

## Give the triangle budget before the order, and make rejections loud
- **Problem:** a delivered flight case had about 24,000 triangles against a set budget of 90,000 and was rejected by the loader with a log line the test did not collect. The crowd alone used about 247,000 of 350,000.
- **Solution:** start from what the scene already uses, count instances, and put a per-model limit and real dimensions into the order. Reject with a warning that tests collect.
- **Measured** budget figures. The props that shipped were built by hand within 6,000 triangles.
- **File:** `src/16l-club-teile.js`, `figures/body/decimate.py`

## Cheap better surfaces from generated tileable textures
- **Problem:** the stage surfaces looked plain.
- **Solution:** generate evenly lit top-down colour images, cross-blend the seams, derive height, normal and roughness maps locally, and keep tile size in metres and material values per texture.
- **Seen:** 30 materials delivered and built in. The script is not part of this repository.
- **File:** none
