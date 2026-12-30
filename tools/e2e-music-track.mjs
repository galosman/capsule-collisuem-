// Recorded songs (src/musicTrack.js): the song of The Square (Ashford's market) starts, goes on where it was after a fight, stops with
// MUSIC off, falls back to the generated theme without the file, and plays without a gap or a jump over a whole round.
// Midnight Quota (the dark talking song) goes through the same loop check.
// Usage: node tools/e2e-music-track.mjs 390 844 portrait   (URL env var to test the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch } from './lib.mjs';
const [w, h] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844)];
const URL = process.env.URL || 'http://game.test/index.html';
const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

async function open(broken, where = 'square') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(), logs = []; watch(page, logs);
  if (!process.env.URL) await installRoutes(page, ROOT);
  if (broken) await page.route('**/assets/music/**', (r) => r.fulfill({ status: 404, body: '' }));
  await page.addInitScript((where) => {
    localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 200, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer'], pos: {}, offers: {}, seen: ['ashford-gate', 'khemet-arrive'], where }));
    const orig = AudioNode.prototype.connect; window.__oscs = 0;
    const oc = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__oscs++; return oc.call(this); };
    AudioNode.prototype.connect = function (dst, ...r) {
      if (dst instanceof AudioDestinationNode && dst.context instanceof AudioContext) { const c = dst.context; if (!c.__an) { c.__an = c.createAnalyser(); c.__an.fftSize = 32768; window.__an = c.__an; } orig.call(this, c.__an); }
      return orig.call(this, dst, ...r);
    };
    window.__level = async (sec) => { let s = 0, n = 0; const d = new Float32Array(32768); for (let i = 0; i < sec / 0.7; i++) { await new Promise((r) => setTimeout(r, 700)); window.__an.getFloatTimeDomainData(d); for (const v of d) { s += v * v; n++; } } return +(10 * Math.log10(s / n + 1e-12)).toFixed(1); };
  }, where);
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const ev = (f, a) => page.evaluate(f, a);
  const track = () => ev(() => window.__capsule.musicTrack());
  const until = async (f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(150); } return false; };
  return { page, ev, track, until, logs, ctx };
}

