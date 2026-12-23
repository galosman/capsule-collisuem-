// v2.6 test: abilities (gold button), Fortify/Eruption/Volley via the UI, enemy AI abilities,
// Solarion locked normally, unlocked in dev mode, Nova Cannon charge lane + fire.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const vis = (id) => ev((id) => !document.getElementById(id).classList.contains('hidden'), id);
const waitIdle = async (ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy && window.__capsule.state.turn === 'player')) return true; await page.waitForTimeout(250); } return false; };

await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
// team screen in Story mode: Solarion locked (open in the free modes since v2.86), ability text shown
await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300);
await page.tap('#btnTeam'); await page.waitForTimeout(400);
ok(await ev(() => document.querySelectorAll('#teamRoster .mtile').length) === 12, '12 monsters listed');
ok(await ev(() => document.querySelector('#teamRoster .mtile:nth-child(11)').classList.contains('locked')), 'Solarion is locked');
await page.tap('#teamRoster .mtile:nth-child(11)'); await page.waitForTimeout(100);
ok((await page.textContent('#teamInfo')).includes('beat all 5'), 'locked message');
const rosterText = await page.textContent('#teamRoster');
ok(rosterText.includes('Fortify') && rosterText.includes('Eruption') && rosterText.includes('No ability'), 'ability and no-ability text');
// pick team: ironKnight, forestGolem, valkyrie, pyroclast, briarbow
await page.tap('#btnTeamDone'); await page.waitForTimeout(200); await page.tap('#segMode button[data-v=skirmish]'); await page.waitForTimeout(300);
ok(await ev(() => window.__capsule.profile.setTeam(['ironKnight', 'forestGolem', 'valkyrie', 'pyroclast', 'briarbow'])), 'team set');
await page.tap('#btnStart'); await page.waitForTimeout(2800);
// Fortify via the gold button (self ability: tap, then confirm)
await ev(() => window.__capsule.select('player-ironKnight')); await page.waitForTimeout(250);
ok(await vis('btnAbility') && (await page.textContent('#btnAbility')).includes('FORTIFY'), 'ability button shows Fortify');
await page.tap('#btnAbility'); await page.waitForTimeout(200);
ok((await page.textContent('#btnAbility')).includes('CONFIRM'), 'asks to confirm');
ok((await page.textContent('#preview')).includes('+60% DEF'), 'preview explains Fortify');
await page.tap('#btnAbility'); await page.waitForTimeout(1200);
ok(await ev(() => !!window.__capsule.state.units.find((u) => u.id === 'player-ironKnight').status?.fortify), 'knight fortified');
ok(await ev(() => window.__capsule.state.ap === 4), 'AP 6 -> 4');
ok(await ev(() => !!window.__capsule.views.get('player-ironKnight').status.fortify), 'shield bubble shown');
await page.screenshot({ path: `${SCRATCH}/v26-${tag}-fortify.png` });
// Eruption: place an enemy in range, aim, pick, confirm
await ev(() => { const s = window.__capsule.state, p = s.units.find((u) => u.id === 'player-pyroclast'), e = s.units.find((u) => u.id === 'enemy-seaSerpent'), e2 = s.units.find((u) => u.id === 'enemy-shadowFiend'); e.x = p.x; e.z = p.z - 3; e2.x = e.x + 1; e2.z = e.z; });
await ev(() => window.__capsule.select('player-pyroclast')); await page.waitForTimeout(250);
await page.tap('#btnAbility'); await page.waitForTimeout(200);
ok(await ev(() => window.__capsule.aiming === 'player-pyroclast'), 'aiming Eruption');
const tgt = await ev(() => { const e = window.__capsule.state.units.find((u) => u.id === 'enemy-seaSerpent'); return [e.x, e.z]; });
await ev((t) => window.__capsule.aimTap(t[0], t[1]), tgt); await page.waitForTimeout(200);
const prevTxt = await page.textContent('#preview');
ok(prevTxt.includes('Eruption') && prevTxt.includes('Shadow Fiend'), 'eruption preview lists target and splash: ' + prevTxt);
await page.screenshot({ path: `${SCRATCH}/v26-${tag}-eruption-aim.png` });
const hpBefore = await ev(() => window.__capsule.state.units.find((u) => u.id === 'enemy-seaSerpent').hp);
await ev((t) => window.__capsule.aimTap(t[0], t[1]), tgt); await page.waitForTimeout(2200);
ok(await ev((hb) => window.__capsule.state.units.find((u) => u.id === 'enemy-seaSerpent').hp < hb, hpBefore), 'eruption dealt damage');
ok(await ev(() => window.__capsule.state.ap === 0), 'AP 4 -> 0');
// enemy turn plays (AI may use Fortify/Regrowth)
await ev(() => window.__capsule.endTurn());
ok(await waitIdle(30000), 'enemy turn finished');
ok(await ev(() => !window.__capsule.state.units.find((u) => u.id === 'player-ironKnight').status?.fortify), 'fortify expired on our turn');

