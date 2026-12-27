// v2.196: the result sheet (buttons always on screen, stray taps ignored, unlocks as lines + a dot on CUSTOMIZE), skill texts with MORE,
// where a slammed enemy lands, END TURN asking again with 1 AP left, the silent character records.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-result.mjs 390 664 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 664), process.argv[4] || 'portrait'], URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), logs = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
await page.addInitScript(() => { window.__e2eHold = true; if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('capsule.profile.v1', JSON.stringify({ coliseumStreak: { current: 4, best: 4 }, unlockedTitles: ['on_quota'], equippedTitle: 'on_quota', xp: { cleo: 180 }, team: ['enforcer', 'flameDragon', 'rimeback', 'wraith'] })); });
watch(page, logs, { circle: true, menuPages: true }); if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto(URL0 + '?' + (process.env.ART ? 'art=' + process.env.ART : ''), { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 30000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(40); } return false; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/result-${tag}-${n}.png` }), click = (s) => ev((q) => document.querySelector(q).click(), s);
const calm = () => { const s = window.__capsule.state; return s && !s.winner && s.turn === 'player' && !document.getElementById('btnEnd').disabled; }, shown = () => !document.getElementById('result').classList.contains('hidden');
await until(() => window.__capsule && document.querySelector("#segWin button[data-v=quick]"), 60000); await click('#segWin button[data-v=quick]'); await click('#btnStart'); ok(await until(calm), 'a Quick Quota');

// everything at once: two new looks, a streak prize, a level, a bonus goal
await ev(() => { const C = window.__capsule, s = C.state, f = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); f[0].variant = f[0].variant || 'gilded_ink'; for (const u of f) { u.hp = 0; u.alive = false; } s.win.score.player = 2; C.forceEnd('player', 'objective'); });
await until(shown); await click('#btnAgain'); ok(await ev(shown), 'a tap in the first moment does nothing');
await page.waitForTimeout(650); await shot('win');
const seen = () => ['btnAgain', 'btnLog', 'btnToMenu'].map((id) => { const b = document.getElementById(id), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && b.contains(e) && r.height >= 43.5; });
ok((await ev(seen)).every(Boolean), 'all buttons on screen: ' + JSON.stringify(await ev(seen)));
ok(/UNLOCKED: "Cellar Survivor"/.test(await page.textContent('#resultRun')) && !(await ev(() => document.getElementById('stkToast').classList.contains('on'))), 'the prize is a line, no popup');
const rec = await ev(() => window.__capsule.profile.record); ok(rec.flameDragon && rec.flameDragon.f === 1 && rec.flameDragon.w === 1, 'records: ' + JSON.stringify(rec));
await click('#btnToMenu'); await page.waitForTimeout(300); ok(await ev(() => document.getElementById('btnFlex').classList.contains('dot')), 'red dot on CUSTOMIZE'); await shot('dot');
await click('#btnFlex'); await click('#btnFlexDone'); ok(!(await ev(() => document.getElementById('btnFlex').classList.contains('dot'))), 'gone after a look');

// a duel with an Enforcer: slam marker, texts, END TURN
await click('#segWin button[data-v=""]'); await click('#btnStart'); await until(calm);
await ev(() => { const s = window.__capsule.state, foes = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'), e = s.units.find((u) => u.type === 'enforcer' && u.team === 'player'); for (const r of s.board) r.fill('Plains');
  for (const u of s.units) if (u !== e && u !== foes[0] && u !== foes[1] && u.type !== 'symbol' && u.team === 'enemy') u.alive = false;
  for (const u of s.units) if (u.team === 'player' && u !== e && u.type !== 'symbol') u.alive = false;
  Object.assign(e, { x: 3, z: 4 }); Object.assign(foes[0], { x: 3, z: 3, hp: 90, maxHp: 90 }); Object.assign(foes[1], { x: 4, z: 3, hp: 90, maxHp: 90 }); s.ap = 4; window.__capsule.syncViews(); window.__capsule.select(e.id); });
await page.waitForTimeout(500); await until(() => { const C = window.__capsule; if (!C.aiming) document.getElementById('btnAbility').click(); return !!C.aiming; }); await page.waitForTimeout(700);   // a press during the opening banner does nothing
const spot = await ev(() => window.__capsule.screenOf(3, 3)); if (w < 900) await page.touchscreen.tap(spot.x, spot.y); else await page.mouse.click(spot.x, spot.y); await page.waitForTimeout(900);
const spots = await ev(() => window.__capsule.pushSpots()); ok(spots.length === 2 && spots.every((p) => p.z === 2), 'landing spots: ' + JSON.stringify(spots) + ' ' + await page.textContent('#preview')); await shot('slam');
await ev(() => { const C = window.__capsule; C.select(C.state.units.find((u) => u.type === 'enforcer' && u.team === 'player').id); }); ok((await ev(() => window.__capsule.pushSpots())).length === 0, 'gone once you do something else');
await click('#card'); await page.waitForTimeout(400); const box = '#pfOv .pfBox.ab';
ok(/push enemies back/.test(await page.innerText(box)) && !/crash/.test(await page.innerText(box)), 'one sentence: ' + (await page.innerText(box)).replace(/\n/g, ' ')); await shot('card');
await click(box + ' .skMore'); ok(/\+2 damage if they crash/.test(await page.innerText(box)), 'MORE has the rules'); await shot('more'); await click('#pfOv .pfX');
await ev(() => { const C = window.__capsule; C.state.ap = 1; C.select(C.state.units.find((u) => u.type === 'enforcer' && u.team === 'player').id); }); await page.waitForTimeout(200);
await click('#btnEnd'); ok(/AGAIN/.test(await page.textContent('#btnEnd')) && await ev(() => window.__capsule.state.turn) === 'player', '1 AP left and somebody can walk: it asks again');
await click('#btnEnd'); ok(await until(() => window.__capsule.state.turn === 'enemy' || window.__capsule.state.turnNumber > 1, 4000), 'the second press ends the turn');
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|net::/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3)); await browser.close();
