// v2.155: a fight survives a page reload (battleSave.js).
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-resume.mjs 390 844 portrait   PART=fight | ranked | story   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(seed = {}, opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
  const page = await ctx.newPage(); watch(page, logs, { circle: true, closeCam: true, ranked: true, ...opt }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((s) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); } }, seed);
  const q = process.env.ART ? '?art=' + process.env.ART : '', ev = (f, a) => page.evaluate(f, a);
  const until = async (f, ms = 30000, a) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(f, a)) return true; } catch { /* reloading */ } await page.waitForTimeout(150); } return false; };
  const load = async () => { await page.goto(URL0 + q, { waitUntil: 'load' }); await until(() => !!window.__capsule && window.__capsuleReady); await page.waitForTimeout(300); };
  await load(); return { page, ev, until, load, ctx, shot: (n) => page.screenshot({ path: `${SCRATCH}/resume-${tag}-${n}.png` }), click: (s) => ev((x) => document.querySelector(x).click(), s) };
}
const calm = () => { const s = window.__capsule.state; return window.__capsule.started && s.turn === 'player' && !document.getElementById('btnEnd').disabled; };
const snap = () => { const s = window.__capsule.state; return JSON.stringify([s.units.map((u) => [u.id, u.x, u.z, u.hp, u.alive]), s.ap, s.turn, s.turnNumber, s.ult, s.win]); };
const seenResult = () => !document.getElementById('result').classList.contains('hidden');
const PART = process.env.PART || '';   // fight | ranked | story
if (!PART || PART === 'fight') { // the circle mode: walk, reload, resume, enemy turn, reload in the middle of it
  const { page, ev, until, load, shot, click, ctx } = await open({ 'capsule.settings.v2': { win: 'quota', winV: 1, camTip: 1 } });
  ok(!(await page.isVisible('#resumeCard')), 'no card without a fight');
  await click('#btnStart'); ok(await until(calm), 'a fight starts');
  await ev(async () => { const C = window.__capsule, R = await import('./src/rules.js'), u = C.state.units.find((q) => q.team === 'player' && q.alive && q.type !== 'symbol' && [...R.reachable(C.state, q).dist].length > 3); const k = [...R.reachable(C.state, u).dist.keys()].pop().split(',').map(Number); await C.playAction({ type: 'move', unitId: u.id, x: k[0], z: k[1], to: { x: k[0], z: k[1] } }, 'player'); C.refresh(); });
  await page.waitForTimeout(400); const a = await ev(snap); await load();
  ok(await page.isVisible('#btnResume') && /Make Your Quota/.test(await page.textContent('#resumeCard')) && await page.isVisible('#menu'), 'RESUME BATTLE in the menu: ' + await page.textContent('#resumeCard p')); await shot('menu');
  await click('#btnResume'); ok(await until(calm), 'your turn again'); ok(await ev(snap) === a, 'the same board, health, AP and charge'); await page.waitForTimeout(700); await shot('fight');
  ok((await ev(() => window.__capsule.logRows('all').length)) > 2, 'the battle log is still there');
  await click('#btnEnd'); await click('#btnEnd'); ok(await until(() => window.__capsule.state.turn === 'enemy', 8000), 'enemy turn'); await page.waitForTimeout(2500);
  const mid = await ev(() => ({ t: window.__capsule.state.turn, n: window.__capsule.state.turnNumber })); await load(); ok(await page.isVisible('#btnResume'), 'reload during the enemy turn (' + JSON.stringify(mid) + ')');
  await click('#btnResume'); ok(await until(calm, 90000) && await ev(() => window.__capsule.state.turnNumber >= 2), 'the enemy finishes its turn, then it is yours');
  await ev(() => window.__capsule.forceEnd('player', 'symbol')); ok(await until(seenResult), 'result'); const s1 = await ev(() => window.__capsule.profile.streak.current);
  await load(); ok(!(await page.isVisible('#resumeCard')) && s1 === 1 && await ev(() => window.__capsule.profile.streak.current) === 1, 'a finished fight pays once and is gone');
  await click('#btnStart'); await until(calm); await load(); ok(/ends your win streak/.test(await page.textContent('#resumeCard')), 'dropping it says what it costs');
  await click('#btnDrop'); await click('#btnDrop'); ok(!(await page.isVisible('#resumeCard')) && await ev(() => window.__capsule.profile.streak.current) === 0, 'DROP IT (twice) = quitting');
  await load(); ok(!(await page.isVisible('#resumeCard')), 'and it stays gone');
  await click('#btnPractice'); await page.waitForTimeout(800); await load(); ok(!(await page.isVisible('#resumeCard')), 'practice is not kept'); await ctx.close();
}
if (!PART || PART === 'ranked') { // ranked: the same opponent, and starting another fight instead counts as a loss; an old version is let go for free
  const { page, ev, until, load, click, ctx } = await open({ 'capsule.settings.v2': { mode: 'ladder', climb: 'ranked', camTip: 1 } });
  await click('#btnStart'); ok(await until(calm), 'a ranked fight'); const a = await ev(snap), r0 = await ev(() => window.__capsule.profile.rank.n); await load();
  ok(/counts as a loss/.test(await page.textContent('#resumeCard')), 'ranked says it counts'); await click('#btnResume'); await until(calm); ok(await ev(snap) === a && await ev(() => window.__capsule.match.mode === 'ranked' && !!window.__capsule.match.foe), 'ranked goes on');
  await load(); await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(calm); ok(await ev(() => window.__capsule.profile.rank.n) === r0 + 1 || await ev(() => window.__capsule.profile.streak.current) === 0, 'another fight instead = given up');
  await ev(() => { const k = 'capsule.battle.v1', f = JSON.parse(localStorage.getItem(k)); window.__old = JSON.stringify({ ...f, v: '0.0.1' }); }); const old = await ev(() => window.__old);
  await page.addInitScript((o) => { if (!sessionStorage.getItem('o')) { sessionStorage.setItem('o', '1'); localStorage.setItem('capsule.battle.v1', o); } }, old); await load();
  ok(/was updated/.test(await page.textContent('#resumeCard')) && !(await page.$('#btnResume')), 'another version: a short note'); await click('#resumeOk'); ok(!(await page.isVisible('#resumeCard')), 'OK'); await ctx.close();
}
if (!PART || PART === 'story') { // a pack in the city, then a prologue fight
  const { page, ev, until, load, click, ctx, shot } = await open({ 'capsule.settings.v2': { mode: 'story', camTip: 1 }, 'capsule.explore.v1': { where: 'ashford' }, 'capsule.campaign.v1': { v: 1, current: 'kael', played: true, prologues: { kael: { flags: ['seen:kael-arrive', 'talk:orin', 'seen:kael-orin', 'talk:clerk', 'seen:kael-clerk'], done: false } } } });
  await click('#btnStart'); ok(await until(() => window.__capsule.explore().active), 'in Ashford'); await page.waitForTimeout(1500);
  await ev(() => { const e = window.__capsule.explore(); e.stop(); e.me.x = 25.5; e.me.z = 5.4; }); ok(await until(calm), 'a pack fight'); const a = await ev(snap); await load();
  await click('#btnResume'); ok(await until(calm) && await ev(snap) === a && await ev(() => window.__capsule.match.mode === 'wild'), 'the pack fight goes on');
  await ev(() => window.__capsule.forceEnd('player', 'symbol')); await until(seenResult); ok(/ENCOUNTER CLEARED/.test(await page.textContent('#resultTitle')) && await ev(() => JSON.parse(localStorage.getItem('capsule.explore.v1')).cleared.length === 1), 'and it pays');
  await click('#btnAgain'); ok(await until(() => window.__capsule.explore().active), 'back in the city'); await load();
  await click('#btnOrigins'); await page.waitForTimeout(400); await ev(() => document.querySelector('#cgOv [data-o=kael]').click()); await click('#cgGo'); ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'Kael\'s harbor'); await page.waitForTimeout(800);
  for (let i = 0; i < 6 && !(await ev(() => window.__capsule.started)); i++) {
    await ev(() => { const e = window.__capsule.explore(); if (e.scene) e.skipScene(); }); await page.waitForTimeout(500);
    await ev(() => { const e = window.__capsule.explore(), g = e.goal && e.goal.at && e.goal.at[0]; if (!g || e.busy) return; for (let k = 0; k < 16; k++) { const x = g.x + Math.cos(k / 16 * 6.28) * 1.05, z = g.z + Math.sin(k / 16 * 6.28) * 1.05; if (e.free(x, z)) { e.me.x = x; e.me.z = z; break; } } });
    await page.waitForTimeout(500); await click('#xAct'); await page.waitForTimeout(900); if (await page.isVisible('#cgOv #cgGo')) await click('#cgGo'); await page.waitForTimeout(1500);
  }
  ok(await until(calm) && await ev(() => window.__capsule.match.mode === 'mission'), 'a prologue fight: ' + await ev(() => window.__capsule.match.fight)); const b = await ev(snap); await load(); await shot('mission');
  await click('#btnResume'); ok(await until(calm) && await ev(snap) === b && await ev(() => !!window.__capsule.mission), 'the prologue fight goes on');
  await ev(() => window.__capsule.forceEnd('player')); await until(seenResult); await click('#btnAgain'); ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'and the story after it'); await ctx.close();
}
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|Failed to load resource/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
