// v2.156 sound settings: four sliders in the menu and in ⚙, each really changes only its own sounds, saved, old saves read.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL, HOME = URL || 'http://game.test/index.html';
const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 900 ? 2 : 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await page.addInitScript(() => {   // an ear on everything that reaches the speakers
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...r) {
    if (dst instanceof AudioDestinationNode) { const c = dst.context; if (!window.__an) { window.__an = c.createAnalyser(); window.__an.fftSize = 8192; } orig.call(this, window.__an); }
    return orig.call(this, dst, ...r);
  };
  window.__rms = () => { const a = window.__an; if (!a) return 0; const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length); };
});
if (!URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
// The loudest of three tries: a slow machine can miss the loudest moment.
const peak = async (f, ms = 700) => Math.max(...[await once(f, ms), f ? await once(f, ms) : 0, f ? await once(f, ms) : 0]);
const once = (f, ms) => ev(async ([f, ms]) => { const a = await import(new window.URL('src/audio.js', location.href)); if (f === 'fx') a.sfx.ultDrop(); if (f === 'voice') a.voiceSample(); let m = 0; const t = performance.now(); while (performance.now() - t < ms) { m = Math.max(m, window.__rms()); await new Promise((r) => setTimeout(r, 20)); } return m; }, [f, ms]);
const slide = async (id, v, box = '#soundRows') => { await ev(([id, v, box]) => { const r = document.querySelector(box + ' [data-snd=' + id + '] input'); r.value = v; for (const k of ['input', 'change']) r.dispatchEvent(new Event(k, { bubbles: true })); }, [id, v, box]); await page.waitForTimeout(1100); };
const num = (id, box = '#soundRows') => page.textContent(`${box} [data-snd=${id}] b`);
await page.goto(HOME, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log(await page.textContent('#ver'));
await page.tap('.logo'); await page.waitForTimeout(500);
ok(await num('all') === '100%' && await num('music') === '60%' && await num('fx') === '100%' && await num('voice') === '100%', 'starts as loud as before');
await page.locator('#soundRows').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await page.screenshot({ path: `${SCRATCH}/sound-${tag}-menu.png` });
await slide('music', 0); ok(await num('music') === 'OFF' && await ev(() => document.getElementById('btnMusic').classList.contains('off')), 'music at 0 = off, the note button agrees');
const quiet = await peak('', 500); ok(quiet < 0.001, 'silence without music ' + quiet.toFixed(5));
const fx = await peak('fx'), vo = await peak('voice'); ok(fx > 0.01 && vo > 0.01, `effects ${fx.toFixed(3)} and voices ${vo.toFixed(3)} are heard`);
await slide('fx', 50); const fx2 = await peak('fx'), vo2 = await peak('voice'); ok(fx2 < fx * 0.45 && fx2 > fx * 0.1 && vo2 > vo * 0.7, `effects at 50%: ${fx2.toFixed(3)}, voices stay ${vo2.toFixed(3)}`);
await slide('voice', 0); const vo3 = await peak('voice'), fx3 = await peak('fx'); ok(vo3 < 0.001 && fx3 > fx2 * 0.6, 'voices off, effects still on');
await slide('voice', 60); await slide('all', 50); const fx4 = await peak('fx'); ok(fx4 < fx2 * 0.45, 'everything at 50% lowers the effects too ' + fx4.toFixed(3));
await slide('all', 0); ok(await peak('fx') < 0.001, 'everything off is silent');
await slide('all', 100); await slide('music', 100); const m1 = await peak('', 2500); await slide('music', 40); const m2 = await peak('', 2500); ok(m1 > 0.003 && m2 < m1 * 0.6, `music 100% ${m1.toFixed(4)}, 40% ${m2.toFixed(4)}`);
// a movie: quieter goes through the voices' channel (iPhones ignore video.volume), off = muted
const movie = await ev(async () => { const a = await import(new window.URL('src/audio.js', location.href)); const make = async () => { const v = document.createElement('video'); v.src = 'assets/cutscenes/kael_prologue_end4.mp4'; a.videoSound(v); await v.play().catch(() => {}); return v; };
  const v = await make(); const o = { muted: v.muted, vol: v.volume }; v.pause(); return o; });
ok(!movie.muted && movie.vol === 1, 'a quieter movie runs through the voice channel');
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
ok(await num('all') === '100%' && await num('music') === '40%' && await num('fx') === '50%' && await num('voice') === '60%', 'saved after a reload');
// in a fight, behind ⚙
await ev(() => document.getElementById('btnStart').click()); await page.waitForTimeout(2600);
await page.tap('#btnGear'); await page.waitForTimeout(300);
ok(await page.isVisible('#setSound [data-snd=voice] input') && await num('fx', '#setSound') === '50%', '⚙ shows the same settings');
await page.screenshot({ path: `${SCRATCH}/sound-${tag}-gear.png` });
const r = await page.locator('#setSound [data-snd=fx] input').boundingBox(); await page.touchscreen.tap(r.x + r.width * 0.8, r.y + r.height / 2); await page.waitForTimeout(300);
const n = parseInt(await num('fx', '#setSound')); ok(n >= 70 && n <= 90 && await num('fx') === n + '%', 'a real tap on the slider: ' + n + '%, menu agrees');
await page.tap('#setSound [data-snd=fx] button'); await page.waitForTimeout(200); ok(await num('fx', '#setSound') === 'OFF', 'speaker = off');
await page.tap('#setSound [data-snd=fx] button'); await page.waitForTimeout(200); ok(await num('fx', '#setSound') === n + '%', 'speaker again = back where it was');
// a save from before
await ev(() => { const k = 'capsule.settings.v2', s = JSON.parse(localStorage.getItem(k)); for (const q of ['soundOn', 'soundVol', 'fxOn', 'fxVol', 'voiceOn', 'voiceVol']) delete s[q]; s.muted = true; s.musicVol = 0.8; localStorage.setItem(k, JSON.stringify(s)); });
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
ok(await num('music') === '80%' && await num('fx') === 'OFF' && await num('voice') === 'OFF', 'an old muted save stays muted');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
