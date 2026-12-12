#!/bin/bash
# Usage: bash sheet.sh <out.jpg> <cols> <files...>
#   e.g. bash ~/.claude/skills/town-reels/scripts/sheet.sh out/sheet.jpg 4 out/stills/s-*.jpg
# Contact sheet of stills, 300 px per tile, file name (frame number) burned into each tile. Keep sheets about 1200-1400 px wide:
# looked-at pictures are the biggest token cost. Labels need ffmpeg's drawtext; Homebrew's ffmpeg 8.1 here has none, so the sheet
# is then unlabelled and the tiles run in the order of the file list (left to right, top to bottom).
set -e
out=$1; cols=$2; shift 2
FONT="/System/Library/Fonts/Supplemental/Arial Bold.ttf"
n=$#; args=(); i=0; filt=""
lab_ok=0; ffmpeg -hide_banner -filters 2>/dev/null | grep -q ' drawtext ' && lab_ok=1
for f in "$@"; do
  lab=$(basename "$f" .jpg)
  dt=""; [ $lab_ok = 1 ] && dt=",drawtext=fontfile='$FONT':text='$lab':x=6:y=6:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6"
  args+=(-i "$f"); filt+="[$i:v]scale=300:533$dt[v$i];"; i=$((i+1))
done
lay=""; for ((j=0;j<n;j++)); do lay+="$(( (j%cols)*300 ))_$(( (j/cols)*533 ))|"; done
ins=""; for ((j=0;j<n;j++)); do ins+="[v$j]"; done
if [ "$n" -eq 1 ]; then ffmpeg -y -v error "${args[@]}" -filter_complex "${filt%;}" -map "[v0]" -frames:v 1 -q:v 3 "$out"
else ffmpeg -y -v error "${args[@]}" -filter_complex "${filt}${ins}xstack=inputs=$n:layout=${lay%|}:fill=black" -frames:v 1 -q:v 3 "$out"; fi
echo "wrote $out ($n stills)"
