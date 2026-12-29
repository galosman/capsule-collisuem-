// v2.39 Therma City: Ashford train (open after the Khemet boss) -> arrival cut scene -> river blocks, bridge -> sealed Mayor ->
// wild fight on the Azurea arena -> trouble spots cleared -> cordon scene -> boss scene -> Mayor Therma fight -> win -> ending.
// Usage: node tools/e2e-therma.mjs 390 844 portrait   (URL env var to test the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/th-${tag}-${n}.png` });
const me = () => ev(() => { const m = window.__capsule.explore().me; return { x: m.x, z: m.z }; });
const tp = async (x, z) => { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await page.waitForTimeout(700); };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
const tapAt = async (x, z, y = 0.3) => { const p = await ev(([x, z, y]) => window.__capsule.explore().screenOf(x, z, y), [x, z, y]); await page.touchscreen.tap(p.x, p.y); };
const sceneId = () => ev(() => window.__capsule.explore().scene);
// Tap through a cut scene (each tap finishes the typing, the next goes on). Returns the number of taps.
const tapThrough = async () => { let n = 0; while (await sceneId() && n < 30) { await page.touchscreen.tap(w / 2, h * 0.4); await page.waitForTimeout(250); n++; } return n; };

// A save that has beaten Khemet's boss and stands on Ashford's train platform.
await page.addInitScript(() => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 200, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-dune', 'khe-pyre', 'khe-tomb', 'khe-boss'], pos: { ashford: { x: 30.6, z: 21.5, face: 0 } }, offers: {}, seen: ['ashford-gate', 'khemet-arrive', 'khemet-ward', 'khemet-boss', 'khemet-won'], where: 'ashford' }));
});
await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await ev(() => window.__capsule.version));
await page.tap('#btnExplore'); await page.waitForTimeout(1200);
ok((await page.textContent('#xAct')).includes('TRAVEL'), 'Ashford train reads TRAVEL: ' + await page.textContent('#xAct'));
await shot('ashford-train');
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'therma', 4000), 'travelled to Therma City');
ok(await until(() => window.__capsule.explore().scene === 'therma-arrive', 4000), 'arrival cut scene');
ok((await page.textContent('#xZone')).includes('THERMA CITY'), 'zone banner: ' + await page.textContent('#xZone'));
ok(await ev(() => window.__capsule.musicTheme) === 'exploreTherma', 'music theme ' + await ev(() => window.__capsule.musicTheme));
await page.tap('#xLine'); await page.waitForTimeout(300); await page.tap('#xLine'); await page.waitForTimeout(2200);
ok((await page.textContent('#xName')).includes('MAYOR THERMA') && (await ev(() => document.getElementById('xWho').src)).includes('therma.webp'), 'Mayor Therma speaks with her portrait');
await shot('scene-arrive');
await page.tap('#xSkip'); await page.waitForTimeout(400);
ok(!(await sceneId()), 'SKIP ends the scene');
await page.waitForTimeout(800);
const ri = await ev(() => window.__capsule.explore().renderInfo()); console.log('render', JSON.stringify(ri));
ok(ri.calls < 160, 'Therma City draw calls ' + ri.calls);
await shot('therma');
ok((await page.textContent('#xCount')).includes('CACHES 0/4 · WILD 3 · BOSS'), 'counter: ' + await page.textContent('#xCount'));
// Overview shots around the city.
for (const [n, x, z] of [['civic', 9, 12], ['hq', 25, 10], ['bridge', 26, 15], ['plaza', 18, 16]]) { await tp(x, z); await page.waitForTimeout(500); await shot(n); }
// The river blocks; the bridge road leads to the locked police bridge.
await tp(28.5, 14.5); await page.keyboard.down('d'); await page.waitForTimeout(1200); await page.keyboard.up('d');
let b = await me(); ok(b.x < 29.1, 'the river railing blocks (x ' + b.x.toFixed(2) + ')');
await tp(31.5, 18.5); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('LOCKED'), 'bridge exit LOCKED: ' + await page.textContent('#xAct'));
// Tap-to-move from the platform into the plaza.
await tp(6.5, 20.5); await tapAt(8.5, 18.5);
ok(await until(() => { const m = window.__capsule.explore().me; return Math.hypot(m.x - 8.5, m.z - 18.5) < 1.2; }, 15000), 'tap-to-move platform -> slum street');
// Sealed Mayor.
await tp(8.5, 10.6); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('SEALED'), 'Mayor is SEALED: ' + await page.textContent('#xAct'));
await page.tap('#xAct'); await page.waitForTimeout(300);
ok(!(await ev(() => window.__capsule.started)) && (await page.textContent('#xToast')).includes('cordon'), 'sealed Mayor does not start a fight');
await shot('sealed');
// The rail yard pack waits for SPAR, then a fight on the Azurea arena.
await tp(18.5, 19.3); await tapAt(20.5, 20.3, 0.6);
await page.waitForTimeout(1500); ok(!(await page.evaluate(() => window.__capsule.started)), 'walking into them starts nothing'); await page.tap('#xAct');
ok(await until(() => window.__capsule.started && window.__capsule.match.mode === 'wild', 6000), 'rail yard fight');
ok(await ev(() => window.__capsule.state.arena) === 'quickAzurea', 'on the small rooftop board');
await page.waitForTimeout(2000);
await page.tap('#btnMenu'); await page.waitForTimeout(300);
await ev(() => { const b = document.getElementById('btnQuit'); b.click(); b.click(); }); await page.waitForTimeout(900);
ok(await ev(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'therma'), 'quit returns to Therma City');

