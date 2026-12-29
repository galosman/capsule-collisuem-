// v2.199 one Therma who changes form: Edit Team with and without ?dev, dome + meter, into fire (Flame Burst, Meltdown), undo, back to steady,
// into ice (Stay Back, Panic).
// Usage: SCRATCH=/tmp/x node tools/e2e-thermamoods.mjs 390 844 tag   (URL env for the live site without a query, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/mood-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const base = process.env.URL || 'http://game.test/index.html', art = process.env.ART ? 'art=' + process.env.ART : '';
const open = async (q) => { await page.goto(base + (q || art ? '?' + [q, art].filter(Boolean).join('&') : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); };
const TEAM = ['thermaMoods', 'ironKnight', 'seaSerpent', 'shadowFiend'], ink = process.env.ART !== 'classic';
const idle = async (ms = 25000) => { const r = await until(() => !window.__capsule.busy, null, ms); await wait(350); return r; };
const her = () => ev(() => { const c = window.__capsule, u = c.state.units.find((q) => q.id === 'player-thermaMoods'), v = c.views.get(u.id); return { type: u.type, view: v.type, mood: u.mood || 0, left: u.formLeft || 0, hp: u.hp, dome: (c.state.zones || []).some((q) => q.id === 'moodDome'), meter: !!(v.moodFx && v.moodFx.visible), state: v.ink ? v.ink.state : '' }; });
const tap = async (x, z) => { const p = await ev(([a, b]) => window.__capsule.screenOf(a, b), [x, z]); await page.touchscreen.tap(p.x, p.y); await wait(450); };
await open(''); console.log('version', await ev(() => document.querySelector('meta[name=game-version]').content));
const inTeam = () => ev(() => /THERMA, (ON EDGE|ON FIRE|ICE COLD)/i.test(document.querySelector('#team').textContent));
await click('#btnTeam'); await wait(900); ok(!(await inTeam()), 'a regular player never sees her');
await open('dev'); await click('#btnTeam'); await wait(900); ok(await inTeam() && await ev(() => !/THERMA, (ON FIRE|ICE COLD)/i.test(document.querySelector('#team').textContent)), 'testers have one Therma, her forms are not in the list');
await page.fill('#teamSearch', 'therma'); await wait(500); await shot('1-team'); await click('#btnTeamBack'); await wait(300);
await ev((t) => { window.__capsule.profile.setTeam(t); }, TEAM); await open('dev');
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(() => window.__capsule.started); await until(() => window.__capsule.spriteLoadsLeft() === 0, null, 20000); await wait(2500);
await ev(() => {   // a small stage: her, two friends beside her, two enemies in front
  const c = window.__capsule, s = c.state, t = s.units.find((u) => u.type === 'thermaMoods'); for (const r of s.board) r.fill('Plains');
  let i = 0; const foes = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'), mates = s.units.filter((u) => u.team === 'player' && u !== t && u.type !== 'symbol');
  for (const u of s.units) if (u.type !== 'symbol') { u.x = 7; u.z = Math.min(7, 2 + i++ % 6); if (u.team === 'player') u.x = 0; }
  Object.assign(t, { x: 3, z: 4 }); Object.assign(foes[0], { x: 3, z: 2, hp: 300, maxHp: 300 }); Object.assign(foes[1], { x: 4, z: 2, hp: 300, maxHp: 300 }); Object.assign(mates[0], { x: 2, z: 5 }); Object.assign(mates[1], { x: 4, z: 5 });
  s.ap = 9; c.syncViews(); c.refresh(); c.select(t.id);
}); await wait(1500); let me = await her(); ok(!me.dome && me.meter && me.mood === 0, 'steady: her meter, no dome by itself'); await shot('2-steady');
const coin = (v) => ev((n) => { window.__rnd = window.__rnd || Math.random; Math.random = n === null ? window.__rnd : () => n; }, v), panel = () => page.textContent('#ultPanel');
const again = () => ev(() => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.id === 'player-thermaMoods'); s.ap = 9; delete u.acted; for (const q of s.units) if (q.status) { delete q.status.fired; delete q.status.hush; } c.refresh(); c.select(u.id); });
// the dome: button, sizes, both ways of the coin, up on the map
ok(await ev(() => !document.querySelector('#btnShield').classList.contains('hidden')), 'her dome button'); await click('#btnShield'); await wait(900); ok(/SMALL 2×2/.test(await panel()) && /BIG 5×5/.test(await panel()), 'three sizes'); await shot('2a-panel');
await click('#aimMore'); await wait(200); await click('[data-shield=small]'); await tap(4, 5); ok(/−40%/.test(await panel()) && /FIRE 2 of 3 or ICE 2 of 3/.test(await panel()), 'who is under it, and the coin flip'); await click('#aimMore'); await wait(200); await click('[data-shield=big]'); await wait(300); ok(/LOSES CONTROL: FIRE or LOSES CONTROL: ICE/.test(await panel()), 'the big one tips her over'); await tap(3, 4); await shot('2b-big');
await click('#aimMore'); await wait(200); await click('[data-shield=medium]'); await wait(300); await shot('2c-medium'); await coin(0.1); await click('#ultUse'); for (let i = 0; i < 8; i++) { await wait(220); await shot('2d-up' + i); } await idle(); await coin(null);
me = await her(); ok(me.dome && me.mood === 2 && await ev(() => window.__capsule.state.ap === 7), 'a medium dome stands, 2 AP, 2 steps of fire'); await wait(600); await shot('2e-dome');
await again(); await ev(() => { window.__capsule.state.units.find((q) => q.id === 'player-thermaMoods').mood = -1; }); await click('#btnShield'); await wait(700); await click('#aimMore'); await wait(200); await click('[data-shield=big]'); await tap(3, 4); ok(/FIRE 2 of 3 or LOSES CONTROL: ICE/.test(await panel()) && /old dome goes down/.test(await panel()), 'one ice first: fire only makes it two'); await coin(0.1); await click('#ultUse'); await wait(400); await idle(); await coin(null); me = await her(); ok(me.mood === 2 && me.type === 'thermaMoods', 'and so it is'); await wait(700); await shot('2f-bigdome');
await ev(() => { window.__capsule.state.units.find((q) => q.id === 'player-thermaMoods').mood = 0; }); await again(); await wait(400);
await click('#btnAbility'); await wait(900); await tap(4, 5); ok(/her meter: FIRE 1 of 3/i.test(await page.textContent('#preview')), 'the preview says where the meter goes'); await shot('3-aim');
await click('#btnAbility'); await wait(300); await idle(); ok((await her()).mood === 1, 'one step toward fire');
await again(); await click('#btnAbility'); await wait(700); await tap(4, 5); await click('#btnAbility'); await wait(300); await idle(); await again(); await wait(500); await shot('4-almost');
await click('#btnAbility'); await wait(700); await tap(4, 5); ok(/LOSES CONTROL: FIRE/i.test(await page.textContent('#preview')), 'a warning before the last step'); await shot('5-warning');
await click('#btnAbility'); for (let i = 0; i < 12; i++) { await wait(220); await shot('6-fire' + String(i).padStart(2, '0')); } await idle();
me = await her(); ok(me.type === 'thermaFire' && me.view === 'thermaFire' && me.left === 3 && me.meter && await ev(() => document.querySelector('#btnShield').classList.contains('hidden')), 'she is on fire, no new domes'); await wait(500); await shot('7-fire');
if (ink) ok(await ev(() => { const i = window.__capsule.views.get('player-thermaMoods').ink; return !!(i && i.seq('charge') && i.has('flame')); }), 'in her fire drawings');
await ev(() => { const s = window.__capsule.state, c = window.__capsule; s.units.filter((u) => u.team === 'enemy' && u.maxHp === 300).forEach((f, i) => { f.x = 3 + i; f.z = 3; }); c.syncViews(); }); await again();
await click('#btnAbility'); await wait(900); await tap(3, 3); await click('#btnAbility'); ok(await until(() => window.__capsule.state.units.filter((u) => u.burn).length >= 2, null, 9000), 'Flame Burst burns both'); await idle();
await ev(() => { const s = window.__capsule.state; s.ult.player.meter = 300; window.__capsule.refresh(); }); await wait(300); await click('#ultBtn'); await wait(500); await shot('8-ults');
await ev(() => { const b = [...document.querySelectorAll('#ultPanel .ultRow')].find((x) => /meltdown/i.test(x.textContent)); if (b) b.click(); }); await wait(500); ok(/meltdown/i.test(await page.textContent('#ultPanel')), 'her fire ULT is ready'); await tap(3, 3); ok(/in the fire/i.test(await page.textContent('#ultPanel')), 'the panel says who gets caught');
await click('#ultUse'); ok(await until(() => (window.__capsule.state.zones || []).length > 0, null, 9000), 'Meltdown'); await wait(3500); await shot('9-jet'); await idle(30000);
await ev(() => { const s = window.__capsule.state, u = s.units.find((q) => q.id === 'player-thermaMoods'); u.formLeft = 1; s.zones = []; for (const f of s.units) if (f.team === 'enemy' && f.type !== 'symbol' && f.maxHp !== 300) { f.alive = false; f.hp = 0; } for (const f of s.units) if (f.maxHp === 300) { f.status = { stun: (s.turnNumber) + ':enemy' }; delete f.burn; } window.__capsule.syncViews(); });
await click('#btnEnd'); await wait(400); if (await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy)) await click('#btnEnd');
ok(await until(() => window.__capsule.state.units.find((q) => q.id === 'player-thermaMoods').type === 'thermaMoods', null, 9000), 'the form runs out'); for (let i = 0; i < 5; i++) { await wait(300); await shot('10-back' + i); }
ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy && window.__capsule.state.turnNumber > 1, null, 40000), 'your turn again'); await wait(900); me = await her(); ok(me.view === 'thermaMoods' && me.mood === 0, 'steady again');
await ev(() => { const s = window.__capsule.state, c = window.__capsule, u = s.units.find((q) => q.id === 'player-thermaMoods'); u.mood = -2; u.status = {}; delete u.frozen; delete u.burn; u.x = 3; u.z = 4; u.hp = u.maxHp; s.units.filter((f) => f.maxHp === 300).forEach((f, i) => { f.x = 3 + i; f.z = 2; f.status = {}; }); c.syncViews(); }); await again(); await wait(500);
await click('#btnAbility'); await wait(900); await tap(3, 2); ok(/LOSES CONTROL: ICE/i.test(await page.textContent('#preview')), 'calming too much: ice'); await click('#btnAbility'); for (let i = 0; i < 12; i++) { await wait(220); await shot('11-ice' + String(i).padStart(2, '0')); } await idle();
me = await her(); ok(me.type === 'thermaIce' && me.view === 'thermaIce', 'she is ice cold'); if (ink) ok(await ev(() => { const i = window.__capsule.views.get('player-thermaMoods').ink; return !!(i && i.seq('ko') && i.seq('hit') && i.entry.loops.walk.tex.length === 4); }), 'with walk, hit and knock-out drawings');
await again(); await click('#btnAbility'); await wait(900); await tap(3, 2); ok(/can't walk next turn/i.test(await page.textContent('#preview')), 'Stay Back says who it holds'); await shot('12-aim'); await click('#btnAbility'); for (let i = 0; i < 7; i++) { await wait(170); await shot('13-stay' + i); } await idle();
ok(await ev(() => window.__capsule.state.units.filter((u) => u.status && u.status.rime).length === 2), 'two people with frozen feet'); await wait(600); await shot('14-held');
await ev(() => { const s = window.__capsule.state; delete s.ult.player.at; s.ult.player.meter = 600; window.__capsule.refresh(); }); await wait(300); await click('#ultBtn'); await wait(500); await ev(() => { const b = [...document.querySelectorAll('#ultPanel .ultRow')].find((x) => /panic/i.test(x.textContent)); if (b) b.click(); }); await wait(500);
ok(/yours too/i.test(await page.textContent('#ultPanel')), 'Panic warns about your own people'); await shot('15-panic'); await click('#ultUse'); ok(await until(() => window.__capsule.state.units.some((u) => u.status && u.status.iced), null, 9000), 'Panic'); for (let i = 0; i < 16; i++) { await wait(260); await shot('16-panic' + String(i).padStart(2, '0')); } await idle(30000); await wait(600); await shot('17-frozen');
ok(await ev(() => window.__capsule.state.units.filter((u) => u.status && u.status.iced).length >= 3), 'enemies and friends stand in ice');
const bad = logs.filter((l) => /error/i.test(String(l)) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | ')); await browser.close();
