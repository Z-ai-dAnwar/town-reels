#!/bin/bash
# Usage (run from the reel folder): bash ~/.claude/skills/town-reels/scripts/captions.sh [extra captions.py flags]
# Makes story/voice/words_captions.json (a copy of words.json with every "Huss." changed to "Huss!", so the caption reads HUSS!
# and not "HUSS.", and each HUSS! moved to its measured beat from huss_beats.json), then renders out/captions/ (captions_alpha.mov, captions_green.mp4, captions.json) with these flags: one word at a time, lower case, HUSS shouted, middle of the capitals at 62 % of the height, size 0.045,
# max width 0.64, Arial Bold. A size of 0.032 was too small. Never ship with a "WARNING outside the Shorts safe zone" line.
set -e
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
read FPS FRAMES W H <<< "$(python3 -c 'import json;r=json.load(open("reel.json"));print(r["fps"],r["frames"],r["width"],r["height"])')"
python3 - <<'PY'
import json, re
import os
w = json.load(open('story/voice/words.json')); fps = json.load(open('reel.json'))['fps']
hs = [x for x in w if re.fullmatch(r'huss[.!,]?', x['w'], re.I)]
for x in hs: x['w'] = 'Huss!'
beats = [f for t in json.load(open('story/voice/huss_beats.json')).get('HUSS', []) for f in t] if os.path.exists('story/voice/huss_beats.json') else []
if beats and len(beats) == len(hs):  # snap each HUSS! to the beat you hear (whisper's chant times run ~70 ms late)
    for x, f in zip(hs, beats): d = x['e'] - x['s']; x['s'] = round(f / fps, 3); x['e'] = round(x['s'] + max(d, 0.05), 3)
    print(f'snapped {len(hs)} HUSS! captions to huss_beats.json')
elif hs: print(f'NOTE: {len(hs)} huss words but {len(beats)} beats in huss_beats.json: captions keep whisper times')
json.dump(w, open('story/voice/words_captions.json', 'w'), indent=0)
print('wrote story/voice/words_captions.json')
PY
mkdir -p out/captions
uv run -q --with pillow python "$SKILL/scripts/captions.py" story/voice/words_captions.json out/captions --w "$W" --h "$H" --fps "$FPS" --frames "$FRAMES" \
  --max-words 1 --case lower --shout HUSS --y 0.62 --size 0.045 --max-width 0.64 --font "${CAPTION_FONT:-/System/Library/Fonts/Supplemental/Arial Bold.ttf}" "$@"
