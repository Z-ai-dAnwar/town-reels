# Pitfalls and their fixes

Things that cost time while building the first reels. Each line: what goes wrong -> the fix. The fixes are already built into the scripts; this file says why, so nobody "simplifies" them away.

## Process
- Only some reference files were read before building scenes, twice -> before each step, list the skill folder and read every file that bears on that step; brief agents with all of them.
- Showing stills that break the shot rules -> grade every sheet against `shot-rules.md` and fix first.
- A test clip shows nothing -> preview a real slice of the reel (the first 20 s) with captions and the mix.
- Re-running `words.py` on a finished reel can shift word starts by a frame (whisper varies a little between runs and decoders) -> once scenes are built on a `words.json`, freeze it; re-run only after a voice change, then re-check stills.

## Voice
- Word times from the raw take -> every cut drifts after the voice edits. Run `words.py` on the edited `voice_t.wav`.
- The old `words.py` printed "miss 0" always (it counted after filling the gaps) -> this version counts before filling and also reports "approx" words (spread evenly because whisper heard a different number of words). Both must be 0.
- Whisper splits "Forty-five" into "Forty" + "-five" -> `words.py` joins them back, else hyphenated numbers come out "approx".
- faster-whisper's own file reader breaks with the installed PyAV -> decode with ffmpeg and pass samples.
- Whisper's chant times are off (on the raw take, up to 0.2 s late on the first "huss") -> cut points and chant onsets come from the audio envelope, not words.json.
- ffmpeg cut placement: `-ss`/`-to` after an `atempo` filter grab the wrong audio -> put them BEFORE `-i`.
- One big `filter_complex` writing several streams to a .wav fails -> cut each segment to its own file, then concat.
- Seeking in an mp3 is not sample exact -> `voice_edit.py` converts the take to 48 kHz PCM first.
- Fish merged the doubled ending chant into one -> `voice_edit.py` repeats it after 0.3 s of quiet (automatic when the take has one chant where the script has two back-to-back chant lines; `--repeat-last` forces it).

## Chant clips (only if you add your own in `assets/`)
- A recorded chant layered under the narrator sounds like two people -> `clip_huss.py` replaces the narrator's chant, never adds it to SFX.
- A clip aligned to whisper's word times lands late -> align to the real onset in the audio.
- Room noise, thin tone -> gate between hits, boost lows, soften highs, match peak levels.
- Music recorded under the clip will clash with your music -> record clean.
- A swapped-in line right before the chant can be read as the chant -> leave 0.35 s of quiet.

## Scenes and rendering
- Remotion's own `render --sequence` crashed on this Mac -> `frames.mjs` (renderer API, swangle GL, frames named by absolute number).
- Literal frame numbers in story.ts broke every time the voice changed -> every motion and event frame is `W(l, w) +- n` or `H(i, j) +- n`; `shots.py` prints LITERAL for a shot that starts on one.
- `tsc` printed "Property 'primitive' does not exist on type 'JSX.IntrinsicElements'" (harmless to rendering, but it hid real type errors) -> `src/r3f-jsx.d.ts` adds the three.js elements to React's JSX types; `node_modules/.bin/tsc --noEmit -p .` must print nothing.
- Frames must be a pure function of the frame number -> any range renders alone and joins later; never carry state between frames.
- Camera keys that start inside a prop render black frames -> check stills at every key start; `short_qa.py` lists black frames.
- Painted signs lit by a side sun go grey -> sign faces use an unlit material (`kit.ts` sign/FlipSign).
- Rooms with ceilings went dark -> architecture receives shadows but never casts them (`arch()` in kit.ts).
- Thick strokes drawn as wide lines get jagged -> draw brows and face lines as filled polygons.
- White shirts read grey in shade -> lift them with a little emissive white.
- Quarter-zip collars as tall boxes read as neck braces -> a low folded collar with emissive white.
- Hero must win at thumbnail size -> one signature piece only the hero wears (one color nobody else wears; no letters or logos).
- Software GL times out with many tabs -> keep `FRAMES_CONC` at 8 (16 at most), timeout 240 s.
- Homebrew ffmpeg 8.1 has no `drawtext` -> `sheet.sh` falls back to unlabelled sheets in file order.

## Captions
- The default size (0.032) was too small -> 0.045 at 62 % height, one word, lower case, HUSS shouted (`captions.sh`).
- "Huss." showed as "HUSS." -> `captions.sh` writes `words_captions.json` with "Huss!".
- Any `WARNING outside the Shorts safe zone` line -> lower `--max-width` (0.62-0.64) before delivering.
- Whisper's "Huss" times can sit off the beat -> `captions.sh` moves each HUSS! to its measured beat in `huss_beats.json` when the counts match.
- Low-angle chant close-ups put the face under the caption band  -> keep faces above 58 % of the height in chant shots, or accept it knowingly for a 0.2 s beat.

## Mix and delivery
- Frame count hard-coded to 1560 in five places -> `reel.json` is the one place; every script reads it.
- Nobody here can hear audio -> measure loudness (-14 LUFS, true peak -1.5), onsets against cut frames, silences; say plainly what was not heard; your ears are the final check.
- `short_qa.py` "POPS" lists the planned cuts and sign flips when no cut list is passed in -> not errors. Run `shots.py --json out/shots.json` and pass it to `short_qa.py` so POPS lists only unplanned jumps . Black [], frozen [] and held frames under 2 % are the real checks.
- A sticker typed in story.ts and its sound typed again in `audio/sfx.py` can drift apart -> stickers and sign-flip sounds live once in `story/cues.json`; story.ts and `Track.from_cues()` both read it.

## Renderer browser hangs
- Symptom: `delayRender "Waiting for root component to load" was not cleared` on every composition.
- Fix: point `REMOTION_CHROME` at another Chrome headless shell (Playwright's works) before `stills.mjs` / `frames.mjs`.
