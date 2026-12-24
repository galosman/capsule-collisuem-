// Double AP in every Skirmish + stuck after the second hit (testers only, on trial): the switches, a real double hit, an enemy turn.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-turns.mjs 390 844 portrait   (URL=live address without a query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), logs = []; process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0]); process.exit(1); });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
  watch(page, logs, { bigTurns: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.goto(BASE + q, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__capsule); await page.tap('#segMode button[data-v=skirmish]'); return page;
}
const until = (page, f, a, ms = 60000) => page.waitForFunction(f, a, { timeout: ms, polling: 200 }).then(() => true, () => false);
{ const p = await open(''); ok(!(await p.isVisible('#turnGroup')), 'a regular player sees no switch'); await p.tap('#btnStart'); await until(p, () => window.__capsule.started && !window.__capsule.busy); ok(await p.evaluate(() => window.__capsule.state.ap === 6 && !window.__capsule.state.swings), 'and plays 6 AP as always'); await p.context().close(); }
const page = await open('?dev'), ev = (f, a) => page.evaluate(f, a), note = () => page.textContent('#turnNote');
ok(await page.isVisible('#segTurns') && /12 AP a turn \(6 in round 1\).*stuck/.test(await note()), 'mixed is on: ' + await note());
await page.tap('#segTurns button[data-v=mid]'); ok(/^9 AP/.test(await note()), '1.5x: 9 AP'); await page.tap('#segTurns button[data-v=normal]'); ok(/^6 AP/.test(await note()) && !(await page.isVisible('#segDone')), 'normal: 6 AP');
await page.tap('#segTurns button[data-v=big]'); ok(/^12 AP a turn,/.test(await note()), 'double: 12 AP from the start');
await page.tap('#segTurns button[data-v=mix]'); await page.tap('#segSquad button[data-v="8"]'); ok(/^14 AP a turn \(9 in/.test(await note()), '8v8: ' + await note()); await page.tap('#segSquad button[data-v="5"]');
await page.locator('#turnGroup').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SCRATCH}/turns-menu-${tag}.png` });
await page.tap('#btnStart'); await until(page, () => window.__capsule.started && !window.__capsule.busy); await page.waitForTimeout(1200);
ok(await ev(() => { const s = window.__capsule.state; return s.ap === 6 && s.apBy.player === 12 && s.swings === 2 && s.done === true; }), 'round 1 has 6 AP, two attacks each, stuck after them');
const ids = await ev(() => { const c = window.__capsule, s = c.state, a = s.units.find((u) => u.team === 'player' && !u.cmd && u.type !== 'ironKnight' && !/symbol|enforcer/.test(u.type)), d = s.units.find((u) => u.team === 'enemy' && u.type !== 'ironKnight' && !/symbol|enforcer/.test(u.type));
  const free = (x, z) => s.board[z] && s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u !== d && u !== a && u.x === x && u.z === z); let at = null;
  for (let z = 2; z < 6 && !at; z++) for (let x = 2; x < 5; x++) if (free(x, z) && free(x + 1, z)) { at = [x, z]; break; }
  [a.x, a.z] = at; d.x = at[0] + 1; d.z = at[1]; d.hp = d.maxHp = 900; a.hp = a.maxHp = 900; for (const u of [a, d]) { const v = c.views.get(u.id); v.root.position.x += 0; } c.refresh(); return [a.id, d.id]; });
await ev(() => { window.__capsule.timing.aim = window.__capsule.timing.aim || 'green'; window.__capsule.syncViews(); });
const hint = () => page.textContent('#hint'), moves = () => ev(() => window.__capsule.overlayModes().filter(([, m]) => /move/i.test(m)).length);
const hit = async () => { await ev(([a, d]) => { const c = window.__capsule; window.__hit = c.attack(a, d); }, ids); await until(page, () => !window.__capsule.busy); await page.waitForTimeout(500); await ev(([a]) => window.__capsule.selected !== a && window.__capsule.select(a), ids); await page.waitForTimeout(300); };
await hit(); ok(/1 attack left, then it is stuck here/.test(await hint()) && await moves() > 0, 'after one hit it can still walk: ' + await hint());
await hit(); ok(/hit twice and is done/.test(await hint()) && !(await moves()), 'after the second hit it is stuck: ' + await hint()); await page.screenshot({ path: `${SCRATCH}/turns-stuck-${tag}.png` });
await ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
ok(await until(page, () => window.__capsule.state.winner || (window.__capsule.state.turnNumber === 2 && window.__capsule.state.turn === 'player' && !window.__capsule.busy), null, 90000), 'the enemy plays its turn and gives it back'); ok(await ev(() => window.__capsule.state.winner || window.__capsule.state.ap >= 12), 'round 2: 12 AP');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
