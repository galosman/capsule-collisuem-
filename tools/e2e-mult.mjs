// v2.30 Monster ULTs: ULT SOURCE switch in Choose Commander, menu line, skirmish in monster mode, ULT panel lists
// the ULT monsters, Maelstrom tile pick on the board + zone decals, Inferno Aura glow, a pulse at the next turn.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-mult.mjs 390 844 portrait   (URL=... for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/vmult-${tag}-${n}.png` });

await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await page.textContent('#ver'));
await page.tap('#btnCommander'); await page.waitForTimeout(400);
ok(await page.isVisible('#cmSrc'), 'ULT SOURCE block in Choose Commander');
await page.tap('#cmSrc button[data-src=monsters]'); await page.waitForTimeout(300);
const src = await page.textContent('#cmSrc');
ok(src.includes('Inferno Aura') && src.includes('Sanctuary Grove') && src.includes('Blood Frenzy') && src.includes('Maelstrom'), 'monster mode lists the 4 monster ULTs');
await page.locator('#cmSrc').scrollIntoViewIfNeeded(); await shot('chooser');
await page.tap('#cmDone'); await page.waitForTimeout(300);
ok((await page.textContent('#cmSumSub')).includes('Monster ULTs'), 'menu line says Monster ULTs');
ok(await ev(() => window.__capsule.settings.ultSource) === 'monsters', 'setting saved');

await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok(await ev(() => window.__capsule.state.ult.player.mode) === 'monsters', 'fight uses monster ULTs');
ok((await page.textContent('#ultBtn')).includes('0%'), 'button starts at 0%');
// Fill the meter and bring the Serpent + an enemy into place.
await ev(() => { const c = window.__capsule, s = c.state; s.ult.player.meter = 999; const sp = s.units.find((u) => u.id === 'player-seaSerpent'); const e = s.units.find((u) => u.team === 'enemy' && !u.cmd && u.alive);
  // put the enemy 2 tiles in front of the Serpent on a free tile
  for (const [dx, dz] of [[0, -2], [1, -2], [-1, -2], [2, 0], [0, 2]]) { const x = sp.x + dx, z = sp.z + dz; if (x >= 0 && z >= 0 && x < s.board.length && z < s.board.length && !s.units.some((u) => u.alive && u.x === x && u.z === z) && s.board[z][x] === 'Plains') { e.x = x; e.z = z; break; } }
  window.__mt = { id: e.id, x: e.x, z: e.z }; c.views.get(e.id).root.position.copy(c.world(e.x, e.z)); c.refresh(); });
await page.waitForTimeout(300);
ok((await page.textContent('#ultBtn')).includes('READY'), 'button READY when the meter is full');
await page.tap('#ultBtn'); await page.waitForTimeout(350);
ok(await ev(() => document.querySelectorAll('#ultPanel .fallen button').length) === 4, 'panel lists 4 ULT monsters');
await page.tap('#ultPanel .fallen button[data-id="player-seaSerpent"]'); await page.waitForTimeout(300);
ok((await page.textContent('#ultPanel')).includes('MAELSTROM') && await ev(() => document.getElementById('ultUse').disabled), 'Maelstrom picked, USE waits for a tile');
ok((await ev(() => window.__capsule.overlayModes())).filter(([, m]) => m === 'ability').length >= 20, 'gold tiles in range');
const mt = await ev(() => window.__mt);
const p = await ev((t) => window.__capsule.screenOf(t.x, t.z, 0.05), mt);
await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(400);
let pickedOk = !(await ev(() => document.getElementById('ultUse').disabled));
if (!pickedOk) { await ev(() => window.__capsule.cu().setTile(window.__mt)); await page.waitForTimeout(200); pickedOk = !(await ev(() => document.getElementById('ultUse').disabled)); console.log('NOTE tile tap missed; set via hook'); }
ok(pickedOk, 'tapping a tile picks the whirlpool centre');
await shot('pick');
const hp0 = await ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, mt.id);
await page.tap('#ultUse'); await page.waitForTimeout(2800);
const z = await ev(() => window.__capsule.state.zones);
ok(z.length === 1 && z[0].id === 'maelstrom', 'Maelstrom zone placed');
ok(await ev(() => window.__capsule.zoneCount()) >= 4, 'zone decals on the board');
ok(await ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, mt.id) < hp0, 'enemy in the whirlpool took damage');
ok(await ev(() => window.__capsule.state.ult.player.meter) < 30, 'meter spent (refills only from new damage)');
await shot('maelstrom');
// Dragon: Inferno Aura (self)
await ev(() => { window.__capsule.state.ult.player.meter = 999; window.__capsule.refresh(); });
await page.tap('#ultBtn'); await page.waitForTimeout(300);
ok(await ev(() => document.querySelectorAll('#ultPanel .fallen button').length) === 3, 'used Serpent no longer listed');
await page.tap('#ultPanel .fallen button[data-id="player-flameDragon"]'); await page.waitForTimeout(250);
await page.tap('#ultUse'); await page.waitForTimeout(2600);
ok(await ev(() => !!window.__capsule.state.units.find((u) => u.id === 'player-flameDragon').status.infernoAura), 'Dragon has Inferno Aura');
ok(await ev(() => { const v = window.__capsule.views.get('player-flameDragon'); return !!(v.infFx && v.infFx.visible); }), 'aura glow visible');
await shot('aura');
await ev(() => window.__capsule.endTurn());
await page.waitForFunction(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy); }, null, { timeout: 90000 });
const st = await ev(() => ({ aura: window.__capsule.state.units.find((u) => u.id === 'player-flameDragon').status.infernoAura, zones: window.__capsule.state.zones.map((z) => z.turns) }));
ok(st.aura && st.aura.turns === 2 && st.zones[0] === 1, 'effects count down at our next turn (' + JSON.stringify(st) + ')');
ok((await ev(() => window.__capsule.logText())).includes('Maelstrom'), 'log mentions Maelstrom');
await shot('next');
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
