// v2.204 Lucien the area healer: Edit Team, her drawings on the board, Shared Canvas by touch, the CPU's turn, no errors.
// node tools/e2e-artnurse.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/artnurse-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);   // a regular player, no ?dev
console.log('version', await ev(() => window.__capsule.version));
ok(await ev(() => window.__capsule.profile.isUnlocked('lucienHealer')), 'open to a regular player');
await click('#btnTeam'); await wait(700); const tile = await ev(() => { const t = [...document.querySelectorAll('.mtile')].find((q) => /Lucien/.test(q.textContent)); if (!t) return null; t.scrollIntoView({ block: 'center' }); return t.textContent; });
ok(tile && /Shared Canvas/.test(tile), 'in Edit Team with her skill'); await wait(700); await shot('team'); await page.keyboard.press('Escape'); await wait(300);
await ev(() => window.__capsule.profile.setTeam(['lucienHealer', 'flameDragon', 'ironKnight', 'forestGolem', 'seaSerpent'])); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800);   // her drawings load once she is on a team
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; });
await click('#btnStart'); await until(() => window.__capsule.started); await wait(2500);
await ev(() => { const c = window.__capsule, s = c.state, by = (t) => s.units.find((u) => u.team === 'player' && u.type === t); s.board = s.board.map((r) => r.map(() => 'Plains'));
  const at = { lucienHealer: [3, 6], flameDragon: [3, 4], ironKnight: [4, 4], forestGolem: [4, 3], seaSerpent: [0, 5] }; for (const [t, [x, z]] of Object.entries(at)) Object.assign(by(t), { x, z }); for (const t of ['flameDragon', 'ironKnight', 'forestGolem']) by(t).hp -= 40;
  s.ap = 9; c.syncViews(); window.__u = by('lucienHealer'); window.__v = c.views.get(window.__u.id); c.select(window.__u.id); });
if (!classic) ok(await until(() => window.__v.ink && ['walk', 'attack', 'hit', 'ko', 'skill'].every((k) => window.__v.ink.has(k)), null, 40000), 'all her drawings are there'); await wait(1300); await shot('stand');
const hp = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player').map((u) => u.hp).reduce((a, b) => a + b));
await click('#btnAbility'); await wait(1500); await shot('aim');
const pt = await ev(() => window.__capsule.screenOf(4, 4)); await (w < 1000 ? page.touchscreen.tap(pt.x, pt.y) : page.mouse.click(pt.x, pt.y)); await wait(900); await shot('picked');
const pv = await ev(() => document.querySelector('#preview').textContent); ok(/Shared Canvas/.test(pv) && (pv.match(/→/g) || []).length === 3, 'preview: ' + pv.slice(0, 160));
void click('#btnAbility'); if (!classic) ok(await until(() => window.__v.ink.state === 'skill', null, 8000), 'the book fills with light'); await wait(300); await shot('cast'); await wait(classic ? 500 : 900); await shot('heal');
await until(() => !window.__capsule.busy, null, 20000); const hp2 = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player').map((u) => u.hp).reduce((a, b) => a + b)); ok(hp2 - hp === 54, 'three people healed 18 each: ' + (hp2 - hp));
ok(await ev(() => /USED/.test(document.querySelector('#btnAbility').textContent)), 'once per turn'); ok(await ev(() => window.__capsule.logRows('all').some((r) => /shares a drawing/.test(JSON.stringify(r)))), 'in the battle log');
const foe = await ev(() => { const c = window.__capsule, f = c.state.units.find((u) => u.team === 'enemy' && u.type !== 'symbol'); for (const u of c.state.units) if (u !== f && u.x === 3 && u.z === 5) u.x = 7; f.x = 5; f.z = 6; c.syncViews(); return f.id; });
void ev((b) => { void window.__capsule.attack(window.__u.id, b); }, foe); if (!classic) { ok(await until(() => window.__v.ink.state === 'attack' && window.__v.ink.li >= 2, null, 12000), 'the book blow'); await shot('attack'); } await until(() => !window.__capsule.busy, null, 20000);
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
