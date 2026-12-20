// v2.27 test (e2e37): standby shot styles via the dev-mode DEV SHOT switch. Lock-On Ring, Draw & Release and
// Weak Spot each: perfect input = BULLSEYE, bad/no input = MISS. Then AUTO puts Valkyrie back on Duck Shoot.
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

// In-page player for one shot. mode 'good' aims for gold, 'bad' does the wrong thing.
const player = (style, mode) => ev(([style, mode]) => new Promise((res) => {
  const pd = (el, x = 200, y = 400) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  const spin = (until) => { while (performance.now() < until) {} };
  let fired = false;
  const go = async () => {
    const o = document.getElementById('tmOv'), c = window.__capsule.timingClock;
    if (style === 'ring') {
      const rg = o.querySelector('.rg.run'); if (!rg) return false;
      const ms = parseFloat(rg.style.getPropertyValue('--ms')), f = mode === 'good' ? 0.72 : 0.2;
      spin(c.t0 + ms * f); pd(o); return true;
    }
    if (style === 'reticle') {
      if (!o.dataset.ret) return false;
      const seenAt = performance.now(); while (!(c.t0 > seenAt - 5)) await new Promise((r) => requestAnimationFrame(r));
      const p = JSON.parse(o.dataset.ret), S = await import(new URL('src/shots.js', location.href).href);
      if (mode === 'bad') { spin(c.t0 + 30); let t = 30; while (S.reticleResult(p, t) !== 'miss') t += 5; spin(c.t0 + t); pd(o); return true; }
      const now = performance.now() - c.t0; let t = Math.ceil(now) + 60;
      while (t < p.ms && S.reticleResult(p, t) !== 'gold') t += 1;
      spin(c.t0 + t); pd(o); return true;
    }
    if (style === 'hold') {
      if (!o.dataset.hold) return false;
      const p = JSON.parse(o.dataset.hold);
      pd(o); const t0 = c.t0, f = mode === 'good' ? (p.gold[0] + p.gold[1]) / 2 : 0.25;
      spin(t0 + p.ms * f); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return true;
    }
  };
  const mo = new MutationObserver(async () => {
    const r = document.querySelector('#tmOv .res'); if (r) { mo.disconnect(); res(r.textContent); return; }
    if (!fired) { fired = 'pending'; fired = await go() ? true : false; }
  });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-ret', 'data-hold'] });
  setTimeout(() => { mo.disconnect(); res('TIMEOUT'); }, 9000);
}), [style, mode]);

