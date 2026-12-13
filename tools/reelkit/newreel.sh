#!/usr/bin/env bash
# newreel.sh <dir>: fresh stick-figure reel from the engine template + our patches (captions low, keep . : / % ' -, lip-sync helpers, kit.js characters)
set -euo pipefail
K=$(cd "$(dirname "$0")" && pwd); ENGINE=~/claude-animation-skills/skills/stick-figure/engine
R="$1"; rm -rf "$R"; cp -r $ENGINE/template "$R"; rm -f "$R"/audio/*
cp $K/kit.js "$R/web/kit.js"
python3 - "$R/web" <<'PY'
import sys,re
d=sys.argv[1]
m=open(d+'/main.js').read()
m=m.replace("ctx.translate(540, 1345)","ctx.translate(540, 1640)")
m='\n'.join(("const capText = s => s.toLowerCase().replace(/[\\u2013\\u2014]/g, ' ').replace(/[^\\p{L}\\p{N}%.:\\/\\-' ]/gu, '').replace(/ - /g, ' ').replace(/\\.(?!\\d)/g, '').replace(/\\s+/g, ' ').trim();" if l.startswith('const capText') else l) for l in m.split('\n'))
open(d+'/main.js','w').write(m)
h=open(d+'/index.html').read()
h=h.replace('<script src="env.js"></script>','<script src="env.js"></script><script src="amp.js"></script><script src="talk.js"></script><script src="kit.js"></script>')
open(d+'/index.html','w').write(h)
open(d+'/amp.js','w').write('const AMP_RATE=60;const AMP=[];'); open(d+'/talk.js','w').write('const TALK={};')
PY
echo "$R"
