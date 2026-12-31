// v2.243 Seraphina's jump slam: as a squad character (aim by face, jump, everybody next to it stopped), as the commander from the base, the computer hit by it, the mark on people, how long it lasts.
// node tools/e2e-slam.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/slam-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(40); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 60000), txt = (s) => ev((q) => (document.querySelector(q) || {}).textContent || '', s);
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);
console.log('version', await ev(() => window.__capsule.version));
const fight = async (cmd, team) => {
  await ev(([c0, t]) => { const c = window.__capsule; if (c.started) c.quit(); c.settings.map = 'classic'; c.settings.squad = 5; c.profile.setCommander(c0); c.profile.setTeam(t); }, [cmd, team]); await wait(400);
  await click('#btnStart'); await until(() => window.__capsule.started); await wait(2200);
  await ev(() => { const c = window.__capsule, s = c.state; s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9;
    s.units.filter((u) => u.team === 'player' && u.type !== 'symbol').forEach((u, i) => Object.assign(u, u.type === 'seraphina' ? { x: 3, z: 6 } : { x: 1 + i, z: 7 }));
    const e = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); e.forEach((u, i) => Object.assign(u, { x: 7 - i, z: 0 })); [[2, 3], [3, 2], [4, 3]].forEach(([x, z], i) => Object.assign(e[i], { x, z, hp: e[i].maxHp })); window.__f = e.slice(0, 3); window.__far = e[3];
    s.ult.player.meter += 500; c.syncViews(); c.refresh(); });
  await wait(1200);
};
const aimUse = async (name) => {
  await click('#ultBtn'); await wait(500); await ev(() => { const r = [...document.querySelectorAll('#ultPanel .ultRow')].find((q) => /Masterpiece/i.test(q.textContent)); if (r) r.click(); }); await wait(700); await shot(name + '-1aim');
  await ev(() => document.querySelector('#ultPanel .aimPics button').click()); await wait(1000); await shot(name + '-2picked'); console.log('  bar: ' + (await txt('#ultPanel')).slice(0, 220));
  const b = await ev(() => window.__f.map((f) => f.hp)); await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((q) => /^\s*USE/i.test(q.textContent)); r.click(); });
  let n = 0; const t0 = Date.now(), poses = new Set(); await ev((c) => { const u = window.__capsule.state.units.find((o) => o.team === 'player' && (c ? o.cmd : o.type === 'seraphina')); window.__poses = new Set(); clearInterval(window.__pt); window.__pt = setInterval(() => { const v = window.__capsule.views.get(u.id); if (v && v.ink) window.__poses.add(v.ink.state); }, 4); }, name === 'home'); while (Date.now() - t0 < 60000 && await ev(() => window.__capsule.busy)) { const p = await ev((c) => { const c0 = window.__capsule, u = c0.state.units.find((o) => o.team === 'player' && (c ? o.cmd : o.type === 'seraphina')), v = c0.views.get(u.id); return v.ink ? v.ink.state : ''; }, name === 'home'); if (['coil', 'leap', 'fist', 'strike', 'land', 'rise'].includes(p)) { const fresh = !poses.has(p); poses.add(p); if (fresh || n < 9) await shot(name + '-3jump' + n++ + p); } else await wait(30); }
  await wait(400); await shot(name + '-4after'); return { b, poses: await ev(() => { clearInterval(window.__pt); return [...window.__poses]; }) };
};
await fight('therma', ['seraphina', 'ironKnight', 'forestGolem', 'shadowFiend']);
if (!classic) ok(await until(() => { const v = window.__capsule.views.get(window.__capsule.state.units.find((u) => u.type === 'seraphina').id); return v.ink && ['coil', 'leap', 'fist', 'strike', 'land', 'rise'].every((k) => v.ink.has(k)); }), 'her six drawings are there');
let r = await aimUse('squad'), S = await ev(() => { const c = window.__capsule, u = c.state.units.find((o) => o.type === 'seraphina'), v = c.views.get(u.id); return { x: u.x, z: u.z, hp: window.__f.map((f) => f.hp), halt: window.__f.map((f) => !!(f.status && f.status.halt)), far: !!(window.__far.status && window.__far.status.halt), mark: window.__f.filter((f) => f.alive).every((f) => c.views.get(f.id).status.halt), y: v.root.position.y, at: c.screenOf(u.x, u.z) }; });
ok(S.x === 3 && S.z === 3, 'one tap picks the tile that catches all three, she stands there: ' + S.x + ',' + S.z); ok(S.hp.every((q, i) => [20, 18].includes(r.b[i] - q)) && S.halt.every(Boolean) && !S.far, '20 damage each (18 under commander Therma or Kael), their Quotas stopped, nobody else ' + JSON.stringify(S.hp)); ok(S.mark, 'the stopped watch is over them');
if (!classic) ok(['coil', 'leap', 'fist', 'strike', 'land', 'rise'].every((k) => r.poses.includes(k)), 'jump drawings seen: ' + r.poses);
await ev(() => { const c = window.__capsule, u = c.state.units.find((o) => o.type === 'seraphina'); c.select(u.id); c.aim && 0; }); await wait(500); { const p = await ev(() => window.__capsule.screenOf(window.__f[0].x, window.__f[0].z)); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(600); ok(/QUOTA STOPPED/.test(await txt('#preview')), 'the preview says it: ' + (await txt('#preview')).slice(0, 120)); await shot('squad-5preview'); }
await ev(() => { const c = window.__capsule; window.__n = c.state.turnNumber; document.querySelector('#btnEnd').click(); }); await wait(300); await ev(() => { if (window.__capsule.state.turn === 'player' && !window.__capsule.busy) document.querySelector('#btnEnd').click(); });
ok(await until(() => window.__capsule.state.winner || (window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber > window.__n && !window.__capsule.busy), null, 180000), 'the enemy turn plays'); ok(await ev(() => window.__f.every((f) => !(f.status && f.status.halt))), 'over after their turn');
await fight('seraphina', ['ironKnight', 'forestGolem', 'shadowFiend', 'flameDragon', 'seaSerpent']); const home = await ev(() => { const u = window.__capsule.state.units.find((o) => o.team === 'player' && o.cmd); return [u.x, u.z]; });
r = await aimUse('home'); S = await ev(() => { const c = window.__capsule, u = c.state.units.find((o) => o.team === 'player' && o.cmd), v = c.views.get(u.id), p = v.root.position; return { at: [u.x, u.z], hp: window.__f.map((f) => f.hp), halt: window.__f.filter((f) => f.status && f.status.halt).length, y: p.y }; });
ok(S.at.join() === home.join() && Math.abs(S.y) < 0.4, 'the commander is back at the base'); ok(S.halt >= 2 && S.hp.some((q, i) => q === r.b[i] - 18 || q === r.b[i] - 16), S.halt + ' stopped from the base, 18 damage ' + JSON.stringify([r.b, S.hp]));
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
