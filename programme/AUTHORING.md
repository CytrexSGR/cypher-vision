# Writing a chapter

A chapter is one Python file that describes 11 to 14 minutes of music as *moves*: which stream plays which pattern from
which bar, what the groove machines and the voice do, and how filters and echo sends travel. It contains note material only. It never touches the studio by itself:
the player lays the moves, part by part. Read one of the examples in `chapters/` next to this text.

## Who does what

- **Groove machines carry the groove:** kick, drums and, if the pattern has one, the bass.
- **Strudel tells the story:** the streams answer, ask, hiss, sing and travel.
- **Loops and voices are surprises.** One or two voice moments in a chapter are enough.
- **At most five things at once**, counting streams and machine parts together.

A machine can stay silent all day without anybody noticing: list the instruments you have before you write, and check after
an hour which of them have not sounded. `talk_box.py` shows a chapter on streams only, `talk_box_voices.py` adds the voice,
`pressure_valve.py` puts a machine under the groove.

## Skeleton

```python
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from toolkit import *

def part1():
    return [S(1, 1, kit(), 'Kick'), F(3, 1, -.8, 8)]

PARTS = [(part1, 32), (part2, 64)]          # (function, length in bars): 32 or 64
if __name__ == '__main__': run(PARTS)
```

| Call | Meaning |
|---|---|
| `S(stream, bar, pattern, label)` | the stream plays the pattern from this bar of the part; `'silence'` stops it |
| `F(stream, bar, value, bars)` | filter ride: -1 dark, 0 open, 1 thin. It starts from the value the target has then |
| `W(stream, bar)` | echo throw: one bar of send, then back to rest |
| `chop(seed, wild, velocity, loch=holes)` | 32 slices (two bars of sixteenths) of a loaded break or percussion loop |
| `mel(bars, velocity, clip)` | melody or bass; a bar is a list of `(step 0..15, note, length[, velocity])` |
| `kit(kick steps, velocity, *layers)` | drum pattern for stream 1; layers: `HATS() SHAKER() CLAP() SNARE() RIDE()` or your own `s("...")` |

At most 40 moves per part, a target only once per bar, ramps of one target never overlap.
A part with more moves is laid as two: `a, b = halves(part4)` splits after bar 16, then `PARTS = [..., (a, 16), (b, 16), ...]`.
Patterns are Strudel: one cycle is one bar, `<a b>` alternates per bar, no line breaks inside a pattern.

## Streams

| Stream | Voice | Range |
|---|---|---|
| 1 | drum kit: `bd:0 sd:2 cp:2 oh:1 sh:1 rim:0 lt:1 mt:1 ht:1 cr:1 rd:1` | |
| 2, 10 | two sliced loops (`chop`) | |
| 3 | gliding sub bass, one voice | d1 to a2 |
| 5 | plucked synth | c2 to c5 |
| 6 | log drum (carries especially well) | e2 to e4 |
| 9 | pad, chords | c2 to c6 |

Stream 7 belongs to the voice: only `V(...)` may use it (`RESERVED` in `toolkit.py`). Volume and EQ belong to whoever mixes, not to the chapter.
Which instrument sits on which stream is set up in your studio project; the table above is what the examples assume.

Labels are shown to viewers: short, English, musical ("Log drum answers", "Second break"). Every new voice gets one.

## Groove machines

| Call | Meaning |
|---|---|
| `M(place, bar, pattern, label)` | the machine on that place launches a pattern on the one of the bar; `0` stops it |
| `ST(place, bar, db, bars)` | open the strip of the machine to `db`, or close it with `CLOSED`; always a ramp |
| `MK(place, unit, knob, bar, value, bars, von)` | ride a knob (0 to 1). The first move needs `von`, where it stands; the chapter must end there |

What each pattern contains is read from `<data folder>/machines.json` (kick, drums, bass, melody, the pitch classes of the
bass); without that file `machines.example.json` is used. Write your own from what your machines play.

