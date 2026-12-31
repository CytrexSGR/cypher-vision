# The interface between cypher-vision and cypher-dj

cypher-vision is a separate add-on. Without it cypher-dj works as before. Without cypher-dj the stage runs on its own audio
input or a file. cypher-dj never has to be changed for the stage to run; it only needs what stands here to offer the stage
as a choice.

## What cypher-dj can call

The command is `cypher-vision`, linked to `~/.local/bin/cypher-vision` by `install.sh`.

```
cypher-vision status [--port N] [--studio URL]
cypher-vision start  [--port N] [--studio URL] [--foreground]
cypher-vision stop   [--port N]
cypher-vision show   [--world W] [--set S] [--title T] [--break BAR] [--drop BAR]
```

`status` prints one line of JSON and exits 0, whether the server runs or not:

```json
{"version": "0.2.0", "port": 8737, "running": true, "studio_connected": true, "worlds": ["insel", "..."], "sets": ["club", "..."],
 "show": {"world": "insel", "set": "club", "title": "", "break": null, "drop": 641},
 "views": [{"world": "insel", "set": "club", "built": 1.0, "fps": 59.9, "visible": true}]}
```

| field | meaning |
|---|---|
| `version` | version of cypher-vision |
| `port` | the port of the running stage, else the one a start would take; with `--port` that one |
| `running` | a cypher-vision server answers on that port |
| `studio_connected` | a studio answers `/lage`: asked by the running server, else probed by the command itself |
| `worlds`, `sets` | the names `show` takes |
| `show` | what was asked for (only while it runs); `break` and `drop` are null when none lies ahead (`break` also while it lasts) |
| `views` | one entry for every page that follows the studio (`?stream=1`) and reported in the last 5 seconds: the world and set it draws, how far the set has grown (`built`, 0 to 1), its frames per second, and whether the tab is in front. Empty: nobody sees the stage. |

A missing command means the add-on is not installed.

`start` starts the stage server on 127.0.0.1, prints the address and returns 0 once it is up, within 10 seconds. It exits 1 if the
port is taken by something else. `stop` ends only a server that identifies itself as cypher-vision, or the stage's own unit when
it no longer answers; it returns within 10 seconds. `status` answers within 3 seconds.

`show` tells the running stage what to play, prints `{worlds, sets, show, views}` and returns 0; with a direction it cannot follow it
changes nothing, says why on standard error and returns 1. Only what is named changes.

- `--set` is one of `club`, `dachgarten` (roof garden), `flut` (under water), `maschinen` (machine hall), `orbit` (space station),
  `trommeln` (drum circle) or `none`. The set grows on the island over eight bars while the old one leaves.
- `--world` is one of `insel` (island), `hoehle` (cave), `unterwasser` (under water), `halle` (hall), `dach` (roof). Every page that
  follows the studio loads the other world, which takes some seconds; a sound input has to be allowed again there. Sets exist on the
  island only.
- `--break` and `--drop` are bars of the studio (`/lage` `uhr.takt`, in its metre), after the current one and at most 512 ahead. The stage empties at the
  break, tightens in the last eight bars and opens at the drop. A drop alone makes the 32 bars before it the break; a break alone gets
  its drop 32 bars later. A new `--drop` alone moves an announced drop and keeps its break; `--drop 0` takes both back. When the
  studio's clock goes back (a restart), what was announced is void. This announces what the music will do, it does not change the music.
- `--title` appears for eight bars, then small in the corner.

The server runs in the systemd user unit `cypher-vision`, so it stays when the program that called `start` is restarted. Without
a systemd user manager it runs as a detached process.

There is one stage per user. Starting it again is not an error: with the same port and studio nothing changes, with another
`--port` or `--studio` the running stage is moved there. `start` remembers the port; `stop` and `status` find the running stage
without `--port`.

For `start`, the port is `--port`, else `$CYPHER_VISION_PORT`, else the port of the last start, else `stage.port` of the settings,
else 8737. The studio is `--studio` or `$CYPHER_VISION_STUDIO`; without them `sound.studio_url` of the settings, then
`http://127.0.0.1:47300`. `localhost` is read as `127.0.0.1`, the only name the studio answers to.

## What the stage reads from cypher-dj

Read only, over HTTP, on the studio's address. The stage never writes to the studio.

| studio | what the stage uses | the page sees it as |
|---|---|---|
| `GET /lage` | `uhr.beat`, `uhr.bpm` | `/takt`, `/stand` |
| `GET /pegel?sek=1` | `kanaele.*.max_db`, `median_db` for `master` and `strom/*` | `/pegel` |
| `GET /strudel?strom=N` | `text`, `zeit`, `status.ab_beat` of the streams 1, 2, 3, 5, 6, 7, 9, 10 | `/muster` |
| `GET /schritte?takte=1` | the step map | `/schritte` |
| `GET /maschine/stand`, `/lage` | what the groove machines play; their notes come from the playback file the studio writes to `~/.cache/cypherdj/arr` | `/maschinen` |

With a studio the broadcast stage (`?stream=1`) follows its clock. The programme it gets is one endless chapter, on the island unless
`show` says otherwise.

## Also in the server

`GET /_cypher-vision` answers `{app, version, port, pid, studio_connected}`; the command uses it to recognise its own server.
If `tools/setup_routes.py` is present, the server adds the setup page at `/setup` (see CONFIG.md).
The setup page needs the python package `websockets`, version 11 or newer; the stage itself needs no package.
