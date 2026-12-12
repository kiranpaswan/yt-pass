# publish.py <reel> <name> <thumb time | image path> <meta.json>
# Caption-free frame -> thumbnails (vertical + 16:9), videos/<name>.mp4, uploads/<name>.md, README row, DESCRIPTIONS.md, commit + push + verify.
# meta: topic, format, title, desc, pin, playlist, related, [category], top1, top2, h1, h2, h3
import sys, os, json, shutil, subprocess as sp
R, name, tt, mp = sys.argv[1:5]; R = os.path.abspath(R); meta = json.load(open(mp))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
env = dict(os.environ, NODE_PATH=os.path.expanduser('~/claude-animation-skills/kit/node_modules'), CHROME='/opt/pw-browsers/chromium')
if os.path.isfile(tt): src = tt
else:
    w = open(f'{R}/web/words.js').read(); open(f'{R}/web/words.js', 'w').write('const WORDS=[];')
    try: sp.run(['node', os.path.expanduser('~/claude-animation-skills/skills/stick-figure/engine/tools/render.js'), 'stills', tt], cwd=R, env=env, check=True, capture_output=True)
    finally: open(f'{R}/web/words.js', 'w').write(w)
    src = next(os.path.join(R, 'stills', f) for f in os.listdir(os.path.join(R, 'stills')) if abs(float(f.split('_')[1].rsplit('.', 1)[0]) - float(tt)) < 1e-6)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
for c in [os.path.expanduser('~/claude-animation-skills/kit/fonts/Poppins-Bold.ttf'), os.path.join(R, 'web/fonts/Poppins-Bold.ttf')]:
    if os.path.exists(c): F = c; break
def dt(s, size, col, y, x='(w-text_w)/2', bw=12):
    s = s.replace('\\', '\\\\').replace("'", "’").replace(':', '\\:')
    return f"drawtext=fontfile='{F}':expansion=none:text='{s}':fontsize={size}:fontcolor={col}:borderw={bw}:bordercolor=black:x={x}:y={y}"
os.makedirs(f'{REPO}/thumbnails', exist_ok=True); os.makedirs(f'{REPO}/videos', exist_ok=True); os.makedirs(f'{REPO}/uploads', exist_ok=True)
v = ','.join([dt(meta['top1'], 120, '#ffe14d', 1560), dt(meta['top2'], 80, 'white', 1710)])
sp.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'scale=1080:1920,{v}', f'{REPO}/thumbnails/{name}_vertical.png'], check=True)
X = '640+(640-text_w)/2'
h = ','.join([dt(meta['h1'], 74, '#ffe14d', 190, X, 10), dt(meta['h2'], 74, 'white', 290, X, 10), dt(meta.get('h3', ''), 52, '#7fd3e0', 420, X, 8)])
sp.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', f"[0]scale=1280:2276,crop=1280:720:0:778,boxblur=20[bg];[0]scale=405:720[fg];[bg][fg]overlay=40:0,{h}", f'{REPO}/thumbnails/{name}_16x9.png'], check=True)
shutil.copy(f'{R}/final.mp4', f'{REPO}/videos/{name}.mp4')
dur = round(float(sp.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{R}/final.mp4'], capture_output=True, text=True).stdout))
cat = meta.get('category', 'Comedy')
md = f"""# Upload: {meta['topic']}

- **Video:** [videos/{name}.mp4](../videos/{name}.mp4) ({dur} s)
- **Thumbnail:** [vertical](../thumbnails/{name}_vertical.png) · [16:9](../thumbnails/{name}_16x9.png)
- **Format:** {meta['format']}

**Title**
```
{meta['title']}
```

**Description**
```
{meta['desc']}
```

**Pinned comment**
```
{meta['pin']}
```

**Playlist:** {meta['playlist']}

**Related video:** {meta['related']}

**Settings**
- Audience: No, it's not made for kids
- Altered or synthetic content: No (obvious cartoon)
- Category: {cat} · Language: English
- Publish: 18:00 to 21:00 German time (12:00 to 15:00 US Eastern)
"""
open(f'{REPO}/uploads/{name}.md', 'w').write(md)
fmt = meta['format'].replace(' (2D)', '').replace(' (3D)', '')
row = f"| [{name}.mp4](videos/{name}.mp4) | {fmt} | {meta['topic']} | {dur} s | [vertical](thumbnails/{name}_vertical.png) | [title + description](uploads/{name}.md) |"
rd = open(f'{REPO}/README.md').read().split('\n')
rd = [l for l in rd if f'[{name}.mp4]' not in l]
last = max(i for i, l in enumerate(rd) if l.startswith('| [') and '.mp4](videos/' in l)
rd.insert(last + 1, row); open(f'{REPO}/README.md', 'w').write('\n'.join(rd))
sp.run(['python3', 'tools/build_descriptions.py'], cwd=REPO, check=True)
msg = f"Add {meta['topic']}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01Uvs4qT2B8cYzFuHrPCbfLZ"
sp.run(['git', 'add', '-A'], cwd=REPO, check=True); sp.run(['git', 'commit', '-qm', msg], cwd=REPO, check=True)
for i in range(4):
    if sp.run(['git', 'push', '-q', 'origin', 'main'], cwd=REPO).returncode == 0: break
sp.run(['git', 'fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main'], cwd=REPO)
a = sp.run(['git', 'rev-parse', 'HEAD'], cwd=REPO, capture_output=True, text=True).stdout.strip(); b = sp.run(['git', 'rev-parse', 'origin/main'], cwd=REPO, capture_output=True, text=True).stdout.strip()
print('PUSHED' if a == b else 'NOT PUSHED', a[:7])
