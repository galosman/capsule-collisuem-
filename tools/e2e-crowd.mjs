// The crowd of Therma City and the four assistants in the war room. SCRATCH=/tmp/x node tools/e2e-crowd.mjs 390 844 tag  (URL = live page without a query, ART=classic)
import { launch, installRoutes, watch } from './lib.mjs';
import path from 'node:path';
const [W, H, tag] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || 'crowd'], URL_ = process.env.URL || 'http://game.test/', art = process.env.ART || 'ink', out = process.env.SCRATCH || '/tmp';
const b = await launch(), c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 900, deviceScaleFactor: +process.env.DPR || 1 }), p = await c.newPage(), log = []; watch(p, log);
if (!process.env.URL) await installRoutes(p, path.resolve(new URL('..', import.meta.url).pathname));
let bad = 0; const ok = (v, t) => { console.log((v ? 'PASS ' : 'FAIL ') + t); if (!v) bad++; }, ev = (f, a) => p.evaluate(f, a), nap = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
const until = async (f, ms = 15000) => { for (let t = 0; t < ms; t += 250) { if (await ev(f)) return true; await nap(250); } return false; };
await p.goto(URL_ + 'index.html');
await ev(() => { localStorage.setItem('capsule.tester', '1'); localStorage.setItem('dev.capsule.explore.v1', JSON.stringify({ gold: 0, caches: [], cleared: [], pos: { therma: { x: 13, z: 14.5, face: 0 } }, hour: 13, offers: {}, seen: ['therma-arrive'], where: 'therma', slums: true })); });
await p.goto(URL_ + `index.html?dev&art=${art}`); await p.waitForFunction(() => window.__capsule && window.__capsule.explore); await nap(800);
await ev(() => document.getElementById('btnExplore').click()); await nap(1500); await ev(() => { const e = __capsule.explore(); if (e.scene) e.skipScene(); });
if (art === 'ink') {
  ok(await until(() => { const q = __capsule.explore().crowd; return q && q.ready; }), 'the crowd is there'); ok(await ev(() => __capsule.explore().crowd.list.length) >= 110, 'and it is a big one');
  const at = () => ev(() => __capsule.explore().crowd.list.filter((q) => q.mode === 'walk').map((q) => [q.x, q.z])), a = await at(); await nap(5000); const z = await at(); ok(z.filter((q, i) => Math.hypot(q[0] - a[i][0], q[1] - a[i][1]) > 0.3).length > 25, 'they walk about');
  ok(await until(() => __capsule.explore().pose('tAdriana') !== ''), 'the people you can talk to are drawn');
} else ok(await ev(() => !__capsule.explore().crowd), 'Classic 3D has no crowd');
console.log('draw calls', await ev(() => __capsule.explore().renderInfo())); await nap(900); await shot('plaza');
const go = async (x, z, n, h) => { await ev(([x, z, h]) => { const e = __capsule.explore(); if (h) e.setHour(h); e.me.x = x; e.me.z = z; e.me.face = Math.PI; }, [x, z, h]); await nap(1800); await shot(n); };
await go(8.5, 12.5, 'hall'); await go(20.5, 10.5, 'avenue'); await go(19.5, 15.5, 'night', 1);
if (!process.env.QUICK) { await ev(() => __capsule.explore().setPov(true)); await go(15.5, 10.5, 'behind', 13); await ev(() => __capsule.explore().setPov(false)); }
// Seraphina leads: you walk as her, and strangers recognize her.
await ev(() => { const e = __capsule.explore(); __capsule.profile.setCommander('seraphina'); e.setHour(13); e.travel(e.zone.exits.find((x) => x.id === 'warroom')); }); await until(() => __capsule.explore().zone.id === 'warroom' && !__capsule.explore().busy);
await ev(() => { const e = __capsule.explore(); e.travel(e.zone.exits[0]); }); await until(() => __capsule.explore().zone.id === 'therma' && !__capsule.explore().busy); await go(9.5, 12.5, 'sera');
const near = () => ev(() => [...document.querySelectorAll('.xb:not(.mark)')].map((e) => e.textContent).join(' / ')); ok(/Is it true\? You cleanse|just one!/i.test(await near()), 'the reporter knows Sera: ' + await near());
if (art === 'ink') {
  let said = ''; const lines = (await import('../src/seraFame.js')).FANS;
  for (const [x, z] of [[17.5, 17.5], [9.5, 8.5], [18.5, 10.5], [22.5, 21.5], [9.5, 8.5]]) { if (said) break; await ev(([x, z]) => { const e = __capsule.explore(); e.me.x = x; e.me.z = z; }, [x, z]); for (let t = 0; t < 24 && !said; t++) { await nap(250); said = (await near()).split(' / ').find((q) => lines.includes(q)) || ''; } }
  await shot('fans'); ok(said, 'strangers speak up: ' + said);
}
// The war room: the four talk to each other, and one of them answers you.
await ev(() => { const e = __capsule.explore(); e.travel(e.zone.exits.find((x) => x.id === 'warroom')); }); ok(await until(() => __capsule.explore().zone.id === 'warroom' && !__capsule.explore().busy), 'up to the war room');
const seen = new Set(); for (let i = 0; i < 110 && seen.size < 3; i++) { const t = await ev(() => [...document.querySelectorAll('.xb:not(.mark)')].filter((e) => e.style.display !== 'none').map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, r.left >= 0 && r.right <= innerWidth]; })); for (const [s, fits] of t) { if (!seen.has(s)) { if (!fits) ok(false, 'cut off: ' + s); if (!seen.size) await shot('war'); } seen.add(s); } await nap(400); }
ok(seen.size >= 3, 'banter: ' + [...seen].join(' / '));
await ev(() => { const e = __capsule.explore(); e.me.x = 13.6; e.me.z = 5; }); await nap(700); await ev(() => document.getElementById('xAct').click()); await nap(500); const said = await ev(() => [...document.querySelectorAll('.xb')].map((e) => e.textContent).join('|')); ok(/radio is off|talk to them first/.test(said), 'Kwame answers: ' + said); await shot('kwame');
const errs = log.filter((l) => /pageerror|Error/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
await b.close(); process.exit(bad ? 1 : 0);
