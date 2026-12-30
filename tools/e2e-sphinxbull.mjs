// v2.233 Sphinx & Bull: Edit Team tile, both cards, transform, Fetch This!, the leash, Respect Us!, the ULT, taps past the tall drawing, a demo and Story lock.
// node tools/e2e-sphinxbull.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/pair-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 40000), txt = (s) => ev((q) => (document.querySelector(q) || {}).textContent || '', s), seen = (s) => ev((q) => { const b = document.querySelector(q); return !!b && b.getClientRects().length > 0; }, s);
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);   // a regular player, no ?dev
console.log('version', await ev(() => window.__capsule.version)); ok(await ev(() => window.__capsule.profile.isUnlocked('sphinxBull')), 'open to a regular player');
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; c.profile.setCommander('therma'); c.profile.setTeam(['sphinxBull', 'ironKnight', 'forestGolem', 'shadowFiend']); });
await click('#btnTeam'); await wait(900); const T = await ev(() => { const l = [...document.querySelectorAll('.mtile')].filter((x) => /^Sphinx & Bull/.test(x.querySelector('.nm').firstChild.textContent)); l[0].scrollIntoView({ block: 'center' }); return { n: l.length, badge: l[0].querySelector('.badge').textContent, text: l[0].textContent }; });
ok(T.n === 1 && T.badge === 'IN' && /2 team slots/.test(T.text) && /★ ULT/.test(T.text), 'one tile: two slots, an ULT, ' + T.badge); await wait(500); await shot('team'); await page.keyboard.press('Escape'); await wait(300);
await click('#btnStart'); await until(() => window.__capsule.started); await wait(2200);
const place = (type, at, foe = [3, 3]) => ev(([y, me, f]) => { const c = window.__capsule, s = c.state; s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9; const u = s.units.find((q) => q.team === 'player' && /^sphinx/.test(q.type)); window.__u = u; Object.assign(u, { x: me[0], z: me[1] }); s.actions = s.actions || 0; delete u.acted; delete u.abilityUsed; delete u.abilityUsed2; delete u.movedAt;
  const mine = s.units.filter((q) => q.team === 'player' && q !== u && q.type !== 'symbol'); mine.forEach((q, i) => Object.assign(q, { x: [6, 1, 6][i], z: [6, 6, 5][i] })); const e = s.units.filter((q) => q.team === 'enemy' && q.type !== 'symbol'); e.forEach((q, i) => Object.assign(q, { x: 7 - i, z: 0, hp: q.maxHp })); Object.assign(e[0], { x: f[0], z: f[1] }); Object.assign(e[1], { x: f[0] + 1, z: f[1] }); window.__f = e[0]; window.__g = e[1];
  c.syncViews(); for (const v of c.views.values()) { const q = s.units.find((o) => o.id === v.id); if (q) { if (c.world) v.root.position.copy(c.world(q.x, q.z)); } } c.refresh(); }, [type, at, foe]);
