// v2.96: Quota aura power-ups. Usage: node tools/e2e-aura.mjs W H tag   (URL env = live, without a query)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html', browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(q) {
  const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.goto(base + '?dev' + q, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 60000 }); return { page, logs };
}
const { page, logs } = await open('&art=ink'), ev = (f, a) => page.evaluate(f, a), until = (f, a, ms = 30000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
await ev(() => { window.__capsule.ultRule.slots = 1; });   // one-slot ULTs are off in the game (v2.211)
ok(await until(() => window.__capsule.aura().sheet && window.__capsule.aura().drawn), 'both sheets load in the background');
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.chatter = false; c.settings.devUlt = false; c.profile.setCommander('kael'); c.profile.setTeam(['shadowFiend', 'ironKnight', 'flameDragon', 'forestGolem', 'londonBeak']); document.querySelector('#btnStart').click(); });
await until(() => !window.__capsule.busy && window.__capsule.state.turn === 'player' && window.__capsule.started, null, 60000); await page.waitForTimeout(800);
const info = () => ev(() => window.__capsule.aura().info());
ok(await until(() => !window.__capsule.aura().info().length && !window.__capsule.aura().back.visible, null, 8000), 'no aura, no cost, while nobody is powered up');
const id = await ev(() => { const c = window.__capsule, u = c.state.units.find((q) => q.team === 'player' && q.cmd); c.state.ult.player.meter = 9999; c.refresh(); return u.id; });
ok(await until((i) => window.__capsule.aura().info().some((a) => a.id === i && a.rest > 0.4 && a.level < 0.7), id), 'a full ULT meter: a quiet aura around Kael'); await page.screenshot({ path: `${SCRATCH}/aura-${tag}-rest.png` });
const foe = await ev((i) => { const c = window.__capsule, s = c.state, k = s.units.find((u) => u.id === i), f = s.units.find((u) => u.team === 'enemy' && !u.cmd); f.x = k.x + 1; f.z = k.z - 1; for (const u of s.units) if (u !== f && u.x === f.x && u.z === f.z) { u.x = 6; u.z = 6; } c.syncViews(); return f.id; }, id);
await ev((i) => { window.up = window.__capsule.powerUp(i); }, id);
ok(await until((i) => { const a = window.__capsule.aura(), q = a.info().find((x) => x.id === i); return q && q.surge > 0.8 && a.art.visible && a.rocks.count > 12; }, id), 'the power-up: stones in the air');
ok(await ev(() => window.__capsule.aura().bent), 'the air bends'); ok(await ev((i) => !![...window.__capsule.aura().list.values()].find((a) => a.id === i).glass, id), 'and cracks like glass (Kael)');
ok(await ev((f) => window.__capsule.views.get(f).body.scale.y < 0.99, foe), 'a weaker enemy next to him can barely stand'); await page.screenshot({ path: `${SCRATCH}/aura-${tag}-up.png` });
await ev(async (i) => { await window.up; window.__capsule.powerRelease(i); }, id); await page.screenshot({ path: `${SCRATCH}/aura-${tag}-release.png` });
ok(await until((i) => { const a = window.__capsule.aura(), q = a.info().find((x) => x.id === i); return q && !q.surge && !a.bent; }, id), 'it dies down again'); ok(await until((f) => window.__capsule.views.get(f).body.scale.y === 1, foe), 'and the enemy stands up straight');
ok(await ev(() => getComputedStyle(document.getElementById('qaDark')).display === 'none'), 'the light is back');
// the real ULT through the button code
const t0 = Date.now(); await ev(() => { const c = window.__capsule, s = c.state; window.peak = 0; const t = setInterval(() => { for (const a of c.aura().list.values()) window.peak = Math.max(window.peak, a.surge); }, 30); setTimeout(() => clearInterval(t), 40000); window.ulted = c.useUlt({ z: 3, x: 3 }); });
await until(() => window.peak > 1, null, 40000); ok(await ev(() => window.peak > 1), 'the ULT itself powers up and breaks loose'); await until(() => !window.__capsule.busy, null, 60000); console.log('ULT took', Date.now() - t0, 'ms');
ok(await until((i) => !window.__capsule.aura().info().some((a) => a.id === i), id), 'the aura goes out once the ULT is spent');
await ev(() => { const c = window.__capsule, b = c.state.units.find((u) => u.type === 'londonBeak' && u.team === 'player'); b.zerk = 3; b.fury = { n: 0, left: 0 }; c.refresh(); }); ok(await until(() => window.__capsule.aura().info().some((a) => a.rest > 0.6), null, 40000), 'London Beak burns while he is berserk');
await page.waitForTimeout(500); await page.screenshot({ path: `${SCRATCH}/aura-${tag}-beak.png` });
await ev(() => document.querySelector('#setJuice').click()); ok(!(await info()).length && await ev((i) => { window.__capsule.powerUp(i); return !window.__capsule.aura().info().length; }, id), 'Impact effects off = no aura'); await ev(() => document.querySelector('#setJuice').click());
const bad = logs.filter((l) => /pageerror|\[error\]|WebGL|shader/i.test(l) && !/404|Failed to load resource|GPU stall|ReadPixels/i.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
const c = await open('&art=classic'); ok(await c.page.evaluate(() => window.__capsule.aura() === null), 'Classic 3D keeps the old glow');
await browser.close();
