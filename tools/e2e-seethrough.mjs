// v2.47 test (e2e-seethrough): buildings/obstacles are tracked for see-through fading on every arena (both cameras),
// focus fade (⚙ slider) fades the other pieces while one is picked, Restart asks "are you sure?", and a double tap
// on the pause menu resumes the fight.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (process.env.URL) await page.goto(process.env.URL, { waitUntil: 'load' }); else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const closeRival = async () => { if (await ev(() => { const o = document.getElementById('pfOv'); return !!o && !o.classList.contains('hidden'); })) await ev(() => document.querySelector('#pfOv .pfX').click()); };
await page.waitForFunction(() => window.__capsule, null, { timeout: 60000 });
ok(await ev(() => window.__capsule.settings.focusFade) === 0.6, 'Focus fade starts on Medium');
await page.waitForTimeout(1200);
for (const map of ['khemet', 'ashford', 'azurea']) {
  await ev((m) => { const c = window.__capsule; if (c.started && !c.state.winner) c.quit(); document.querySelector(`#segMap [data-v="${m}"]`).click(); }, map);
  await page.waitForTimeout(300);
  await page.tap('#btnStart'); await page.waitForTimeout(3000); await closeRival();
  const st = await ev(() => window.__capsule.seeThru());
  ok(st.items > 0, `${map}: ${st.items} obstacles/buildings tracked`);
  if ((await ev(() => window.__capsule.cam.mode)) !== 'pov') { await page.tap('#btnView'); await page.waitForTimeout(1800); }
  const st2 = await ev(() => window.__capsule.seeThru());
  console.log(`  ${map} shoulder view: faded ${st2.faded}, ghost blocks ${st2.inst}`);
  await page.screenshot({ path: `${SCRATCH}/see-${tag}-${map}.png` });
  await page.tap('#btnView'); await page.waitForTimeout(600); await page.tap('#btnView'); await page.waitForTimeout(1200);
}
// focus fade: pick a piece, the others fade; deselect = back
const alphaOf = () => ev(() => { const c = window.__capsule, out = {}; for (const v of c.views.values()) out[v.id] = v.fade ? v.fade.a : 1; return out; });
const me = await ev(() => { const c = window.__capsule; const u = c.state.units.find((x) => x.team === 'player' && x.alive && !x.cmd); c.select(u.id); return u.id; });
await page.waitForTimeout(900);
let a = await alphaOf();
const others = Object.entries(a).filter(([id]) => id !== me);
ok(a[me] === 1 && others.every(([, x]) => x < 0.9 && x > 0.5), `focus fade: picked piece solid, others light (${others.map(([, x]) => x.toFixed(2)).slice(0, 4).join(',')})`);
await page.screenshot({ path: `${SCRATCH}/see-${tag}-focus.png` });
await ev(() => { const s = window.__capsule.settings; s.focusFade = 1; });
await page.waitForTimeout(900); a = await alphaOf();
ok(Object.entries(a).filter(([id]) => id !== me).every(([, x]) => x < 0.3), 'strong setting fades much more');
await ev(() => { const s = window.__capsule.settings; s.focusFade = 0; });
await page.waitForTimeout(500); a = await alphaOf();
ok(Object.values(a).every((x) => x === 1), 'Off: nothing fades');
await ev(() => { window.__capsule.settings.focusFade = 0.6; window.__capsule.settings.fadeFoes = false; });
await page.waitForTimeout(900); a = await alphaOf();
const teams = await ev(() => Object.fromEntries(window.__capsule.state.units.map((u) => [u.id, u.team])));
const ownOthers = Object.entries(a).filter(([id]) => id !== me && teams[id] === 'player'), foes = Object.entries(a).filter(([id]) => teams[id] && teams[id] !== 'player');
ok(foes.every(([, x]) => x === 1) && ownOthers.every(([, x]) => x < 0.9), `Fade enemies too unchecked: enemies solid (${foes.length}), own pieces fade (${ownOthers.length})`);
await ev(() => { window.__capsule.settings.fadeFoes = true; });
ok(await ev(() => { const c = document.getElementById('setFadeFoes'); return !!c && c.type === 'checkbox'; }), 'checkbox sits under the slider');
ok(await ev(() => !!document.getElementById('setFocus')), 'slider sits in the ⚙ panel');
// restart asks first
await ev(() => document.getElementById('btnMenu').click()); await page.waitForTimeout(400);
await ev(() => { window.__old = window.__capsule.state; });
await page.tap('#btnRestart'); await page.waitForTimeout(300);
ok(await ev(() => !document.getElementById('rsAsk').classList.contains('hidden') && document.getElementById('btnRestart').classList.contains('hidden')), 'Restart shows YES / NO');
await page.tap('#rsNo'); await page.waitForTimeout(300);
ok(await ev(() => window.__old === window.__capsule.state) && await ev(() => document.getElementById('rsAsk').classList.contains('hidden')), 'NO keeps the fight');
await page.tap('#btnRestart'); await page.waitForTimeout(200); await page.tap('#rsYes'); await page.waitForTimeout(2500); await closeRival();
ok(await ev(() => window.__old !== window.__capsule.state), 'YES restarts');
// double tap resumes
await ev(() => document.getElementById('btnMenu').click()); await page.waitForTimeout(500);
ok(await ev(() => !document.getElementById('menu').classList.contains('hidden') && !document.getElementById('resumeHint').classList.contains('hidden')), 'paused menu shows the double-tap hint');
await page.locator('#resumeHint').scrollIntoViewIfNeeded(); const box = await page.locator('#resumeHint').boundingBox(); console.log('  logo box', JSON.stringify(box));
await ev(() => { window.__ups = []; document.addEventListener('pointerup', (e) => window.__ups.push([e.target.id || e.target.className, Math.round(performance.now())]), true); });
await page.touchscreen.tap(box.x + 10, box.y + 10); await page.touchscreen.tap(box.x + 12, box.y + 10);
await page.waitForTimeout(400);
console.log('  ups', JSON.stringify(await ev(() => window.__ups)));
ok(await ev(() => document.getElementById('menu').classList.contains('hidden')), 'double tap resumes');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
