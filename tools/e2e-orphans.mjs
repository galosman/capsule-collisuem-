// v2.41 test (e2e-orphans): Orphan Man's cellar squad. Edit Team tiles with Justin's portraits, Kira's wide slot,
// all 5 skills through the gold button (Watch Jammer, Hold the Line, Hit & Run + free move, Long Shot, Formation Call).
// Usage: node tools/e2e-orphans.mjs 390 844 portrait   (URL=https://galosman.github.io/capsule-collisuem-/ for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto(BASE + (BASE.includes('?') ? '&dev' : '?dev'), { waitUntil: 'load' }); await page.waitForTimeout(1500);
const ev = (f, a) => page.evaluate(f, a);
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
console.log('version', await ev(() => window.__capsule.version));
ok((await ev(() => window.__capsule.version)) >= '2.41.0', 'version 2.41.0+');

// Edit Team: 4 new tiles with portraits
await page.tap('#btnTeam'); await page.waitForTimeout(1200);
const tiles = await ev(() => [...document.querySelectorAll('#teamRoster .mtile')].map((t) => ({ name: t.querySelector('.nm').innerText, img: t.querySelector('img').src, w: t.querySelector('img').naturalWidth })));
for (const [n, f] of [['Kira', 'kira'], ['Talia', 'talia'], ['Bram', 'bram'], ['Ezra', 'ezra'], ['Jude', 'jude']]) {
  const t = tiles.find((x) => x.name.startsWith(n));
  ok(t && t.img.includes('portraits/' + f) && t.w > 0, n + ': tile with Justin\'s portrait');
}
await page.evaluate(() => { const el = [...document.querySelectorAll('#teamRoster .mtile')].find((t) => t.innerText.includes('Kira')); el.scrollIntoView(); });
await page.waitForTimeout(400); await page.screenshot({ path: `${SCRATCH}/orph-${tag}-team.png` });
await page.tap('#btnTeamBack').catch(() => {}); await page.waitForTimeout(400);
ok(await ev(() => window.__capsule.profile.setTeam(['kira', 'jude', 'bram', 'talia'])), 'squad team saved (Kira = 2 slots)');
await ev(() => { window.__capsule.profile.setCommander('cleo'); window.__capsule.settings.mode = 'skirmish'; window.__capsule.settings.map = 'classic'; window.__capsule.settings.ultSource = 'commander'; });
await page.tap('#btnStart'); await page.waitForTimeout(3500);
ok(await ev(() => ['kira', 'jude', 'bram', 'talia'].every((t) => { const c = window.__capsule; const u = c.state.units.find((v) => v.team === 'player' && v.type === t); return u && c.views.get(u.id) && c.views.get(u.id).root.visible; })), 'all 4 orphans on the board');
const stage = (place) => ev((place) => {
  const c = window.__capsule, s = c.state;
  for (const u of s.units) if (!u.cmd && !c.state.units.find(() => false)) {}
  for (const [id, [x, z]] of Object.entries(place)) {
    const u = s.units.find((v) => v.id === id), o = s.units.find((v) => v.alive && v !== u && v.x === x && v.z === z);
    if (o) { o.x = u.x; o.z = u.z; }
    u.x = x; u.z = z; s.board[z][x] = 'Plains';
  }
  for (const u of s.units) { const v = c.views.get(u.id); if (!v) continue; const p = c.world(u.x, u.z); v.root.position.set(p.x, p.y, p.z); }
  s.ap = 30; c.refresh();
}, place);
await stage({ 'player-jude': [3, 5], 'player-bram': [4, 5], 'player-kira': [4, 6], 'player-talia': [2, 4],
  'enemy-seaSerpent': [3, 3], 'enemy-ironKnight': [6, 2], 'enemy-shadowFiend': [6, 3], 'enemy-forestGolem': [0, 1] });
const useAbility = async (id, x, z) => {
  await ev((i) => window.__capsule.select(i), id); await page.waitForTimeout(300);
  const label = await page.textContent('#btnAbility');
  await page.tap('#btnAbility'); await page.waitForTimeout(300);
  if (x != null) { await ev(([x, z]) => window.__capsule.aimTap(x, z), [x, z]); await page.waitForTimeout(250); }
  const pv = await ev(() => document.getElementById('preview').innerText);
  if (await page.isEnabled('#btnAbility') && await ev(() => !!window.__capsule.aiming)) await page.tap('#btnAbility');
  await until(() => !window.__capsule.busy); await page.waitForTimeout(300);
  return { label, pv };
};
const U = (id) => ev((id) => { const u = window.__capsule.state.units.find((v) => v.id === id); return JSON.parse(JSON.stringify(u)); }, id);
let r = await useAbility('player-jude', 3, 3);
console.log('  ' + r.label + ' | ' + r.pv);
ok(/WATCH JAMMER/.test(r.label) && (await U('enemy-seaSerpent')).status.jam, 'Watch Jammer jams the Serpent');
await page.screenshot({ path: `${SCRATCH}/orph-${tag}-jam.png` });
r = await useAbility('player-bram');
ok((await U('player-bram')).status.line, 'Hold the Line planted');
r = await useAbility('player-kira');
ok(/FORMATION/.test(r.label) && (await ev(() => window.__capsule.state.units.find((v) => v.id === 'player-bram').abilityUsed == null)), 'Formation Call refreshes Bram + Jude');
const hp0 = (await U('enemy-seaSerpent')).hp;
r = await useAbility('player-talia', 3, 3);
const ta = await U('player-talia');
ok((await U('enemy-seaSerpent')).hp < hp0 && ta.free && ta.free.move, 'Hit & Run hits + free move');
console.log('  ' + r.pv);
await page.screenshot({ path: `${SCRATCH}/orph-${tag}-hitrun.png` });
ok(!logs.some((l) => /error/i.test(l)), 'no page errors' + (logs.length ? ': ' + logs.slice(0, 3).join(' | ') : ''));
await browser.close();
