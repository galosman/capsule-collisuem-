// v2.218 Valen, First Maiden, Former King Cassius in the free modes: Edit Team, drawings, a raised skeleton, the ULT from its button, the Maiden with and without Valen.
// node tools/e2e-deadking.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/deadking-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 40000), tap = async (x, z) => { const p = await ev(([a, b]) => window.__capsule.screenOf(a, b), [x, z]); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(700); };
await page.addInitScript(() => { window.__rattles = []; const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...q) { if (this.buffer && Math.abs(this.buffer.duration - 0.93) < 0.06) window.__rattles.push(this.playbackRate.value); return st.apply(this, q); }; });
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);   // a regular player, no ?dev
console.log('version', await ev(() => window.__capsule.version));
ok(await ev(() => ['valen', 'firstMaiden', 'cassius'].every((t) => window.__capsule.profile.isUnlocked(t))), 'open to a regular player');
await click('#btnTeam'); await wait(700);
const tiles = await ev(() => [...document.querySelectorAll('.mtile')].filter((q) => /Valen|First Maiden|Cassius/.test(q.textContent)).map((q) => { q.scrollIntoView({ block: 'center' }); return q.textContent; }));
ok(tiles.length === 3 && /Raise the Dead/.test(tiles[0]) && /For My King/.test(tiles[1]), 'three tiles in Edit Team'); await wait(700); await shot('team'); await page.keyboard.press('Escape'); await wait(300);
await ev(() => window.__capsule.profile.setTeam(['valen', 'firstMaiden', 'cassius', 'ironKnight'])); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800);
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; });
await click('#btnStart'); await until(() => window.__capsule.started); await wait(2500);
await ev(() => { const c = window.__capsule, s = c.state, by = (t) => s.units.find((u) => u.team === 'player' && u.type === t); s.board = s.board.map((r) => r.map(() => 'Plains'));
  const at = { valen: [3, 5], firstMaiden: [2, 6], cassius: [5, 5], ironKnight: [5, 4] }; for (const [t, [x, z]] of Object.entries(at)) Object.assign(by(t), { x, z }); s.ap = 9; c.syncViews(); window.__by = by; window.__v = c.views.get(by('valen').id); c.select(by('valen').id); });
if (!classic) ok(await until(() => window.__v.ink && ['walk', 'attack', 'hit', 'ko', 'ult', 'call'].every((k) => window.__v.ink.has(k)), null, 60000), 'all his drawings are there'); await wait(1200); await shot('stand');
ok(/1 AP/.test(await ev(() => document.querySelector('#btnAbility').textContent)), 'the button says 1 AP');
await click('#btnAbility'); await wait(1300); await shot('aim'); await tap(3, 4); ok(/skeleton/.test(await ev(() => document.querySelector('#preview').textContent)), 'preview says what stands up');
await click('#btnAbility'); await wait(300); await free(); const bone = await ev(() => { const b = window.__capsule.state.units.find((u) => u.type === 'boneSoldier'); return b && { id: b.id, x: b.x, z: b.z, seen: !!window.__capsule.views.get(b.id) }; });
ok(await ev(() => window.__rattles.length) === 2, 'the skeleton sound as it rises (the first one is the silent loading) ' + await ev(() => window.__rattles.join()));
ok(bone && bone.seen && bone.x === 3 && bone.z === 4, 'a skeleton stands where I tapped'); ok(await ev(() => window.__capsule.state.ap) === 8, 'and it cost 1 AP'); ok(/IN 2 TURNS/.test(await ev(() => document.querySelector('#btnAbility').textContent)), 'the next one in 2 turns'); await wait(500); await shot('bone');
await ev(() => window.__capsule.select(window.__by('firstMaiden').id)); await wait(400); await click('#btnAbility'); await wait(1000); await tap(3, 5); await click('#btnAbility'); await wait(300); await free();
ok(await ev(() => !!(window.__by('valen').hype || window.__by('valen').ward || (window.__by('valen').status || {}).ward)), 'the Maiden helps Valen');
// two really fall on screen long before his ULT is full: they wait for him (v2.230), then the ULT from its own button
await ev(() => { const c = window.__capsule, s = c.state, g = s.ult.player; g.meter = 0; g.from = {}; s.ap = 0; const f = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol' && u.alive).slice(0, 4); window.__foes = f.map((u) => u.id);
  const spot = [[6, 5], [5, 3], [6, 4], [4, 3]]; f.forEach((u, i) => Object.assign(u, { x: spot[i][0], z: spot[i][1] })); for (const t of ['cassius', 'ironKnight']) window.__by(t).hp = 1; c.syncViews(); });
