#!/usr/bin/env bash
# voice.sh <reel> '<voices json>'  -> audio/vo.wav, word timings, web/amp.js (lip sync), web/talk.js (speaker spans), prints timings
set -euo pipefail
K=$(cd "$(dirname "$0")" && pwd); ENGINE=~/claude-animation-skills/skills/stick-figure/engine; PY=~/claude-animation-skills/kit/.venv/bin/python
cd "$1"; rm -f audio/words_ref.json audio/warp.json; [ -f captions.json ] || echo '{}' > captions.json
$PY $K/tts_multi.py "$2" | tail -1
ffmpeg -v error -y -i audio/vo_multi.wav -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse" audio/vo.wav
$PY $ENGINE/tools/align.py audio/vo.wav | head -1
$PY - <<'PY'
import soundfile as sf, numpy as np, json
a,sr=sf.read('audio/vo.wav'); a=a.mean(1) if a.ndim>1 else a
hop=sr//60; n=len(a)//hop
r=np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)) for i in range(n)]); r=np.clip(r/np.percentile(r,95),0,1)
o=np.zeros_like(r); v=0
for i,x in enumerate(r): v=v+(x-v)*(.7 if x>v else .35); o[i]=v
open('web/amp.js','w').write('const AMP_RATE=60;const AMP='+json.dumps([round(float(x),2) for x in o])+';')
W=json.load(open('audio/words_new.json')); L=json.load(open('audio/lines.json'))
spans={}
for li,l in enumerate(L):
    ws=[w for w in W if w['line']==li]
    if ws: spans.setdefault(l['who'],[]).append([round(ws[0]['s']-.05,2),round(ws[-1]['e']+.15,2)])
open('web/talk.js','w').write('const TALK='+json.dumps(spans)+';')
cur=-1
for w in W:
    if w['line']!=cur: cur=w['line']; print(); print(cur, '['+L[cur]['who']+']:', end=' ')
    print(f"{w['w']}@{w['s']:.2f}", end=' ')
print()
PY
