# reelkit: how the daily Shorts are built

Survives container resets (lives in the repo). Needs `~/claude-animation-skills` (clone github.com/artemnovitckii/claude-animation-skills, then `bash kit/setup.sh --voice`).

1. `bash newreel.sh <dir>` (copies the engine template + kit.js characters, captions at y 1640)
2. write `<dir>/lines.json` ([speaker, text, optional pause]) and `captions.json`, then `bash voice.sh <dir> '{"N": ["am_michael", 1.1]}'`
3. write `<dir>/web/shots.js` (one literal `SHOTS.push` per shot), `bash stills.sh <dir> 1,5,9` and check `sheet.jpg`
4. write `<dir>/cues.py` (SFX, then `#MUSIC`, then music), `python3 setaudio.py <dir> <dir>/cues.py`, `bash build.sh <dir>`
5. `python3 publish.py <dir> <name> <thumb time> <meta.json>` (thumbnails, upload file, README row, DESCRIPTIONS, push)

3D videos: start from `sources/lights3d` (render.mjs, GL=swiftshader, 4 parallel ranges).