// Dev mode: Solarion unlocked, Nova Cannon
const p2 = await ctx.newPage(); watch(p2, logs); await installRoutes(p2, ROOT);
await p2.goto('http://game.test/index.html?dev', { waitUntil: 'load' }); await p2.waitForTimeout(1200);
const ev2 = (f, a) => p2.evaluate(f, a);
ok(await ev2(() => window.__capsule.profile.isUnlocked('solarion')), 'dev: Solarion unlocked');
ok(await ev2(() => window.__capsule.profile.setTeam(['solarion', 'valkyrie', 'ironKnight', 'forestGolem', 'briarbow'])), 'dev: team with Solarion saved');
await p2.tap('#btnStart'); await p2.waitForTimeout(2800);
await ev2(() => { const s = window.__capsule.state; const sol = s.units.find((u) => u.id === 'player-solarion'); const k = s.units.find((u) => u.id === 'enemy-ironKnight'); sol.x = 3; sol.z = 6; k.x = 3; k.z = 2; for (const u of s.units) if (u.team === 'player' && u !== sol && u.x === 3 && u.z < 6) u.x = 6; });
await ev2(() => window.__capsule.select('player-solarion')); await p2.waitForTimeout(250);
ok((await p2.textContent('#btnAbility')).includes('NOVA CANNON · 6 AP'), 'nova button');
await p2.tap('#btnAbility'); await p2.waitForTimeout(150);
await ev2(() => window.__capsule.aimTap(3, 3)); await p2.waitForTimeout(150);
ok((await p2.textContent('#preview')).includes('fires in 2 turns'), 'nova preview');
await ev2(() => window.__capsule.aimTap(3, 3)); await p2.waitForTimeout(1500);
ok(await ev2(() => window.__capsule.state.units.find((u) => u.id === 'player-solarion').status?.charge?.turns === 2), 'charging, 2 turns');
await p2.screenshot({ path: `${SCRATCH}/v26-${tag}-nova-charge.png` });
// pin the enemy knight in the lane so the test can watch it get hit
for (let i = 0; i < 2; i++) {
  await ev2(() => window.__capsule.endTurn());
  const t0 = Date.now(); while (Date.now() - t0 < 30000) { if (await ev2(() => !window.__capsule.busy && window.__capsule.state.turn === 'player' || !!window.__capsule.state.winner)) break; await p2.waitForTimeout(300); if (i === 1) await ev2(() => { const s = window.__capsule.state, k = s.units.find((u) => u.id === 'enemy-ironKnight'); if (s.turn === 'enemy' && k.alive && !window.__capsule.busy) { k.x = 3; k.z = 2; } }); }
  if (await ev2(() => !!window.__capsule.state.winner)) break;
}
const after = await ev2(() => { const s = window.__capsule.state, sol = s.units.find((u) => u.id === 'player-solarion'); return { charge: sol.status?.charge || null, alive: sol.alive, winner: s.winner }; });
ok(!after.charge, 'nova fired or was cancelled: ' + JSON.stringify(after));
await p2.screenshot({ path: `${SCRATCH}/v26-${tag}-nova-after.png` });
const errs = logs.filter((l) => /error/i.test(l));
ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
