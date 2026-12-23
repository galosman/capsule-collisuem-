// Other ways to win (src/objectives.js): the HOW TO WIN picker stays away with only the duel, shows up with a mode, the
// spot + the chip show in a fight, points win it, the duel is untouched. It brings its own stand-in mode.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-objective.mjs 390 844 portrait
// The enemy is always led by Kael here: Therma's Clear Head would thaw the enemies the test freezes.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs); await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(300); } return false; };
await page.goto('http://game.test/index.html?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule);
const had = await ev(async () => (await import('/src/objectives.js')).readyModes().length);
ok((await page.isVisible('#winGroup')) === had > 0, 'picker ' + (had ? 'shown' : 'hidden while there is only the duel'));
await ev(async () => {
  const o = await import('/src/objectives.js');
  o.WIN_MODES.test = { name: 'Test', short: 'TEST SPOT', note: 'Hold the middle.', banner: 'HOLD THE MIDDLE', ready: true, wonText: 'You held it.', lostText: 'They held it.',
    setup: (s) => { const a = s.board.length / 2 - 1; return { need: 2, spots: [{ id: 'mid', tiles: [[a, a], [a + 1, a], [a, a + 1], [a + 1, a + 1]].map(([x, z]) => ({ x, z })) }] }; },
    turn: (s, t) => { if (o.heldBy(s, s.win.spots[0]) !== t) return []; o.addScore(s, t, 1); return [{ type: 'objective', team: t, text: 'Point for <b>' + t + '</b>.', tiles: s.win.spots[0].tiles }]; },
    goals: (s) => s.win.spots.map((p) => ({ tiles: p.tiles, w: 8 })), chip: (s) => 'YOU ' + s.win.score.player + ' : ' + s.win.score.enemy + ' THEM' };
});
await page.tap('#segMode button[data-v=skirmish]');
ok(await page.isVisible('#winGroup'), 'picker shows once a mode is ready');
await page.tap('#segWin button[data-v=test]'); ok(/Hold the middle/.test(await page.textContent('#winNote')), 'note of the mode');
await page.locator('#winGroup').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SCRATCH}/objective-${tag}-menu.png` });
await page.tap('#btnStart'); await until(() => window.__capsule.state.win && !document.querySelector('#goalChip.hidden') && document.getElementById('goalChip'));
ok(/YOU 0 : 0 THEM/.test(await page.textContent('#goalChip')), 'chip in the fight');
await page.waitForTimeout(2500);
const end = () => ev(() => { const s = window.__capsule.state, t = s.win.spots[0].tiles, u = s.units.find((q) => q.team === 'player' && q.type !== 'symbol' && q.alive); s.cmd.enemy = 'kael'; s.units.forEach((q) => { if (q.team === 'enemy') q.lead = 'kael'; if (q.team === 'enemy' && q.type !== 'symbol') q.frozen = { by: 'x' }; }); u.x = t[0].x; u.z = t[0].z; window.__capsule.syncViews(); const b = document.getElementById('btnEnd'); b.click(); b.click(); });
await end(); ok(await until(() => window.__capsule.state.win.score.player === 1 && window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber === 2, 60000), 'a point, then the enemy turn');
await page.waitForTimeout(1500); await page.screenshot({ path: `${SCRATCH}/objective-${tag}-fight.png` });
await end(); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'second point ends the fight');
ok(await page.textContent('#resultTitle') === 'VICTORY' && /You held it/.test(await page.textContent('#resultText')), 'result screen says why');
await ev(() => window.__capsule.quit()); await page.waitForTimeout(800);
if (!(await page.isVisible('#menu'))) await page.tap('#btnMenu').catch(() => {});
await page.tap('#segWin button[data-v=""]'); await page.tap('#btnStart'); await page.waitForTimeout(2500);
ok(await ev(() => !window.__capsule.state.win && !document.querySelector('#goalChip:not(.hidden)')), 'the duel has no spot and no chip');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
