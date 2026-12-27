// v2.41 field commanders: Choose Commander → Orphan Man → THE FIELD → advisor pick; fight starts with him on the
// board (2 slots, 3 monsters, +2 AP), the advisor standee holds the back line, he moves and uses Shield Projection,
// commander + advisor cards. Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-field.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = (process.env.URL || 'http://game.test/index.html') + '?dev';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/field-${tag}-${n}.png` });

await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
await page.tap('#btnCommander'); await page.waitForTimeout(400);
await page.tap('.cmCard[data-id=seraphina]'); await page.waitForTimeout(300);
ok(!(await page.isVisible('#cmField')), 'no field switch for a commander without advisors (Seraphina)');
await page.tap('.cmCard[data-id=orphan]'); await page.waitForTimeout(300);
ok(await page.isVisible('#cmField'), 'Orphan Man shows the FIGHTS FROM switch');
await page.tap('#cmField .seg button[data-f=field]'); await page.waitForTimeout(300);
ok((await page.$$('#cmField .cmAdv>div')).length === 2, 'two advisors to pick');
ok(await ev(() => [...document.querySelectorAll('#cmField .cmAdv img')].every((i) => i.complete && i.naturalWidth > 0)), 'advisor portraits load');
await page.tap('#cmField .cmAdv>div[data-adv=bram]'); await page.waitForTimeout(300);
ok(await ev(() => document.querySelector('#cmField .cmAdv>div[data-adv=bram]').classList.contains('on')), 'Bram picked');
await page.locator('#cmField').scrollIntoViewIfNeeded(); await shot('chooser');
await page.tap('#cmDone'); await page.waitForTimeout(300);
ok(/ON THE FIELD · advisor Bram/.test(await page.textContent('#cmSumSub')), 'menu line says ON THE FIELD with Bram');

