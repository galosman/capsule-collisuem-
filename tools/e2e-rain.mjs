// v2.193 real rain: in the rainy cities, rooms and battle maps, nowhere else; on its own Rain slider (v2.202), quiet under the music.
// Usage: node tools/e2e-rain.mjs 390 844 portrait   (URL env var for the live site without a query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch } from './lib.mjs';
const [w, h] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844)], BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch(['--autoplay-policy=no-user-gesture-required']), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = [], files = []; watch(page, logs, {}); page.on('request', (r) => { if (/rain\//.test(r.url())) files.push(r.url().split('/').pop()); });
await page.addInitScript(() => {
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...r) { if (dst instanceof AudioDestinationNode) { if (!window.__an) { window.__an = dst.context.createAnalyser(); window.__an.fftSize = 32768; } orig.call(this, window.__an); } return orig.call(this, dst, ...r); };
  window.__db = () => { const d = new Float32Array(32768); window.__an.getFloatTimeDomainData(d); return 10 * Math.log10(d.reduce((s, v) => s + v * v, 0) / d.length + 1e-12); };
});
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(80); } return false; };
const rain = () => ev(() => window.__capsule.rain()), falls = (f) => until((q) => { const r = window.__capsule.rain(); return q ? r && r.playing && r.file === q : !r; }, f, 15000);
const slide = async (id, v) => { await ev(([id, v]) => { const r = document.querySelector('#soundRows [data-snd=' + id + '] input'); r.value = v; for (const k of ['input', 'change']) r.dispatchEvent(new Event(k, { bubbles: true })); }, [id, v]); await wait(500); };
const db = async () => { const v = []; for (let i = 0; i < 5; i++) { v.push(await ev(() => window.__db())); await wait(300); } return +v.sort((a, b) => a - b)[2].toFixed(1); };
await page.goto(BASE + '?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule, null, 90000); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await page.touchscreen.tap(w / 2, 60); await wait(500); ok(!(await rain()) && !files.length, 'the menu is dry, nothing loaded');
await slide('music', 0);
await ev(() => document.querySelector('#segMode button[data-v=story]').click()); await wait(300);
const loud = {};
for (const [id, file] of [['therma', 'medium'], ['outskirts', 'medium'], ['south', 'light'], ['warroom', 'medium'], ['bar', 'medium'], ['square', null]]) {
  await ev((z) => { window.__capsule.explore().goTo(z); document.getElementById('btnStart').click(); }, id); await until((z) => { const e = window.__capsule.explore(); return e.active && e.zone.id === z; }, id);
  ok(await falls(file), id + ': ' + JSON.stringify(await rain())); await wait(3500); while (await ev(() => window.__capsule.explore().scene)) { await ev(() => window.__capsule.explore().skipScene()); await wait(400); }
  if (file) { loud[id] = await db(); console.log('     loudness', loud[id], 'dB'); }
  if (id === 'therma') {   // against the music at its usual loudness, and the sliders
    await slide('rain', 0); ok(await falls(null), 'rain off = no rain'); await slide('music', 60); await wait(3000); const m = []; for (let i = 0; i < 4; i++) m.push(await db()); console.log('     the city\'s music alone', Math.max(...m), 'dB');
    ok(loud.therma < Math.max(...m) - 6, 'the rain stays well under the music'); await slide('music', 0); await slide('fx', 0); await slide('rain', 50); ok(await falls('medium'), 'rain on again, effects off'); await wait(2500);
    await slide('rain', 100); await wait(500); const q = await db(); ok(q > loud.therma + 9 && q < loud.therma + 15, 'rain at 100% (the old loudness): ' + q + ' dB'); await slide('rain', 50); await slide('fx', 100);
  }
  await ev(() => window.__capsule.explore().exit()); ok(await falls(null), id + ': gone in the menu');
}
ok(loud.warroom < loud.therma - 2 && loud.south < loud.therma, 'softer indoors and in the South');
await ev(() => document.getElementById('btnPractice').click()); await until(() => window.__capsule.started);
for (const [id, file] of [['azurea', 'medium'], ['khemet', null], ['south', 'light']]) { await ev((m) => window.__capsule.practice().act('map', m), id); await until((m) => window.__capsule.state.arena === m, id); ok(await falls(file), 'battle on ' + id + ': ' + JSON.stringify(await rain())); }
await ev(() => window.__capsule.quit()); ok(await falls(null), 'dry again in the menu');
await slide('music', 60);
await ev(() => document.querySelector('#segMode button[data-v=story]').click()); await wait(200); await ev(() => document.querySelector('#btnOrigins').click()); await wait(400);
await ev(() => document.querySelector('.cgO [data-o=therma]').click()); await wait(200); await ev(() => { const y = document.querySelector('.cgP [data-p="0"]'); if (y) y.click(); document.querySelector('#cgGo').click(); });
ok(await until(() => (window.__capsule.stills() || {}).shot === 0), 'Therma\'s opening'); await wait(1500); ok(files.includes('heavy.mp3') && !(await rain()), 'the full rain under the pictures, only once'); console.log('     with the talking music', await db(), 'dB');
for (let i = 0; i < 60 && !(await ev(() => !!document.querySelector('#svSkip'))); i++) { await page.mouse.click(w / 2, h / 2); await wait(500); }
await wait(800); ok(!(await rain()), 'the movie has its own sound'); await ev(() => document.querySelector('#svSkip').click());
await until(() => window.__capsule.explore().zone.id === 'blastStreet'); ok(await falls('heavy'), 'the street after it: ' + JSON.stringify(await rain()));
ok(new Set(files).size === 3, 'three recordings'); const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
