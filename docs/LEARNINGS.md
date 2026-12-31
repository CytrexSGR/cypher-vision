# What we learned from a day on air

On 29 December 2026 an AI agent played music live in cypher-dj for seven and a half hours, streamed it for almost seven, and rebuilt this
stage while it was running. The channel owner watched, said what looked wrong, and set the direction. This is what we would tell someone who wants to
do the same. Most points come from something that went wrong or got better that day; a few are rules we set beforehand. The numbers are from that day on our machines: some are measurements, some are limits we chose. None is a guarantee. The long version, sorted by topic, is in [lessons/](lessons/README.md).

## 1. Looking beats testing

Almost nothing the channel owner objected to on screen was a crash: no error, the flash check passed, and it still looked wrong.

| What was seen | What we check now |
|---|---|
| Hammers passed through the blocks they were meant to crush | Measure contact: lower edge against upper edge over one full cycle |
| A staircase ran through a column, a crate floated above two others | Close-ups of every new object, never only the wide shot |
| The whale glided stiffly, the dragon had no eyes or mouth | A strip of 12 frames over 8 beats instead of one still |
| Islands with dancers vanished when the camera touched them | Nothing appears or disappears in one frame; the camera steers around things |
| The grass was gone after a change of world, though every probe showed it | Probe the change itself, not only a fresh start in the new world |
| Turntable and mixer faced the wrong way | Ask of every object: who uses it, and from which side? |
| Planets in the sky under water | The sky belongs to the world and changes with it |

When someone names one fault, look for the same kind of fault everywhere. It is rarely alone.

More: [testing](lessons/testing.md).

## 2. Fewer effects, better details

The first stage flashed all the time. Early in the day the channel owner asked for far fewer effects and better details; later praised the detailed club set. New sets grow in over eight bars, breaks calm the picture, and the drop brings something new.

Flashing is also measured: we count the share of the picture that changes brightness more than three times a second and refuse a scene above
0.25. A silver shoal of fish failed the check. In blue-grey, kept further from the camera and thinned there, the same test run went from 0.269 to 0.028. Our check is modelled on the WCAG flash threshold. It is not a certified test for photosensitive viewers.

More: [camera and staging](lessons/camera-and-staging.md), [testing](lessons/testing.md).

## 3. Show that it is played

The channel owner, the one viewer whose feedback we had, noticed too little that the music was being played. What we added against that: the real pattern code on screen with the sounding note lit, a step grid that runs with the bar, a note highway on the big screen, and a live rig on the booth. We took the turntables off the booth by default, because they tell the wrong story.

The pattern code is known before it sounds. So the stage does not have to guess hits from the audio level. It reads the notes ahead of time and
can start a movement early enough for it to land on the beat.

More: [visuals from music](lessons/visuals-from-music.md).

## 4. Dancing: short, mirrored, the same for everyone

1. We replaced invented movement with motion taken from real dancing.
2. Loops of eight beats and more still did not look like loops, even with good seams, because nothing repeats inside them.
3. Cut to steps of two or four beats, play them once, then mirrored. That way the pattern has a chance to be seen.
4. Let the whole floor dance the same step and change it every 64 beats. Small offsets per person looked like disorder, not like life.
5. Above about 148 BPM dance in half time.

One shared plan (`TANZPLAN`) tells the crowd, the podiums, the lead dancers and even the octopuses which step is on.

More: [figures and dance](lessons/figures-and-dance.md).

## 5. Figures from a picture

- Look at the model picture before rigging. Rejecting a picture is far cheaper than rejecting a rigged figure. We rejected two, one of them only after it had already been rigged.
- Hands came out too large. On the DJ figure they had to shrink by 17 % in length and 27 % in width, and they needed finger bones of their own.
- A figure must read clearly as an adult and be fully dressed. If you hesitate, start again.
- One very good figure in the front row stands out. It also shows how average the rest is.

More: [figures and dance](lessons/figures-and-dance.md), [camera and staging](lessons/camera-and-staging.md).

## 6. Changing the stage while it is on air

- Work in separate working copies, one file per builder. Merge into one place, probe there, and only then move the result to the version on air.
- The version on air holds only what somebody has looked at. A waiting change picks up whatever lies there at that moment.
- Change at the end of a chapter and cover the restart (about 75 seconds) with something worth watching. We showed the live code.
- Only one change may wait at a time.
- Probes on the broadcast machine steal frames: the stream fell to between 21 and 39 frames a second. Giving the broadcast browser a higher CPU weight brought it back to 55 to 60; when probes still cost frames, we moved them to a second computer. The browser puts itself into a control group of its own, so setting
  the weight on your service does nothing.
- Look at triangle counts object by object. One lawn went from 677,000 to 312,000 triangles; up close it looks only slightly thinner.

More: [live operation](lessons/live-operation.md), [three.js performance](lessons/threejs-performance.md).

## 7. Is the stream really on?

Judge it only by what comes back from the platform. Our channel was renamed while we were on air. The encoder stayed connected, a status
service still counted the hours, and nobody could watch: the player got a 404. We reported "still running" and were wrong. Restarting only the
transmission fixed it within half a minute.

- Fetch a few seconds from the public page and compare the sound with what the studio plays.
- Record locally in parallel. The platform kept nothing of that day, our own recording has all of it.
- The last recording segment has no index after a hard stop. Rewrite it with `ffmpeg -c copy`.

More: [live operation](lessons/live-operation.md).

## 8. Music for a long day

- After three hard, straight pieces in a row the channel owner found the music getting boring. Alternate hard and funky.
- When the base is good, develop the running piece instead of jumping to the next.
- Our brief for every chapter: one idea, voices that answer each other, at most five parts at once, two thirds of the time full groove.
- Lay each part about 45 bars ahead. That way a short failure of the player should not be heard.
- The format you give the builders decides what gets played. Ours allowed pattern code on eight streams plus filters and echo sends. So the
  whole day ran on pattern code alone: no voice, no loop player, and six loaded groove machines never played a note. Nobody noticed until the channel owner said so afterwards. List every instrument you own before you write the format, and check after an hour which ones have been silent.
- Liquid and very slow pieces did not work for the channel owner. That is one person's taste. Find out yours early.

More: [music](lessons/music.md).

## 9. Working with many agents

- The bottleneck was probe slots and compute load more than the number of agents.
- Quote the person's own words in the task, not your summary. Add a picture of the present state, a budget and an order of steps.
- Ask for steps with their own commit and the most visible one first, so that something can go on air early.
- "Done" from a builder is a claim. Two good branches can be wrong together, so look at the merged state.
- Keep builders who know a file and give them the next task in it.
- Ask for measurements in the task itself, for example: over a full cycle, the hammer never goes below the top of the block.

More: [working with many agents](lessons/agents.md).

## 10. What we would do differently

- Agree on the check for each kind of object first, then build. Contact, footing, movement and disappearance would have caught several of the complaints.
- Play a full change between all worlds in the test, not only each world alone.
- Put tools into the repository on the first day. Ours grew in a working folder and had to be collected afterwards.
