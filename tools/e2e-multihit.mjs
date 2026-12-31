// v2.205 double / triple hits and Therma talking to herself when nobody else is left.
// Usage: SCRATCH=/tmp/x node tools/e2e-multihit.mjs 390 844 tag   (URL env without a query for the live site, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/mh-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev' + (process.env.ART ? '&art=' + process.env.ART : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await ev(() => { const c = window.__capsule; c.profile.setTeam(['shadowFiend', 'kaelYoung', 'bountyHunter', 'thermaMoods']); });
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(() => window.__capsule.started); await wait(3500);
const team = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player').map((u) => u.type)); console.log(team.join(' '));
// Somebody of yours next to (or in range of) an enemy with plenty of health.
const face = (type) => ev((ty) => { const c = window.__capsule, s = c.state, a = s.units.find((u) => u.team === 'player' && u.type === ty), all = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol' && u.alive), d = all.find((u) => u.type === 'seaSerpent') || all[0];
  const free = (x, z) => s.board[z] && s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u !== d && u.x === x && u.z === z); let at = null; for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, 1], [1, 1], [-1, 1]]) if (!at && free(a.x + dx, a.z + dz)) at = [a.x + dx, a.z + dz];
  if (!at) return null; const q = c.views.get(a.id).root.position, v = c.views.get(d.id), T = 1.35; [d.x, d.z] = at; const p0 = q.clone(); v.root.position.set(p0.x + (d.x - a.x) * T, v.root.position.y, p0.z + (d.z - a.z) * T); d.hp = d.maxHp = 300; d.status = {}; s.ap = 6; c.select(a.id); return { a: a.id, d: d.id }; }, type);
const tapUnit = async (q) => { const p = await ev((k) => { const u = window.__capsule.state.units.find((x) => x.id === k); return window.__capsule.screenOf(u.x, u.z); }, q); await page.touchscreen.tap(p.x, p.y); };
for (const [type, n, word] of [['shadowFiend', 2, 'DOUBLE HIT'], ['kaelYoung', 3, 'TRIPLE HIT']]) {
  const f = await face(type); ok(f, type + ' has an enemy next to them'); await wait(900); for (let i = 0; i < 3 && !(await page.textContent('#preview')).includes(word); i++) { await ev((k) => window.__capsule.select(k), f.a); await wait(900); await tapUnit(f.d); await wait(700); }
  const pv = await page.textContent('#preview'), btn = await page.textContent('#btnAttack'); console.log(pv, '|', btn); ok(pv.includes(word) && btn.includes('×' + n), 'the preview says ' + word); await shot('1-' + type + '-preview');
  const t0 = Date.now(); await click('#btnAttack'); for (let i = 0; i < 4; i++) { await wait(350); await shot('2-' + type + '-' + i); } ok(await until(() => !window.__capsule.busy), 'the attack plays through'); console.log('ms', Date.now() - t0);
  const r = await ev(([a]) => { const c = window.__capsule, u = c.state.units.find((q) => q.id === a), v = c.views.get(a), rows = JSON.stringify(c.logRows()); const p = c.screenOf(u.x, u.z), s = v.root.position; return { rows: rows.slice(-600), x: s.x, z: s.z, p }; }, [f.a]); ok(new RegExp('hits .* ' + n + ' times for \\d+').test(r.rows), 'one line in the log');
}
// Alone: everybody else falls, Therma talks to herself.
const id = await ev(() => { const c = window.__capsule, s = c.state, t = s.units.find((u) => u.type === 'thermaMoods'); for (const u of s.units) if (u !== t && u.type !== 'symbol') { if (u.team === 'player') { u.alive = false; u.hp = 0; c.views.get(u.id).root.visible = false; } } s.ap = 6; c.select(t.id); return t.id; });
await wait(900); await click('#btnAbility'); await wait(1000);
if (!await ev(() => document.querySelector('#preview [data-how]'))) { await tapUnit(id); await wait(500); }
ok(await ev(() => document.querySelectorAll('#preview [data-how]').length === 2), 'two buttons: fire up / calm down'); console.log(await page.textContent('#preview'), '|', await page.textContent('#hint'), '|', await page.textContent('#btnAbility')); await shot('3-self-fire');
ok(await ev(() => [...document.querySelectorAll('#preview [data-how]')].every((b) => b.getBoundingClientRect().height >= 44)), 'big enough for a thumb');
const b = await page.locator('#preview [data-how=calm]').boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(500); ok(/−25%/.test(await page.textContent('#preview')) && /CALM/.test(await page.textContent('#btnAbility')), 'switched to calm by its button'); await shot('4-self-calm');
if (h > w) { await tapUnit(id); await wait(400); ok(!await ev(() => window.__capsule.aiming), 'a tap on her = out of it'); await click('#btnAbility'); await wait(700); if (!await ev(() => document.querySelector('#preview [data-how]'))) { await tapUnit(id); await wait(500); } await click('#preview [data-how=calm]'); await wait(300); }
await click('#btnAbility'); ok(await until((k) => { const u = window.__capsule.state.units.find((q) => q.id === k); return u.status && u.status.still && u.status.still.n === 1 && u.mood === -1; }, id), 'she calms down, her meter moves toward ice'); await wait(400); await shot('5-steady'); await until(() => !window.__capsule.busy);
const bad = logs.filter((l) => /error/i.test(String(l)) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | ')); await browser.close();
