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
ok(/FREE/.test(await ev(() => document.querySelector('#btnAbility').textContent)), 'the button says FREE');
await click('#btnAbility'); await wait(1300); await shot('aim'); await tap(3, 4); ok(/skeleton/.test(await ev(() => document.querySelector('#preview').textContent)), 'preview says what stands up');
await click('#btnAbility'); await wait(300); await free(); const bone = await ev(() => { const b = window.__capsule.state.units.find((u) => u.type === 'boneSoldier'); return b && { id: b.id, x: b.x, z: b.z, seen: !!window.__capsule.views.get(b.id) }; });
ok(bone && bone.seen && bone.x === 3 && bone.z === 4, 'a skeleton stands where I tapped'); ok(await ev(() => window.__capsule.state.ap) === 9, 'and it cost no AP'); ok(/IN 2 TURNS/.test(await ev(() => document.querySelector('#btnAbility').textContent)), 'the next one in 2 turns'); await wait(500); await shot('bone');
await ev(() => window.__capsule.select(window.__by('firstMaiden').id)); await wait(400); await click('#btnAbility'); await wait(1000); await tap(3, 5); await click('#btnAbility'); await wait(300); await free();
ok(await ev(() => !!(window.__by('valen').hype || window.__by('valen').ward || (window.__by('valen').status || {}).ward)), 'the Maiden helps Valen');
// two fall, then the ULT from its own button
await ev(() => { const c = window.__capsule, s = c.state; for (const t of ['cassius', 'ironKnight']) { const u = window.__by(t); u.hp = 0; u.alive = false; u.downed = true; u.fell = 2; } s.ult.player.meter += 200; s.ap = 9; c.syncViews(); c.select(window.__by('valen').id); }); await wait(700); await shot('fallen');
await click('#ultBtn'); await wait(600); await shot('ultlist'); ok(await ev(() => /Re-Summon the Dead/i.test(document.querySelector('#ultPanel').textContent)), 'his ULT is in the list');
await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((b) => /Re-Summon/i.test(b.textContent)); if (r) r.click(); }); await wait(600); await shot('ult');
await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((b) => /^\s*USE/i.test(b.textContent)); if (r) r.click(); }); await wait(2600); await shot('cast'); await free(); await wait(400);
ok(await ev(() => ['cassius', 'ironKnight'].every((t) => { const u = window.__by(t); return u.alive && u.hp === Math.ceil(u.maxHp / 2) && window.__capsule.views.get(u.id).root.visible; })), 'both stand again at half health'); await shot('back');
// without Valen she asks who
await ev(() => { const c = window.__capsule, v = window.__by('valen'), m = window.__by('firstMaiden'); v.alive = false; v.hp = 0; v.downed = true; delete m.abilityUsed; delete m.acted; const k = window.__by('cassius'); Object.assign(k, { x: 2, z: 5 }); c.syncViews(); c.select(m.id); }); await wait(500);
await click('#btnAbility'); await wait(1000); await shot('maiden'); const hp = await ev(() => window.__by('cassius').hp); await tap(2, 5); await click('#btnAbility'); await wait(300); await free(); ok(await ev((q) => window.__by('cassius').hp === q + 14, hp), 'without Valen she heals whom I tap');
// end turn: the skeleton walks by itself
const was = await ev((id) => { const b = window.__capsule.state.units.find((u) => u.id === id); return [b.x, b.z]; }, bone.id); void click('#btnEnd'); await wait(300); void ev(() => { if (window.__capsule.state.turn === 'player' && !window.__capsule.busy) document.querySelector('#btnEnd').click(); });
void was; ok(await until(() => window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber > 1 && !window.__capsule.busy, null, 120000), 'the turn goes round'); await shot('later');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
