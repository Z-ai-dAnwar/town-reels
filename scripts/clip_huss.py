# Usage (run from the reel folder): python clip_huss.py [voice=story/voice/voice_t.wav] [out=story/voice/voice_cliphuss.wav]
#        [--words story/voice/words.json] [--fps from reel.json] [--set-frames]
# Optional recorded chant clips: put your own assets/huss-single.wav (one 'huss huss huss') and, if you like,
# assets/huss-double.wav (two in a row) and they replace the narrator's chant. Without them the narrator's chant is kept.
# No clips are included in this repo. The clip blending (onset alignment, noise gate, EQ, peak matching) was tuned on one recording.
# Also measures the chant beat frames as heard in the output and writes story/voice/huss_beats.json {"HUSS": [[b0,b1,b2], ...], "clips": ...}:
# one triple per chant line, in script order. story.ts reads it (H(i, j)), so chant cuts land on these onsets without pasting.
# --set-frames writes reel.json frames = ceil(output seconds * fps) + 27 (0.9 s hold after the last beat); the clips can make the
# voice longer than voice_t.wav, so set the length here, after this step, not before.
import argparse, json, os, re, subprocess
import numpy as np, soundfile as sf

ap = argparse.ArgumentParser()
ap.add_argument('voice', nargs='?', default='story/voice/voice_t.wav')
ap.add_argument('out', nargs='?', default='story/voice/voice_cliphuss.wav')
ap.add_argument('--words', default='story/voice/words.json')
ap.add_argument('--fps', type=float, default=None)
ap.add_argument('--chant', default='huss')
ap.add_argument('--set-frames', action='store_true', help='write reel.json frames from the output length')
a = ap.parse_args()
FPS = a.fps or (json.load(open('reel.json'))['fps'] if os.path.exists('reel.json') else 30)
SR, HOP = 48000, 480
ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')

