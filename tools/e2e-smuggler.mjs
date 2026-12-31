// The smuggler (rough version): strings, TIED UP, Art Cleanse in the window, he breaks loose, somebody goes down and gets healed back up.
// Usage: node tools/e2e-smuggler.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/smug-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => { const e = document.querySelector(s); if (e) e.click(); }, sel);
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url()); });
const free = () => until(() => { const c = window.__capsule; return c.state.turn === 'player' && !c.busy; }, null, 90000);
const chip = () => ev(() => document.getElementById('goalChip').textContent);
const place = (list) => ev((l) => { const c = window.__capsule; for (const [type, x, z, more] of l) { const u = c.state.units.find((q) => q.type === type); Object.assign(u, { x, z }, more || {}); if (more && more.hp) delete u.acted; } c.syncViews(); c.refresh(); }, list);
// use somebody's skill the way a person does: pick them, the gold button, tap the target, confirm
const skill = async (type, spot) => {
  await ev((t) => { const c = window.__capsule, u = c.state.units.find((q) => q.type === t); delete u.acted; c.state.ap = 9; c.select(u.id); }, type); await wait(700); await click('#btnAbility'); await wait(1600);
  if (spot) { const p = await ev(([x, z]) => window.__capsule.screenOf(x, z), spot); if (h > 500) await page.touchscreen.tap(p.x, p.y); await wait(500); const got = await ev(() => document.getElementById('preview').innerText); console.log('  preview:', got.replace(/\n/g, ' ')); }
};
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await until(() => !!window.__capsule, null, 40000); await wait(700); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(300); ok(await page.isVisible('#btnSmugFight'), 'JUST THE FIGHT'); await click('#btnSmugFight');
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'facboss'), 'the fight'); await wait(3500); await shot('start'); ok(/0 \/ 3/.test(await chip()), 'chip: ' + await chip());

