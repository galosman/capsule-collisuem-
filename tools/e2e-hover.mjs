// v2.203: a flyer stops over water, gets the "land now" sign, is forced down and is Tired for a turn; the enemy's too.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-hover.mjs 390 844 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
watch(page, logs, { pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : ''), { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 40000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(80); } return false; };
const calm = () => { const c = window.__capsule; return c.started && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; };
await until(() => window.__capsuleReady); await ev(() => document.getElementById('btnStart').click()); ok(await until(calm), 'fight started');
// only the Dragon and the bases are left on our side; a strip of water in front of it. The foes stand frozen far away.
const id = await ev(() => {
  const C = window.__capsule, s = C.state, d = s.units.find((u) => u.id === 'player-flameDragon'); s.board = s.board.map((r, z) => r.map(() => (z === 4 || z === 3 ? 'Water' : 'Plains')));
  for (const u of s.units) { if (u.type === 'symbol' || u === d) continue; if (u.team === 'player') { u.alive = false; u.hp = 0; } }
  d.x = 4; d.z = 5; const v = C.views.get(d.id), p = C.screenOf; void p; v.root.position.copy(C.views.get(d.id).root.position); C.refresh(); return d.id;
});
const tap = async (x, z) => { const p = await ev(([a, b]) => window.__capsule.screenOf(a, b), [x, z]); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(500); };
const S = () => ev((q) => { const s = window.__capsule.state, u = s.units.find((k) => k.id === q), v = window.__capsule.views.get(q); return { x: u.x, z: u.z, hover: u.hover || 0, tired: !!(u.status && u.status.tired), over: s.board[u.z][u.x], ap: s.ap, signs: ['land', 'tired'].filter((k) => v.status && v.status[k]), lift: v.lift || 0, hint: document.getElementById('hint').textContent, turn: s.turn, n: s.turnNumber }; }, id);
const still = () => ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'enemy') u.frozen = { by: 'none' }; });   // they just stand there
const end = async () => { await still(); const n = (await S()).n; await ev(() => document.getElementById('btnEnd').click()); await page.waitForTimeout(250); const msg = (await S()).hint; if (await ev(calm)) await ev(() => document.getElementById('btnEnd').click()); await until((k) => { const c = window.__capsule; return c.state.turnNumber > k && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; }, 60000, n); return msg; };
await still(); await ev((q) => window.__capsule.select(q), id); await page.waitForTimeout(400);
await tap(4, 4); let s = await S(); ok(/Over water for 1 turn/.test(s.hint), 'first tap warns: ' + s.hint);
await tap(4, 4); await until((q) => window.__capsule.state.units.find((u) => u.id === q).z === 4 && !document.getElementById('btnEnd').disabled, 15000, id); await page.waitForTimeout(900); s = await S();
ok(s.over === 'Water' && s.lift > 0.15, 'it hovers over the water, lifted ' + s.lift.toFixed(2)); ok(!s.signs.length, 'no sign on the first turn');
await page.screenshot({ path: SCRATCH + '/hover-' + tag + '-1.png' });
await end(); s = await S(); ok(s.z === 4 && s.hover === 1 && s.signs.includes('land'), 'next turn: still there, with the land-now sign');
await ev((q) => window.__capsule.select(q), id); await page.waitForTimeout(500); s = await S(); ok(/Fly back to land/.test(s.hint), 'hint: ' + s.hint); await page.screenshot({ path: SCRATCH + '/hover-' + tag + '-2.png' });
const msg = await end(); ok(/will drop and be Tired/.test(msg), 'END TURN asks first: ' + msg);
s = await S(); ok(s.over === 'Plains' && s.tired && s.signs.includes('tired') && !s.signs.includes('land') && s.lift < 0.05, 'forced down at ' + s.x + ',' + s.z + ' and Tired');
const drawn = await ev((q) => { const C = window.__capsule, v = C.views.get(q), u = C.state.units.find((k) => k.id === q), a = C.screenOf(u.x, u.z); void a; return Math.round(v.root.position.x * 10) / 10 + ',' + Math.round(v.root.position.z * 10) / 10; }, id); console.log('     drawn at ' + drawn);
await ev((q) => window.__capsule.select(q), id); await page.waitForTimeout(500); s = await S(); ok(/is Tired/.test(s.hint), 'hint: ' + s.hint); await page.screenshot({ path: SCRATCH + '/hover-' + tag + '-3.png' });
const log = await ev(() => JSON.stringify(window.__capsule.logRows())); ok(/over water too long/.test(log), 'written in the battle log');
await end(); s = await S(); ok(!s.tired && !s.signs.length, 'rested a turn later');
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 2).join('|')); await browser.close();