def ld(p, af=None):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR)] + (['-af', af] if af else []) + ['-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)
def fdb(x, hop=HOP): return 20 * np.log10(np.sqrt((x[:len(x) // hop * hop].reshape(-1, hop) ** 2).mean(1)) + 1e-9)
def onset(c):  # first hit AFTER the first quiet gap (huss-huss-huss.mp3 opens on a cut-off tail of an earlier huss)
    db = fdb(c); pk = db.max(); gap = int(np.argmax(db < pk - 20))
    return (gap + int(np.argmax(db[gap:] > pk - 8))) * HOP
def hits(c):   # hit onsets inside a clip: rising crossings of (peak - 12 dB), at least 0.12 s apart
    db = fdb(c); thr = db.max() - 12; out = []
    for k in range(1, len(db)):
        if db[k] >= thr and db[k - 1] < thr and (not out or (k * HOP - out[-1]) / SR > 0.12): out.append(k * HOP)
    return out
def pk20(x): h = 960; return 20 * np.log10(np.sort(np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)))[-3:].mean())

v, vsr = sf.read(a.voice); assert vsr == SR, f'{a.voice} must be 48 kHz (voice_edit.py writes that), got {vsr}'
mono = v.ndim == 1; vm = v if mono else v.mean(1)
w = json.load(open(a.words))
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
byline = {}
for x in w: byline.setdefault(x['line'], []).append(x)
chant = [l for l in sorted(byline) if all(norm(x['w']) == a.chant for x in byline[l])]
runs = []
for l in chant:
    if runs and runs[-1][-1] == l - 1: runs[-1].append(l)
    else: runs.append([l])
CLIPS = {k: os.path.join(ASSETS, f'huss-{k}.wav') for k in ('single', 'double')}   # optional: your own recordings
have = {k for k, p in CLIPS.items() if os.path.exists(p)}
plan = []  # (first line, last line, clip kind)
for run in runs:
    i = 0
    while i < len(run):
        if i + 1 < len(run) and 'double' in have: plan.append((run[i], run[i + 1], 'double')); i += 2
        else: plan.append((run[i], run[i], 'single')); i += 1
print('chant lines', chant, '-> plan', [(p[0], p[1], p[2]) for p in plan])

# warm up + gate the clips so they do not sound pasted in
BLEND = 'bass=g=7:f=220:w=0.8,treble=g=-4:f=4500,agate=threshold=0.09:ratio=9:range=0.01:attack=1:release=60'
clips = {k: ld(CLIPS[k], BLEND) for k in have}
if 'single' not in have:   # no recordings: keep the narrator's own chant, take the beat frames from the word times
    plan_keep, plan = plan, []
else: plan_keep = []
out = v.copy(); beats = []
for l0, l1, kind in plan:
    clip = clips[kind]
    s0 = byline[l0][0]['s']
    m = vm[int((s0 - 0.2) * SR):int((s0 + 0.1) * SR)]               # real onset: words.json starts ~70 ms late on the chant
    d = fdb(m); s0 = s0 - 0.2 + int(np.argmax(d > d.max() - 12)) * HOP / SR
    e0 = byline[l1][-1]['e']
    final = l1 == max(byline)                                        # the reel ends on this chant: mute to the end of the voice
    lo, hi = int((s0 - 0.05) * SR), (len(v) if final else min(len(v), int((e0 + 0.08) * SR)))
    seg = vm[lo:hi]
    on = onset(clip); pre = int(0.06 * SR)                           # keep 60 ms before the first hit, fade it in
    c = clip[max(0, on - pre):].copy(); c[:pre] *= np.linspace(0, 1, pre)
    cdb = fdb(c)
    last = np.nonzero(cdb[:-int(0.15 * SR // HOP)] > cdb.max() - 8)[0][-1] * HOP   # last hit, ignoring the cut-off final 0.15 s
    c = c[:last + int(0.25 * SR)]; fo = int(0.06 * SR); c[-fo:] *= np.linspace(1, 0, fo)
    c *= 10 ** ((pk20(seg) - pk20(c)) / 20)                          # match the loudest 20 ms frames (the hits), not the average
    f = int(0.01 * SR); env = np.ones(hi - lo); env[:f] = np.linspace(1, 0, f); env[-f:] = np.linspace(0, 1, f); env[f:-f] = 0
    out[lo:hi] = (out[lo:hi].T * env).T                              # mute the narrator's chant (10 ms fades)
    st = int(s0 * SR) - pre; e = st + len(c)
    if e > len(out): out = np.concatenate([out, np.zeros((e - len(out),) + out.shape[1:])])
    if mono: out[st:e] += c[:e - st]
    else: out[st:e] += c[:e - st, None]
    if final: out = out[:e]                                           # whisper's last chant word can end early (seen:
                                                                      # 0.5 s of narrator huss was left after the clip): cut after the clip
    hb = [round((st + h) / SR * FPS) for h in hits(c)]
    want = 3 * (l1 - l0 + 1)
    if len(hb) != want: print(f'WARNING lines {l0}-{l1}: found {len(hb)} beats in the clip, expected {want}; check huss_beats.json against the envelope before cutting on it')
    beats.append({'lines': [l0, l1] if l1 != l0 else [l0], 'frames': hb})
    print(f'lines {l0}-{l1} ({kind}): narrator onset {s0:.3f} s; clip onset {on / SR:.2f} s in clip; muted {lo / SR:.2f}-{hi / SR:.2f} s, '
          f'clip at {st / SR:.2f} s, {len(c) / SR:.2f} s long; beat frames {hb}')
for l0, l1, _ in plan_keep:
    beats.append({'lines': [l0], 'frames': [round(x['s'] * FPS) for x in byline[l0]]})
    print(f'line {l0}: narrator chant kept; beat frames {beats[-1]["frames"]}')
pk = np.abs(out).max(); print('peak', round(pk, 3))
if pk > 0.99: out *= 0.99 / pk
sf.write(a.out, out, SR)
flat = []
for b in beats:  # one triple per chant line; a double clip gives 6 beats = 2 lines
    fr = b['frames']; flat += [fr[k:k + 3] for k in range(0, len(fr), 3)]
json.dump({'HUSS': flat, 'clips': beats}, open(os.path.join(os.path.dirname(a.out) or '.', 'huss_beats.json'), 'w'), indent=1)
print('wrote', a.out, 'and huss_beats.json; HUSS =', json.dumps(flat).replace(' ', ''))
import math
need = math.ceil(len(out) / SR * FPS) + 27
if a.set_frames and os.path.exists('reel.json'):
    rj = json.load(open('reel.json')); old_f = rj['frames']; rj['frames'] = need
    open('reel.json', 'w').write(json.dumps(rj) + '\n'); print(f'reel.json frames {old_f} -> {need} ({len(out) / SR:.2f} s voice + 0.9 s hold)')
else: print(f'reel.json frames should be {need} ({len(out) / SR:.2f} s voice + 0.9 s hold); --set-frames writes it')
print('Not heard by anyone here: check levels and these onsets against the cut frames, then listen to it yourself.')
