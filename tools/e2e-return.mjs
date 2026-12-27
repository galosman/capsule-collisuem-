// v2.85 Return to Aethel: clues, the run over falling ground, the serpent fight with the crumbling quay, start to finish.
// Usage: node tools/e2e-return.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/ret-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const ready = () => until(() => !!window.__capsule, null, 40000);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const useGoal = async () => { await ev(() => { const e = window.__capsule.explore(), g = e.goal.at[0]; const cands = []; for (let a = 0; a < 16; a++) cands.push([g.x + Math.cos(a / 16 * 6.28) * 1.05, g.z + Math.sin(a / 16 * 6.28) * 1.05]); const c = cands.find(([x, z]) => e.free(x, z)) || cands[0]; e.me.x = c[0]; e.me.z = c[1]; }); await wait(500); await click('#xAct'); };

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600);
await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter')), 'a regular player sees no new chapter');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter'), 'button: ' + await page.textContent('#btnChapter')); await ev(() => document.getElementById('btnChapter').scrollIntoView({ block: 'center' })); await shot('menu');
await click('#storyBar'); await wait(900); await shot('map'); ok(await ev(() => !!document.querySelector('#atOv button[data-z=aethelRuins]')), 'pin on the travel map');
await page.keyboard.press('Escape'); await wait(400); await click('#btnChapter');
ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'the mission starts'); ok(await scene('ret-arrive'), 'arrival scene'); await wait(1000); await shot('arrive'); await skip(); await wait(900); await shot('ruins');
console.log('ruins', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())), await page.textContent('#xGoal'));
for (let i = 1; i <= 3; i++) { await useGoal(); const id = await until(() => /^ret-clue/.test(window.__capsule.explore().scene || '')); ok(id, 'clue ' + i + ' found'); if (i === 1) { await wait(900); await shot('clue'); } await skip(); await wait(300); }
await useGoal(); ok(await scene('ret-last'), 'under the wheel'); await wait(400); for (let i = 0; i < 6 && !(await page.isVisible('#xProp')); i++) { await click('#xLine'); await wait(200); } ok(await page.isVisible('#xProp svg'), 'close-up of the watch'); await wait(1500); await shot('watch'); for (let i = 0; i < 9 && (await page.isVisible('#xProp')); i++) { await click('#xLine'); await wait(200); } ok(!(await page.isVisible('#xProp')), 'and it goes away again'); await skip();
ok(await until(() => !!window.__capsule.explore().flee), 'the run starts'); await wait(700); await shot('run0');
// stand still: you fall in and start over, unhurt
ok(await until(() => !window.__capsule.explore().flee, null, 60000), 'standing still: the ground goes'); ok(await until(() => { const f = window.__capsule.explore().flee; return f && f.front - f.d > 9; }), 'and you start again');
await ev(() => { window.__run = setInterval(() => { const e = window.__capsule.explore(), g = e.goal && e.goal.at[0]; if (e.flee && g && !e.scene) e.tapGround(g.x, g.z); }, 300); });
await wait(2600); await shot('run1'); await wait(2500); await shot('run2'); console.log('running', JSON.stringify(await ev(() => window.__capsule.explore().flee)));
ok(await until(() => window.__capsule.explore().scene === 'ret-serpent', null, 90000), 'reached the pier on foot'); await ev(() => clearInterval(window.__run)); await wait(700); await shot('pier');
for (let i = 0; i < 8; i++) { await click('#xLine'); await wait(150); if (i === 5) await shot('radio'); } for (let i = 0; i < 6 && !(await ev(() => /way out/.test(document.getElementById('xScene').textContent))); i++) { await click('#xLine'); await wait(150); } await wait(1300); await shot('serpent'); await skip();
ok(await until(() => !!document.querySelector('#svOv.fill')), 'her intro plays before the fight'); await wait(1800); await shot('intro'); console.log('intro', JSON.stringify(await ev(() => { const v = document.querySelector('#svOv video'); return v ? { t: v.currentTime, muted: v.muted, w: v.videoWidth } : 'still picture'; }))); await click('#svSkip');
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'serpent'), 'the fight starts by itself, no picker'); await wait(500); await shot('boss'); await wait(3000); await shot('fight');
ok((await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player' && u.type !== 'symbol').map((u) => u.type).sort().join())) === 'bram,kira,talia', 'Kira, Bram and Talia fight');
console.log('fight', JSON.stringify(await ev(() => window.__capsule.renderInfo())), await page.textContent('#goalChip'));
const turn = async (n) => { await ev(() => window.__capsule.endTurn()); ok(await until(() => window.__capsule.state.winner || (window.__capsule.state.turn === 'player' && !window.__capsule.busy), null, 90000), 'round ' + n); await wait(900); };
const water = () => ev(() => window.__capsule.state.board.flat().filter((t) => t === 'Water').length), w0 = await water();
await turn(2); await shot('cracks'); const d = await ev(() => window.__capsule.state.doomed.length); ok(d > 0, d + ' tiles crack; chip: ' + await page.textContent('#goalChip'));
await ev(() => { const c = window.__capsule, s = c.state, t = s.doomed[0], u = s.units.find((q) => q.team === 'player' && q.type === 'talia') || s.units.find((q) => q.team === 'player' && q.type !== 'symbol'); if (!s.units.some((q) => q.alive && q.x === t.x && q.z === t.z)) { u.x = t.x; u.z = t.z; } for (const q of s.units) if (q.team === 'player') q.hp = q.maxHp = 400; s.units.find((q) => q.type === 'aethelSerpent').hp = 100; });
await turn(3); await shot('fallen'); ok(await ev(() => window.__capsule.state.tell && window.__capsule.state.tell.kind === 'wave'), 'a wave is shown: ' + await page.textContent('#goalChip')); const hp3 = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player').reduce((n, u) => n + u.hp, 0)); ok((await water()) === w0 + d, 'they are water now'); ok(await ev(() => window.__capsule.state.goal.raged), 'hurt serpent is furious');
await ev(() => window.__capsule.endTurn()); await wait(900); await shot('wave'); ok(await until(() => window.__capsule.state.winner || (window.__capsule.state.turn === 'player' && !window.__capsule.busy), null, 90000), 'round 4'); ok(await ev((n) => window.__capsule.state.units.filter((u) => u.team === 'player').reduce((m, u) => m + u.hp, 0) < n, hp3), 'the wave hurts');
await ev(() => window.__capsule.forceEnd('enemy')); await until(() => !document.getElementById('result').classList.contains('hidden')); await wait(300); ok((await page.textContent('#btnAgain')) === 'TRY AGAIN', 'loss offers TRY AGAIN'); await click('#btnAgain'); ok(await until(() => window.__capsule.started && !window.__capsule.state.winner && document.getElementById('result').classList.contains('hidden')), 'straight back in'); await wait(1800);
await ev(() => window.__capsule.quit()); await wait(900); ok(await ev(() => window.__capsule.explore().active), 'quit goes back to the pier'); await shot('back');
await wait(1500); ok(await ev(() => window.__capsule.explore().active), 'and stays there until you go'); await useGoal(); ok(await until(() => window.__capsule.started && !window.__capsule.explore().active), 'you can face it again'); await until(() => window.__capsule.started && window.__capsule.match.fight === 'serpent'); await wait(1200);
ok(await page.isVisible('#btnDevWin'), 'WIN button'); // beaten by a real hit: it sinks out of sight, it doesn't die
await ev(() => { const c = window.__capsule, s = c.state, b = s.units.find((u) => u.type === 'aethelSerpent'), k = s.units.find((u) => u.type === 'kira'); b.hp = 1; const free = [];
  for (let x = b.x - 2; x < b.x + 4; x++) for (let z = b.z; z < b.z + 4; z++) if (s.board[z] && ['Plains', 'Ash'].includes(s.board[z][x]) && !s.units.some((u) => u.alive && u !== k && u.x === x && u.z === z) && !(x >= b.x && x < b.x + 2 && z >= b.z && z < b.z + 2)) free.push([Math.max(b.x - x, x - b.x - 1, z - b.z - 1), x, z]); free.sort((p, q) => p[0] - q[0]); if (free[0]) { k.x = free[0][1]; k.z = free[0][2]; } c.syncViews(); window.__hit = c.attack(k.id, b.id); });
ok(await until(() => { const c = window.__capsule, b = c.state.units.find((u) => u.type === 'aethelSerpent'); return !b.alive && c.views.get(b.id).root.position.y < -0.8; }, null, 15000), 'the serpent sinks'); await shot('sinks');
ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'won: ' + await page.textContent('#resultTitle')); await wait(300); await shot('result');
await ev(() => { const b = [...document.querySelectorAll('#result button')].find((q) => /CONTINUE/.test(q.textContent) && q.offsetParent) || document.getElementById('btnAgain'); b.click(); });
ok(await scene('ret-end'), 'ending scene'); await wait(700); await shot('end'); await skip();
ok(await until(() => !!document.getElementById('cgDone')), 'CHAPTER COMPLETE'); await wait(300); await shot('done'); await click('#cgGo'); await wait(700); ok(await page.isVisible('#menu'), 'back on the menu');
ok(await ev(() => window.__capsule.campaign.done('aethelReturn') && !window.__capsule.campaign.originId), 'saved as done, no origin set');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
