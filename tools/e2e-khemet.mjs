// v2.22 story mode: Ashford gate cut scene -> travel to Khemet -> arrival cut scene -> rift/bridge -> sealed boss ->
// packs cleared -> ward cut scene -> boss cut scene -> boss fight (Ankhara on the Khemet arena) -> win -> back + ending scene.
// Usage: node tools/e2e-khemet.mjs 390 844 portrait   (URL env var to test the live site)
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
const shot = (n) => page.screenshot({ path: `${SCRATCH}/vk-${tag}-${n}.png` });
const me = () => ev(() => { const m = window.__capsule.explore().me; return { x: m.x, z: m.z }; });
const tp = async (x, z) => { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await page.waitForTimeout(700); };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
const tapAt = async (x, z, y = 0.3) => { const p = await ev(([x, z, y]) => window.__capsule.explore().screenOf(x, z, y), [x, z, y]); await page.touchscreen.tap(p.x, p.y); };
const sceneId = () => ev(() => window.__capsule.explore().scene);
// Tap through a cut scene (each tap finishes the typing, the next goes on). Returns the number of taps.
const tapThrough = async () => { let n = 0; while (await sceneId() && n < 30) { await page.touchscreen.tap(w / 2, h * 0.4); await page.waitForTimeout(250); n++; } return n; };

// A save that has cleared Ashford's wild yard and stands next to the Khemet gate.
await page.addInitScript(() => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 200, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer'], pos: { ashford: { x: 5.5, z: 4.2, face: 0 } }, offers: {}, seen: [], where: 'ashford' }));
});
await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await ev(() => window.__capsule.version));
await page.tap('#btnExplore'); await page.waitForTimeout(1200);
ok(await sceneId() === 'ashford-gate', 'the gate cut scene plays once the yard is cleared');
ok(await page.isVisible('#xScene') && !(await page.isVisible('#xStick')), 'letterbox + dialogue up, HUD hidden');
await page.waitForTimeout(1600); await shot('scene-gate');
ok((await page.textContent('#xLine')).length > 10, 'dialogue line: ' + (await page.textContent('#xText')));
const taps = await tapThrough();
ok(!(await sceneId()) && await ev(() => window.__capsule.explore().save.seen('ashford-gate')), 'tapping through ends the scene (' + taps + ' taps) and it is saved as seen');
ok(await page.isVisible('#xStick'), 'HUD back after the scene');
ok((await page.textContent('#xAct')).includes('TRAVEL'), 'Khemet gate now reads TRAVEL: ' + await page.textContent('#xAct'));
await shot('gate-open');

// Travel.
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'khemet', 4000), 'travelled to Khemet');
ok(await until(() => window.__capsule.explore().scene === 'khemet-arrive', 4000), 'arrival cut scene');
ok((await page.textContent('#xZone')).includes('KHEMET – BORDER NECROPOLIS'), 'zone banner says Khemet');
ok(await ev(() => window.__capsule.musicTheme) === 'exploreKhemet', 'music theme ' + await ev(() => window.__capsule.musicTheme));
await page.waitForTimeout(2500); await shot('scene-arrive');
await page.tap('#xSkip'); await page.waitForTimeout(400);
ok(!(await sceneId()) && await ev(() => window.__capsule.explore().save.seen('khemet-arrive')), 'SKIP ends the scene');
await page.waitForTimeout(800);
const ri = await ev(() => window.__capsule.explore().renderInfo()); console.log('render', JSON.stringify(ri));
ok(ri.calls < 160, 'Khemet draw calls ' + ri.calls);
await shot('khemet');
ok((await page.textContent('#xCount')).includes('WILD 3 · BOSS'), 'counter: ' + await page.textContent('#xCount'));

// Rift blocks, bridges cross.
await tp(4.5, 15.5); await page.keyboard.down('w'); await page.waitForTimeout(1200); await page.keyboard.up('w');
let b = await me(); ok(b.z > 13.9, 'the cursed rift blocks (z ' + b.z.toFixed(2) + ')');
await tp(6.5, 16.5); await tapAt(8.5, 10.5);
ok(await until(() => { const m = window.__capsule.explore().me; return Math.hypot(m.x - 8.5, m.z - 10.5) < 0.6; }, 15000), 'tap-to-move crosses the stone bridge');

// Sealed boss.
await tp(15.5, 9.2); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('SEALED'), 'boss is SEALED: ' + await page.textContent('#xAct'));
await page.tap('#xAct'); await page.waitForTimeout(300);
ok(!(await ev(() => window.__capsule.started)) && (await page.textContent('#xToast')).includes('ward'), 'sealed boss does not start a fight');
await shot('sealed');
// A wild pack waits for SPAR (Dune Stalkers).
await tp(8.5, 6.5); await tapAt(5.5, 6.5, 0.6);
await page.waitForTimeout(1500); ok(!(await page.evaluate(() => window.__capsule.started)), 'walking into them starts nothing'); await page.tap('#xAct');
ok(await until(() => window.__capsule.started && window.__capsule.match.mode === 'wild', 5000), 'Khemet wild pack fight');
ok(await ev(() => window.__capsule.state.arena) === 'quickKhemet', 'on the small Khemet board');
await page.waitForTimeout(2000);
await page.tap('#btnMenu'); await page.waitForTimeout(300);
await ev(() => { const b = document.getElementById('btnQuit'); b.click(); b.click(); }); await page.waitForTimeout(900);
ok(await ev(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'khemet'), 'quit returns to Khemet');

