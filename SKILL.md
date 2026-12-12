---
name: town-reels
description: Make a 45-60 s vertical "In this town, ..." huss reel with original blocky characters - three.js in Remotion, a Fish Audio narrator voice with chant speed-up and punchline pauses, recorded or narrator huss, synthesized SFX, an optional music bed, one-word captions, frame-by-frame QA. Use for any "In this town" reel, huss reel, blocky Roblox-style story reel, or batch of them.
---

# Town reels

A 45-60 s vertical (1080x1920, 30 fps) narrated story reel: "In this town, every X ..." then "Except me", the hero's edge, a planted twist, and the chant "Huss. Huss. Huss." each time the hero does what the town can't. Blocky toon characters in a three.js world, rendered frame by frame inside Remotion. No Roblox Studio, no AI video generator.

This skill is the whole pipeline. A new reel starts from the **blank starter** (`template/starter/`: the reusable kit, one example set, two characters, one hook shot). Install and the voice key: see README.md. "The user" below is whoever the reel is for.

## Rules that apply to every step
1. **Read before you build.** Before each step, list this skill's folder and read every file the step's "Read" line names, in full. Brief any agent with the same files by path. Reading only some references before building scenes costs time.
2. **Check before showing.** Grade every stills sheet and preview against `references/shot-rules.md` and fix what fails before the user sees anything.
3. **Nobody here can hear audio.** Measure what you can (loudness, true peak, silences, chant onsets against cut frames) and say plainly what was not heard. The user's ears are the final check.
4. **The voice is the clock.** Every cut, sticker, sign flip and face change is anchored to a word with `W(line, word)` or to a measured chant beat `H(i, j)`. Never a literal frame number.
5. **One place for length.** `reel.json` (`id`, `fps`, `frames`, `width`, `height`) sets the reel; Root.tsx, HatTown.tsx, story.ts and every script read it.
6. **One posted version**, with its music bed if there is one.
7. **Never add story** the script does not have; show each line, then top it. Original characters only: no Roblox logos, no real school, teachers or students.
8. Plain English to the user; define jargon on first use.

## Setup and paths
Every Bash call is a fresh shell and `cd` does not stick outside the working folder. Start EVERY call with this prefix (swap in the reel name):
```bash
SK=~/.claude/skills/town-reels; R="${REELS_DIR:-$HOME/reels}"; PY="$R/.venv/bin/python"; cd "$R/<name>" &&
```
- `$PY` has faster-whisper, numpy, scipy, soundfile. `captions.py` and `short_qa.py` run through `uv run --with ...` as shown. `shots.py` runs on plain `python3`.
- Node 20+, ffmpeg, `uv`.
- Fish key: env `FISH_API_KEY` or `$R/.env`. The user enters it. Never print it.
- Run every script **from the reel folder**. Each script has a usage line at its top.

## The steps

### 0. New reel folder
```bash
bash $SK/scripts/new_reel.sh <name>              # blank starter; prints the list of files to rewrite
```

