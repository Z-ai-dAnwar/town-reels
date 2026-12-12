#!/bin/bash
# Usage: bash ~/.claude/skills/town-reels/scripts/new_reel.sh <name> [--example]
# Creates $REELS_DIR/<name>/ (default ~/reels) from the blank starter (template/starter: reusable kit, one example set,
# a two-person cast, one hook shot, empty stickers and cues). node_modules are copied from an existing reel when there is one
# (on macOS this is an APFS clone and costs no extra disk); otherwise npm install runs.
set -euo pipefail
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REELS="${REELS_DIR:-$HOME/reels}"
name="${1:?usage: new_reel.sh <name>}"; kind=starter
mkdir -p "$REELS"
dest="$REELS/$name"
[ -e "$dest" ] && { echo "already exists: $dest"; exit 1; }
cp -R "$SKILL/template/$kind" "$dest"
mkdir -p "$dest/story/voice" "$dest/out" "$dest/audio"
src=""
for d in "$REELS"/*; do
  if [ -d "$d/node_modules/@remotion/renderer" ] && [ "$d" != "$dest" ]; then src="$d/node_modules"; break; fi
done
if [ -n "$src" ]; then
  echo "cloning node_modules from $src (APFS clone, no extra disk)"
  cp -cR "$src" "$dest/node_modules" 2>/dev/null || cp -R "$src" "$dest/node_modules"
else
  echo "no reel with node_modules found; running npm install"
  (cd "$dest" && npm install)
fi
echo "made $dest from template/$kind"
if [ "$kind" = starter ]; then cat <<'EOF'
Rewrite for the new story (SKILL.md steps 1-5):
  story/script.txt         the script (placeholder lines now), one phrase per line
  story/visual-beats.md    the plan: sets, cast + looks, plot signs, stickers, chant shots (0-based line refs)
  src/hat/world.ts         replace the PLAZA set and the cast; keep the helpers
  src/hat/story.ts         SHOTS, KICKS, sign schedules and one Director block per set; keep W/H/F, camAt and the scaffold
  story/cues.json          stickers (with their sfx) and sounds
  audio/sfx.py             only for computed cues; the rest comes from cues.json
  reel.json                frames: set by clip_huss.py --set-frames after step 4
Generated (do not hand-edit): src/hat/words.json, story/voice/words.json, story/voice/huss_beats.json
Keep as is: src/hat/kit.ts, chars.ts (add Look options if needed), HatTown.tsx, src/Root.tsx
Smoke test now: node ~/.claude/skills/town-reels/scripts/stills.mjs out/stills/smoke- 0 0.5
EOF
fi
