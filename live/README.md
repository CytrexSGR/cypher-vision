# live: sending the stage to a platform

These scripts run a broadcast on one Linux computer: the stage in a browser on a hidden screen, the sound of your
studio, one video encoder, a stream to Twitch, YouTube or any RTMP server, and a local recording at the same time. A
watchdog keeps it running and judges it by what viewers get back, not by whether a connection is open. You can keep
using your desktop meanwhile.

You only need this if you send *without* OBS.

## Requirements

- Linux with a systemd user session, PipeWire (`pw-record`, `pw-link`, `pactl`)
- `ffmpeg` with one working H.264 encoder (NVENC, VAAPI or x264), `Xvfb`, Chrome or Chromium, `curl`
- Python 3 with `websockets`; `numpy` for the test tools
- `yt-dlp` to check what Twitch or YouTube play back
- optional: `xdotool` (clean stage change), `node` and a cypher-dj studio (player, sound from the studio)

## Set up

Everything comes from one configuration file, written by the setup page or by `tools/config.py`
(all fields: [docs/CONFIG.md](../docs/CONFIG.md)). The least you need:

```sh
python3 tools/config.py set output.mode direct
python3 tools/config.py set output.platform twitch          # twitch, youtube or custom
python3 tools/config.py set output.channel your_channel     # the public name, for the playback check
python3 tools/config.py secret set stream_key_twitch        # paste the key, then Ctrl-D
python3 tools/config.py check                               # names what is missing
```

For `custom`, set `output.server` to the `rtmp://` or `rtmps://` address; the key is `stream_key_custom`.
If `live.display` (default `:99`) is already used on your computer, set another number.

**The stream key.** It is stored in a file only you can read and never written to a log. With ffmpeg 7 or newer it is
also handed to ffmpeg through a file. Older ffmpeg can only take it as part of the server address, so **anyone who can
list the processes of your computer can read it while you are sending**. The transmit log says so when that happens.

## Try it first

```sh
live/broadcast.sh test 10     # 10 seconds of stage and sound into <recordings>/test.mkv, nothing is sent
live/check.sh                 # key, encoder, sound, picture, playback as one JSON object
```

Watch the file and listen to it.

## Start and stop

```sh
live/start.sh                 # stage, transmission, watchdog, and the player if a programme exists
live/broadcast.sh status
live/stop.sh
```

Recordings are written in segments to `record.folder` (default: `recordings/` in the data folder). The segment that was
running when you stopped has no index. After stopping:

```sh
live/finish_recording.sh              # the newest day; or: live/finish_recording.sh 2030-01-31
```

It writes `finished/<day>.mkv` and leaves the segments as they are. You need as much free space again as the day takes.

## While on air

| You want to | Do |
|---|---|
| show one line on the stage | `live/caption.sh "back in five"` |
| load new stage code or a fresh browser | `live/reload_stage.sh` (viewers see an interlude, the sound goes on) |
| change the world | `python3 tools/config.py set stage.world <name>`, then `live/reload_stage.sh` |
| do that when a chapter ends | `live/change_stage.sh <chapter id> "next: the club"` |
| send to a second platform too | `live/broadcast.sh second start youtube`, `... second stop` |
| stop or resume the programme player | `live/broadcast.sh player stop`, `... player start` |
| see who is in the Twitch chat | `python3 live/guests.py` |
| let viewers change the weather | `python3 tools/wishes.py` (chat commands such as `!stars`) |
| keep the studio's web radio on air | `python3 live/radio.py <target>` |
| give the broadcast priority over other browsers | `live/priority.sh` |

The last five run in the foreground; start them in their own terminal.

## What to check

- **Open your own channel**, or run `live/check.sh`. `sending` means the sender runs, `receiving` that data leaves,
  `watchable` that the platform plays it back. Only the last one means people can see you. Renaming a channel, for
  example, leaves the sender connected while nobody can watch: set `output.channel` to the new name and restart.
- `watchable: null` means it could not be judged (no channel name, no network, `yt-dlp` missing or outdated).
- The logs are in `logs/` in the data folder: `watchdog.log`, `transmit.log`, `stage.log`, `broadcast.log`.
  Messages of a unit: `journalctl --user -u cv-send` (also `cv-stage`, `cv-server`, `cv-player`, `cv-watch`).

What the watchdog does by itself: restarts a transmission that died (at most six times an hour); restarts only the
transmission when the platform did not play it three checks in a row (at most twice an hour, then it waits for you);
restarts a stage that stopped answering and a player that ended.

The programme player and how to write music for it: [programme/AUTHORING.md](../programme/AUTHORING.md).
