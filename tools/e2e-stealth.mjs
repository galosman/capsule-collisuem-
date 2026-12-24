// v2.49 test (e2e-stealth): assassin stealth. Your hidden piece gets a veil, heals at turn start with a HIDDEN pop;
// a hidden enemy can't be tapped and drops out of the TEAM strip until one of yours comes within 2 tiles.
// Usage: node tools/e2e-stealth.mjs 390 844 portrait   (URL=https://galosman.github.io/capsule-collisuem-/ for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto(BASE + (BASE.includes('?') ? '&dev' : '?dev'), { waitUntil: 'load' }); await page.waitForTimeout(1500);
const ev = (f, a) => page.evaluate(f, a);
const until = async (f, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
const version = await ev(() => window.__capsule.version); console.log('version', version);
ok(+version.split('.')[1] >= 49, 'version 2.49.0+');
await ev(() => { const c = window.__capsule; c.profile.setTeam(['wraith', 'shadowFiend', 'flameDragon', 'ironKnight', 'forestGolem']); c.profile.setCommander('cleo'); c.settings.mode = 'skirmish'; c.settings.map = 'classic'; c.settings.ultSource = 'commander'; });
await page.tap('#btnStart'); await page.waitForTimeout(3500);
const stage = (place) => ev((place) => {
  const c = window.__capsule, s = c.state;
  for (const [id, [x, z]] of Object.entries(place)) {
    const u = s.units.find((v) => v.id === id), o = s.units.find((v) => v.alive && v !== u && v.x === x && v.z === z);
    if (o) { o.x = u.x; o.z = u.z; }
    u.x = x; u.z = z; s.board[z][x] = 'Plains';
  }
  for (const u of s.units) { const v = c.views.get(u.id); if (!v) continue; const p = c.world(u.x, u.z); v.root.position.set(p.x, p.y, p.z); }
  c.refresh();
}, place);
// enemy Shadow Fiend hidden far from every player piece
await stage({ 'enemy-shadowFiend': [7, 3], 'player-wraith': [1, 5] });
await ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'player' && u.alive && !u.cmd) { if (Math.max(Math.abs(u.x - 7), Math.abs(u.z - 3)) <= 2) { u.x = 0; } } const f = s.units.find((u) => u.id === 'enemy-shadowFiend'); f.stealth = true; window.__capsule.refresh(); });
await page.waitForTimeout(500);
const strip = () => ev(() => { document.getElementById('jumpBtn').click(); const ids = [...document.querySelectorAll('#jumpBar .jc')].map((b) => b.dataset.id); document.getElementById('jumpBtn').click(); return ids; });
let ids = await strip();
ok(!ids.includes('enemy-shadowFiend') && ids.includes('enemy-flameDragon'), 'hidden enemy left out of the TEAM strip');
let p = await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'enemy-shadowFiend'); return window.__capsule.screenOf(u.x, u.z, 0.6); });
await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(500);
ok(await ev(() => window.__capsule.insp !== 'enemy-shadowFiend' && window.__capsule.selected !== 'enemy-shadowFiend'), 'tapping a hidden enemy finds nothing');
await page.screenshot({ path: `${SCRATCH}/stealth-${tag}-hidden.png` });
// one of yours walks within 2 tiles: revealed
await stage({ 'player-ironKnight': [5, 3] });
await page.waitForTimeout(400);
ids = await strip();
ok(ids.includes('enemy-shadowFiend'), 'revealed within 2 tiles: back in the TEAM strip');
// your Wraith: 2 quiet turns already, low HP -> hides at your next turn start
await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'player-wraith'); u.hp = 30; u.quiet = 2; });
await page.tap('#btnEnd'); await page.waitForTimeout(300); if (await page.textContent('#btnEnd') === 'TAP AGAIN TO END TURN') await page.tap('#btnEnd');
ok(await until(() => { const c = window.__capsule; return c.state.turn === 'player' && !c.busy; }, 60000), 'enemy turn played, back to you');
const wr = await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === 'player-wraith'), v = c.views.get(u.id); return { st: u.stealth, hp: u.hp, veil: !!(v.veilFx && v.veilFx.visible), log: c.logText() }; });
console.log('  wraith', JSON.stringify({ st: wr.st, hp: wr.hp, veil: wr.veil }));
ok(wr.st === true || /slips into the shadows/.test(wr.log), 'Wraith slipped into stealth (log)');
ok(/slips into the shadows/.test(wr.log), 'log line for your hidden piece');
ok(!wr.st || (wr.veil && wr.hp > 30), 'hidden Wraith wears the veil and healed');
await page.screenshot({ path: `${SCRATCH}/stealth-${tag}-veil.png` });
const errs = logs.filter((l) => /pageerror|Error/.test(l));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
