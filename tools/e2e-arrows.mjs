// v2.259 Arrow Reign, Former King Cassius: aim, marks, arm stays up, it lands (yours and theirs), the warnings on a walk, UNDO.
// node tools/e2e-arrows.mjs 390 844 portrait   (URL env without a query for live, ART=classic, FILM=1 = pictures of the volley)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/arrows-${tag}-${n}.png` }), text = (s) => ev((q) => document.querySelector(q).textContent, s);
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(40); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 40000), tap = async (x, z) => { const p = await ev(([a, b]) => window.__capsule.screenOf(a, b), [x, z]); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(700); };
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(500);
console.log('version', await ev(() => window.__capsule.version));
await ev(() => window.__capsule.profile.setTeam(['cassius', 'ironKnight', 'briarbow', 'forestGolem', 'flameDragon'])); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; c.settings.chatter = false; }); await click('#btnStart'); await until(() => window.__capsule.started); await wait(2300);
await ev(() => { const c = window.__capsule, s = c.state, me = s.units.filter((u) => u.team === 'player' && u.type !== 'symbol'), them = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); s.board = s.board.map((r) => r.map(() => 'Plains'));
  [[3, 6], [1, 7], [2, 7], [0, 5], [1, 5]].forEach(([x, z], i) => Object.assign(me[i], { x, z })); them.forEach((u, i) => Object.assign(u, i < 2 ? { x: 3 + i, z: 3, status: { stun: s.turnNumber + ':enemy' } } : { alive: false, hp: 0, downed: true })); s.ap = 9; if (s.cmd) s.cmd.enemy = 'phattra'; for (const u of s.units) if (u.team === 'enemy') { if (u.lead) u.lead = 'phattra'; if (u.cmd) u.cmd = 'phattra'; } window.__c = me[0]; window.__foes = them.slice(0, 2); c.syncViews(); window.__v = c.views.get(me[0].id); c.select(me[0].id); });
if (!classic) ok(await until(() => ['aim', 'fire', 'hold'].every((k) => window.__v.ink && window.__v.ink.has(k)), null, 60000), 'the arm drawings are there'); await wait(900);
ok(/ARROW REIGN · 3 AP/.test(await text('#btnAbility')), 'button: ' + await text('#btnAbility'));
await click('#btnAbility'); await wait(1300); await tap(3, 3); await shot('aim'); ok(/start of your next turn/.test(await text('#preview')) && /now in it/.test(await text('#preview')), 'preview: ' + await text('#preview')); ok(await ev(() => document.querySelectorAll('#quickBox button').length) === 2, 'two faces in the box, no arrows for empty ground');
await click('#btnAbility'); await wait(500); await shot('raise'); await free(); await wait(500);
ok(await ev(() => window.__capsule.reign().marks.player) === 9 && await ev(() => window.__capsule.state.ap) === 6, '9 blue tiles, 3 AP'); if (!classic) ok(await ev(() => window.__v.ink.state) === 'hold', 'his arm stays up'); await shot('marked'); ok(/IN 3 TURNS/.test(await text('#btnAbility')), 'then it rests: ' + await text('#btnAbility'));
await click('#btnUndo'); await wait(500); ok(await ev(() => !window.__capsule.reign().marks.player && window.__capsule.state.ap === 9), 'UNDO takes it back');
await ev(() => { window.__c = window.__capsule.state.units.find((u) => u.id === window.__c.id); window.__foes = window.__foes.map((f) => window.__capsule.state.units.find((u) => u.id === f.id)); window.__capsule.select(window.__c.id); }); await click('#btnAbility'); await wait(900); await tap(3, 3); await click('#btnAbility'); await wait(400); await free();
const hp = await ev(() => window.__foes.map((u) => u.hp)), turn = await ev(() => window.__capsule.state.turnNumber);
for (let i = 0; i < 4 && await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy); i++) { await click('#btnEnd'); await wait(400); }
ok(await until(() => window.__v.ink ? window.__v.ink.state === 'fire' : /Arrow Reign/.test(document.body.innerText), null, 90000), 'his arm comes down');
for (let i = 0; i < 6; i++) { await shot('fire' + i); if (!process.env.FILM) break; await wait(60); }
await until((n) => window.__capsule.state.turnNumber > n && window.__capsule.state.turn === 'player' && !window.__capsule.busy, turn, 90000);
const after = await ev(() => window.__foes.map((u) => u.hp)); ok(after.every((n, i) => n === hp[i] - 24), 'both who could not leave: ' + hp + ' > ' + after); ok(await ev(() => !window.__capsule.reign().marks.player && !window.__capsule.state.rain), 'the marks are gone');
// theirs: red, a warning on the way in, and it hits
await ev(() => { const c = window.__capsule, s = c.state, f = window.__foes[1], k = s.units.find((u) => u.team === 'player' && u.type === 'ironKnight'); Object.assign(k, { x: 1, z: 6 }); for (const u of [k, window.__c]) { delete u.frozen; if (u.status) delete u.status.stun; u.hp = Math.max(u.hp, 90); } s.ap = 9; const tiles = []; for (let z = 4; z <= 6; z++) for (let x = 2; x <= 4; x++) tiles.push({ x, z }); s.rain = [{ by: f.id, team: 'enemy', x: 3, z: 5, tiles, dmg: 24 }]; window.__c.x = 3; window.__c.z = 6; c.syncViews(); c.select(k.id); }); await wait(900);
ok(await ev(() => window.__capsule.reign().marks.enemy) === 9, '9 red tiles'); await tap(2, 6); ok(/Arrows land there/.test(await text('#hint')), 'walking in: ' + await text('#hint')); await shot('theirs');
await ev(() => window.__capsule.select(window.__c.id)); await wait(400); ok(/Arrows land on/.test(await text('#hint')), 'standing in it: ' + await text('#hint'));
const mine = await ev(() => window.__c.hp); for (let i = 0; i < 4 && await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy); i++) { await click('#btnEnd'); await wait(400); }
ok(await until((n) => window.__c.hp <= n - 24, mine, 30000), 'it hits as I end my turn'); await wait(900); await shot('hit'); ok(await until(() => window.__capsule.logRows().some((r) => /Arrow Reign/.test(JSON.stringify(r))), null, 20000), 'and it is in the battle log');
const bad = logs.filter((l) => /error/i.test(l) && !/favicon|404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close();
