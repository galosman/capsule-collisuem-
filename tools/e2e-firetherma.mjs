// v2.195 fire Therma, glasses off: Edit Team with and without ?dev, her fire glow, Flame Burst on three people, Meltdown.
// Usage: SCRATCH=/tmp/x node tools/e2e-firetherma.mjs 390 844 tag   (URL env for the live site without a query, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/fire-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const base = process.env.URL || 'http://game.test/index.html', art = process.env.ART ? 'art=' + process.env.ART : '';
const open = async (q) => { await page.goto(base + (q || art ? '?' + [q, art].filter(Boolean).join('&') : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); };
const inTeam = () => ev(() => /Glasses Off/.test([...document.querySelectorAll('#team .tname, #team [data-type]')].map((e) => e.textContent + (e.dataset.type || '')).join(' ')) || !!document.querySelector('#team [data-type=thermaFire]') || /THERMA, GLASSES OFF/i.test(document.querySelector('#team').textContent));
await open(''); console.log('version', await ev(() => window.__capsule.version || document.querySelector('meta[name=game-version]').content));
await click('#btnTeam'); await wait(900); ok(!(await inTeam()), 'a regular player never sees her');
await open('dev'); await click('#btnTeam'); await wait(900); ok(await inTeam(), 'testers have her in Edit Team');
await page.fill('#teamSearch', 'glasses'); await wait(500); await shot('1-team');
await ev(() => { window.__capsule.profile.setTeam(['thermaFire', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem']); }); await click('#btnTeamBack'); await wait(300);
await ev(() => { window.__capsule.profile.setTeam(['thermaFire', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem']); });
await open('dev');   // her drawings are loaded at the start for whoever is on the team
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(() => window.__capsule.started); await until(() => (window.__capsule.spriteLoadsLeft ? window.__capsule.spriteLoadsLeft() === 0 : true), null, 15000); await wait(3000);
const id = await ev(() => {
  const c = window.__capsule, s = c.state, t = s.units.find((u) => u.type === 'thermaFire'); if (!t) return null;
  for (const r of s.board) r.fill('Plains');
  const foes = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol').slice(0, 3); t.x = 3; t.z = 4; for (const u of s.units) if (u !== t && !foes.includes(u) && u.type !== 'symbol' && u.x >= 1 && u.x <= 5 && u.z >= 2 && u.z <= 5) { u.x = 7; u.z = 7 - s.units.indexOf(u) % 5; c.views.get(u.id).root.position.copy(c.world(u.x, u.z)); }
  foes.forEach((f, i) => { f.x = 2 + i; f.z = 3; f.hp = f.maxHp; });
  for (const u of [t, ...foes]) { c.views.get(u.id).root.position.copy(c.world(u.x, u.z)); }
  s.ult.player.meter = 200; s.ap = 6; c.refresh(); c.select(t.id); return t.id;
}); ok(!!id, 'she is in the fight'); if (process.env.ART !== 'classic') ok(await ev((k) => { const i = window.__capsule.views.get(k).ink; return !!(i && i.seq('charge') && i.seq('ko') && i.has('flame') && i.entry.loops.walk.tex.length === 4); }, id), 'in her own drawings'); await wait(1800); await shot('2-board');
ok(await ev(() => /Flame Burst/i.test(document.querySelector('#btnAbility').textContent + document.querySelector('#btnAbility').title) || !document.querySelector('#btnAbility').disabled), 'Flame Burst ready');
await click('#btnAbility'); await wait(1200); const p = await ev(() => window.__capsule.screenOf(3, 3)); await page.touchscreen.tap(p.x, p.y); await wait(700); console.log(await page.textContent('#preview')); await shot('3-aim');
const hp0 = await ev((k) => window.__capsule.state.units.find((u) => u.id === k).hp, id);
await click('#btnAbility'); ok(await until((k) => window.__capsule.state.units.filter((u) => u.team === 'enemy' && (u.burn || !u.alive)).length >= 3, id, 8000), 'three people hit and burning');
for (let i = 0; i < 6; i++) { await wait(180); await shot('4-burst' + i); }
await until(() => !window.__capsule.busy); await wait(500); ok(await ev(([k, a]) => window.__capsule.state.units.find((u) => u.id === k).hp === a - 6, [id, hp0]), 'it costs her 6 health'); await shot('5-after');
await click('#ultBtn'); await wait(500); await ev(() => { const b = [...document.querySelectorAll('#ultPanel [data-k], #ultPanel [data-key], #ultPanel button')].find((x) => /meltdown/i.test(x.textContent)); if (b) b.click(); }); await wait(500); ok(/meltdown/i.test(await page.textContent('#ultPanel')), 'Meltdown in the ULT list'); await shot('6-ult');
ok(await ev(() => document.querySelector('#ultUse').disabled), 'first pick a side'); await ev(() => { const s = window.__capsule.state, c = window.__capsule; s.units.filter((u) => u.team === 'enemy' && u.burn).forEach((f, i) => { f.x = 2 + i; f.z = i === 1 ? 0 : 1; f.hp = f.maxHp; f.alive = true; c.views.get(f.id).root.position.copy(c.world(f.x, f.z)); }); }); await wait(900);
const q = await ev(() => window.__capsule.screenOf(3, 2)); await page.touchscreen.tap(q.x, q.y); await wait(500); await shot('6b-aim'); ok(/in the fire/i.test(await page.textContent('#ultPanel')), 'the panel says who gets caught');
await click('#ultUse'); if (process.env.ART !== 'classic') ok(await until((k) => window.__capsule.views.get(k).ink.state === 'flame', id, 12000), 'the stream pours out of her hands');
const n0 = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy' && u.hp < u.maxHp).length); ok(n0 >= 3, 'three people caught, up to four tiles away'); for (let i = 0; i < 7; i++) { await shot('7-jet' + i); await wait(60); }
if (process.env.ART !== 'classic') ok(await until((k) => window.__capsule.views.get(k).ink.state === 'cool', id, 15000), 'then the fire dies down');
await until(() => !window.__capsule.busy, null, 20000); await wait(600); await shot('8-end'); ok(await ev(() => (window.__capsule.state.zones || []).some((z) => z.id === 'meltdown' && z.tiles.length >= 7)), 'the ground keeps burning');
if (process.env.ART !== 'classic') ok(await until((k) => window.__capsule.views.get(k).ink.state === 'idle', id, 8000), 'and she is ready again');
const bad = logs.filter((l) => /error/i.test(String(l)) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | ')); await browser.close();
