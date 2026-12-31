#!/usr/bin/env python3
"""Cuts ONE phone recording with all short voice lines into game files (src/barks.js plays them).
How to record (iPhone Voice Memos): say every line of LINES in barks.js in order, TWICE each, about 2 seconds of quiet
after every single take. Then:
  python3 -I tools/voice-lines.py RECORDING.m4a everyone            whose voice: everyone, man, woman, beast or a character id (kira)
  python3 -I tools/voice-lines.py REC.m4a kira --lines hi,ko        only some lines
  ... --takes 3     every line three times          ... --takes 1,2,2,1     different per line
  ... --skip 3,8    leave out these pieces (coughs, retakes; numbered from 1 as printed)
  ... --dry         only print what it hears, write nothing
Needs ffmpeg. The number of pieces has to match, otherwise it writes nothing. Originals belong in /mnt/project-files/voices/."""
import argparse, json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/audio/voices'
src = (ROOT / 'src/barks.js').read_text()
ALL = re.findall(r"^  (\w+): \{ say:", src, re.M)
a = argparse.ArgumentParser(); a.add_argument('rec'); a.add_argument('voice'); a.add_argument('--lines'); a.add_argument('--takes', default='2'); a.add_argument('--skip', default=''); a.add_argument('--gap', type=float, default=0.7); a.add_argument('--dry', action='store_true')
A = a.parse_args()
if not re.fullmatch(r'\w+', A.voice): sys.exit('voice = everyone, man, woman, beast or a character id')
lines = A.lines.split(',') if A.lines else ALL
bad = [l for l in lines if l not in ALL]
if bad: sys.exit(f'unknown lines {bad}, there are {ALL}')
takes = [int(t) for t in A.takes.split(',')]; takes = takes * len(lines) if len(takes) == 1 else takes
if len(takes) != len(lines): sys.exit('--takes needs one number, or one per line')

def ff(*args): return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', *args], capture_output=True, text=True, errors='replace').stderr
CLEAN = 'aformat=sample_rates=44100:channel_layouts=mono,highpass=f=80'
raw = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', A.rec, '-af', CLEAN, '-f', 's16le', '-'], capture_output=True).stdout
if not raw: sys.exit('no sound in this file')
import array
pcm = array.array('h'); pcm.frombytes(raw[:len(raw) // 2 * 2])
W = 441   # 10 ms
rms = [(sum(x * x for x in pcm[i:i + W]) / W) ** 0.5 + 1 for i in range(0, len(pcm) - W, W)]
order = sorted(rms); floor, loud = order[len(order) // 5], order[int(len(order) * 0.98)]
if loud < floor * 4: sys.exit(f'the room is nearly as loud as the voice (only {loud / floor:.1f} times louder): record closer, somewhere quiet')
level = max(floor * 2.2, loud * 0.05)
# pieces = louder than the room, joined over short pauses, clicks thrown away
pieces, start, quiet = [], None, 0
for i, r in enumerate(rms + [0] * 200):
    if r > level:
        if start is None: start = i
        end, quiet = i, 0
    elif start is not None:
        quiet += 1
        if quiet > A.gap * 100:
            if end - start >= 8: pieces.append((start / 100, (end + 1) / 100))
            start = None
skip = {int(s) for s in A.skip.split(',') if s}
used = [p for i, p in enumerate(pieces, 1) if i not in skip]
names = [(l, n) for l, t in zip(lines, takes) for n in range(1, t + 1)]
for i, (s, e) in enumerate(pieces, 1):
    k = used.index((s, e)) if i not in skip else -1
    print(f'{i:3} {s:7.2f}s  {e - s:.2f}s long  ', 'skipped' if k < 0 else '%s take %d' % names[k] if k < len(names) else '?')
if len(used) != len(names): sys.exit(f'heard {len(used)} pieces, expected {len(names)}. Nothing written: use --takes, --skip or --gap.')
if A.dry: sys.exit(0)

have = json.loads((OUT / 'voices.json').read_text()); mine = have.setdefault(A.voice, {}); (OUT / A.voice).mkdir(parents=True, exist_ok=True)
for l in lines:
    for f in (OUT / A.voice).glob(l + '_*.mp3'): f.unlink()
    mine[l] = []
for (l, n), (s, e) in zip(names, used):
    s, d = max(0, s - 0.04), e - s + 0.16; out = OUT / A.voice / f'{l}_{n}.mp3'
    cut = ['-ss', f'{s:.3f}', '-t', f'{d:.3f}', '-i', A.rec]; shape = f'{CLEAN},afade=t=in:d=0.015,afade=t=out:st={d - 0.09:.3f}:d=0.09'
    # peaks decide: too short for a real loudness measurement
    peak = float(re.search(r'max_volume: (-?[\d.]+)', ff(*cut, '-af', shape + ',volumedetect', '-f', 'null', '-')).group(1))
    mean = float(re.search(r'mean_volume: (-?[\d.]+)', ff(*cut, '-af', shape + ',volumedetect', '-f', 'null', '-')).group(1))
    gain = min(-18 - mean, -1 - peak + 8)   # equally loud, at most 8 dB into the limiter
    log = ff('-y', *cut, '-af', f'{shape},volume={gain:.1f}dB,alimiter=limit=0.85:level=0', '-b:a', '64k', '-map_metadata', '-1', str(out))
    if not out.exists(): sys.exit(log)
    mine[l].append(round(d, 2)); print(f'  {out.relative_to(ROOT)}  {out.stat().st_size / 1024:.0f} KB  {gain:+.1f} dB')
(OUT / 'voices.json').write_text(json.dumps(have, indent=1) + '\n')