// Packs cleared (as if won) -> the ward scene on the next visit.
await ev(() => { const s = window.__capsule.explore().save; ['khe-dune', 'khe-pyre', 'khe-tomb'].forEach((id) => s.clear(id)); });
await page.tap('#xMenu'); await page.waitForTimeout(400);
ok((await page.textContent('#btnExplore')).includes('KHEMET'), 'menu button: ' + await page.textContent('#btnExplore'));
await page.tap('#btnExplore'); await page.waitForTimeout(900);
ok(await sceneId() === 'khemet-ward', 'ward scene once the packs are gone');
await tapThrough();
await tp(15.5, 9.2); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('CHALLENGE'), 'boss now CHALLENGE');
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().scene === 'khemet-boss', 3000), 'boss cut scene before the fight');
await page.waitForTimeout(1800); await shot('scene-boss');
await tapThrough();
ok(await until(() => window.__capsule.started, 6000), 'boss fight starts after the scene');
const bf = await ev(() => { const s = window.__capsule.state, sym = s.units.find((u) => u.team === 'enemy' && u.type === 'symbol'); return { arena: s.arena, rival: s.rival && s.rival.id, hp: sym.maxHp, foes: s.units.filter((u) => u.team === 'enemy').map((u) => u.type) }; });
ok(bf.arena === 'khemet' && bf.rival === 'warden' && bf.foes.includes('pyroclast'), 'boss fight: ' + JSON.stringify(bf));
await page.waitForTimeout(2500); await shot('boss-fight');
ok((await page.textContent('#ticker')).includes('Ankhara') || (await ev(() => window.__capsule.logText())).includes('Ankhara'), 'log names Ankhara');
// Win by wipeout: one foe left at 1 HP next to our Flame Dragon on open ground.
const spot = await ev(async () => {
  const { world } = await import(new URL('src/models.js', location.href).href);
  const c = window.__capsule, s = c.state, n = s.board.length, free = (x, z) => x >= 0 && z >= 0 && x < n && z < n && s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u.x === x && u.z === z);
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'pyroclast') { u.alive = false; u.hp = 0; c.views.get(u.id).root.visible = false; }
  let at = null; for (let z = 3; z < n - 1 && !at; z++) for (let x = 1; x < n - 1 && !at; x++) if (free(x, z) && free(x, z - 1)) at = [x, z];
  const mv = (id, x, z) => { const u = s.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  mv('player-flameDragon', at[0], at[1]); mv('enemy-pyroclast', at[0], at[1] - 1); s.units.find((u) => u.id === 'enemy-pyroclast').hp = 1;
  return at;
});
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
const p = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.6), [spot[0], spot[1] - 1]); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
await page.tap('#btnAttack'); await page.waitForTimeout(800);
if (await ev(() => !window.__capsule.state.winner)) { await page.touchscreen.tap(w / 2, h / 2); await page.waitForTimeout(400); }
ok(await until(() => window.__capsule.state.winner === 'player', 8000), 'boss fight won');
await page.waitForFunction(() => document.getElementById('resultTitle').textContent === 'BOSS DEFEATED', null, { timeout: 6000 }).catch(() => {});
ok((await page.textContent('#resultTitle')) === 'BOSS DEFEATED' && (await page.textContent('#resultText')).includes('+300 GOLD'), 'result: ' + await page.textContent('#resultText'));
ok((await page.textContent('#result')).includes('ANKHARA'), 'boss quote on the result screen');
await shot('boss-won');
ok(await page.evaluate(() => document.getElementById('reward').classList.contains('hidden') && !document.getElementById('resultBtns').classList.contains('hidden')), 'no reward pick (cards off, v2.60)');
ok((await page.textContent('#btnAgain')) === 'BACK TO KHEMET', 'BACK TO KHEMET button');
await page.tap('#btnAgain'); await page.waitForTimeout(900);
ok(await sceneId() === 'khemet-won', 'ending scene back in Khemet');
await tapThrough();
ok((await page.textContent('#xCount')).includes('BOSS ✓'), 'counter: ' + await page.textContent('#xCount'));
await page.waitForTimeout(500); await shot('end');
// Back to Ashford through the south gate.
await tp(15.5, 21.6); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('TRAVEL'), 'south gate TRAVEL');
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'ashford', 4000), 'back in Ashford');
await page.waitForTimeout(900);
b = await me(); ok(Math.hypot(b.x - 5.5, b.z - 3.3) < 0.3, 'arrived at the Khemet gate in Ashford');
ok(!(await sceneId()), 'no repeated scenes');

const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]'));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