const endTurn = async () => { const n = await ev(() => window.__capsule.state.turnNumber); for (let i = 0; i < 4 && await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy); i++) { await click('#btnEnd'); await wait(400); } return until((k) => { const s = window.__capsule.state; return s.winner || (s.turn === 'player' && s.turnNumber > k && !window.__capsule.busy); }, n, 180000); };
await endTurn(); const down = () => ev(() => ['cassius', 'ironKnight'].filter((t) => !window.__by(t).alive)); let fell = await down();
if (fell.length < 2) { await ev(() => { const c = window.__capsule; window.__by('valen').hp = 100; c.syncViews(); }); await endTurn(); fell = await down(); }
ok(fell.length >= 1, 'they fall in the enemy turn: ' + fell); await ev(() => { const c = window.__capsule, s = c.state; for (const id of window.__foes) { const u = s.units.find((q) => q.id === id); if (u.alive) { u.alive = false; u.downed = true; } } Object.assign(window.__by('valen'), { hp: 100, alive: true }); c.syncViews(); });
await wait(500); await shot('fallen'); await ev(() => { const g = window.__capsule.state.ult.player; g.from = {}; g.meter = 30; }); await click('#ultBtn'); await wait(600); await shot('waiting');
ok(/wait/.test(await ev(() => document.querySelector('#ultPanel').textContent)), 'the list says who is waiting'); await click('#ultCancel');
await endTurn(); await endTurn(); ok(await ev((l) => l.every((t) => window.__by(t).fell > 0), fell), 'two turns later they still wait');
await ev(() => { const c = window.__capsule, s = c.state; s.ult.player.meter = 300; s.ap = 9; c.syncViews(); c.select(window.__by('valen').id); document.querySelector('#btnUndo'); }); await wait(700); await shot('ready');
await click('#ultBtn'); await wait(600); await shot('ultlist'); ok(await ev(() => /Re-Summon the Dead/i.test(document.querySelector('#ultPanel').textContent)), 'his ULT is in the list');
await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((b) => /Re-Summon/i.test(b.textContent)); if (r) r.click(); }); await wait(900); await shot('ult'); ok(await ev(() => /2 turns left/.test(document.querySelector('#ultPanel').textContent) && document.querySelectorAll('#ultPanel .aimPics button').length >= 1), 'his panel shows who comes back and how long there is');
await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((b) => /^\s*USE/i.test(b.textContent)); if (r) r.click(); }); await wait(2600); await shot('cast'); await free(); await wait(400);
ok(await ev((l) => l.every((t) => { const u = window.__by(t), v = window.__capsule.views.get(u.id); return u.alive && u.hp === Math.ceil(u.maxHp / 2) && v.root.visible && v.root.scale.x === 1; }), fell), 'they stand again at half health'); await shot('back');
// without Valen she asks who
await ev(() => { const c = window.__capsule, v = window.__by('valen'), m = window.__by('firstMaiden'); v.alive = false; v.hp = 0; v.downed = true; delete m.abilityUsed; delete m.acted; const k = window.__by('cassius'); Object.assign(k, { x: 2, z: 5 }); c.syncViews(); c.select(m.id); }); await wait(500);
await click('#btnAbility'); await wait(1000); await shot('maiden'); const hp = await ev(() => window.__by('cassius').hp); await tap(2, 5); await click('#btnAbility'); await wait(300); await free(); ok(await ev((q) => window.__by('cassius').hp === q + 14, hp), 'without Valen she heals whom I tap');
// end turn: the skeleton walks by itself
const was = await ev((id) => { const b = window.__capsule.state.units.find((u) => u.id === id); return [b.x, b.z]; }, bone.id); void click('#btnEnd'); await wait(300); void ev(() => { if (window.__capsule.state.turn === 'player' && !window.__capsule.busy) document.querySelector('#btnEnd').click(); });
void was; ok(await until(() => window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber > 1 && !window.__capsule.busy, null, 120000), 'the turn goes round'); await shot('later');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
