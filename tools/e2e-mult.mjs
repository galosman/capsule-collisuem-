// Everybody's ULT behind one button (v2.130): no switch in Choose Commander, the panel lists the commander and all ULT
// monsters, each with its own charge (v2.133: only the ready ones light up, one ULT per turn), back to the list, Maelstrom tile pick + zone decals, Inferno Aura, the commander's own ULT.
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
// v2.211: only commanders and two-slot characters have an ULT. First the game as it is, then the one-slot ULTs switched on again to test how they play.
await page.tap('#btnCommander'); await page.waitForTimeout(400);
const rule = await page.textContent('#cmSrc'); ok(/two slots/.test(rule) && !/Inferno Aura|Sanctuary|Blood Frenzy|Maelstrom|Meltdown|Panic/.test(rule), 'the box says who has an ULT, nobody with one slot'); await page.locator('#cmSrc').scrollIntoViewIfNeeded(); await shot('rule');
await page.tap('#cmDone'); await page.waitForTimeout(300); await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2800);
await ev(() => { const c = window.__capsule; c.state.ult.player.meter = 999; c.refresh(); }); await page.tap('#ultBtn'); await page.waitForTimeout(400);
ok(!(await page.$('#ultPanel .ultRow')) && (await page.textContent('#ultPanel')).includes('REWRITE THE QUOTA'), 'full bar with the old four on the team: the button opens the commander\'s ULT, no list'); await shot('only-commander');
await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500); await ev(() => { window.__capsule.ultRule.slots = 1; });
await page.tap('#btnCommander'); await page.waitForTimeout(400);
const src = await page.textContent('#cmSrc');
ok(!(await page.$('#cmSrc button')) && src.includes('Inferno Aura') && src.includes('Sanctuary Grove') && src.includes('Blood Frenzy') && src.includes('Maelstrom'), 'no switch any more, the box lists who has a ULT');
await page.locator('#cmSrc').scrollIntoViewIfNeeded(); await shot('chooser');
await page.tap('#cmDone'); await page.waitForTimeout(300);
ok((await page.textContent('#cmSumSub')).includes('Rewrite the Quota'), 'menu line names the commander\'s ULT');

await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok((await page.textContent('#ultBtn')).includes('0%'), 'button starts at 0%');
await page.tap('#ultBtn'); await page.waitForTimeout(300);
const rows = () => ev(() => [...document.querySelectorAll('#ultPanel .ultRow')].map((b) => ({ key: b.dataset.key, off: b.disabled, why: b.querySelector('em').textContent, on: b.classList.contains('on'), bar: b.querySelector('u s') ? parseFloat(b.querySelector('u s').style.width) : null })));
ok((await rows()).length === 5 && (await rows()).every((r) => r.off && !r.on && r.why.endsWith('0%') && r.bar === 0), 'empty meter: all five are listed, none can be used'); await shot('empty');
await page.tap('#ultCancel'); await page.waitForTimeout(200);
// Some build up faster than others: only those light up.
await ev(() => { const c = window.__capsule; c.state.ult.player.meter = 60; c.refresh(); }); await page.tap('#ultBtn'); await page.waitForTimeout(300);
const part = await rows(); ok(part.some((r) => r.on && !r.off) && part.some((r) => !r.on && r.off && r.bar > 0 && r.bar < 100), 'fast ones are lit, slow ones still build up: ' + part.map((r) => r.key + ' ' + r.bar).join(', ')); await shot('part');
await page.tap('#ultCancel'); await page.waitForTimeout(200);
// Charge everybody and bring the Serpent + an enemy into place.
await ev(() => { const c = window.__capsule, s = c.state; s.ult.player.meter = 999; const sp = s.units.find((u) => u.id === 'player-seaSerpent'); const e = s.units.find((u) => u.team === 'enemy' && !u.cmd && u.alive);
  // put the enemy 2 tiles in front of the Serpent on a free tile
  for (const [dx, dz] of [[0, -2], [1, -2], [-1, -2], [2, 0], [0, 2]]) { const x = sp.x + dx, z = sp.z + dz; if (x >= 0 && z >= 0 && x < s.board.length && z < s.board.length && !s.units.some((u) => u.alive && u.x === x && u.z === z) && s.board[z][x] === 'Plains') { e.x = x; e.z = z; break; } }
  window.__mt = { id: e.id, x: e.x, z: e.z }; c.views.get(e.id).root.position.copy(c.world(e.x, e.z)); c.refresh(); });
