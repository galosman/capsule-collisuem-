// v2.3 music test: per-stage themes, Music toggle + volume, persistence, audio actually produced.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
const fightIfAsked = (pg) => pg.evaluate(() => { const b = document.getElementById('pfFight'); if (b && !document.getElementById('pfOv').classList.contains('hidden')) b.click(); }); // v2.7 rival card before ladder fights
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await page.addInitScript(() => {
  // Tap everything that reaches the speakers into an analyser so the test can measure loudness.
  const orig = AudioNode.prototype.connect; window.__oscs = 0;
  const oc = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__oscs++; return oc.call(this); };
  AudioNode.prototype.connect = function (dst, ...r) {
    if (dst instanceof AudioDestinationNode) { const c = dst.context; if (!c.__an) { c.__an = c.createAnalyser(); c.__an.fftSize = 2048; window.__an = c.__an; } orig.call(this, c.__an); }
    return orig.call(this, dst, ...r);
  };
  window.__rms = () => { const a = window.__an; if (!a) return 0; const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length); };
});
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const loud = async (ms = 1500) => { let m = 0; for (let i = 0; i < ms / 100; i++) { m = Math.max(m, await ev(() => window.__rms())); await page.waitForTimeout(100); } return +m.toFixed(4); };
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
ok(await ev(() => window.__capsule.musicTheme) === 'menu' || await ev(() => window.__capsule.musicTheme) == null, 'no music before a tap');
await page.tap('.logo'); await page.waitForTimeout(400);
ok(await ev(() => window.__capsule.musicTheme) === 'menu', 'menu theme after first tap');
const lMenu = await loud(2500); ok(lMenu > 0.003, 'menu music audible rms=' + lMenu);
await page.screenshot({ path: `${SCRATCH}/v23-${tag}-menu.png` });
await page.tap('#btnStart'); await page.waitForTimeout(2600);
ok(await ev(() => window.__capsule.musicTheme) === 'arena', 'skirmish -> arena theme');
const lArena = await loud(); ok(lArena > 0.003, 'arena audible rms=' + lArena);
await page.screenshot({ path: `${SCRATCH}/v23-${tag}-game.png` });
// Music button off -> silence (sfx not played meanwhile)
await page.evaluate(() => document.getElementById('btnMusic').click()); await page.waitForTimeout(1500);
ok(await ev(() => window.__capsule.settings.music) === false, 'top music button turns music off');
const lOff = await loud(1200); ok(lOff < 0.002, 'silent when off rms=' + lOff);
ok(await ev(() => document.querySelector('#soundRows [data-snd=fx] button').textContent) === '🔊', 'sound effects still on (separate)');
await page.evaluate(() => document.getElementById('btnMusic').click()); await page.waitForTimeout(300);
// menu: volume slider
await page.tap('#btnMenu'); await page.waitForTimeout(300);
ok(await ev(() => window.__capsule.musicTheme) === 'arena', 'opening menu mid-match keeps battle theme');
await page.screenshot({ path: `${SCRATCH}/v23-${tag}-menu-audio.png` });
await ev(() => { const r = document.querySelector('#soundRows [data-snd=music] input'); r.value = 20; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
await page.waitForTimeout(800);
const lLow = await loud(1500); ok(lLow > 0.0003 && lLow < lArena, 'volume 20% quieter rms=' + lLow);
ok(await page.textContent('#soundRows [data-snd=music] b') === '20%', 'volume label');
await page.tap('#soundRows [data-snd=music] button'); await page.waitForTimeout(200);
ok(await ev(() => document.getElementById('btnMusic').classList.contains('off')), 'menu OFF syncs top button');
await page.tap('#soundRows [data-snd=music] button'); await page.waitForTimeout(200);
// every ladder stage plays the same song (v2.235)
const prof = JSON.parse(await ev(() => localStorage.getItem('capsule.profile.v1')) || '{}');
await ev(() => { const p = JSON.parse(localStorage.getItem('capsule.profile.v1') || '{}'); p.ladder = { cleared: 4 }; localStorage.setItem('capsule.profile.v1', JSON.stringify(p)); });
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
ok(await ev(() => window.__capsule.settings.musicVol) === 0.2 && await ev(() => window.__capsule.settings.music) === true, 'music settings persist');
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(300);
for (let i = 0; i < 5; i++) {
  if (await ev(() => !document.getElementById('menu').classList.contains('hidden')) === false) { await page.tap('#btnMenu'); await page.waitForTimeout(300); }
  await page.tap(`#ladderBar .node >> nth=${i}`); await page.waitForTimeout(150);
  await ev(() => document.getElementById('btnRestart').classList.contains('hidden') ? document.getElementById('btnStart').click() : document.getElementById('btnRestart').click());
  await page.waitForTimeout(200); await fightIfAsked(page);
  await page.waitForTimeout(1500);
  const th = await ev(() => window.__capsule.musicTheme); const l = await loud(1200);
  ok(th === 'arena' && l > 0.0005, `ladder stage ${i + 1} -> ${th} rms=${l}`);
}
// win -> fades to menu theme after the stinger
await ev(() => { const c = window.__capsule; c.state.winner = 'player'; });
for (let i = 0; i < 2; i++) await ev(() => document.querySelector('#soundRows [data-snd=fx] button').click());
await page.waitForTimeout(4500);
ok(await ev(() => window.__capsule.musicTheme) === 'menu', 'after match -> menu theme');
console.log('oscillators created:', await ev(() => window.__oscs));
const errs = logs.filter(l => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
void prof; await browser.close();
