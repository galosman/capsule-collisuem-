// v2.36 test (e2e-devotees): Cleo's West Side devotees + Pile-On + Cleo's Rewrite the Quota.
// Edit Team tiles with Justin's portraits, the 4 abilities through the gold button (Spotted + gold eye, Horus Strike,
// Waypoint swap, Offering), a spotted hit (x2), a Pile-On attack, then the ULT panel: size + element, place, USE.
// Usage: node tools/e2e-devotees.mjs 390 844 portrait   (URL=https://galosman.github.io/capsule-collisuem-/ for the live site)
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
const pickCmd = () => ev(() => { const b = document.querySelector('#ultPanel .ultRow[data-key=cmd]'); if (b) b.click(); });   // v2.130 the panel lists the whole team first
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
console.log('version', await ev(() => window.__capsule.version));
ok((await ev(() => window.__capsule.version)) >= '2.38.0', 'version 2.38.0+');

// Edit Team: 4 new tiles with portraits
await page.tap('#btnTeam'); await page.waitForTimeout(1200);
const tiles = await ev(() => [...document.querySelectorAll('#teamRoster .mtile')].map((t) => ({ name: t.querySelector('.nm').innerText, img: t.querySelector('img').src, w: t.querySelector('img').naturalWidth })));
for (const [n, f] of [['Horus Blade', 'horusBlade'], ['Compass Scout', 'compassScout'], ['Veiled Spy', 'veiledSpy'], ['Tray Servant', 'trayServant']]) {
  const t = tiles.find((x) => x.name.startsWith(n));
  ok(t && t.img.includes('portraits/' + f) && t.w > 0, n + ': tile with Justin\'s portrait');
}
await page.evaluate(() => { const el = [...document.querySelectorAll('#teamRoster .mtile')].find((t) => t.innerText.includes('Horus Blade')); el.scrollIntoView(); });
await page.waitForTimeout(400); await page.screenshot({ path: `${SCRATCH}/dev-${tag}-team.png` });
await page.tap('#btnTeamBack').catch(() => {}); await page.waitForTimeout(400);
ok(await ev(() => window.__capsule.profile.setTeam(['horusBlade', 'compassScout', 'veiledSpy', 'trayServant', 'flameDragon'])), 'devotee team saved');
await ev(() => { window.__capsule.profile.setCommander('cleo'); window.__capsule.settings.mode = 'skirmish'; window.__capsule.settings.map = 'classic'; });
await page.tap('#btnStart'); await page.waitForTimeout(3500);
ok(await ev(() => ['horusBlade', 'compassScout', 'veiledSpy', 'trayServant'].every((t) => { const c = window.__capsule; const u = c.state.units.find((v) => v.team === 'player' && v.type === t); return u && c.views.get(u.id) && c.views.get(u.id).root.visible; })), 'all 4 devotees on the board');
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
await stage({ 'player-veiledSpy': [1, 5], 'player-flameDragon': [3, 4], 'player-horusBlade': [5, 4], 'player-trayServant': [2, 5], 'player-compassScout': [0, 6],
  'enemy-seaSerpent': [3, 2], 'enemy-ironKnight': [5, 3], 'enemy-shadowFiend': [6, 4], 'enemy-forestGolem': [4, 5] });
