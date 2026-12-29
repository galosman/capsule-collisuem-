// The commander's domes in a real Story fight: the DOMES row, picking + placing, trapped and protected people, stacks, the enemy at the shell, undo,
// a broken Ice Dome, and that a regular player sees none of it.
// node tools/e2e-domes.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || 'portrait'];
const art = process.env.ART ? 'art=' + process.env.ART : '', URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function start(query) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w > 1000 ? 1 : 2, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true });
  if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript(() => { for (const p of ['', 'dev.']) if (!localStorage.getItem(p + 'seeded')) { localStorage.setItem(p + 'seeded', '1'); localStorage.setItem(p + 'capsule.explore.v1', JSON.stringify({ gold: 0, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-dune', 'khe-pyre', 'khe-tomb'], pos: { khemet: { x: 15.5, z: 9.2 } }, seen: ['khemet-arrive', 'khemet-seal', 'khemet-boss'], where: 'khemet' })); } });
  await page.goto(URL + '?' + [query, art].filter(Boolean).join('&'), { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const until = (f, ms = 60000) => page.waitForFunction(f, null, { timeout: ms, polling: 150 }).then(() => true, () => false);
  await page.evaluate(() => document.getElementById('btnExplore').click()); await page.waitForTimeout(1500);
  for (let i = 0; i < 40 && !(await page.evaluate(() => window.__capsule.started)); i++) { await page.evaluate(() => { const x = window.__capsule.explore(); if (x.scene) x.skipScene(); else if (/CHALLENGE/.test(document.getElementById('xAct').textContent)) document.getElementById('xAct').click(); }); await page.waitForTimeout(400); }
  ok(await until(() => window.__capsule.started && !window.__capsule.busy), 'the fight started'); await page.waitForTimeout(1500);
  return { page, logs, until, ev: (f, a) => page.evaluate(f, a), shot: (n) => page.screenshot({ path: `${SCRATCH}/domes-${tag}-${n}.png` }) };
}
{
  const { page, logs, until, ev, shot } = await start('dev');
  const only = process.env.QUICK;
  console.log('version', await ev(() => window.__capsule.version));
  const own = () => until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy);
  const end = async () => { for (let i = 0; i < 4 && await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy); i++) { await ev(() => document.getElementById('btnEnd').click()); await page.waitForTimeout(400); } };
  const tap = async (x, z) => { const p = await ev((t) => window.__capsule.screenOf(t.x, t.z, 0.05), { x, z }); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(350); };
  // everybody out of the way except one of theirs next to one of yours
  await ev(() => { const c = window.__capsule, s = c.state; for (const u of s.units) { if (u.type !== 'symbol') u.hp = u.maxHp = 300; }
    const n = s.board.length, free = (x, z) => ['Plains', 'Forest', 'Ice'].includes(s.board[z][x]) && !s.units.some((u) => u.alive && u.x === x && u.z === z); let spot = null;
    for (let z = 3; z < n - 3 && !spot; z++) for (let x = 2; x < n - 2 && !spot; x++) if ([[0, 0], [1, 0], [2, 0]].every(([a, b]) => free(x + a, z + b)) && !s.units.some((u) => u.alive && Math.abs(u.x - x) < 3 && Math.abs(u.z - z) < 3)) spot = { x, z };
    const mine = s.units.filter((u) => u.team === 'player' && u.type !== 'symbol'), foe = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol' && true) || s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol');
    Object.assign(mine[0], { x: spot.x, z: spot.z }); Object.assign(foe, { x: spot.x + 2, z: spot.z }); window.__d = { spot, me: mine[0].id, foe: foe.id }; c.syncViews(); c.refresh(); });
  await page.waitForTimeout(400); const D = await ev(() => window.__d);
  ok(await ev(() => !!window.__capsule.state.domes), 'this fight has domes');
  await page.tap('#ultBtn'); await page.waitForTimeout(400); ok(await page.isVisible('#domeOpen'), 'ULT button: a DOMES row · ' + (await page.textContent('#domeOpen'))); await shot('list');
  await page.tap('#domeOpen'); await page.waitForTimeout(700); ok(await ev(() => window.__capsule.gp().ultMode) === 'dome' && await page.isDisabled('#ultUse'), 'pick a dome, then a spot'); await shot('pick');
  await page.tap('#aimMore'); await page.waitForTimeout(300);
  const sizes = await ev(() => [...document.querySelectorAll('#ultPanel button:not(.aimPics button)')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight]; })); ok(sizes.every(([a, b, c]) => a >= 44 && b >= 40 && c), 'buttons are big enough and on screen ' + JSON.stringify(sizes));
  await page.tap('[data-dome=woodDome]'); await tap(D.spot.x, D.spot.z); ok(!(await page.isDisabled('#ultUse')), 'a tap on the board places it: ' + await page.textContent('#ultPanel .pick')); await shot('placed');
  const ap = await ev(() => window.__capsule.state.ap); await page.tap('#ultUse'); await own(); await page.waitForTimeout(300);
  ok(await ev(() => window.__capsule.state.units.some((u) => u.type === 'woodDome' && u.alive)) && await ev(() => window.__capsule.state.ap) === ap - 1, 'the Wood Dome stands, 1 AP'); await shot('wood');
  await ev(() => document.getElementById('btnUndo').click()); await page.waitForTimeout(500); ok(await ev(() => window.__capsule.state.ap) === ap && !(await ev(() => window.__capsule.state.units.some((u) => u.type === 'woodDome'))), 'undo takes it back');
  // Ice Dome around yours, the enemy next to it has to hit the shell
  await page.tap('#ultBtn'); await page.waitForTimeout(300); await page.tap('#domeOpen'); await page.waitForTimeout(500); await page.tap('#aimMore'); await page.waitForTimeout(200); await page.tap('[data-dome=iceDome]'); await tap(D.spot.x, D.spot.z); await page.tap('#ultUse'); await own(); await page.waitForTimeout(400);
  ok(await ev(() => window.__capsule.state.units.some((u) => u.type === 'iceDome' && u.alive)), 'Ice Dome: ' + (await ev(() => window.__capsule.logText())).split('\n').find((l) => l.includes('Ice Dome'))); await shot('ice');
  await page.tap('#ultBtn'); await page.waitForTimeout(300); ok(await page.isDisabled('#domeOpen') && (await page.textContent('#domeOpen')).includes('BACK IN'), 'then it rests: ' + await page.textContent('#domeOpen em')); await page.tap('#ultCancel');
  const hp = await ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, D.me); await end(); await until(() => window.__capsule.state.turn === 'enemy'); await page.waitForTimeout(3500); await shot('enemy'); await own(); await page.waitForTimeout(500);
  const r = await ev((id) => { const s = window.__capsule.state, u = s.units.find((q) => q.id === id), d = s.units.find((q) => q.type === 'iceDome'); return { hp: u.hp, stack: u.stack, dome: d.hp, alive: d.alive }; }, D.me);
  ok(r.hp === hp, 'nobody got through: ' + JSON.stringify(r)); ok(!r.alive || r.stack.atk === 1, 'one stack for staying inside'); await shot('stack');
  // now it breaks: whoever stands next to it is chilled
  await ev((d) => { const s = window.__capsule.state, i = s.units.find((q) => q.type === 'iceDome'); i.hp = 1; for (const u of s.units) if (u.team === 'enemy' && u.id !== d.foe && u.type !== 'symbol') u.frozen = { by: 'player' }; const f = s.units.find((u) => u.id === d.foe); Object.assign(f, { x: d.spot.x + 2, z: d.spot.z }); window.__capsule.syncViews(); }, D);
  const broken = () => ev(() => window.__capsule.logText().includes('breaks!'));
  for (let i = 0; i < 4 && !(await broken()); i++) { await ev((d) => { const s = window.__capsule.state, q = s.units.find((u) => u.type === 'iceDome'); if (q.alive) q.life = 4; const f = s.units.find((u) => u.id === d.foe); if (f.alive) delete f.frozen; }, D); await end(); await until(() => window.__capsule.state.turn === 'enemy' || window.__capsule.logText().includes('breaks!'), 8000); await own(); await page.waitForTimeout(500); }
  ok(await broken(), 'the shell breaks and the log says so'); await shot('after');
  // Quota Dome, found as an ULT
  await ev((d) => { const c = window.__capsule, s = c.state; s.swap = { ...(s.swap || {}), player: 'quotaDome' }; s.ult.player.meter = 999; s.ult.player.at = null; for (const u of s.units) { if (/Dome$/.test(u.type)) u.alive = false; if (u.team === 'enemy' && u.type !== 'symbol' && Math.abs(u.x - d.spot.x) < 3 && Math.abs(u.z - d.spot.z) < 3) u.alive = false; delete u.domed; } c.syncViews(); c.refresh(); }, D);
  await page.waitForTimeout(400); await page.tap('#ultBtn'); await page.waitForTimeout(400); await page.tap('.ultRow[data-key=cmd]'); await page.waitForTimeout(700); await tap(D.spot.x, D.spot.z);
  ok(!(await page.isDisabled('#ultUse')), 'Quota Dome is placed like the others: ' + await page.textContent('#ultPanel .pick')); await shot('quota-pick');
  const life = await ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, D.me); await page.tap('#ultUse'); await page.waitForTimeout(800); await own(); await page.waitForTimeout(500);
  ok(await ev(() => window.__capsule.state.units.some((u) => u.type === 'quotaDome' && u.alive)), 'the Quota Dome stands'); await shot('quota');
  await end(); await until(() => window.__capsule.state.turn === 'enemy', 8000); await own(); await page.waitForTimeout(500);
  const q = await ev((id) => { const s = window.__capsule.state, u = s.units.find((o) => o.id === id), d = s.units.find((o) => o.type === 'quotaDome'); return { hp: u.hp, stack: u.stack, dome: d.maxHp, alive: d.alive }; }, D.me);
  ok(!q.alive && q.dome === 999 && q.hp === life - 9 && q.stack.atk >= 1 && q.stack.def >= 1, 'one enemy turn later: gone by itself, 9 health gone (from ' + life + '), attack + defense up ' + JSON.stringify(q)); if (process.env.LOG) console.log((await ev(() => window.__capsule.logText())).split('\n').slice(-1)[0].slice(-1800)); await shot('quota-tick');
  const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|favicon|ERR_/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await page.context().close();
}
{
  const { page, ev } = await start('');
  ok(await ev(() => !window.__capsule.state.domes), 'a regular player has no domes yet'); await page.tap('#ultBtn'); await page.waitForTimeout(300); ok(!(await page.$('#domeOpen')), 'and no row for them'); await page.context().close();
}
await browser.close();
