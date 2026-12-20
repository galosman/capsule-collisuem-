// v2.9 test (e2e30): classes. Badges in Edit Team + unit card, Ranger green-bar shot (real tap + forced gold),
// Tidewarden timed parry on the enemy turn (real tap), Golem auto guard via the AI.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const waitIdle = async (ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy)) return true; await page.waitForTimeout(120); } return false; };
const tapUnit = async (id) => { const p = await ev((id) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); return c.screenOf(u.x, u.z, 0.6); }, id); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250); };
const put = (id, x, z) => ev(([id, x, z]) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(c.world(x, z)); }, [id, x, z]);
// Headless Chrome here is too slow for wall-clock taps from Node, so the tap is scheduled inside the page.
const tapIn = (sel, ms) => ev(([sel, ms]) => new Promise((res) => {
  const o = document.getElementById('tmOv') || document.body;
  const go = () => { const c = window.__capsule.timingClock; while (performance.now() - c.t0 < ms) {}
    const el = document.getElementById('tmOv'); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 200, clientY: 400 })); res(performance.now() - c.t0); };
  const mo = new MutationObserver(() => { if (document.querySelector(sel)) { mo.disconnect(); go(); } });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
}), [sel, ms]);
// Tap on the centre of the (randomised) gold sliver, read from the bar itself.
const tapAim = () => ev(() => new Promise((res) => {
  const go = () => { const o = document.getElementById('tmOv'), z = JSON.parse(o.dataset.zone), c = window.__capsule.timingClock;
    const ms = 900 * (z.gold[0] + z.gold[1]) / 2; while (performance.now() - c.t0 < ms) {}
    o.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 200, clientY: 400 })); res(ms); };
  const mo = new MutationObserver(() => { if (document.querySelector('#tmOv .cur.run')) { mo.disconnect(); go(); } });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
}));
const hp = (id) => ev((id) => window.__capsule.state.units.find((u) => u.id === id).hp, id);

await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
const ver = await page.textContent('#ver'); console.log('version:', ver); ok(/VERSION 2\.(1\d|9)\./.test(ver), 'version ' + ver);
await page.tap('#btnTeam'); await page.waitForTimeout(500);
const names = await page.$$eval('#teamRoster .mtile', (ts) => ts.map((t) => t.textContent));
const has = (n, s) => names.find((x) => x.includes(n)).includes(s);
ok(has('Forest Golem', 'DEFENDER') && has('Forest Golem', 'AUTO GUARD'), 'Golem badge DEFENDER · AUTO GUARD');
ok(has('Tidewarden', 'TIMED PARRY') && has('Enforcer', 'TIMED PARRY'), 'Tidewarden + Enforcer TIMED PARRY');
ok(has('Briarbow', 'RANGER') && has('Briarbow', 'TIMING SHOT'), 'Briarbow RANGER · TIMING SHOT');
ok(has('Iron Knight', 'MELEE') && has('Iron Knight', 'STANDARD'), 'Knight MELEE · STANDARD');
ok(await page.$$eval('#teamRoster .clsb', (b) => b.length) === 12, '12 badges');
await page.screenshot({ path: `${SCRATCH}/v30-${tag}-team.png` });
await page.tap('#btnTeamDone'); await page.waitForTimeout(300);
ok(await ev(() => window.__capsule.profile.setTeam(['briarbow', 'tidewarden', 'forestGolem', 'ironKnight', 'seaSerpent'])), 'team set');
await page.tap('#btnStart'); await page.waitForTimeout(2800);
await ev(() => { const s = window.__capsule.state; s.board = s.board.map((r) => r.map(() => 'Plains')); });
// v2.12: this test is about classes, so commander passives / ULTs are switched off (no heals, fog or burn).
await ev(() => { const s = window.__capsule.state; delete s.cmd; delete s.ult; delete s.fog; for (const u of s.units) { delete u.lead; delete u.cmd; } });

