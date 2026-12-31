// v2.257 Orphan Man's cover: the warning before a hit and run, OUT OF COVER, half a block in 3v3, the card text.
// node tools/e2e-orphancover.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/cover-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 40000), txt = (s) => ev((q) => (document.querySelector(q) || {}).textContent || '', s);
await page.goto(BASE + (process.env.ART === 'classic' ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);
console.log('version', await ev(() => window.__capsule.version));
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 3; c.profile.setCommander('orphan'); c.profile.setTeamFor(3, ['rio', 'flameDragon']); });
await click('#btnStart'); await until(() => window.__capsule.started); await wait(2200);
await ev(() => { const c = window.__capsule, s = c.state, T = (t) => s.units.filter((q) => q.team === t && q.type !== 'symbol'); s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9;
  const om = s.units.find((q) => q.team === 'player' && q.type === 'symbol'), d = window.__d = s.units.find((q) => q.id === 'player-flameDragon'), r = s.units.find((q) => q.id === 'player-rio'), [f, ...rest] = T('enemy'); window.__f = f; window.__om = om; Object.assign(om, { x: 1, z: 7, home: { x: 1, z: 7 } });
  Object.assign(d, { x: 3, z: 5 }); Object.assign(r, { x: 0, z: 6 }); Object.assign(f, { x: 3, z: 4, hp: 300, maxHp: 300 }); rest.forEach((q, i) => Object.assign(q, { x: 7 - i, z: 0 }));
  window.__pops = []; const o = c.fx.text; c.fx.text = function (t, ...a) { window.__pops.push(String(t)); return o.call(this, t, ...a); };
  c.syncViews(); for (const [id, v] of c.views) { const q = s.units.find((u) => u.id === id); if (q) v.root.position.copy(c.world(q.x, q.z)); } c.refresh(); });
await ev(() => window.__capsule.select(window.__d.id)); await wait(400); await ev(() => window.__capsule.tapTile(3, 6)); await wait(400); ok(!/cover them/.test(await txt('#hint')), 'before the attack no warning: ' + await txt('#hint')); await ev(() => window.__capsule.select(null)).catch(() => {});
await ev(() => { window.__capsule.timing.aim = 'green'; window.__capsule.attack(window.__d.id, window.__f.id); }); await wait(400); await free(); await wait(300);
await ev(() => window.__capsule.select(window.__d.id)); await wait(500); await ev(() => window.__capsule.tapTile(3, 6)); await wait(400); ok(/Hit and walk/.test(await txt('#hint')), 'warned: ' + await txt('#hint')); await shot('1warn');
await ev(() => window.__capsule.tapTile(3, 6)); await wait(300); await free(); ok(await ev(() => window.__d.z === 6 && window.__d.ran && window.__pops.includes('OUT OF COVER')), 'OUT OF COVER as they walk'); await shot('2out');
const hit = async (ran) => ev((q) => { const c = window.__capsule, d = window.__d; d.ran = q; d.hp = d.maxHp; const f = window.__f; f.x = 3; f.z = 5; delete f.acted; delete f.attackedAt; window.__pops.length = 0; c.state.turn = 'enemy'; c.state.ap = 9; window.__p = 0; const h = window.__om.hp; c.playAction({ type: 'attack', attackerId: f.id, defenderId: d.id }).then(() => { c.state.turn = 'player'; c.refresh(); window.__r = { lost: d.maxHp - d.hp, om: h - window.__om.hp, pops: window.__pops.join('|') }; window.__p = 1; }); }, ran);
await hit(true); await until(() => window.__p); const A = await ev(() => window.__r); ok(A.om === 0 && !/BLOCKED/.test(A.pops), 'hit and run: nobody steps in ' + JSON.stringify(A)); await free();
await hit(false); await wait(700); await shot('3half'); await until(() => window.__p); const B = await ev(() => window.__r); ok(B.om > 0 && B.lost > 0 && /HALF BLOCKED/.test(B.pops), 'covered: half of it ' + JSON.stringify(B));
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
