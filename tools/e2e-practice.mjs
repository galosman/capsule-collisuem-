// v2.69 test (e2e-practice): the dev switch (⚙ + menu, prologues stay, real save back) and practice mode (free roam,
// fold-away panel, add / put / remove, enemy on or off, maps, commanders, HP / AP / ULT, never ends, saves nothing).
// Usage: node tools/e2e-practice.mjs W H tag   (PART=A dev switch, B editing, C turns + leaving; URL env = the live site, without ?dev)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DSF || 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ready = async () => { await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 }); await page.waitForTimeout(700); };
const go = async (q = '') => { await page.goto(base + q, { waitUntil: 'load' }); await ready(); };
const idle = () => page.waitForFunction(() => !window.__capsule.busy, null, { timeout: 60000 });
const tap = async (s) => { await page.locator(s).scrollIntoViewIfNeeded(); await page.tap(s); await page.waitForTimeout(250); };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/vprac-${tag}-${n}.png` });
const S = (f) => ev('(' + f + ')(window.__capsule)');

const part = (p) => !process.env.PART || process.env.PART === p;
/* ---- dev switch ---- */
if (part('A')) {
await go();
ok(!(await page.locator('#devGroup').count()) && !(await page.locator('#setDev').count()), 'a regular player has no dev switch');
await tap('#segMode button[data-v=story]');
ok(await page.isVisible('#btnOrigins'), 'a regular player has the prologue');
await tap('#segMode button[data-v=skirmish]');
await ev(() => localStorage.setItem('marker', '1'));
await go('?dev');
ok(await S((c) => c.dev && c.tester) && await page.isVisible('#btnDevShot'), '?dev = cheats on');
await Promise.all([page.waitForNavigation(), tap('#segDev button[data-v=off]')]); await ready();
ok(await S((c) => !c.dev && c.tester) && !(await page.locator('#btnDevShot').count()), 'cheats off with the same ?dev address');
ok(!(await page.textContent('#ver')).includes('DEV'), 'version line is the normal one');
ok(await S((c) => !c.profile.earned('solarion')), 'real progress: Solarion not earned yet');
await tap('#segMode button[data-v=story]'); ok(await page.isVisible('#btnOrigins'), 'prologues still there');
await shot('devoff'); await tap('#segMode button[data-v=skirmish]');

}
/* ---- practice ---- */
if (process.env.PART && !part('A')) { await go('?dev'); await ev(() => localStorage.setItem('capsule.devChoice', 'off')); await go('?dev'); }
const saves = () => ev(() => JSON.stringify(Object.keys(localStorage).filter((k) => !k.includes('settings')).sort().map((k) => [k, localStorage[k]])));
const before = await saves();
if (part('B') || part('C')) { await tap('#btnPractice'); await page.waitForTimeout(900); }
if (part('B')) {
ok(await S((c) => c.practice().on && c.started), 'practice starts from the menu');
ok((await page.textContent('#turnBadge')) === 'FREE ROAM' && (await page.textContent('#apNum')) === '∞ AP', 'FREE ROAM, ∞ AP');
ok(await page.isVisible('#prBtn') && !(await page.isVisible('#prPanel')), 'panel starts folded'); await shot('start');
// many moves in one turn with a real unit
const moved = await ev(async () => {
  const c = window.__capsule, id = 'player-ironKnight', { movableTiles } = await import(new URL('src/rules.js', location.href)); let n = 0;
  for (let i = 0; i < 4; i++) { const u = c.state.units.find((q) => q.id === id), t = movableTiles(c.state, u).find((q) => Math.abs(q.x - u.x) + Math.abs(q.z - u.z) > 1); if (c.selected !== id) c.select(id); c.tapTile(t.x, t.z); await new Promise((r) => setTimeout(r, 60)); while (c.busy) await new Promise((r) => setTimeout(r, 50)); if (u.x === t.x && u.z === t.z) n++; }
  return [n, c.state.turnNumber, c.state.turn];
});
ok(moved[0] === 4 && moved[1] === 1, 'the Knight moves 4 times in the same turn ' + moved);
// panel
await tap('#prBtn'); ok(await page.isVisible('#prPanel'), 'panel opens'); await page.waitForTimeout(900); await shot('panel');
const box = await ev(() => { const b = document.getElementById('prPanel').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom, innerWidth, innerHeight].map(Math.round); });
ok(box[0] >= 0 && box[1] >= 0 && box[2] <= box[4] && box[3] <= box[5], 'panel inside the screen ' + box);
ok(await page.isVisible('#prHp'), 'the picked piece has an HP slider');
await ev(() => { const i = document.getElementById('prHp'); i.value = 30; i.dispatchEvent(new Event('input')); });
ok(await S((c) => c.state.units.find((u) => u.id === 'player-ironKnight').hp) === 30, 'HP slider sets HP');
await tap('#prPanel [data-a=skip]'); await idle();
ok(await S((c) => c.state.turnNumber) === 2 && await S((c) => c.state.turn) === 'player', 'SKIP TURN passes a whole round, enemy stood still');
// add
await tap('#prPanel [data-a=addFoe]'); await page.waitForTimeout(1500); await shot('picker');
await page.fill('#prFind', 'golem'); await tap('#prPick [data-type=forestGolem]');
ok((await page.textContent('#prBtn')).includes('DONE') && !(await page.isVisible('#prPanel')), 'picking a character folds the panel, DONE pill shows'); await shot('placing');
const n0 = await S((c) => c.state.units.length);
const spots = await ev(() => window.__capsule.overlayModes().filter(([, m]) => m === 'ability').map(([k]) => k.split(',').map(Number)));
await ev((t) => window.__capsule.tapTile(...t), spots[10]); await ev((t) => window.__capsule.tapTile(...t), spots[12]); await page.waitForTimeout(200);
ok(await S((c) => c.state.units.length) === n0 + 2 && await S((c) => c.state.units.every((u) => c.views.has(u.id))), 'two more Golems on the board');
await tap('#prBtn');
// put anywhere, by a real tap on the board
await ev((t) => window.__capsule.tapTile(...t), spots[10]); await page.waitForTimeout(200); await tap('#prBtn');
ok((await page.textContent('#prWho')).includes('ENEMY'), 'an enemy can be edited too'); await tap('#prPanel [data-a=move]');
await ev(() => { while (window.__capsule.cam.mode !== 'tac') window.__capsule.cycleCam(); }); await page.waitForTimeout(900);
const to = await ev(() => { const c = window.__capsule; return c.overlayModes().filter(([, m]) => m === 'ability').map(([k]) => k.split(',').map(Number)).map(([x, z]) => ({ x, z, p: c.screenOf(x, z, 0) })).find((t) => t.x === 4 && t.z >= 3) || null; });
await page.touchscreen.tap(to.p.x, to.p.y); await page.waitForTimeout(300);
ok(await ev((t) => { const u = window.__capsule.state.units.find((q) => q.x === t.x && q.z === t.z); return !!u && u.type === 'forestGolem'; }, to), 'PUT ANYWHERE by tapping the board ' + to.x + ',' + to.z);
await tap('#prBtn'); await ev((t) => window.__capsule.tapTile(t.x, t.z), to); await page.waitForTimeout(150); await tap('#prBtn');
await tap('#prPanel [data-a=remove]'); ok(await S((c) => c.state.units.length) === n0 + 1, 'REMOVE');
// ULT again and again
ok(await S((c) => c.practice().opts.ult) && (await page.textContent('#ultBtn')).includes('READY'), 'ULT ready');
await ev(() => { const i = document.getElementById('prUltP'); i.value = 40; i.dispatchEvent(new Event('input')); }); await page.waitForTimeout(150);
ok(!(await S((c) => c.practice().opts.ult)) && await S((c) => { const m = c.state.ult.player.meter; return m >= 20 && m <= 42; }), 'ULT slider switches "always ready" off');
await ev(() => { const i = document.getElementById('prApP'); i.value = 9; i.dispatchEvent(new Event('input')); }); await page.waitForTimeout(150);
ok(await S((c) => c.state.ap) === 9 && !(await S((c) => c.practice().opts.free)), 'AP slider gives 9 AP and leaves free roam');
// map + commander
for (const m of ['khemet', 'azurea', 'story:quay', 'story:breakout', 'classic']) { await page.selectOption('#prMap', m); await page.waitForTimeout(m === 'classic' ? 500 : 1100); ok(await S((c) => c.practice().on && c.state.units.length) === n0 + 1, 'map ' + m + ' (' + await S((c) => c.arenaKey) + ')'); if (m === 'story:quay') await shot('quay'); }
await page.selectOption('#prCmdP', 'orphan'); await page.waitForTimeout(500); ok(await S((c) => c.state.cmd.player) === 'orphan', 'commander swapped');
await tap('#prPanel [data-t=free]'); await tap('#prFold');
}
if (part('C')) {
if (process.env.PART) ok(await S((c) => c.practice().on), 'practice on');
await tap('#prBtn'); await tap('#prPanel [data-t=foe]'); await tap('#prFold');
// enemy acts
await tap('#btnEnd'); await page.waitForTimeout(300); ok(await S((c) => c.state.turn) === 'enemy', 'END TURN hands over at once');
await page.waitForFunction(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, { timeout: 120000 });
ok(await S((c) => c.logRows('enemy').length) > 0 || await S((c) => c.logText().length) > 0, 'the enemy played a turn');
// a commander falls: nothing ends
await tap('#prBtn'); await tap('#prPanel [data-t=noKo]'); await tap('#prFold');
await ev(async () => {
  const c = window.__capsule, s = c.state, e = s.units.find((u) => u.team === 'enemy' && u.type === 'symbol'), a = s.units.find((u) => u.id === 'player-flameDragon');
  const t = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [e.x + x, e.z + z]).find(([x, z]) => s.board[z] && s.board[z][x] === 'Plains');
  const o = s.units.find((u) => u.alive && u !== a && u.x === t[0] && u.z === t[1]); if (o) { o.x = a.x; o.z = a.z; }
  a.x = t[0]; a.z = t[1]; e.hp = 1; c.refresh(); await c.attack(a.id, e.id);
}); await page.waitForTimeout(1500); await idle();
ok(await S((c) => !c.state.winner && c.state.units.find((u) => u.team === 'enemy' && u.type === 'symbol').alive) && !(await page.isVisible('#result')), 'commander KO: stands up again, no result screen'); await shot('standup');
// every character can stand on the board
await ev(async () => { const c = window.__capsule, p = c.practice(); const { ROSTER } = await import(new URL('src/rules.js', location.href)); const { STORY_UNITS } = await import(new URL('src/storyUnits.js', location.href)); const { FIELD_UNITS } = await import(new URL('src/fieldCommanders.js', location.href));
  p.act('map', 'azurea');
  for (const t of [...ROSTER, ...Object.keys(FIELD_UNITS), ...Object.keys(STORY_UNITS)]) {
    if (c.state.units.some((q) => q.team === 'player' && q.cmd === t)) continue;   // whoever leads this side can't stand on the board as well (v2.226)
    for (const u of [...c.state.units]) if (u.team === 'player' && !u.cmd) { c.select(u.id); c.practice().act('remove'); }
    c.practice().act('add', { type: t, team: 'player' }); const k = c.overlayModes().filter(([, m]) => m === 'ability')[20][0].split(',').map(Number); c.tapTile(...k); c.practice().act('done');
    const u = c.state.units.find((q) => q.type === t && q.team === 'player'); if (!u || !c.views.has(u.id)) throw new Error('no view for ' + t); c.select(u.id);
  } });
ok(true, 'every character was added and picked');
ok(await saves() === before, 'no save changed (XP, wins, progress)');
// restart, leave
await tap('#btnMenu'); ok((await page.textContent('#btnQuit')) === 'LEAVE PRACTICE', 'menu says LEAVE PRACTICE');
await tap('#btnRestart'); await tap('#rsYes'); await page.waitForTimeout(700); ok(await S((c) => c.practice().on), 'restart stays in practice');
await tap('#btnMenu'); await ev(() => { document.getElementById('btnQuit').click(); document.getElementById('btnQuit').click(); }); await page.waitForTimeout(700);
ok(!(await page.isVisible('#prBtn')) && !(await S((c) => c.started)), 'back on the menu, pill gone');
await page.tap('#btnStart'); await page.waitForTimeout(3000); ok(await S((c) => c.match.mode === 'skirmish' && c.state.ap === 6 && !c.state.practice), 'a normal fight is normal');
}
if (part('A')) {   // ⚙ switch asks once in a fight
if (process.env.PART) { await tap('#btnStart'); await page.waitForTimeout(2500); }
await tap('#btnGear'); await tap('#setDev'); ok((await page.textContent('#setDev')) === 'SURE?', '⚙ asks before ending a fight'); await shot('gear');
await page.waitForTimeout(3200); ok((await page.textContent('#setDev')) === 'OFF', 'and forgets it after 3 s');
await Promise.all([page.waitForNavigation(), ev(() => { const b = document.getElementById('setDev'); b.click(); b.click(); })]); await ready(); ok(await S((c) => c.dev), 'cheats back on');
await tap('#btnPractice'); await page.waitForTimeout(700); ok(await S((c) => c.practice().on), 'practice in dev mode');
}
const errs = logs.filter((l) => /pageerror|\[error\]/i.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 4).join(' | '));
await browser.close();
