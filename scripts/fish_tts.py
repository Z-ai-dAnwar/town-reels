"""Usage (run from the reel folder): python fish_tts.py <script.txt> <out.mp3> [voice_id] [model] [--takes N]
Fish Audio text-to-speech, the whole script as ONE take (lines joined with spaces). --takes 3 writes out_1.mp3, out_2.mp3, out_3.mp3
so you can pick. Default voice: a community voice on fish.audio named "In this town Roblox"; a faster one is "roblox rant"
(5355e61fa47849b4bac5a3417837eb58). See references/voice.md before any commercial use.
Default model: env FISH_MODEL, else s3-pro-free (the free model in Fish's docs).
Key: env FISH_API_KEY, else FISH_API_KEY=... in $REELS_DIR/.env (REELS_DIR defaults to ~/reels). Never printed."""
import json, os, pathlib, sys, urllib.error, urllib.request

import argparse
ap = argparse.ArgumentParser(usage=__doc__)
ap.add_argument('script'); ap.add_argument('out'); ap.add_argument('voice', nargs='?', default='6eb2ba32c27f4b7fbe149036cc973097')
ap.add_argument('model', nargs='?', default=os.environ.get('FISH_MODEL', 's3-pro-free')); ap.add_argument('--takes', type=int, default=1)
a = ap.parse_args()
key = os.environ.get('FISH_API_KEY')
if not key:
    env = pathlib.Path(os.environ.get('REELS_DIR', str(pathlib.Path.home() / 'reels'))).expanduser() / '.env'
    if env.exists(): key = next((l.split('=', 1)[1].strip() for l in open(env) if l.startswith('FISH_API_KEY=')), None)
if not key: sys.exit('no FISH_API_KEY (env or $REELS_DIR/.env); get one at https://fish.audio/app/developers/get-started/ (see README); never paste it into a chat')
text = ' '.join(l.strip() for l in open(a.script) if l.strip())
voice, model, takes = a.voice, a.model, a.takes
body = json.dumps({'text': text, 'reference_id': voice, 'format': 'mp3', 'mp3_bitrate': 192}).encode()
for n in range(1, takes + 1):
    out = a.out if takes == 1 else a.out.replace('.mp3', f'_{n}.mp3')
    req = urllib.request.Request('https://api.fish.audio/v1/tts', data=body,
                                 headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'model': model})
    try: audio = urllib.request.urlopen(req, timeout=180).read()
    except urllib.error.HTTPError as e: sys.exit(f'HTTP {e.code}: {e.read()[:300]}')
    open(out, 'wb').write(audio); print('wrote', out, len(audio), 'bytes')
