#!/usr/bin/env bash
# cypher-vision installer. Copies this folder to ~/.local/share/cypher-vision (or --dir), links the
# command into ~/.local/bin, optionally fetches the starter media and starts the stage. No sudo, no
# settings of its own, nothing outside what it lists in <dir>/.cypher-vision-manifest.
#
#   ./install.sh [--dir DIR] [--yes] [--without-media | --all-media] [--media FILE|URL] [--no-start]
#   ./install.sh --uninstall [--dir DIR]
set -euo pipefail

SRC="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
DIR="${XDG_DATA_HOME:-$HOME/.local/share}/cypher-vision"
BIN="$HOME/.local/bin"
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/cypher-vision"
MANIFEST=.cypher-vision-manifest
YES=0 MEDIA=1 ALL=0 MEDIA_FROM="${CYPHER_VISION_MEDIA_URL:-}" START=1 UNINSTALL=0 DIR_GIVEN=0

usage() { sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; }
die() { echo "install: $*" >&2; exit 1; }

while [ $# -gt 0 ]; do
    case "$1" in
        --dir) [ $# -ge 2 ] || die "--dir needs a folder"; DIR="$2"; DIR_GIVEN=1; shift ;;
        --media) [ $# -ge 2 ] || die "--media needs a file or an address"; MEDIA_FROM="$2"; shift ;;
        --yes|-y) YES=1 ;;
        --without-media) MEDIA=0 ;;
        --all-media) ALL=1 ;;
        --no-start) START=0 ;;
        --uninstall) UNINSTALL=1 ;;
        -h|--help) usage; exit 0 ;;
        *) die "unknown option $1 (see --help)" ;;
    esac
    shift
done
[ "$(id -u)" -ne 0 ] || die "run this as yourself, not as root"
command -v python3 >/dev/null || die "python3 is needed"
python3 -c 'import sys; sys.exit(sys.version_info < (3, 8))' || die "python 3.8 or newer is needed"

# an installed copy asked to uninstall itself means its own folder
if [ "$UNINSTALL" = 1 ] && [ "$DIR_GIVEN" = 0 ] && [ -f "$SRC/$MANIFEST" ]; then DIR="$SRC"; fi
DIR="$(python3 -c 'import os,sys; print(os.path.abspath(sys.argv[1]))' "$DIR")"

