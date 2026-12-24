// v2.31 test (e2e-rimeback): Rimeback in Edit Team, Glacier Wall through the gold button (preview, 3 blocks drawn
// facing along the wall, LOS blocked), the enemy turn, then the wall melting after 2 enemy turns.
// Usage: node tools/e2e-rimeback.mjs 390 844 portrait   (URL=https://galosman.github.io/capsule-collisuem-/ for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
page.on('response', (r) => { if (r.status() >= 400) console.log('  ' + r.status() + ' ' + r.url()); });
await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1500);
const ev = (f, a) => page.evaluate(f, a);
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
console.log('version', await ev(() => window.__capsule.version));
ok(Number((await ev(() => window.__capsule.version)).split('.')[1]) >= 31, 'version 2.31.0+');
ok(await ev(() => window.__capsule.profile.isUnlocked('rimeback')), 'Rimeback unlocked on a fresh save');
await page.tap('#btnTeam'); await page.waitForTimeout(1200);
await ev(() => { const s = document.getElementById('teamSearch'); s.value = 'wall'; s.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(300);
const vis = await ev(() => [...document.querySelectorAll('#teamRoster .mtile')].filter((t) => t.offsetParent).map((t) => t.innerText.split('\n')[0]));
console.log('  search "wall":', vis.join(', '));
ok(vis.some((n) => /Rimeback/.test(n)), 'search "wall" finds Rimeback');
ok(!vis.some((n) => /Glacier Wall$/.test(n) && !/Rimeback/.test(n)), 'ice wall block is not a pickable unit');
await page.screenshot({ path: `${SCRATCH}/rb-${tag}-team.png` });
await page.tap('#btnTeamBack'); await page.waitForTimeout(400);
ok(await ev(() => window.__capsule.profile.setTeam(['rimeback', 'flameDragon', 'seaSerpent', 'forestGolem', 'shadowFiend'])), 'team with Rimeback saved');
await ev(() => { window.__capsule.settings.mode = 'skirmish'; window.__capsule.settings.map = 'classic'; });
await page.tap('#btnStart'); await page.waitForTimeout(3500);
await ev(() => {
  const c = window.__capsule, s = c.state;
  const place = { 'player-rimeback': [3, 5], 'enemy-flameDragon': [3, 2] };
  for (const [id, [x, z]] of Object.entries(place)) {
    const u = s.units.find((v) => v.id === id), o = s.units.find((v) => v.alive && v !== u && v.x === x && v.z === z);
    if (o) { o.x = u.x; o.z = u.z; }
    u.x = x; u.z = z;
  }
  for (const [x, z] of [[2, 4], [3, 4], [4, 4], [3, 3], [3, 5], [3, 2]]) s.board[z][x] = 'Plains';
  for (const u of s.units) { const v = c.views.get(u.id), p = c.world(u.x, u.z); v.root.position.set(p.x, p.y, p.z); }
  s.ap = 6; c.refresh();
});
await ev(() => window.__capsule.select('player-rimeback')); await page.waitForTimeout(300);
const label = await page.textContent('#btnAbility');
ok(/GLACIER WALL · 3 AP/.test(label), 'gold button: ' + label.trim());
await page.tap('#btnAbility'); await page.waitForTimeout(300);
await ev(() => window.__capsule.aimTap(3, 4)); await page.waitForTimeout(250);
const pv = await ev(() => document.getElementById('preview').innerText);
console.log('  ' + pv);
ok(/Glacier Wall/.test(pv) && /3 ice blocks/.test(pv), 'preview: 3 ice blocks');
await page.screenshot({ path: `${SCRATCH}/rb-${tag}-aim.png` });
await page.tap('#btnAbility');
await until(() => !window.__capsule.busy); await page.waitForTimeout(400);
const walls = await ev(() => { const c = window.__capsule; return c.state.units.filter((u) => u.type === 'iceWall' && u.alive).map((u) => ({ x: u.x, z: u.z, vis: c.views.get(u.id) && c.views.get(u.id).root.visible, rot: +c.views.get(u.id).root.rotation.y.toFixed(2), sy: c.views.get(u.id).root.scale.y })); });
console.log('  ' + JSON.stringify(walls));
ok(walls.length === 3 && walls.every((b) => b.z === 4 && b.vis && b.sy === 1), '3 ice blocks built on row 4 and drawn');
ok(await ev(() => window.__capsule.state.ap) === 3, 'cost 3 AP');
await page.screenshot({ path: `${SCRATCH}/rb-${tag}-wall.png` });
// Two full rounds: the wall stands through 2 enemy turns, then melts.
for (let r = 0; r < 2; r++) {
  await ev(() => window.__capsule.endTurn());
  ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, 60000), 'enemy turn ' + (r + 1) + ' played out');
  const n = await ev(() => window.__capsule.state.units.filter((u) => u.type === 'iceWall' && u.alive).length);
  console.log('  blocks after round ' + (r + 1) + ': ' + n);
  if (r === 1) ok(n === 0, 'wall melted at the start of the 3rd turn');
  if (r === 1) ok(await ev(() => window.__capsule.state.units.filter((u) => u.type === 'iceWall').every((u) => { const v = window.__capsule.views.get(u.id); return !v || !v.root.visible; })), 'melted blocks hidden');
}
ok(await ev(() => window.__capsule.logText()).then((t) => /Glacier Wall/.test(t)), 'battle log lines');
// Ice Cage: the same button, but tap a person (an enemy first, then the own Commander).
const cage = async (id, name) => {
  await ev(() => { const c = window.__capsule, s = c.state, r = s.units.find((u) => u.id === 'player-rimeback'); r.alive = true; r.hp = r.maxHp; r.abilityUsed = null; r.acted = null; s.ap = 6; c.refresh(); });
  await ev((id) => {   // put it 2 tiles from Rimeback on open ground, nobody else around
    const c = window.__capsule, s = c.state, r = s.units.find((u) => u.id === 'player-rimeback'), t = s.units.find((u) => u.id === id); t.alive = true; t.hp = t.maxHp;
    r.x = 3; r.z = 6; t.x = 3; t.z = 4; const old = s.units.filter((u) => u.alive && u.cage);
    for (const w of old) { w.alive = false; w.hp = 0; w.downed = true; c.views.get(w.id).root.visible = false; }
    for (const u of s.units) if (u !== r && u !== t && u.alive && u.x >= 1 && u.x <= 5 && u.z >= 2 && u.z <= 7) { const free = []; for (let z = 0; z < 2; z++) for (let x = 0; x < 8; x++) if (!s.units.some((o) => o.alive && o.x === x && o.z === z)) free.push([x, z]); [u.x, u.z] = free[0]; }
    for (let z = 3; z <= 6; z++) for (let x = 2; x <= 4; x++) s.board[z][x] = 'Plains';
    for (const u of s.units) { const v = c.views.get(u.id); if (v) { const p = c.world(u.x, u.z); v.root.position.set(p.x, p.y, p.z); } }
    c.refresh();
  }, id);
  await ev(() => window.__capsule.select('player-rimeback')); await page.waitForTimeout(300);
  await page.tap('#btnAbility'); await page.waitForTimeout(500);
  const first = await ev(() => document.getElementById('preview').innerText);
  ok(/empty tile = wall/.test(first) && /person/.test(first), 'the choice is explained: ' + first);
  await ev(() => window.__capsule.aimTap(3, 5)); await page.waitForTimeout(150);          // a wall tile first, then the person: must not build the wall
  await ev((id) => window.__capsule.aimTap(3, 4), id); await page.waitForTimeout(600);
  const p = await ev(() => document.getElementById('preview').innerText); console.log('  ' + p);
  ok(/Ice Cage/.test(p) && /8 thin blocks/.test(p), name + ': preview');
  ok(/CONFIRM ICE CAGE/.test(await page.textContent('#btnAbility')), name + ': the button says ICE CAGE');
  await page.screenshot({ path: `${SCRATCH}/rb-${tag}-cage-aim-${name}.png` });
  await page.tap('#btnAbility'); await until(() => !window.__capsule.busy); await page.waitForTimeout(900);
  const n = await ev((id) => window.__capsule.state.units.filter((u) => u.alive && u.cage === id && window.__capsule.views.get(u.id).root.visible).length, id);
  ok(n === 8, name + ': 8 blocks drawn (' + n + ')');
  await ev(() => window.__capsule.select('player-rimeback')); await page.screenshot({ path: `${SCRATCH}/rb-${tag}-cage-${name}.png` });
};
await cage(await ev(() => window.__capsule.state.units.find((u) => u.team === 'enemy' && u.type === 'flameDragon' || u.id === 'enemy-flameDragon').id), 'enemy');
await cage(await ev(() => window.__capsule.state.units.find((u) => u.team === 'player' && /symbol/i.test(u.type)).id), 'base');
await ev(() => window.__capsule.endTurn());
ok(await until(() => window.__capsule.state.winner || (window.__capsule.state.turn === 'player' && !window.__capsule.busy), 90000), 'the enemy turn with a cage on the board played out');
ok(/Ice Cage/.test(await ev(() => window.__capsule.logRows('all').map((r) => r.html || r.text || JSON.stringify(r)).join(' '))), 'battle log: Ice Cage');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
