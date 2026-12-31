// Subs in Ranked (v2.250): the bench on the pre-game page, changing a seat, both benches in all three kinds of fight, the blue zone, a sub
// played by the player and one by the computer, undo, and a reload in the middle. A regular player, no ?dev.
// node tools/e2e-ranksubs.mjs 390 844 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
import fs from 'fs'; fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [+(process.argv[2] || 390), +(process.argv[3] || 844), process.argv[4] || 'portrait'], URL_ = (process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : '');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 1000, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { ranked: true, pregame: true, menuPages: true, subs: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), txt = (s) => page.textContent(s), shot = (n) => page.screenshot({ path: `${SCRATCH}/ranksubs-${tag}-${n}.png` });
const open = () => page.waitForSelector('#prefight:not(.hidden)', { timeout: 20000 }), seats = () => ev(() => [...document.querySelectorAll('.pgBench button span')].map((e) => e.textContent));
const inFight = () => page.waitForFunction(() => window.__capsule.match.mode === 'ranked' && !window.__capsule.state.winner && window.__capsule.started && document.getElementById('menu').classList.contains('hidden') && document.getElementById('prefight').classList.contains('hidden'), null, { timeout: 30000 });
const load = async () => { await page.waitForFunction(() => window.__capsule, null, { timeout: 60000 }); await page.waitForTimeout(600); };
const benches = () => ev(() => { const b = window.__capsule.state.bench || {}; return [(b.player || []).map((u) => u.type), (b.enemy || []).map((u) => u.type)]; });
await page.goto(URL_, { waitUntil: 'load' }); await load(); console.log(await txt('#ver'));
await page.click('#segMode button[data-v=ladder]'); await page.waitForTimeout(400); await page.click('#btnStart'); await open(); await page.waitForTimeout(500);
ok((await seats()).length === 1, '3v3: one seat, filled by itself: ' + await seats()); 
let f = await ev(() => { const b = document.getElementById('pgBody'); return { wide: b.scrollWidth - b.clientWidth, more: b.scrollHeight - b.clientHeight, small: [...document.querySelectorAll('#prefight button')].filter((e) => e.getBoundingClientRect().height < 44).length }; }); ok(f.wide <= 1 && !f.small, 'fits ' + JSON.stringify(f)); await shot('3v3');
await page.locator('.pgBench button').first().click(); await page.waitForSelector('#plPick:not(.hidden)'); await page.waitForTimeout(500); await shot('picker');
ok(await ev(() => { const t = window.__capsule.profile.teamFor(3), l = [...document.querySelectorAll('#plPick button[data-t]')].map((b) => b.dataset.t); return l.length > 10 && !t.some((x) => l.includes(x)) && !l.includes('kira'); }), 'nobody from the squad and no two-slot people to pick');
await page.keyboard.press('Enter').catch(() => {}); if (await ev(() => !document.getElementById('plPick').classList.contains('hidden'))) await page.locator('#plPick button[data-t=ezra]').click(); await page.waitForTimeout(400);
if (!/Ezra/.test(await txt('.pgBench'))) { await page.locator('.pgBench button').first().click(); await page.locator('#plPick button[data-t=ezra]').click(); await page.waitForTimeout(300); }
ok((await seats())[0] === 'Ezra' && await ev(() => !document.getElementById('prefight').classList.contains('hidden')), 'Ezra sits on the bench, still on the page');
await page.click('#pgGo'); await inFight(); let b = await benches(); ok(b[0].join() === 'ezra' && b[1].length === 1 && await ev(() => !window.__capsule.placing()), 'the fight starts at once with both benches ' + JSON.stringify(b));
ok(await ev(() => window.__capsule.homeLines()) === 2, 'both zones are drawn'); await page.waitForTimeout(3500); await shot('fight');
const id = await ev(() => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.team === 'player' && !/symbol/.test(q.type) && !/enforcer|kira/.test(q.type)); u.hp = Math.floor(u.maxHp / 2); c.syncViews(); c.select(u.id); return u.id; }); await page.waitForTimeout(600);
ok(await page.isVisible('#subBtn') && /1 AP/.test(await txt('#subBtn')), 'SUB button'); await page.click('#subBtn'); await page.waitForTimeout(400); await shot('sub'); await page.locator('#subPanel .rw').first().click();
await page.waitForFunction(() => !window.__capsule.busy && !!window.__capsule.state.subs.at.player, null, { timeout: 20000 }); ok(await ev(() => { const u = window.__capsule.state.units.find((q) => q.type === 'ezra' && q.team === 'player'); return u && Math.abs(u.hp / u.maxHp - 0.5) < 0.05; }), 'Ezra is in with half health'); await page.waitForTimeout(500); await shot('in');
await page.reload({ waitUntil: 'load' }); await load(); await page.click('#btnResume'); await page.waitForFunction(() => window.__capsule.started && !window.__capsule.busy, null, { timeout: 30000 }); b = await benches(); ok(b[0].length === 1 && b[0][0] !== 'ezra' && await ev(() => window.__capsule.homeLines()) === 2, 'a reload keeps the benches ' + JSON.stringify(b));
ok(await ev(async () => { const c = window.__capsule, s = c.state, h = s.home.enemy, u = s.units.find((q) => q.team === 'enemy' && q.alive && !/^(symbol|enforcer|kira|valen|kael|seraphina|orphan|cleo|phattra|thermaMoods|rio|sphinxBull)$/.test(q.type)); if (!u) return 'only two-slot people'; u.x = h.x - 1; u.z = h.z; for (const q of s.units) if (q !== u && q.x === u.x && q.z === u.z) q.x--; c.syncViews(); const i = s.bench.enemy[0].id; s.turn = 'enemy'; s.ap = 4; s.subs.at = {}; const r = await c.playAction({ type: 'sub', unitId: u.id, inId: i }); s.turn = 'player'; c.refresh(); return !!r && s.units.some((q) => q.id === i) && c.views.has(i); }), 'a sub by the computer plays on screen');
for (const [n, size, seat] of [[1, 5, 2], [2, 6, 2]]) {
  await ev(() => window.__capsule.quit()); await page.waitForTimeout(500); await ev((n) => { const p = window.__capsule.profile; p.setRank({ ...p.rank, div: n === 2 ? 4 : 0, gate: n === 2 ? 1 : 0, pts: 0, n, streak: 0 }); }, n);
  await page.click('#segMode button[data-v=skirmish]'); await page.click('#segMode button[data-v=ladder]'); await page.click('#btnStart'); await open(); await page.waitForTimeout(500);
  const s = await seats(); ok(s.length === seat && s[0] === 'Ezra', size + 'v' + size + ': ' + s); console.log('     hidden below the edge: ' + await ev(() => { const b = document.getElementById('pgBody'); return b.scrollHeight - b.clientHeight; }) + ' px'); await shot(size + 'v' + size);
  await page.click('#pgGo'); await inFight(); b = await benches(); ok(b[0].length === seat && b[1].length === seat, 'both benches ' + JSON.stringify(b)); await page.waitForTimeout(1500);
}
await ev(() => { document.getElementById('btnEnd').click(); setTimeout(() => window.__capsule.state.turn === 'player' && document.getElementById('btnEnd').click(), 300); });
ok(await page.waitForFunction(() => window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber > 1, null, { timeout: 120000 }).then(() => 1, () => 0), 'the computer plays its turn and gives it back');
const errs = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels|status of 404/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
await browser.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
