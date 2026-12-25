// v2.146 Cleo's prologue: the wagon through the market, the run, Justin's scene with the teller, the fight, the bond.
// Usage: node tools/e2e-wagon.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic,
// PART=2 starts at the run)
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
const shot = (n) => page.screenshot({ path: `${SCRATCH}/wg-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(60); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel), ready = () => until(() => !!window.__capsule, null, 40000);
const scene = (id, ms = 9000) => until((q) => window.__capsule.explore().scene === q, id, ms);
// Reads a scene to its end; pics = { line number: screenshot name }
const read = async (id, pics = {}) => { ok(await scene(id), 'scene ' + id); const said = [];
  for (let i = 0; i < 40 && (await ev(() => window.__capsule.explore().scene)) === id; i++) { await wait(60); await ev(() => window.__capsule.explore().advance()); await wait(120); said.push(await page.textContent('#xName') + ': ' + await page.textContent('#xText')); if (pics[i]) { await wait(pics[i] === 'unroll' ? 2600 : 500); await shot(pics[i]); } await ev(() => window.__capsule.explore().advance()); await wait(60); } return said; };
const act = async (id) => { ok(await until((q) => { const n = window.__capsule.explore().near; return n && n.e.id === q; }, id, 20000), 'next to ' + id); await click('#xAct'); };
const go = async (x, z, stop, ms = 90000) => { ok(await ev(([x, z]) => window.__capsule.explore().tapGround(x, z), [x, z]), 'a way to ' + x + '/' + z); const t = Date.now(), seen = new Set(); let far = 0, i = 0;
  while (Date.now() - t < ms) { const s = await ev(() => { const e = window.__capsule.explore(), a = e.haul.at; return { x: e.me.x, z: e.me.z, m: e.me.moving, scene: e.scene, d: a ? Math.hypot(a.x - e.me.x, a.z - e.me.z) : 0, b: [...document.querySelectorAll('#xBubbles .xb')].map((q) => q.textContent).filter((q) => q.length > 1) }; }); far = Math.max(far, s.d); s.b.forEach((q) => seen.add(q)); if (stop && i++ % 25 === 12) await shot(stop + i); if (s.scene || Math.hypot(s.x - x - 0.5, s.z - z - 0.5) < 0.9 || (!s.m && Date.now() - t > 6000)) break; await wait(60); } return { far, seen: [...seen] }; };
await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await wait(200); await click('#btnOrigins'); await wait(300);
ok(/COMING SOON/.test(await page.textContent('.cgO [data-o=cleo]')), 'a regular player sees COMING SOON');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); await click('#btnOrigins'); await wait(300); await click('.cgO [data-o=cleo]'); await click('.cgP [data-p="0"]'); await wait(300); await ev(() => document.querySelector('.cgO [data-o=cleo]').scrollIntoView({ block: 'center' })); await wait(300); await shot('pick'); await click('#cgGo');
ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'the prologue starts'); await wait(1500);
await read('wag-lift', { 1: 'lift', 5: 'carpet' }); await wait(700); await shot('start'); console.log('render', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())));
let r;
if (process.env.PART === '2') { await ev(() => { const m = window.__capsule.mission; for (const q of ['wag-guard', 'wag-buyer', 'wag-noble', 'wag-bridge', 'wag-wheel']) m.set('seen:' + q); m.set('bump:1'); m.set('bump:2'); const e = window.__capsule.explore(); e.me.x = 24.8; e.me.z = 8.6; e.exit(); }); await wait(500); await click('#btnOrigins'); await wait(300); await click('.cgO [data-o=cleo]'); await click('#cgGo'); } else {
r = await go(5, 17, 'walkA'); await act('gate'); await read('wag-guard', { 0: 'guard', 6: 'luxury' });
r = await go(11, 6, 'walkB'); console.log('said', r.seen.join(' | '), 'rope', r.far.toFixed(2)); ok(r.far < 1.7, 'the wagon keeps up'); ok(r.seen.length >= 2, 'they talk on the way'); await act('buyer'); await read('wag-buyer', { 3: 'buyer' });
r = await go(27, 6, 'walkC'); console.log('said', r.seen.join(' | ')); await act('noble'); await read('wag-noble', { 1: 'noble' });
const bumps = await ev(() => window.__capsule.explore().haul.bumps()); ok(bumps >= 2, 'bumps so far: ' + bumps);
await ev(() => window.__capsule.explore().haul.bump()); await wait(250); await shot('bump'); await page.keyboard.press('c'); await wait(900); await shot('behind'); await page.keyboard.press('c'); await wait(400);
await ev(() => window.__capsule.explore().tapGround(24, 6)); await read('wag-wheel', { 0: 'wheel', 2: 'ow' });
}
ok(await until(() => !!window.__capsule.explore().haul.dash), 'the run starts'); await wait(500); await shot('dash0');
// stand still: they get him, and it starts over
ok(await until(() => /THEY LOOKED INSIDE/.test(document.body.textContent), null, 20000), 'standing still = caught'); await wait(200); await shot('caught');
ok(await until(() => { const e = window.__capsule.explore(); return e.haul.dash && e.haul.dash.t < 1 && !e.busy; }), 'and it starts again'); r = await go(27, 21, 'dash', 40000); console.log('said', r.seen.join(' | '));
await read('wag-office', { 1: 'teller', 2: 'wait', 3: 'unroll' }); const j = await read('wag-out', { 0: 'cleo', 4: 'orb', 9: 'safe' }); console.log(j.join('\n')); ok(j.length === 12 || j.length === 11, 'Justin\'s scene, ' + j.length + ' lines'); await read('wag-guards', { 0: 'guards' });
ok(await until(() => window.__capsule.match.mode === 'mission' && window.__capsule.state.units.length === 5, null, 15000), 'the fight: ' + await ev(() => window.__capsule.state.units.map((u) => u.type).join(' '))); await wait(3200); await shot('fight');
await ev(() => window.__capsule.select(window.__capsule.state.units.find((u) => u.type === 'cleoBrother').id)); await wait(700); await shot('fight2');
ok(await page.isVisible('#btnDevWin'), 'dev WIN is there'); await click('#btnDevWin'); await until(() => !document.getElementById('result').classList.contains('hidden'), null, 20000); await wait(900); await shot('won'); await ev(() => { const b = [...document.querySelectorAll('#result button')].filter((q) => q.offsetParent && !q.disabled); (b.find((q) => /CONTINUE|BACK|STORY/i.test(q.textContent)) || b[0]).click(); });
const end = await read('wag-bond', { 3: 'sign', 4: 'warm' }); ok(end.some((l) => /bump/.test(l) && !/\{n\}/.test(l)), 'she counted: ' + end.find((l) => /bump/.test(l)));
ok(await until(() => !!document.getElementById('wmOv') || !!document.getElementById('cgDone'), null, 15000), 'YOU ARE HERE'); await wait(4200); await shot('map');
for (let i = 0; i < 20 && !(await ev(() => !!document.getElementById('cgDone'))); i++) { await ev(() => { const o = document.getElementById('wmOv'); if (o) o.click(); }); await wait(500); }
ok(await ev(() => /PROLOGUE COMPLETE/.test(document.getElementById('cgDone').textContent)), 'PROLOGUE COMPLETE'); await wait(400); await shot('done'); await click('#cgGo'); await wait(2500);
ok(await ev(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'market' && window.__capsule.campaign.done('cleo')), 'back in the walkable market, saved'); await shot('after');
// the locked Bond Table opens it again
await ev(() => { const e = window.__capsule.explore(); if (e.scene) e.skipScene(); }); await wait(400); await ev(() => { const m = window.__capsule.explore().me; m.x = 29.5; m.z = 23.7; }); await wait(600); await click('#xAct'); ok(await until(() => window.__capsule.mission && window.__capsule.explore().zone.id === 'marketWagon'), 'the Bond Table in the market starts it');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
