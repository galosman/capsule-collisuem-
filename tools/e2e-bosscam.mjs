// v2.174.1 The boss fights from the test chapters page start with a picture in every camera (MAP once showed only fog).
//   node tools/e2e-bosscam.mjs 390 844 portrait   (CAMS=tac = only that one, URL env without a query for live)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html'; fs.mkdirSync(SCRATCH, { recursive: true });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const browser = await launch();
async function run(cam) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 1000 }), page = await ctx.newPage(), logs = [];
  watch(page, logs, { closeCam: true, menuPages: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
  const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
  await page.goto(BASE + '?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);
  await ev((m) => { const c = window.__capsule; for (let i = 0; i < 4 && c.cam.mode !== m; i++) c.cycleCam(); }, cam);
  // Is somebody of that side on the screen?
  const seen = (team) => ev((t) => { const c = window.__capsule, r = c.cam; return r.pos.concat(r.target).every(Number.isFinite) && c.state.units.some((u) => { if (u.team !== t || !u.alive) return false; const p = c.screenOf(u.x, u.z); return p && p.x > 0 && p.x < innerWidth && p.y > 0 && p.y < innerHeight; }); }, team);
  for (const [btn, fight] of [['#btnSeaFight', 'serpent'], ['#btnBeakFight', 'beak']]) {
    await click('#segMode button[data-v=story]'); await wait(300); await click('#btnChapters'); await wait(300); await click(btn); if (fight === 'serpent') { await until(() => !!document.getElementById('svSkip')); await click('#svSkip'); }
    ok(await until((f) => window.__capsule.started && window.__capsule.match.fight === f, fight), `${cam} ${fight}: starts`); await wait(4500);
    ok(await seen('player') || await seen('enemy'), `${cam} ${fight}: people on the screen`);
    await ev(() => { window.__capsule.endTurn(); }); await wait(400); await until(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy); }, null, 90000); await wait(900);
    ok(await seen('player') || await seen('enemy'), `${cam} ${fight}: still there after the enemy turn`); await page.screenshot({ path: `${SCRATCH}/bosscam-${tag}-${cam}-${fight}.png` });
    await ev(() => window.__capsule.quit()); await wait(900);
  }
  const bad = logs.filter((l) => /error|exception/i.test(JSON.stringify(l)) && !/status of 404/.test(JSON.stringify(l))); ok(!bad.length, cam + ' no errors ' + JSON.stringify(bad.slice(0, 3))); await ctx.close();
}
await Promise.all((process.env.CAMS || 'close,tac,pov').split(',').map(run)); await browser.close();
