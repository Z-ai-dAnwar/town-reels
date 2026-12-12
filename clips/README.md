# Voice clips

`miguel.wav` ("Miguel!") and `bomboclat.wav` ("Bomboclat!") were generated with [ElevenLabs](https://elevenlabs.io) (voice "Denzel - Jamaican, Raspy, and Deep") on the free plan. That plan is **non-commercial only and requires credit to elevenlabs.io**. These two files are not covered by this repo's MIT license.

To use one, write the word as its own line in `story/script.txt`, then after step 3 (voice edits and word times) run, from the reel folder (line numbers start at 0):

```bash
$PY $SK/scripts/swap_clips.py 12=$SK/clips/miguel.wav 14=$SK/clips/bomboclat.wav:0.35
$PY $SK/scripts/words.py
```

`:0.35` adds 0.35 s of quiet after the clip; use it when a chant follows, or the chant gets cut.
