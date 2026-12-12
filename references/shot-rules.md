# Shot rules (checklist for every still and every cut)

Pulled from roblox-reels (SKILL.md, direction.md) and roblox-in-this-town (SKILL.md, camera_and_shots.md, directing.md, characters_and_faces.md, world_and_light.md, animation_and_effects.md, story.md, craft.md, viral_patterns.md). Grade every stills sheet against this list and fix what fails **before** showing anyone.

## Hook and story read
1. A character big and readable by 1.5 s, best from frame 0 (head about 20-30 % of the frame height).
2. The rule is visible with the sound off in the first 2 s: a sign, timer or prop changes on the rule's key word.
3. Signs, timers, boards and screens carry the plot so it reads with the sound off.
4. Hide the twist honestly: nothing in frame gives the ending away before its line.

## Cutting
5. One shot per phrase of 2-5 words. Mean shot about 1 s; none over 2 s except the opener (up to 3.2 s) and one breath before the climax. `shots.py` prints the lengths and flags long ones.
6. Cut on the first stressed word of the next phrase, 0-3 frames early (`W(line, word) - 2`).
7. List beats get their own shot each.
8. No jump cuts: two shots in a row of the same subject differ by 30 degrees or more, or punch in 1.6x or more on a stressed word.
9. Hold 1 s or more after a punchline before cutting.
10. Every new place opens with a wide within its first 2 s.

## Camera
11. Default framing is the player camera: FOV 55-70, camera 2-6 units above head height looking down 15-30 degrees, 9-16 units from the subject, the place and its people in frame.
12. Shot mix over the video: about 45-55 % wide or full, 30-40 % medium, 10-15 % medium close-up or close-up (punchlines, the key reaction, the refrain), 5-10 % inserts. Two or more people in frame 40-60 % of the time, except where emptiness is the story.
13. Inserts of things the narrator names (sign, timer, board, clock, calendar) hold about 0.5 s plus 0.25 s per word on them.
14. Every hold creeps in; no static shot. Glides use smootherstep. Impacts get the 7-frame flip-kick.
15. Close-ups use a still or very slow camera.
16. FOV 25-35 for faces, 35-50 for mediums, 50-65 for wides; never over 45 for a medium close-up or tighter (in 9:16 an MCU at 50 from 7-8 units is the one exception).
17. Keep the lens out of walls and props: no black frames. Check camera keys that start near a prop.

## Faces and acting
18. Faces toward the camera; no backs of heads except the listener's shoulder in an over-the-shoulder shot.
19. Calm faces most of the time; big expressions only at turning points; blinks.
20. Background people who belong to the place keep doing the place's activity calmly; no twins; reactions 6-8 frames after the event, head first.
21. Mouth flaps only on quoted lines. The narrated chant gets one strong face, not a talking mouth.
22. Seated characters get a lower camera so heads are not cut off. Keep look targets within about 35 degrees of where the body faces.
23. A character who changes state inside a shot (a beard appears, a prop appears) gets a cut or a cover (a door) on that moment.
24. Never add story: every staging idea comes from a script line. Show it, then top it.

## Refrain
25. "Huss. Huss. Huss.": one cut per beat on the AUDIO onset (the beat frames `clip_huss.py` prints, not whisper's word times), low-angle hero, alternating a hero close-up with a wide of the place.
26. It returns at the climax and as the final button.

## Stickers and framing
27. Stickers land on the word, one idea per moment ("75", "???", "!!!"), 0.5-2 s each, never over a face.
28. Faces, stickers and props that matter stay in the Shorts safe box: x 11-83 %, y 12.5-60 % of the frame (top 240 px, bottom 660 px, right 180 px are UI), and clear of the caption band (about 59-66 % of the height with the approved captions; plan 58-70 % to be safe).
29. Eyes near the upper third line on mediums.

## Look
30. Bright daylight, saturated sky outdoors; clarity beats mood (mean brightness not too dark on a phone).
31. The hero is the only one in their signature piece and reads at thumbnail size against the crowd.
32. Original characters only: no Roblox logos, no copied cartoon designs, no real school or people.