if [ "$UNINSTALL" = 1 ]; then
    [ -f "$DIR/$MANIFEST" ] || die "$DIR was not installed by this script; nothing removed"
    [ ! -x "$DIR/cypher-vision" ] || "$DIR/cypher-vision" stop >/dev/null 2>&1 || true
    list="$(cat "$DIR/$MANIFEST")"
    while IFS= read -r line; do
        case "$line" in
            'link '*) link="${line#link }"
                if [ -L "$link" ] && [ "$(readlink -f "$link")" = "$(readlink -f "$DIR")/cypher-vision" ]; then rm -f -- "$link"; fi ;;
            /*|*..*|'') ;;
            *) rm -f -- "$DIR/$line" ;;
        esac
    done <<< "$list"
    rm -f -- "$DIR/$MANIFEST" "$STATE/run.json" "$STATE/server.log"
    [ ! -d "$STATE" ] || rmdir -- "$STATE" 2>/dev/null || true
    find "$DIR" -depth -type d -empty -delete
    echo "removed."
    if [ -d "$DIR" ]; then echo "Files you added are still in $DIR."; fi
    echo "Your settings, if any, are in ~/.config/cypher-vision and were not touched."
    exit 0
fi

[ -f "$SRC/index.html" ] && [ -f "$SRC/cypher-vision" ] || die "run install.sh from the cypher-vision folder"
[ "$DIR" != "$SRC" ] || die "source and target are the same folder"
if [ -d "$DIR" ] && [ ! -f "$DIR/$MANIFEST" ] && [ -n "$(ls -A "$DIR")" ]; then
    die "$DIR exists, is not empty and was not installed by this script"
fi
command -v chromium >/dev/null || command -v chromium-browser >/dev/null || command -v google-chrome >/dev/null \
    || command -v firefox >/dev/null || echo "note: no browser found on the path; the stage is a web page and needs one with WebGL."

python3 -c 'import websockets.sync.client' 2>/dev/null || echo "note: the python package websockets, version 11 or newer, is missing; the stage runs, the setup page needs it (see README)."
mkdir -p "$DIR" "$BIN"
touch "$DIR/$MANIFEST"
record() { grep -qxF -- "$1" "$DIR/$MANIFEST" || printf '%s\n' "$1" >> "$DIR/$MANIFEST"; }

# the files of this folder, without history, own media, own tracks and anything generated
if [ -d "$SRC/.git" ] && command -v git >/dev/null; then
    list() { git -C "$SRC" ls-files; }
else
    list() { (cd "$SRC" && find . -type f ! -path './.git/*' ! -path './work/*' ! -path './build/*' ! -path '*/__pycache__/*' \
        \( ! -path './media/*' -o -name .keep \) \( ! -path './tracks/*' -o -name .keep \) | sed 's#^\./##'); }
fi
while IFS= read -r file; do
    mkdir -p "$DIR/$(dirname "$file")"
    record "$file"
    cp -p -- "$SRC/$file" "$DIR/$file"
done < <(list)
echo "installed into $DIR"

if [ -e "$BIN/cypher-vision" ] && [ ! -L "$BIN/cypher-vision" ]; then
    echo "note: $BIN/cypher-vision exists and is not ours; use $DIR/cypher-vision"
else
    ln -sfn "$DIR/cypher-vision" "$BIN/cypher-vision"
    record "link $BIN/cypher-vision"
    case ":$PATH:" in *":$BIN:"*) ;; *) echo "note: $BIN is not on your PATH" ;; esac
fi

# --- media ------------------------------------------------------------------------------------------
# starter.json names the starter set and, under "more", the packs that --all-media fetches too
field() { python3 -c 'import json,sys
d = json.load(open(sys.argv[1])); d = d if sys.argv[2] == "starter" else d["more"][sys.argv[2]]
print(d.get(sys.argv[3], ""))' "$SRC/starter.json" "$1" "$2"; }
packs() { python3 -c 'import json,sys; print(*json.load(open(sys.argv[1])).get("more", {}))' "$SRC/starter.json"; }
mb() { python3 -c 'import sys; print(f"{int(sys.argv[1]) / 1e6:.1f} MB")' "${1:-0}"; }
get_pack() {   # name, file or address
    local name="$1" from="$2" sha size
    sha="$(field "$name" sha256)" size="$(mb "$(field "$name" bytes)")"
    echo "fetching $name ($size)"
    case "$from" in
        http://*|https://*)
            if command -v curl >/dev/null; then curl -fL --progress-bar -o "$tmp/$name.tar" "$from"
            elif command -v wget >/dev/null; then wget -O "$tmp/$name.tar" "$from"
            else die "curl or wget is needed to download"; fi ;;
        *) cp -- "$from" "$tmp/$name.tar" ;;
    esac
    # checked and unpacked in one place: plain files under media/ only, nothing that exists is overwritten
    python3 - "$tmp/$name.tar" "$sha" "$DIR" "$MANIFEST" <<'PY'
import hashlib, os, sys, tarfile
tar, digest, target, manifest = sys.argv[1:]
h = hashlib.sha256()
with open(tar, 'rb') as f:
    for chunk in iter(lambda: f.read(1 << 20), b''):
        h.update(chunk)
if h.hexdigest() != digest:
    sys.exit('install: the checksum of the media does not match, nothing unpacked')
with tarfile.open(tar) as t:
    members = t.getmembers()
    for m in members:
        parts = m.name.split('/')
        if not m.isfile() or parts[0] != 'media' or len(parts) < 2 or any(p in ('', '.', '..') for p in parts):
            sys.exit(f'install: unexpected entry in the media: {m.name}')
    with open(os.path.join(target, manifest)) as f:
        ours = set(f.read().splitlines())
    added = kept = 0
    for m in members:
        out = os.path.join(target, m.name)
        if os.path.lexists(out) and m.name not in ours:
            kept += 1
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        if m.name not in ours:
            with open(os.path.join(target, manifest), 'a') as f:
                f.write(m.name + '\n')
        with open(out, 'wb') as f:
            f.write(t.extractfile(m).read())
        added += 1
print(f'{added} media files unpacked' + (f', {kept} of yours left as they were' if kept else ''))
PY
    rm -f -- "$tmp/$name.tar"
}
if [ "$MEDIA" = 1 ] && [ -f "$SRC/starter.json" ]; then
    names="starter"
    [ "$ALL" = 0 ] || names="starter $(packs)"
    total=0
    for name in $names; do total=$((total + $(field "$name" bytes))); done
    size="$(mb "$total")"
    fetch=0
    if [ -z "${MEDIA_FROM:-$(field starter url)}" ]; then
        echo "media ($size): no download address yet. If you have the starter file: ./install.sh --media FILE"
    elif [ "$YES" = 1 ]; then
        fetch=1
    elif [ -t 0 ]; then
        read -r -p "Fetch the media ($size) into $DIR/media? [y/N] " answer
        case "$answer" in y|Y|yes) fetch=1 ;; esac
    else
        echo "media ($size) not fetched: no terminal to ask at, and no --yes"
    fi
    if [ "$fetch" = 1 ]; then
        tmp="$(mktemp -d "$DIR/.fetch.XXXXXX")"   # next to the target: the packs can be larger than /tmp
        trap 'rm -rf -- "$tmp"' EXIT
        for name in $names; do
            from="$(field "$name" url)"
            [ "$name" != starter ] || from="${MEDIA_FROM:-$from}"
            [ -n "$from" ] || die "no download address for the pack $name"
            get_pack "$name" "$from"
        done
        [ "$ALL" = 1 ] || [ -z "$(packs)" ] || echo "more clips, films and models: run this again with --all-media"
    fi
fi

echo "Sending a stream (folder live/) is a further choice inside the stage and is not set up here."
if [ "$START" = 1 ]; then
    "$DIR/cypher-vision" start --fresh || die "the stage did not start; try: $DIR/cypher-vision start --port 8747"
else
    echo "start the stage with: cypher-vision start"
fi
echo "uninstall with: $DIR/install.sh --uninstall"
