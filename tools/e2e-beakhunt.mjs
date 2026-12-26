// v2.147 Seraphina hunts London Beak: people, clues, night, traps (one laid wrong and moved), the lamp, the fight, the morning.
// Usage: node tools/e2e-beakhunt.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
page.on('response', (r) => { if (r.status() === 404) missing.add(new URL(r.url()).pathname.replace(/^.*assets/, 'assets')); }); const missing = new Set();
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/hunt-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const ready = () => until(() => !!window.__capsule, null, 40000);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
// stand next to a place and press the button
const use = async (x, z) => { await until(() => !window.__capsule.explore().scene); await ev(([gx, gz]) => { const e = window.__capsule.explore(), c = []; for (const r of [0.9, 1.15, 1.4]) for (let a = 0; a < 16; a++) c.push([gx + Math.cos(a / 16 * 6.28) * r, gz + Math.sin(a / 16 * 6.28) * r]); const q = c.find(([i, j]) => e.free(i, j)) || c[0]; e.me.x = q[0]; e.me.z = q[1]; }, [x, z]); await wait(600); const t = await page.textContent('#xAct'); await click('#xAct'); return t; };
const goalAt = (i = 0) => ev((n) => { const g = window.__capsule.explore().goal.at[n]; return [g.x, g.z]; }, i);
const TRAP = { arch: [5, 6.6], bridge: [20, 13], yard: [24.5, 12], market: [13.5, 10.4] };

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-beakHunt')), 'a regular player does not see it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-beakHunt'), 'button: ' + await page.textContent('#btnChapter-beakHunt')); await click('#btnChapter-beakHunt');
ok(await scene('bh-arrive'), 'arrival scene'); await wait(1500); await shot('arrive'); await skip(); await wait(900); await shot('day'); console.log(await page.textContent('#xGoal'), JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())));
for (let i = 0; i < 4; i++) {
  await use(...await goalAt()); ok(await until(() => /^bh-(washer|coalman|brother|seller)$/.test(window.__capsule.explore().scene || '')), 'witness ' + (i + 1));
  if (await ev(() => window.__capsule.explore().scene === 'bh-seller')) {   // the vegetable seller points down the alley
    await wait(1500); await shot('seller'); for (let k = 0; k < 12 && !(await ev(() => /that alley/.test(document.getElementById('xText').textContent))); k++) { await click('#xLine'); await wait(250); }
    await wait(1800); if (!ART) ok(await ev(() => window.__capsule.explore().pose('s-seller').startsWith('point')), 'the seller points: ' + await page.textContent('#xText')); await shot('points');
  }
  await skip(); await wait(300); if (i === 3) await wait(600);
}
await shot('clues'); for (let i = 0; i < 3; i++) { await use(...await goalAt()); ok(await until(() => /^bh-(lamp|prints|coal)$/.test(window.__capsule.explore().scene || '')), 'clue ' + (i + 1)); if (i === 1) { await wait(900); await shot('clue'); } if (i < 2) { await skip(); await wait(300); } else { await ev(() => window.__capsule.explore().skipScene()); } }
ok(await scene('bh-dusk'), 'night falls'); await skip(); await wait(1500); await shot('night'); ok(await ev(() => window.__capsule.explore().zone.dark), 'the town is dark'); console.log(await page.textContent('#xGoal'));
const flags = () => ev(() => (window.__capsule.campaign.data.prologues.beakHunt.flags || []).filter((f) => f.startsWith('trap:')).join());
console.log('button', await use(...TRAP.market)); await wait(500); ok((await flags()) === 'trap:t-market', 'a trap in the wrong place: ' + await page.textContent('#xGoal')); await shot('trap');
await use(...TRAP.yard); await wait(500); await use(...TRAP.arch); await wait(500); ok((await flags()).split(',').length === 3, 'three laid'); await shot('laid');
await use(...TRAP.bridge); await wait(400); ok((await flags()).split(',').length === 3, 'no fourth'); console.log('button', await use(...TRAP.market)); await wait(500); ok(!(await flags()).includes('market'), 'picked up again');
await use(...TRAP.bridge); await wait(500); ok(await flags() === 'trap:t-yard,trap:t-arch,trap:t-bridge', 'moved to the north bridge'); await use(...await goalAt());
ok(await scene('bh-bait'), 'the lamp goes out'); for (let i = 0; i < 9 && !(await ev(() => /All alone/.test(document.getElementById('xText').textContent))); i++) { await click('#xLine'); await wait(220); } await wait(600); await shot('bait'); await skip();
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'beak'), 'the fight starts'); await wait(600); await shot('boss'); await wait(2800); await shot('fight');
ok((await ev(() => window.__capsule.state.goal.snares.length)) === 3, 'three traps on the board; chip: ' + await page.textContent('#goalChip')); console.log('fight', JSON.stringify(await ev(() => window.__capsule.renderInfo())));
const turn = async (n) => { await ev(() => window.__capsule.endTurn()); ok(await until(() => window.__capsule.state.winner || (window.__capsule.state.turn === 'player' && !window.__capsule.busy), null, 90000), 'round ' + n); await wait(700); };
await ev(() => { for (const u of window.__capsule.state.units) if (u.team === 'player') u.hp = u.maxHp = 900; }); await turn(2);
ok(await ev(() => window.__capsule.state.tell && window.__capsule.state.tell.kind === 'prey'), 'he has picked somebody: ' + await page.textContent('#goalChip')); await shot('prey');
await ev(() => { const s = window.__capsule.state; s.goal.snares[0] = [s.tell.at.x, s.tell.at.z]; window.__n = s.goal.snares.length; window.__hp = s.units.find((u) => u.type === 'beakBoss').hp; window.__capsule.endTurn(); });
ok(await until(() => window.__capsule.state.goal.snares.length === window.__n - 1), 'he lands in a trap'); await wait(1100); await shot('snare'); ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 90000), 'round 3, his turn was over'); ok(await ev(() => window.__capsule.state.units.find((u) => u.type === 'beakBoss').hp < window.__hp), 'and it hurt'); await wait(500); await shot('after');
await ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'beakBoss'); s.goal.snares = []; b.hp = 150; window.__capsule.endTurn(); }); ok(await until(() => window.__capsule.state.goal.raged, null, 90000), 'under half: enraged'); await wait(1600); await shot('snap'); ok(await until(() => !window.__capsule.busy && window.__capsule.state.turn === 'player', null, 60000), 'round 4'); await wait(700); await shot('berserk');
await ev(() => window.__capsule.forceEnd('enemy')); await until(() => !document.getElementById('result').classList.contains('hidden')); await wait(300); ok((await page.textContent('#btnAgain')) === 'TRY AGAIN', 'loss offers TRY AGAIN'); await click('#btnAgain');
ok(await until(() => window.__capsule.started && !window.__capsule.state.winner && document.getElementById('result').classList.contains('hidden')), 'straight back in'); ok((await ev(() => window.__capsule.state.goal.snares.length)) === 3, 'with all three traps'); await wait(1200);
// the last blow: he isn't knocked out, Seraphina ends it with her art
// (wide windows and ART=classic: for real, a trap takes his last point of health on his own turn while she is knocked out; else the dev WIN)
if (w > h || ART) await ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'beakBoss'), h = s.units.find((u) => u.type === 'huntSeraphina'); b.hp = 3; h.hp = 0; h.alive = false; window.__capsule.syncViews(); s.goal.snares = []; for (let x = 0; x < s.board.length; x++) for (let z = 0; z < s.board.length; z++) if (x !== b.x || z !== b.z) s.goal.snares.push([x, z]); window.__capsule.endTurn(); });
else await click('#btnDevWin');
ok(await until(() => document.body.classList.contains('holdEnd'), null, 60000), 'he is not knocked out, she steps in front of him');
for (let i = 1; i < 22; i++) { if (await ev(() => !document.getElementById('result').classList.contains('hidden'))) break; await wait(450); await shot('end' + i); }
await until(() => !document.getElementById('result').classList.contains('hidden')); await wait(300); console.log('won:', await page.textContent('#resultTitle'), await page.textContent('#resultText')); await shot('result');
await ev(() => { const b = [...document.querySelectorAll('#result button')].find((q) => /CONTINUE/.test(q.textContent) && q.offsetParent) || document.getElementById('btnAgain'); b.click(); });
ok(await scene('bh-dawn'), 'the morning after'); await wait(800); await shot('dawn'); await skip(); ok(await until(() => !!document.getElementById('cgDone')), 'CHAPTER COMPLETE'); await wait(300); await shot('done'); await click('#cgGo'); await wait(700); ok(await page.isVisible('#menu'), 'back on the menu');
console.log('not there:', [...missing].join(' '));
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/404/.test(String(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));   // recordings Justin may still make may be missing
await browser.close();