const useAbility = async (id, x, z) => {
  await ev((i) => window.__capsule.select(i), id); await page.waitForTimeout(300);
  const label = await page.textContent('#btnAbility');
  await page.tap('#btnAbility'); await page.waitForTimeout(300);
  if (x != null) { await ev(([x, z]) => window.__capsule.aimTap(x, z), [x, z]); await page.waitForTimeout(250); }
  const pv = await ev(() => document.getElementById('preview').innerText);
  await page.tap('#btnAbility');
  await until(() => !window.__capsule.busy); await page.waitForTimeout(300);
  return { label, pv };
};
const U = (id) => ev((id) => { const u = window.__capsule.state.units.find((v) => v.id === id); return JSON.parse(JSON.stringify(u)); }, id);
// Spotted
let r = await useAbility('player-veiledSpy', 3, 2);
console.log('  ' + r.label + ' | ' + r.pv);
ok(/SPOTTED · 2 AP/.test(r.label) && /DOUBLE/.test(r.pv), 'gold button + preview: Spotted');
ok(await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === 'enemy-seaSerpent'); return !!(u.status && u.status.spot) && !!c.views.get(u.id).status.spot; }), 'Sea Serpent spotted, gold eye shown');
await page.screenshot({ path: `${SCRATCH}/dev-${tag}-spot.png` });
// Spotted hit from the Dragon: preview says x2, the hit consumes it
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(200);
const hp0 = (await U('enemy-seaSerpent')).hp;
await ev(() => window.__capsule.attack('player-flameDragon', 'enemy-seaSerpent'));
await until(() => !window.__capsule.busy); await page.waitForTimeout(300);
const s1 = await U('enemy-seaSerpent');
ok(!(s1.status && s1.status.spot) && s1.hp < hp0, 'spotted hit landed and used the mark (' + (hp0 - s1.hp) + ' dmg)');
ok(/SPOTTED ×2/.test(await ev(() => window.__capsule.logText())), 'log says SPOTTED ×2');
// Horus Strike on the Knight
const k0 = (await U('enemy-ironKnight')).hp;
r = await useAbility('player-horusBlade', 5, 3);
console.log('  ' + r.label + ' | ' + r.pv);
ok(/HORUS STRIKE · 3 AP/.test(r.label) && /ignores half DEF/.test(r.pv), 'Horus Strike button + preview');
const k1 = await U('enemy-ironKnight'), b1 = await U('player-horusBlade');
ok(k1.hp < k0 && b1.hp === b1.maxHp, 'Horus Strike hit the Knight, no counter, no Pile-On');
// Pile-On: Blade attacks the Knight while the Fiend stands next to it
const bb = (await U('player-horusBlade')).hp;
await ev(() => window.__capsule.select('player-horusBlade')); await page.waitForTimeout(200);
await ev(() => window.__capsule.attack('player-horusBlade', 'enemy-ironKnight'));
await until(() => !window.__capsule.busy); await page.waitForTimeout(300);
const lt = await ev(() => window.__capsule.logText());
ok(/piles on/.test(lt), 'Pile-On logged (Fiend swings in)');
ok((await U('player-horusBlade')).hp < bb, 'Blade took Pile-On / counter damage');
// Offering on the hurt Dragon? Use the Blade next to the Servant instead: move the Servant next to the Blade.
await stage({ 'player-trayServant': [4, 4] });
await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'player-horusBlade'); u.status = u.status || {}; u.status.mark = { by: 'enemy', turns: 2 }; });
r = await useAbility('player-trayServant', 5, 4);
console.log('  ' + r.label + ' | ' + r.pv);
const b2 = await U('player-horusBlade');
ok(/OFFERING · 1 AP/.test(r.label) && !(b2.status && b2.status.mark) && b2.hp > (await U('player-horusBlade')).hp - 1, 'Offering healed + cleansed the Blade');
// Waypoint: Scout swaps with the Spy
const sp0 = await U('player-veiledSpy'), sc0 = await U('player-compassScout');
r = await useAbility('player-compassScout', sp0.x, sp0.z);
console.log('  ' + r.label + ' | ' + r.pv);
const sp1 = await U('player-veiledSpy'), sc1 = await U('player-compassScout');
ok(sc1.x === sp0.x && sc1.z === sp0.z && sp1.x === sc0.x && sp1.z === sc0.z, 'Waypoint swapped Scout and Spy');
ok(await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === 'player-compassScout'), v = c.views.get(u.id), p = c.world(u.x, u.z); return Math.hypot(v.root.position.x - p.x, v.root.position.z - p.z) < 0.05; }), 'Scout model moved to its new tile');
// Rewrite the Quota
await ev(() => { const c = window.__capsule; c.state.ult.player.meter = 999; c.refresh(); });
await page.waitForTimeout(300);
await page.tap('#ultBtn'); await page.waitForTimeout(200); await pickCmd(); await page.waitForTimeout(400);
ok(await ev(() => !!document.querySelector('#ultPanel .rwRow')), 'ULT panel shows size + element buttons');
await page.tap('#aimMore'); await page.waitForTimeout(200); await page.tap('#ultPanel button[data-size="3"]'); await page.waitForTimeout(150);
await page.tap('#ultPanel button[data-el="Water"]'); await page.waitForTimeout(150);
await ev(() => window.__capsule.cu().setArea(5, 4)); await page.waitForTimeout(300);
const pick = await ev(() => document.querySelector('#ultPanel .pick').innerText);
console.log('  ' + pick);
ok(/\d+ enem\w+, \d+ of yours/.test(pick), 'panel counts who is caught');
await page.screenshot({ path: `${SCRATCH}/dev-${tag}-rewrite-pick.png` });
await page.tap('#ultUse');
await until(() => !window.__capsule.busy); await page.waitForTimeout(800);
const shifted = await ev(() => window.__capsule.state.units.filter((u) => u.alive && u.elx && u.elx.el === 'Water').map((u) => u.id));
console.log('  shifted', shifted.join(','));
ok(shifted.includes('enemy-ironKnight') && shifted.includes('player-horusBlade'), 'Knight + Blade turned Water');
ok(await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === 'enemy-ironKnight'); return !!c.views.get(u.id).status['el-Water']; }), 'Water ring shown on the Knight');
await page.screenshot({ path: `${SCRATCH}/dev-${tag}-rewrite.png` });
// v2.38.1: the Spy shoots with WEAK SPOT (reticle) instead of the timing bar
{
  const moved = await ev(() => {
    const c = window.__capsule, s = c.state, n = s.board.length, spy = s.units.find((u) => u.id === 'player-veiledSpy');
    const foes = s.units.filter((u) => u.team === 'enemy' && u.alive && !u.cmd && u.type !== 'symbol');
    const used = new Set(s.units.filter((u) => u.alive).map((u) => u.x + ',' + u.z));
    for (const f of foes) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const x = f.x + dx, z = f.z + dz; if (Math.max(Math.abs(dx), Math.abs(dz)) !== 2 || x < 0 || z < 0 || x >= n || z >= n) continue;
      if (used.has(x + ',' + z) || s.board[z][x] !== 'Plains') continue;
      spy.x = x; spy.z = z; c.views.get(spy.id).root.position.copy(c.world(x, z)); s.ap = 20; spy.attackedAt = null;
      void c.attack(spy.id, f.id); return f.id;
    }
    return null;
  });
  const seen = moved && await until(() => !!document.querySelector('.ws .ret'), 4000);
  ok(!!seen, 'Veiled Spy attack opens the WEAK SPOT reticle (target ' + moved + ')');
  await until(() => !window.__capsule.busy, 9000); await page.waitForTimeout(300);
}
// Enemy turn runs clean
await ev(() => window.__capsule.endTurn()); await page.waitForTimeout(400); await ev(() => window.__capsule.endTurn());
ok(await until(() => window.__capsule.state.turn === 'player' || !!window.__capsule.state.winner, 40000), 'enemy turn finished');
// The Ultimate Finish prefetches optional cutscene files (assets/cutscenes); a missing one is a harmless 404.
const errs = logs.filter((l) => /error/i.test(l) && !/status of 404/.test(l));
ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
