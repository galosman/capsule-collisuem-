// v2.37 Ultimate Finish: a ULT-turn KO plays the cutscene (3D fallback when no video), the splash card + quote,
// tap skip, keyboard skip, a working video file, a broken video file (falls back to 3D, no soft-lock),
// splash art, the winning blow still reaching the result screen, and Impact effects off = no cutscene.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-finish.mjs 390 844 portrait   (URL=... for the live site)
// Needs $SCRATCH/uf-test.mp4 (any short H.264 clip) for the video check; skipped if missing.
import path from 'path'; import fs from 'fs'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/vfinish-${tag}-${n}.png` });
const info = () => ev(() => { const i = window.__capsule.finish(); return { active: i.active, phase: i.phase, played: i.played, last: i.last && { ...i.last } }; });
async function waitFor(fn, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await page.waitForTimeout(80); } return false; }

await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await page.textContent('#ver'));

async function newFight() {
  if (await ev(() => window.__capsule.started)) { await ev(() => window.__capsule.quit && window.__capsule.quit()); await page.waitForTimeout(500); }
  if (!(await page.isVisible('#btnStart'))) await page.tap('#btnMenu');
  await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart');
  await waitFor(() => ev(() => { const c = window.__capsule; return c.started && !c.busy && c.state.turn === 'player'; }), 9000);
}
// Cleo's old Sands row (since v2.38 the hidden 'solar' kit; her own ULT, Rewrite the Quota, deals no damage) at the
// row of 1-HP enemies: a ULT that KOs. The kit is swapped only while performUlt runs, so Cleo stays the leader shown.
// n = how many enemy monsters to line up in that row (1 = LIGHT tier, 3 = FULL tier); symbol = the winning blow.
async function ultKO(symbol = false, n = 3) {
  return ev(([symbol, n]) => {
    const c = window.__capsule, s = c.state; s.cmd.enemy = 'phattra'; s.ult.player.meter = 999; s.ult.player.used = 0; s.ult.player.from = {}; delete s.ult.player.at;
    const mons = s.units.filter((u) => u.team === 'enemy' && u.alive && !u.cmd && u.type !== 'symbol' && !(c.state.board && false));
    const e = symbol ? s.units.find((u) => u.team === 'enemy' && u.alive && (u.cmd || u.type === 'symbol')) : mons[0];
    e.hp = 1;
    if (!symbol) for (const m of mons.slice(1, n)) {
      for (let x = 0; x < s.board.length; x++) { if (s.units.some((u) => u.alive && u.x === x && u.z === e.z) || s.board[e.z][x] === 'Void') continue; m.x = x; m.z = e.z; break; }
      m.hp = 1; c.views.get(m.id).root.position.copy(c.world(m.x, m.z));
    }
    c.refresh && c.refresh(); c.rebaseTurn();   // score from here: the test's 1-HP setup isn't ULT damage
    s.cmd.player = 'solar'; void c.ult({ z: e.z }); s.cmd.player = 'cleo';
    return e.id;
  }, [symbol, n]);
}
const alive = (id) => ev((id) => window.__capsule.state.units.find((u) => u.id === id).alive, id);
const idle = () => ev(() => !window.__capsule.busy && !window.__capsule.finish().active && !window.__capsule.cine());

// 1. 3D fallback, full length
await newFight();
ok(await ev(() => window.__capsule.state.cmd.player) === 'cleo', 'player leads with Cleo');
let id = await ultKO();
ok(await waitFor(async () => (await info()).phase === 'cine'), '3D cinematic starts (no video file)');
await page.waitForTimeout(500);
ok(await ev(() => document.body.classList.contains('ufOn')) && await ev(() => getComputedStyle(document.getElementById('hud')).opacity) === '0', 'HUD hidden during the finish');
ok((await page.textContent('#ufOv .skip')).includes('PRESS A / TAP TO SKIP'), 'skip prompt shown');
ok(await ev(() => window.__capsule.cine()), 'camera under cinematic control');
await shot('cine');
ok(await waitFor(async () => (await info()).phase === 'splash', 5000), 'splash card follows the cinematic');
await page.waitForTimeout(450);
const txt = await page.textContent('#ufOv .card');
ok(txt.includes('ULTIMATE FINISH') && await ev(() => !!document.querySelector('#ufOv .card q.noq')), 'ULTIMATE FINISH banner (Cleo\'s lettered quote only printed where portrait crops it)');
ok((await info()).last.art === true && await ev(() => /cleo_finish\.jpg/.test(document.querySelector('#ufOv .frame img').src)), 'Cleo splash art used');
await shot('splash');
ok(await waitFor(idle, 5000), 'finish ends by itself, battle resumes');
ok(!(await alive(id)), 'enemy KO stands');
ok((await info()).last.mode === '3d' && !(await info()).last.skipped && (await info()).last.tier === 'full', 'played as full 3D, not skipped');
{ const f = await ev(() => window.__capsule.lastFinish()); ok(f.tier === 'full' && f.kos >= 2, 'full tier for a multi-KO ULT (' + f.kos + ' KOs, ' + f.pts + ' pts)'); }
ok(await ev(() => !document.body.classList.contains('ufOn')), 'HUD back');

// 1b. One KO = LIGHT tier: short punch-in, banner over the board, no video/art
await newFight();
id = await ultKO(false, 1);
ok(await waitFor(async () => (await info()).phase === 'cine'), 'light: short cinematic starts');
ok(await waitFor(async () => (await info()).phase === 'splash', 3000), 'light: banner follows quickly');
ok(await ev(() => document.getElementById('ufOv').classList.contains('lite')), 'light: banner over the board (no full card)');
await page.waitForTimeout(300); await shot('light');
const lf = await ev(() => window.__capsule.lastFinish());
ok(lf.tier === 'light' && lf.kos === 1, 'light tier for a single KO (' + lf.pts + ' pts)');
ok(await waitFor(idle, 4000) && !(await alive(id)), 'light finish ends, KO stands');

// 2. No re-trigger on a second KO in the same turn (one finish per ULT)
const played = (await info()).played;
await ev(() => { const c = window.__capsule, s = c.state; const e = s.units.find((u) => u.team === 'enemy' && u.alive && !u.cmd && u.type !== 'symbol'); if (e) { e.hp = 1; s.cmd.enemy = 'phattra'; s.ult.player.meter = 999; s.ult.player.used = 0; s.ult.player.from = {}; delete s.ult.player.at; s.cmd.player = 'solar'; void c.ult({ z: e.z }); s.cmd.player = 'cleo'; } });
await waitFor(idle, 6000); await page.waitForTimeout(300);
ok((await info()).played === played + 1, 'a new ULT re-arms the finish (one per ULT)');

// 3. Tap to skip, mid-cinematic
await newFight();
id = await ultKO();
await waitFor(async () => (await info()).phase === 'cine');
await page.waitForTimeout(300);
let t0 = Date.now(); await page.touchscreen.tap(w / 2, h / 2);
ok(await waitFor(async () => !(await info()).active, 600), 'tap skips at once (' + (Date.now() - t0) + ' ms)');
await waitFor(idle, 6000);
ok((await info()).last.skipped && !(await alive(id)), 'skipped, KO still applied');
ok(await ev(() => !window.__capsule.cine()), 'camera handed back');
ok(await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.state.winner), 'turn state intact');

// 4. Keyboard skip on the splash card (Enter = A on a pad mapped to keys)
await newFight();
await ultKO();
await waitFor(async () => (await info()).phase === 'splash', 7000);
await page.keyboard.press('Enter');
ok(await waitFor(async () => !(await info()).active, 600) && (await info()).last.skipped, 'Enter skips the splash at once');
await waitFor(idle, 6000);

// 5. Video file present → plays inline, then the splash
const vidFile = path.join(SCRATCH, 'uf-test.mp4');
if (fs.existsSync(vidFile)) {
  await page.route('**/assets/cutscenes/cleo_ult_ko.mp4', (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: fs.readFileSync(vidFile) }));
  await page.route('**/assets/cutscenes/cleo_finish.jpg', (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(path.join(ROOT, 'assets/portraits/ironKnight.jpg')) }));
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
  await newFight(); await ultKO();
  ok(await waitFor(async () => (await info()).phase === 'video', 6000), 'video plays when the .mp4 exists');
  const v = await ev(() => { const v = document.querySelector('#ufOv video'); return { inline: v.playsInline && v.hasAttribute('playsinline'), fit: getComputedStyle(v).objectFit, pre: v.preload }; });
  ok(v.inline && v.fit === 'cover' && v.pre === 'metadata', 'playsinline, object-fit cover, preload metadata');
  await shot('video');
  ok(await waitFor(async () => (await info()).phase === 'splash', 6000), 'splash after the video');
  ok((await info()).last.art === true && await ev(() => !document.querySelector('#ufOv .frame img.fit')), 'splash art used when the .jpg exists');
  await waitFor(idle, 5000);
  ok((await info()).last.mode === 'video', 'mode = video');
} else console.log('NOTE no uf-test.mp4, video check skipped');

// 6. Broken video → 3D fallback, no soft-lock
await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
if (!process.env.URL) await installRoutes(page, ROOT);
await page.route('**/assets/cutscenes/cleo_ult_ko.mp4', (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: 'not a video' }));
await page.route('**/assets/cutscenes/cleo_finish.jpg', (r) => r.fulfill({ status: 404, body: 'nope' }));
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
await newFight(); id = await ultKO();
ok(await waitFor(async () => (await info()).phase === 'cine', 7000), 'broken .mp4 → falls back to the 3D cinematic');
ok(await waitFor(async () => (await info()).phase === 'splash', 7000) && await ev(() => !!document.querySelector('#ufOv .frame img.fit')) && (await page.textContent('#ufOv .card')).includes('anything for my world'), 'no art → portrait fallback with the quote printed');
const r6 = await waitFor(idle, 10000);
ok(r6 && !(await alive(id)), 'no soft-lock, battle resumes');
await page.unroute('**/assets/cutscenes/cleo_ult_ko.mp4'); await page.unroute('**/assets/cutscenes/cleo_finish.jpg');

// 7. Winning blow: Symbol at 1 HP in the Sands row → finish, then the result screen
await newFight();
await ultKO(true);
ok(await waitFor(async () => (await info()).active, 4000), 'match-winning blow plays the finish');
ok((await ev(() => window.__capsule.lastFinish())).tier === 'full', 'winning blow = full tier');
await page.touchscreen.tap(w / 2, h / 2);
ok(await waitFor(() => ev(() => !!window.__capsule.state.winner && document.querySelector('#result, .result, #resultOv') !== null), 6000) || await ev(() => window.__capsule.state.winner === 'player'), 'victory still triggers');
await page.waitForTimeout(1500); await shot('win');

// 8. Impact effects off → no cutscene
await newFight();
await ev(() => { window.__capsule.settings.juice = false; });
const p0 = (await info()).played; id = await ultKO();
await waitFor(idle, 6000); await page.waitForTimeout(300);
ok((await info()).played === p0 && !(await alive(id)), 'Impact effects off: KO without the cutscene');
await ev(() => { window.__capsule.settings.juice = true; });

const errs = logs.filter((l) => l.startsWith('[pageerror]'));
ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
