// Capsule Coliseum — tiny synthesized sound effects (no audio files to download).
import { attachMusic } from './music.js';
import { gainOf } from './soundMix.js';
let ctx = null;

// v2.156 loudness per kind of sound: effects and voices (+ movies) each have a channel, the music brings its own (music.js),
// and all of them run through `main`. New sounds connect to out.fx or out.voice, never to ctx.destination.
const lv = { all: 1, fx: 1, rain: 1, voice: 1 };
let out = null;   // { main, fx, rain, voice }
export function setLevels(l) {
  for (const k in lv) lv[k] = l[k];
  if (out) for (const [k, g] of [['all', out.main], ['fx', out.fx], ['rain', out.rain], ['voice', out.voice]]) g.gain.setTargetAtTime(gainOf(lv[k]), ctx.currentTime, 0.03);
}
const fxOff = () => !ctx || !(lv.all && lv.fx);
// Where the rain (rain.js) plays; null = no sound yet, or the rain is off.
export const rainChannel = () => (!ctx || !out || !(lv.all && lv.rain) ? null : { ctx, out: out.rain });
export const voiceOff = () => !(lv.all && lv.voice);
export const voiceLevel = () => gainOf(lv.all) * gainOf(lv.voice);

// A <video>'s own sound at the voices' loudness; call before play(). iPhones ignore video.volume, so a quieter one runs through
// the voice channel. At full loudness the video stays on its own, the way it always played.
const wired = new WeakSet();
export function videoSound(v) {
  v.muted = voiceOff();
  if (v.muted || wired.has(v) || voiceLevel() > 0.99) return;
  if (ctx && ctx.state === 'running') { try { ctx.createMediaElementSource(v).connect(out.voice); wired.add(v); return; } catch (e) { /* the plain volume below */ } }
  v.volume = voiceLevel();
}

function wire() {
  out = { main: ctx.createGain(), fx: ctx.createGain(), rain: ctx.createGain(), voice: ctx.createGain() };
  out.main.gain.value = gainOf(lv.all); out.fx.gain.value = gainOf(lv.fx); out.rain.gain.value = gainOf(lv.rain); out.voice.gain.value = gainOf(lv.voice);
  out.fx.connect(out.main); out.rain.connect(out.main); out.voice.connect(out.main); out.main.connect(ctx.destination);
}

// Must be called from a user gesture (iOS requirement).
// iPhone Safari: the context starts 'suspended' and can become 'interrupted' (calls, app switch, lock screen),
// so every tap re-resumes it, and the first tap also plays a 1-sample silent buffer (older iOS needs a real
// sound started inside a gesture before Web Audio is audible).
let primed = false;
export function unlock() {
  try {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) { ctx = new C(); wire(); } }
    if (!ctx) return;
    if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => {});
    if (!primed) { primed = true; const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); }
    attachMusic(ctx, out.main);
  } catch (e) { /* audio is optional */ }
}
// Coming back to the tab: try to resume straight away (works where the browser allows it; else the next tap does).
if (typeof document !== 'undefined') {
  const back = () => { if (ctx && document.visibilityState === 'visible' && ctx.state !== 'running') ctx.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', back);
  window.addEventListener('pageshow', back);
}
export const audioState = () => (ctx ? ctx.state : 'none');

function tone(freq, dur, { type = 'sine', vol = 0.12, slide = 0, delay = 0, to = 'fx' } = {}) {
  if (!ctx || (to === 'fx' ? fxOff() : voiceOff())) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out[to]); o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, { vol = 0.15, freq = 1200, delay = 0 } = {}) {
  if (fxOff()) return;
  const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(out.fx); s.start(t);
}

