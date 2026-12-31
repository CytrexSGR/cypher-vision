# Configuration of cypher-vision

One file, written by the setup page and read by every tool: `$CYPHER_VISION_CONFIG`, default `~/.config/cypher-vision/config.json` (mode 0600).
Unknown fields are kept, missing fields take the default. Written to a new file and renamed, never edited in place.

```json
{ "version": 1,
  "stage":   { "port": 8737, "world": "insel", "language": "en", "effects": "calm", "show_code": true, "show_titles": true, "crowd": "few",
               "captions": { "title": "Cypher Vision", "place": "", "lines": [] } },
  "sound":   { "source": "studio", "studio_url": "http://127.0.0.1:47300", "input": "", "ports": "cypherdj-kern:master_L,cypherdj-kern:master_R" },
  "output":  { "mode": "off", "platform": "twitch", "server": "", "channel": "", "width": 1920, "height": 1080, "fps": 30, "video_kbit": 6000, "audio_kbit": 160, "encoder": "auto" },
  "obs":     { "enabled": false, "host": "127.0.0.1", "port": 4455, "scene": "" },
  "record":  { "enabled": true, "folder": "", "segment_min": 60 },
  "paths":   { "data": "", "media": "", "world_media": "", "dj": "", "reference": "" },
  "live":    { "display": ":99", "browser": "" },
  "probe":   { "host": "" } }
```

- `sound.source`: `studio` (cypher-dj), `input` (a sound input of the computer), `file`.
- `output.mode`: `off`, `obs` (OBS shows the stage as a browser source and sends), `direct` (the tools in `live/` send, no OBS needed).
- `output.platform`: `twitch`, `youtube`, `custom` (then `server` is an rtmp or rtmps address). `channel` is the public name, needed to check what viewers get.
- `effects`: `calm`, `normal`, `off` (no light effects at all).
- `stage.crowd`: `none`, `few` (default), `normal`, `full`. The stage address carries it as `?gaeste=aus|wenig|normal|voll`.
- `stage.captions`: the words the stage puts on the picture while it follows cypher-dj. `title` stands top right, the clock (the
  computer's own time) under it, after `place` if one is given. `lines` (up to four, 140 characters each) explain the show and appear
  for 20 seconds every 15 minutes, at once with `?erklaer`. The defaults name nobody and claim nothing. Chat commands are announced
  only while `tools/wishes.py` sits in the channel `output.channel`. Chapter titles appear only when the source delivers them
  (`<data>/state.json`); a studio alone brings its tempo and nothing else. On the setup page: “Stream details” and “Stream”, under
  “Texts on screen”.
- `sound.input`: the name of the sound input, or with `source` = `file` the path of the file.
- `sound.ports`: the two PipeWire/JACK ports the direct sender records, comma separated.
- `paths.*`: `data` (own files, recordings), `media`, `world_media`, `dj` (the cypher-dj checkout), `reference`. Empty takes a default.
- `live.display`, `live.browser`: the hidden screen and the browser the direct sender renders with. `probe.host`: another computer for test pictures.
  These extra fields appear on the setup page only under “Advanced”.

Secrets never stand in this file. They lie in `secrets/` next to it, one file each, mode 0600: `stream_key_<platform>`, `obs_password`.
The page can set, replace and delete a secret. It never reads one back; it only says whether one is set.

`python3 tools/config.py get <path>` prints one value, `set <path> <value>` changes one, `env` prints shell assignments for the scripts,
`check [--json]` names what is missing, `secret set|delete|status` handles the secrets (the value comes on standard input).
