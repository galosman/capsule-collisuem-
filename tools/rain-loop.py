# Cuts a rain recording into a short endless loop for the game (src/rain.js). Usage:
#   python3 -I tools/rain-loop.py RECORDING.wav assets/audio/rain/light.mp3 [start second]
# 24 s, the end is blended into the beginning, all at the same loudness (-20 LUFS; how loud a place is stands in src/rain.js).
# A bit of the loop is repeated before and after it, so it stays seamless however a phone counts the MP3's first milliseconds.
import subprocess, sys
import numpy as np
SEC, BLEND, PAD, RATE = 24, 1.5, 0.2, 32000
src, dst, at = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 5
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ar', str(RATE), '-ac', '2', '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout
x = np.frombuffer(raw, '<f4').reshape(-1, 2)
n, b, a, p = int(SEC * RATE), int(BLEND * RATE), int(at * RATE), int(PAD * RATE)
if a + n + b > len(x): sys.exit('recording too short')
loop = x[a:a + n].copy(); k = np.linspace(0, 1, b)[:, None]
loop[:b] = loop[:b] * np.sqrt(k) + x[a + n:a + n + b] * np.sqrt(1 - k)
def run(args, y): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-'] + args, input=y.astype('<f4').tobytes(), stderr=subprocess.PIPE, check=True).stderr.decode()
said = run(['-af', 'ebur128', '-f', 'null', '-'], loop)
loop *= 10 ** ((-20 - float(said.rsplit('I:', 1)[1].split()[0])) / 20)
print(dst, 'peak %.2f' % np.abs(loop).max())
run(['-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', dst], np.concatenate([loop[-p:], loop, loop[:p]]))
