#!/bin/bash
# Usage (run from the reel folder): bash ~/.claude/skills/town-reels/scripts/mix.sh      (MUSIC=path overrides the bed)
# audio/mix.wav = voice (story/voice/voice_cliphuss.wav) + SFX (audio/sfx.wav) + the music bed, the length of the video (reel.json).
# Music is optional and not included: use a track you have the right to use.
# Music ducking: (voice at -16 LUFS drives a 4:1 sidechain on music at -23 LUFS),
# plus a fade over the last 40 frames. Two-pass loudnorm to -14 LUFS (what Instagram expects), true peak -1.5.
set -e
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
read FPS FRAMES <<< "$(python3 -c 'import json;r=json.load(open("reel.json"));print(r["fps"],r["frames"])')"
DUR=$(echo "scale=4; $FRAMES/$FPS" | bc); FADE_AT=$(echo "scale=4; ($FRAMES-40)/$FPS" | bc); FADE=$(echo "scale=4; 40/$FPS" | bc)
V=story/voice/voice_cliphuss.wav; [ -f "$V" ] || { V=story/voice/voice_t.wav; echo "note: no voice_cliphuss.wav, mixing the narrator's own chant ($V)"; }
M="${MUSIC:-$SKILL/assets/music.mp3}"; X=audio/sfx.wav
if [ -f "$M" ]; then MIN=(-i "$M"); else echo "note: no music file (set MUSIC=path or add assets/music.mp3); mixing without music"; MIN=(-f lavfi -i anullsrc=r=48000:cl=stereo); fi
[ -f "$X" ] || { echo "missing $X: run python audio/sfx.py first"; exit 1; }
MNORM=""; [ -f "$M" ] && MNORM=",loudnorm=I=-23"
chain="[0:a]aresample=48000,apad=whole_dur=$DUR,loudnorm=I=-16,asplit=2[v][vsc];[1:a]aresample=48000,atrim=0:$DUR$MNORM[m];[m][vsc]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=300,afade=t=out:st=$FADE_AT:d=$FADE[mc];[2:a]volume=0.8[x];[v][mc][x]amix=inputs=3:normalize=0,atrim=0:$DUR"
js=$(ffmpeg -hide_banner -i "$V" "${MIN[@]}" -i "$X" -filter_complex "$chain,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
read mi mtp mlra mth off <<< "$(echo "$js" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["input_i"],d["input_tp"],d["input_lra"],d["input_thresh"],d["target_offset"])')"
ffmpeg -y -v error -i "$V" "${MIN[@]}" -i "$X" -filter_complex "$chain,loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$mi:measured_TP=$mtp:measured_LRA=$mlra:measured_thresh=$mth:offset=$off:linear=true,aresample=48000[out]" -map "[out]" -c:a pcm_s16le audio/mix.wav
echo -n "audio/mix.wav ($DUR s) "; ffmpeg -hide_banner -i audio/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tr -s ' ' | tr '\n' ' '; echo
