# tools/page: questions to the running stage

Each `.js` file is one expression for the page. `tools/probe.sh` evaluates it in a hidden Chrome and puts the result under `js` in `<out>/bericht.json`.

```sh
REMOTE=0 tools/probe.sh "welt=insel&stream=1&sim=1&umbau=club" /tmp/out "5" tools/page/drawcalls.js
```

| File | What it shows |
|---|---|
| `frame-cost.js` | where the CPU time of a frame goes: every WebGL call timed, texture uploads by size |
| `drawcalls.js` | what the draw calls are spent on, by page part and material; mean and peak calls |
| `flights.js` | what each interlude flight costs (build gap, calls, triangles, render time); `?flights=a,b`, `?flightparts=a` for per-object times |
| `part-fps.js` | frame rate with one named object shown and hidden; `?object=name` |
| `nan.js` | geometry with non-finite or zero-length data, and which object writes Inf/NaN pixels in the current view |
| `cuts.js` | every camera cut in 36 s and whether the flash guard reacted |
| `sync.js` | milliseconds between the signal graph's kick and the kick in the pattern code; needs streams with pattern code playing |
| `graphs.py` | not a page snippet: writes `graphen/*.json` from one table; `--check` only compares |

A probe has to finish within the run limit of `probe.sh`, and one command within 40 s: `flights.js` stops starting new flights after 25 s. A flight that throws is reported as `failed: ...` and the others are still measured.

Check without a browser: `node tools/page/test_page.mjs`.
