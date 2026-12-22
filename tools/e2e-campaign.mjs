// v2.65 Story prologues: Origin Select, Kael's Aethel Harbor and the Cellar, start to finish.
// Usage: node tools/e2e-campaign.mjs 390 844 portrait   (URL env var for the live site, PART=kael|orphan)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART || '';
const URL = (process.env.URL || 'http://game.test/index.html') + '?dev';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/camp-${tag}-${n}.png` });
const until = async (f, a, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(150); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
// put the hero next to the goal and use it
const useGoal = async () => { await ev(() => { const e = window.__capsule.explore(), g = e.goal.at[0]; const cands = []; for (let a = 0; a < 16; a++) cands.push([g.x + Math.cos(a / 16 * 6.28) * 1.05, g.z + Math.sin(a / 16 * 6.28) * 1.05]); const c = cands.find(([x, z]) => e.free(x, z)) || cands[0]; e.me.x = c[0]; e.me.z = c[1]; }); await wait(500); await click('#xAct'); };

const begin = async (o, played) => {
  await click('#segMode button[data-v=story]'); await wait(200);
  ok(await page.isVisible('#btnOrigins'), 'prologue button in story mode (dev)'); await click('#btnOrigins'); await wait(400);
  ok(await page.isVisible('#cgOv .cgO'), 'Origin Select opens');
  ok((await ev(() => document.querySelectorAll('#cgOv .cgO button.lock').length)) === 4, 'four origins locked');
  await ev(({ o, played }) => { document.querySelector(`#cgOv [data-o=${o}]`).click(); document.getElementById('cgName').value = 'Ro'; document.querySelector(`#cgOv [data-p="${played ? 1 : 0}"]`).click(); }, { o, played });
  await shot(o + '-origins'); await click('#cgGo');
  ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'mission starts');
};
const fight = async (id) => {
  await useGoal();
  ok(await until(() => !document.querySelector('#cgOv').classList.contains('hidden')), id + ': squad picker'); await wait(300); await shot(id + '-squad'); await click('#cgGo');
  ok(await until((q) => window.__capsule.started && window.__capsule.match.fight === q, id), id + ': fight starts'); await wait(3000); await shot(id + '-fight');
};
const win = async () => { await ev(() => window.__capsule.forceEnd('player')); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'result screen: ' + await page.textContent('#resultTitle')); await wait(300); await shot('result'); await click('#btnAgain'); await wait(900); };

await page.goto(URL, { waitUntil: 'load' }); await wait(1500);
await until(() => !!window.__capsule, null, 40000); await wait(500);
console.log('version', await ev(() => window.__capsule.version));

