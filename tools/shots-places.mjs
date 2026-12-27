// Screenshot tour of the world: every walkable city (a few spots, both cameras) and every battle map (close, whole board, shoulder).
// Usage: node tools/shots-places.mjs W H tag outDir   (HUBS=ashford,khemet MAPS=classic,khemet ART=ink|classic, URL env for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag, OUT] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'places', process.argv[5] || SCRATCH];
const list = (k, d) => (process.env[k] === undefined ? d : process.env[k].split(',').filter(Boolean));
const SPOTS = {
  ashford: [[13.5, 8.5], [27, 13], [12, 21.5], [5, 13], [31, 21.5]], khemet: [[15.5, 20], [15.5, 10], [12, 14.6], [27, 16], [6, 20]], therma: [[6.5, 20.5], [18, 11.5], [8, 9.5], [26, 14], [22, 9.5]],
  tollbridge: [[5.5, 9], [17, 12], [28, 6]], market: [[17, 12], [8, 18]], south: [[11, 13], [22.6, 21]], techroom: [[6.5, 4.5], [11.5, 7.5]], hideout: [[4.5, 5.5], [8, 4]], palace: [[13, 14.5], [13, 5.5]], warroom: [[8, 10.5], [15, 4]], outskirts: [[16.8, 5.5], [10.5, 11.7], [27, 13], [20, 21.5], [6, 13.5]], bar: [[5, 5.5], [14.5, 6], [4, 7]]
};
fs.mkdirSync(OUT, { recursive: true });
const browser = await launch(), logs = [];
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${OUT}/${tag}-${n}.jpg`, type: 'jpeg', quality: 88 });
const base = process.env.URL || 'http://game.test/index.html', art = process.env.ART || 'ink';
const open = async (where) => {
  await page.goto('about:blank'); await page.goto(base, { waitUntil: 'load' });
  await ev((where) => { localStorage.setItem('capsule.tester', '1'); const s = { gold: 0, caches: [], cleared: [], pos: {}, offers: {}, seen: [], where }; localStorage.setItem('dev.capsule.explore.v1', JSON.stringify(s)); }, where);
  await page.goto(base + '?dev&art=' + art, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule, null, { timeout: 60000 }); await page.waitForTimeout(1500);
};
for (const id of list('HUBS', Object.keys(SPOTS))) {
  await open(id); await ev(() => document.getElementById('btnExplore').click()); await page.waitForTimeout(1500);
  if (await ev(() => window.__capsule.explore().scene)) { await ev(() => window.__capsule.explore().skipScene()); await page.waitForTimeout(700); }
  let i = 0;
  for (const [x, z] of SPOTS[id]) { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await page.waitForTimeout(1300); await shot(`hub-${id}-${++i}`); }
  console.log(id, JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())));
  await ev(([x, z]) => { const e = window.__capsule.explore(); e.me.x = x; e.me.z = z; document.getElementById('xCam').click(); }, SPOTS[id][0]); await page.waitForTimeout(1500); await shot(`hub-${id}-behind`);
  await ev(() => document.getElementById('xCam').click());
}
const maps = list('MAPS', ['classic', 'khemet', 'ashford', 'azurea', 'south', 'story:quay', 'story:wheel', 'story:serpent']);
if (maps.length) {
  await open('ashford'); await ev(() => document.getElementById('btnPractice').click()); await page.waitForTimeout(2500);
  for (const m of maps) {
    await ev((m) => window.__capsule.practice().act('map', m), m); await page.waitForTimeout(2500);
    await ev(() => document.body.classList.contains('prOpen') && document.getElementById('prBtn').click()); await page.waitForTimeout(500);
    await ev(() => { window.__capsule.settings.cam = 'tac'; });
    for (let k = 0; k < 3; k++) { const mode = await ev(() => window.__capsule.cam.mode); await page.waitForTimeout(1500); await shot(`map-${m.replace('story:', '')}-${mode}`); if (mode === 'tac') console.log(m, JSON.stringify(await ev(() => window.__capsule.renderInfo()))); await ev(() => document.getElementById('btnView').click()); }
  }
}
const errs = logs.filter((l) => /error/i.test(l) && !/GL Driver/.test(l)); console.log(errs.length ? 'ERRORS ' + errs.slice(0, 5).join(' | ') : 'no errors');
await browser.close();
