# three.js performance and pitfalls

## One invalid pixel becomes a black block under bloom
- **Problem:** black blocks appeared on air. Some generated models had zero-length normals, which shade to NaN, and the glow filter spreads one NaN pixel over an area.
- **Solution:** two guards. A pass directly after the scene render replaces NaN and infinite pixels by black and clamps colour to 0..60. On model load, every normal shorter than 0.5 is replaced by (0,1,0).
- **Seen** on air; 9 of 39 delivered model files had zero-length normals (**measured**). No before and after count of black blocks.
- **File:** `src/16y-sauber.js`, `src/16c-himmel.js`

## Many small meshes: the CPU is the limit, batch them at load
- **Problem:** about 750 draw calls, 20 to 29 frames a second, while the graphics card was at 20 % load.
- **Solution:** after all parts have loaded, draw compatible meshes through `THREE.BatchedMesh`. The originals keep being animated but leave the camera layer; matrix, visibility and colour are copied into the batch before each render. Turn off `sortObjects` and per-object culling so nothing is uploaded while nothing changes. Skip skinned, instanced, custom-shader and ordered transparent meshes. Keep a switch to compare on and off.
- **Measured:** 565 to 114 and 586 to 100 draw calls, render pass 21.9 to 17.9 ms and 17.9 to 10.1 ms, picture difference 0.000 to 0.004 of 255. The frame rate on air was not checked. Only the base stage and one figure model are batched, not the sets.
- **File:** `src/16y-tempo.js`

## Compile shaders and upload textures in small steps, before the first showing
- **Problem:** a page did not answer for 40 to 80 s after loading, with single gaps up to 10,000 ms. One large shader pasted every picture mode about a dozen times. Adding sets and models during the show caused long frames.
- **Solution:** one small shader per picture that calls its mode once. Compile one at a time shortly before it is needed with `renderer.compileAsync`, with the render target of the real pass set (the program depends on it), then draw once into a tiny target. Upload one map per frame (`renderer.initTexture`). Build large geometry in slices that yield after about 12 ms. Give far objects simplified copies and compute those in slices too.
- **Measured:** longest gap per compile fell from up to 10,000 ms to at most 225 ms (one outlier of 271 ms was left out of the show), in a browser without parallel shader compile. Splitting and staggering were changed together. Far copies went from 54k to 9k to 11k triangles; in one block the simplification took 74 and 189 ms.
- **File:** `src/16v-wand.js`, `src/16l-club.js`, `src/17a-himmelswesen.js`

## A material compiled before its data exists keeps the wrong shader
- **Problem:** materials were compiled while a light list was still empty, so the uniform array had length zero.
- **Solution:** size the array `n || 1`, put `n` into `material.customProgramCacheKey`, remember the patched materials and set `needsUpdate` once the data is there. `needsUpdate` alone is not enough: without the new key the old program is reused.
- **Seen:** fixed in one commit, no frame measurement.
- **File:** `src/16l-club.js`

## Adding or hiding a light recompiles every material
- **Problem:** sets appear and disappear during the show, and the number of visible lights is part of the program key.
- **Solution:** create all lights at start on a permanent parent, never inside a group that is toggled, and fade their intensity to zero.
- **Seen:** standard three.js behaviour, written as a comment in several parts; the stall itself was not measured.
- **File:** `src/16l-club.js`, `src/16h-trommeln.js`

## One exception in a per-frame updater freezes the stage
- **Problem:** the loop ran all updaters, rendered, and asked for the next frame last. One throw ends it for good.
- **Solution:** request the next frame first and wrap each updater in `try`/`catch`. Make lookups total before a new variant is loaded.
- **Seen** in the code; a per-frame throw was avoided once by review. No freeze on air is recorded, and the loop still has no guard.
- **File:** `src/11-loop.js`

## A function inside a block can replace the loop's own function
- **Problem:** in classic, non-strict scripts a function declared inside a block leaks to the global scope.
- **Solution:** wrap every added part in a function with `'use strict'`, or use modules.
- **Seen:** checked with classic script semantics; a precaution, no incident.
- **File:** `src/17d-oktopusse.js`

## The usual sine hash shows blocky patches on large surfaces
- **Problem:** `fract(sin(dot(p, k)) * 43758.5453)` drew square patches into the sand at night.
- **Solution:** a hash without sine: `q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z);`
- **Seen:** patches gone after the change (the same commit also dimmed the light patterns).
- **File:** `src/16u-flut.js`
