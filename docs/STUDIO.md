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
```

`status` prints one line of JSON and exits 0, whether the server runs or not:

```json
{"version": "0.1.0", "port": 8737, "running": true, "studio_connected": true}
```

| field | meaning |
|---|---|
| `version` | version of cypher-vision |
| `port` | the port of the running stage, else the one a start would take; with `--port` that one |
| `running` | a cypher-vision server answers on that port |
| `studio_connected` | a studio answers `/lage`: asked by the running server, else probed by the command itself |

A missing command means the add-on is not installed.

`start` starts the stage server on 127.0.0.1, prints the address and returns 0 once it is up, within 10 seconds. It exits 1 if the
port is taken by something else. `stop` ends only a server that identifies itself as cypher-vision, or the stage's own unit when
it no longer answers; it returns within 10 seconds. `status` answers within 3 seconds.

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

With a studio the broadcast stage (`?stream=1`) follows its clock. The programme it gets is one endless chapter on the island.

## Also in the server

`GET /_cypher-vision` answers `{app, version, port, pid, studio_connected}`; the command uses it to recognise its own server.
If `tools/setup_routes.py` is present, the server adds the setup page at `/setup` (see CONFIG.md).
The setup page needs the python package `websockets`, version 11 or newer; the stage itself needs no package.
