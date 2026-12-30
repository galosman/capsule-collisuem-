// v2.229 Kwame and Sora in the free modes: Edit Team, drawings, a string, Sora's heal and her 2-tile hit, the ready-made team, both on the computer's side.
// node tools/e2e-cityteam.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/cityteam-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 40000), tap = async (x, z) => { const p = await ev(([a, b]) => window.__capsule.screenOf(a, b), [x, z]); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(700); };
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);   // a regular player, no ?dev
console.log('version', await ev(() => window.__capsule.version));
ok(await ev(() => ['kwame', 'sora'].every((t) => window.__capsule.profile.isUnlocked(t))), 'open to a regular player');
await click('#btnTeam'); await wait(700);
const tiles = await ev(() => [...document.querySelectorAll('.mtile')].filter((q) => /String Loop|Hold Still/.test(q.textContent)).map((q) => { q.scrollIntoView({ block: 'center' }); return q.textContent; }));
ok(tiles.length === 2 && /Kwame/.test(tiles[0]) && /Sora/.test(tiles[1]), 'two tiles in Edit Team'); await wait(700); await shot('team'); await page.keyboard.press('Escape'); await wait(300);
await ev(() => window.__capsule.profile.setTeam(['kwame', 'sora', 'flameDragon', 'forestGolem', 'ironKnight'])); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800);
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; });
await click('#btnStart'); await until(() => window.__capsule.started); await wait(2500);
await ev(() => { const c = window.__capsule, s = c.state, by = (t, team = 'player') => s.units.find((u) => u.team === team && u.type === t); s.board = s.board.map((r) => r.map(() => 'Plains'));
  const at = { kwame: [3, 5], sora: [2, 6], flameDragon: [5, 5], forestGolem: [1, 6], ironKnight: [6, 6] }; for (const [t, [x, z]] of Object.entries(at)) Object.assign(by(t), { x, z });
  const foes = s.units.filter((u) => u.team === 'enemy' && !c.views.get(u.id).cmd && u.id !== 'enemy-symbol'); Object.assign(foes[0], { x: 3, z: 3 }); Object.assign(foes[1], { x: 5, z: 3 }); foes.slice(2).forEach((f, i) => Object.assign(f, { x: 1 + 2 * i, z: 0 }));
  window.__foes = foes.map((f) => f.id); s.ap = 9; c.syncViews(); window.__by = by; window.__k = c.views.get(by('kwame').id); window.__s = c.views.get(by('sora').id); c.select(by('kwame').id); });
if (!classic) ok(await until(() => [window.__k, window.__s].every((v) => v.ink && ['walk', 'attack', 'hit', 'ko', 'skill'].every((k) => v.ink.has(k))), null, 60000), 'all their drawings are there'); await wait(1200); await shot('stand');
await click('#btnAbility'); await wait(1300); await tap(3, 3); await tap(5, 3); await shot('aim'); console.log('preview:', await ev(() => document.querySelector('#preview').textContent));
await click('#btnAbility'); await wait(300); await free(); const tie = await ev(() => (window.__capsule.state.strings || [])[0]);
const foes = await ev(() => window.__foes); ok(tie && [tie.a, tie.b].sort().join() === foes.slice(0, 2).sort().join(), 'the two I tapped are tied together'); ok(await ev(() => window.__capsule.state.ap) === 8, 'for 1 AP'); await wait(900); await shot('string');
await ev(() => { const c = window.__capsule, u = window.__by('sora'); u.hp = 40; c.select(u.id); }); await wait(500); await click('#btnAbility'); await wait(1000); await tap(2, 6); ok(/herself/.test(await ev(() => document.querySelector('#preview').textContent)), 'Sora can pick herself'); await shot('heal'); await click('#btnAbility'); await wait(300); await free();
ok(await ev(() => window.__by('sora').hp) === 58, 'and gets 18 health');
await ev(() => { const c = window.__capsule, u = window.__by('sora'); Object.assign(u, { x: 3, z: 6 }); Object.assign(window.__by('kwame'), { x: 4, z: 6 }); const f = c.state.units.find((q) => q.id === window.__foes[0]); Object.assign(f, { x: 3, z: 4 }); window.__hp = [f.hp, c.state.units.find((q) => q.id === window.__foes[1]).hp]; c.syncViews(); c.select(null); c.select(u.id); }); await wait(700); await tap(3, 4); await shot('hit');
await click('#btnAttack'); await wait(600); await free(); const hp = await ev(() => window.__foes.slice(0, 2).map((id) => window.__capsule.state.units.find((q) => q.id === id).hp)), was = await ev(() => window.__hp); ok(hp[0] < was[0], 'she hits from 2 tiles away'); ok(hp[1] < was[1], 'the one on the other end feels it');
void click('#btnEnd'); await wait(300); void ev(() => { if (window.__capsule.state.turn === 'player' && !window.__capsule.busy) document.querySelector('#btnEnd').click(); });
ok(await until(() => (window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber > 1 && !window.__capsule.busy) || window.__capsule.state.winner, null, 120000), 'the turn goes round'); await shot('later');
// the computer's side
if (!classic) { let on = false; for (let i = 0; i < 40 && !on; i++) { await ev(() => window.__capsule.quit && window.__capsule.quit()); await wait(150); await ev(() => { window.__capsule.settings.squad = 8; window.__capsule.settings.map = 'khemet'; }); await click('#btnStart'); await until(() => window.__capsule.started); on = await ev(() => window.__capsule.state.units.some((u) => u.team === 'enemy' && (u.type === 'kwame' || u.type === 'sora'))); }
  ok(on, 'the computer fields one of them'); ok(await until(() => window.__capsule.state.units.filter((u) => u.team === 'enemy' && (u.type === 'kwame' || u.type === 'sora')).every((u) => { const v = window.__capsule.views.get(u.id); return v && v.ink; }), null, 60000), 'with the drawings'); await wait(800); await shot('foe'); }
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
