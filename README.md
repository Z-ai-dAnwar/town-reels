# town-reels

A [Claude Code](https://claude.com/claude-code) skill that makes vertical "In this town, ..." story reels: blocky characters drawn in code (three.js in Remotion), an AI narrator voice, word-synced captions and sound effects. No Roblox Studio and no AI video generator.

Built on [playlikemen/roblox-reels-skill](https://github.com/playlikemen/roblox-reels-skill) and [laSenu/roblox-in-this-town](https://github.com/laSenu/roblox-in-this-town). This repo adds a one-take voice edit pipeline, a blank starter project, shot-checking scripts and fixes found while making real reels.

Tested on macOS (Apple silicon) only.

## Install
You need Node 20+, Python 3.10+, ffmpeg and [uv](https://docs.astral.sh/uv/).

```bash
brew install node ffmpeg uv
```
```bash
git clone https://github.com/Z-ai-dAnwar/town-reels ~/.claude/skills/town-reels
```
```bash
uv venv --python 3.12 ~/reels/.venv
```
```bash
uv pip install --python ~/reels/.venv/bin/python faster-whisper numpy scipy soundfile
```

Reels are created in `~/reels`. Set `REELS_DIR` to use another folder.

## Get the voice key (Fish Audio)
1. Sign up at https://fish.audio/app/developers/get-started/ and verify your account.
2. Click "Get your API key". It is shown only once, so copy it then.
3. Save it in a file only you can read. Run this, paste the key when asked and press Enter:

```bash
read -rs "K?Fish API key: " && printf 'FISH_API_KEY=%s\n' "$K" > ~/reels/.env && chmod 600 ~/reels/.env; unset K
```

That command is for zsh, the macOS default. Do not paste the key into a chat with Claude, and never commit `.env`.

The script uses the model `s3-pro-free`, which Fish lists at $0 under fair-use limits. If you get an error 402 ("no API credit") you are on a paid model. Current terms: https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits

## Huss chant and music
For the recorded "huss huss huss" and the "Numbers" track, run:

```bash
bash ~/.claude/skills/town-reels/scripts/get_audio.sh
```

It downloads them from [the upstream project](https://github.com/playlikemen/roblox-reels-skill) onto your machine. They are not part of this repo and come with no license, so that's on you to check. The recorded chants have some of "Numbers" underneath, so they sound best with that track.

The other music option is "TIKI TIKI" by QMIIR (the original, not the slowed one). It is not included: use your own copy with `MUSIC=path/to/tiki.m4a bash $SK/scripts/mix.sh`.

You can also skip both music files and add either song from Instagram's music library when you post.

## Meme clips
`clips/` has "Miguel!" and "Bomboclat!" (ElevenLabs, non-commercial, credit required). See `clips/README.md`.

## Make a reel
Open Claude Code and say: "use the town-reels skill to make a reel about ..."

Claude writes the script, you approve it, then it makes the voice, builds the scenes, renders and checks them. Listen to the result yourself; Claude cannot hear it.

## Audio and rights
- No music or chant recordings are in this repo (see "Huss chant and music"). The two clips in `clips/` are non-commercial.
- The suggested voices are community voices that are probably clones of a real narrator. Keep them to personal reels; for a business or ad account pick a voice with clear commercial rights.
- Remotion has its own license; companies above a certain size need a paid one: https://remotion.dev/license

Not affiliated with Roblox. MIT license; see `LICENSE` and `references/source/`.
