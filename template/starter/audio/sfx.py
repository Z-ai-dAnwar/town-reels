# Per-reel SFX (run from the reel folder): python audio/sfx.py   -> audio/sfx.wav + audio/cues.md
# Cues come from three places, all things you can SEE:
#   1. stickers in story/cues.json that have an "sfx" (each sticker pops with its sound),
#   2. "sounds" in story/cues.json: sign flips, impacts, whooshes, e.g. {"name": "flip board", "at": "W(4,10)", "sfx": "pop", "g": 0.6}
#      ("sfx" is pop, ding, ding:880, thump, thump:55, buzz, boing, saw or whoosh; optional "lead" = frames early),
#   3. code below, for anything computed (a run of bounces from story.ts).
# No SFX under the chant: the huss clips are a voice and live in the voice track.
import os, sys
sys.path.insert(0, os.path.expanduser(os.environ.get('TOWN_REELS', '~/.claude/skills/town-reels') + '/scripts'))
from sfx_lib import Track, pop, ding, thump, buzz, boing, saw, whoosh

T = Track(); W = T.W; cue = T.cue
T.from_cues()          # stickers + sounds from story/cues.json
# extra cues, e.g.: for i, f in enumerate([W(23, 4) + 8, W(23, 7) + 2]): cue(f'thump bounce {i}', f, thump(60 + 15 * i), 0.9)
T.write()
