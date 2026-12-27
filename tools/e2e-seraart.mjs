// v2.187 grown Seraphina's drawings: her ULT as the commander, then walk, attack, skill, hit and the knock-out as a piece on the board.
// node tools/e2e-seraart.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, menuPages: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/seraart-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const mine = () => until(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy); }, null, 120000);
const spy = (find) => ev((f) => { const c = window.__capsule, u = c.state.units.find((q) => q.team === 'player' && (q.type === f || q.cmd === f)); window.__u = u; window.__v = c.views.get(u.id); window.__seen = {}; if (!window.__spy) { window.__spy = 1; const g = () => { const i = window.__v.ink; if (i) window.__seen[i.state + (i.li || 0)] = 1; requestAnimationFrame(g); }; g(); } }, find);
const saw = (k) => ev((q) => Object.keys(window.__seen).filter((s) => s.replace(/\d+$/, '') === q).length, k);
await page.goto(BASE + '?dev' + (classic ? '&art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600); console.log('version', await ev(() => window.__capsule.version));
// 1. the commander: idle and the power-up of her ULT
await ev(() => window.__capsule.profile.setCommander('seraphina')); await click('#segMode button[data-v=skirmish]'); await wait(300); await click('#btnStart'); await until(() => window.__capsule.started); await wait(2500); await mine(); await spy('seraphina');
if (!classic) {
  ok(await until(() => ['walk', 'attack', 'hit', 'ko', 'ult', 'skill', 'bend', 'kneel', 'sit', 'lean', 'lie'].every((k) => window.__v.ink.has(k)), null, 40000), 'all her drawings are loaded');
  await wait(1500); ok(await saw('idle') >= 3, 'her fire burns while she stands: ' + await saw('idle')); await shot('commander');
}
await ev(() => { const c = window.__capsule, u = c.state.units.find((q) => q.team === 'player' && q.type !== 'symbol'); c.state.ult.player.meter = 999; void c.useUlt({ unitId: u.id }); });
if (!classic) ok(await until(() => window.__v.ink.state === 'ult' && window.__v.ink.li >= 3, null, 20000), 'her ULT powers the fire up'); await shot('ult'); if (!classic) { ok(await until(() => window.__v.ink.state === 'release', null, 20000), 'and lets it go'); await shot('release'); } await wait(3000); await mine();
// 2. a piece on the board (The Night Walk, only the fight)
await ev(() => window.__capsule.quit()); await wait(800); await click('#segMode button[data-v=story]'); await click('#btnChapters'); await wait(300); await click('#btnBeakFight'); await until(() => window.__capsule.started && window.__capsule.match.fight === 'beak'); await wait(3000); await mine(); await spy('huntSeraphina');
const near = () => ev(() => { const c = window.__capsule, s = c.state, b = s.units.find((u) => u.type === 'beakBoss'), k = window.__u; k.acted = null; k.attackedAt = null; k.actsAt = null; k.abilityUsed = null; s.ap = 9; b.hp = b.maxHp; b.x = k.x; b.z = k.z - 1; for (const u of s.units) if (u !== b && u !== k && u.alive && u.x === b.x && u.z === b.z) { u.x = 0; u.z = 0; } c.syncViews(); return b.id; });
const id = await near(); void ev((b) => { void window.__capsule.attack(window.__u.id, b); }, id);
if (!classic) { ok(await until(() => window.__v.ink.state === 'attack' && window.__v.ink.li === 2, null, 15000), 'she attacks'); await shot('attack'); }
await wait(1500); await mine(); if (!classic) await until(() => window.__v.ink.state === 'idle', null, 8000);
if (!classic) { await ev(() => { const v = window.__v, i = v.ink; window.__tick = i.tick; i.tick = () => {}; }); for (const [k, n] of [['walk', 0], ['hit', 1], ['ko', 2], ['ko', 5]]) { await ev(([k, n]) => { const i = window.__v.ink; i.play(k, n); i.setFrame(k); i.li = n; i.setView(1); i.view = 'back'; i.setView(1); }, [k, n]); await wait(150); await shot('pose-' + k + n); } await ev(() => { window.__v.ink.tick = window.__tick; window.__v.ink.setFrame('idle'); }); }
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
