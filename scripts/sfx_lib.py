# Synthesized sound effects + cue placement + writer, adapted from the roblox-reels skill's mix.py.
# Used by the per-reel cue list audio/sfx.py (template/starter/audio/sfx.py):
#   import os, sys; sys.path.insert(0, os.path.expanduser('~/.claude/skills/town-reels/scripts')); from sfx_lib import *
#   T = Track(); W = T.W            # W(line, word) = frame of that word's start, from story/voice/words.json
#   T.from_cues()                  # stickers with an "sfx" + "sounds" from story/cues.json (the starter's way)
#   T.cue('pop 3 HRS', W(2, 3), pop(), 0.8) ... ; T.write()
# Rules: every cue sits on something VISIBLE (a sticker, a sign flip, an impact). The huss voice clips never go in here: they are a
# second voice and doubled the narrator; they live in the voice track (clip_huss.py). No SFX under the chant.
# Writes audio/sfx.wav (48 kHz stereo, exact video length from reel.json) and audio/cues.md (frame, time, event).
import json, os, re
import numpy as np, soundfile as sf
from scipy.signal import butter, lfilter
SR = 48000
r = np.random.default_rng(3)   # seeded: the same cue list gives the same file every run
t = lambda d: np.arange(int(d * SR)) / SR
def env(n, a=0.004, d=0.12):
    x = np.arange(n) / SR; return np.minimum(1, x / a) * np.exp(-x / d)
def pop():    # block pop: pitched blip with a fast downward chirp (stickers, sign flips)
    x = t(0.16); f = 900 * np.exp(-x * 9) + 380
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.002, 0.05)
def ding(p=1320):   # bell for numbers, checks, realisations
    x = t(0.6); return (np.sin(2*np.pi*p*x) + 0.4*np.sin(2*np.pi*p*2.01*x)) * env(len(x), 0.002, 0.18) * 0.6
def thump(p=70):    # impact (falls, slams); raise p for lighter hits
    x = t(0.45); f = p * (1 + 2 * np.exp(-x * 30)); return np.sin(2*np.pi*np.cumsum(f)/SR) * env(len(x), 0.002, 0.14) * 1.2
def buzz(d=0.7):    # engine putter (VROOM)
    x = t(d); n = r.standard_normal(len(x)); g = (np.sin(2*np.pi*22*x) > 0).astype(float) * 0.7 + 0.3
    b, a = butter(2, [80 / (SR/2), 900 / (SR/2)], 'band'); return lfilter(b, a, n) * g * 0.9 * np.minimum(1, x/0.03) * np.exp(-x/0.5)
def boing():        # confusion, comic bounce
    x = t(0.5); f = 220 + 160 * np.sin(2*np.pi*9*x) * np.exp(-x*5); return np.sin(2*np.pi*np.cumsum(f)/SR) * env(len(x), 0.003, 0.2) * 0.6
def saw(d=0.9):     # sawing / scraping
    x = t(d); n = r.standard_normal(len(x)); g = (np.sin(2*np.pi*5.5*x) > 0).astype(float) * 0.8 + 0.2
    b, a = butter(2, [1200 / (SR/2), 5000 / (SR/2)], 'band'); return lfilter(b, a, n) * g * 0.5 * np.minimum(1, x/0.02)
def whoosh(d=0.55): # noise swept up then down: spins, fast moves (the skill's "huss whooshes" were recorded voice, not whooshes)
    x = t(d); n = r.standard_normal(len(x)); out = np.zeros(len(x)); seg = 512
    for i in range(0, len(x), seg):
        c = 300 + 2500 * np.sin(np.pi * i / len(x)); b, a = butter(2, [c * 0.6 / (SR/2), c * 1.4 / (SR/2)], 'band')
        out[i:i+seg] = lfilter(b, a, n[i:i+seg])
    return out * np.sin(np.pi * x / d) ** 2 * 1.6

