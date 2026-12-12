# <Reel title> - "In this town, every ..."

The plan for this reel. Fill every section before any scene code is written; Approve the script, the cast looks and the planted details.

**Numbering:** lines and words are 0-BASED, exactly as `W(line, word)` reads them. Line = a non-empty line of `story/script.txt`; word = a whitespace token of that line ("Forty-five" is one token, "day," is one token). Recount after any script edit.

Real details used (from your own life): ...
Planted early, paid off late (2-3): ...
Estimated length: words / 3.9 per second = ... s.

## Script
| Line | Text | Shots (name @ anchor) |
|---|---|---|
| 0 | In this town, every ... | hook @ 0 (a character big by 1.5 s; the rule visible with the sound off) |
| 1 | ... | ... @ W(1,0) |
| n | Except me. | ... (0.45 s quiet on both sides) |
| n | Huss. Huss. Huss. | chant triple 0 (see Chant shots) |

## Sets (`O` in world.ts; 200 units apart; camera keys and positions are relative to these)
| Set | Offset | What it is | Landmark | Its people and what they do |
|---|---|---|---|---|
| ... | [0, 0, 0] | ... | ... | ... |

## Cast (looks)
| Who | Look | Role |
|---|---|---|
| hero | ONE signature piece only the hero wears, readable at thumbnail size, no letters or logos | narrator |
| ... | ... | ... |
The crowd's outfit fits the world (an office: shirts and lanyards; a gym: tank tops).

## Plot signs (sign -> text schedule; reuse `FlipSign`)
| Sign | Schedule |
|---|---|
| ... | "TOP\|MAIN" from 0; "..." at W(l,w) |

## Stickers (word -> text; these go in `story/cues.json` with their "sfx")
| Anchor (word) | Text | Sound |
|---|---|---|
| W(l,w) "word" | ... | pop |

## Sounds that are not stickers (`story/cues.json` "sounds": sign flips, impacts, whooshes)
| Anchor | Event | Sound |
|---|---|---|
| W(l,w) | board flip | pop |

## Chant shots (beat -> subject; one S() per beat at H(i, j) - 1; alternate a low hero close-up and a wide)
| Triple | Line | Beat 0 | Beat 1 | Beat 2 |
|---|---|---|---|---|
| 0 | n | low hero close-up ... | wide of the place ... | low hero close-up ... |
