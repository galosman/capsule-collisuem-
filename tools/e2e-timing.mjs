// v2.157: ⚙ Timing Standard / Relaxed / Auto for timed shots and parries, and the sign on boss attacks nobody can parry.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-timing.mjs 390 844 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
watch(page, logs, {}); if (!process.env.URL) await installRoutes(page, ROOT);
await page.addInitScript(() => { if (!localStorage.getItem('capsule.profile.v1')) localStorage.setItem('capsule.profile.v1', JSON.stringify({ team: ['briarbow', 'tidewarden', 'pyroclast', 'valkyrie', 'ironKnight'], commander: 'phattra' })); });
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : ''), { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 25000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(40); } return false; };
const calm = () => { const c = window.__capsule; return c.started && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; }, click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/time-${tag}-${n}.png` });
await until(() => window.__capsuleReady); await click('#btnStart'); await until(calm);
// `a` (yours) next to a sturdy enemy, full AP, nobody used up
const stage = (a) => ev((a) => { const C = window.__capsule, s = C.state; s.ap = 8; for (const u of s.units) { delete u.acted; delete u.attackedAt; if (u.type !== 'symbol') u.hp = u.maxHp; } for (let z = 2; z < 6; z++) for (let x = 1; x < 7; x++) s.board[z][x] = 'Plains';
  const me = s.units.find((u) => u.type === a && u.team === 'player'), foe = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol'); s.units.forEach((u, i) => { if (u !== me && u !== foe && u.x > 0 && u.x < 7 && u.z > 1 && u.z < 6) { u.alive = false; } });
  me.x = 3; me.z = 4; foe.x = 3; foe.z = 3; C.refresh(); return [me.id, foe.id]; }, a);
const mode = async (v) => { for (let i = 0; i < 4 && await page.textContent('#setTime') !== v; i++) await click('#setTime'); };
const attack = async (a, wait) => { const [m, f] = await stage(a); const before = await ev(() => window.__capsule.logText()); await ev(([m, f]) => { window.__capsule.attack(m, f); }, [m, f]); if (wait) await wait(); await until(calm, 9000); await page.waitForTimeout(200); return ev(() => window.__capsule.logText().slice(-240)); };
await click('#btnGear'); await page.waitForTimeout(200); ok(await page.textContent('#setTime') === 'STANDARD', 'Standard is the default'); await shot('settings');
// Relaxed: a wider green zone and the "!" exactly when a tap counts
let std = null, z = null; await attack('briarbow', async () => { await until(() => document.querySelector('#tmOv .aim')); std = await ev(() => { const g = document.querySelector('#tmOv .green'); return parseFloat(g.style.width); }); ok(!(await page.$('#tmOv .cue')), 'no "!" on Standard'); });
await mode('RELAXED'); ok(await ev(() => JSON.parse(localStorage.getItem('capsule.settings.v2')).timing) === 'relaxed', 'saved');
const log1 = await attack('briarbow', async () => { await until(() => document.querySelector('#tmOv .aim')); z = await ev(() => parseFloat(document.querySelector('#tmOv .green').style.width)); await until(() => document.querySelector('#tmOv .cue.on'), 2000); await ev(() => document.getElementById('tmOv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await page.waitForTimeout(60); ok(/CRITICAL|BULLSEYE/.test(await page.textContent('#tmOv .res')), 'tap after the "!": ' + await page.textContent('#tmOv .res')); });
ok(z > std + 12, 'the green part is wider: ' + std + '% to ' + z + '%');
// Auto: no prompt, always the good hit, enemy turn: parried without a tap
await mode('AUTO'); let seen = false; await attack('briarbow', async () => { for (let i = 0; i < 12; i++) { seen = seen || await ev(() => document.body.classList.contains('tmOn')); await page.waitForTimeout(60); } });
ok(!seen, 'Auto opens no prompt');
const [me, foe] = await stage('tidewarden'); await ev(() => { window.__capsule.state.turn = 'enemy'; }); const evs = await ev(async ([m, f]) => { const C = window.__capsule; await C.playAction({ type: 'attack', attackerId: f, defenderId: m }); C.state.turn = 'player'; return { used: C.state.units.find((u) => u.id === m).parryUsed, on: document.body.classList.contains('tmOn') }; }, [me, foe]);
ok(evs.used === 1 && !evs.on, 'Auto parries by itself: ' + JSON.stringify(evs));
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 2).join('|')); await browser.close();