export const sfx = {
  // v2.154 an Ink-Touched capsule is here: a pocket watch ticks, its lid springs open and it chimes
  inkTouched: () => {
    for (const [i, d] of [0, 0.11, 0.22].entries()) { noise(0.03, { vol: 0.16, freq: 6500, delay: d }); tone(i % 2 ? 2300 : 2900, 0.03, { type: 'square', vol: 0.035, delay: d }); }
    for (const [f, d] of [[1046.5, 0.34], [1568, 0.46], [2093, 0.6]]) for (const [m, v, l] of [[1, 0.1, 1.5], [2.76, 0.045, 0.8], [5.4, 0.02, 0.4]]) tone(f * m, l, { vol: v, delay: d });
  },
  variant: () => { for (const [i, f] of [784, 1046.5, 1318.5, 1568, 2093].entries()) { tone(f, 0.9, { type: 'triangle', vol: 0.09, delay: i * 0.08 }); tone(f * 2.76, 0.4, { vol: 0.03, delay: i * 0.08 }); } },
  select: () => { tone(660, 0.08, { type: 'triangle', vol: 0.09 }); tone(990, 0.1, { type: 'triangle', vol: 0.07, delay: 0.05 }); },
  deselect: () => tone(440, 0.09, { type: 'triangle', vol: 0.06, slide: -120 }),
  move: () => { tone(300, 0.07, { type: 'square', vol: 0.04 }); tone(360, 0.07, { type: 'square', vol: 0.04, delay: 0.07 }); },
  windup: () => tone(220, 0.16, { type: 'sawtooth', vol: 0.05, slide: 260 }),
  hit: () => { noise(0.18, { vol: 0.22, freq: 1800 }); tone(150, 0.16, { type: 'square', vol: 0.12, slide: -90 }); tone(90, 0.2, { vol: 0.22, slide: -50 }); },
  crit: (n = 1) => { const up = n > 1 ? 1 + 0.19 * (n - 1) : 1; if (n > 1) { noise(0.16, { vol: 0.12 * n, freq: 5200 }); tone(55, 0.45, { vol: 0.14 * n, slide: -25 }); tone(1046 * up, 0.3, { type: 'square', vol: 0.035, slide: 500 }); } noise(0.3, { vol: 0.3, freq: 2600 }); tone(110, 0.3, { type: 'sawtooth', vol: 0.16, slide: -60 }); tone(75, 0.32, { vol: 0.26, slide: -40 }); tone(1568 * up, 0.5, { vol: 0.07, delay: 0.06 }); tone(2093 * up, 0.6, { vol: 0.06, delay: 0.1 }); },
  shoot: () => tone(520, 0.3, { type: 'sine', vol: 0.09, slide: 380 }),
  death: () => { noise(0.5, { vol: 0.25, freq: 900 }); tone(200, 0.55, { type: 'sawtooth', vol: 0.12, slide: -150 }); },
  heal: () => { tone(520, 0.12, { vol: 0.08 }); tone(780, 0.18, { vol: 0.08, delay: 0.1 }); },
  boot: (v = 1) => { noise(0.12, { vol: 0.24 * v, freq: 420 }); tone(74, 0.3, { vol: 0.32 * v, slide: -34 }); noise(0.3, { vol: 0.05 * v, freq: 2600, delay: 0.03 }); },   // v2.88 a heavy boot on wet stone
  ring: () => { for (const d of [0, 0.42]) { tone(96, 0.3, { type: 'square', vol: 0.05, delay: d }); tone(1244, 0.28, { vol: 0.03, delay: d }); } },   // v2.91 a phone buzzing on a desk
  hangup: () => { noise(0.1, { vol: 0.2, freq: 5000 }); tone(620, 0.16, { type: 'square', vol: 0.05, delay: 0.12, slide: -260 }); },
  lurch: () => { noise(0.75, { vol: 0.2, freq: 520 }); tone(150, 0.7, { type: 'triangle', vol: 0.12, slide: -90 }); noise(0.3, { vol: 0.16, freq: 240, delay: 0.55 }); },   // v2.141 a slow, heavy swing that misses its own balance
  stomp: (v = 1) => { tone(46, 0.5, { vol: 0.5 * v, slide: -16 }); tone(92, 0.16, { type: 'triangle', vol: 0.34 * v, slide: -46 }); noise(0.16, { vol: 0.34 * v, freq: 380 }); noise(0.45, { vol: 0.06 * v, freq: 2400, delay: 0.04 }); },   // Kael's walk: heavier than boot
  squeak: (v = 1) => { tone(1150 + Math.random() * 160, 0.09, { type: 'triangle', vol: 0.03 * v, slide: 260 }); tone(1420, 0.12, { type: 'triangle', vol: 0.022 * v, slide: -330, delay: 0.1 }); },   // v2.146 the wagon wheel
  thud: () => { tone(120, 0.16, { type: 'triangle', vol: 0.26, slide: -60 }); noise(0.1, { vol: 0.16, freq: 700 }); },
  arrows: () => { tone(1500, 0.42, { type: 'sine', vol: 0.05, slide: -1100 }); noise(0.5, { vol: 0.14, freq: 5200 }); for (let i = 0; i < 9; i++) noise(0.05, { vol: 0.2, freq: 700 + 90 * (i % 4), delay: 0.24 + i * 0.05 }); },   // v2.259 a volley comes down
  hiss: () => { noise(1.1, { vol: 0.26, freq: 6200 }); noise(0.5, { vol: 0.2, freq: 1400 }); tone(70, 0.5, { type: 'triangle', vol: 0.16, slide: -25 }); },   // v2.256 steam vents blow
  rumble: () => { noise(0.9, { vol: 0.3, freq: 160 }); tone(58, 0.9, { type: 'triangle', vol: 0.22, slide: -22 }); noise(0.25, { vol: 0.1, freq: 900 }); },   // v2.85 the ground gives way
  // v2.184 the press conference: cameras, a microphone that whistles, somebody shouting into it, and a square full of people chanting
  // SE-RA-THE-GREAT in stamps and claps (l = how many joined in, 0-1). Real recordings can replace them later; no AI voices.
  shutter: () => { noise(0.03, { vol: 0.09, freq: 7000 }); noise(0.04, { vol: 0.06, freq: 4200, delay: 0.05 }); },
  feedback: () => { tone(2480, 0.7, { vol: 0.045, slide: 340 }); tone(1240, 0.5, { type: 'triangle', vol: 0.03, slide: 120, delay: 0.05 }); noise(0.09, { vol: 0.2, freq: 900 }); },
  shout: () => { for (const [d, f, l] of [[0, 392, 0.13], [0.15, 440, 0.13], [0.33, 392, 0.09], [0.45, 523, 0.36]]) { tone(f, l, { type: 'sawtooth', vol: 0.045, delay: d }); tone(f * 2, l, { type: 'triangle', vol: 0.05, delay: d }); noise(l, { vol: 0.05, freq: 2600, delay: d }); } },
  clap: () => { noise(0.05, { vol: 0.2, freq: 3800 }); noise(0.06, { vol: 0.12, freq: 2600, delay: 0.025 }); },
  chant: (l = 0.5) => { for (const [d, w] of [[0, 1], [0.17, 0.8], [0.36, 0.55], [0.5, 1.25]]) { const v = (0.12 + 0.3 * l) * w; tone(70, 0.2, { vol: v, slide: -22, delay: d }); noise(0.08, { vol: v * 0.6, freq: 3400, delay: d }); noise(d === 0.5 ? 0.55 : 0.14, { vol: v * 0.5, freq: 900 + 500 * l, delay: d + 0.01 }); } },
  // v2.198 a flamethrower for `sec` seconds: it catches, roars and flutters, then runs dry
  flamethrower: (sec = 1.6) => {
    if (!ctx || fxOff()) return;
    const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0, low = 0, fl = 1, to = 1; i < n; i++) { if (i % 900 === 0) to = 0.55 + Math.random() * 0.45; fl += (to - fl) * 0.002; const w = Math.random() * 2 - 1; low += (w - low) * 0.09; d[i] = (low * 2.6 + w * 0.16 + (Math.random() < 0.0009 ? w * 1.4 : 0)) * fl; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; f.type = 'lowpass';
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.16); f.frequency.setValueAtTime(2600, t + sec * 0.8); f.frequency.exponentialRampToValueAtTime(350, t + sec);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42, t + 0.09); g.gain.setValueAtTime(0.42, t + sec * 0.78); g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    s.connect(f).connect(g).connect(out.fx); s.start(t); tone(62, sec * 0.9, { type: 'triangle', vol: 0.12, slide: -14 });
  },
  freeze: (v = 1) => { noise(0.4, { vol: 0.16 * v, freq: 6500 }); for (const [d, f] of [[0, 2100], [0.05, 2800], [0.11, 2400], [0.17, 3300], [0.26, 2900]]) { tone(f, 0.16, { type: 'triangle', vol: 0.05 * v, delay: d, slide: 300 }); noise(0.04, { vol: 0.12 * v, freq: 5200, delay: d }); } tone(170, 0.5, { type: 'triangle', vol: 0.1 * v, slide: -70 }); },   // v2.199 ice cracking along the ground
  lava: () => { noise(0.25, { vol: 0.15, freq: 600 }); tone(120, 0.25, { type: 'sawtooth', vol: 0.07, slide: -40 }); },
  turn: () => { tone(392, 0.14, { type: 'triangle', vol: 0.09 }); tone(523, 0.2, { type: 'triangle', vol: 0.09, delay: 0.12 }); },
  enemyTurn: () => { tone(300, 0.16, { type: 'sawtooth', vol: 0.06 }); tone(220, 0.24, { type: 'sawtooth', vol: 0.06, delay: 0.13 }); },
  block: () => { tone(1400, 0.09, { type: 'square', vol: 0.06 }); tone(2100, 0.14, { type: 'triangle', vol: 0.06, delay: 0.01 }); noise(0.08, { vol: 0.12, freq: 4000 }); },
  parry: () => { tone(1250, 0.35, { type: 'triangle', vol: 0.12 }); tone(1870, 0.45, { type: 'triangle', vol: 0.09, delay: 0.015 }); tone(2500, 0.3, { type: 'sine', vol: 0.06, delay: 0.03 }); noise(0.1, { vol: 0.18, freq: 6000 }); },
  bright: () => { tone(1320, 0.2, { type: 'triangle', vol: 0.1 }); tone(1760, 0.26, { type: 'triangle', vol: 0.09, delay: 0.06 }); },
  // v2.33 polish: tile ticks, footsteps, swooshes, AP spend, ULT bass drop.
  tick: () => tone(1800, 0.03, { type: 'square', vol: 0.025 }),
  step: () => { noise(0.05, { vol: 0.07, freq: 500 }); tone(120, 0.05, { vol: 0.05, slide: -30 }); },
  swoosh: () => { noise(0.16, { vol: 0.08, freq: 2400 }); tone(500, 0.14, { vol: 0.025, slide: 600 }); },
  ap: (n = 1) => { for (let i = 0; i < Math.min(n, 6); i++) tone(880 - i * 70, 0.05, { type: 'triangle', vol: 0.045, delay: i * 0.045 }); },
  // v2.37 Ultimate Finish: a long sub-bass drop under the splash card, then the shatter.
  finishDrop: () => { tone(110, 1.9, { vol: 0.42, slide: -80 }); tone(55, 2.0, { type: 'triangle', vol: 0.3, slide: -24, delay: 0.02 }); tone(82, 0.9, { type: 'sawtooth', vol: 0.07, slide: -45 }); noise(0.9, { vol: 0.2, freq: 420 }); tone(2637, 0.4, { type: 'triangle', vol: 0.05, delay: 0.05 }); },
  shatter: () => { noise(0.45, { vol: 0.22, freq: 7000 }); tone(3136, 0.25, { type: 'triangle', vol: 0.05 }); tone(2349, 0.3, { type: 'triangle', vol: 0.05, delay: 0.04 }); },
  ultDrop: () => { tone(180, 1.0, { vol: 0.3, slide: -140 }); tone(90, 1.1, { type: 'sawtooth', vol: 0.08, slide: -55, delay: 0.05 }); noise(0.6, { vol: 0.12, freq: 900 }); tone(1320, 0.18, { type: 'triangle', vol: 0.06 }); },
  error: () => tone(160, 0.14, { type: 'square', vol: 0.06 }),
  undo: () => tone(500, 0.12, { type: 'triangle', vol: 0.07, slide: -200 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { type: 'triangle', vol: 0.11, delay: i * 0.14 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, { type: 'triangle', vol: 0.1, delay: i * 0.18 }))
};

