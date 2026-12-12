# Usage (run from the reel folder): python swap_clips.py <line>=<clip>[:quiet_after_s] ...
# Replaces the narrator's placeholder line (0-based non-empty line of script.txt) in story/voice/voice_t.wav with a clip.
# The spot is found from the audio between the neighbouring lines, not from whisper's word times (they can be zero length).
# The clip is peak-matched to the narrator with 10 ms fades. Run words.py again afterwards, then clip_huss.py.
import json, shutil, subprocess, sys
import numpy as np, soundfile as sf

if len(sys.argv) < 2: sys.exit('usage: swap_clips.py <line>=<clip>[:quiet_after_s] ...')
swaps = []
for arg in sys.argv[1:]:
    line, rest = arg.split('=', 1)
    clip, _, quiet = rest.partition(':')
    swaps.append((int(line), clip, float(quiet or 0)))
V = 'story/voice/voice_t.wav'; shutil.copy(V, 'story/voice/voice_t_before_clips.wav')
v, sr = sf.read(V); v = v if v.ndim == 1 else v.mean(1)
L = {}
for x in json.load(open('story/voice/words.json')): L.setdefault(x['line'], []).append(x)
hop = sr // 100
def db(x): n = len(x) // hop * hop; return 20 * np.log10(np.sqrt((x[:n].reshape(-1, hop) ** 2).mean(1)) + 1e-9)
def pk20(x): h = sr // 50; n = len(x) // h * h; return 20 * np.log10(np.sort(np.sqrt((x[:n].reshape(-1, h) ** 2).mean(1)))[-3:].mean())
pieces, cur = [], 0
for line, clip, post in sorted(swaps):
    if line not in L: sys.exit(f'line {line} is not in words.json')
    a = L[line - 1][-1]['e'] + 0.04 if line - 1 in L else 0.0
    b = L[line + 1][0]['s'] - 0.04 if line + 1 in L else len(v) / sr
    d = db(v[int(a * sr):int(b * sr)]); on = np.nonzero(d > d.max() - 30)[0]
    s = max(cur, int(a * sr) + on[0] * hop - int(0.02 * sr)); e = int(a * sr) + (on[-1] + 1) * hop + int(0.03 * sr)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', clip, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    c = np.frombuffer(raw, np.float32).astype(float)
    c *= 10 ** ((pk20(v[s:e]) - pk20(c)) / 20)
    f = int(0.01 * sr); c[:f] *= np.linspace(0, 1, f); c[-f:] *= np.linspace(1, 0, f)
    pieces += [v[cur:s], c, np.zeros(int(post * sr))]; cur = e
    print(f'line {line}: narrator {s / sr:.2f}-{e / sr:.2f} s -> {clip} ({len(c) / sr:.2f} s)')
pieces.append(v[cur:]); out = np.concatenate(pieces)
pk = np.abs(out).max(); out = out * (0.97 / pk) if pk > 0.97 else out
sf.write(V, out, sr); print('wrote', V, f'{len(out) / sr:.2f} s. Now run words.py.')
