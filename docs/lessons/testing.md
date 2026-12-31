# Testing

## Put a flash check into every picture test
- **Problem:** stills cannot show whether a moving effect flashes; a shoal of small bright fish passing the lens did.
- **Solution:** grab 14 s of the display at 30 frames a second, scaled to 48x27 grey, linearise, count opposing brightness changes of at least 0.1 in 108 sample cells, and fail when a quarter or more of them exceed 3 per second. Start at the build and drop. Keep the limiter on the live picture as well.
- **Measured:** 0.269 failed, 0.028 after the fish were moved at least 14 units from the lens, thinned, recoloured and their path changed. All of it at once, so no single cause is known.
- **Limits:** modelled on the WCAG threshold, not a certified test. Grey only, so no red flash check, and only the captured window is covered.
- **File:** `tools/probe.py`

## A test run must own its ports
- **Problem:** a server left over from a cut-off run kept the port, and the next run photographed another working copy without any error.
- **Solution:** one lock per test place; under it, kill a leftover only if its command line is your own, abort if the port is still taken, stop the server after the run, and limit the whole run in time and memory.
- **Seen** by several builders independently.
- **File:** `tools/probe.sh`

## Headless pictures: force the scale and wait until the page is up
- **Problem:** the test browser ran at a scale of about 1.06 and cut off about 6 % at the right and bottom; on a slow machine pictures were black because the fade-in layer was still there.
- **Solution:** force device scale factor 1, disable the graphics watchdog, poll until the fade layer is gone, retry that poll when an answer gets lost during navigation.
- **Measured:** 1920x1081 window on a 1808x1017 screen.
- **File:** `tools/probe.sh`, `tools/probe.py`

## A test browser can leave its sandbox of limits
- **Problem:** started as a user service, the browser moves itself into a desktop group outside the unit's memory and run-time limits and outside its stop command. It may also pick the real desktop instead of the hidden screen (**assumed**, never observed).
- **Solution:** unset `WAYLAND_DISPLAY` and `XAUTHORITY`, force X11, set `DBUS_SESSION_BUS_ADDRESS=disabled:`, run under `systemd-run` with limits, and write the renderer name into the report.
- **Measured:** in a local run without this, all 14 browser processes sat in a desktop group and the unit counted 184 MB; with the session bus off, all 14 sat in the unit and it counted 1.5 GB.
- **File:** `tools/probe.sh`, `tools/remote/run.sh`, `tools/remote/renderer.py`

## Frame rates under load say little
- **Problem:** with other test runs on the machine, the same state read very differently twice.
- **Solution:** compare on, off and on again in one run at the same frozen bar, or use a quiet second machine. Draw calls and triangle counts are stable under load but say nothing about shader or fill cost. Call a frame-rate target unproven until it is read on the live picture.
- **Measured:** with, without and with a part: 33.1, 31.9, 32.5 frames a second, against 32.9, 31.9, 24.
- **File:** `tools/probe.py`
