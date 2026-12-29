// Real rain (v2.193, Justin's recordings: light, medium and the full one). It plays wherever the game draws rain, softly under
// the music, on its own Rain slider (soundMix.js; its usual place is 50%, so what you hear is a quarter of `vol`). One file is about 250 KB and is only fetched once you stand in that rain.
//
// A new rainy place: one line in RAIN under its theme (walkable places and battle maps share the theme names).
//   file = light | medium | heavy, vol = loudness, inside = heard through walls and glass.
// A new recording: tools/rain-loop.py.
export const LOOP = [0.1, 24.1];   // seconds of the file that go round and round
export const rainFile = (id) => 'assets/audio/rain/' + id + '.mp3';
export const RAIN = {
  therma: { file: 'medium', vol: 0.3 },
  azurea: { file: 'medium', vol: 0.3 },
  outskirts: { file: 'medium', vol: 0.3 },
  south: { file: 'light', vol: 0.25 },       // a drizzle through the smoke
  blast: { file: 'heavy', vol: 0.36 },       // the street right after Therma's movie
  warroom: { file: 'medium', vol: 0.26, inside: true },
  techroom: { file: 'medium', vol: 0.26, inside: true },
  bar: { file: 'medium', vol: 0.26, inside: true },
  hideout: { file: 'light', vol: 0.3, inside: true }
};
export const rainAt = (theme) => (theme && Object.hasOwn(RAIN, theme) ? RAIN[theme] : null);

// channel() = { ctx, out } of the rain, or null while there is no sound (nothing tapped yet, rain off).
export function createRain(channel) {
  let now = null, want = null, hidden = false;   // now = { spec, file, src, g, dead }
  const files = new Map();                       // only the last recording stays in memory (about 8 MB unpacked)
  const load = (ctx, id) => {
    if (!files.has(id)) {
      files.clear();
      const p = fetch(rainFile(id)).then((r) => { if (!r.ok) throw new Error('rain ' + r.status); return r.arrayBuffer(); }).then((d) => ctx.decodeAudioData(d));
      p.catch(() => {}); files.set(id, p);       // a missing file stays silent and isn't asked for again and again
    }
    return files.get(id);
  };
  const end = (r, sec) => {
    r.dead = true; if (!r.src) return;
    const t = r.ctx.currentTime; r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, sec / 4);
    r.src.stop(t + sec * 1.5); r.src.onended = () => r.g.disconnect();
  };
  function sync() {
    const ch = channel(), spec = ch && !hidden ? want : null;
    if ((now && now.spec) === spec) return;
    if (now) { end(now, 1.6); now = null; }
    if (!spec) return;
    const r = now = { spec, ctx: ch.ctx, src: null, g: null, dead: false };
    load(ch.ctx, spec.file).then((buf) => {
      if (r.dead) return;
      const { ctx } = r, s = r.src = ctx.createBufferSource(), g = r.g = ctx.createGain(), t = ctx.currentTime; let node = s;
      s.buffer = buf; s.loop = true; [s.loopStart, s.loopEnd] = LOOP;
      if (spec.inside) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 750; node = s.connect(f); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(spec.vol, t + 2);
      node.connect(g).connect(ch.out); s.start(t, LOOP[0] + Math.random() * (LOOP[1] - LOOP[0]));
    }).catch(() => {});
  }
  // A few seconds of it for the sound settings, when it isn't raining where you are.
  let trying = null;
  function sample() {
    const ch = channel(); if (now || !ch || trying) return;
    const me = trying = {};
    load(ch.ctx, 'medium').then((buf) => {
      if (now || !channel()) { trying = null; return; }
      const { ctx } = ch, s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
      s.buffer = buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(RAIN.therma.vol, t + 0.2); g.gain.setValueAtTime(RAIN.therma.vol, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3);
      s.connect(g).connect(ch.out); s.start(t, 1, 3.1); s.onended = () => { g.disconnect(); if (trying === me) trying = null; };
    }).catch(() => { trying = null; });
  }
  return {
    sample,
    set(theme) { want = rainAt(theme); sync(); },
    hide(on) { hidden = on; sync(); },           // the tab is in the background
    state: () => (now ? { file: now.spec.file, inside: !!now.spec.inside, playing: !!now.src } : null)
  };
}
