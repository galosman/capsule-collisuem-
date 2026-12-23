// v2.93: sumi-e battle effects. Usage: node tools/e2e-ink.mjs W H tag   (URL env = live, without a query)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html', browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(q) {
  const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.goto(base + '?dev' + q, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 60000 }); return { page, logs };
}
const { page, logs } = await open('&art=ink'), ev = (f, a) => page.evaluate(f, a);
await page.waitForFunction(() => window.__capsule.ink() && window.__capsule.ink().ready, null, { timeout: 30000 }); ok(true, 'the ink sheet loads in the background');
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.chatter = false; c.profile.setTeam(['shadowFiend', 'ironKnight', 'flameDragon', 'forestGolem', 'seaSerpent']); document.querySelector('#btnStart').click(); });
const idle = () => page.waitForFunction(() => !window.__capsule.busy && window.__capsule.state.turn === 'player' && window.__capsule.started, null, { timeout: 60000 }); await idle();
// every mark that gets painted, by drawing
await ev(() => { const b = window.__capsule.ink(), m = b.mark.bind(b); window.seen = []; b.mark = (o) => { window.seen.push(o.cell); return m(o); }; });
const fight = async (type, hp) => { const ids = await ev(([type, hp]) => { const c = window.__capsule, s = c.state; for (const r of s.board) r.fill('Plains'); window.seen.length = 0;
    const a = s.units.find((u) => u.type === type && u.team === 'player'), d = s.units.find((u) => u.team === 'enemy' && !u.cmd && u.alive); for (const u of s.units) if (u !== a && u !== d && u.x > 1 && u.x < 6 && u.z > 1 && u.z < 6) { u.x = 0; u.z = u.team === 'player' ? 7 : 0; }
    Object.assign(a, { x: 3, z: 4 }); Object.assign(d, { x: 4, z: 4, hp: hp || d.maxHp }); a.attackedAt = null; a.attacked = false; s.ap = 6; c.syncViews(); c.attack(a.id, d.id); return [a.id, d.id]; }, [type, hp]);
  await page.waitForFunction(() => window.seen.length > 0, null, { timeout: 20000 }).catch(() => {}); await page.screenshot({ path: `${SCRATCH}/ink-${tag}-${type}.png` }); await idle(); return { ids, seen: await ev(() => window.seen.slice()) }; };
let r = await fight('shadowFiend'); ok(r.seen.some((c) => /^s\d$/.test(c)) && r.seen.some((c) => /curve|line|cross/.test(c)) && r.seen.includes('smoke'), 'a melee hit: slash, splash, smoke from a stealth unit: ' + r.seen.join(' '));
r = await fight('forestGolem'); ok(r.seen.includes('crack'), 'a heavy blow cracks the ground: ' + r.seen.join(' '));
r = await fight('seaSerpent'); ok(r.seen.includes('wave'), 'a water attack raises the wave: ' + r.seen.join(' '));
r = await fight('flameDragon', 1); ok(r.seen.includes('s3') && r.seen.includes('line'), 'a ranged KO: brushed bolt and the biggest splash: ' + r.seen.join(' '));
await page.waitForFunction(() => { const c = window.__capsule.ink().count; return !c.marks && !c.drops; }, null, { timeout: 40000 }); ok(await ev(() => Object.values(window.__capsule.ink().layers).every((l) => !l.mesh.visible)), 'all ink dries up and costs nothing afterwards');
await ev(() => document.querySelector('#setJuice').click()); r = await fight('forestGolem').catch(() => ({ seen: ['?'] })); ok(!r.seen.length, 'Impact effects off = no ink');
await ev(() => document.querySelector('#setJuice').click());
const bad = logs.filter((l) => /pageerror|\[error\]|WebGL/i.test(l) && !/404|Failed to load resource|GPU stall|ReadPixels/i.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
const c = await open('&art=classic'); ok(await c.page.evaluate(() => window.__capsule.ink() === null), 'Classic 3D keeps the old effects');
await browser.close();
