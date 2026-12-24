// v2.82 test: the dev-only instant win pill in story fights (wild pack on either side's turn, boss, prologue fights).
// Usage: node tools/e2e-instantwin.mjs W H tag   (URL env = the live site, without ?dev)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DSF || 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(150); } return false; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/iwin-${tag}-${n}.png` });
const click = (s) => ev((q) => document.querySelector(q).click(), s);
const go = async (q = '') => { await page.goto(base + q, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 }); await wait(700); };
const seen = () => page.isVisible('#btnDevWin');
const skip = async () => { await wait(400); for (let i = 0; i < 12 && await ev(() => !!window.__capsule.explore().scene); i++) { await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const result = () => until(() => !document.getElementById('result').classList.contains('hidden'));
const fightOn = () => until(() => window.__capsule.started && !window.__capsule.state.winner && !window.__capsule.explore().active);
const beside = (g) => ev((g) => { const e = window.__capsule.explore(); for (const r of [1.05, 1.4]) for (let a = 0; a < 16; a++) { const x = g.x + Math.cos(a / 16 * 6.28) * r, z = g.z + Math.sin(a / 16 * 6.28) * r; if (e.free(x, z)) { e.stop(); e.me.x = x; e.me.z = z; return; } } }, g);
const wild = async (id) => {   // walk up to it; packs jump you, a boss waits for CHALLENGE
  await beside(await ev((q) => { const c = window.__capsule.explore().zone.encounters.find((x) => x.id === q); return { x: c.x, z: c.z }; }, id)); await wait(500);
  if (await ev(() => !window.__capsule.started && !window.__capsule.explore().scene) && await page.isVisible('#xAct')) await click('#xAct');
  await skip(); ok(await fightOn() && await ev((q) => window.__capsule.match.enc === q, id), id + ': fight starts'); await wait(2500);
};

/* regular player, and a skirmish with cheats on: no button */
await go(); ok(!(await page.locator('#btnDevWin').count()), 'a regular player has no WIN button');
await go('?dev');
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await fightOn(); await wait(1500);
ok(!(await seen()), 'no WIN button in a skirmish'); await ev(() => window.__capsule.quit()); await wait(500);

/* wild pack: your turn, then in the middle of the enemy's turn */
await click('#segMode button[data-v=story]'); await wait(200); await ev(() => window.__capsule.explore().save.setWhere('ashford')); await click('#btnStart'); await until(() => window.__capsule.explore().active); await skip();
ok(!(await seen()), 'hidden while walking');
await wild('ash-ember'); ok(await seen(), 'WIN button in a wild fight'); await shot('wild');
const gold = await ev(() => window.__capsule.explore().save.gold);
await page.tap('#btnDevWin'); ok(await result(), 'result: ' + await page.textContent('#resultTitle')); ok(!(await seen()), 'button gone after the win');
ok(await ev((g) => { const s = window.__capsule.explore().save; return s.cleared('ash-ember') && s.gold > g; }, gold), 'counted as cleared, gold paid');
await click('#btnAgain'); await until(() => window.__capsule.explore().active); await skip();
await wild('ash-scrappers'); await until(() => !window.__capsule.busy);
await click('#btnEnd'); await wait(300); if (await ev(() => window.__capsule.state.turn === 'player')) await click('#btnEnd');
ok(await until(() => window.__capsule.state.turn === 'enemy'), 'enemy turn running'); await wait(600);
await page.tap('#btnDevWin'); ok(await result(), 'won during the enemy turn: ' + await page.textContent('#resultTitle')); await wait(2500);
ok(await ev(() => window.__capsule.state.winner === 'player' && window.__capsule.profile.recruits.includes('scrapper')), 'still a win, Scrapper recruited');
await click('#btnAgain'); await until(() => window.__capsule.explore().active); await skip(); await click('#xMenu'); await wait(400);

/* boss: the scene after it plays */
await ev(() => window.__capsule.explore().save.setWhere('khemet')); await click('#btnStart'); await until(() => window.__capsule.explore().zone.id === 'khemet'); await skip();
await wild('khe-boss'); ok(await seen(), 'WIN button in a boss fight'); await shot('boss');
await page.tap('#btnDevWin'); await result(); ok((await page.textContent('#resultTitle')) === 'BOSS DEFEATED', 'boss: ' + await page.textContent('#resultTitle'));
await click('#btnAgain'); ok(await until(() => !!window.__capsule.explore().scene), 'the scene after the boss plays: ' + await ev(() => window.__capsule.explore().scene)); await skip();
await click('#xMenu'); await wait(400);

/* prologue: real walk to each fight, one tap, mission goes on to the end */
const useGoal = async () => { const g = await ev(() => { const q = window.__capsule.explore().goal; return q && q.at && q.at[0] ? { x: q.at[0].x, z: q.at[0].z } : null; }); if (g) await beside(g); };
await ev(() => { window.__capsule.campaign.setHero && window.__capsule.campaign.setHero({ name: 'Ro' }); });
await click('#btnOrigins'); await wait(500); await click('#cgOv [data-o=orphan]'); await ev(() => { document.getElementById('cgName').value = 'Ro'; document.querySelector('#cgOv [data-p="1"]').click(); }); await click('#cgGo');
ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'Cellar prologue starts');
let fights = 0, done = false;
for (let i = 0; i < 90 && !done; i++) {
  await skip();
  if (await ev(() => !document.querySelector('#cgOv').classList.contains('hidden') && !!document.querySelector('#cgGo'))) { await click('#cgGo'); await wait(1200); }
  if (await ev(() => window.__capsule.started && !window.__capsule.state.winner && window.__capsule.match.mode === 'mission')) {
    await wait(2500); ok(await seen(), 'WIN button in prologue fight ' + await ev(() => window.__capsule.match.fight)); await shot('prologue');
    await page.tap('#btnDevWin'); await result(); ok(true, 'prologue result: ' + await page.textContent('#resultTitle') + ' / ' + await page.textContent('#resultText')); fights++; await click('#btnAgain'); await wait(600);
  }
  if (await ev(() => !!document.getElementById('wmOv'))) { done = true; break; }
  if (await ev(() => window.__capsule.explore().active)) { await useGoal(); await wait(300); if (await page.isVisible('#xAct')) await click('#xAct'); }
}
ok(fights > 0 && done, 'prologue runs on to its ending (world map)'); await shot('end');
const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]')); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
