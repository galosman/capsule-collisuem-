// v2.251 nobody stands on top of anybody in the talk scenes: opens every scene of every mission the way the story does and
// measures who covers whom on the screen. Also checks Lucien's stool in the sushi place and the way from there to the war room.
// Usage: node tools/e2e-staging.mjs 390 844 portrait   (ONLY=rafiRoad,southJob = only those, ONLY=sushi = only from the sushi place to the war room, SHOTS=1 = a picture of every scene, URL env without a query for live, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
import { MISSIONS } from '../src/campaign.js';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = (process.env.URL || 'http://game.test/index.html') + '?dev' + (process.env.ART ? '&art=' + process.env.ART : '');
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const flagOf = (s) => (s.k === 'battle' ? ['won:' + s.fight] : s.k === 'talk' || s.k === 'spot' ? ['seen:' + s.scene] : s.k === 'gather' ? Object.values(s.npcs).map((q) => 'seen:' + q) : s.k === 'search' ? Object.values(s.spots).map((q) => 'seen:' + q) : s.k === 'code' ? ['code:' + s.spot] : s.k === 'traps' ? s.spots.slice(0, s.n).map((q) => 'trap:' + q) : ['seen:' + s.id]);
await page.goto(URL, { waitUntil: 'load' }); await until(() => !!window.__capsule, null, 60000); await wait(700); console.log('version', await ev(() => window.__capsule.version));
let n = 0, bad = 0;
for (const [id, def] of process.env.ONLY === 'sushi' ? [] : Object.entries(MISSIONS)) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue;
  const before = [];
  for (const s of def.steps.filter((q) => !q.off)) {
    const list = s.k === 'scene' ? [[s.id]] : s.k === 'talk' ? [[s.scene, s.npc]] : s.k === 'gather' ? Object.entries(s.npcs).map(([a, b]) => [b, a]) : [];
    for (const [scene, npc] of list) {
      await ev(([m, flags]) => { const c = window.__capsule, e = c.explore(); if (e.active) e.endMission(); c.campaign.replay(m); for (const f of flags) c.campaign.set(m, f); return c.startMission(m); }, [id, before]);
      if (npc) {   // walk up to them and talk
        await until(() => window.__capsule.explore().active && !window.__capsule.explore().busy);
        await ev((q) => { const e = window.__capsule.explore(), o = e.zone.npcs.find((p) => p.id === q); if (!o) return; for (const r of [0.8, 1, 1.3, 1.6]) for (let a = 0; a < 16; a++) { const x = o.x + 0.5 + Math.cos(a / 16 * 6.283) * r, z = o.z + 0.5 + Math.sin(a / 16 * 6.283) * r; if (e.free(x, z)) { e.stop(); e.me.x = x; e.me.z = z; return; } } }, npc);
        await wait(500); await ev(() => document.getElementById('xAct').click());
      }
      if (!(await until((q) => window.__capsule.explore().scene === q, scene, 15000))) { ok(false, id + ' ' + scene + ' does not start'); continue; }
      n++; const seen = new Set(); let lines = 0, shots = 0;
      while (await ev((q) => window.__capsule.explore().scene === q, scene)) {
        await until(() => !window.__capsule.explore().crush.walking, null, 9000); const c = await ev(() => window.__capsule.explore().crush); for (const p of c.pairs) seen.add(p);
        if (process.env.SHOTS && lines === 0) { await wait(900); await page.screenshot({ path: `${SCRATCH}/stage-${tag}-${id}-${scene}.png` }); }
        lines++; await ev(() => { const e = window.__capsule.explore(), b = document.querySelector('#xPick button'); if (b && b.getClientRects().length) b.click(); else { e.advance(); if (e.scene) e.advance(); } }); if (lines > 90) { await ev(() => window.__capsule.explore().skipScene()); break; }
      }
      const you = [...seen].filter((p) => p); if (you.length) bad++; ok(!you.length, id + ' · ' + scene + ' (' + lines + ' lines)' + (you.length ? ': ' + you.join(', ') : ''));
    }
    before.push(...flagOf(s));
  }
}
// Straight on from the sushi place to the war room, the way Justin saw them land on top of each other.
if (!process.env.ONLY || /rafiRoad|sushi/.test(process.env.ONLY)) {
  const flags = []; for (const s of MISSIONS.rafiRoad.steps) { if (s.scene === 'pr-order') break; flags.push(...flagOf(s)); }
  await ev((fl) => { const c = window.__capsule, e = c.explore(); if (e.active) e.endMission(); const o = document.getElementById('yhOv') || document.querySelector('#cgOv'); if (o) o.remove(); c.campaign.replay('rafiRoad'); for (const q of fl) c.campaign.set('rafiRoad', q); return c.startMission('rafiRoad'); }, flags);
  await until(() => window.__capsule.explore().active && !window.__capsule.explore().busy); const pic = (q) => page.screenshot({ path: `${SCRATCH}/stage-${tag}-${q}.png` });
  await ev(() => { const e = window.__capsule.explore(); e.stop(); e.me.x = 5.5; e.me.z = 4.6; }); await wait(900); await ev(() => document.getElementById('xAct').click());
  await until(() => window.__capsule.explore().scene === 'pr-order'); ok(await ev(() => window.__capsule.explore().crush.walking), 'they walk to their stools'); await pic('walk'); await until(() => !window.__capsule.explore().crush.walking); await wait(700); await pic('stools');
  const who = await ev(() => window.__capsule.explore().crush.all.slice(0, 2)); ok(who[1].id === 'roadLucien' && Math.abs(who[1].x - 2.74) < 0.05 && Math.abs(who[0].x - 4.74) < 0.05, 'both sit at the counter');
  const skip = async () => { const id = await ev(() => window.__capsule.explore().scene); for (let i = 0; i < 12 && (await ev(() => window.__capsule.explore().scene)) === id; i++) { await ev(() => { const b = document.querySelector('#xPick button'); if (b && b.getClientRects().length) b.click(); else window.__capsule.explore().skipScene(); }); await wait(350); } };
  await skip(); await until(() => window.__capsule.explore().scene === 'pr-fetch'); await wait(900); await pic('fetch'); ok(!(await ev(() => window.__capsule.explore().crush.walking)), 'they stay on their stools when Kwame comes in');
  await skip(); ok(await until(() => window.__capsule.explore().scene === 'pr-meet'), 'on to the war room'); await wait(1200); await pic('war'); const c = await ev(() => window.__capsule.explore().crush); ok(!c.pairs.length && c.all[1].id === 'roadLucien', 'war room: nobody on top of anybody ' + c.pairs.join());
}
console.log(n + ' scenes, ' + bad + ' with people on top of each other');
const err = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)); ok(!err.length, 'no errors ' + [...new Set(err)].slice(0, 4).join(' | '));
await browser.close();