// A short spoken-pitch "da-dum": how loud voices are right now (the sound settings play it).
export const voiceSample = () => { for (const [f, d] of [[233, 0], [196, 0.16]]) { tone(f, 0.2, { type: 'triangle', vol: 0.3, delay: d, to: 'voice' }); tone(f * 3, 0.16, { vol: 0.07, delay: d, to: 'voice' }); } };

// v2.37: play a voice-line file through the same (already unlocked) Web Audio context, so it works on iPhone
// after the tap that started the ULT is long gone. Runs on the voices' channel. Returns a stop() function;
// a missing or broken file just stays silent.
const clipCache = new Map();
// Have a clip ready before it is needed.
export const loadClip = (url, to) => playClip(url, 0, { to });
// loop = [from, to] in seconds: goes round and round between the two until it is stopped. stop(s) fades out over s seconds.
export function playClip(url, vol = 1, { loop = null, keep = true, to = 'voice', rate = 1 } = {}) {   // to = 'fx': an effect, 'rain': a recording that belongs to the rain slider
  let src = null, g = null, stopped = false;
  const off = () => !(lv.all && lv[to]);
  if (!ctx || off()) return () => {};
  (async () => {
    try {
      let buf = clipCache.get(url);
      if (buf === null) return;
      if (!buf) {
        const r = await fetch(url);
        if (!r.ok) { clipCache.set(url, null); return; }
        const data = await r.arrayBuffer();
        buf = await new Promise((ok, bad) => { const p = ctx.decodeAudioData(data, ok, bad); if (p && p.catch) p.catch(bad); });
        if (keep) clipCache.set(url, buf);
      }
      if (stopped || off()) return;
      g = ctx.createGain(); g.gain.value = vol;
      src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; if (loop) { src.loop = true; src.loopStart = loop[0]; src.loopEnd = loop[1]; } src.connect(g).connect(out[to]); src.start();
    } catch (e) { clipCache.set(url, null); }
  })();
  return (fade = 0) => { stopped = true; try { if (src && fade) { const t = ctx.currentTime; g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); src.stop(t + fade); } else if (src) src.stop(); } catch (e) { /* already stopped */ } };
}

