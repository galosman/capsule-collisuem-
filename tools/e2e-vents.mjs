// v2.256: maps that shift. Vents glow, blow as a wall of steam, push people off, clear again; both boards, chip, log, reload.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-vents.mjs 390 844 portrait   ART=classic   MAP=quickSteam   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], quick = process.env.MAP === 'quickSteam';
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
watch(page, logs, { pathPreview: true, closeCam: !!process.env.CLOSE }); if (!process.env.URL) await installRoutes(page, ROOT);
if (quick) await page.addInitScript(() => { const r = Math.random; Math.random = () => (window.__capsuleReady ? r() : 0.4); });   // the board is dealt as the page loads: number 4
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : ''), { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 60000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(80); } return false; };
const calm = () => { const c = window.__capsule; return c.started && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; };
await until(() => window.__capsuleReady);
if (quick) { await ev(() => document.querySelector('#segWin [data-v="quick"]').click()); await ev(() => document.getElementById('btnStart').click()); }
else { ok(await ev(() => !!document.querySelector('#segMap [data-v="steamHall"]')), 'STEAM HALL is in the map list'); await ev(() => document.querySelector('#segMap [data-v="steamHall"]').click()); await ev(() => document.getElementById('btnStart').click()); }
ok(await until(calm), 'fight started on ' + (await ev(() => window.__capsule.state.map)));
const S = () => ev(() => ({ ...window.__capsule.vents(), round: window.__capsule.state.turnNumber, text: document.getElementById('goalChip').textContent, steam2: window.__capsule.state.board.flat().filter((t) => t === 'Steam').length }));
const still = () => ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'enemy') u.frozen = { by: 'none' }; });
const end = async () => { const n = (await S()).round; await still(); await ev(() => document.getElementById('btnEnd').click()); await page.waitForTimeout(150); if (await ev(calm)) await ev(() => document.getElementById('btnEnd').click()); await until((k) => { const c = window.__capsule; return c.state.turnNumber > k && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; }, 90000, n); await page.waitForTimeout(process.env.CLOSE ? 2600 : 700); };
const shot = (n) => page.screenshot({ path: SCRATCH + '/vents-' + tag + '-' + n + '.png' });
let s = await S(); ok(s.parts === 1 && /STEAM VENTS/.test(s.text), 'round 1: only the grates, ' + s.text); await shot(1);
await end(); s = await S(); ok(s.warn === s.next.length && s.warn > 0 && /STEAM NEXT TURN/.test(s.text), 'round 2: ' + s.warn + ' vents glow, ' + s.text); await shot(2);
// walk onto one: the first tap warns
const id = await ev(() => { const C = window.__capsule, s = C.state, u = s.units.find((q) => q.team === 'player' && q.type !== 'symbol' && q.alive && (window.__two = 1)), t = s.vents.next[0], k = s.vents.next[1]; void k; u.x = t.x; u.z = t.z; C.refresh(); return u.id; });
const hp = await ev((q) => window.__capsule.state.units.find((u) => u.id === q).hp, id);
await end(); s = await S(); ok(s.steam === s.up.length && s.steam2 === s.steam && s.steam > 0, 'round 3: ' + s.steam + ' tiles of steam, ' + s.text);
const u = await ev((q) => { const C = window.__capsule, u = C.state.units.find((k) => k.id === q), v = C.views.get(q); const n = (C.state.board.length - 1) / 2; return { hp: u.hp, t: C.state.board[u.z][u.x], dx: Math.abs(v.root.position.x - (u.x - n) * 1.35) }; }, id);
ok(u.t !== 'Steam' && hp - u.hp >= 10 && u.dx < 1, 'whoever stood there was pushed off'); await shot(3);
const log = await ev(() => JSON.stringify(window.__capsule.logRows())); ok(/vents blow/.test(log) && /off the vent for 10/.test(log), 'written in the battle log');
await page.reload({ waitUntil: 'load' }); await until(() => window.__capsuleReady); await page.waitForTimeout(500);
if (await ev(() => !!document.querySelector('#resumeCard button'))) { await ev(() => document.querySelector('#resumeCard button').click()); await until(calm); await page.waitForTimeout(500); const r = await S(); ok(r.steam === s.steam && r.round === s.round, 'after a reload the steam still stands'); } else ok(false, 'resume card');
await ev(() => { for (const u of window.__capsule.state.units) if (u.team === 'player' && u.alive) u.hp = u.maxHp; });   // or three beaten up people lose before round 4
await end(); s = await S(); ok(!s.steam2 && s.warn > 0 && !s.steam, 'round ' + s.round + ': clear again, the other vents glow ' + [s.steam2, s.warn, s.steam, await ev(() => window.__capsule.state.winner)]); await shot(4);
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 2).join('|')); await browser.close();
