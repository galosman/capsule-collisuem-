// Capsule Coliseum — tiny synthesized sound effects (no audio files to download).
import { attachMusic } from './music.js';
let ctx = null;
let muted = false;

export function setMuted(m) { muted = !!m; }
export function isMuted() { return muted; }

// Must be called from a user gesture (iOS requirement).
export function unlock() {
  try {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (ctx) attachMusic(ctx);
  } catch (e) { /* audio is optional */ }
}

function tone(freq, dur, { type = 'sine', vol = 0.12, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, { vol = 0.15, freq = 1200, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination); s.start(t);
}

export const sfx = {
  select: () => { tone(660, 0.08, { type: 'triangle', vol: 0.09 }); tone(990, 0.1, { type: 'triangle', vol: 0.07, delay: 0.05 }); },
  deselect: () => tone(440, 0.09, { type: 'triangle', vol: 0.06, slide: -120 }),
  move: () => { tone(300, 0.07, { type: 'square', vol: 0.04 }); tone(360, 0.07, { type: 'square', vol: 0.04, delay: 0.07 }); },
  windup: () => tone(220, 0.16, { type: 'sawtooth', vol: 0.05, slide: 260 }),
  hit: () => { noise(0.18, { vol: 0.22, freq: 1800 }); tone(150, 0.16, { type: 'square', vol: 0.12, slide: -90 }); },
  crit: () => { noise(0.3, { vol: 0.3, freq: 2600 }); tone(110, 0.3, { type: 'sawtooth', vol: 0.16, slide: -60 }); tone(880, 0.22, { type: 'triangle', vol: 0.1, delay: 0.04 }); },
  shoot: () => tone(520, 0.3, { type: 'sine', vol: 0.09, slide: 380 }),
  death: () => { noise(0.5, { vol: 0.25, freq: 900 }); tone(200, 0.55, { type: 'sawtooth', vol: 0.12, slide: -150 }); },
  heal: () => { tone(520, 0.12, { vol: 0.08 }); tone(780, 0.18, { vol: 0.08, delay: 0.1 }); },
  lava: () => { noise(0.25, { vol: 0.15, freq: 600 }); tone(120, 0.25, { type: 'sawtooth', vol: 0.07, slide: -40 }); },
  turn: () => { tone(392, 0.14, { type: 'triangle', vol: 0.09 }); tone(523, 0.2, { type: 'triangle', vol: 0.09, delay: 0.12 }); },
  enemyTurn: () => { tone(300, 0.16, { type: 'sawtooth', vol: 0.06 }); tone(220, 0.24, { type: 'sawtooth', vol: 0.06, delay: 0.13 }); },
  block: () => { tone(1400, 0.09, { type: 'square', vol: 0.06 }); tone(2100, 0.14, { type: 'triangle', vol: 0.06, delay: 0.01 }); noise(0.08, { vol: 0.12, freq: 4000 }); },
  parry: () => { tone(1250, 0.35, { type: 'triangle', vol: 0.12 }); tone(1870, 0.45, { type: 'triangle', vol: 0.09, delay: 0.015 }); tone(2500, 0.3, { type: 'sine', vol: 0.06, delay: 0.03 }); noise(0.1, { vol: 0.18, freq: 6000 }); },
  bright: () => { tone(1320, 0.2, { type: 'triangle', vol: 0.1 }); tone(1760, 0.26, { type: 'triangle', vol: 0.09, delay: 0.06 }); },
  error: () => tone(160, 0.14, { type: 'square', vol: 0.06 }),
  undo: () => tone(500, 0.12, { type: 'triangle', vol: 0.07, slide: -200 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { type: 'triangle', vol: 0.11, delay: i * 0.14 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, { type: 'triangle', vol: 0.1, delay: i * 0.18 }))
};
