# Usage (run from the reel folder):
#   python3 shots.py                      list shots (start, end, frames, seconds, name, set) and check the cutting rules
#   python3 shots.py --stills PLAZA       comma-joined frames a+4 of every shot in that set, for stills.mjs
#   python3 shots.py --json out/shots.json   shot list for short_qa.py, so its POPS list shows only unplanned jumps
# Reads src/hat/story.ts. Format limits: each shot must be ONE literal line starting `S(<start>, "name", "SET",`; the start may
# use W(line, word), H(i, j), HUSS[i][j], FPS, TOTAL and numbers (anything else is reported and skipped). HUSS comes from a literal
# `const HUSS = [...]` in story.ts if there is one (if you paste one), else from story/voice/huss_beats.json (the default).
# Checks: ORDER (a shot starts after the next one: a word anchor points at the wrong line), LONG (over 2 s; the opener may run
# 3.2 s; one breath before the climax may pass), and the chant rule (each chant shot starts at H(i, j) - 1).
import argparse, json, os, re
ap = argparse.ArgumentParser()
ap.add_argument('--stills', metavar='SET'); ap.add_argument('--json', metavar='OUT')
a = ap.parse_args()
reel = json.load(open('reel.json')); FPS, TOTAL = reel['fps'], reel['frames']
w = json.load(open('src/hat/words.json')); L = {}
for x in w: L.setdefault(x['line'], []).append(x)
def W(l, i):
    if l not in L or i >= len(L[l]): raise ValueError(f'W({l}, {i}) does not exist (0-based line/word)')
    return round(L[l][i]['s'] * FPS)
src = open('src/hat/story.ts').read()
m = re.search(r'const HUSS\s*=\s*(\[[\s\S]*?\]);', src)
if m: HUSS = json.loads(m.group(1))
elif os.path.exists('story/voice/huss_beats.json'): HUSS = json.load(open('story/voice/huss_beats.json')).get('HUSS', [])
else: HUSS = []
def H(i, j): return HUSS[i][j]
shots = []
for m in re.finditer(r'^\s*S\((.+?), "([^"]+)", "(\w+)"', src, re.M):
    try: shots.append((eval(m.group(1), {'W': W, 'H': H, 'HUSS': HUSS, 'FPS': FPS, 'TOTAL': TOTAL}), m.group(2), m.group(3), m.group(1)))
    except Exception as e: print('could not evaluate start of', m.group(2), ':', e)
order = [s[0] for s in shots]
bad_order = [shots[i][1] for i in range(len(shots) - 1) if order[i] > order[i + 1]]
shots.sort(key=lambda s: s[0])
out = [(sa, shots[i + 1][0] if i + 1 < len(shots) else TOTAL, n, st, ex) for i, (sa, n, st, ex) in enumerate(shots)]

if a.stills:
    print(','.join(str(sa + 4) for sa, b, n, st, ex in out if st == a.stills)); raise SystemExit
if a.json:
    planned = []
    def F(e):  # same syntax as story.ts F(): "W(9,0)+2", "H(1,0)-1", "HUSS[1][0]", or a number
        if isinstance(e, (int, float)): return int(e)
        m2 = re.fullmatch(r'(?:W\((\d+),(\d+)\)|H\((\d+),(\d+)\)|HUSS\[(\d+)\]\[(\d+)\]|(-?\d+))([+-]\d+)?', e.replace(' ', ''))
        g = m2.groups()
        base = W(int(g[0]), int(g[1])) if g[0] else H(int(g[2]), int(g[3])) if g[2] else H(int(g[4]), int(g[5])) if g[4] else int(g[6])
        return base + (int(g[7]) if g[7] else 0)
    if os.path.exists('story/cues.json'):  # sticker pops and sign flips also jump the picture
        c = json.load(open('story/cues.json'))
        planned = [[F(x['at']), F(x['at']) + 6] for x in c.get('stickers', []) + c.get('sounds', [])]
    os.makedirs(os.path.dirname(a.json) or '.', exist_ok=True)
    json.dump({'shots': [{'id': i, 'a': sa, 'b': b, 'name': n} for i, (sa, b, n, st, ex) in enumerate(out)], 'planned': planned}, open(a.json, 'w'), indent=0)
    print('wrote', a.json, len(out), 'shots', len(planned), 'planned events'); raise SystemExit

for sa, b, n, st, ex in out: print(sa, b, b - sa, round((b - sa) / FPS, 2), n, st)
lens = [b - sa for sa, b, *_ in out]
print('shots', len(out), 'mean s', round(sum(lens) / len(lens) / FPS, 2), 'max s', round(max(lens) / FPS, 2))
for n in bad_order: print(f'ORDER: {n} starts after the shot written below it (wrong word anchor?)')
for i, (sa, b, n, st, ex) in enumerate(out):
    lim = 3.2 if i == 0 else 2.0
    if (b - sa) / FPS > lim: print(f'LONG: {n} {(b - sa) / FPS:.2f} s (limit {lim} s; one breath before the climax may pass)')
    if re.search(r'\d{3,}', re.sub(r'(W|H)\(\d+,\s*\d+\)|HUSS\[\d+\]\[\d+\]', '', ex)): print(f'LITERAL: {n} starts at a literal frame ({ex}); anchor it to W() or H()')
chant_starts = {sa for sa, *_ in out}
for i, t in enumerate(HUSS):
    for j, f in enumerate(t):
        if f - 1 not in chant_starts: print(f'CHANT: no shot starts at H({i}, {j}) - 1 = {f - 1} (one S() per beat)')
