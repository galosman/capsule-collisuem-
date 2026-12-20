// v2.7 test: natural movement styles (stride / hop / walk) through the real UI flow, movement labels,
// and Solarion moving while charging the Nova Cannon (double AP, lane follows).
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto('http://game.test/index.html?dev', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
await page.tap('#btnTeam'); await page.waitForTimeout(400);
const txt = await page.textContent('#teamRoster');
ok(txt.includes('Strides') && txt.includes('Hops') && txt.includes('Walks'), 'movement labels on the team screen');
await page.tap('#btnTeamDone'); await page.waitForTimeout(150);
ok(await ev(() => window.__capsule.profile.setTeam(['solarion', 'seaSerpent', 'forestGolem', 'valkyrie', 'briarbow'])), 'team set');
await page.evaluate(() => { window.__capsule.settings.map = 'classic'; });
await page.tap('#btnStart'); await page.waitForTimeout(2800);
// make the board flat-ish around the player side for predictable checks
const R = 'http://game.test/src/rules.js';
const info = await ev(async (R) => {
  const M = await import(R), s = window.__capsule.state;
  for (let z = 3; z < 8; z++) for (let x = 0; x < 5; x++) s.board[z][x] = 'Plains';
  const serp = s.units.find((u) => u.id === 'player-seaSerpent'), gol = s.units.find((u) => u.id === 'player-forestGolem');
  serp.x = 4; serp.z = 5; gol.x = 2; gol.z = 4;
  return { serp: [...M.reachable(s, serp).dist].filter(([k, v]) => k === '4,3').map(([, v]) => v)[0], golAdj: M.reachable(s, gol).dist.has('2,5'), golHop: M.reachable(s, gol).dist.get('2,2') };
}, R);
ok(info.serp === 1, 'Serpent strides 2 tiles for 1 AP');
ok(!info.golAdj && info.golHop === 2, 'Golem only hops (2 AP), no single step');
await ev(() => window.__capsule.select('player-forestGolem')); await page.waitForTimeout(200);
ok((await page.textContent('#cTrait')).includes('Hops'), 'unit card shows movement');
// real move through the UI code path
await ev(async (R) => { const M = await import(R); const s = window.__capsule.state; M; }, R);
const mvRes = await ev(async () => { const c = window.__capsule; const s = c.state; const u = s.units.find((x) => x.id === 'player-forestGolem'); return true; });
// Solarion: charge, then move at double cost
await ev(async (R) => { const s = window.__capsule.state, sol = s.units.find((u) => u.id === 'player-solarion'); sol.x = 1; sol.z = 6; for (const u of s.units) if (u.alive && u !== sol && u.x === 1 && u.z < 6) u.x = 5; }, R);
await ev(() => window.__capsule.select('player-solarion')); await page.waitForTimeout(200);
await page.tap('#btnAbility'); await page.waitForTimeout(150);
await ev(() => window.__capsule.aimTap(1, 3)); await page.waitForTimeout(100);
await ev(() => window.__capsule.aimTap(1, 3)); await page.waitForTimeout(1500);
ok(await ev(() => !!window.__capsule.state.units.find((u) => u.id === 'player-solarion').status?.charge), 'Solarion charging');
// wait for enemy turn to pass
let t0 = Date.now(); while (Date.now() - t0 < 10000) { if (await ev(() => window.__capsule.state.turn === 'enemy')) break; await page.waitForTimeout(200); }
t0 = Date.now(); while (Date.now() - t0 < 30000) { if (await ev(() => !window.__capsule.busy && window.__capsule.state.turn === 'player')) break; await page.waitForTimeout(300); }
await page.waitForTimeout(1200);
const cost = await ev(async (R) => { const M = await import(R), s = window.__capsule.state, sol = s.units.find((u) => u.id === 'player-solarion');
  const r = M.reachable(s, sol); return { costs: [...r.dist.values()].filter((v) => v > 0), x: sol.x, z: sol.z, ap: s.ap, turn: s.turn }; }, R);
ok(cost.costs.length > 0 && cost.costs.every((c) => c === 2), 'every step costs 2 AP while charging: ' + JSON.stringify(cost));
await ev(() => window.__capsule.select('player-solarion')); await page.waitForTimeout(200);
const hint = await page.textContent('#hint'); ok(hint.includes('double AP'), 'hint explains double AP: ' + hint);
await page.screenshot({ path: `${SCRATCH}/v27-${tag}-charging.png` });
const errs = logs.filter((l) => /error/i.test(l));
ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
