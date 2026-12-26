// v2.148 Cleo's prologue, the cold version: hood up through the market, her brother behind her, Justin's scene at the table, the fight.
// Usage: node tools/e2e-cold.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, PART=2 starts at the office)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/cold-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(60); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel), ready = () => until(() => !!window.__capsule, null, 40000);
const scene = (id, ms = 9000) => until((q) => window.__capsule.explore().scene === q, id, ms);
const read = async (id, pics = {}) => { ok(await scene(id), 'scene ' + id); const said = [];
  for (let i = 0; i < 40 && (await ev(() => window.__capsule.explore().scene)) === id; i++) { await wait(60); await ev(() => window.__capsule.explore().advance()); await wait(120); said.push(await page.textContent('#xName') + ': ' + await page.textContent('#xText')); if (pics[i]) { await wait(500); await shot(pics[i]); } await ev(() => window.__capsule.explore().advance()); await wait(60); } return said; };
const act = async (id) => { ok(await until((q) => { const n = window.__capsule.explore().near; return n && n.e.id === q; }, id, 20000), 'next to ' + id); await click('#xAct'); };
const go = async (x, z, name) => { ok(await ev(([x, z]) => window.__capsule.explore().tapGround(x, z), [x, z]), 'a way to ' + x + '/' + z); const t = Date.now(), seen = new Set(); let pic = 0;
  while (Date.now() - t < 90000) { const s = await ev(() => { const e = window.__capsule.explore(); return { x: e.me.x, z: e.me.z, m: e.me.moving, scene: e.scene, b: [...document.querySelectorAll('#xBubbles .xb')].filter((q) => q.style.display !== 'none').map((q) => q.textContent).filter((q) => q.length > 1) }; }); for (const q of s.b) { if (!seen.has(q) && pic < 3) await shot(name + pic++); seen.add(q); } if (s.scene || Math.hypot(s.x - x - 0.5, s.z - z - 0.5) < 0.9 || (!s.m && Date.now() - t > 6000)) break; await wait(60); } return [...seen]; };
const open = async () => { await click('#segMode button[data-v=story]'); await wait(200); await click('#btnOrigins'); await wait(300); };
if (process.env.PART !== '2') { await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await open(); ok(/COMING SOON/.test(await page.textContent('.cgO [data-o=cleo]')), 'a regular player sees COMING SOON'); }
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await open(); await click('.cgO [data-o=cleo]'); await click('.cgP [data-p="0"]'); await wait(300); await ev(() => document.querySelector('.cgO [data-o=cleo]').scrollIntoView({ block: 'center' })); await wait(300); await shot('pick'); await click('#cgGo');
ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'the prologue starts'); await wait(1500);
ok(await ev(() => window.__capsule.explore().zone.id === 'marketCold'), 'in the market');
await read('cold-lift', { 0: 'lift', 4: 'hands' }); await wait(700); await shot('start'); console.log('render', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())));
if (process.env.PART === '2') { await ev(() => { const m = window.__capsule.mission; for (const q of ['cold-guard', 'cold-dealer', 'cold-noble', 'cold-out', 'cold-bridge']) m.set('seen:' + q); const e = window.__capsule.explore(); e.me.x = 22; e.me.z = 21.5; e.exit(); }); await wait(500); await click('#btnOrigins'); await wait(300); await click('.cgO [data-o=cleo]'); await click('#cgGo'); await wait(1500); } else {
  await go(5, 17, 'walkA'); await act('gate'); await read('cold-guard', { 0: 'guard', 3: 'daughter' });
  let s = await go(11, 6, 'walkB'); console.log('said', s.join(' | ')); ok(s.some((q) => /looking/.test(q)), 'they whisper on the way'); await act('dealer'); await read('cold-dealer', { 1: 'dealer' });
  s = await go(27, 6, 'walkC'); console.log('said', s.join(' | ')); await act('noble'); await read('cold-noble', { 1: 'noble' });
  await page.keyboard.press('c'); await wait(900); await shot('behind'); await page.keyboard.press('c'); await wait(400);
  await ev(() => window.__capsule.explore().tapGround(24, 6)); await read('cold-bridge', { 0: 'bridge', 6: 'proud' });
}
const s2 = await go(28, 20, 'walkD'); console.log('said', s2.join(' | '));
ok(await scene('cold-office') && await ev(() => window.__capsule.musicTheme) === 'darkTalk', 'Midnight Quota at the Bond Table'); await read('cold-office', { 0: 'teller', 2: 'sits' }); const j = await read('cold-table', { 0: 'cleo', 4: 'orb', 11: 'safe' }); console.log(j.join('\n')); ok(j.length === 12, 'Justin\'s scene, ' + j.length + ' lines'); ok(await ev(() => window.__capsule.musicTheme) === 'darkTalk', 'still the same song'); await read('cold-guards', { 0: 'guards', 6: 'stands' });
ok(await until(() => window.__capsule.match.mode === 'mission' && window.__capsule.state.units.length === 5, null, 15000), 'the fight'); await wait(3200); await shot('fight');
await click('#btnDevWin'); await until(() => !document.getElementById('result').classList.contains('hidden'), null, 20000); await wait(900); await shot('won'); await ev(() => { const b = [...document.querySelectorAll('#result button')].filter((q) => q.offsetParent && !q.disabled); (b.find((q) => /CONTINUE|BACK|STORY/i.test(q.textContent)) || b[0]).click(); });
await read('cold-bond', { 3: 'bond', 7: 'look' });
ok(await until(() => !!document.getElementById('wmOv') || !!document.getElementById('cgDone'), null, 15000), 'YOU ARE HERE'); await wait(4200); await shot('map');
for (let i = 0; i < 20 && !(await ev(() => !!document.getElementById('cgDone'))); i++) { await ev(() => { const o = document.getElementById('wmOv'); if (o) o.click(); }); await wait(500); }
ok(await ev(() => /PROLOGUE COMPLETE/.test(document.getElementById('cgDone').textContent)), 'PROLOGUE COMPLETE'); await wait(400); await shot('done'); await click('#cgGo'); await wait(2500);
ok(await ev(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'market' && window.__capsule.campaign.done('cleo')), 'back in the walkable market, saved');
await ev(() => { const e = window.__capsule.explore(); if (e.scene) e.skipScene(); }); await wait(400); await ev(() => { const m = window.__capsule.explore().me; m.x = 29.5; m.z = 23.7; }); await wait(600); await click('#xAct'); ok(await until(() => window.__capsule.mission && window.__capsule.explore().zone.id === 'marketCold'), 'the Bond Table in the market starts it');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
