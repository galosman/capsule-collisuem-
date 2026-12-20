// v2.25 test (e2e36): Duck Shoot ranger minigame. Valkyrie vs Iron Knight (DEF 25 vs ATK 22 = 5 targets),
// hit them all (BULLSEYE), hit some (CRITICAL/miss), tap nothing (MISS), then Briarbow still gets the green bar.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL;
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const waitIdle = async (ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy)) return true; await page.waitForTimeout(120); } return false; };
const tapUnit = async (id) => { const p = await ev((id) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); return c.screenOf(u.x, u.z, 0.6); }, id); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250); };
const put = (id, x, z) => ev(([id, x, z]) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(c.world(x, z)); }, [id, x, z]);
const hp = (id) => ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, id);
// In-page shooter: taps the first `take` targets ~120 ms after each pops up (Node round trips are too slow here).
const shooter = (take) => ev((take) => new Promise((res) => {
  let shot = 0, seen = 0; const info = { plan: null, inside: true };
  const mo = new MutationObserver(() => {
    const o = document.getElementById('tmOv'); if (o && o.dataset.duck && !info.plan) info.plan = JSON.parse(o.dataset.duck);
    for (const t of document.querySelectorAll('#tmOv .tg:not([data-seen])')) {
      t.dataset.seen = 1; seen++;
      const r = t.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.top < 100 || r.bottom > innerHeight - 60) info.inside = false;
      if (shot < take) { shot++; setTimeout(() => t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })), 120); }
    }
    const res2 = document.querySelector('#tmOv .res'); if (res2) { mo.disconnect(); res({ ...info, seen, shot, res: res2.textContent }); }
  });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-duck'] });
}), take);

await page.goto(URL ? URL + '?dev' : 'http://game.test/index.html?dev', { waitUntil: 'load' }); await page.waitForTimeout(1500);
const ver = await page.textContent('#ver'); console.log('version:', ver);
await page.tap('#btnTeam'); await page.waitForTimeout(500);
const names = await page.$$eval('#teamRoster .mtile', (ts) => ts.map((t) => t.textContent));
ok(names.find((x) => x.includes('Valkyrie')).includes('DUCK SHOOT'), 'Valkyrie badge says DUCK SHOOT');
ok(names.find((x) => x.includes('Briarbow')).includes('TIMING SHOT'), 'Briarbow keeps TIMING SHOT');
await page.tap('#btnTeamDone'); await page.waitForTimeout(300);
ok(await ev(() => window.__capsule.profile.setTeam(['valkyrie', 'briarbow', 'forestGolem', 'ironKnight', 'seaSerpent'])), 'team set');
await page.tap('#btnStart'); await page.waitForTimeout(2800);
await ev(() => { const s = window.__capsule.state; s.board = s.board.map((r) => r.map(() => 'Plains')); delete s.cmd; delete s.ult; delete s.fog; for (const u of s.units) { delete u.lead; delete u.cmd; } });
await put('player-valkyrie', 3, 5); await put('player-briarbow', 4, 5); await put('enemy-ironKnight', 3, 3); await put('enemy-seaSerpent', 4, 3);
const shoot = async (take, shotTag, strays = 0) => {
  await ev(() => { const c = window.__capsule; c.state.ap = 9; c.refresh(); });
  await ev(() => window.__capsule.select('player-valkyrie')); await page.waitForTimeout(200);
  await tapUnit('enemy-ironKnight');
  const hp0 = await hp('enemy-ironKnight'), p = shooter(take);
  await page.tap('#btnAttack');
  if (strays) { await page.waitForTimeout(400); for (let i = 0; i < strays; i++) await ev(([x, y]) => document.getElementById('tmOv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y })), [8, h / 2]); }
  if (shotTag) { await page.waitForTimeout(1100); await page.screenshot({ path: `${SCRATCH}/v36-${tag}-${shotTag}.png` });
    ok(await ev(() => getComputedStyle(document.getElementById('card')).visibility === 'hidden'), 'unit card hidden during Duck Shoot'); }
  const r = await p; await waitIdle();
  const line = await page.textContent('#ticker');
  await ev(() => { const u = window.__capsule.state.units.find((u) => u.id === 'enemy-ironKnight'); u.hp = 200; });
  return { ...r, line, dmg: hp0 - (await hp('enemy-ironKnight')) };
};
let r = await shoot(99);
ok(r.plan && r.plan.n === 5, 'DEF 25 vs ATK 22 = 5 targets (' + (r.plan && r.plan.n) + ')');
ok(r.seen === 5 && r.inside, 'all 5 targets popped up on screen');
ok(r.res === 'BULLSEYE!' && /BULLSEYE \+3/.test(r.line), 'all hit = BULLSEYE +3: ' + r.line.slice(0, 120));
r = await shoot(4);
ok(r.res === 'CRITICAL!' && /CRITICAL \+2/.test(r.line), '4 of 5 = CRITICAL +2: ' + r.line.slice(0, 120));
r = await shoot(3);
ok(r.res === 'MISS', '3 of 5 = MISS: ' + r.res);
r = await shoot(99, null, 1);
ok(r.res === 'CRITICAL!', 'all 5 hit + 1 misfire = CRITICAL (not BULLSEYE): ' + r.res);
r = await shoot(0, 'duck');
ok(r.res === 'MISS' && /missed shot/.test(r.line), 'no taps = MISS: ' + r.line.slice(0, 120));
// a weak target throws fewer: Valkyrie vs Sea Serpent DEF 19 -> 5; vs Fiend-like DEF 9 -> 3 (checked via plan)
ok(await ev(() => { const o = document.getElementById('tmOv'); return o.classList.contains('hidden') && !document.body.classList.contains('tmOn'); }), 'overlay cleared after the shot');
// Briarbow still uses the bar
await ev(() => { const c = window.__capsule; c.state.ap = 9; c.timing.aim = 'green'; c.timing.delay = 600; c.refresh(); });
await ev(() => window.__capsule.select('player-briarbow')); await page.waitForTimeout(200);
await tapUnit('enemy-seaSerpent'); await page.tap('#btnAttack'); await page.waitForTimeout(250);
ok(await page.$('#tmOv .track') !== null, 'Briarbow shows the green bar');
await waitIdle(); await ev(() => { window.__capsule.timing.aim = null; window.__capsule.timing.delay = 0; });
ok(!logs.some((l) => /error/i.test(l)), 'no page errors' + (logs.length ? ': ' + logs.slice(0, 3).join(' | ') : ''));
await browser.close();
