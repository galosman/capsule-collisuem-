// v2.156: the attack preview shows health after the hit, AP left and a skull on a sure KO (forecast.js).
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-forecast.mjs 390 844 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
await page.addInitScript(() => { if (!localStorage.getItem('capsule.profile.v1')) localStorage.setItem('capsule.profile.v1', JSON.stringify({ team: ['flameDragon', 'forestGolem', 'pyroclast', 'briarbow', 'ironKnight'] })); });
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : ''), { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 25000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(100); } return false; };
const calm = () => { const c = window.__capsule; return c.started && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; };
await until(() => window.__capsuleReady); await ev(() => document.getElementById('btnStart').click()); await until(calm);
// a small scene in the middle of the board: dragon, golem and pyroclast against three enemies
await ev(() => { const C = window.__capsule, s = C.state, at = (t, team, x, z, hp) => { const u = s.units.find((q) => q.type === t && q.team === team); u.x = x; u.z = z; if (hp) u.hp = hp; C.views.get(u.id).root.position.copy(C.world(x, z)); C.views.get(u.id).frac = u.hp / u.maxHp; C.views.get(u.id).dirty = true; };
  for (let z = 2; z < 6; z++) for (let x = 1; x < 7; x++) s.board[z][x] = 'Plains'; const foes = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol').map((u) => u.type);
  at('flameDragon', 'player', 3, 4, 40); at('forestGolem', 'player', 2, 4); at('pyroclast', 'player', 4, 5); at(foes[0], 'enemy', 3, 3); at(foes[1], 'enemy', 4, 3, 9); at(foes[2], 'enemy', 2, 3); s.ap = 6; window.__f = foes; C.refresh(); });
const id = (t, team) => ev(([t, team]) => window.__capsule.state.units.find((u) => u.type === t && u.team === team).id, [t, team]);
const tap = async (u) => { await until(() => !window.__capsule.cam.go, 5000); await page.waitForTimeout(900); const r = await ev((q) => { const C = window.__capsule, a = C.state.units.find((e) => e.id === q); return C.screenOf(a.x, a.z, 0.3); }, u); await page.touchscreen.tap(r.x, r.y); await until(() => !document.getElementById('preview').classList.contains('hidden'), 3000); await page.waitForTimeout(500); };
const foes = await ev(() => window.__f), txt = () => page.textContent('#preview'), shot = (n) => page.screenshot({ path: `${SCRATCH}/fore-${tag}-${n}.png` }), fore = () => ev(() => [...window.__capsule.views.values()].filter((v) => v.fore).map((v) => [v.id, v.fore.to, v.fore.ko]));
const dragon = await id('flameDragon', 'player'), a = await id(foes[0], 'enemy'), b = await id(foes[1], 'enemy');
await ev((q) => window.__capsule.select(q), dragon); await tap(a); let t = await txt(); console.log(t);
ok(/\d+–\d+ damage · \d+ → \d+ HP · 4 AP left/.test(t), 'numbers first'); const f1 = await fore(), said = Number(/→ (\d+) HP/.exec(t)[1]);
ok(f1.some((e) => e[0] === a && !e[2]), 'the bar shows what goes'); await shot('hit');
await tap(b); t = await txt(); console.log(t); ok(/^KO /.test(t) && (await fore()).some((e) => e[0] === b && e[2]), 'a sure KO: skull'); await shot('ko');
await ev((q) => { window.__capsule.select(null); window.__capsule.select(q); }, await id('forestGolem', 'player')); await ev(() => document.getElementById('btnAbility').click()); await page.waitForTimeout(300);
t = await txt(); console.log(t); ok(/Dragon 40 → 55 · 4 AP left/.test(t) && (await fore()).some((e) => e[0] === dragon), 'a heal shows green ' + JSON.stringify([dragon, await fore()])); await shot('heal');
await ev(() => document.getElementById('btnAbility').click()); await until(() => ![...window.__capsule.views.values()].some((v) => v.fore), 4000);
ok(!(await fore()).length, 'gone after the action ' + JSON.stringify(await fore()));
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 2).join('|')); await browser.close();
