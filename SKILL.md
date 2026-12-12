---
name: town-reels
description: Make a 45-60 s vertical "In this town, ..." story reel with original blocky characters, rendered in code with three.js inside Remotion, with a Fish Audio narrator voice, word-synced captions, synthesized sound effects and frame-by-frame QA. Use when the user asks for an "In this town" reel, a huss reel, or a blocky Roblox-style story reel.
---

# Town reels

A 45-60 s 1080x1920, 30 fps narrated reel: "In this town, every X ..." then "Except me", the hero's edge, a planted twist, and the chant "Huss. Huss. Huss." each time the hero does what the town can't.

## Rules for every step
1. Before each step, read every file its "Read" line names, in full. Give any agent the same files.
2. Grade stills and previews against `references/shot-rules.md` and fix failures before showing the user.
3. You cannot hear audio. Measure what you can (loudness, silences, chant onsets) and say what was not heard.
4. The voice is the clock: every cut, sticker and face change is anchored to `W(line, word)` or a chant beat `H(i, j)`, never a literal frame number.
5. `reel.json` is the one place for length and size.
6. Never add story the script does not have. Original characters only: no Roblox logos, no real school, teachers or students.

## Setup and paths
See README.md for installing tools and getting the voice key. Start every shell call with:
```bash
SK=~/.claude/skills/town-reels; R="${REELS_DIR:-$HOME/reels}"; PY="$R/.venv/bin/python"; cd "$R/<name>" &&
```
Run every script from the reel folder.

## Steps

### 0. New reel
```bash
bash $SK/scripts/new_reel.sh <name>
```

### 1. Script and plan
Read: the reel's `story/visual-beats.md`, `$SK/references/source/roblox-in-this-town/references/story.md` and `viral_patterns.md`, `$SK/references/source/roblox-reels/references/direction.md`.
- Shape: the rule, one small then one huge example with numbers, "Everyone is stuck. Except me.", the hero's edge, a twist planted early, the chant on its own line. End on the chant.
- About 200 words for about 50 s. One phrase per line in `story/script.txt`. Numbers as words.
- The hero owns one signature piece nobody else wears, with no letters or logos.
- Fill `story/visual-beats.md`. Line and word numbers are 0-based.
- **The user approves the script and the hero's look before any voice is made.**

### 2. Voice
Read: `references/voice.md`. Ask whether this posts from a business or ad account; if so, pick a voice with commercial rights first.
```bash
$PY $SK/scripts/fish_tts.py story/script.txt story/voice/take.mp3              # default voice
$PY $SK/scripts/fish_tts.py story/script.txt story/voice/take.mp3 <voice_id>   # another voice
```
Do steps 3-4 before the user hears it.

### 3. Voice edits and word times
Read: `references/voice.md`, `references/pitfalls.md`.
```bash
$PY $SK/scripts/words.py story/voice/take.mp3 story/voice/words_raw.json --prompt "<names and odd words>"
$PY $SK/scripts/voice_edit.py story/voice/take.mp3
$PY $SK/scripts/words.py --prompt "<names and odd words>"
```
Meme clips: if the script has a "Miguel!" or "Bomboclat!" line, swap it in now (`clips/README.md`).

`words.py` must end with `miss 0` and `approx 0`. Use `--pause "..."` if the punchline is not "Except me".

### 4. Chant beats and reel length
```bash
$PY $SK/scripts/clip_huss.py --set-frames
```
Writes `story/voice/voice_cliphuss.wav`, `huss_beats.json`, and the frame count in `reel.json`. If `assets/huss-single.wav` exists it replaces the narrator's chant (see `assets/README.md`). If it is missing, ask the user whether to run `bash $SK/scripts/get_audio.sh` to fetch the recorded chants.

### 5. Scenes
Read: `references/shot-rules.md`, the reel's `story/visual-beats.md` and `src/hat/` files, and in `$SK/references/source/roblox-in-this-town/references/`: `camera_and_shots.md`, `directing.md`, `characters_and_faces.md`, `world_and_light.md`, `animation_and_effects.md`.
- Keep: `kit.ts`, `chars.ts`, `HatTown.tsx`, `Root.tsx`, the helpers in `world.ts`, and in `story.ts` everything down to `camAt` plus the Director scaffold.
- Replace: the sets and cast in `world.ts`; `SHOTS`, `KICKS`, sign schedules and one Director block per set in `story.ts`; `story/cues.json`.
- Shots are one line each: `S(start, "name", "SET", [k(frame, camPos, lookAt, fov)], creep)`, positions relative to the set. Start each at `W(line, word) - 2`.
- One shot per chant beat, at `H(i, j) - 1`, alternating a low hero close-up and a wide.
- Checks: `node_modules/.bin/tsc --noEmit -p .` prints nothing; `python3 $SK/scripts/shots.py` shows no ORDER, LITERAL or CHANT lines.

### 6. Stills
```bash
node $SK/scripts/stills.mjs out/stills/plaza- $(python3 $SK/scripts/shots.py --stills PLAZA) 0.5
bash $SK/scripts/sheet.sh out/sheet-plaza.jpg 4 out/stills/plaza-*.jpg
```

### 7. Preview, then full render
```bash
FRAMES_CONC=8 node $SK/scripts/frames.mjs 0 599      # first 20 s
bash $SK/scripts/captions.sh
bash $SK/scripts/preview.sh 0 599 out/preview.mp4
```
The user approves the preview, then render the rest: `FRAMES_CONC=8 node $SK/scripts/frames.mjs 600`.

### 8. Sound, encode, QA
Read: `scripts/sfx_lib.py`, the reel's `audio/sfx.py`.
```bash
bash $SK/scripts/captions.sh
$PY audio/sfx.py
bash $SK/scripts/mix.sh        # MUSIC=path to add a music bed
bash $SK/scripts/finish.sh     # out/final/captioned.mp4 and clean.mp4
python3 $SK/scripts/shots.py --json out/shots.json
uv run -q --with numpy --with opencv-python --with pillow python $SK/scripts/short_qa.py out/final/clean.mp4 out/qa out/shots.json
```
Pass marks: no black or frozen frames, held frames under 2 %, loudness -14 LUFS (the level Instagram expects) within 0.5.

## Source docs
`references/source/` holds copies of docs from two MIT skills, for judgment calls. Where they disagree with this file, this file wins; ignore their install and render commands.
