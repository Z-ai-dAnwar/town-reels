# Your own audio (optional, not included)

| File | What it does |
|---|---|
| `music.mp3` | Music bed under the voice. Without it the reel has voice and sound effects only. |
| `huss-single.wav` | A recorded "huss huss huss" that replaces the narrator's chant. |
| `huss-double.wav` | Two chants in a row, for a doubled ending. |

`bash scripts/get_audio.sh` (run from the skill folder) fetches the huss recordings and the "Numbers" track for you; see the main README.

Only add audio you have the right to use. `.gitignore` keeps audio in this folder out of git.
