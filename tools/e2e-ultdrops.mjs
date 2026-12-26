// v2.174 the ULTs you find in Story mode: the YOUR ULT screen, a fight with White Aura, all the others on the board, the drop on the win screen, and that regular players see none of it.
// node tools/e2e-ultdrops.mjs 390 844 portrait   (ART=classic, URL env without a query for live)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || 'portrait'], art = process.env.ART ? '&art=' + process.env.ART : '';
const URL = process.env.URL || 'http://game.test/index.html'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const save = JSON.stringify({ gold: 0, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-boss'], where: 'khemet', pos: { khemet: { x: 15.5, z: 9.2, face: 0 } }, offers: {}, seen: ['khemet-arrive', 'khemet-ward', 'khemet-boss', 'khemet-won', 'ashford-arrive'], dry: { khe: 9 } });
async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(); watch(page, logs, { closeCam: true, newGame: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); for (const k of ['', 'dev.']) { localStorage.setItem(k + 'capsule.explore.v1', s); } }, save);
  await page.goto(URL + q, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady, null, { timeout: 25000 }).catch(async (e) => { console.log(logs.slice(0, 5).join('\n')); await browser.close(); throw e; }); await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelector('#segMode [data-v=story], #segMode button:nth-child(3)').click()); await page.waitForTimeout(500); return page;
}
const page = await open('?dev' + art), ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${SCRATCH}/ud-${tag}-${n}.png` });
const until = (f, a, ms = 60000) => page.waitForFunction(f, a, { timeout: ms, polling: 150 }).then(() => true, () => false);
console.log('version', await ev(() => window.__capsule.version));
ok(await ev(() => window.__capsule.explore().save.ults.join()) === 'tombSeal', 'a boss beaten before gives its ULT: ' + await ev(() => window.__capsule.explore().save.ults.join()));
ok(/YOUR ULT · YOUR OWN · 1 NEW/.test(await page.textContent('#btnStoryUlt')), 'story menu: ' + await page.textContent('#btnStoryUlt'));
await ev(() => document.getElementById('btnStoryUlt').click()); await page.waitForTimeout(400); await shot('list');
const txt = await page.textContent('#plOv'); ok(/SEAL OF THE TOMB/.test(txt) && (txt.match(/SECRET/g) || []).length === 2 && /with the next win/.test(txt), 'found, secret and where to look');
ok(await ev(() => { const s = document.querySelector('#plOv .sheet'), b = s.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && s.scrollWidth <= s.clientWidth + 1 && [...s.querySelectorAll('button')].every((x) => x.offsetHeight >= 44); }), 'fits, every button at least 44 px');
await ev(() => document.querySelector('#plOv .dv[data-all="1"]').click()); await ev(() => document.querySelector('#plOv [data-u=whiteAura]').click()); await page.waitForTimeout(300); await shot('all');
ok(await ev(() => window.__capsule.explore().save.ult) === 'whiteAura' && await ev(() => document.querySelectorAll('#plOv .ul.no').length) === 0, 'White Aura equipped');
await ev(() => { const s = window.__capsule.explore().save; s.dropUlts(); s.addUlt('tombSeal'); s.addUlt('whiteAura'); s.setUlt('whiteAura'); s.setDry('khe', 9); }); await ev(() => document.querySelector('#plOv .done').click());
ok(/WHITE AURA/.test(await page.textContent('#btnStoryUlt')), 'the button names it');
// into a city fight
await ev(() => document.getElementById('btnStart').click()); await until(() => window.__capsule.explore() && window.__capsule.explore().active); await page.waitForTimeout(1200);
await ev(() => { const m = window.__capsule.explore().me; m.x = 7.5; m.z = 13.5; }); const enc = await ev(() => { const z = window.__capsule.explore().zone; const list = (z.encounters || []); const e = list.find((q) => q.id === 'khe-dune'); if (e) { const m = window.__capsule.explore().me; m.x = e.x; m.z = e.z + 1; } return !!e; }); if (!enc) console.log('NOTE zone hook has no encounters');
await page.waitForTimeout(700); if (!(await ev(() => window.__capsule.started))) await ev(() => document.getElementById('xAct').click());
ok(await until(() => window.__capsule.started && window.__capsule.state.swap && window.__capsule.state.turn === 'player'), 'the fight carries White Aura'); await page.waitForTimeout(3000);
const idle = () => until(() => !window.__capsule.busy && window.__capsule.state.turn === 'player');
const ready = (id) => ev((i) => { const s = window.__capsule.state, g = s.ult.player; if (i) s.swap = { player: i }; g.meter = 9999; g.used = 0; g.from = {}; delete g.at; s.ap = 8; for (const u of s.units) { delete u.frozen; if (u.alive) u.hp = Math.max(8, Math.round(u.maxHp * 0.6)); } window.__capsule.refresh ? window.__capsule.refresh() : 0; }, id);
await idle(); await ready(); await ev(() => window.__capsule.syncViews()); await page.waitForTimeout(500);
await ev(() => document.getElementById('ultBtn').click()); await page.waitForTimeout(700); if (await page.$('.ultRow[data-key=cmd]')) await ev(() => document.querySelector('.ultRow[data-key=cmd]').click()); await page.waitForTimeout(900); await shot('aim');
ok(/WHITE AURA/.test(await page.textContent('#ultPanel')), 'panel: ' + (await page.textContent('#ultPanel')).slice(0, 60));
await ev(() => document.getElementById('ultUse').click()); await page.waitForTimeout(2600); await shot('white-a'); await idle(); await page.waitForTimeout(1200); await shot('white-b');
const zn = await ev(() => window.__capsule.state.zones[0]); ok(zn && zn.id === 'whiteAura', 'the circle is up'); ok((await ev(() => window.__capsule.rings())).join() === 'whiteAura', 'one ring drawn');
// every other one
const others = ['treeAura', 'fireAura', 'tidalWave', 'inkStorm', 'curfew', 'tombSeal', 'rally', 'steamCurtain', 'stolenMinute', 'lastMarch', 'closingTime'];
for (const id of others) {
  if (!(await ev(() => window.__capsule.started && !window.__capsule.state.winner))) { ok(false, 'the fight ended before ' + id); break; }
  await idle(); await ready(id);
  await ev((i) => { const s = window.__capsule.state; s.zones = []; if (i !== 'closingTime') for (const u of s.units) if (u.team === 'enemy' && u.alive) u.hp = u.maxHp; if (i === 'closingTime') { const f = s.units.filter((u) => u.team === 'enemy' && u.alive && !u.cmd); f[0].hp = 3; } const f = s.units.find((u) => u.team === 'enemy' && u.alive && !u.cmd && u.type !== 'symbol'); window.__t = f && { unitId: f.id, x: f.x, z: f.z }; window.__p = window.__capsule.useUlt(window.__t); }, id);
  await page.waitForTimeout(2300); await shot(id); await idle(); await page.waitForTimeout(400); if (['treeAura', 'fireAura'].includes(id)) { await shot(id + '-b'); ok((await ev(() => window.__capsule.rings())).includes(id), id + ' ring drawn'); }
  ok(await ev((i) => window.__capsule.logText().length > 0 && !!window.__capsule.state.ult.player.used, id), id + ' played');
}
// winning
await idle(); if (await ev(() => window.__capsule.started)) await ev(() => window.__capsule.forceEnd('player', 'symbol')); await until(() => !document.getElementById('result').classList.contains('hidden')); await page.waitForTimeout(700); await ev(() => document.getElementById('resultUlt').scrollIntoView({ block: 'center' })); await shot('drop');
ok(/NEW ULT.*RESURRECTION/.test(await page.textContent('#resultUlt')), 'the 10th win drops for sure: ' + (await page.textContent('#resultUlt')).slice(0, 60));
await ev(() => document.querySelector('#resultUlt [data-u=resurrection]').click()); ok(await ev(() => window.__capsule.explore().save.ult) === 'resurrection' && /EQUIPPED/.test(await page.textContent('#resultUlt')), 'equipped from there');
const reg = await open('?' + art.slice(1)); ok(!(await reg.$('#btnStoryUlt')), 'a regular player sees nothing of it');
const bad = logs.filter((l) => /pageerror|^\[error\]/.test(l) && !/404|ERR_/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close();
