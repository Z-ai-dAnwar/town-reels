# Usage (run from the reel folder, with the reels venv python):
#   python words.py [audio=story/voice/voice_t.wav] [out=story/voice/words.json] [--script story/script.txt] [--prompt "Priya, scoreboard."]
# Word timings with faster-whisper, aligned to the script's own spelling (one phrase per line in script.txt).
# Writes [{"w", "line", "s", "e"}]. When out is the default story/voice/words.json and src/hat/ exists, it also copies it to
# src/hat/words.json (story.ts reads that copy; a stale copy makes every cut drift).
# Reports: unmatched script words ("miss": whisper heard nothing there, time is guessed) and spread words ("approx": whisper heard
# different words, times spread evenly). Both must be 0 for a take you build on; else fix the script or regenerate the take.
import argparse, difflib, json, os, re, shutil, subprocess
import numpy as np
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument('audio', nargs='?', default='story/voice/voice_t.wav')
ap.add_argument('out', nargs='?', default='story/voice/words.json')
ap.add_argument('--script', default='story/script.txt')
ap.add_argument('--prompt', default='', help='names and odd words whisper should expect, e.g. "Priya, scoreboard."')
ap.add_argument('--model', default='small.en')
a = ap.parse_args()

# decode with ffmpeg and pass samples: the installed PyAV version breaks faster-whisper's own file reader
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.audio, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(raw, np.float32).copy()
m = WhisperModel(a.model, device='cpu', compute_type='int8')
segs, _ = m.transcribe(audio, word_timestamps=True, initial_prompt=a.prompt or None)
hw = []
for s in segs:
    for w in s.words:
        if hw and w.word.strip().startswith('-'):  # whisper splits "Forty-five" into "Forty" + "-five": join them back
            p = hw[-1]; hw[-1] = type('Wd', (), {'word': p.word + w.word.strip(), 'start': p.start, 'end': w.end})
        else: hw.append(w)

lines = [l.strip() for l in open(a.script) if l.strip()]
sw = [(t, li) for li, l in enumerate(lines) for t in l.split()]
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
A = [norm(w) for w, _ in sw]; B = [norm(w.word) for w in hw]
sm = difflib.SequenceMatcher(a=A, b=B, autojunk=False)
times = [None] * len(A); kind = ['miss'] * len(A)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == 'equal' or (tag == 'replace' and i2 - i1 == j2 - j1):
        for k in range(i2 - i1):
            times[i1 + k] = (hw[j1 + k].start, hw[j1 + k].end); kind[i1 + k] = 'ok' if tag == 'equal' else 'subst'
    elif tag == 'replace':  # different word counts: spread the script words over what whisper heard
        s, e = hw[j1].start, hw[j2 - 1].end; n = i2 - i1
        for k in range(n):
            times[i1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n); kind[i1 + k] = 'approx'
miss = [i for i, k in enumerate(kind) if k == 'miss']
for i, t in enumerate(times):  # fill gaps after the count (the old script counted after filling, so it always said 0)
    if t is None:
        p = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
        q = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), p + 0.3)
        times[i] = (p, min(q, p + 0.3))
out = [{'w': w, 'line': li, 's': round(t[0], 3), 'e': round(t[1], 3)} for (w, li), t in zip(sw, times)]
os.makedirs(os.path.dirname(a.out) or '.', exist_ok=True)
json.dump(out, open(a.out, 'w'), indent=0)

for li in range(len(lines)):
    ws = [o for o in out if o['line'] == li]
    print(f"{li:2d} {ws[0]['s']:6.2f}-{ws[-1]['e']:6.2f} {lines[li]}")
print('whisper:', ' '.join(w.word.strip() for w in hw))
gaps = [(out[i + 1]['s'] - out[i]['e'], out[i]['e']) for i in range(len(out) - 1)]
g, at = max(gaps) if gaps else (0, 0)
dur = out[-1]['e'] - out[0]['s'] if out else 1
print(f"words {len(out)}; {len(out) / dur:.2f} words/s; longest pause {g:.2f} s at {at:.2f} s")
print('subst', sum(k == 'subst' for k in kind), '(same count, other spelling: timing kept)')
print('approx', sum(k == 'approx' for k in kind), [sw[i][0] for i, k in enumerate(kind) if k == 'approx'][:20])
print('miss', len(miss), [f"{sw[i][0]}@line{sw[i][1]}" for i in miss][:20])
print('wrote', a.out)
if os.path.normpath(a.out) == os.path.normpath('story/voice/words.json') and os.path.isdir('src/hat'):
    shutil.copy(a.out, 'src/hat/words.json'); print('copied to src/hat/words.json')
