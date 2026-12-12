#!/bin/bash
# Usage (run from the reel folder): bash ~/.claude/skills/town-reels/scripts/preview.sh <first> <last> [out=out/preview.mp4]
# Encodes out/frames/frame-NNNN.jpg (first..last) into a preview: captions burned in when out/captions/captions_alpha.mov exists,
# and the finished mix (audio/mix.wav) when it exists. Before the mix exists it uses this chain:
# voice loudnorm I=-16 also drives the sidechain; music loudnorm I=-23 then sidechaincompress threshold=0.03 ratio=4 attack=20
# release=300; amix normalize=0; loudnorm I=-14 TP=-1. Preview a real slice (for example the first 20 s), not a test clip.
set -e
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
a=${1:?first}; b=${2:?last}; out=${3:-out/preview.mp4}
FPS=$(python3 -c 'import json;print(json.load(open("reel.json"))["fps"])')
n=$((b - a + 1)); ss=$(echo "scale=4; $a/$FPS" | bc); dur=$(echo "scale=4; $n/$FPS" | bc)
MUSIC="${MUSIC:-$SKILL/assets/music.mp3}"
if [ ! -f audio/mix.wav ] && [ ! -f "$MUSIC" ]; then MUSIC=""; fi
V=story/voice/voice_cliphuss.wav; [ -f "$V" ] || V=story/voice/voice_t.wav
vin=(-framerate "$FPS" -start_number "$a" -i out/frames/frame-%04d.jpg); vf="[0:v]null[vout]"; k=1
if [ -f out/captions/captions_alpha.mov ]; then vin+=(-ss "$ss" -i out/captions/captions_alpha.mov); vf="[0:v][1:v]overlay=format=auto[vout]"; k=2; fi
mkdir -p "$(dirname "$out")"
if [ -f audio/mix.wav ]; then
  ffmpeg -y -v error "${vin[@]}" -ss "$ss" -i audio/mix.wav -filter_complex "$vf;[$k:a]atrim=0:$dur[aout]" \
    -map "[vout]" -map "[aout]" -frames:v "$n" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -r "$FPS" -c:a aac -b:a 192k -t "$dur" -movflags +faststart "$out"
  echo "audio: audio/mix.wav"
elif [ -z "$MUSIC" ]; then
  ffmpeg -y -v error "${vin[@]}" -ss "$ss" -i "$V" -filter_complex "$vf;[$k:a]loudnorm=I=-14:TP=-1,aresample=48000,atrim=0:$dur[aout]" \
    -map "[vout]" -map "[aout]" -frames:v "$n" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -r "$FPS" -c:a aac -b:a 192k -t "$dur" -movflags +faststart "$out"
  echo "audio: $V only"
else
  ffmpeg -y -v error "${vin[@]}" -ss "$ss" -i "$V" -ss "$ss" -i "$MUSIC" \
    -filter_complex "$vf;[$k:a]loudnorm=I=-16,asplit=2[v][vsc];[$((k+1)):a]loudnorm=I=-23[m];[m][vsc]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=300[mc];[v][mc]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1,aresample=48000,atrim=0:$dur[aout]" \
    -map "[vout]" -map "[aout]" -frames:v "$n" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -r "$FPS" -c:a aac -b:a 192k -t "$dur" -movflags +faststart "$out"
  echo "audio: $V + music (no SFX yet)"
fi
echo "wrote $out ($n frames, $dur s)"