await page.goto(URL ? URL + '?dev' : 'http://game.test/index.html?dev', { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version:', await page.textContent('#ver'));
const btn = await page.$('#btnDevShot'); ok(!!btn, 'DEV SHOT button on the dev menu');
ok(await ev(() => { const r = document.getElementById('btnDevShot').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'DEV SHOT button visible without scrolling');
const seen = [];
for (let i = 0; i < 6; i++) { seen.push(await page.textContent('#btnDevShot')); await page.tap('#btnDevShot'); await page.waitForTimeout(80); }
ok(seen[0].includes('AUTO') && seen.some((s) => s.includes('LOCK-ON · standby')) && seen.some((s) => s.includes('WEAK SPOT')) && seen.some((s) => s.includes('DRAW & RELEASE')), 'button cycles AUTO + every style: ' + seen.join(' | '));
await page.screenshot({ path: `${SCRATCH}/v37-${tag}-menu.png` });
ok(await ev(() => window.__capsule.profile.setTeam(['valkyrie', 'briarbow', 'forestGolem', 'ironKnight', 'seaSerpent'])), 'team set');
await page.tap('#btnStart'); await page.waitForTimeout(2800);
await ev(() => { const s = window.__capsule.state; s.board = s.board.map((r) => r.map(() => 'Plains')); delete s.cmd; delete s.ult; delete s.fog; for (const u of s.units) { delete u.lead; delete u.cmd; } });
await put('player-valkyrie', 3, 5); await put('enemy-ironKnight', 3, 3);
const setShot = (id) => ev((id) => { const s = JSON.parse(localStorage.getItem('capsule.settings.v2.dev')); s.devShot = id; localStorage.setItem('capsule.settings.v2.dev', JSON.stringify(s)); }, id);
// settings are read live from the in-memory object; flip it through the button until it shows the wanted name
const choose = async (name) => { for (let i = 0; i < 7; i++) { if ((await page.textContent('#btnDevShot')).includes(name)) return true; await ev(() => document.getElementById('btnDevShot').click()); } return false; };
const shoot = async (style, mode, shotTag) => {
  await ev(() => { const c = window.__capsule; c.state.ap = 9; const k = c.state.units.find((u) => u.id === 'enemy-ironKnight'); k.hp = 200; c.refresh(); });
  await ev(() => window.__capsule.select('player-valkyrie')); await page.waitForTimeout(200);
  await tapUnit('enemy-ironKnight');
  const p = player(style, mode);
  await page.tap('#btnAttack');
  if (shotTag) { await page.waitForTimeout(350); await page.screenshot({ path: `${SCRATCH}/v37-${tag}-${shotTag}.png` }); }
  const r = await p; await waitIdle(); return { r, line: await page.textContent('#ticker') };
};
for (const [style, name] of [['ring', 'LOCK-ON'], ['hold', 'DRAW & RELEASE'], ['reticle', 'WEAK SPOT']]) {
  ok(await choose(name), 'chose ' + name);
  let x = await shoot(style, 'good');
  ok(x.r === 'BULLSEYE!' && /BULLSEYE \+3/.test(x.line), name + ' perfect = BULLSEYE +3: ' + x.r + ' / ' + x.line.slice(0, 90));
  x = await shoot(style, 'bad');
  ok(x.r === 'MISS', name + ' bad input = MISS: ' + x.r);
}
// screenshots: hold each prompt up with a forced result
for (const [style, name] of [['ring', 'LOCK-ON'], ['hold', 'DRAW & RELEASE'], ['reticle', 'WEAK SPOT']]) {
  await choose(name);
  await ev(() => { const c = window.__capsule; c.state.ap = 9; c.timing.aim = 'gold'; c.timing.delay = 1500; c.refresh(); });
  await ev(() => window.__capsule.select('player-valkyrie')); await page.waitForTimeout(200);
  await tapUnit('enemy-ironKnight'); await page.tap('#btnAttack'); await page.waitForTimeout(500);
  await page.screenshot({ path: `${SCRATCH}/v37-${tag}-${style}.png` }); await waitIdle();
}
await ev(() => { window.__capsule.timing.aim = null; window.__capsule.timing.delay = 0; });
// a melee unit also gets the forced style in dev mode (so any team can try it)
await choose('LOCK-ON');
await put('player-ironKnight', 4, 4); await put('enemy-seaSerpent', 4, 3);
await ev(() => { const c = window.__capsule; c.state.ap = 9; c.timing.aim = 'green'; c.timing.delay = 600; c.refresh(); });
await ev(() => window.__capsule.select('player-ironKnight')); await page.waitForTimeout(200);
await tapUnit('enemy-seaSerpent'); await page.tap('#btnAttack'); await page.waitForTimeout(250);
ok(await page.$('#tmOv .lk') !== null, 'dev LOCK-ON also plays on a melee attack (Iron Knight)');
await waitIdle(); await ev(() => { window.__capsule.timing.aim = null; window.__capsule.timing.delay = 0; });
ok(await choose('AUTO'), 'back to AUTO');
await ev(() => { const c = window.__capsule; c.state.ap = 9; c.timing.aim = 'green'; c.timing.delay = 600; c.refresh(); });
await ev(() => window.__capsule.select('player-valkyrie')); await page.waitForTimeout(200);
await tapUnit('enemy-ironKnight'); await page.tap('#btnAttack'); await page.waitForTimeout(250);
ok(await ev(() => !!document.getElementById('tmOv').dataset.duck), 'AUTO: Valkyrie uses Duck Shoot again');
await waitIdle(); await ev(() => { window.__capsule.timing.aim = null; window.__capsule.timing.delay = 0; });
ok(!logs.some((l) => /error/i.test(l) && !/GL Driver/.test(l)), 'no page errors' + (logs.length ? ': ' + logs.filter((l) => !/GL Driver/.test(l)).slice(0, 3).join(' | ') : ''));
await browser.close();