await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2800);
const st = await ev(() => { const s = window.__capsule.state; return { field: s.field, ap: s.ap, mine: s.units.filter((u) => u.team === 'player').map((u) => [u.type, u.cmd || '', u.adv || '']) }; });
ok(st.field && st.field.player && st.field.player.advisor === 'bram', 'state has Orphan Man on the field with Bram');
ok(st.mine.length === 5 && st.mine.some(([t, c]) => t === 'fieldOrphan' && c === 'orphan') && st.mine.some(([t, , a]) => t === 'symbol' && a === 'bram'), 'board: advisor + Orphan Man + 3 monsters (' + st.mine.map((m) => m[0]).join(',') + ')');
ok(st.ap === 8, 'player has 8 AP (6 + 2 while he stands)');
ok(await ev(() => { const v = window.__capsule.views.get('player-fieldOrphan'); return !!(v && v.cmd === 'orphan'); }), 'Orphan Man uses his commander model');
ok(await ev(() => !!window.__capsule.views.get('player-symbol')), 'advisor standee on the back line');
await shot('board');
// Move him, then Shield Projection on an ally.
const moved = await ev(() => { const c = window.__capsule, s = c.state, o = s.units.find((u) => u.type === 'fieldOrphan' && u.team === 'player'); const x0 = o.x, z0 = o.z; c.select(o.id); return { x0, z0 }; });
await page.waitForTimeout(300);
const tile = await ev(() => { const m = window.__capsule.overlayModes().find(([, k]) => k === 'move'); return m && m[0]; });
ok(!!tile, 'he has blue move tiles (' + tile + ')');
if (tile) {
  const [x, z] = tile.split(',').map(Number);
  const p = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.1), [x, z]);
  await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(1500);
  ok(await ev(([x, z]) => { const o = window.__capsule.state.units.find((u) => u.type === 'fieldOrphan' && u.team === 'player'); return o.x === x && o.z === z; }, [x, z]), 'Orphan Man moved');
}
ok(await ev(() => window.__capsule.state.units.find((u) => u.type === 'fieldOrphan' && u.team === 'player').alive), 'still standing');
await ev(() => window.__capsule.select('player-fieldOrphan')); await page.waitForTimeout(300);
ok(await page.isVisible('#btnAbility'), 'gold ability button for Shield Projection');
await page.tap('#card'); await page.waitForTimeout(500);
const cc = await page.textContent('#pfBody');
ok(cc.includes('ON THE FIELD') && cc.includes('Shield Projection') && cc.includes('Remote Interception'), 'commander card shows field info');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(250);
await ev(() => window.__capsule.select('player-symbol')); await page.waitForTimeout(300);
await page.tap('#card'); await page.waitForTimeout(500);
const ac = await page.textContent('#pfBody');
ok(ac.includes('BRAM') && ac.includes('Shield Wall') && ac.includes('match is lost'), 'advisor card: name, team-up, champion rule' + (ac.includes('Shield Wall') ? '' : ': ' + ac.slice(0, 200)));
await shot('advisor-card');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(250);
// v2.63 field commanders attack (Orphan Man very weakly); a fallen field commander locks the ULT for the fight.
{
  const pair = await ev(() => {
    const c = window.__capsule, s = c.state, o = s.units.find((u) => u.type === 'fieldOrphan' && u.team === 'player');
    const f = s.units.find((u) => u.team === 'enemy' && u.alive && !u.cmd && u.type !== 'symbol');
    const spots = [[0, -1], [0, 1], [1, 0], [-1, 0]].map(([dx, dz]) => [o.x + dx, o.z + dz]);
    const free = spots.find(([x, z]) => x >= 0 && z >= 0 && x < s.board.length && z < s.board.length && !s.units.some((u) => u.alive && u.x === x && u.z === z) && s.board[z][x] === 'Plains')
      || spots.find(([x, z]) => x >= 0 && z >= 0 && x < s.board.length && z < s.board.length && !s.units.some((u) => u.alive && u.x === x && u.z === z));
    f.x = free[0]; f.z = free[1]; c.views.get(f.id).root.position.copy(c.world(f.x, f.z));
    s.ap = Math.max(s.ap, 4); c.refresh(); return { id: f.id, hp: f.hp };
  });
  await ev(() => window.__capsule.select('player-fieldOrphan')); await page.waitForTimeout(300);
  ok(await ev(() => window.__capsule.overlayModes().some(([, k]) => k === 'attack')), 'Orphan Man has a red attack tile');
  const p = await ev((id) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); return c.screenOf(u.x, u.z, 0.6); }, pair.id);
  await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
  if (await page.isVisible('#btnAttack')) await page.tap('#btnAttack');
  await page.waitForTimeout(2200);
  const hp1 = await ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, pair.id);
  ok(hp1 < pair.hp && pair.hp - hp1 <= 12, 'Orphan Man lands a weak hit (' + (pair.hp - hp1) + ')');
  await ev(() => { const c = window.__capsule, o = c.state.units.find((u) => u.type === 'fieldOrphan' && u.team === 'player'); o.alive = false; o.hp = 0; c.state.ult.player.meter = 999; c.refresh(); });
  await page.waitForTimeout(300);
  await page.tap('#ultBtn'); await page.waitForTimeout(300);
  ok(await ev(() => { const r = [...document.querySelectorAll('#ultPanel .ultRow')]; return r[0].disabled && /FALLEN/.test(r[0].textContent) && r.length > 1 && !r[1].disabled; }), 'once he falls his ULT is gone, the monsters keep theirs'); await ev(() => window.__capsule.cu().close());
}
// v2.56 Cleo on the field with a devotee advisor, then Phattra with Cleo.
await ev(() => window.__capsule.quit && window.__capsule.quit()); await page.waitForTimeout(800);
await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
await page.tap('#btnCommander'); await page.waitForTimeout(400);
await page.tap('.cmCard[data-id=cleo]'); await page.waitForTimeout(300);
await page.tap('#cmField .seg button[data-f=field]'); await page.waitForTimeout(300);
ok((await page.$$('#cmField .cmAdv>div')).length === 5, 'Cleo: five advisors (Phattra + 4 devotees)');
ok((await page.textContent('#cmField')).includes('Royal Decree') && (await page.textContent('#cmField')).startsWith('CLEO FIGHTS FROM'), 'Cleo field text: her ability, her name');
await page.tap('#cmField .cmAdv>div[data-adv=veiledSpy]'); await page.waitForTimeout(300);
await page.locator('#cmField').scrollIntoViewIfNeeded(); await shot('cleo-chooser');
await page.tap('#cmDone'); await page.waitForTimeout(300);
await page.tap('#btnStart'); await page.waitForTimeout(2800);
const cs = await ev(() => { const s = window.__capsule.state; return { f: s.field && s.field.player, mine: s.units.filter((u) => u.team === 'player').map((u) => [u.type, u.cmd || '', u.adv || '']) }; });
ok(cs.f && cs.f.cmd === 'cleo' && cs.f.advisor === 'veiledSpy', 'Cleo on the field with the Veiled Spy');
ok(cs.mine.some(([t, c]) => t === 'fieldCleo' && c === 'cleo') && cs.mine.some(([t, , a]) => t === 'symbol' && a === 'veiledSpy'), 'board: Cleo piece + Veiled Spy on the back line (' + cs.mine.map((m) => m[0]).join(',') + ')');
await ev(() => window.__capsule.select('player-fieldCleo')); await page.waitForTimeout(300);
ok(await page.isVisible('#btnAbility'), 'gold ability button for Royal Decree');
await page.tap('#btnAbility'); await page.waitForTimeout(400);
const dg = await ev(() => window.__capsule.overlayModes().filter(([, k]) => k === 'ability').map(([k]) => k));
ok(dg.length >= 1, 'Decree targets glow (' + dg.length + ')');
if (dg.length) {
  const [x, z] = dg[0].split(',').map(Number);
  await ev(([x, z]) => window.__capsule.aimTap(x, z), [x, z]); await page.waitForTimeout(250);
  ok((await ev(() => document.getElementById('preview').innerText)).includes('Royal Decree'), 'preview explains the Decree');
  await page.tap('#btnAbility'); await page.waitForTimeout(1800);
  ok(await ev(() => window.__capsule.state.units.some((u) => u.team === 'player' && u.hype)), 'Royal Decree hypes an ally');
}
await shot('cleo-board');
await ev(() => window.__capsule.quit && window.__capsule.quit()); await page.waitForTimeout(800);
await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
await page.tap('#btnCommander'); await page.waitForTimeout(400);
await page.tap('.cmCard[data-id=phattra]'); await page.waitForTimeout(300);
await page.tap('#cmField .seg button[data-f=field]'); await page.waitForTimeout(300);
ok((await page.$$('#cmField .cmAdv>div')).length === 1 && await page.isVisible('#cmField .cmAdv>div[data-adv=cleo].on'), 'Phattra: Cleo is her advisor, picked by default');
await page.tap('#cmDone'); await page.waitForTimeout(300);
await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok(await ev(() => { const s = window.__capsule.state, v = window.__capsule.views.get('player-symbol'); return s.field.player.cmd === 'phattra' && s.field.player.advisor === 'cleo' && !!v; }), 'Phattra on the field, Cleo on the back line');
ok(await ev(() => !!window.__capsule.views.get('player-fieldPhattra')), 'Phattra piece on the board');
await shot('phattra-board');
const errs = logs.filter((l) => !/^\[(warning|log|info|debug)\]/.test(l) && !/404|Failed to load resource/.test(l));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