// Ranger shot, real tap in the green zone (~0.5 s into a 0.9 s sweep)
await put('player-briarbow', 3, 6); await put('enemy-seaSerpent', 3, 3);
await ev(() => window.__capsule.refresh());
await ev(() => window.__capsule.select('player-briarbow')); await page.waitForTimeout(250);
ok((await page.textContent('#cClass')).includes('RANGER'), 'unit card shows RANGER badge');
await tapUnit('enemy-seaSerpent');
ok((await page.textContent('#preview')).includes('+1/+2') && (await page.textContent('#preview')).includes('miss −20%'), 'forecast shows Briarbow +1/+2 and miss −20%');
const hp0 = await hp('enemy-seaSerpent');
const tapP = tapAim();
await page.tap('#btnAttack');
await page.waitForTimeout(120);
ok(await ev(() => getComputedStyle(document.getElementById('card')).visibility === 'hidden' && getComputedStyle(document.getElementById('hint')).visibility === 'hidden'), 'unit card + hint hidden while aiming');
ok((await page.textContent('#tmOv')).includes('ACC 75'), 'bar shows accuracy');
console.log('  tapped after', Math.round(await tapP), 'ms');
await page.waitForTimeout(150); const res = await page.textContent('#tmOv').catch(() => '');
console.log('  aim result shown:', res);
await waitIdle();
let line = await page.textContent('#ticker');
ok(/BULLSEYE \+2/.test(line), 'tap on the (random) gold sliver = Briarbow +2: ' + line.slice(0, 140));
ok(hp0 > await hp('enemy-seaSerpent'), 'damage dealt');

// forced gold (test hook) on a second shot
await ev(() => { const c = window.__capsule; c.state.ap = 6; c.timing.aim = 'gold'; c.timing.delay = 2500; c.refresh(); });
await ev(() => window.__capsule.select('player-briarbow')); await page.waitForTimeout(200);
await tapUnit('enemy-seaSerpent'); await page.tap('#btnAttack'); await page.waitForTimeout(400); await page.screenshot({ path: `${SCRATCH}/v30-${tag}-aim.png` }); await page.waitForTimeout(2500); await waitIdle(); await ev(() => { window.__capsule.timing.delay = 0; });
line = await page.textContent('#ticker'); ok(line.includes('BULLSEYE +2'), 'forced gold = BULLSEYE +2');
await ev(() => { window.__capsule.timing.aim = null; });

// enemy turn: only a Tidewarden in reach -> parry prompt; tap when the ring closes
await ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'enemy' && !['enemy-seaSerpent', 'enemy-symbol'].includes(u.id)) u.alive = false;
  for (const u of s.units) if (u.team === 'player' && !['player-tidewarden', 'player-symbol'].includes(u.id)) u.alive = false; });
await ev(() => { for (const v of window.__capsule.views.values()) v.root.visible = true; });
await ev(() => { const c = window.__capsule; for (const u of c.state.units) if (!u.alive) c.views.get(u.id).root.visible = false; });
await ev(() => { const s = window.__capsule.state; s.apBy.enemy = 2; s.units.find((u) => u.id === 'player-tidewarden').hp = 40; });
await put('player-tidewarden', 4, 4); await put('enemy-seaSerpent', 4, 3); await put('player-symbol', 0, 7); await put('enemy-symbol', 7, 0);
await ev(() => window.__capsule.refresh());
const tw0 = await hp('player-tidewarden'), sp0 = await hp('enemy-seaSerpent');
await ev(() => { Math.random = () => 0.5; });   // AI noise off, so the Serpent reliably attacks
const parryP = Promise.race([tapIn('#tmOv .ring.run', 620), new Promise((r) => setTimeout(() => r(-1), 20000))]);
console.log('  before end:', JSON.stringify(await ev(() => { const c = window.__capsule; return { t: c.state.turn, busy: c.busy, ap: c.state.ap, w: c.state.winner }; })));
await ev(() => window.__capsule.endTurn());
await page.waitForTimeout(300);
console.log('  after end:', JSON.stringify(await ev(() => { const c = window.__capsule; return { t: c.state.turn, busy: c.busy, ap: c.state.ap, w: c.state.winner }; })));
const pt = await parryP;
ok(pt > 0, 'TAP TO PARRY! ring shown on the enemy turn (tap at ' + Math.round(pt) + ' ms)');
await page.waitForTimeout(100); await page.screenshot({ path: `${SCRATCH}/v30-${tag}-parry.png` });
await page.waitForTimeout(2500); await waitIdle(20000);
const log = await ev(() => window.__capsule.logText());
console.log('  log:', log.slice(-300));
ok(/PARRIED/.test(log) && /Counter-Strikes/.test(log), 'perfect parry + Counter-Strike happened');
ok(await hp('enemy-seaSerpent') < sp0 && await hp('player-tidewarden') < tw0, 'both sides lost HP');
await page.screenshot({ path: `${SCRATCH}/v30-${tag}-after.png` });
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
