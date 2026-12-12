#!/bin/bash
# Usage (run from the reel folder): bash ~/.claude/skills/town-reels/scripts/finish.sh
# Encodes out/final/captioned.mp4 (the one to post) and out/final/clean.mp4 (no captions) from out/frames + audio/mix.wav +
# out/captions/captions_alpha.mov. Frame count comes from reel.json.
set -e
read FPS FRAMES <<< "$(python3 -c 'import json;r=json.load(open("reel.json"));print(r["fps"],r["frames"])')"
have=$(ls out/frames | grep -c '^frame-[0-9]*\.jpg$' || true)
[ "$have" -ge "$FRAMES" ] || { echo "out/frames has $have frames, reel.json says $FRAMES: render the rest first"; exit 1; }
mkdir -p out/final
enc() { ffmpeg -y -v error "$@" -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -r "$FPS" -c:a aac -b:a 256k -movflags +faststart; }
enc -framerate "$FPS" -i out/frames/frame-%04d.jpg -i audio/mix.wav -map 0:v -map 1:a -frames:v "$FRAMES" out/final/clean.mp4
enc -framerate "$FPS" -i out/frames/frame-%04d.jpg -i out/captions/captions_alpha.mov -i audio/mix.wav -filter_complex "[0:v][1:v]overlay=format=auto[v]" -map "[v]" -map 2:a -frames:v "$FRAMES" out/final/captioned.mp4
ls -la out/final
