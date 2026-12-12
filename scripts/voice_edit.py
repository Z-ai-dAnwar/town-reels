# Usage (run from the reel folder):
#   python voice_edit.py <raw_take> [out=story/voice/voice_t.wav] [--words story/voice/words_raw.json] [--script story/script.txt]
#        [--speed 1.8] [--pause "Except me"] [--pause-len 0.45] [--repeat-gap 0.3] [--spans 17.66-18.81,25.45-26.60] [--repeat-last]
# First run words.py on the RAW take into story/voice/words_raw.json; afterwards run words.py again on the edited voice.
#
# Edits made to the take:
#  1. Every chant line ("Huss. Huss. Huss.": a script line whose words are all "huss") is sped up (default 1.8x with atempo, so pitch
#     stays). 1.6 sounded too slow and 2.0 too fast.
#  2. Quiet (default 0.45 s) is inserted right before and right after the punchline phrase (default "Except me"). The comic pause is 0.3-0.6 s.
#  3. Back-to-back chant lines in the script that the take said only once (Fish merged them) are repeated: the sped-up chant, then
#     --repeat-gap of quiet, then the chant again. --repeat-last forces it for the last run.
# Cut points come from the audio, not from whisper: whisper's chant times are off by up to 0.2 s. Each chant span runs from the
# quiet valley before its first hit (snapped to where the hit starts rising) to the deepest quiet after its last hit; each pause
# goes in the deepest 10 ms frame between the phrase and its neighbour words. --spans overrides the chant detection by hand.
# ffmpeg traps : put -ss/-to BEFORE -i; cut each piece to its own file, then concat. One big filter_complex that
# writes several streams, or -ss after an atempo filter, grabs the wrong audio.
import argparse, json, os, re, subprocess, tempfile
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('raw'); ap.add_argument('out', nargs='?', default='story/voice/voice_t.wav')
ap.add_argument('--words', default='story/voice/words_raw.json'); ap.add_argument('--script', default='story/script.txt')
ap.add_argument('--speed', type=float, default=1.8)
ap.add_argument('--pause', action='append', default=None, help='phrase to frame with quiet; repeatable; "none" to skip')
ap.add_argument('--pause-len', type=float, default=0.45)
ap.add_argument('--repeat-gap', type=float, default=0.3)
ap.add_argument('--spans', default='', help='manual chant spans in raw-take seconds, e.g. 17.66-18.81,25.45-26.60')
ap.add_argument('--repeat-last', action='store_true', help='repeat the last chant span once even if the take has it twice')
ap.add_argument('--chant', default='huss', help='the chant word')
a = ap.parse_args()
pauses = ['Except me'] if a.pause is None else [p for p in a.pause if p.lower() != 'none']
SR, HOP = 48000, 480
tmp = tempfile.mkdtemp(prefix='voice_edit_')
ff = lambda *x: subprocess.run(['ffmpeg', '-y', '-v', 'error', *x], check=True)
src = os.path.join(tmp, 'raw48.wav')
ff('-i', a.raw, '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', src)       # exact sample seeking needs plain PCM
pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
END = len(pcm) / SR
db = 20 * np.log10(np.sqrt((pcm[:len(pcm) // HOP * HOP].reshape(-1, HOP).astype(float) ** 2).mean(1)) + 1e-9)  # 10 ms frames
fi = lambda t: int(np.clip(round(t * SR / HOP), 0, len(db) - 1))
ft = lambda i: i * HOP / SR
def valley(t0, t1):  # deepest 10 ms frame in [t0, t1]; snaps to the file end if the window runs past it
    if t1 >= END - 0.02: return END
    i0, i1 = fi(t0), fi(t1); return ft(i0 + int(np.argmin(db[i0:i1 + 1])))

words = json.load(open(a.words))
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
lines = {}
for i, w in enumerate(words): lines.setdefault(w['line'], []).append(i)
chant_lines = [l for l in sorted(lines) if all(norm(words[i]['w']) == a.chant for i in lines[l])]
runs = []
for l in chant_lines:
    if runs and runs[-1][-1] == l - 1: runs[-1].append(l)
    else: runs.append([l])

def hits(t0, t1):  # chant hit onsets: rising crossings of (local peak - 12 dB), at least 0.12 s apart
    i0, i1 = fi(t0), fi(t1); seg = db[i0:i1 + 1]; thr = seg.max() - 12; out = []
    for k in range(1, len(seg)):
        if seg[k] >= thr and seg[k - 1] < thr and (not out or ft(k) - out[-1] > 0.12): out.append(ft(k))
    return [i0 * HOP / SR + x for x in out]

spans = []  # (a, b, repeats)
if a.spans:
    for p in a.spans.split(','):
        x, y = map(float, p.split('-')); spans.append([x, y, 0])
    if a.repeat_last: spans[-1][2] = 1
else:
    for run in runs:
        first, last = lines[run[0]][0], lines[run[-1]][-1]
        prev_e = words[first - 1]['e'] if first > 0 else 0.0
        nxt_s = words[last + 1]['s'] if last + 1 < len(words) else END
        per = len(lines[run[0]])
        h = hits(max(0, prev_e - 0.05), min(END, nxt_s + 0.15))
        # the region can catch the first syllable of the next word: keep the hits the run needs
        if len(h) >= per * len(run): groups = [h[k * per:(k + 1) * per] for k in range(len(run))]; rep = 0
        elif len(h) >= per: groups = [h[:per]]; rep = len(run) - 1          # the take said the doubled chant once
        else: raise SystemExit(f'chant lines {run}: found {len(h)} hits, expected {per * len(run)}; pass --spans by hand')
        for g in groups:
            v = valley(max(0, g[0] - 0.25), g[0])                           # quiet before the first hit
            i = fi(v); thr = db[i] + 30
            while i < fi(g[0]) and db[i] <= thr: i += 1                      # start where the hit begins to rise
            later = [x for x in h if x > g[-1] + 0.05]
            b = valley(g[-1] + 0.1, later[0] if later else min(END, nxt_s + 0.15))
            spans.append([ft(i), b, 0])
        spans[-1][2] = rep or (1 if a.repeat_last and run is runs[-1] else 0)

inserts = []  # (t, seconds of quiet)
for ph in pauses:
    toks = [norm(t) for t in ph.split()]
    W = [norm(w['w']) for w in words]
    at = next((i for i in range(len(W) - len(toks) + 1) if W[i:i + len(toks)] == toks), None)
    if at is None: raise SystemExit(f'pause phrase "{ph}" not found in {a.words}')
    j = at + len(toks) - 1
    pe = words[at - 1]['e'] if at > 0 else 0.0
    ns = words[j + 1]['s'] if j + 1 < len(words) else END
    inserts += [(valley(pe - 0.1, words[at]['s'] + 0.05), a.pause_len), (valley(words[j]['e'] - 0.1, ns + 0.1), a.pause_len)]

# build the piece list on the raw timeline
pieces, cur = [], 0.0
events = sorted([(s[0], 'span', s) for s in spans] + [(t, 'quiet', d) for t, d in inserts], key=lambda e: e[0])
for t, kind, x in events:
    if kind == 'quiet':
        if t > cur: pieces.append(('cut', cur, t, 1.0)); cur = t
        pieces.append(('quiet', x))
    else:
        s0, s1, rep = x
        if s0 > cur: pieces.append(('cut', cur, s0, 1.0))
        pieces.append(('cut', s0, s1, a.speed))
        for _ in range(rep): pieces += [('quiet', a.repeat_gap), ('cut', s0, s1, a.speed)]
        cur = s1
if END - cur > 0.001: pieces.append(('cut', cur, END, 1.0))

files = []
for n, p in enumerate(pieces):
    f = os.path.join(tmp, f'p{n:03d}.wav'); files.append(f)
    if p[0] == 'quiet':
        ff('-f', 'lavfi', '-i', f'anullsrc=r={SR}:cl=mono', '-t', f'{p[1]:.4f}', '-c:a', 'pcm_s16le', f)
    else:
        _, s0, s1, sp = p
        ff('-ss', f'{s0:.4f}', '-to', f'{s1:.4f}', '-i', src, *(['-af', f'atempo={sp}'] if sp != 1 else []), '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_s16le', f)
lst = os.path.join(tmp, 'list.txt')
open(lst, 'w').write(''.join(f"file '{f}'\n" for f in files))
os.makedirs(os.path.dirname(a.out) or '.', exist_ok=True)
ff('-f', 'concat', '-safe', '0', '-i', lst, '-c:a', 'pcm_s16le', a.out)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.out], capture_output=True, text=True).stdout)
print('chant runs (script lines):', runs)
for s0, s1, rep in spans: print(f'chant span {s0:.2f}-{s1:.2f} s at {a.speed}x' + (f', repeated {rep}x after {a.repeat_gap} s quiet' if rep else ''))
for t, d in inserts: print(f'quiet {d:.2f} s inserted at {t:.2f} s')
print(f'raw {END:.3f} s -> {a.out} {dur:.3f} s ({len(pieces)} pieces). Now run words.py on {a.out}.')
