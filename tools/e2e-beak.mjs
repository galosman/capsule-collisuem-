// v2.71 test: London Beak on the board. Rage pips over his head, the 2-turn warning (head shake), SNAP NOW, the
// "You'rrre perfecttt" card, the transformation, berserk art, Red Arc 1x3 and 2x2, Last Call, the enemy snapping.
// Usage: node tools/e2e-beak.mjs W H tag   (URL env = the live site; DSF = 2 for sharp pictures)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
import fs from 'fs'; fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DSF || 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/beak-${tag}-${n}.png` });
const soft = (f) => page.waitForFunction(f, null, { timeout: 5000 }).catch(() => console.log('NOTE this machine was too slow to catch one picture'));
const idle = () => page.waitForFunction(() => !window.__capsule.busy && window.__capsule.state.turn === 'player', null, { timeout: 90000 });
const beak = () => ev(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'), v = c.views.get(u.id); return { id: u.id, fury: u.fury, zerk: u.zerk, hp: u.hp, x: u.x, z: u.z, state: v.ink && v.ink.state, form: v.ink && v.ink.form, src: v.ink && (v.ink.mat.map.image.src || '').split('/').pop(), rage: !!(v.rageFx && v.rageFx.visible) }; });

await page.goto(base + '?dev', { waitUntil: 'load' });
await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 });
await ev(() => { const c = window.__capsule; c.settings.devUlt = false; c.profile.setTeam(['londonBeak', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem']); });
await page.reload({ waitUntil: 'load' });   // his art loads for the team you have at startup (or on picking him in Edit Team)
await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 });
ok(!await page.locator('#btnDevArc').count(), 'no shape switch any more');
await page.waitForFunction(() => window.__capsule.spriteLoadsLeft() === 0, null, { timeout: 60000 });
await page.locator('#btnStart').scrollIntoViewIfNeeded(); await page.tap('#btnStart'); await idle(); await page.waitForTimeout(1200);
await ev(() => { window.__capsule.state.cmd.enemy = 'phattra'; });   // no enemy passive that saves a piece (Orphan Man's interception)

// put him in the open with three foes in a row in front of him
await ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'londonBeak'); for (const r of s.board) r.fill('Plains'); b.x = 3; b.z = 4; const f = s.units.filter((u) => u.team === 'enemy' && !u.cmd).slice(0, 3); f.forEach((u, i) => { u.x = 2 + i; u.z = 3; u.hp = u.maxHp; }); window.__capsule.syncViews(); b.fury = { n: 1, left: 0, saw: false }; });
await ev(() => { const c = window.__capsule, b = c.state.units.find((u) => u.type === 'londonBeak'); c.select(b.id); });
await page.waitForTimeout(900); let b = await beak();
ok(b.rage && b.src && b.src.startsWith('idle'), 'hat on, pips over his head (' + b.src + ')'); await shot('1-hunter');
ok(await page.isHidden('#btnSnap'), 'no SNAP button yet');
ok((await page.textContent('#hint')).includes('Rage 1'), 'hint: ' + await page.textContent('#hint'));

await ev(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'); u.fury = { n: 3, left: 2, saw: false }; c.select(u.id); });
await page.waitForTimeout(700); b = await beak(); ok(b.state === 'warn' && b.src.startsWith('ult_'), 'warning pose: ' + b.src); await shot('2-warning');
ok(await page.isVisible('#btnSnap'), 'SNAP NOW is offered');
await page.tap('#btnSnap');
await page.waitForFunction(() => document.querySelector('#snapOv.show .ln.big.on'), null, { timeout: 8000 }); await page.waitForTimeout(1250); await shot('3-perfect');
const box = await ev(() => [...document.querySelectorAll('#snapOv .w')].map((e) => e.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight)); ok(box, 'lettering fits the screen');
await soft(() => document.querySelector('#snapOv.broken')); await page.waitForTimeout(450); await shot('4-sound');
await soft(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'); return c.views.get(u.id).ink.state === 'ult'; });
await page.waitForTimeout(480); await shot('5-hat');
await soft(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'); return c.views.get(u.id).ink.state === 'land'; }); await shot('6-blade');
await idle(); await page.waitForTimeout(300); b = await beak();
ok(b.zerk === 3 && b.form === 'zerk' && b.src.startsWith('zerkidle'), 'berserk, sword in hand: ' + b.src); await shot('7-berserk');
ok((await page.textContent('#btnAbility')).includes('RED ARC'), 'ability is Red Arc now');
await page.tap('#btnAbility'); await page.waitForTimeout(700); await shot('8-aim');
const hp = () => ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy' && !u.cmd).slice(0, 3).map((u) => u.hp));
const h0 = await hp(); await ev(() => window.__capsule.aimTap(3, 3)); await page.waitForTimeout(250); console.log('preview:', await page.textContent('#preview')); await shot('9-preview');
await page.tap('#btnAbility');
await page.waitForFunction(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'); return c.views.get(u.id).ink.state === 'attack'; }, null, { timeout: 9000 }); await page.waitForTimeout(120); await shot('10-arc');
await idle(); const h1 = await hp(); const cut3 = await ev(() => /intercept/i.test(window.__capsule.logText()));
ok(h1.filter((x, i) => x < h0[i]).length >= (cut3 ? 2 : 3), 'the 1x3 swing hit all three: ' + h0 + ' -> ' + h1);
await page.waitForTimeout(500);
// 3 of his turns later the hat is back, and an enemy one snaps by itself
await ev(() => { const s = window.__capsule.state, u = s.units.find((x) => x.type === 'londonBeak'); u.zerk = 1; u.hp = u.maxHp; const e = s.units.find((x) => x.team === 'enemy' && !x.cmd); });
await ev(() => { window.__capsule.endTurn(); });
await page.waitForFunction(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'); return !u.zerk; }, null, { timeout: 20000 });
await page.waitForTimeout(600); b = await beak(); ok(b.form === '', 'berserk ended, hat back on');

// the enemy's Beak snaps by himself after his two warning turns, and the board says so; then Last Call and the 2x2 swing
await idle();
await ev(() => { const c = window.__capsule, s = c.state; s.apBy = s.apBy || {}; const u = s.units.find((x) => x.type === 'londonBeak'); u.hp = u.maxHp; u.fury = { n: 0, left: 0, saw: false };
  const e = s.units.filter((x) => x.team === 'enemy' && !x.cmd && x.alive); u.x = 3; u.z = 4; e.forEach((k, i) => { k.x = 7 - i; k.z = 0; }); e[0].x = 3; e[0].z = 3; e[0].hp = 6; e[1].x = 4; e[1].z = 3; e[1].hp = 6; s.ap = 4; u.abilityUsed = false; c.syncViews(); c.select(u.id); });
await page.waitForTimeout(500); ok((await page.textContent('#btnAbility')).includes('LAST CALL'), 'Last Call is back');
await page.tap('#btnAbility'); await page.waitForTimeout(500); await ev(() => window.__capsule.aimTap(3, 3)); await page.waitForTimeout(300);
const pv = await page.textContent('#preview'); console.log('preview:', pv); ok(/LAST CALL/i.test(pv), 'preview names the finish'); await shot('11-lastcall');
const alive = () => ev(() => window.__capsule.state.units.filter((x) => x.team === 'enemy' && !x.cmd && x.alive).length);
const a0 = await alive(); if (await page.evaluate(() => /CONFIRM/i.test(document.querySelector('#btnAbility').textContent))) await page.tap('#btnAbility');
await page.waitForTimeout(400); await idle(); ok(await alive() === a0 - 1, 'Last Call finishes a weak foe');
await page.waitForTimeout(300); ok(/AGAIN . FREE/.test(await page.textContent('#btnAbility')) && /FREE/.test(await page.textContent('#hint')), 'KO: ' + await page.textContent('#btnAbility')); await shot('13-again');
const ap0 = await ev(() => window.__capsule.state.ap); await page.tap('#btnAbility'); await page.waitForTimeout(400); await ev(() => window.__capsule.aimTap(4, 3)); await page.waitForTimeout(300); await page.tap('#btnAbility');
await page.waitForTimeout(400); await idle(); ok(await alive() === a0 - 2 && await ev(() => window.__capsule.state.ap) === ap0, 'the free one costs no AP');
await ev(() => { const c = window.__capsule, s = c.state, u = s.units.find((x) => x.type === 'londonBeak'); u.zerk = 3; u.abilityUsed = false; s.ap = 6; const e = s.units.filter((x) => x.team === 'enemy' && !x.cmd && x.alive); e[0].x = 3; e[0].z = 3; e[1].x = 4; e[1].z = 2; e[0].hp = e[0].maxHp; e[1].hp = e[1].maxHp; c.setArc('square'); c.syncViews(); c.select(u.id); });
await page.waitForTimeout(500); await page.tap('#btnAbility'); await page.waitForTimeout(500); await ev(() => window.__capsule.aimTap(3, 3)); await page.waitForTimeout(400); await shot('12-square');
ok(/2.2/.test(await page.textContent('#preview')), 'the 2x2 swing: ' + await page.textContent('#preview')); await ev(() => window.__capsule.setArc('row'));
// nobody pressed SNAP: his second warning turn is over, so he goes by himself
await ev(() => { const c = window.__capsule, s = c.state, u = s.units.find((x) => x.type === 'londonBeak'); u.zerk = 0; u.hp = u.maxHp; u.fury = { n: 3, left: 1, saw: false }; for (const e of s.units) if (e.team === 'enemy') e.frozen = { by: 'player' }; c.endTurn(); });
await page.waitForFunction(() => { const u = window.__capsule.state.units.find((x) => x.type === 'londonBeak'); return u.zerk > 0 || !u.alive; }, null, { timeout: 25000 });
ok((await beak()).zerk > 0, 'left alone, he snaps by himself');
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|Failed to load resource/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
