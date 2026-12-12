#!/usr/bin/env bash
# build.sh <reel>: render with the engine (keeps the voice), re-encode to final.mp4, check length vs voice, print dur/size/LUFS, write qa.jpg
set -uo pipefail
R=$(cd "$1" && pwd); N=$(basename "$R"); ENGINE=~/claude-animation-skills/skills/stick-figure/engine
export CHROME=/opt/pw-browsers/chromium
bash $ENGINE/make.sh "$R" > "$R/build.log" 2>&1 || { tail -5 "$R/build.log"; exit 1; }
cd "$R" && ffmpeg -v error -y -i "$N.mp4" -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart final.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 final.mp4); V=$(ffprobe -v error -show_entries format=duration -of csv=p=0 audio/vo.wav)
python3 -c "import sys; d,v=$D,$V; sys.exit(0 if d >= v-0.3 else 1)" || { echo "VIDEO SHORTER THAN VOICE: $D < $V"; exit 1; }
echo "dur $D size $(stat -c %s final.mp4) lufs $(ffmpeg -hide_banner -i final.mp4 -af ebur128 -f null - 2>&1 | grep -A1 Integrated | tail -1 | awk '{print $2}')"
ffmpeg -v error -y -i final.mp4 -vf "select='not(mod(n\,60))',scale=180:320,tile=9x2" -frames:v 1 qa.jpg