// ---------------------------------------------------------------------------------------------------------------
// v2.37.3 cinematic sound kit for the Ultimate Finish (Justin: the first finish sounds were weak). Everything runs
// through one bus: a compressor (loud, punchy) + a generated convolution reverb (big hall tail). Each cue first
// looks for a real recording in assets/audio/sfx/{name}.mp3 (drop a file in, no code change) and otherwise plays
// the layered synth version below.
let bus = null;
function cineBus() {
  if (!ctx) return null;
  if (bus && bus.ctx === ctx) return bus;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.25;
  const loud = ctx.createGain(); loud.gain.value = 1.15; comp.connect(loud).connect(out.fx);
  const dry = ctx.createGain(); dry.connect(comp);
  const verb = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.55; verb.connect(wet).connect(comp);
  bus = { ctx, dry, verb };
  return bus;
}
// one voice: source -> (filter) -> gain envelope -> dry + reverb send
function voice(src, { at = 0, dur = 1, vol = 0.3, attack = 0.01, send = 0.5, filter = null } = {}) {
  const b = cineBus(); if (!b) return;
  const t = ctx.currentTime + at, g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = src; if (filter) { node.connect(filter); node = filter; }
  node.connect(g); g.connect(b.dry); if (send > 0) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg).connect(b.verb); }
  src.start(t); src.stop(t + dur + 0.05);
  return { t, g };
}
function noiseSrc(dur) {
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = buf; return s;
}
function osc(type, f0, f1, at, dur) { const o = ctx.createOscillator(); o.type = type; const t = ctx.currentTime + at; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); return o; }
const distCurve = (() => { let c = null; return () => { if (c) return c; c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 3.2); } return c; }; })();
const SYNTH = {
  // rising tension: noise swept up through a band-pass + a climbing detuned saw pair
  riser(d = 1.3) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; const t = ctx.currentTime;
    bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(7000, t + d);
    const v = voice(noiseSrc(d + 0.1), { dur: d, vol: 0.28, attack: d * 0.9, send: 0.6, filter: bp });
    for (const det of [0, 7]) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(4000, t + d);
      const o = osc('sawtooth', 110 + det, 440 + det * 2, 0, d); voice(o, { dur: d, vol: 0.07, attack: d * 0.85, send: 0.5, filter: lp }); }
    return v;
  },
  // the cinema "braam": detuned low brass through distortion, filter opening then closing, long tail
  braam(at = 0, root = 49) {
    const t = ctx.currentTime + at;
    for (const [f, v] of [[root, 0.16], [root * 1.004, 0.14], [root * 1.5, 0.1], [root * 2.003, 0.07], [root / 2, 0.16]]) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
      lp.frequency.setValueAtTime(140, t); lp.frequency.exponentialRampToValueAtTime(1900, t + 0.12); lp.frequency.exponentialRampToValueAtTime(260, t + 2.2);
      const sh = ctx.createWaveShaper(); sh.curve = distCurve(); lp.connect(sh);
      const o = osc('sawtooth', f, f * 0.985, at, 2.4);
      const b = cineBus(), g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      o.connect(lp); sh.connect(g); g.connect(b.dry); const sg = ctx.createGain(); sg.gain.value = 0.45; g.connect(sg).connect(b.verb);
      o.start(t); o.stop(t + 2.5);
    }
  },
  // the hit: sub drop + body thump + crunchy noise burst + metallic ring
  impact(at = 0) {
    voice(osc('sine', 140, 32, at, 1.3), { at, dur: 1.4, vol: 0.9, attack: 0.004, send: 0.15 });
    voice(osc('triangle', 90, 40, at, 0.5), { at, dur: 0.55, vol: 0.45, attack: 0.002, send: 0.2 });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    voice(noiseSrc(0.9), { at, dur: 0.8, vol: 0.55, attack: 0.002, send: 0.7, filter: lp });
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    voice(noiseSrc(0.3), { at, dur: 0.18, vol: 0.3, attack: 0.001, send: 0.4, filter: hp });
    for (const f of [523, 784, 1046]) voice(osc('sine', f, f * 0.98, at, 1.6), { at, dur: 1.6, vol: 0.04, attack: 0.005, send: 0.8 });
  },
  // camera whoosh
  whoosh(at = 0, d = 0.5) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4; const t = ctx.currentTime + at;
    bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(3200, t + d * 0.6); bp.frequency.exponentialRampToValueAtTime(700, t + d);
    voice(noiseSrc(d + 0.1), { at, dur: d, vol: 0.35, attack: d * 0.45, send: 0.35, filter: bp });
  },
  // splash card: impact + braam + a bright choir-ish chord
  stinger(at = 0) {
    SYNTH.impact(at); SYNTH.braam(at + 0.02, 55);
    for (const f of [440, 554, 659, 880]) { const o = osc('sawtooth', f, f, at, 1.9), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
      voice(o, { at: at + 0.05, dur: 1.9, vol: 0.025, attack: 0.25, send: 0.9, filter: lp }); }
  },
  // glass shatter: high noise crack + scattered bell partials
  glass(at = 0) {
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4200;
    voice(noiseSrc(0.6), { at, dur: 0.5, vol: 0.4, attack: 0.001, send: 0.6, filter: hp });
    for (let i = 0; i < 9; i++) { const f = 2200 + Math.random() * 4200, a = at + Math.random() * 0.22; voice(osc('sine', f, f, a, 0.4), { at: a, dur: 0.25 + Math.random() * 0.3, vol: 0.05, attack: 0.001, send: 0.7 }); }
  }
};
const fileClips = new Map();   // name -> AudioBuffer | null (no file) | Promise (loading)
function loadSfxFile(name) {
  if (!ctx || fileClips.has(name)) return;
  const p = (async () => {
    try { const r = await fetch('assets/audio/sfx/' + name + '.mp3'); if (!r.ok) return null; const data = await r.arrayBuffer();
      return await new Promise((ok, bad) => { const q = ctx.decodeAudioData(data, ok, bad); if (q && q.catch) q.catch(bad); }); } catch (e) { return null; }
  })();
  fileClips.set(name, p); p.then((b) => fileClips.set(name, b || null));
}
export const CINE_CUES = ['riser', 'whoosh', 'impact', 'braam', 'stinger', 'glass'];
export function preloadCine() { for (const n of CINE_CUES) loadSfxFile(n); }
export const cine = {};
for (const name of CINE_CUES) cine[name] = (...args) => {
  if (fxOff()) return;
  try {
    const f = fileClips.get(name);
    if (f && !(f instanceof Promise)) { const b = cineBus(), s = ctx.createBufferSource(); s.buffer = f; s.connect(b.dry); s.start(ctx.currentTime + (args[0] && name !== 'riser' ? args[0] : 0)); return; }
    SYNTH[name](...args);
  } catch (e) { /* sound is optional */ }
};
