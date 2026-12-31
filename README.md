# cypher-vision

A 3D stage in the browser that moves with music: an island with a DJ booth, a big screen, lights, crowds of figures and a sky that
changes. It listens to an audio input or plays a file. It can also follow [cypher-dj](docs/STUDIO.md), and then it takes the clock,
the levels, the code and the notes from the studio. cypher-vision is a separate add-on: cypher-dj works the same without it.

**Status: beta.** See [Limits](#limits) before you rely on it.

## How it looks

![The stage seen from the front, a DJ booth with speakers, lasers and a big screen in front of a ringed planet](docs/images/island.jpg)

*The island as it opens without parameters, at `/`.*

![A set of riveted machines, furnaces and drop presses around the booth, figures on the ground](docs/images/machine-set.jpg)

*The set `maschinen` in the broadcast stage, with the starter media.*

![Notes run towards the viewer on the big screen above the booth, a crowd dances in front of it](docs/images/notes.jpg)

*The notes of a running cypher-dj on the big screen, a moment from our broadcast of 29 December 2026. Some of the figures and all of
the dance steps in it are not part of the download.*

![A wooden DJ desk with records on a gravel roof, string lights and a city behind it](docs/images/roof.jpg)

*Another world: the roof, `/?welt=dach`.*

## Start

You need Linux, Python 3.8 or newer, and a browser with WebGL. No internet connection is needed to run it: three.js is part of the repository.

```
git clone https://github.com/CytrexSGR/cypher-vision
cd cypher-vision
./install.sh
```

The installer copies the folder to `~/.local/share/cypher-vision`, links the command `cypher-vision` into `~/.local/bin`, asks before
it fetches the starter media, starts the stage and prints its address. It uses no sudo.

| option | effect |
|---|---|
| `--dir DIR` | install into another folder |
| `--yes` | answer the question with yes |
| `--without-media` | do not fetch media |
| `--all-media` | fetch the starter set and every pack, 3.7 GB; can be run again later |
| `--media FILE` or `--media URL` | take the starter media from here |
| `--no-start` | install only |
| `--uninstall` | remove what the installer created; files you added and your settings stay |

After the installation, open `/setup` at the address of the stage. Sound and look are set there, and a stream or OBS if you want one.
The setup page needs the Python package `websockets`, version 11 or newer; the stage itself needs no package. Where the system's own
package is older (Ubuntu 24.04 has 10.4), `python3 -m pip install --user --break-system-packages websockets` puts a newer one into your
home folder. The settings count at `/stage`, the button "Open the stage" on the setup page leads there. The settings are one file, see
[docs/CONFIG.md](docs/CONFIG.md). The installer writes no settings of its own.

```
cypher-vision start
cypher-vision status
cypher-vision stop
```

Without installing, run `./cypher-vision start` inside the folder.

### Media

The media are separate downloads and not part of the repository. The installer checks every file against `starter.json`.

| set | size | content |
|---|---|---|
| starter | 156 MB | video loops, a short film, textures, a few 3D objects and the DJ: the island and its sets |
| media | 953 MB | more loops and films, the videos for the cave and under water, machine models for the hall |
| visuals-1, visuals-2 | 1.9 GB, 0.8 GB | long full-frame visuals |

`./install.sh` offers the starter set, `./install.sh --all-media` all of them. Without media the stage runs, and the places where a
video, a texture or a model would be stay empty or plain. The clips, pictures and models were made for this stage, most of them with
image and video generators. The woman with the short silver hair in some of them is a made-up figure.
`?dj=robot` puts a robot behind the desk instead of the DJ.

## Music without cypher-dj

Open the stage and use the panel:

- **Listen to audio input:** a microphone or a line input. To show what your computer is playing, see below.
- **Open file:** an audio file. Dropping a file on the page does the same.
- **Play demo track:** a track the page synthesises itself.
- **Add images/videos:** your own pictures for the screen. Dropping them on the page works too.

Audio files in the folder `tracks/` are listed in the panel. The stage estimates tempo and beat from the sound.

Chrome does not offer the computer's own output as an input. With PipeWire or PulseAudio this command adds an input that mirrors it, until
the next restart; the stage then picks it by itself:

```
pactl load-module module-remap-source master="$(pactl get-default-sink).monitor" \
  source_name=cypher_vision_in source_properties=device.description=Cypher-Vision-Input
```

## With cypher-dj

[cypher-dj](https://github.com/CytrexSGR/cypher-dj) is a music studio for Linux. Start it, then `cypher-vision start`. The command looks for the studio at `http://127.0.0.1:47300`; use `--studio URL` for
another address. It then prints the address with `?stream=1`, the broadcast stage: it follows the studio's clock and levels and draws
the code and the notes of the running streams. The stage only reads, it never writes to the studio. The interface is in
[docs/STUDIO.md](docs/STUDIO.md).

## Worlds and sets

Pick a world with `?welt=`:

| address | world |
|---|---|
| `/` or `/?welt=insel` | the island |
| `/?welt=hoehle` | a cave with an underground lake |
| `/?welt=unterwasser` | under water |
| `/?welt=halle` | a hall |
| `/?welt=dach` | a roof |

Sets are builds on the island: `club`, `dachgarten` (roof garden), `flut` (under water), `maschinen` (machines), `orbit` (space
station), `trommeln` (drum circle). They show in the broadcast stage. While it follows a studio, a command changes it without a reload:

```bash
cypher-vision show --set maschinen --title "Iron Works"   # grows in over eight bars
cypher-vision show --break 640 --drop 672                 # bars of the studio: the picture empties and opens there
cypher-vision show --world dach                           # another world, every open page loads it
```

An agent that plays cypher-dj does the same with its tool `stage` (skill `djk-stage` of cypher-dj). `cypher-vision status` says
what was asked for and what the open pages draw. Without a studio you can look at one with `/?stream=1&sim=1&umbau=maschinen`; `sim=1` stands in for a programme. What each set reacts to is
wired in `graphen/`.

## Keys

| key | effect |
|---|---|
| `H` | hide the panel |
| `F` | fullscreen |
| `Z` or double click | zoom into the screen, the wheel moves closer |
| `1` to `4` | choose a visual on the screen, `0` hands the choice back |
| `7` | another visual |
| `9`, `8`, `5`, `6` | small games on the front of the DJ booth: asteroids, hopper, armada, crawler |
| `W` | screen show |
| `V` | ride with a ship |
| `M`, `N` | media on or off, next one |
| `C` | free camera: `W A S D` move, `Q` `E` down and up, `Shift` faster, drag to look, `C` again to leave |

## Folders

| path | content |
|---|---|
| `src/` | the stage, plain scripts loaded by `src/boot.js`, no build step |
| `graphen/` | what moves with which part of the music, per set |
| `assets/` | the few files the repository carries itself |
| `vendor/` | three.js, fixed version, MIT licence; `tools/vendor_three.py` rebuilds it |
| `media/`, `tracks/` | your media and music, empty in the repository |
| `setup/` | the setup page |
| `figures/` | building your own figures |
| `loops/`, `props/` | rendering your own shader loops, building stage props |
| `tools/` | helpers for building and checking |
| `live/` | sending the stage as a stream, optional, not set up by the installer |
| `programme/` | tools that play a written programme in cypher-dj during a stream; unlike the stage they do write to the studio |
| `docs/` | notes |

What we learned while building and running it: [docs/LEARNINGS.md](docs/LEARNINGS.md).

## Limits

- Made and used on one kind of setup: Linux with Chrome and a dedicated graphics card. Other systems, other browsers and weaker
  graphics have not been measured.
- The starter set holds no videos for the cave and under water and no machine models for the hall. With the starter set alone those
  worlds are plainer than the island; the pack `media` has them.
- Some models and textures the code can use are in no pack, among them those of the roof. The stage draws its own simpler shapes there,
  and the browser console lists the missing files.
- The dancing figures move plainer than in our own shows: our dance steps were taken from videos of real dancers and are not included.
  `figures/` shows how to add your own.
- With cypher-dj the broadcast stage gets one endless chapter on the island. It does not change sets by itself.
- Without a studio, tempo and beat are estimates from the sound and can be wrong.
- Sending a stream is not covered by the installer.
- Parts of the code comments and some names are in German.

## Licence

See [LICENSE](LICENSE). It covers the media sets too.
