// v2.61 test (e2e-closecam): the close battle camera. Big tiles on every board size, a picked piece always shows
// every tile it can use, real taps land, drag slides, pinch zooms, CAM cycles, enemy actions stay on screen.
// Usage: node tools/e2e-closecam.mjs W H tag [map] [squad]   (URL env for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag, map, squad] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait', process.argv[5] || 'khemet', Number(process.argv[6] || 5)];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
// an old save that still says 'tac' (the previous default) must land in the close view
await page.addInitScript(([map, squad]) => { if (!localStorage.getItem('capsule.settings.v2')) localStorage.setItem('capsule.settings.v2', JSON.stringify({ map, squad, mode: 'skirmish', cam: 'tac' })); }, [map, squad]);
await page.goto(process.env.URL || 'http://game.test/index.html', { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const cam = () => ev(() => window.__capsule.cam);
const settle = async () => { let a = null; for (let i = 0; i < 30; i++) { await page.waitForTimeout(200); const c = await cam(), k = JSON.stringify([c.target, c.dist].flat().map((v) => +v.toFixed(2))); if (!c.go && k === a) return; a = k; } };
await page.waitForTimeout(800);
await ev(() => document.getElementById('btnStart').click()); await page.waitForTimeout(1500); await settle();
let c = await cam(); ok(c.mode === 'close', 'old save starts in the close view: ' + c.mode);
const px = await ev(() => { const c = window.__capsule, u = c.state.units.find((u) => u.team === 'player'), a = c.screenOf(u.x, u.z, 0), b = c.screenOf(u.x + 1, u.z, 0); return Math.hypot(a.x - b.x, a.y - b.y); });
ok(px >= 44, `tiles are ${px.toFixed(0)} px wide`);
const inside = (list) => ev((list) => { const c = window.__capsule; return list.filter(([x, z]) => { const p = c.screenOf(x, z, 0.1), e = document.elementFromPoint(p.x, p.y); return !e || e.tagName !== 'CANVAS'; }).map(String); }, list);
await page.screenshot({ path: `${SCRATCH}/close-${tag}-start.png` });
const mine = await ev(() => window.__capsule.state.units.filter((u) => u.alive && u.team === 'player' && !u.type.includes('symbol')).map((u) => u.id));
let mover = null;
for (const id of mine) {
  await ev((id) => window.__capsule.select(id), id); await settle();
  const tiles = await ev(() => window.__capsule.overlayModes().filter(([, m]) => m !== 'danger').map(([k]) => k.split(',').map(Number)));
  const bad = await inside(tiles); ok(!bad.length, `${id}: all ${tiles.length} usable tiles can be tapped ${bad.join(' ')}`);
  if (!mover && await ev(() => window.__capsule.overlayModes().some(([, m]) => m === 'move'))) mover = id;
}
if (mover) {
  await ev((id) => window.__capsule.select(id), mover); await settle();
  const t = await ev(() => { const c = window.__capsule, ts = c.overlayModes().filter(([, m]) => m === 'move').map(([k]) => k.split(',').map(Number)); const u = c.state.units.find((u) => u.id === c.selected); ts.sort((a, b) => Math.hypot(b[0] - u.x, b[1] - u.z) - Math.hypot(a[0] - u.x, a[1] - u.z)); return ts[0]; });
  await page.screenshot({ path: `${SCRATCH}/close-${tag}-picked.png` });
  const c0 = await cam(), tap = async () => { const p = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.1), t); await page.touchscreen.tap(p.x, p.y); };
  await tap(); await page.waitForTimeout(500); const c1 = await cam();
  ok(await ev(() => !!window.__capsule.polish().pend), 'first tap previews the path'); ok(Math.hypot(c1.target[0] - c0.target[0], c1.target[2] - c0.target[2]) < 0.05, 'the map does not slide between the two taps');
  await tap(); await page.waitForTimeout(400); await page.waitForFunction(() => !window.__capsule.busy, null, { timeout: 15000 });
  ok(await ev(([id, t]) => { const u = window.__capsule.state.units.find((u) => u.id === id); return u.x === t[0] && u.z === t[1]; }, [mover, t]), `second tap moves ${mover} to ${t}`);
}
// drag, pinch
const cdp = await ctx.newCDPSession(page), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await settle(); let a = await cam(); const mx = w / 2, my = h * 0.45;
await touch('touchStart', [[mx, my]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[mx - i * 12, my]]); await touch('touchEnd', []); await settle();
let b = await cam(); ok(Math.hypot(a.target[0] - b.target[0], a.target[2] - b.target[2]) > 0.3 && Math.abs(a.dist - b.dist) < 0.5, 'one finger slides the map');
await touch('touchStart', [[mx - 30, my], [mx + 30, my]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[mx - 30 - i * 8, my], [mx + 30 + i * 8, my]]); await touch('touchEnd', []); await settle();
a = b; b = await cam(); ok(b.dist < a.dist - 1 && b.zoom > 0, `pinch zooms (${a.dist.toFixed(1)} -> ${b.dist.toFixed(1)})`);
// CAM button: whole map -> behind -> close
await page.tap('#btnView'); await page.waitForTimeout(1800); c = await cam();
const corners = await ev(() => { const c = window.__capsule, n = c.state.board.length - 1; return [[0, 0], [n, 0], [0, n], [n, n]].map(([x, z]) => c.screenOf(x, z, 0)).every((p) => p.x > 0 && p.y > 0 && p.x < innerWidth && p.y < innerHeight); });
ok(c.mode === 'tac' && corners, 'CAM shows the whole map');
await page.tap('#btnView'); await page.waitForTimeout(1500); ok((await cam()).eff === 'pov', 'CAM again: behind');
await page.tap('#btnView'); await page.waitForFunction(() => Math.abs(window.__capsule.cam.fov - 38) < 0.5, null, { timeout: 20000 }).catch(() => {}); await settle(); c = await cam(); ok(c.mode === 'close' && Math.abs(c.fov - 38) < 0.5 && !c.zoom && c.dist < c.fit * 0.95, `CAM again: close (${c.dist.toFixed(1)} of ${c.fit.toFixed(1)}, fov ${c.fov.toFixed(1)})`);
// enemy turn: whoever acts is on screen while it moves
await ev(() => { window.__seen = {}; const c = window.__capsule, pos = {}; window.__iv = setInterval(() => { if (c.state.turn !== 'enemy') return; for (const u of c.state.units) { if (u.team !== 'enemy' || !u.alive || u.stealth) continue; const v = c.views.get(u.id).root.position, k = v.x.toFixed(2) + v.z.toFixed(2); if (pos[u.id] && pos[u.id] !== k) { const p = c.screenOf(v.x / 1.35 + (c.state.board.length - 1) / 2, v.z / 1.35 + (c.state.board.length - 1) / 2, 0.5); const o = window.__seen[u.id] = window.__seen[u.id] || { n: 0, off: 0 }; o.n++; if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) o.off++; } pos[u.id] = k; } }, 40); });
await ev(() => window.__capsule.endTurn()); await page.waitForTimeout(3500); await page.screenshot({ path: `${SCRATCH}/close-${tag}-enemy.png` });
await page.waitForFunction(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy || window.__capsule.state.winner, null, { timeout: 90000 }).catch(() => ok(false, 'enemy turn finished'));
const seen = await ev(() => { clearInterval(window.__iv); return window.__seen; }), tot = Object.values(seen).reduce((s, o) => [s[0] + o.n, s[1] + o.off], [0, 0]);
ok(tot[0] > 0 && tot[1] <= tot[0] * 0.1, `enemy moves on screen (${tot[1]} of ${tot[0]} samples off)`);
await page.waitForTimeout(1500); await settle();
const sq = await ev(() => window.__capsule.state.units.filter((u) => u.alive && u.team === 'player').map((u) => [u.x, u.z])), off = await ev((l) => l.filter(([x, z]) => { const p = window.__capsule.screenOf(x, z, 0); return p.x < 0 || p.y < 40 || p.x > innerWidth || p.y > innerHeight; }).length, sq);
ok(off <= 1, `your turn: back on your squad (${off} of ${sq.length} off screen)`);
await page.screenshot({ path: `${SCRATCH}/close-${tag}-turn2.png` });
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.slice(0, 3).join(' | '));
await browser.close();
