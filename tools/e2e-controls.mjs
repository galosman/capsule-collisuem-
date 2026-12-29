// v2.209 test (e2e-controls): touch controls. ULT aiming = one slim bar with faces (a tap on a face aims, USE fires), taps go through
// a piece that stands in front of a tile, the 2-slot Enforcer moves with two taps on either tile, LOOK AROUND from a piece's card, holding CAM turns the map.
// node tools/e2e-controls.mjs W H tag   (PART=ult | hands runs one half, URL env without a query for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], wide = w >= 900 && h >= 600;
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: !wide });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
const base = process.env.URL || 'http://game.test/index.html'; if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto(base + '?dev', { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: `${SCRATCH}/ctl-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.waitForFunction(() => window.__capsule && window.__capsule.state, null, { timeout: 30000 }); await wait(1200);
const start = async (cmd, team, map = 'khemet') => {
  await ev(([c, t, m]) => { const g = window.__capsule; g.quit && g.match && g.state.turn && g.quit(); g.profile.setCommander(c); g.profile.setTeam(t); const b = document.querySelector('#segMap [data-v="' + m + '"]'); if (b) b.click(); }, [cmd, team, map]);
  await wait(300); await ev(() => document.getElementById('btnStart').click()); await wait(3200);
  await ev(() => { const o = document.querySelector('#pfOv:not(.hidden) .pfX'); if (o) o.click(); });
  await page.waitForFunction(() => window.__capsule.playerCanAct ? window.__capsule.playerCanAct() : window.__capsule.state.turn === 'player', null, { timeout: 30000 }); await wait(600);
};
const charge = () => ev(() => { const g = window.__capsule, u = g.state.ult.player; u.meter = 400; u.used = 0; u.from = {}; u.spent = {}; u.cd = 0; delete u.at; g.refresh(); });
const openUlt = async (key) => { await charge(); await ev(() => document.getElementById('ultBtn').click()); await wait(150); await ev((k) => { const b = [...document.querySelectorAll('#ultPanel .ultRow[data-key]')].find((r) => r.dataset.key === k); if (b) b.click(); }, key); await wait(1500); };
const bar = () => ev(() => { const p = document.getElementById('ultPanel'), r = p.getBoundingClientRect(), vis = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length > 0; };
  return { h: Math.round(r.height), w: Math.round(r.width), top: Math.round(r.top), faces: [...p.querySelectorAll('.aimPics button')].map((b) => ({ id: b.dataset.to, on: b.classList.contains('on'), w: b.offsetWidth, h: b.offsetHeight })), use: !p.querySelector('#ultUse').disabled, dock: vis('dock'), team: vis('jumpBtn'), hint: vis('hint'), back: Math.min(...[...p.querySelectorAll('.aimTop button')].map((b) => Math.min(b.offsetWidth, b.offsetHeight))) }; });
const face = async (i) => { const b = page.locator('#ultPanel .aimPics button').nth(i); await b.scrollIntoViewIfNeeded(); await b.tap(); await wait(700); };

const TEAM = ['ironKnight', 'flameDragon', 'seaSerpent', 'forestGolem', 'shadowFiend'];
const PART = process.env.PART || 'all', only = (process.env.CMD || '').split(',').filter(Boolean);
if (PART !== 'hands') for (const [cmd, name] of [['cleo', 'Cleo'], ['therma', 'Therma'], ['kael', 'Kael'], ['phattra', 'Phattra'], ['seraphina', 'Seraphina']].filter((c) => !only.length || only.includes(c[0]))) {
  await start(cmd, TEAM); await openUlt('cmd');
  let b = await bar(); await shot(cmd + '-open');
  ok(b.faces.length >= 4, `${name}: ${b.faces.length} faces to pick from`);
  ok(b.h <= (h < 520 ? 190 : 160), `${name}: the panel is a slim bar (${b.w}x${b.h})`);
  ok(b.back >= 44 && b.faces.every((f) => f.w >= 44 && f.h >= 44), `${name}: every button in it is big enough for a thumb`);
  if (!wide) ok(!b.dock && !b.team && !b.hint, `${name}: the other buttons step aside`);
  ok(!b.use, `${name}: USE waits for a target`);
  await face(1); b = await bar(); await shot(cmd + '-face');
  ok(b.use && b.faces.filter((f) => f.on).length === 1, `${name}: a tap on a face aims at that person and opens USE`);
  const hid = await ev(() => { const g = window.__capsule, p = document.getElementById('ultPanel').getBoundingClientRect(); return g.state.units.filter((u) => u.alive).filter((u) => { const q = g.screenOf(u.x, u.z, 0.3); return q.x > p.left && q.x < p.right && q.y > p.top && q.y < p.bottom; }).length; });
  ok(hid === 0, `${name}: the bar covers nobody (${hid})`);
  if (cmd === 'cleo') {
    await page.tap('#aimMore'); await wait(200); await shot('cleo-options'); await page.tap('.rwRow [data-size="2"]'); await wait(200); await face(0); b = await bar();
    ok(b.use && !(await ev(() => document.getElementById('ultPanel').classList.contains('opts'))), 'Cleo: size and element fold away again once somebody is picked');
  }
  if (cmd === 'therma') { const m = () => ev(() => window.__capsule.cu().area().effect), a = await m(); await page.tap('#aimFlip'); await wait(200); ok(a !== await m(), 'Therma: one button switches between CALM and HYPE'); await face(0); }
  await page.tap('#ultUse'); await wait(1200);
  ok(await ev(() => window.__capsule.state.ult.player.used || window.__capsule.state.ult.player.cd) > 0, `${name}: USE fires it`);
  await wait(5000);
}
// a monster's ULT that wants a tile
if (PART !== 'ult') {
await start('cleo', TEAM);
await ev(() => { const g = window.__capsule, s = g.state.units.find((u) => u.team === 'player' && u.type === 'seaSerpent'), f = g.state.units.filter((u) => u.team === 'enemy' && !g.views.get(u.id).cmd)[0]; const n = [[2, 0], [0, -2], [2, -2], [1, -2], [-2, 0]].map(([x, z]) => [s.x + x, s.z + z]).find(([x, z]) => g.state.board[z] && g.state.board[z][x] !== undefined && !g.state.units.some((u) => u.alive && u.x === x && u.z === z)); f.x = n[0]; f.z = n[1]; g.refresh(); });
const sid = await ev(() => window.__capsule.state.units.find((u) => u.team === 'player' && u.type === 'seaSerpent').id);
await openUlt(sid); { let b = await bar(); ok(b.faces.length >= 1, `Maelstrom: ${b.faces.length} enemies in reach as faces`); await face(0); b = await bar(); ok(b.use, 'Maelstrom: a face puts the whirlpool there'); await shot('maelstrom'); }
await page.tap('#ultPanel .aimTop button'); await wait(300); await ev(() => window.__capsule.cu().close()); await wait(900);
// look around
const kn = await ev(() => window.__capsule.state.units.find((u) => u.team === 'player' && u.type === 'ironKnight').id);
await ev((id) => window.__capsule.select(id), kn); await wait(1200); await page.tap('#card'); await wait(500);
ok(await page.locator('#pfLook').count() === 1, 'a card on your turn has LOOK AROUND'); await shot('card');
await page.locator('#pfLook').scrollIntoViewIfNeeded(); await page.tap('#pfLook'); await wait(3000); await shot('look');
{ const a = await ev(() => { const g = window.__capsule, p = document.getElementById('lookPill').getBoundingClientRect(); return { on: !!g.gaze, cam: g.cam.eff, pill: p.height, ap: g.state.ap, x: g.state.units.map((u) => u.x + ',' + u.z).join(' ') }; });
  ok(a.on && a.cam === 'pov' && a.pill >= 44, `looking from behind them (${a.cam})`);
  await page.touchscreen.tap(w / 2, h * 0.45); await wait(900);
  const c = await ev(() => { const g = window.__capsule; return { on: !!g.gaze, cam: g.cam.eff, ap: g.state.ap, x: g.state.units.map((u) => u.x + ',' + u.z).join(' ') }; });
  ok(!c.on && c.cam !== 'pov' && c.ap === a.ap && c.x === a.x, 'a tap only ends it: nobody moves, nothing is spent'); }
// CAM: two views, hold = quarter turn
{ const m0 = await ev(() => window.__capsule.cam.mode); await page.tap('#btnView'); await wait(900); const m1 = await ev(() => window.__capsule.cam.mode); await page.tap('#btnView'); await wait(900); const m2 = await ev(() => window.__capsule.cam.mode);
  ok(m0 === 'close' && m1 === 'tac' && m2 === 'close', `CAM goes ${m0}, ${m1}, ${m2}`);
  const d0 = await ev(() => (({ pos, target }) => pos.map((v, i) => v - target[i]))(window.__capsule.cam)), bb = await page.locator('#btnView').boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForFunction((d) => { const { pos, target } = window.__capsule.cam, x = pos[0] - target[0], z = pos[2] - target[2]; return Math.abs(Math.atan2(x, z) - Math.atan2(d[0], d[2])) > 0.05; }, d0, { timeout: 6000 }).catch(() => {}); await page.mouse.up(); await wait(2200);
  const d1 = await ev(() => (({ pos, target }) => pos.map((v, i) => v - target[i]))(window.__capsule.cam)), cos = (d0[0] * d1[0] + d0[2] * d1[2]) / Math.hypot(d0[0], d0[2]) / Math.hypot(d1[0], d1[2]); await shot('turned');
  ok(Math.abs(cos) < 0.2 && await ev(() => window.__capsule.cam.mode) === 'close', `holding CAM turns the map a quarter (cos ${cos.toFixed(2)})`); await page.tap('#btnView'); await wait(600); await page.tap('#btnView'); await wait(1200); }
// taps: a usable tile behind a piece, the piece itself, the Enforcer
await start('cleo', ['enforcer', 'ironKnight', 'flameDragon', 'seaSerpent'], 'classic');
{ const en = await ev(() => { const g = window.__capsule, u = g.state.units.find((q) => q.team === 'player' && q.type === 'enforcer'); g.select(u.id); return u.id; }); await wait(1500);
  const spot = await ev((id) => { const g = window.__capsule, u = g.state.units.find((q) => q.id === id), l = g.overlayModes().filter(([, m]) => m === 'move').map(([k]) => k.split(',').map(Number)).filter(([x, z]) => x !== u.x && x !== u.x + 1); return l.map(([x, z]) => ({ x, z, p: g.screenOf(x, z, 0) })).find((q) => q.p.x > 20 && q.p.x < innerWidth - 20 && q.p.y > 90 && q.p.y < innerHeight - 260) || l.map(([x, z]) => ({ x, z, p: g.screenOf(x, z, 0) }))[0]; }, en);
  await page.touchscreen.tap(spot.p.x, spot.p.y); await wait(600); await shot('enforcer');
  const pend = await ev(() => window.__capsule.gp().pend); ok(!!pend, 'Enforcer: the first tap shows where it would stand');
  const other = await ev(([p, s]) => { const g = window.__capsule, x = p.x === s.x ? p.x + 1 : p.x; return g.screenOf(x, p.z, 0); }, [pend, spot]); await page.touchscreen.tap(other.x, other.y); await wait(1500);
  ok(await ev(([id, p]) => { const u = window.__capsule.state.units.find((q) => q.id === id); return u.x === p.x && u.z === p.z; }, [en, pend]), 'Enforcer: a tap on either of its two tiles moves it there');
  const kid = await ev(() => { const g = window.__capsule, u = g.state.units.find((q) => q.team === 'player' && q.type === 'flameDragon'); return { id: u.id, p: g.screenOf(u.x, u.z, 0.9) }; }); await page.touchscreen.tap(kid.p.x, kid.p.y); await wait(500);
  ok(await ev(() => window.__capsule.selected) === kid.id, 'a tap on somebody\'s chest still picks them'); }
}
const errs = logs.filter((l) => /error/i.test(l) && !/Failed to load resource/.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
