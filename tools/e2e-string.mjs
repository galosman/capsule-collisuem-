// v2.223 Kwame's String Loop with real taps, in the Valen fight: tie two enemies, hit one, tie an enemy to himself, to an object, two friends; the enemy turn after it.
// Usage: node tools/e2e-string.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/string-${tag}-${n}.png` });
const until = async (f, a, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); await click('#btnValenFight');
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'valen'), 'the fight starts'); await until(() => window.__capsule.spriteLoadsLeft() === 0, null, 60000); await wait(2500);

// Kwame in the middle, two enemies and Sora around him, a pillar next to the first enemy
const lay = () => ev(() => {
  const c = window.__capsule, s = c.state, by = (t) => s.units.find((u) => u.type === t), put = (u, x, z) => { u.x = x; u.z = z; u.alive = true; u.hp = u.maxHp; u.acted = 0; delete u.actedAt; };
  delete s.strings; for (const u of s.units) { delete u.rimed; if (u.status) delete u.status.roped; }
  const at = [[4, 5], [4, 3], [6, 4], [5, 6]]; for (let z = 2; z < 8; z++) for (let x = 2; x < 8; x++) s.board[z][x] = 'Plains';
  if (!by('undeadCassius')) s.units.push({ ...JSON.parse(JSON.stringify(by('valenBoss'))), id: 'e-cassius', type: 'undeadCassius', hp: 104, maxHp: 104, status: {} });
  const four = [by('warKwame'), by('undeadCassius'), by('valenBoss'), by('warSora')];
  let n = 0; for (const u of s.units) if (!four.includes(u) && u.x > 1 && u.x < 8 && u.z > 1 && u.z < 8) { u.x = n++; u.z = s.board.length - 1; }
  four.forEach((u, i) => put(u, ...at[i])); s.board[2][5] = 'Crate'; s.ap = 8; c.syncViews(); c.select(four[0].id); return four.map((u) => ({ id: u.id, x: u.x, z: u.z }));
});
const tap = async (p) => { const q = await ev((o) => window.__capsule.screenOf(o.x, o.z), p); await (w < 1000 ? page.touchscreen.tap(q.x, q.y) : page.mouse.click(q.x, q.y)); await wait(500); };
const state = () => ev(() => { const s = window.__capsule.state; return { ap: s.ap, strings: s.strings || [], pre: document.getElementById('preview').textContent, hint: document.getElementById('hint').textContent }; });

let [k, a, b, sora] = await lay(); await wait(900); console.log(await page.textContent('#btnAbility')); await click('#btnAbility'); await wait(1300); console.log((await state()).hint); await shot('aim');
await tap(a); let s = await state(); console.log(s.pre, '|', s.hint); ok(/Kwame/.test(s.pre) && !s.strings.length, 'the first tap ties them to Kwame, as a preview'); await shot('one');
await tap(b); s = await state(); console.log(s.pre); ok(/of each hit spreads/.test(s.pre), 'the second tap moves the other end'); await shot('two');
await click('#btnAbility'); await wait(1600); s = await state(); ok(s.strings.length === 1 && s.ap === 7 && s.strings[0].b, 'tied for 1 AP: ' + JSON.stringify(s.strings)); await shot('tied');
const hp = () => ev((ids) => ids.map((i) => window.__capsule.state.units.find((u) => u.id === i).hp), [k.id, a.id, b.id, sora.id]);
let h0 = await hp(); await ev(([i, f]) => { const c = window.__capsule; c.select(i); }, [sora.id]); await wait(500);
await ev((o) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === o.id); u.x = 6; u.z = 5; c.syncViews(); c.select(o.id); }, sora); await wait(900);
await tap(b); await wait(400); s = await state(); console.log(s.pre); ok(/STRING/.test(s.pre), 'the attack preview shows the other end'); await shot('attack'); await click('#btnAttack'); await wait(3500);
let h1 = await hp(); ok(h1[2] < h0[2] && h1[1] < h0[1], `both ends lost health: ${h0} > ${h1}`);

[k, a, b, sora] = await lay(); await wait(700); await click('#btnAbility'); await wait(1200); await tap(a); await tap({ x: 5, z: 2 }); s = await state(); console.log(s.pre); ok(/can't walk/.test(s.pre), 'to an object'); await shot('object');
await tap(a); await wait(1500); s = await state(); ok(s.strings.length === 1 && s.strings[0].at, 'the same end again confirms'); await shot('held');
[k, a, b, sora] = await lay(); await wait(700); await click('#btnAbility'); await wait(1200); await tap(sora); s = await state(); console.log(s.pre); ok(/split/.test(s.pre), 'two friends split'); { const n = (await state()).strings.length; await tap(k); await wait(700); ok((await state()).strings.length === n && !await ev(() => window.__capsule.aiming), 'a tap on Kwame himself = out of it'); } await click('#btnAbility'); await wait(900); await tap(sora); await tap(sora); await wait(1500); ok((await state()).strings.length === 1, 'tied to a friend'); await shot('friend');
h0 = await hp(); await click('#btnEnd'); await wait(500); if (await ev(() => window.__capsule.state.turn === 'player')) await click('#btnEnd');
ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 90000), 'the enemy turn runs through'); await wait(600); console.log('health', h0, await hp()); ok(!(await state()).strings.length, 'the string is gone on his next turn');
console.log(JSON.stringify(await ev(() => window.__capsule.logRows('all').filter((r) => /string|ties/.test(r.html || r.text || JSON.stringify(r))).slice(-6))));
const bad = logs.filter((l) => !/^\[warning\]/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close();
