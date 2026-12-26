// v2.163 the four story rooms: the ROOMS row on the dev travel map, who you are in there, the door out into the city and back in,
// the same rooms as battle maps in Practice; a regular player sees none of it.
// Usage: node tools/e2e-rooms.mjs 390 844 portrait   (ART=classic, PART=player|walk|fight, URL env without a query for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART, part = (p) => !PART || PART === p;
const URL = process.env.URL || 'http://game.test/index.html', ART = process.env.ART || 'ink', OUT = process.env.OUT || SCRATCH, DPR = Number(process.env.DPR || 1);
fs.mkdirSync(OUT, { recursive: true });
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(query, where) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(); watch(page, logs);
  if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((where) => { const s = JSON.stringify({ gold: 0, caches: [], cleared: [], pos: {}, offers: {}, seen: ['south-arrive', 'therma-arrive', 'khemet-arrive'], where }); for (const k of ['', 'dev.']) if (!sessionStorage.getItem('s' + k)) { sessionStorage.setItem('s' + k, '1'); localStorage.setItem(k + 'capsule.explore.v1', s); } }, where);
  await page.goto(URL + query, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule, null, { timeout: 45000 }); await page.waitForTimeout(1200);
  const ev = (f, a) => page.evaluate(f, a);
  return { page, ev, shot: (n) => page.screenshot({ path: `${OUT}/ro-${tag}-${n}.jpg`, type: 'jpeg', quality: 90 }), until: async (f, a, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(120); } return false; } };
}
if (part('player')) {
  const { page, ev } = await open('?art=' + ART, 'palace');   // even a save that says you are in a room
  await ev(() => document.querySelector('#segMode [data-v="story"]').click()); await page.waitForTimeout(400);
  await ev(() => document.getElementById('storyBar').click()); await page.waitForTimeout(500);
  ok(await ev(() => !document.querySelector('#atRooms button') && !document.body.innerText.includes('Palace of Khemet')), 'regular player: no rooms on the map');
  await page.context().close();
}
const ROOMS = { techroom: ['therma', 'phattra'], hideout: ['south', 'phattra'], palace: ['khemet', 'cleo'], warroom: ['therma', 'therma'] };
if (part('walk')) {
  const { page, ev, shot, until } = await open('?dev&art=' + ART, 'ashford');
  await ev(() => document.getElementById('btnExplore').click()); await page.waitForTimeout(1200);
  await ev(() => { if (window.__capsule.explore().scene) window.__capsule.explore().skipScene(); }); await page.waitForTimeout(500);
  for (const [id, [city]] of Object.entries(ROOMS)) {
    await ev(() => document.getElementById('xTravel').click()); await page.waitForTimeout(500);
    if (id === 'techroom') { await shot('map'); const b = await page.locator('#atRooms button').first().boundingBox(); ok(b && b.height >= 44 && b.y + b.height <= h + 1, 'the rooms are on the travel map, big enough for a thumb ' + JSON.stringify(b)); }
    await page.locator(`#atRooms [data-room="${id}"]`).click();
    ok(await until((id) => { const e = window.__capsule.explore(); return e.active && e.zone.id === id; }, id), id + ': one tap from the map'); await page.waitForTimeout(1600);
    ok(await ev(() => { const e = window.__capsule.explore(), g = e.free; return g(e.me.x, e.me.z); }), id + ': you stand on free floor');
    ok(await ev(() => getComputedStyle(document.getElementById('xSquad')).display === 'none'), id + ': no squad in here'); await shot(id);
    const r = await ev(() => window.__capsule.explore().renderInfo()); ok(r.calls < 60 && r.tris < 45000, id + ': light to draw ' + JSON.stringify(r));
    await ev((id) => { const e = window.__capsule.explore(), x = e.zone.exits[0]; e.stop(); e.me.x = x.x; e.me.z = x.z < 3 ? x.z + 0.8 : x.z - 0.8; }, id); await page.waitForTimeout(400);
    ok(/TRAVEL|GO|OUT|DOWN/i.test(await page.textContent('#xAct')), id + ': door ' + (await page.textContent('#xAct')).trim()); await ev(() => document.getElementById('xAct').click());
    ok(await until((c) => window.__capsule.explore().zone.id === c, city), id + ': out into ' + city); await page.waitForTimeout(1300);
    await ev(() => { if (window.__capsule.explore().scene) window.__capsule.explore().skipScene(); }); await page.waitForTimeout(400); await shot(id + '-door');
    await ev(() => document.getElementById('xAct').click()); ok(await until((id) => window.__capsule.explore().zone.id === id, id), id + ': and back in through the same door'); await page.waitForTimeout(900);
  }
  await ev(() => document.getElementById('xMenu').click()); await page.waitForTimeout(700); await ev(() => document.querySelector('#segMode [data-v="story"]').click()); await page.waitForTimeout(600);
  ok(/WAR ROOM/.test(await page.textContent('#btnStart')), 'menu: ' + await page.textContent('#btnStart')); ok(await ev(() => window.__capsule.state.arena === 'warroom'), 'its battle map stands behind the menu'); await shot('menu');
  await page.context().close();
}
if (part('fight')) {
  const { page, ev, shot, until } = await open('?dev&art=' + ART, 'ashford');
  await ev(() => document.getElementById('btnPractice').click()); await page.waitForTimeout(1800);
  for (const id of Object.keys(ROOMS)) {
    await ev((id) => window.__capsule.practice().act('map', id), id); ok(await until((id) => window.__capsule.state.arena === id, id), id + ': battle map in Practice'); await page.waitForTimeout(1500);
    if (id === 'techroom') { await ev(() => { if (!document.body.classList.contains('prOpen')) document.getElementById('prBtn').click(); }); await page.waitForTimeout(400); ok(await ev(() => /WAR ROOM/i.test(document.getElementById('prPanel').innerText)), 'the rooms are in the map list'); await shot('practice'); }
    await ev(() => document.body.classList.contains('prOpen') && document.getElementById('prBtn').click()); await page.waitForTimeout(900); await shot('fight-' + id);
    const r = await ev(() => window.__capsule.renderInfo()); ok(r.calls < 480, id + ': draw calls ' + r.calls);
  }
}
const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]')); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
await browser.close();