const pick = () => ev(() => window.__capsule.select(window.__u.id)), st = () => ev(() => { const s = window.__capsule.state; return { ap: s.ap, type: window.__u.type, hp: window.__u.hp, max: window.__u.maxHp, f: [window.__f.x, window.__f.z, window.__f.hp], leash: !!(window.__f.status && window.__f.status.leash), burn: !!window.__f.burn }; });
await place(0, [3, 4]); await wait(300); await pick(); await wait(1300); await shot('1pets');
ok(await seen('#btnTwo') && !(await seen('#btnAbility')), 'as pets there is only TRANSFORM: ' + await txt('#btnTwo'));
if (!classic) ok(await until(() => window.__capsule.views.get(window.__u.id).ink, null, 40000), 'the pets are drawn');
await ev(() => { window.__u.hp = 50; window.__capsule.refresh(); }); let a = await st(); await click('#btnTwo'); await wait(1500); await shot('2change'); await free(); await wait(500); let b = await st();
ok(b.type === 'sphinxBullBig' && b.hp === 70 && b.max === 140 && b.ap === a.ap, 'the beast: free, 50 of 100 health became ' + b.hp + ' of ' + b.max); await ev(() => window.__capsule.closePanels && window.__capsule.closePanels()); await pick(); await wait(1200); await shot('3beast');
if (!classic) ok(await until(() => { const v = window.__capsule.views.get(window.__u.id); return v.ink && v.ink.seq('ult') && v.ink.seq('attack') && v.ink.seq('windup'); }), 'all drawings of the beast are there');
ok(await seen('#btnTwo') && await seen('#btnAbility'), 'two skill buttons: ' + await txt('#btnAbility') + ' / ' + await txt('#btnTwo'));
const fit = await ev(() => { const r = [...document.querySelectorAll('#btnAbility,#btnTwo,#btnEnd,#btnAttack')].filter((q) => q.getClientRects().length).map((q) => [q.id, q.getBoundingClientRect()]); return { out: r.filter(([, q]) => q.left < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1).map((q) => q[0]), over: r.flatMap(([n, p], i) => r.slice(i + 1).filter(([, q]) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1).map((q) => n + '+' + q[0])), small: r.filter(([, q]) => q.height < 40).map((q) => q[0]) }; });
ok(!fit.out.length && !fit.over.length && !fit.small.length, 'the buttons fit ' + JSON.stringify(fit));
// every tile around the tall drawing is still theirs
const near = await ev(() => { const c = window.__capsule, bad = [], u = window.__u; if (!c.pickAt) return ['no hook']; for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [1, -1], [-1, -1]]) { const p = c.screenOf(u.x + dx, u.z + dz), t = c.pickAt(p.x, p.y); const x = t && (t.x ?? (t.tile && t.tile.x) ?? (t.unit && t.unit.x)), z = t && (t.z ?? (t.tile && t.tile.z) ?? (t.unit && t.unit.z)); const id = t && (t.unitId || t.id || (t.unit && t.unit.id)); if (id === u.id) bad.push([dx, dz, JSON.stringify(t).slice(0, 80)]); } return bad; });
ok(!near.length, 'a tap next to them never lands on them ' + JSON.stringify(near));
// Fetch This!
await click('#btnAbility'); await wait(900); await ev(() => window.__capsule.aimTap(3, 3)); await wait(500); ok(/Fetch This!/.test(await txt('#preview')), (await txt('#preview')).slice(0, 130)); await shot('4fetch'); a = await st(); await click('#btnAbility'); await wait(900); await shot('5charge'); await free(); b = await st();
ok(b.f[2] < a.f[2] && b.f[1] === 2 && b.ap === a.ap - 2, 'Fetch This! hits and throws them back to row ' + b.f[1]);
// the leash
await place(0, [3, 5], [3, 2]); await wait(300); await pick(); await wait(700); await click('#btnTwo'); await wait(900); await ev(() => window.__capsule.aimTap(3, 2)); await wait(500); ok(/Leash/.test(await txt('#preview')), (await txt('#preview')).slice(0, 130)); await shot('6leash'); a = await st(); await click('#btnTwo'); await wait(1000); await shot('7rope'); await free(); await wait(300); b = await st();
ok(b.leash && b.f[2] < a.f[2] && b.ap === a.ap - 2, 'the leash holds'); await shot('8after');
// the card
await ev(() => window.__capsule.select(window.__u.id)); await wait(300); await click('#card'); await wait(700); const card = await txt('#pfOv'); ok(/Fetch This!/.test(card) && /Two-Legs' Leash/.test(card) && /Overdrive/.test(card) && /Respect Us!/.test(card), 'the card shows both skills, the ULT, Respect Us!'); await shot('9card'); await page.keyboard.press('Escape'); await wait(400);
// the ULT
await place(0, [3, 4]); await ev(() => { const s = window.__capsule.state; s.ult.player.meter += 500; window.__capsule.refresh(); }); await wait(200); await pick(); await wait(500); await click('#ultBtn'); await wait(500); await ev((id) => { const r = document.querySelector('#ultPanel .ultRow[data-key="' + id + '"]'); if (r) r.click(); }, await ev(() => window.__u.id)); await wait(800);
await ev(() => { const q = document.querySelector('#ultPanel .aimPics button'); if (q) q.click(); }); await wait(900); ok(/22/.test(await txt('#ultPanel')), 'ULT bar: ' + (await txt('#ultPanel')).slice(0, 170)); await shot('10ult'); a = await st();
await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((q) => /^\s*USE/i.test(q.textContent)); if (r) r.click(); }); await wait(1400); await shot('11cut'); for (let i = 0; i < 5; i++) { await wait(450); await shot('12ult' + i); } await free(); await wait(300); b = await st();
ok(b.f[2] < a.f[2] && b.burn && b.f[1] === 2, 'Overdrive hits, burns and throws them back'); await shot('13after');
// the enemy hits them and gets bitten
await ev(() => { const c = window.__capsule, s = c.state, f = window.__f; s.ult.enemy.meter = 0; s.ult.enemy.cd = 9; s.units.filter((q) => q.team === 'enemy' && q !== f && q.type !== 'symbol').forEach((q, i) => Object.assign(q, { x: 7 - i, z: 0, alive: false, hp: 0 })); s.units.filter((q) => q.team === 'player' && q !== window.__u && q.type !== 'symbol').forEach((q) => { q.alive = false; q.hp = 0; }); Object.assign(f, { x: window.__u.x, z: window.__u.z - 1, hp: f.maxHp, type: 'ironKnight' }); delete f.burn; delete f.status; delete f.stealth; c.syncViews(); c.refresh(); });
let rows = ''; for (let i = 0; i < 3 && !/Respect/.test(rows); i++) {   // the computer may walk first and hit a turn later
  await click('#btnEnd'); await wait(300); if (await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy)) await click('#btnEnd'); await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy || !!window.__capsule.state.winner, null, 60000); rows = await ev(() => JSON.stringify(window.__capsule.logRows()));
}
ok(/RESPECT|Respect/.test(rows), 'Respect Us! is in the log' + (/Respect/.test(rows) ? '' : ' ' + rows.slice(-1200)));
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
