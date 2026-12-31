# Visuals from music

## The music is code, so the stage can read ahead
- **Problem:** reacting to audio levels is late and vague and cannot show what comes next.
- **Solution:** read the running pattern code in the visual page, compute the note starts ahead of time, draw note highways and tracker tables 2 to 4 bars early and check the result against the studio's own evaluation. Use the code, not the studio's step map, which leaves out swung notes.
- **Measured** in the test browser: 171 note starts with no deviation, 31 of 31 kicks matched with a median of about 20 ms at 17 frames a second (95th percentile 103 ms). Sync on the live stream was not measured.
- **File:** `src/16u-livecode.js`

## Pull towards the external clock, do not set from it
- **Problem:** following the studio clock directly made motion jump back.
- **Solution:** advance by `dt * bpm / 240`, correct by `(target - own) * (1 - exp(-dt * 1.5))`, never step backwards, resync only beyond 2 bars, wrap (mod 4096) before it goes to a shader.
- **Seen** in the code.
- **File:** `src/16u-flut.js`

## Video clips locked to the beat
- **Problem:** the stage server answered no range requests, so a video loaded from its address could not seek; seeking while playing landed late, and `play()` has its own delay.
- **Solution:** load the whole clip as a blob (not needed with a server that supports ranges), encode with a key frame every 15 frames, choose the beat grid so the playback rate stays near 0.6 to 1.6, correct small errors by playback rate and seek only above 80 ms. To seek, pause, set the time 0.16 s ahead, wait for the beat, play, and learn the start delay (capped at 0.15 s).
- **Measured** by the builder before the last refinement: median 3 ms, maximum 28 ms over 16 bars.
- **File:** `src/16e-taenzer.js`
