// v2.224 Kwame's drawings on the board (Valen fight): idle, step, hit, attack, String Loop, fall; pictures in $SCRATCH/kwame-<tag>-*.png
// Usage: node tools/e2e-kwameart.mjs 390 844 portrait   (URL env without a query for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(60); } return false; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/kwame-${tag}-${n}.png` }), click = (s) => ev((q) => document.querySelector(q).click(), s);
await page.goto(BASE + '?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); await click('#btnValenFight');
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'valen'), 'the fight starts'); await until(() => window.__capsule.spriteLoadsLeft() === 0); await wait(2500);
const seen = () => ev(() => { const c = window.__capsule, u = c.state.units.find((q) => q.type === 'warKwame'); return c.views.get(u.id).ink.state; });
const id = await ev(() => {
  const c = window.__capsule, s = c.state, k = s.units.find((u) => u.type === 'warKwame'), v = s.units.find((u) => u.type === 'valenBoss');
  for (let z = 2; z < 8; z++) for (let x = 2; x < 8; x++) s.board[z][x] = 'Plains'; let n = 0; for (const u of s.units) if (u !== k && u !== v && u.x > 1 && u.x < 8 && u.z > 1 && u.z < 8) { u.x = n++; u.z = s.board.length - 1; }
  k.x = 3; k.z = 5; v.x = 6; v.z = 4; s.ap = 8; c.syncViews(); c.select(k.id); return k.id;
});
await wait(900); const loops = await ev((i) => Object.keys(window.__capsule.views.get(i).ink.entry.loops), id); console.log(loops.join(' ')); ok(['idle', 'walk', 'hit', 'attack', 'skill', 'ko'].every((x) => loops.includes(x)), 'all states are drawn'); await shot('idle');
const tap = async (x, z) => { const q = await ev((o) => window.__capsule.screenOf(o.x, o.z), { x, z }); await (w < 1000 ? page.touchscreen.tap(q.x, q.y) : page.mouse.click(q.x, q.y)); };
const during = async (state, name, delay = 0) => { const got = await until(([i, s]) => window.__capsule.views.get(i).ink.state === s, [id, state], 9000); if (delay) await wait(delay); await shot(name); ok(got, name + ' is shown'); };
await tap(5, 4); await during('walk', 'walk'); await until(() => !window.__capsule.busy); await wait(700);
await click('#btnAbility'); await wait(1200); await tap(6, 4); await wait(500); await click('#btnAbility'); await during('skill', 'skill', 500); await until(() => !window.__capsule.busy); await wait(900); await shot('tied'); ok(await until(([i]) => window.__capsule.views.get(i).ink.state === 'idle', [id], 6000), 'stands again');
await ev((i) => { const c = window.__capsule; c.select(i); }, id); await wait(500); await tap(6, 4); await wait(500); await click('#btnAttack'); await during('attack', 'attack', 60); await until(() => !window.__capsule.busy, null, 20000); await wait(800);
for (const [s, d] of [['hit', 120], ['ko', 700]]) { await ev(([i, q]) => window.__capsule.views.get(i).ink.play(q), [id, s]); await wait(d); await shot(s); }
const bad = logs.filter((l) => !/^\[warning\]/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close();
