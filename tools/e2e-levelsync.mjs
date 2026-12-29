// v2.207 level sync on screen: Origin Select, the chip in a prologue fight, reload, defeat, backing out, the main story switch, Ranked's gift.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-levelsync.mjs 390 844 portrait     PART=clamp | fresh | story     URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], URL0 = process.env.URL || 'http://game.test/index.html', PART = process.env.PART || '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const X18 = [...Array(17)].reduce((n, _, i) => n + 120 + 20 * i, 0);
async function open(seed, opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(); watch(page, logs, { closeCam: true, ranked: true, ...opt }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((s) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); } }, seed);
  const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((x) => document.querySelector(x).click(), s);
  const until = async (f, ms = 40000, a) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(f, a)) return true; } catch { /* reloading */ } await wait(150); } return false; };
  const load = async () => { await page.goto(URL0, { waitUntil: 'load' }); await until(() => !!window.__capsule && window.__capsuleReady); await wait(400); };
  await load(); return { page, ev, wait, click, until, load, ctx, shot: (n) => page.screenshot({ path: `${SCRATCH}/sync-${tag}-${n}.png` }) };
}
const calm = () => { const s = window.__capsule.state; return window.__capsule.started && s.turn === 'player' && !document.getElementById('btnEnd').disabled; };
const KAEL = { v: 1, current: 'kael', played: true, prologues: { kael: { flags: ['seen:kael-arrive', 'talk:orin', 'seen:kael-orin', 'talk:clerk', 'seen:kael-clerk'], done: false } } };
const save = (p) => p.ev(() => { const d = JSON.parse(localStorage.getItem('capsule.explore.v1')); return [d.xp, JSON.stringify(d.pts)].join(); });
const origins = async (p) => { await p.click('#btnOrigins'); await p.wait(400); };
async function toFight(p) {
  await p.ev(() => document.querySelector('#cgOv [data-o=kael]').click()); await p.click('#cgGo'); await p.until(() => window.__capsule.explore().active && window.__capsule.mission); await p.wait(800); return walk(p);
}
async function walk(p) {
  for (let i = 0; i < 8 && !(await p.ev(() => window.__capsule.started)); i++) {
    await p.ev(() => { const e = window.__capsule.explore(); if (e.scene) e.skipScene(); }); await p.wait(500);
    await p.ev(() => { const e = window.__capsule.explore(), g = e.goal && e.goal.at && e.goal.at[0]; if (!g || e.busy) return; for (let k = 0; k < 16; k++) { const x = g.x + Math.cos(k / 16 * 6.28) * 1.05, z = g.z + Math.sin(k / 16 * 6.28) * 1.05; if (e.free(x, z)) { e.me.x = x; e.me.z = z; break; } } });
    await p.wait(500); await p.click('#xAct'); await p.wait(900); if (await p.page.isVisible('#cgOv #cgGo')) await p.click('#cgGo'); await p.wait(1500);
  }
  return p.until(calm);
}
const inside = async (p, sel, what) => { const r = await p.page.locator(sel).first().boundingBox(); ok(r && r.x >= 0 && r.x + r.width <= w + 0.5, what + ' fits the width: ' + JSON.stringify(r && [Math.round(r.x), Math.round(r.width), Math.round(r.height)])); return r; };
if (!PART || PART === 'clamp') {
  const p = await open({ 'capsule.settings.v2': { mode: 'story', camTip: 1 }, 'capsule.explore.v1': { where: 'ashford', xp: X18, pts: { protector: 6, striker: 6, tactician: 5 } }, 'capsule.campaign.v1': KAEL }), before = await save(p);
  ok(await p.ev(() => window.__capsule.passive && true) && await p.ev(() => JSON.parse(localStorage.getItem('capsule.explore.v1')).pts.striker === 6), 'an old level 18 save loads'); await origins(p);
  ok((await p.ev(() => [...document.querySelectorAll('#cgOv [data-sy]')].filter((e) => e.textContent).map((e) => e.textContent).join())) === 'LV 3 SYNC,LV 3 SYNC', 'both open prologues say LV 3 SYNC');
  ok(/HARD START/.test(await p.page.textContent('#cgOv [data-o=phattra]')), 'Phattra has the hard start badge'); ok(/LEVEL 3 IN HERE.*level 18 is back/.test(await p.page.textContent('#cgSync')), await p.page.textContent('#cgSync'));
  await p.ev(() => document.querySelector('#cgOv [data-o=phattra]').scrollIntoView({ block: 'center' })); await inside(p, '#cgOv [data-o=phattra] .warn', 'warning'); await inside(p, '#cgOv [data-o=kael] .sy', 'sync tag');
  ok(await p.ev(() => [...document.querySelectorAll('#cgOv .cgO .tag')].every((t) => { const a = t.getBoundingClientRect(), b = t.closest('button').getBoundingClientRect(); return !a.width || (a.right <= b.right && a.left >= b.left && a.bottom <= b.bottom); })), 'every badge stays inside its card'); await p.shot('origins');
  await p.ev(() => document.querySelector('#cgSync').scrollIntoView({ block: 'center' })); await p.wait(200); const b = await inside(p, '#cgSync button', 'switch'); ok(b.height >= 44, 'switch is 44 high'); await p.shot('switch');
  ok(await p.ev(({ x, y }) => document.elementFromPoint(x, y).closest('#cgSync button') !== null, { x: b.x + b.width / 2, y: b.y + b.height / 2 }), 'nothing lies over the switch');
  await p.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.wait(200); ok(/FULL LEVEL 18/.test(await p.page.textContent('#cgSync')) && (await p.ev(() => document.querySelector('[data-sy=seraphina]').textContent)) === 'LV 3 SYNC', 'full level for this one, the other stays synced'); await p.click('#cgSync button');
  for (let i = 0; i < 25; i++) { await p.click('#cgSync button'); await p.click('#cgSync button'); await p.click('#cgOv .pfX'); await p.click('#btnOrigins'); }
  await p.wait(300); ok(await save(p) === before && await p.ev(() => document.querySelectorAll('#cgSync').length === 1 && !JSON.parse(localStorage.getItem('capsule.campaign.v1')).full.length), '25 times in and out with the switch: nothing stuck, save unchanged');
  ok(await toFight(p), 'a prologue fight at level 18'); const g = () => p.ev(() => JSON.stringify([window.__capsule.state.grown, window.__capsule.match.sync])), a = await g();
  ok(/"effectiveLevel":3/.test(a) && /"trueLevel":18/.test(a), 'the fight counts level 3: ' + a); ok(/LV 3 SYNC/.test(await p.page.textContent('#goalChip')), 'chip: ' + await p.page.textContent('#goalChip')); const c = await inside(p, '#goalChip', 'chip'); ok(c.height < 90, 'chip stays small'); await p.wait(1500); await p.shot('fight');
  ok(await p.ev(() => getComputedStyle(document.querySelector('#goalChip')).pointerEvents) === 'none', 'the chip lets taps through');
  ok(await p.ev(() => window.__capsule.logRows('all').some((r) => /Level sync/.test(r.text))), 'the log says it');
  await p.load(); await p.click('#btnResume'); ok(await p.until(calm) && await g() === a, 'reload in the fight: the same numbers, not synced twice'); ok(await save(p) === before, 'save unchanged');
  await p.ev(() => window.__capsule.forceEnd('enemy', 'symbol')); await p.until(() => !document.getElementById('result').classList.contains('hidden')); await p.wait(800); ok(/Level sync was on: you fought at level 3 of your 18/.test(await p.page.textContent('#resultLv')), 'lost: ' + await p.page.textContent('#resultLv')); await inside(p, '#btnFullLevel', 'USE FULL LEVEL'); await p.shot('lost');
  await p.click('#btnFullLevel'); await p.click('#btnAgain'); await p.wait(700); await p.click('#cgOv #cgGo'); await p.wait(1500); ok(await p.until(calm), 'try again'); ok(/"reason":"off"/.test(await g()) && !/SYNC/.test(await p.page.textContent('#goalChip')), 'at full level: ' + await g());
  await p.ev(() => window.__capsule.forceEnd('player')); await p.until(() => !document.getElementById('result').classList.contains('hidden')); await p.wait(500); const x = await p.ev(() => JSON.parse(localStorage.getItem('capsule.explore.v1'))); ok(x.xp === X18 + 50 && x.pts.striker === 6, 'the win pays the real level once'); await p.ctx.close();
}
if (!PART || PART === 'fresh') {
  const p = await open({}, { newGame: true, menuPages: true }); await origins(p); ok(await p.ev(() => document.querySelector('#cgSync').classList.contains('hidden') && ![...document.querySelectorAll('[data-sy]')].some((e) => e.textContent)), 'a new player sees nothing about sync'); ok(/HARD START/.test(await p.page.textContent('#cgOv .cgO')), 'but the hard start badge'); await p.shot('fresh');
  const s = await p.ev(() => JSON.stringify([localStorage.getItem('capsule.explore.v1'), localStorage.getItem('capsule.campaign.v1')])); await p.click('#cgOv .pfX'); ok(await p.ev(() => JSON.stringify([localStorage.getItem('capsule.explore.v1'), localStorage.getItem('capsule.campaign.v1')])) === s, 'backing out changes nothing'); await p.ctx.close();
  const q = await open({ 'capsule.settings.v2': { mode: 'story', camTip: 1 }, 'capsule.explore.v1': { where: 'ashford', xp: 120, pts: {} }, 'capsule.campaign.v1': KAEL, 'capsule.profile.v1': { rank: { div: 2, best: 2, pts: 10, n: 9, wins: 6, losses: 3, seed: 5 } } });
  const d = await q.ev(() => JSON.parse(localStorage.getItem('capsule.explore.v1'))); ok(d.gifts === 2 && d.xp === 260, 'level 2 + two old promotions = level 3, no more'); await q.load(); ok((await q.ev(() => JSON.parse(localStorage.getItem('capsule.explore.v1')).xp)) === 260, 'not again after a reload'); await q.ctx.close();
}
if (!PART || PART === 'story') {
  const p = await open({ 'capsule.settings.v2': { mode: 'story', camTip: 1 }, 'capsule.explore.v1': { where: 'ashford', xp: X18, pts: { protector: 6, striker: 6, tactician: 5 } } });
  const pack = async () => { await p.click('#btnStart'); await p.until(() => window.__capsule.explore().active); await p.wait(1500); await p.ev(() => { const e = window.__capsule.explore(); e.stop(); e.me.x = 25.5; e.me.z = 12.5; }); await p.wait(1200); await p.ev(() => { const e = window.__capsule.explore(); e.stop(); e.me.x = 25.5; e.me.z = 5.4; }); await p.wait(700); await p.click('#xAct'); return p.until(calm); };
  ok(await pack(), 'a pack in Ashford'); const s = await p.ev(() => window.__capsule.match.sync); ok(s.effectiveLevel === 18 && !s.isClamped, 'main story: the full level counts by default'); await p.ev(() => window.__capsule.quit()); await p.wait(1000); await p.load();
  await p.ev(() => window.__capsule.passive.open()); await p.wait(400); await p.ev(() => document.querySelector('#plSync').scrollIntoView({ block: 'center' })); await inside(p, '#plSync', 'Level Sync switch'); await p.click('#plSync'); await p.wait(200); await p.shot('passive'); ok(await p.page.textContent('#plSync') === 'ON' && await p.ev(() => JSON.parse(localStorage.getItem('capsule.explore.v1')).storySync === true && !(JSON.parse(localStorage.getItem('capsule.campaign.v1') || '{"full":[]}').full || []).length), 'switched on, prologues not touched');
  await p.load(); if (await p.page.isVisible('#btnDrop')) { await p.click('#btnDrop'); await p.click('#btnDrop'); } ok(await pack(), 'the pack again'); const t = await p.ev(() => window.__capsule.match.sync); ok(t.isClamped && t.effectiveLevel <= 2, 'now it counts the fight\'s own level: ' + JSON.stringify(t)); await p.shot('pack'); await p.ctx.close();
}
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|Failed to load resource/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
