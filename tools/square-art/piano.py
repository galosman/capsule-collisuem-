#!/usr/bin/env python3
"""The piano under the end of Sera's prologue (floor clip -> tree clip): python3 tools/square-art/piano.py SAMPLES_DIR
It opens with the sound of Justin's own floor clip (8 s, sera_floor.mp3) and goes on in the same key with the melodies of both
clips, so it never stops at the cut. Writes assets/cutscenes/sera_piano.mp3; it loops from LOOP_FROM to LOOP_TO (squareStory.js).
SAMPLES_DIR = the `audio` folder of the npm package @audio-samples/piano-velocity3 (Salamander Grand Piano, soft notes).
Needs numpy, scipy, ffmpeg. The tune = BARS: per bar the left hand, then the right hand as (eighth note 0-7, note, loudness)."""
import subprocess, sys, os
import numpy as np
from scipy.signal import fftconvolve, resample_poly, butter, sosfilt
SR, BPM, START, LEVEL = 44100, 72, 8.0, -22      # START = where the clip's own sound ends, LEVEL = loudness in LUFS
E8 = 60 / BPM / 2; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'cutscenes')
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n): return NAMES[n[0]] + ('#' in n) + 12 * (int(n[-1]) + 1)
BARS = [
  ('A2 E3 B3 C4', [(0, 'C5', .7), (3, 'E5', .5), (6, 'B4', .45)]),
  ('F2 C3 A3 E4', [(0, 'A4', .6), (4, 'C5', .5), (6, 'E5', .5)]),
  ('C3 G3 B3 E4', [(0, 'G5', .65), (3, 'E5', .5), (6, 'D5', .5)]),
  ('G2 D3 B3 E4', [(0, 'B4', .6), (5, 'D5', .45)]),
  ('A2 E3 B3 C4', [(0, 'A5', .75), (1, 'B5', .65), (2, 'E5', .6), (4, 'C5', .6), (6, 'D5', .6)]),   # the floor clip's tune
  ('F2 C3 A3 E4', [(0, 'C5', .6), (4, 'A4', .5), (6, 'B4', .5)]),
  ('D3 A3 C4 E4', [(0, 'F5', .6), (3, 'E5', .55), (6, 'C5', .5)]),
  ('G2 D3 A3 B3', [(0, 'D5', .6), (4, 'G4', .45), (6, 'B4', .45)]),
  ('A2 E3 A3 B3', [(0, 'A5', .7), (1, 'E4', .4), (2, 'A4', .5), (3, 'E5', .6), (4, 'F#5', .7)]),     # the tree clip's tune
  ('G2 D3 B3 D4', [(0, 'A5', .65), (1, 'G4', .45), (2, 'D5', .55), (3, 'F#5', .6), (4, 'D5', .5)]),
  ('D3 A3 D4 F#4', [(0, 'A5', .6), (3, 'F#5', .5), (6, 'E5', .5)]),
  ('E3 B3 D4 G4', [(0, 'G5', .6), (4, 'B4', .45), (6, 'D5', .45)]),
  ('A2 E3 A3 B3', [(0, 'A5', .7), (1, 'E4', .4), (2, 'A4', .5), (3, 'E5', .6), (4, 'B5', .7)]),
  ('G2 D3 B3 F#4', [(0, 'A5', .65), (2, 'G5', .5), (3, 'F#5', .55), (4, 'D5', .5)]),
  ('D3 A3 D4 F#4', [(0, 'E5', .6), (2, 'F#5', .5), (5, 'A4', .45)]),
  ('E3 B3 D4 A4', [(0, 'B4', .55), (4, 'D5', .45)]),
]
LOOP = len(BARS) * 8 * E8
def load(path): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def main(samples):
    have = {midi(f[:-6]): os.path.join(samples, f) for f in os.listdir(samples) if f.endswith('v3.ogg')}; cache = {}
    def note(m, secs):                            # nearest recorded note, pitched, let go softly
        k = min(have, key=lambda h: abs(h - m))
        if k not in cache:
            a = load(have[k]); on = np.argmax(np.abs(a).max(1) > np.abs(a).max() * .05); cache[k] = a[max(0, on - 200):][:SR * 9]
            cache[k] = cache[k] / np.sqrt((cache[k][:SR // 2] ** 2).mean())
        a, r = cache[k], 2 ** ((m - k) / 12)
        if m != k: t = np.arange(0, len(a) - 1, r); a = np.stack([np.interp(t, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
        a = a[:int((secs + .9) * SR)].copy(); f = min(len(a), int(.9 * SR)); a[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 2; return a
    rng = np.random.default_rng(4); n = int((START + LOOP * 2 + 8) * SR); dry = np.zeros((n, 2))
    def put(t, name, vol, secs, rng):
        a = note(midi(name), secs) * vol; i = int((START + t + rng.uniform(0, .014)) * SR); a = a[:max(0, n - i)]; dry[i:i + len(a)] += a
    for turn in (0, 1):
        hand = np.random.default_rng(7)             # the same small unevenness both times
        # twice: the second time round has the echo of the first in it, that part loops
        for b, (left, right) in enumerate(BARS):
            t = turn * LOOP + b * 8 * E8
            for k, l in enumerate(left.split()): put(t + k * E8, l, (.5, .3, .27, .27)[k], (8 - k) * E8, hand)
            for at, name, v in right: put(t + at * E8, name, v * .8, 3.2, hand)
    t = np.arange(int(3.4 * SR)) / SR; ir = rng.normal(size=(len(t), 2)) * np.exp(-t * 2.1)[:, None] * np.minimum(1, t / .02)[:, None]
    ir = sosfilt(butter(2, [180, 3200], 'band', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
    clip = load(os.path.join(ROOT, 'sera_floor.mp3'))[:int(START * SR)]; clip[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]
    soft = sosfilt(butter(1, 3800, 'low', fs=SR, output='sos'), dry, axis=0)          # felt: his clip's piano is dark too
    part = lambda a: np.sqrt((a ** 2).mean())
    soft *= part(clip[int(4.5 * SR):int(7 * SR)]) / part(soft[int(START * SR):int((START + LOOP) * SR)])
    mix = soft; mix[:len(clip)] += clip
    wet = np.stack([fftconvolve(mix[:, c], ir[:, c])[:n] for c in (0, 1)], 1); out = mix * .85 + wet * .42
    # Once through, then the start of the second time: LOOP_FROM..LOOP_TO sounds the same at both ends.
    a, b = START + 8 * E8, START + 8 * E8 + LOOP
    out = out[:int((b + .4) * SR)]; tmp = '/tmp/sera_piano.wav'
    def write(x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'pcm_f32le', tmp], input=x.astype(np.float32).tobytes(), check=True)
    out /= np.abs(out).max(); write(out)
    said = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    out *= 10 ** ((LEVEL - float(said.split('I:')[-1].split()[0])) / 20); print('peak', np.abs(out).max().round(2)); write(np.clip(out, -.97, .97))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-b:a', '80k', '-map_metadata', '-1', os.path.join(ROOT, 'sera_piano.mp3')], check=True)
    i, j, w = int(a * SR), int(b * SR), int(.3 * SR); print('loop', round(a, 3), round(b, 3), 'seam', np.corrcoef(out[i:i + w, 0], out[j:j + w, 0])[0, 1].round(3))
main(sys.argv[1])