### 1. Script and plan
Read: the reel's `story/visual-beats.md`, `$SK/references/source/roblox-in-this-town/references/story.md`, `$SK/references/source/roblox-in-this-town/references/viral_patterns.md`, `$SK/references/source/roblox-reels/references/direction.md`.
- Shape: the rule ("In this town, every X ..."), one small then one huge example with numbers, "Everyone is stuck. Except me.", the hero's edge, a twist planted early (2-3 details that come back), the chant on its own line each time the hero does what the town can't. End on the chant; playing it twice works (two back-to-back chant lines).
- About 200 words for about 50 s. One phrase per line in `story/script.txt`. Numbers as words.
- Real details from the user's life make it funny. No real school, teachers or students.
- **Looks:** the hero owns ONE signature piece nobody else wears, readable at thumbnail size, with no letters or logos; the crowd's outfit fits the world. (For example the only open blazer in a crowd of plain sweaters, with its color on nobody else.) Pick the outfit per story.
- Fill `story/visual-beats.md` (the starter's sections: Script with shots, Sets, Cast with looks, Plot signs, Stickers, Sounds, Chant shots). Line and word numbers are 0-BASED, as `W()` reads them.
- **The user approves the script, the hero's look and the planted details before any voice is made.**

### 2. Voice
Read: `references/voice.md`.
- **First ask: does this reel post from a business or ad account?** If yes, pick a voice with commercial rights before continuing (the suggested voices are probably clones of a real narrator).
```bash
$PY $SK/scripts/fish_tts.py story/script.txt story/voice/take.mp3                                               # default "In this town Roblox"
$PY $SK/scripts/fish_tts.py story/script.txt story/voice/take.mp3 5355e61fa47849b4bac5a3417837eb58   # fast reels: "roblox rant"
```
The voice ID is the third positional argument (the model, default `s3-pro-free`, the fourth).
- **ONE take, then iterate**: re-make one take as the script changes; do not offer several to pick from. Do steps 3-4 (edits, huss, clip lines) on it BEFORE the user hears it: never send a raw take, or they judge placeholders.
- **Clip lines** (a meme clip in place of a narrator line, e.g. "Bomboclat!"): keep the line in script.txt as a placeholder so the take has a natural gap there; after `voice_edit.py`, swap the clip in with `$PY $SK/scripts/swap_clips.py <line>=<clip>[:quiet_s]`, then run `words.py`.
  - Leave 0.35 s of quiet after a clip that comes right before a chant, or `clip_huss.py` cuts its tail. Two clips are in `clips/` (non-commercial, see `clips/README.md`).
  - Make new clips yourself (ElevenLabs works well). Never cut clips out of other creators' reels: they carry that reel's music. ElevenLabs' free plan is non-commercial and asks for credit.

### 3. Voice edits and word times
Read: `references/voice.md`, `references/pitfalls.md` (Voice).
```bash
$PY $SK/scripts/words.py story/voice/take_2.mp3 story/voice/words_raw.json --prompt "<this story's names and odd words>"   # raw-take timings
$PY $SK/scripts/voice_edit.py story/voice/take_2.mp3                                    # -> story/voice/voice_t.wav
$PY $SK/scripts/words.py --prompt "<this story's names and odd words>"                  # edited voice -> story/voice/words.json + src/hat/words.json
```
- `--prompt` lists the new story's names and odd words.
- Defaults: chant lines at 1.8x (1.6 sounds slow, 2.0 too fast); 0.45 s of quiet on each side of "Except me" (`--pause "..."` for another punchline, repeatable); a doubled ending chant repeated after 0.3 s of quiet when the take says it once.
- `voice_edit.py` finds chant lines (lines whose words are all "huss"), cuts at quiet valleys in the audio, and prints every span and pause. If a chant is misdetected, pass `--spans 17.66-18.81,...` (raw-take seconds).
- `words.py` must end with `miss 0` and `approx 0`. Never build on the raw take's timings.

### 4. Huss clips into the voice, then the reel length
Read: `references/pitfalls.md` (Huss clips).
```bash
$PY $SK/scripts/clip_huss.py --set-frames      # -> story/voice/voice_cliphuss.wav, story/voice/huss_beats.json, reel.json frames
```
- The recorded huss sounds better than the narrator's. If `assets/huss-single.wav` is missing, ask the user whether to run `bash $SK/scripts/get_audio.sh`; without it the narrator's chant is kept. A lone chant line gets the single clip; two back-to-back chant lines get the double. Every blending fix is built in; do not remove them.
- `huss_beats.json` holds `HUSS`: one triple of beat frames per chant line, measured from the final voice. story.ts reads it as `H(i, j)`. A `WARNING ... beats` line means the beat count is off: look at the envelope before cutting on it.
- `--set-frames` sets `reel.json` frames = ceil(voice seconds x fps) + 27 (a 0.9 s hold after the last beat). Do it here, not earlier: the clips can make the voice longer than `voice_t.wav`.
- Chant recordings never go in the SFX track.

### 5. Scenes (three.js in Remotion)
Read: `references/shot-rules.md`, the reel's `story/visual-beats.md`, and in `$SK/references/source/roblox-in-this-town/references/`: `camera_and_shots.md`, `directing.md`, `characters_and_faces.md`, `world_and_light.md`, `animation_and_effects.md`. Then the reel's own `src/hat/` files. Skip `src/hat/words.json` (data).

**Starting a new story**
- **Reusable kit (keep):** `kit.ts` (toon materials, ink outlines, `sign`, `FlipSign`, `sched`, `smooth`, `arch`), `chars.ts` (Look options, 12 faces, talk, blink, `rest()`, `sit()`; add Look options if needed), `HatTown.tsx`, `Root.tsx`, the helpers in `world.ts` (sky, clouds, `floorTex`, `wall`, `room`, `wallClock`, `tree`), and in `story.ts` everything down to `camAt` plus the Director scaffold (hide all, camera, sun).
- **Story content (replace):** the sets and cast in `world.ts`, `SHOTS`, `KICKS`, the sign schedules and one Director block per set in `story.ts`, `story/cues.json`.
- **Reuse map:** look for a kit piece that already does the job. `FlipSign` = a schedule, results or score board; timers = a round clock; `room()` = any classroom or office; a crowd looking up = people at a posting.
- **Anchors:** `W(line, word)` is 0-based line (non-empty line of script.txt) and 0-based whitespace token. It throws a clear error naming the missing line or word. `H(i, j)` = beat j of chant triple i. Every motion and event frame is `W(l, w) +- n` or `H(i, j) +- n`, never a literal (literals break the moment the voice changes).
- **Shots:** `S(start, "name", "SET", [k(frame, camPos, lookAt, fov)], creep)`, ONE line each (shots.py parses them). `camPos` and `lookAt` are RELATIVE to `O[SET]`. A single-key shot ignores the key's frame (it holds and creeps in); with two or more keys the camera glides between their frames. Start each shot at `W(line, word) - 2`.
- **Chant rule:** one `S()` per beat, so 3 x (number of chant triples) chant shots, each starting at `H(i, j) - 1`, alternating a low-angle hero close-up and a wide of the place.
- **Stickers and their sounds** go in `story/cues.json` (`{"t", "at": "W(9,0)+2", "dur", "x", "y", "sfx": "pop", "g"}`); story.ts and sfx.py both read it. Sign flips and impacts go in its `"sounds"`.
- **Smoke-test before writing shots:** `node $SK/scripts/stills.mjs out/stills/smoke- 0 0.5`, then add one set at a time and re-check one still per set.
- **Checks:** `node_modules/.bin/tsc --noEmit -p .` must print nothing (the old harmless "`primitive` does not exist" error is fixed by `src/r3f-jsx.d.ts`); `python3 $SK/scripts/shots.py` must show no ORDER, LITERAL or CHANT lines, and LONG only for the opener or the one breath before the climax.

**Scene-agent brief (paste, fill the brackets):**
> Build the scenes for the reel in `$R/<name>/`. Read first, in full: `~/.claude/skills/town-reels/SKILL.md` step 5, `~/.claude/skills/town-reels/references/shot-rules.md`, the reel's `story/visual-beats.md` and `story/script.txt`, `~/.claude/skills/town-reels/references/source/roblox-in-this-town/references/` (camera_and_shots.md, directing.md, characters_and_faces.md, world_and_light.md, animation_and_effects.md) and the reel's `src/hat/*.ts`. Skip `src/hat/words.json` (data). Edit only `src/hat/world.ts`, `src/hat/story.ts`, `src/hat/chars.ts` (new Look options only) and `story/cues.json`. Do NOT run npm install or `remotion render`, and do no audio work: the voice, words.json and huss_beats.json are final. Start every Bash call with `SK=~/.claude/skills/town-reels; cd "${REELS_DIR:-$HOME/reels}/<name>" &&`. Done means: `node_modules/.bin/tsc --noEmit -p .` is clean; `python3 $SK/scripts/shots.py` shows no ORDER, LITERAL or CHANT lines and LONG only where shot-rules allow; no literal frame numbers anywhere in story.ts; one stills sheet per set (`node $SK/scripts/stills.mjs out/stills/<set>- $(python3 $SK/scripts/shots.py --stills <SET>) 0.5` then `bash $SK/scripts/sheet.sh out/sheet-<set>.jpg 4 out/stills/<set>-*.jpg`) graded against shot-rules.md with every failure fixed. Report the grading per set and anything you could not fix.

One Opus agent per reel works well: about 30-35 minutes (8-11 rounds of stills), plus 2-3 short fix rounds after the user watches the render (props not in hands, hair shape, skin tone, a sticker). Fix rounds re-render only the changed shots' frames (`frames.mjs <first> <last>`), then `finish.sh`.

### 6. Stills
```bash
node $SK/scripts/stills.mjs out/stills/plaza- $(python3 $SK/scripts/shots.py --stills PLAZA) 0.5
bash $SK/scripts/sheet.sh out/sheet-plaza.jpg 4 out/stills/plaza-*.jpg
```
One sheet per set (frame a+4 of each shot), about 1200 px wide. Grade against `shot-rules.md`: faces toward camera, no black frames, safe box, caption band clear, hero readable, stickers on the word. Fix everything in one pass, re-render only changed frames, then show the user.

### 7. Preview slice
```bash
FRAMES_CONC=8 node $SK/scripts/frames.mjs 0 599
bash $SK/scripts/captions.sh                      # step 9; captions make the preview honest
bash $SK/scripts/preview.sh 0 599 out/preview.mp4
```
A real slice (for example the first 20 s), never a test clip. Before `audio/mix.wav` exists the preview uses voice + music with the approved ducking; after, the mix. **The user approves the slice before the rest is rendered.**

### 8. Full render
```bash
FRAMES_CONC=8 node $SK/scripts/frames.mjs 600      # to the last frame in reel.json; ~0.21 s per frame (1560 frames is 5-6 minutes)
```
Run it in the background and wait; do not poll. Never use `remotion render --sequence` (it can crash). Frames are named by absolute number, so ranges join.

### 9. Captions
```bash
bash $SK/scripts/captions.sh      # -> story/voice/words_captions.json + out/captions/captions_alpha.mov, captions_green.mp4
```
Baked-in flags: one word, lower case, HUSS shouted, `--y 0.62 --size 0.045 --max-width 0.64`, Arial Bold. "Huss." becomes "Huss!" and each HUSS! is moved to its measured beat from `huss_beats.json`. Never deliver with a `WARNING outside the Shorts safe zone` line.

### 10. Sound effects
Read: `scripts/sfx_lib.py`, the reel's `audio/sfx.py`.
- Cues come from what is visible: stickers (their `"sfx"` in `story/cues.json`), sign flips and impacts (`"sounds"` in cues.json), and motion events computed in code (`audio/sfx.py`). Sounds: `pop`, `ding:880`, `thump:55`, `buzz`, `boing`, `saw`, `whoosh`.
- No SFX under the chant. Chant recordings are a voice and never go here.
```bash
$PY audio/sfx.py                  # -> audio/sfx.wav + audio/cues.md
```

### 11. Mix
```bash
bash $SK/scripts/mix.sh           # -> audio/mix.wav; prints I and Peak
```
Voice (`voice_cliphuss.wav`) + SFX + the music bed: `assets/music.mp3` if present (`get_audio.sh` adds "Numbers" by TEMPOREX), another bed with `MUSIC=path bash $SK/scripts/mix.sh` (also for `preview.sh`; "TIKI TIKI" by QMIIR, the original, works for faster reels, bring your own copy), or no music. Music ducks under the voice (voice at -16 LUFS drives a 4:1 sidechain on music at -23), fades over the last 40 frames, two-pass loudnorm to -14 LUFS, true peak -1.5. The printout must say `I: -14.0 LUFS  Peak: -1.5 dBFS`.

### 12. Encode
```bash
bash $SK/scripts/finish.sh        # -> out/final/captioned.mp4 (the post) + out/final/clean.mp4 (no captions, for re-editing only)
```
It refuses to run until every frame in `reel.json` exists.

### 13. QA
```bash
python3 $SK/scripts/shots.py --json out/shots.json
uv run -q --with numpy --with opencv-python --with pillow python $SK/scripts/short_qa.py out/final/clean.mp4 out/qa out/shots.json
uv run -q --with numpy --with opencv-python --with pillow python $SK/scripts/short_qa.py out/final/captioned.mp4 out/qa_captioned
```
- Pass marks (a good reel measured: black [], frozen [], held 0 %, mean motion diff 8.1, -14.1 LUFS): black [] and frozen [] exactly; held frames under 2 %; mean motion diff above about 4 (lower means the creep-ins stopped); loudness -14 +- 0.5 LUFS.
- With `out/shots.json` on `clean.mp4`, POPS lists only jumps that are not planned cuts or cues.json events. Look at each one left in the 2 s contact sheets in `out/qa/`.
- The chant check: every chant `S()` starts at `H(i, j) - 1` (shots.py prints CHANT lines if not), and the beats in `huss_beats.json` come from the final voice. Report what was measured and what was not heard.

### 14. Posting
- Post `out/final/captioned.mp4`. `clean.mp4` is for re-editing only. Without a music bed, add the song from Instagram's own library when posting.
- Instagram expects -14 LUFS; the 9:16 safe box keeps faces and stickers clear of the UI.

## Batch mode (many reels at once)
Same steps 0-14 per reel; only the gates with the user change.
1. **Account first.** Ask once which account posts the batch. For a business account, the suggested voices, ElevenLabs free-plan clips and baked-in trending songs are not cleared; decide before building.
2. **Scripts as one sheet.** Write every script in `$R/BATCH.md`: hook line, full script, hero's signature look, the 2-3 planted details, any clip lines. The user approves or cuts them in one pass.
3. **Voice per reel, still heard by the user.** They hear each EDITED voice (steps 2-4) before scenes start. Never skip this: audio bugs get caught by ears, not by measurement.
4. **Scenes in parallel, graded by the agents.** One Opus scene agent per reel (brief in step 5), each grading its own stills against `shot-rules.md`. Start with two or three; they share the CPU for renders.
5. **The user triages the finals.** Each finished `captioned.mp4` is copied to one folder; they watch them all, then give notes or a yes.
6. **Track it.** `$R/BATCH.md` keeps one line per reel: script approved / voice approved / scenes built / rendered / posted.
- Cost per reel: 30-35 minutes for the scene agent, 5-6 minutes to render, about 300 MB of disk.

## Taste defaults (change only when the user asks)
| Area | Default |
|---|---|
| Voice | Fish "In this town Roblox", natural speed, one take, iterated; the user only hears the edited voice |
| Chant | 1.8x; recorded huss replaces the narrator's when present; doubled at the end |
| Punchline | 0.45 s quiet on both sides of "Except me" |
| Cuts | one per 2-5 word phrase, mean ~1 s, one per chant beat on the audio onset |
| Hero look | one signature piece only the hero wears, no letters or logos; approved at the script stage |
| Captions | one word, lower case, HUSS!, 62 % height, size 0.045, Arial Bold |
| Music | Numbers instrumental (or the reel's own bed via `MUSIC=`), ducked 4:1, faded over 40 frames |
| Loudness | -14 LUFS, true peak -1.5 |
| Versions | `captioned.mp4` is the post; `clean.mp4` (no captions, same mix) is for re-editing only |

## Files
| Path | What it is |
|---|---|
| `scripts/new_reel.sh` | New reel folder from the starter, node_modules copied from an earlier reel |
| `scripts/fish_tts.py` | Fish text-to-speech, whole script as one take |
| `scripts/swap_clips.py`, `get_audio.sh` | Meme clips into the voice; fetch the huss recordings and Numbers |
| `scripts/words.py` | Word timings (faster-whisper) aligned to the script; reports miss/approx |
| `scripts/voice_edit.py` | Voice edits: chant speed-up, punchline pauses, doubled ending |
| `scripts/clip_huss.py` | Huss clips into the voice track; writes huss_beats.json; `--set-frames` |
| `scripts/sfx_lib.py` | Synth sounds, cue placement from cues.json, writer |
| `scripts/mix.sh`, `finish.sh` | Mix with music, final encode |
| `scripts/frames.mjs`, `stills.mjs` | Remotion frame ranges and stills (load Remotion from the reel's node_modules) |
| `scripts/preview.sh`, `sheet.sh`, `shots.py` | Preview slice, contact sheet, shot list check / stills list / QA shot list |
| `scripts/captions.sh`, `captions.py` | Captions (wrapper + renderer) |
| `scripts/short_qa.py` | Frame-by-frame QA report (from roblox-reels) |
| `assets/`, `clips/` | Your own or fetched audio (not in the repo); the two meme clips |
| `template/starter/` | Blank starter: kit, one set (PLAZA), hero + friend + 4 extras, one hook shot, empty cues |
| `references/shot-rules.md` | The checklist every still is graded against |
| `references/voice.md` | Voice choice, edits, limits |
| `references/pitfalls.md` | Every fix and why it exists |
| `references/source/` | Copies of the upstream skills' docs (MIT, license files inside) |

## When to read the source docs (`references/source/`)
Copies of `roblox-in-this-town` and `roblox-reels` docs under their MIT licenses. The scripts here already contain their working parts; read the docs for judgment:
- Script and hook: `roblox-in-this-town/references/story.md`, `viral_patterns.md`, `roblox-reels/references/direction.md`.
- Staging, camera, cutting: `directing.md`, `camera_and_shots.md` (sizes, distances, 9:16 framing), `craft.md` (search it for one question; it is long).
- Characters and places: `characters_and_faces.md`, `world_and_light.md`, `animation_and_effects.md` (stickers, acting timing).
- Look options if the user wants a different style: `styles.md`.
- Do not follow `roblox-reels/SKILL.orig.md` for process: it says npm install, Kokoro, build.sh, `--sequence` and calls the huss recordings whooshes, all replaced here. Ignore the Roblox Studio parts (`pipeline.md` sections 1-5, Studio rows of `troubleshooting.md`). Where those docs disagree with this file, this file wins: it records what worked on real reels.
