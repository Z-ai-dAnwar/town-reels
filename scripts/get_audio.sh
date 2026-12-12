#!/bin/bash
# Usage: bash scripts/get_audio.sh
# Optional: fetches the "huss huss huss" recordings and the "Numbers" track from the upstream project
# playlikemen/roblox-reels-skill into assets/ on your machine. They are not part of this repo. Upstream ships them with no
# license statement, so check that you have the right to use them before you post a video with them.
set -e
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BASE="https://raw.githubusercontent.com/playlikemen/roblox-reels-skill/fd5397d9f4dd28640caabd70c4ccf7bcf8c03047/skills/roblox-reels/assets/audio"
tmp=$(mktemp -d)
for f in in-this-town-huss.mp3 huss-huss-huss.mp3 numbers-bgm.mp3; do
  if [ -n "$AUDIO_SRC" ]; then cp "$AUDIO_SRC/$f" "$tmp/$f"; else curl -fsSL "$BASE/$f" -o "$tmp/$f"; fi
done
ffmpeg -y -v error -i "$tmp/in-this-town-huss.mp3" -ac 1 -ar 48000 "$SKILL/assets/huss-single.wav"
ffmpeg -y -v error -i "$tmp/huss-huss-huss.mp3" -ac 1 -ar 48000 "$SKILL/assets/huss-double.wav"
cp "$tmp/numbers-bgm.mp3" "$SKILL/assets/music.mp3"
rm -rf "$tmp"
echo "added huss-single.wav, huss-double.wav and music.mp3 (Numbers) to $SKILL/assets/"
