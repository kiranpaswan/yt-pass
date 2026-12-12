#!/usr/bin/env bash
# stills.sh <reel> <comma times> [cols]  -> <reel>/sheet.jpg
set -uo pipefail
cd "$1"; export NODE_PATH=~/claude-animation-skills/kit/node_modules CHROME=/opt/pw-browsers/chromium
rm -rf stills; node ~/claude-animation-skills/skills/stick-figure/engine/tools/render.js stills "$2" 2>&1 | grep -i "err" | head -5
cd stills; i=0; for f in $(ls | sort -t_ -k2 -g); do ffmpeg -v error -y -i $f -vf scale=240:427 ../tile_$(printf %02d $i).png; i=$((i+1)); done
cd .. && ffmpeg -v error -y -framerate 1 -i tile_%02d.png -vf tile=${3:-5}x2 -frames:v 1 sheet.jpg && rm tile_*.png
