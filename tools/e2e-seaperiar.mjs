// v2.174 Seaperiar's drawings in the fight: every move uses its own, and a contact sheet of all poses in the water and on the quay.
// node tools/e2e-seaperiar.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, menuPages: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/seap-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(60); } return false; };
const mine = () => until(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy); }, null, 120000);
await page.goto(BASE + '?dev' + (classic ? '&art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await click('#btnChapters'); await wait(300); await click('#btnSeaFight'); await until(() => !!document.getElementById('svSkip')); await click('#svSkip'); await until(() => window.__capsule.started && window.__capsule.match.fight === 'serpent'); await wait(3000); await mine();
await ev(() => { const c = window.__capsule, b = c.state.units.find((u) => u.type === 'aethelSerpent'); window.__b = b; window.__v = c.views.get(b.id); window.__seen = {}; for (const u of c.state.units) if (u.team === 'player') u.hp = u.maxHp = 900;
  const f = () => { const i = window.__v.ink; if (i) window.__seen[i.state + (i.li || 0)] = 1; requestAnimationFrame(f); }; f(); });
if (!classic) {
  ok(await until(() => ['walk', 'attack', 'skill', 'windup', 'wave', 'flare', 'coil', 'hit', 'ko', 'dive'].every((k) => window.__v.ink.has(k)), null, 40000), 'all her drawings are loaded');
  if (process.env.POSES) for (const [k, n] of [['idle', 0], ['walk', 0], ['walk', 2], ['attack', 0], ['attack', 1], ['skill', 2], ['windup', 1], ['wave', 0], ['flare', 1], ['coil', 0], ['hit', 1], ['ko', 1], ['ko', 3], ['dive', 0], ['dive', 2], ['dive', 3]]) {
    await ev(([k, n]) => { const i = window.__v.ink; window.__tick = window.__tick || i.tick; i.tick = () => {}; i.setFrame(k); i.li = n; i.setView(1); const s = i.state; i.state = ''; i.state = s; i.view = 'back'; i.setView(1); }, [k, n]); await wait(120); await shot('pose-' + k + n);
  }
  await ev(() => { if (window.__tick) window.__v.ink.tick = window.__tick; window.__v.ink.setFrame('idle'); });
}
const saw = (k) => ev((q) => Object.keys(window.__seen).filter((s) => s.replace(/\d+$/, '') === q).length, k);
for (let r = 1; r <= 5; r++) {
  const t = await ev(() => { const t = window.__capsule.state.tell; return t && t.kind; }); if (t) { ok(classic || (await ev(() => window.__v.ink.state)) === (t === 'coil' ? 'flare' : 'windup'), 'she holds her pose for ' + t + ' ' + await ev(() => (window.__v.ink || {}).state)); await shot('tell-' + t); }
  await ev((t) => { delete window.__seen[t + '0']; void window.__capsule.endTurn(); }, t); if (t && !classic) { ok(await until((k) => !!window.__seen[k + '0'], t, 20000), 'and lets go: ' + t); await shot('strike-' + t); }
  if (!classic && r === 4) { ok(await until(() => { const a = [...window.__capsule.views.values()].find((v) => /-wa/.test(v.id)); return a && a.ink && a.ink.has('windup'); }, null, 60000), 'the archers have their drawings'); await wait(1500); ok(await ev(() => [...window.__capsule.views.values()].filter((v) => /-wa/.test(v.id) && v.root.visible).every((v) => v.ink.mat.userData.wade.value.x > 0.2)), 'and stand in the water'); await shot('archers'); } await wait(200); await mine();
}
if (!classic) for (const k of ['walk', 'attack', 'skill', 'dive']) console.log((await saw(k) ? 'PASS ' : 'NOTE ') + k + ' seen in her turns: ' + await saw(k) + ' drawings');
await ev(() => { const c = window.__capsule, s = c.state, b = window.__b, k = s.units.find((u) => u.type === 'kira'); s.tell = null; b.hp = 60; let best = null;
  for (let z = 0; z < s.board.length; z++) for (let x = 0; x < s.board.length; x++) if (s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && Math.abs(u.x - x) < 1 && Math.abs(u.z - z) < 1) && !(x >= b.x && x <= b.x + 1 && z >= b.z && z <= b.z + 1)) { const d = Math.hypot(x - b.x, z - b.z); if (!best || d < best[0]) best = [d, x, z]; }
  k.x = best[1]; k.z = best[2]; window.__at = best; c.syncViews(); b.hp = 60; void c.attack(k.id, b.id); });
if (!classic) ok(await until(() => window.__v.ink.state === 'hit' || Object.keys(window.__seen).some((s) => /^hit/.test(s)), null, 15000), 'she flinches when hit'); await mine(); await wait(700);
await ev(() => { const c = window.__capsule, s = c.state, b = window.__b, k = s.units.find((u) => u.type === 'kira'); b.hp = 1; k.acted = null; k.attackedAt = null; s.ap = 9; for (const u of s.units) if (u.type === 'kira') u.actsAt = null; let best = null;
  for (let z = 0; z < s.board.length; z++) for (let x = 0; x < s.board.length; x++) if (s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u !== k && u.x === x && u.z === z) && !(x >= b.x && x <= b.x + 1 && z >= b.z && z <= b.z + 1)) { const d = Math.hypot(x - b.x - .5, z - b.z - .5); if (!best || d < best[0]) best = [d, x, z]; }
  k.x = best[1]; k.z = best[2]; c.syncViews(); void c.attack(k.id, b.id); });
if (!classic) { ok(await until(() => window.__v.ink.state === 'ko', null, 15000), 'beaten: she slumps'); await wait(900); await shot('ko'); }
ok(await until(() => !window.__b.alive && !window.__v.root.visible, null, 20000), 'and sinks out of sight');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
