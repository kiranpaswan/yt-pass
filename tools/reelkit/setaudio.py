# setaudio.py <reel> <cues.py>: write <reel>/audio.py = engine template helpers + extra SFX + our cues (SFX part, then '#MUSIC' part)
import sys, os
R, cues = sys.argv[1], open(sys.argv[2]).read()
T = open(os.path.expanduser('~/claude-animation-skills/skills/stick-figure/engine/template/audio.py')).read()
sfx_cues, mus_cues = cues.split('#MUSIC') if '#MUSIC' in cues else (cues, '')
extra = '''
def zap(f0=900, dur=.3):
    n = int(dur * SR); t = T(n); f = f0 * np.exp(-t * 6); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) * .6
def splash(dur=.6):
    n = int(dur * SR); t = T(n); return bp(rng.standard_normal(n), 400, 4000) * np.exp(-t * 6) * .7
def crowd_cheer(dur=1.5):
    n = int(dur * SR); t = T(n); x = bp(rng.standard_normal(n), 300, 3000) * (.6 + .4 * np.sin(2 * np.pi * 3 * t)); return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .4) * .5
def bell(): return clang(880, 1.2) * .6
def crack():
    n = int(.25 * SR); t = T(n); return hp(rng.standard_normal(n), 1200) * np.exp(-t * 30) * .9
def stampfx():
    out = np.zeros(int(.3 * SR)); place(out, thud(90, .2, .9), 0); place(out, crack(), 0, .4); return out
def ding_up():
    out = np.zeros(int(.7 * SR)); place(out, chime(1046, .5), 0); place(out, chime(1568, .6), .1); return out
def ding_down():
    out = np.zeros(int(.8 * SR)); place(out, chime(784, .5), 0); place(out, chime(523, .7), .14); return out
'''
a = T.index('sfx = np.zeros(N)'); b = T.index('# ---------------- music'); c = T.index('# 0-12.45 sunny deck'); d = T.index('music = lp(music, 6000)')
out = T[:a] + extra + 'sfx = np.zeros(N)\n' + sfx_cues + '\n' + T[b:c] + mus_cues + '\n' + T[d:]
open(os.path.join(R, 'audio.py'), 'w').write(out); print('audio.py written')