await ev(() => { const s = window.__capsule.explore().save; ['the-riot', 'the-rail', 'the-hq'].forEach((id) => s.clear(id)); });
await page.tap('#xMenu'); await page.waitForTimeout(400);
ok((await page.textContent('#btnExplore')).includes('THERMA CITY'), 'menu button: ' + await page.textContent('#btnExplore'));
await page.tap('#btnExplore'); await page.waitForTimeout(900);
ok(await sceneId() === 'therma-cordon', 'cordon scene once the trouble spots are settled');
await tapThrough();
await tp(8.5, 10.6); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('CHALLENGE'), 'Mayor now CHALLENGE');
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().scene === 'therma-boss', 3000), 'boss cut scene before the fight');
await tapThrough();
ok(await until(() => window.__capsule.started, 6000), 'boss fight starts after the scene');
const bf = await ev(() => { const s = window.__capsule.state, sym = s.units.find((u) => u.team === 'enemy' && u.type === 'symbol'); return { arena: s.arena, rival: s.rival && s.rival.id, cmd: sym.cmd, foes: s.units.filter((u) => u.team === 'enemy').map((u) => u.type) }; });
ok(bf.arena === 'azurea' && bf.rival === 'mayor' && bf.cmd === 'therma' && bf.foes.includes('seaSerpent'), 'boss fight: ' + JSON.stringify(bf));
await page.waitForTimeout(2500); await shot('boss-fight');
ok((await ev(() => window.__capsule.logText())).includes('Mayor Therma'), 'log names Mayor Therma');
// Win by wipeout: one foe left at 1 HP next to our Flame Dragon on open ground.
const spot = await ev(async () => {
  const { world } = await import(new URL('src/models.js', location.href).href);
  const c = window.__capsule, s = c.state, n = s.board.length, free = (x, z) => x >= 0 && z >= 0 && x < n && z < n && s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u.x === x && u.z === z);
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'seaSerpent') { u.alive = false; u.hp = 0; c.views.get(u.id).root.visible = false; }
  let at = null; for (let z = 3; z < n - 1 && !at; z++) for (let x = 1; x < n - 1 && !at; x++) if (free(x, z) && free(x, z - 1)) at = [x, z];
  const mv = (id, x, z) => { const u = s.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  mv('player-flameDragon', at[0], at[1]); mv('enemy-seaSerpent', at[0], at[1] - 1); s.units.find((u) => u.id === 'enemy-seaSerpent').hp = 1;
  return at;
});
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
const p = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.6), [spot[0], spot[1] - 1]); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
await page.tap('#btnAttack'); await page.waitForTimeout(800);
if (await ev(() => !window.__capsule.state.winner)) { await page.touchscreen.tap(w / 2, h / 2); await page.waitForTimeout(400); }
ok(await until(() => window.__capsule.state.winner === 'player', 8000), 'boss fight won');
await page.waitForFunction(() => document.getElementById('resultTitle').textContent === 'BOSS DEFEATED', null, { timeout: 6000 }).catch(() => {});
ok((await page.textContent('#resultTitle')) === 'BOSS DEFEATED' && (await page.textContent('#resultText')).includes('+350 GOLD') && (await page.textContent('#resultText')).includes('Mayor Therma backs you'), 'result: ' + await page.textContent('#resultText'));
ok((await page.textContent('#result')).includes('MAYOR THERMA'), 'boss quote on the result screen');
await shot('boss-won');
ok(await page.evaluate(() => document.getElementById('reward').classList.contains('hidden') && !document.getElementById('resultBtns').classList.contains('hidden')), 'no reward pick (cards off, v2.60)');
ok((await page.textContent('#btnAgain')) === 'BACK TO THERMA CITY', 'BACK TO THERMA CITY button');
await page.tap('#btnAgain'); await page.waitForTimeout(900);
ok(await sceneId() === 'therma-won', 'ending scene back in Therma City');
await tapThrough();
ok((await page.textContent('#xCount')).includes('BOSS ✓'), 'counter: ' + await page.textContent('#xCount'));
// Back to Ashford by train.
await tp(5, 21); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('TRAVEL'), 'Ashford train TRAVEL: ' + await page.textContent('#xAct'));
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'ashford', 4000), 'back in Ashford');
await page.waitForTimeout(900);
b = await me(); ok(Math.hypot(b.x - 30.5, b.z - 21.5) < 0.3, 'arrived on the Ashford platform');

const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]'));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