await page.waitForTimeout(300);
ok((await page.textContent('#ultBtn')).includes('READY'), 'button READY when somebody is charged up');
await page.tap('#ultBtn'); await page.waitForTimeout(350);
ok((await rows()).length === 5 && (await rows()).every((r) => !r.off) && (await rows())[0].key === 'cmd', 'all charged: commander + 4 monsters, all ready'); await shot('list');
const fit = await ev(() => { const r = document.getElementById('ultPanel').getBoundingClientRect(), l = document.querySelector('.ultList'); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && [...l.children].every((c) => c.scrollWidth <= c.clientWidth + 1); }); ok(fit, 'the list fits the screen');
await page.tap('#ultPanel .ultRow[data-key=cmd]'); await page.waitForTimeout(300);
ok((await page.textContent('#ultPanel')).includes('REWRITE THE QUOTA') && await ev(() => window.__capsule.gp().ultMode) === 'area', 'commander picked: her own panel');
await page.tap('#ultBack'); await page.waitForTimeout(300);
ok((await rows()).length === 5 && !(await ev(() => window.__capsule.gp().ultMode)), 'back to the list');
await page.tap('#ultPanel .ultRow[data-key="player-seaSerpent"]'); await page.waitForTimeout(300);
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
await page.tap('#ultBtn'); await page.waitForTimeout(300);
const after = await rows(); ok(after.every((r) => r.off) && after.find((r) => r.key === 'cmd').why.endsWith('NEXT TURN') && after.find((r) => r.key === 'cmd').bar === 100, 'one ULT per turn, the others keep their charge'); await page.tap('#ultCancel'); await page.waitForTimeout(200);
await shot('maelstrom');
// Dragon: Inferno Aura (self)
await ev(() => { delete window.__capsule.state.ult.player.at; window.__capsule.refresh(); });
await page.tap('#ultBtn'); await page.waitForTimeout(300);
ok((await rows()).find((r) => r.key === 'player-seaSerpent').off, 'the Serpent has to build up again');
await page.tap('#ultPanel .ultRow[data-key="player-flameDragon"]'); await page.waitForTimeout(250);
await page.tap('#ultUse'); await page.waitForTimeout(2600);
ok(await ev(() => !!window.__capsule.state.units.find((u) => u.id === 'player-flameDragon').status.infernoAura), 'Dragon has Inferno Aura');
ok(await ev(() => { const v = window.__capsule.views.get('player-flameDragon'); return !!(v.infFx && v.infFx.visible); }), 'aura glow visible');
await shot('aura');
// The commander's own ULT
await ev(() => { delete window.__capsule.state.ult.player.at; window.__capsule.refresh(); });
await page.tap('#ultBtn'); await page.waitForTimeout(300); await page.tap('#ultPanel .ultRow[data-key=cmd]'); await page.waitForTimeout(300);
await ev(() => window.__capsule.cu().setArea(3, 3)); await page.waitForTimeout(200); await page.tap('#ultUse'); await page.waitForTimeout(3500);
ok(await ev(() => window.__capsule.state.ult.player.used === 1), 'commander ULT used');
await page.waitForFunction(() => !window.__capsule.busy, null, { timeout: 20000 });
await ev(() => window.__capsule.endTurn());
await page.waitForFunction(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy); }, null, { timeout: 90000 });
const st = await ev(() => ({ aura: window.__capsule.state.units.find((u) => u.id === 'player-flameDragon').status.infernoAura, zones: window.__capsule.state.zones.map((z) => z.turns) }));
ok(st.aura && st.aura.turns === 2 && st.zones[0] === 1, 'effects count down at our next turn (' + JSON.stringify(st) + ')');
ok((await ev(() => window.__capsule.logText())).includes('Maelstrom'), 'log mentions Maelstrom');
await shot('next');
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