const U = (type) => ev((t) => { const u = window.__capsule.state.units.find((q) => q.type === t); return { ...u }; }, type), G = () => ev(() => ({ ...window.__capsule.state.goal, strings: (window.__capsule.state.strings || []).length, winner: window.__capsule.state.winner }));
// the plain fight without his helpers, everybody where the test needs them
await ev(() => { const c = window.__capsule; for (const u of c.state.units) if (['smGuard', 'smRunner'].includes(u.type)) u.alive = false; delete c.state.goal.waves; });
await place([['smBoss', 4, 4], ['huntGuard', 4, 6], ['roadSera', 5, 6], ['roadLucien', 5, 7]]); await ev(() => { window.__capsule.syncViews(); window.__capsule.refresh(); }); await wait(500);
const targets = (type) => ev(async (t) => { const R = await import(new URL('src/rules.js', location.href).href), c = window.__capsule, u = c.state.units.find((q) => q.type === t); delete u.acted; c.state.ap = 9; return R.abilityTargets(c.state, u); }, type);
const rope = async () => { const b = await U('smBoss'), t = (await targets('huntGuard')).find((q) => q.unitId === b.id); await ev((a) => window.__capsule.playAction(a, 'player'), { type: 'ability', unitId: (await U('huntGuard')).id, x: t.x, z: t.z, how: t.how }); await wait(400); };
if (tag.startsWith('portrait')) { await skill('huntGuard', [4, 4]); ok(/string 1 of 3/i.test(await ev(() => document.getElementById('preview').innerText)), 'the preview counts the strings'); await shot('aim'); await click('#btnAbility'); await wait(3200); } else await rope();
ok(await until(() => (window.__capsule.state.strings || []).length === 1), 'the first string'); await rope(); await wait(500); ok(/2 \/ 3/.test(await chip()), 'chip: ' + await chip()); await shot('two');
await rope(); await wait(500); ok((await G()).bound === 2 && /ART CLEANSE NOW/.test(await chip()), 'tied up: ' + await chip()); await wait(500); await shot('tied');
const hp = (await U('smBoss')).hp; await ev(async (id) => { const b = window.__capsule.state.units.find((q) => q.type === 'smBoss'); await window.__capsule.playAction({ type: 'ability', unitId: id, x: b.x, z: b.z }, 'player'); }, (await U('roadSera')).id); await wait(700);
ok((await U('smBoss')).hp === Math.round(hp * 0.7) && /HIT HIM/.test(await chip()), 'Art Cleanse: ' + hp + ' to ' + (await U('smBoss')).hp + ', ' + await chip()); await shot('cleansed');
const end = async () => { await ev(() => window.__capsule.endTurn()); }; await end(); await wait(600); ok(await free(), 'he does nothing on his turn'); ok((await G()).bound === 1, 'one turn left'); await end(); await wait(900); await shot('loose'); ok(await until(() => window.__capsule.state.goal.bound == null, null, 9000) && !(await G()).strings, 'he breaks loose'); ok(await free(), 'my turn again');
// Kwame goes down
await place([['huntGuard', 4, 5, { hp: 1 }], ['roadLucien', 7, 8]]); await ev(() => window.__capsule.syncViews()); await ev(async () => { const c = window.__capsule, u = (t) => c.state.units.find((q) => q.type === t), b = u('smBoss'), k = u('huntGuard'); b.x = 4; b.z = 4; k.x = 4; k.z = 5; c.syncViews(); c.state.turn = 'enemy'; c.state.ap = 9; delete b.acted; await c.playAction({ type: 'attack', attackerId: b.id, defenderId: k.id }, 'enemy'); c.state.turn = 'player'; c.refresh(); }); await wait(1200);
let k = await U('huntGuard'); ok(!k.alive && k.down > 0 && await ev((id) => window.__capsule.views.get(id).root.visible, k.id) && await ev(() => window.__capsule.fallenMarks()) === 1, 'he lies there with the heal mark'); await shot('down');
await place([['roadLucien', k.x + 1, k.z + 1], ['smBoss', 1, 4]]); await ev(() => window.__capsule.syncViews()); if (tag.startsWith('portrait')) { await skill('roadLucien', [k.x, k.z]); await shot('healaim'); await click('#btnAbility'); await wait(1500); } else { await targets('roadLucien'); await ev((a) => window.__capsule.playAction(a, 'player'), { type: 'ability', unitId: (await U('roadLucien')).id, x: k.x, z: k.z }); await wait(800); }
k = await U('huntGuard'); ok(k.alive && k.hp === 20 && await ev(() => window.__capsule.fallenMarks()) === 0, 'Lucien gets him back up: ' + k.hp); await wait(500); await shot('up');
// nobody comes
await ev(async () => { const c = window.__capsule, u = (t) => c.state.units.find((q) => q.type === t), b = u('smBoss'), k = u('huntGuard'); k.hp = 1; b.x = 4; b.z = 4; c.syncViews(); c.state.turn = 'enemy'; c.state.ap = 9; delete b.acted; await c.playAction({ type: 'attack', attackerId: b.id, defenderId: k.id }, 'enemy'); c.state.turn = 'player'; c.refresh(); }); await wait(800); await end();
ok(await until(() => window.__capsule.state.winner || (window.__capsule.state.turn === 'player' && !window.__capsule.busy), null, 60000), 'the turn goes on'); if (!(await G()).winner) { await wait(400); await end(); } ok(await until(() => window.__capsule.state.winner === 'enemy', null, 60000), 'without Kwame it is lost'); ok(await until(() => !document.getElementById('result').classList.contains('hidden'), null, 20000), 'the result screen'); await wait(900); await shot('lost');
ok(!(await ev(() => document.body.innerText.includes('undefined'))), 'no undefined'); ok(!missing.size, 'no missing files ' + [...missing].join()); ok(!logs.filter((l) => /error/i.test(l)).length, 'no errors ' + logs.filter((l) => /error/i.test(l)).slice(0, 4).join(' | '));
await browser.close();
