# Multi-voice Kokoro VO. Run inside a reel folder that has lines.json: [[speaker, text, optional_pause_s], ...]
#   python tts_multi.py '{"N": ["am_michael", 1.1], "W": ["af_nova", 1.05]}'
# Writes script.json, audio/vo_multi.wav, audio/lines.json (with who/start/dur per line).
import json, sys, os, shutil, tempfile, numpy as np, soundfile as sf
KIT = os.path.expanduser('~/claude-animation-skills/kit')
from kokoro_onnx import Kokoro, EspeakConfig
import espeakng_loader
data = espeakng_loader.get_data_path()
if len(data) > 100:
    short = os.path.join(tempfile.gettempdir(), "kokoro-espeak-ng-data")
    if not os.path.exists(os.path.join(short, "phontab")):
        shutil.rmtree(short, ignore_errors=True); shutil.copytree(data, short)
    data = short
k = Kokoro(os.path.join(KIT, "models/kokoro-v1.0.onnx"), os.path.join(KIT, "models/voices-v1.0.bin"), espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=data))
V = json.loads(sys.argv[1]); L = json.load(open('lines.json'))
json.dump([l[1] for l in L], open('script.json', 'w'), indent=1)
os.makedirs('audio', exist_ok=True)
out, t, meta, sr = [], 0.0, [], 24000
for i, l in enumerate(L):
    who, line = l[0], l[1]; extra = l[2] if len(l) > 2 else 0
    voice, speed = V[who]
    s, sr = k.create(line, voice=voice, speed=speed, lang="en-us")
    a = np.abs(s); idx = np.where(a > .01)[0]; s = s[max(0, idx[0] - int(.02 * sr)): idx[-1] + int(.05 * sr)]
    meta.append({"i": i, "who": who, "text": line, "start": round(t, 3), "dur": round(len(s) / sr, 3)})
    out.append(s); gap = .14 + (.12 if i == 0 or line.rstrip().endswith(('?', '!')) else 0) + extra
    out.append(np.zeros(int(gap * sr), dtype=s.dtype)); t += len(s) / sr + gap
vo = np.concatenate(out); sf.write('audio/vo_multi.wav', vo, sr); json.dump(meta, open('audio/lines.json', 'w'), indent=1)
print(f"total {len(vo)/sr:.2f}")
