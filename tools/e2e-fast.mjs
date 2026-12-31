// v2.252 snappy dashes + freeze on every hit. Timings are printed (before: ROOT=<old checkout> node tools/e2e-fast.mjs ...).
// Usage: SCRATCH=/tmp/x node tools/e2e-fast.mjs 390 844 tag   (URL env without a query for the live site, ART=classic)
import path from 'path'; const ROOT = process.env.ROOT || path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/fast-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(60); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev' + (process.env.ART ? '&art=' + process.env.ART : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.timing = 'auto'; c.settings.battleSpeed = 1; c.quality().set('low'); c.profile.setTeam(['ironKnight', 'flameDragon', 'forestGolem', 'shadowFiend', 'briarbow']); });
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(() => window.__capsule.started && !window.__capsule.busy); await wait(2500);
// An empty field: everybody of theirs far away with lots of health, one of yours alone in the middle.
const set = (type, x, z, foe, ap = 12) => ev(([ty, x, z, foe, ap]) => { const c = window.__capsule, s = c.state; for (const r of s.board) r.fill('Plains');
  const put = (u, x, z) => { u.x = x; u.z = z; u.alive = true; const p = c.world(x, z), v = c.views.get(u.id); v.root.position.copy(p); v.root.visible = true; }; let i = 0, j = 0; const N = s.board.length;
  const a = s.units.find((u) => u.team === 'player' && u.type === ty), foes = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol');
  for (const u of s.units) { if (u.type === 'symbol' || u === a) continue; if (u.team === 'player') put(u, i++, N - 1); else put(u, N - 1 - j++, 0); u.status = {}; for (const k of ['movedAt', 'attackedAt', 'acted', 'loud', 'stealth', 'dodge']) delete u[k]; }
  for (const k of ['movedAt', 'attackedAt', 'acted']) delete a[k]; a.status = {}; a.hp = a.maxHp; put(a, x, z); let d = null; if (foe) { d = foes[0]; put(d, foe[0], foe[1]); d.maxHp = Math.max(d.maxHp, 300); d.hp = foe[2] || 300; } s.ap = ap; s.turn = 'player'; c.refresh(); c.select(a.id); return { a: a.id, d: d && d.id, others: s.units.filter((u) => u.team === 'player' && u !== a && u.type !== 'symbol').map((u) => u.id) }; }, [type, x, z, foe, ap]);
// How long something keeps the controls locked, measured in the page.
const busyFor = (go, arg) => ev(async ([src, arg]) => { const c = window.__capsule, t = performance.now(); (0, eval)('(' + src + ')')(arg); await new Promise((r) => { const f = () => (c.busy ? requestAnimationFrame(f) : r()); f(); }); return Math.round(performance.now() - t); }, [go.toString(), arg]);
const N = await ev(() => window.__capsule.state.board.length), m = N >> 1;
for (const [type, dx] of [['shadowFiend', 2], ['forestGolem', 2], ['flameDragon', 2], ['ironKnight', 1]]) {
  const q = await set(type, m - 1, m, null); await wait(500);
  const ms = await busyFor(([dx]) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === c.selected); c.tapTile(u.x + dx, u.z); c.tapTile(u.x + dx, u.z); }, [dx]);
  const at = await ev((id) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === id), p = c.views.get(id).root.position, g = c.world(u.x, u.z); return { x: u.x, off: Math.hypot(p.x - g.x, p.z - g.z, p.y - g.y) }; }, q.a);
  ok(at.x === m - 1 + dx && at.off < 0.02, `${type} moved ${dx} in ${ms} ms and stands exactly on the tile`);
}
for (const [type, range] of [['ironKnight', 1], ['briarbow', 3]]) {
  const q = await set(type, m - 1, m, [m - 1 + range, m]); await wait(500);
  const ms = await busyFor((q) => window.__capsule.attack(q.a, q.d), q); console.log(type, 'attack: controls locked for', ms, 'ms');
  ok(await ev(() => window.__capsule.polish().freezeUntil > 0), 'the hit froze the picture');
}
const bad = logs.filter((l) => /error/i.test(String(l)) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | ')); await browser.close();
