# Live operation

## A connected upload does not prove anybody can watch
- **Problem:** the channel was renamed on air. The encoder stayed connected, a status service said online, the player got a 404.
- **Solution:** judge only by what comes back from the platform. Restart the sender after a rename and update every tool that holds the channel name.
- **Seen**; restarting the sender fixed it within half a minute.
- **File:** `live/playback_check.py`, `live/watchdog.sh`

## Reload the stage behind black, and make sure the black lifts
- **Problem:** a reload showed half-built scenery. The first cover waited for 45 frames under 40 ms, and its timeout was reset by the next slow frame, so a slow machine stayed black.
- **Solution:** put the cover in the boot script before any part loads, fade to black over one bar, reload, lift after 30 frames under 75 ms or after 9 s through a flag that nothing can reset. Keep what was already shown in storage. New server routes need a restart of the server: a reload does not do it.
- **Seen** in use during the day.
- **File:** `src/boot.js`, `src/16z-blitzschutz.js`

## Test browsers cost the show its frame rate
- **Problem:** many builders tested on the machine that was encoding the stream. The browser moves itself into its own control group with normal weight, so a priority set on your own service never reaches it.
- **Solution:** raise the weight on the browser's own group, limit the number of test runs, and if that is not enough send them to a second computer that reads live data through a read-only gate. Limit the bandwidth of the file sync if the stream leaves over the same line. Take several frame-rate readings from the live browser after every change.
- **Measured:** 21 to 39 frames a second while tests crowded the stream; 60 with three tests beside it once the weights were set on the browser's group. A drop from 55 to 60 down to about 45 is reported but was not measured as a comparison.
- **File:** `live/priority.sh`, `tools/probe_remote.sh`, `tools/remote/`
