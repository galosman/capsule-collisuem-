// Placement + subs (Skirmish, testers): the switches, placing by tap, trading places, the bench picker, START FIGHT, a sub with the
// same share of health, the newcomer sitting out the turn, undo, and the computer's sub on screen.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-subs.mjs 390 844 portrait   (URL=live address without a query, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
const browser = await launch(), logs = []; process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0]); process.exit(1); });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(); page.setDefaultTimeout(9000);
  watch(page, logs, { subs: true, bigTurns: true, circle: !!process.env.CIRCLE, closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.goto(BASE + q, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__capsule); await page.tap('#segMode button[data-v=skirmish]'); return page;
}
const until = (page, f, a, ms = 60000) => page.waitForFunction(f, a, { timeout: ms, polling: 200 }).then(() => true, () => false);
if (!process.env.QUICK) { const p = await open(''); ok(!(await p.isVisible('#homeGroup')), 'a regular player sees no switches'); await p.tap('#btnStart'); await until(p, () => window.__capsule.started && !window.__capsule.busy); ok(await p.evaluate(() => !window.__capsule.placing() && !window.__capsule.state.subs), 'and the fight starts at once, no bench'); await p.context().close(); }
const page = await open('?dev' + ART), ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${SCRATCH}/subs-${n}-${tag}.png` });
ok(await page.isVisible('#segSubs') && /2 on the bench at (5v5|6v6)/.test(await page.textContent('#homeNote')), 'menu: ' + await page.textContent('#homeNote'));
await page.locator('#homeGroup').scrollIntoViewIfNeeded(); await shot('menu');
if (!process.env.QUICK) { await ev(() => { for (const k of Object.keys(localStorage)) if (/settings/.test(k)) { const v = JSON.parse(localStorage[k]); v.subs = 2; localStorage[k] = JSON.stringify(v); } }); await page.reload(); await page.waitForFunction(() => !!window.__capsule); await page.tap('#segMode button[data-v=skirmish]'); if (await page.locator('#segSubs').isHidden()) await page.tap('#btnTests'); ok(/for 1 AP/.test(await page.textContent('#homeNote')), 'an old 2 AP setting pays 1 AP now'); }
await page.tap('#btnStart'); ok(await until(page, () => !!window.__capsule.placing()), 'the fight opens with the placement step'); await page.waitForTimeout(2600); await shot('place');
const box = (sel) => ev((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, sel), sh = await box('#plSheet');
ok(sh.l >= 0 && sh.r <= w && sh.t >= 0 && sh.b <= h, 'the sheet fits the screen');
const screen = (x, z, y = 0.02) => ev(([a, b, c]) => window.__capsule.screenOf(a, b, c), [x, z, y]);
const inView = async (x, z) => { const p = await screen(x, z); return p.x > 0 && p.x < w && p.y > 40 && p.y < h && !(p.x > sh.l && p.x < sh.r && p.y > sh.t && p.y < sh.b); };
const zone = await ev(() => { const s = window.__capsule.state, o = []; const hm = s.home.player; s.board.forEach((r, z) => r.forEach((_, x) => { if (Math.abs(x - hm.x) + Math.abs(z - hm.z) <= 4) o.push([x, z]); })); return o; });
let seen = 0; for (const [x, z] of zone) if (await inView(x, z)) seen++; ok(seen === zone.length, 'the whole safe zone is on screen (' + seen + '/' + zone.length + ')');
ok(await ev(() => { const c = window.__capsule; return c.state.units.filter((u) => u.team === 'enemy' && u.alive).length > 3 && c.homeLines() === 2; }), 'both zones are drawn');
const free = () => ev(() => window.__capsule.overlayModes().filter(([, m]) => m === 'ability').map(([k]) => k.split(',').map(Number)).filter(([x, z]) => !window.__capsule.state.units.some((u) => u.alive && u.x === x && u.z === z)));
const mine = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player' && !u.cmd && !/symbol|enforcer|kira/.test(u.type)).map((u) => ({ id: u.id, x: u.x, z: u.z, type: u.type })));
const at = (id) => ev((i) => { const u = window.__capsule.state.units.find((q) => q.id === i); return [u.x, u.z]; }, id);
{ const p = await screen(mine[0].x, mine[0].z, 0.6); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(400); }
let pick = await ev(() => window.__capsule.placing().pick); ok(!!pick, 'a tap picks a capsule: ' + pick); await shot('picked');
if (pick) { const before = await at(pick), t = (await free()).find((q) => q); const p = await screen(...t); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(500); const now = await at(pick); ok(now.join() !== before.join(), 'a tap on a tile puts it there ' + before + ' to ' + now); }
await ev(([a, b]) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === a), v = c.state.units.find((q) => q.id === b); window.__was = [u.x, u.z, v.x, v.z]; c.placing().tap(u.x, u.z); c.placing().tap(v.x, v.z); }, [mine[1].id, mine[2].id]);
ok(await ev(([a, b]) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === a), v = c.state.units.find((q) => q.id === b), q = window.__was; return u.x === q[2] && u.z === q[3] && v.x === q[0] && v.z === q[1]; }, [mine[1].id, mine[2].id]), 'two of yours trade places');
await page.tap('#plSheet button.bc >> nth=0'); await page.waitForTimeout(500); await shot('picker');
const want = await ev(() => { const b = [...document.querySelectorAll('#plPick button[data-t]')].filter((x) => !x.classList.contains('on')); return b[b.length - 1].dataset.t; });
await page.locator('#plPick button[data-t=' + want + ']').tap(); await page.waitForTimeout(300);
ok(await ev((t) => window.__capsule.state.bench.player[0].type === t, want), 'the picked character sits on the bench: ' + want);
await page.tap('#plReset'); ok((await at(mine[0].id)).join() === [mine[0].x, mine[0].z].join(), 'RESET puts everybody back');
await page.tap('#plStart'); ok(await until(page, () => !window.__capsule.placing() && !window.__capsule.busy), 'START FIGHT'); await page.waitForTimeout(2300); await shot('fight');
ok(await ev(() => { const s = window.__capsule.state; return s.units.filter((u) => u.team === 'enemy' && !/symbol/.test(u.type)).every((u) => Math.abs(u.x - s.home.enemy.x) + Math.abs(u.z - s.home.enemy.z) <= 5); }), 'the computer placed its side in its own zone');
// a sub: half health out, half health in
await ev((id) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === id); u.hp = Math.floor(u.maxHp / 2); c.syncViews(); c.select(id); }, mine[0].id); await page.waitForTimeout(700);
ok(await page.isVisible('#subBtn') && /SUB1 AP/.test(await page.textContent('#subBtn')), 'the SUB button is there'); await shot('button');
const b1 = await box('#subBtn'), u1 = await box('#ultBtn'); ok(b1.l >= 0 && b1.t >= 0 && b1.r <= w && (b1.b <= u1.t + 1 || b1.r <= u1.l + 1 || b1.l >= u1.r - 1), 'clear of the ULT button');
await page.tap('#subBtn'); await page.waitForTimeout(400); await shot('panel'); const ap = await ev(() => window.__capsule.state.ap), rows = await page.locator('#subPanel .rw').count(); ok(rows === 2, rows + ' people to choose from');
await page.tap('#subPanel .rw >> nth=0'); ok(await until(page, () => !window.__capsule.busy && !!window.__capsule.state.subs.at.player), 'the sub plays'); await page.waitForTimeout(300); await shot('subbed');
const inn = await ev(([t, id]) => { const c = window.__capsule, u = c.state.units.find((q) => q.type === t && q.team === 'player'); return u && { share: u.hp / u.maxHp, id: u.id, ap: c.state.ap, views: c.views.has(u.id) && !c.views.has(id), n: c.state.units.length }; }, [want, mine[0].id]);
ok(inn && Math.abs(inn.share - 0.5) < 0.03 && inn.ap === ap - 1 && inn.views, 'the new one has half health, 1 AP is gone: ' + JSON.stringify(inn));
await ev((id) => window.__capsule.select(id), inn.id); await page.waitForTimeout(300);
ok(/just came in/.test(await page.textContent('#hint')) && !(await ev(() => window.__capsule.moveTiles())), 'it can\'t act yet: ' + await page.textContent('#hint')); await shot('new');
await ev(() => document.getElementById('btnUndo').click()); await page.waitForTimeout(400);
ok(await ev(([id, a]) => { const c = window.__capsule; return c.state.units.some((u) => u.id === id) && c.views.has(id) && c.state.ap === a && !c.state.subs.at.player; }, [mine[0].id, ap]), 'UNDO takes the sub back');
// the last AP: both actions used, 1 AP left, and the turn waits for a quick sub
{ const was = await ev((id) => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.id === id), was = s.ap; s.ap = 1; u.acted = { at: s.turnNumber + ':player', n: 2 }; c.select(null); c.refresh(); return was; }, mine[0].id);
  await page.waitForTimeout(1500); ok(await ev(() => window.__capsule.state.turn === 'player'), 'the turn doesn\'t end by itself with 1 AP left for a sub');
  const p = await screen(...(await at(mine[0].id)), 0.6); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(700); if (!(await page.isVisible('#subBtn'))) { await ev((id) => window.__capsule.select(id), mine[0].id); await page.waitForTimeout(400); }
  ok(await page.isVisible('#subBtn') && /SUB1 AP/.test(await page.textContent('#subBtn')), 'somebody who is done for the turn can still be swapped with the last AP'); await shot('last');
  await ev(([id, w]) => { const c = window.__capsule; delete c.state.units.find((q) => q.id === id).acted; c.state.ap = w; c.refresh(); }, [mine[0].id, was]); }
await page.tap('#jumpBtn'); await page.waitForTimeout(400); ok(/YOUR BENCH/.test(await page.textContent('#jumpBar')) && /THEIR BENCH/.test(await page.textContent('#jumpBar')), 'the TEAM strip shows both benches'); await shot('team'); await page.tap('#jumpBtn');
// the zone follows the commander
{ const r = await ev(async () => { const c = window.__capsule, s = c.state, b = s.units.find((q) => q.team === 'player' && /symbol/.test(q.type)), was = c.zonesDrawn(), from = [b.x, b.z];
    const n = s.units.find((q) => q.alive && Math.abs(q.x - b.x) + Math.abs(q.z - b.z) === 1); if (n) { n.x = n.z = 4; c.syncViews(); }   // the usual line-up fences the base in
    c.select(b.id); await new Promise((q) => setTimeout(q, 300)); const t = c.overlayModes().filter(([, m]) => m === 'move').map(([k]) => k.split(',').map(Number))[0]; if (!t) return { t };
    await c.playAction({ type: 'move', unitId: b.id, x: t[0], z: t[1] }); c.refresh(); await new Promise((q) => setTimeout(q, 300)); return { t, from, was, now: c.zonesDrawn(), at: [b.x, b.z] }; });
  ok(r.t && r.now !== r.was && r.now.startsWith(r.at.join(',') + ','), 'the zone walks with the commander: ' + JSON.stringify(r)); await page.waitForTimeout(400); await shot('walk'); }
// the computer's sub, then a whole enemy turn
ok(await ev(async () => { const c = window.__capsule, s = c.state; s.turn = 'enemy'; s.ap = 6; const u = s.units.find((q) => q.team === 'enemy' && !q.cmd && !/symbol|enforcer|kira/.test(q.type)), id = s.bench.enemy[0].id; const r = await c.playAction({ type: 'sub', unitId: u.id, inId: id }); s.turn = 'player'; c.refresh(); return r && s.units.some((q) => q.id === id) && c.views.has(id) && !c.views.has(u.id); }), 'an enemy sub plays on screen');
await ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
ok(await until(page, () => window.__capsule.state.winner || (window.__capsule.state.turnNumber === 2 && window.__capsule.state.turn === 'player' && !window.__capsule.busy), null, 120000), 'the enemy plays its turn and gives it back');
if (!process.env.QUICK) { await ev(() => window.__capsule.quit()); await page.waitForTimeout(500); ok(await ev(() => !window.__capsule.started && !window.__capsule.placing() && !document.body.classList.contains('placing')), 'quit is clean');
  await page.locator('#segSubs button[data-v=off]').tap(); await page.tap('#btnStart'); await until(page, () => !!window.__capsule.placing()); ok(!(await page.locator('#plSheet .bc').count()), 'NO SUBS: only the placement'); await ev(() => window.__capsule.quit()); await page.waitForTimeout(400);
  ok(!(await page.isVisible('#plSheet')), 'quitting while placing closes the sheet');
  ok(await page.locator('#segZone').isHidden(), 'and no zone switch without subs'); await page.locator('#segSubs button[data-v=on]').tap(); await page.locator('#segZone button[data-v=stay]').tap(); ok(/corner where you start/.test(await page.textContent('#homeNote')), 'ZONE STAYS: ' + await page.textContent('#homeNote')); await page.locator('#segSubs button[data-v=off]').tap();
  await page.locator('#segPlace button[data-v=off]').tap(); await page.tap('#btnStart'); await until(page, () => window.__capsule.started && !window.__capsule.busy); ok(await ev(() => !window.__capsule.placing() && !window.__capsule.state.subs && !window.__capsule.homeLines()), 'both off: the fight as before'); }
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
