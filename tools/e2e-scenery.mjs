// v2.94 painted scenery + arrival cards: card on arrival, skipping, no card after a fight or for regular players' locked
// places, scenery on every battle map and in every city, none in Classic 3D.
// Usage: node tools/e2e-scenery.mjs W H tag   (URL env = live site without a query)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
fs.mkdirSync(SCRATCH, { recursive: true });
const BASE = process.env.URL || 'http://game.test/index.html', browser = await launch(), logs = [];
const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(); watch(page, logs, { cards: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), shot = (n) => page.screenshot({ path: `${SCRATCH}/scn-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const open = async (where, art = 'ink') => {
  await page.goto('about:blank'); await page.goto(BASE, { waitUntil: 'load' });
  await ev((where) => localStorage.setItem('dev.capsule.explore.v1', JSON.stringify({ gold: 0, caches: [], cleared: [], pos: {}, offers: {}, seen: [], where })), where);
  await page.goto(BASE + '?dev&art=' + art, { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(900);
};
await open('therma'); console.log('version', await ev(() => window.__capsule.version));
ev(() => document.getElementById('btnExplore').click());
ok(await until(() => !!document.querySelector('#xArrive img')), 'Therma City: the card opens'); ok(await until(() => (document.querySelector('#xArrive div') || {}).textContent === 'Therma City'), 'with its name'); await wait(500); await shot('card');
ok(!(await ev(() => window.__capsule.explore().scene)), 'the scene waits for it'); await page.touchscreen.tap(w / 2, h / 2);
ok(await until(() => !document.getElementById('xArrive')), 'a tap skips it'); ok(await until(() => !!window.__capsule.explore().scene), 'then the scene starts');
for (let i = 0; i < 6 && await ev(() => window.__capsule.explore().scene); i++) { await ev(() => window.__capsule.explore().skipScene()); await wait(400); }
await shot('city'); { const n = await ev(() => window.__capsule.explore().life.map((l) => l.kind)); ok(['crow', 'cat', 'lantern', 'flag'].every((k) => n.includes(k)), 'crows, cats, lanterns and banners in Therma City'); }
ok(await until(() => { const h = window.__capsule.explore().houses(); return h.ready && h.lines > 0 && ['brick', 'concrete', 'roof', 'wash'].every((k) => h.skins[k] > 0); }), 'painted houses with outlines ' + JSON.stringify(await ev(() => window.__capsule.explore().houses().skins)));
ok(await until(() => { const c = window.__capsule.explore().life.filter((l) => l.kind === 'cat'); window.__cats = window.__cats || c.map((l) => l.x); return c.some((l, i) => Math.abs(l.x - window.__cats[i]) > 0.5); }), 'a cat goes for a walk'); console.log('city', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())));
await ev(() => { const e = window.__capsule.explore(), q = e.zone.encounters.find((x) => !x.boss && !x.requires); e.stop(); e.me.x = q.x + 1; e.me.z = q.z; }); await wait(700); await ev(() => { if (!window.__capsule.started) document.getElementById('xAct').click(); });
if (ok(await until(() => window.__capsule.started, null, 8000), 'a fight starts'), await ev(() => window.__capsule.started)) { await ev(() => window.__capsule.quit()); await until(() => window.__capsule.explore().active); await wait(700); ok(!(await ev(() => window.__capsule.explore().arrival.on)), 'back from a fight: no card again'); }
await open('khemet'); await ev(() => document.getElementById('btnExplore').click()); await wait(1200); ok(!(await ev(() => window.__capsule.explore().arrival.on)), 'Khemet has no card'); await shot('khemet');
for (const art of ['ink', 'classic']) {
  await open('ashford', art); await ev(() => document.getElementById('btnPractice').click()); await until(() => window.__capsule.match.mode === 'practice');
  for (const m of art === 'ink' ? ['classic', 'khemet', 'ashford', 'azurea', 'south'] : ['khemet']) {
    await ev((m) => window.__capsule.practice().act('map', m), m); await wait(900);
    const s = await ev(() => window.__capsule.scenery()); ok(art === 'ink' ? s.on >= 2 : s.on === 0, `${art} ${m}: ${s.on} scenery layers, ${s.back} painting; ${JSON.stringify(await ev(() => window.__capsule.renderInfo().calls))} draw calls`);
    const T = await ev(() => { const g = window.__capsule.tileInk(); return g; }); ok(art === 'ink' ? T.ready && T.turned > 0 : !T.ready, `${art} ${m}: brush tiles ${JSON.stringify(T)}`);
    const O = await ev(() => window.__capsule.boardInk()); ok(art === 'ink' ? O.lines === O.blocked && O.feet === O.blocked && O.trees === O.woods * 4 && (!O.woods || O.shown) : !O.lines && !O.feet && !O.trees, `${art} ${m}: painted objects ${JSON.stringify(O)}`);
    const L = await ev(() => window.__capsule.life().map((l) => l.kind)); ok(art === 'ink' ? L.filter((k) => k === 'crow' || k === 'raven').length >= 4 : !L.length, `${art} ${m}: ${L.length} living things`);
    if (art === 'ink' && m === 'khemet') { await ev(() => window.__capsule.scareCrows()); ok(await until(() => window.__capsule.life().some((l) => l.flee > 0)), 'crows take off'); await wait(500); await shot('crows'); ok(await until(() => window.__capsule.life().every((l) => l.kind !== 'crow' || (!l.flee || l.flee <= 0) && !l.hide), null, 120000), 'and come back'); }
  }
}
const bad = logs.filter((l) => /error|404/i.test(l) && !/GL Driver/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