{
  const { page, ev, track, until, logs, ctx } = await open(false);
  console.log('version', await ev(() => window.__capsule.version));
  ok(await track() === null, 'the menu plays its own theme');
  await page.tap('#btnExplore');
  ok(await until(() => { const t = window.__capsule.musicTrack(); return t && t.playing > 0; }), 'the song plays in The Square ' + JSON.stringify(await track()));
  await page.waitForTimeout(2500);
  const o = await ev(() => window.__oscs); const song = await ev(() => window.__level(20));
  ok(song > -50, 'audible, level ' + song + ' dB');
  console.log('generated notes meanwhile (0 = only the song):', await ev(() => window.__oscs) - o);
  // a fight has its own music, then the song goes on
  const at = (await track()).at;
  await ev(() => { const e = window.__capsule.explore(); e.stop(); });
  await ev(() => document.querySelector('#xMenu').click());
  ok(await until(() => window.__capsule.musicTrack() === null), 'leaving The Square ends it, theme ' + await ev(() => window.__capsule.musicTheme));
  await page.waitForTimeout(2500); console.log('menu theme level', await ev(() => window.__level(12)));
  await ev(() => document.querySelector('#btnExplore').click());
  ok(await until(() => { const t = window.__capsule.musicTrack(); return t && t.playing > 0; }), 'back in The Square it plays again');
  const at2 = (await track()).at; ok(at2 >= at && at2 < at + 8, `it goes on where it was (${at.toFixed(1)} -> ${at2.toFixed(1)} s)`);
  await ev(() => { document.querySelector('#soundRows [data-snd=music] button').click(); }); await page.waitForTimeout(1800);
  ok(await ev(() => window.__level(1.4)) < -60, 'MUSIC off is silent');
  await ev(() => { document.querySelector('#soundRows [data-snd=music] button').click(); }); await page.waitForTimeout(1500);
  ok(await ev(() => window.__level(3)) > -50, 'MUSIC on brings it back');

  // one whole round and the start of the next, rendered faster than real time and compared with the file itself
  const round = (id, len) => ev(async ([id, len]) => {
    const { startTrack } = await import('./src/musicTrack.js'), { THEMES } = await import('./src/music.js');
    const track = { ...THEMES[id].track, src: THEMES[id].track.src + '?whole' }, sr = 48000;
    const whole = await new OfflineAudioContext(2, sr, sr).decodeAudioData(await (await fetch(track.src)).arrayBuffer());
    const c = new OfflineAudioContext(2, sr * len, sr); let failed = false, t;
    const wait = (ms) => new Promise((r2) => setTimeout(r2, ms));
    for (let s = 0; s < len; s += 2) c.suspend(s).then(async () => { if (!t) { t = startTrack(c, c.destination, track, () => { failed = true; }); t.tick(); await wait(500); } t.tick(); await wait(60); c.resume(); });
    const out = await c.startRendering(), a = out.getChannelData(0), b = whole.getChannelData(0), off = Math.round(0.05 * sr), L = Math.round(track.loop * sr);
    let worst = 0, at = 0;
    for (let i = sr / 10; i < a.length - off; i++) { const want = (b[i] || 0) + (i >= L ? b[i - L] : 0), d = Math.abs(a[i + off] - want); if (d > worst) { worst = d; at = i / sr; } }
    const bad = []; for (let k = 0; k < len; k++) { let m = 0; for (let i = Math.max(sr / 10, k * sr); i < Math.min(a.length - off, (k + 1) * sr); i++) m = Math.max(m, Math.abs(a[i + off] - ((b[i] || 0) + (i >= L ? b[i - L] : 0)))); if (m > 0.01) bad.push([k, +m.toFixed(3)]); }
    return { failed, bad, worst: +worst.toFixed(5), at };
  }, [id, len]);
  for (const [id, len] of [['exploreSquare', 192], ['darkTalk', 72], ['warField', 184], ['warFlame', 168], ['coldTalk', 48], ['beastFight', 184], ['arena', 192], ['serpentFight', 184], ['beakFight', 176]]) { const r = await round(id, len); ok(!r.failed && r.worst < 0.01, id + ': no gap or jump over a whole round and the start of the next ' + JSON.stringify(r)); }
  const errs = logs.filter((l) => /pageerror|\[error\]/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}
{
  // the song belongs to The Square only: Slum Sector 3 and Khemet keep their generated themes
  const { page, ev, until, logs, ctx } = await open(false);
  await page.tap('#btnExplore'); await until(() => window.__capsule.musicTrack());
  for (const [to, theme] of [['ashford', 'explore'], ['khemet', 'exploreKhemet']]) {
    await ev((to) => { const e = window.__capsule.explore(); e.travel(e.zone.exits.find((x) => x.to === to)); }, to);
    ok(await until((t) => window.__capsule.musicTheme === t && !window.__capsule.musicTrack(), 15000, theme), to + ' has its own theme, no song');
    await page.waitForTimeout(2500); const l = await ev(() => window.__level(6)); ok(l > -50, 'audible, level ' + l + ' dB');
  }
  const errs = logs.filter((x) => /pageerror|\[error\]/.test(x)); ok(!errs.length, 'no errors on the way ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}
if (!process.env.URL) {
  const { page, ev, track, until, ctx } = await open(true);
  await page.tap('#btnExplore'); await page.waitForTimeout(2500);
  const o = await ev(() => window.__oscs);
  ok(await until(() => window.__capsule.musicTrack() === null) && await ev(() => window.__capsule.musicTheme) === 'exploreSquare', 'without the file the generated theme stays');
  await page.waitForTimeout(3000); ok(await ev(() => window.__oscs) > o, 'and plays its notes');
  console.log('generated theme level', await ev(() => window.__level(20)));
  await ctx.close();
}
await browser.close();