`check` then demands: one kick and one bass at a time, a machine only into an open strip, its bass inside the key
(`run(PARTS, scale={5, 6, 8, ...})`, pitch classes with C = 0), and at the end every machine stopped, its strip closed and
every knob back. While a machine carries the kick, stream 1 has none (shaker and percussion are fine) and stream 3 is
silent if the pattern has a bass. Hand the kick back to stream 1 before the chapter ends.

## Voice

`V(bar, phrase, style, db, open_, close, voice_set)` lets stream 7 speak. `phrase` is one id, or a list for a dialogue with
one phrase every second bar. `style`: `'whole'`, `'chopped'` or `'echo'`. It opens the channel a bar before (so `bar` is at
least 2) and closes it after the last phrase (`close=False` if the next part does that).

A voice set is a sampler device on stream 7 in which note *n* plays phrase *n*. A loop holds at most 32 beats, so a set has
at most eight phrases. The sets are listed in `<data folder>/voices.json` (without it: `voices.example.json`, which has the
words but no sound: record your own). One chapter uses one set, and its programme entry needs
`"devices": {"erz/7": "<graph of the set>:-200"}`; `check` prints the line.

`check` demands: never more than two bars in a row, never into a closed channel, never over a leading melody (streams 5
and 6, or a machine with a melody).

The loop player of the studio has no call here: a chapter cannot start its cells.

## The transition (every chapter)

The first part is 32 bars long.

1. Bars 1 to 8: the previous chapter keeps running; only close filters
   (`F(n, 1, -.8, 8)` on 2, 3, 5, 6, 9, 10 and `F(1, 1, -.35, 8)`).
2. Bar 9: `'silence'` on 1, 2, 3, 5, 6, 10 and filters back to 0.
3. Bars 9 to 16: no kick, snare or break. Tempo and effect devices change here. Only the pad, plus log drum or pluck
   in the new key and rhythm.
4. From bar 17: the new groove, straight into it.

The last part (32 bars) keeps the groove running and thins out only slightly. At its end all filters are at 0 and all
sends at rest; `check` enforces this.

## What works

- It is best when everything plays together and the voices talk: question, answer, interruption, a common run.
- This is music to move to. A few really good things beat many busy ones; melodies wear out fast.
- One idea per chapter, told in the head comment, and it develops.
- At most five things at once, one lead per section, full groove for two thirds of the time.
- A drum pattern with about one kick a bar is a pulse, not a groove: the stage treats it as a break.
- The bass springs and has holes. No low note on a kick step (checked).
- Pressure and mood rather than pretty tunes. A melody is an event of 8 to 16 bars, then it leaves.
- Something small changes every 8 bars, something clear every 32.
- Exactly one long break (32 bars): prepare it over 8 bars by closing filters, take away, rebuild over the last 8 with a
  roll or rising density, then drop on the one with a new element. After the drop the groove is harder, never softer.
- New bright things come in through a filter ride. Nothing is torn off abruptly.
- Echo throws only on the last bar of a phrase, at most every 8 bars, with room behind them.
- Chapters differ clearly: key, drum figure, bass rhythm, leading voice, place of the break.

## Check, try, enter

```sh
python3 chapters/talk_box.py check     # offline: ranges, kick clashes, machines, voice, ramps, what must be at rest
python3 chapters/talk_box.py probe     # the running studio tries every part; nothing sounds
```

Done means `check` says `errors none` and `probe` says `True` for every part. Then add an entry to
`<data folder>/programme.json` (see `programme.example.json`):

| Field | |
|---|---|
| `id`, `name` | short id; English title of one to three words |
| `file` | chapter file: absolute, or relative to the data folder or to `programme/` |
| `stil`, `tonart`, `bpm` | style, key ("D minor"), tempo |
| `devices` | optional effect devices for the loop channels, `{"erz/2": "funk:-5"}` = device and fader in dB |
| `welt` | optional world of the stage |

A device name is looked up in `<data folder>/devices.json` (see `devices.example.json`); a name that is not listed there
is used as the name of the device graph in the studio. Measure the fader of each of your devices once and keep it in the
entry. `python3 player.py dry` tries every entry of the programme at once.

The programme file is read again and again: you can append or reorder entries while it plays.