def sound(name):
    """'pop', 'ding:880', 'thump:55', 'buzz', 'boing', 'saw', 'whoosh' -> samples"""
    n, _, arg = name.partition(':')
    fn = {'pop': pop, 'ding': ding, 'thump': thump, 'buzz': buzz, 'boing': boing, 'saw': saw, 'whoosh': whoosh}.get(n)
    if fn is None: raise SystemExit(f'unknown sfx "{name}"')
    return fn(float(arg)) if arg else fn()

class Track:
    def __init__(self, reel='reel.json', words='story/voice/words.json'):
        rj = json.load(open(reel)); self.fps, self.total = rj['fps'], rj['frames']
        self.n = int(self.total / self.fps * SR); self.sfx = np.zeros((self.n, 2)); self.cues = []
        self.lines = {}
        for w in (json.load(open(words)) if os.path.exists(words) else []): self.lines.setdefault(w['line'], []).append(w)
    def W(self, l, i):
        if l not in self.lines: raise SystemExit(f'W({l}, {i}): words.json has no line {l} (lines are 0-based non-empty lines of script.txt)')
        if i >= len(self.lines[l]): raise SystemExit(f'W({l}, {i}): line {l} has only {len(self.lines[l])} words (0-based)')
        return round(self.lines[l][i]['s'] * self.fps)
    def H(self, i, j):
        hb = json.load(open('story/voice/huss_beats.json')).get('HUSS', []) if os.path.exists('story/voice/huss_beats.json') else []
        if i >= len(hb) or j >= len(hb[i]): raise SystemExit(f'H({i}, {j}): huss_beats.json has {len(hb)} chant triples; run clip_huss.py')
        return hb[i][j]
    def F(self, e):  # "W(9,0)+2", "H(1,0)-1", "HUSS[1][0]", or a number: the same syntax story.ts reads from story/cues.json
        if isinstance(e, (int, float)): return int(e)
        m = re.fullmatch(r'(?:W\((\d+),(\d+)\)|H\((\d+),(\d+)\)|HUSS\[(\d+)\]\[(\d+)\]|(-?\d+))([+-]\d+)?', e.replace(' ', ''))
        if not m: raise SystemExit(f'cue frame "{e}": use W(line,word)+-n, H(i,j)+-n or a number')
        g = m.groups()
        base = self.W(int(g[0]), int(g[1])) if g[0] else self.H(int(g[2]), int(g[3])) if g[2] else self.H(int(g[4]), int(g[5])) if g[4] else int(g[6])
        return base + (int(g[7]) if g[7] else 0)
    def from_cues(self, path='story/cues.json'):
        """stickers with an "sfx" and every entry of "sounds" in story/cues.json -> cues"""
        if not os.path.exists(path): return
        c = json.load(open(path))
        for x in c.get('stickers', []):
            if x.get('sfx'): self.cue(f"{x['sfx']} {x['t'][:20]}", self.F(x['at']), sound(x['sfx']), x.get('g', 0.8), x.get('lead', 0))
        for x in c.get('sounds', []):
            self.cue(x.get('name', x['sfx']), self.F(x['at']), sound(x['sfx']), x.get('g', 0.8), x.get('lead', 0))
    def cue(self, name, f, sig, g=1.0, lead=0):   # lead = frames early (whooshes start before the move)
        s = int((f - lead) / self.fps * SR)
        if sig.ndim == 1: sig = np.stack([sig, sig], 1)
        e = min(self.n, s + len(sig)); self.sfx[s:e] += sig[:e - s] * g
        self.cues.append((f - lead, name))
    def write(self, out='audio/sfx.wav', cues='audio/cues.md'):
        self.cues.sort()
        pk = np.abs(self.sfx).max(); self.sfx *= 0.5 / pk if pk > 0.5 else 1
        sf.write(out, self.sfx.astype(np.float32), SR)
        open(cues, 'w').write("frame  time    event\n" + "\n".join(f"{f:5d}  {f/self.fps:6.2f}s  {n}" for f, n in self.cues) + "\n")
        print(len(self.cues), 'cues; sfx peak', round(float(np.abs(self.sfx).max()), 3), '->', out, cues)