if (PART !== 'orphan') {
  await begin('kael', false);
  ok(await scene('kael-arrive'), 'arrival scene'); await wait(900); await shot('kael-arrive'); await skip(); await wait(500); await shot('kael-hub');
  console.log('hub', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())), await page.textContent('#xGoal'));
  ok(await page.isVisible('#xGoal'), 'objective line');
  await useGoal(); ok(await scene('kael-orin'), 'Orin talks');
  for (let i = 0; i < 2; i++) { await until(() => window.__capsule.spriteLoadsLeft() === 0); await click('#xLine'); await wait(120); } await wait(450); await shot('kael-stick'); await skip();
  await useGoal(); ok(await scene('kael-clerk'), 'clerk talks'); await skip();
  await fight('quay');
  ok(await ev(() => { const s = window.__capsule.state, v = window.__capsule.views.get(s.units.find((u) => u.type === 'kaelYoung').id); return v.ink.entry.canvas.src.includes('kaelYoung'); }), 'clean clothes on the quay');
  console.log('fight', JSON.stringify(await ev(() => window.__capsule.renderInfo())));
  const tip = () => ev(() => { const e = document.getElementById('hint'); return e.classList.contains('coach') ? e.textContent : ''; });
  ok((await tip()).includes('Kael'), 'first tip: ' + await tip());
  await ev(() => { const c = window.__capsule; c.select(c.state.units.find((u) => u.type === 'kaelYoung').id); }); await wait(900);
  ok(/Blue tiles/.test(await tip()), 'move tip: ' + await tip()); await shot('quay-tip');
  await ev(() => window.__capsule.endTurn()); 
  ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 60000), 'enemy turn plays out'); await wait(1500); await shot('quay-r2');
  // losing sends you to TRY AGAIN with the squad picker
  await ev(() => window.__capsule.forceEnd('enemy')); await until(() => !document.getElementById('result').classList.contains('hidden')); await wait(300);
  ok((await page.textContent('#btnAgain')) === 'TRY AGAIN', 'loss offers TRY AGAIN'); await click('#btnAgain'); await wait(400); ok(await page.isVisible('#cgOv .cgS'), 'squad picker again'); await click('#cgGo'); await wait(1500);
  // quitting returns to the harbor with progress kept
  await ev(() => window.__capsule.quit()); await wait(800);
  ok(await ev(() => window.__capsule.explore().active && window.__capsule.explore().goal.text.includes('collectors')), 'quit goes back to the harbor, same objective');
  await fight('quay'); await win();
  ok(await scene('kael-bell'), 'the bell scene follows the fight'); await wait(700); await shot('kael-bell'); await skip();
  ok(await until(() => !!window.__capsule.explore().chase), 'the chase starts'); await ev(() => { window.__capsule.explore().chaseLeft = 0.2; }); await wait(1600);
  ok(await until(() => { const c = window.__capsule.explore().chase; return c && c.left > 40; }), 'too slow: the chase starts over');
  await ev(() => { window.__run = setInterval(() => { const e = window.__capsule.explore(), c = e.chase; if (!c) return; const d = Math.hypot(c.x - e.me.x, c.z - e.me.z); if (d > 2) e.tapGround(c.x, c.z); }, 150); });
  await wait(3500); await shot('kael-chase');
  ok(await until(() => window.__capsule.explore().scene === 'kael-wheel', null, 56000), 'caught up at the wheelhouse on foot'); await ev(() => clearInterval(window.__run)); await wait(900); await shot('kael-wheel');
  await skip(); await wait(600); await shot('kael-crimson');
  await useGoal(); ok(await scene('kael-stoker'), 'stoker talks'); await skip();
  const outfit = () => ev(() => { const s = window.__capsule.state, v = window.__capsule.views.get(s.units.find((u) => u.type === 'kaelYoung').id); return v.ink ? v.ink.entry.canvas.src : ''; });
  await fight('wheel'); ok((await outfit()).includes('kaelTorn'), 'torn clothes in the wheel fight'); ok((await page.textContent('#goalChip')).includes('1 / 5'), 'goal chip: ' + await page.textContent('#goalChip'));
  const n0 = await ev(() => [window.__capsule.state.units.length, window.__capsule.state.board.flat().filter((t) => (t.type || t) === 'Lava').length]);
  await ev(() => window.__capsule.endTurn()); ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 90000), 'round 2 of the wheel'); await wait(1200); await shot('wheel-r2');
  const n1 = await ev(() => [window.__capsule.state.units.length, window.__capsule.state.board.flat().filter((t) => (t.type || t) === 'Lava').length, window.__capsule.views.size]);
  ok(n1[0] > n0[0] && n1[1] > n0[1], 'reinforcements + crimson: ' + n0 + ' -> ' + n1);
  // Maelstrom as the player's own ULT
  await ev(() => { const s = window.__capsule.state; s.ult.player.meter = 999; window.__capsule.select(s.units.find((u) => u.team === 'player' && u.alive).id); }); await wait(300);
  await click('#ultBtn'); await wait(600); await shot('wheel-ult'); ok((await page.textContent('#ultPanel')).toLowerCase().includes('maelstrom'), 'ULT panel: Maelstrom');
  await win(); ok(await scene('kael-end'), 'ending scene'); await skip();
  ok(await until(() => !!document.getElementById('svOv')), 'closing video opens'); await wait(1200); await shot('video'); await click('#svSkip');
  ok(await until(() => !!document.getElementById('cgDone')), 'PROLOGUE COMPLETE'); await wait(300); await shot('kael-done'); await click('#cgGo'); await wait(700);
  ok(await page.isVisible('#menu') && !(await ev(() => window.__capsule.explore().active)), 'back on the menu');
  ok(await ev(() => window.__capsule.campaign.originId === 'kael' && window.__capsule.campaign.done('kael')), 'origin saved as Kael');
  // the torn outfit + Orin's picture
  await ev(() => { window.__capsule.profile.setCommander('kael'); }); await click('#btnCommander'); await wait(500);
  ok(await page.isVisible('[data-kind=outfit]'), 'outfit row under Kael'); await ev(() => document.querySelector('[data-kind=outfit]').scrollIntoView({ block: 'center' })); await click('[data-kind=outfit] button'); await wait(500); await shot('outfit');
  ok(await ev(() => window.__capsule.profile.skinOn('kaelYoung') && window.__capsule.profile.setAvatar('npc:orin')), 'outfit worn, Orin picture set');
  await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule, null, 40000); await wait(1500);
  ok(await ev(() => window.__capsule.profile.skinOn('kaelYoung') && document.getElementById('pfMenuPic').src.includes('orin.webp')), 'both kept after a reload'); await ev(() => document.getElementById('youGroup').scrollIntoView()); await shot('orin-pic');
}
if (PART !== 'kael') {
  await begin('orphan', true);
  ok(await scene('cell-arrive'), 'cellar opens'); await wait(700); await skip(); await wait(500); await shot('cellar-hub');
  await useGoal(); ok(await scene('cell-kira'), 'Kira talks'); await skip();
  for (const k of ['bram', 'talia', 'ezra', 'jude']) { await useGoal(); ok(await until(() => window.__capsule.explore().scene), 'stranger talks: ' + k); await skip(); }
  await useGoal(); ok(await scene('cell-choice'), 'Orphan Man chooses'); await wait(700); await shot('choice'); await skip(); await wait(400); await shot('cellar-door');
  await fight('breakout'); ok(!(await ev(() => document.getElementById('hint').classList.contains('coach'))), 'no tips after YES, played before'); ok((await page.textContent('#goalChip')) === 'GET THE KEY', 'goal chip');
  await ev(() => window.__capsule.endTurn()); ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 90000), 'enemy turn'); await wait(1200); await shot('breakout-r2');
  await win(); ok(await scene('cell-end'), 'ending scene'); await wait(900); await shot('cellar-end'); await skip();
  ok(await until(() => !!document.getElementById('cgDone')), 'PROLOGUE COMPLETE'); await wait(300); await shot('orphan-done'); await click('#cgGo'); await wait(500);
}
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no page errors ' + bad.slice(0, 5).join(' | '));
await browser.close();
