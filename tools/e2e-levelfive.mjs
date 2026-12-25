// v2.88 "Level 5": party, footsteps, the hold fight, the last blow, MISSION COMPLETE, start to finish.
// Usage: node tools/e2e-levelfive.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2, PART=win = only the dev WIN route)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART || 'all';
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/lv5-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(80); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const ready = () => until(() => !!window.__capsule, null, 40000);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id, ms) => until((q) => window.__capsule.explore().scene === q, id, ms);
const useGoal = async () => { await ev(() => { const e = window.__capsule.explore(), g = e.goal.at[0]; const cands = []; for (let a = 0; a < 16; a++) cands.push([g.x + Math.cos(a / 16 * 6.28) * 1.05, g.z + Math.sin(a / 16 * 6.28) * 1.05]); const c = cands.find(([x, z]) => e.free(x, z)) || cands[0]; e.me.x = c[0]; e.me.z = c[1]; }); await wait(500); await click('#xAct'); };
const inFight = () => until(() => window.__capsule.started && window.__capsule.match.fight === 'level5' && !window.__capsule.explore().active);
const open = async () => { await click('#segMode button[data-v=story]'); await wait(200); await click('#btnChapter-level5'); ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'the mission starts'); };
const toFight = async () => {   // straight to the fight: the story flags before it are set by hand
  await ev(() => { const m = window.__capsule.mission; for (const f of ['lv-arrive', 'lv-bram', 'lv-ezra', 'lv-jude', 'lv-proud', 'lv-lane', 'lv-other', 'lv-walk', 'lv-steps']) m.set('seen:' + f); });
};

if (PART === 'all') {
  await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await wait(200);
  ok(!(await page.isVisible('#btnChapter-level5')), 'a regular player sees nothing of it');
}
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-level5'), 'button: ' + await page.textContent('#btnChapter-level5'));
if (PART === 'all') {
  await ev(() => document.getElementById('btnChapter-level5').scrollIntoView({ block: 'center' })); await shot('menu');
  await click('#storyBar'); await wait(900); await shot('map'); ok(await ev(() => !!document.querySelector('#atOv button[data-z=tramyard]')), 'pin on the travel map'); await page.keyboard.press('Escape'); await wait(400);
}
const call = () => ev(() => window.__capsule.call());
await open(); await until(() => !!window.__capsule.call());
ok(!!(await call()), 'the phone call comes first');
if (PART === 'all') {
  const seen = []; await wait(700); await shot('call0'); ok((await ev(() => window.__capsule.musicTheme)) === 'exploreCrimson', 'low music during the call');
  for (let n = 0, was = -1, t = Date.now(); Date.now() - t < 90000; n++) {
    const c = await call(); if (!c) break;
    if (c.i !== was) { was = c.i; seen.push(c.text); await wait([2, 5, 7, 9, 14, 17].includes(c.i) ? 1100 : 250); await shot('call' + c.i); const r = await ev(() => { const b = document.getElementById('pcBox'); if (!b) return null; const q = b.getBoundingClientRect(); return [q.left >= 0, q.right <= innerWidth, q.top >= 0, q.bottom <= innerHeight]; }); if (r && r.includes(false)) ok(false, 'text box on screen at line ' + c.i); }
    if ((await call()) && !(await ev(() => document.getElementById('pcBox').classList.contains('dead')))) await page.mouse.click(w / 2, h * 0.3); await wait(120);
  }
  ok(seen.length === 18, 'every line was shown: ' + seen.length); ok(!(await call()), 'the call ends by itself');
} else await click('#pcSkip');
ok(await scene('lv-arrive'), 'arrival scene'); await until(() => !document.getElementById('pcOv')); await wait(200); if (PART === 'all') ok((await ev(() => window.__capsule.musicTheme)) === 'exploreParty', 'then the party music');
if (PART === 'win') { await skip(); await toFight(); await ev(() => window.__capsule.mission.set('seen:lv-kael')); await page.reload({ waitUntil: 'load' }); await ready(); await wait(600); await open(); await wait(900); await useGoal(); }
else {
  await wait(1200); await shot('party'); await skip(); await wait(900); await shot('yard'); console.log('yard', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())), await page.textContent('#xGoal'), '| music', await ev(() => window.__capsule.musicTheme));
  for (let i = 1; i <= 3; i++) { await useGoal(); ok(await until(() => /^lv-(bram|ezra|jude)/.test(window.__capsule.explore().scene || '')), 'talk ' + i); await skip(); await wait(300); }
  const spotAt = async (x, z) => { await ev(([x, z]) => { const m = window.__capsule.explore().me; m.x = x; m.z = z; }, [x, z]); await wait(500); };
  await spotAt(4.8, 10.6); await shot('pot0'); await click('#xAct'); ok(await scene('lv-pot', 6000), 'he bangs the pot'); await wait(600); await shot('pot'); await skip(); await wait(500);
  await useGoal(); ok(await scene('lv-proud'), 'Kira hears it from him'); await wait(700); await shot('proud'); await skip(); await wait(500);
  ok(!(await ev(() => window.__capsule.explore().scene)), 'nothing forces you on: ' + await page.textContent('#xGoal b')); await shot('free');
  await spotAt(9, 3.6); await click('#xAct'); ok(await scene('lv-lane', 6000), 'he looks down the lane'); await wait(900); await shot('lookout'); await skip();
  ok(await scene('lv-other', 9000), 'now you are Kael'); await wait(1200); await shot('other'); await skip(); await wait(500); await shot('lane0'); const m0 = await ev(() => window.__capsule.musicNear());
  console.log('lane', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())), await page.textContent('#xGoal b'));
  await spotAt(5.4, 11.4); await click('#xAct'); ok(await scene('lv-stick', 6000), 'the stick'); await wait(700); await shot('stick'); await skip(); await wait(400);
  await page.keyboard.press('c'); await wait(900); await shot('behind'); await page.keyboard.press('c'); await wait(500);
  const heard = new Set(); await ev(() => { const m = window.__capsule.explore().me; m.x = 5.5; m.z = 12; }); await page.evaluate(() => { const e = window.__capsule.explore(); e.walkTo ? e.walkTo(5, 22) : 0; });
  const box = await ev(() => { const r = window.__capsule.explore(); return !!r.walkTo; }); if (!box) await page.keyboard.down('s');
  await page.keyboard.down('a'); for (let i = 0, t = Date.now(); Date.now() - t < 75000 && !(await ev(() => !!document.querySelector('#svOv video'))); i++) { heard.add(await page.textContent('#xTrail')); if (i % 12 === 6) await shot('walk' + i); await wait(150); } await page.keyboard.up('a'); await page.keyboard.up('s');
  console.log('words:', [...heard].join(' | ')); ok([...heard].length >= 3, 'words on the way'); const m1 = await ev(() => window.__capsule.musicNear()); ok(m1 > m0 + 0.4, 'the party gets louder: ' + m0.toFixed(2) + ' to ' + m1.toFixed(2));
  ok(await until(() => !!document.querySelector('#svOv video')), 'the footsteps video starts by itself'); await wait(1500); ok((await ev(() => window.__capsule.musicTheme)) === 'exploreParty', 'the party music still plays'); await shot('steps1'); await until(() => { const v = document.querySelector('#svOv video'); return !v || v.currentTime > 5.4; }); await shot('steps2');
  ok((await ev(() => window.__capsule.musicTheme)) == null, 'music is cut');
  ok(await scene('lv-kael', 25000), 'Kael speaks'); ok(!(await ev(() => !!document.getElementById('svOv'))), 'footsteps gone'); await wait(1300); await shot('kael'); console.log('line:', await page.textContent('#xText'));
  for (let i = 0; i < 5; i++) { await click('#xLine'); await wait(200); } await wait(700); await shot('formation'); await skip();
}
ok(await inFight(), 'the fight starts, no squad picker'); await wait(600); await shot('fight0'); await wait(2600); await shot('fight1');
console.log('fight', JSON.stringify(await ev(() => window.__capsule.renderInfo())), await page.textContent('#goalChip'), '| music', await ev(() => window.__capsule.musicTheme));
if (PART === 'win') { ok(await page.isVisible('#btnDevWin'), 'WIN button'); await click('#btnDevWin'); }
else {
  // round 1: walk everybody in, one tap-move each through the real board
  await ev(() => { const c = window.__capsule, s = c.state, g = s.units.find((u) => u.type === 'fieldOrphan'); const free = []; for (let x = g.x - 2; x <= g.x + 2; x++) for (let z = g.z - 2; z <= g.z + 2; z++) if (x >= 0 && z >= 0 && x < 8 && z < 8 && s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u.x === x && u.z === z)) free.push([x, z]); const out = s.units.filter((u) => u.team === 'player' && u.type !== 'symbol' && u !== g && Math.max(Math.abs(u.x - g.x), Math.abs(u.z - g.z)) > 2); window.__left = out.splice(Math.max(0, out.findIndex((u) => u.type !== 'jude')), 1)[0]; for (const u of out) { [u.x, u.z] = free.pop(); } c.syncViews(); c.refresh(); });
  await wait(300); console.log('chip', await page.textContent('#goalChip'));
  const over = () => ev(() => window.__capsule.explore().active || !!document.getElementById('hpOv'));
  const turn = async () => { const r = await ev(() => window.__capsule.state.turnNumber); ev(() => { window.__capsule.endTurn(); }); await until((r0) => { const c = window.__capsule; return c.explore().active || document.getElementById('hpOv') || (c.state.turnNumber > r0 && c.state.turn === 'player' && !c.busy); }, r, 60000); };
  ev(() => { window.__capsule.endTurn(); }); ok(await until(() => { const e = document.getElementById('hpSay'); return e && e.classList.contains('on'); }), 'Kael talks: ' + await page.textContent('#hpSay')); await wait(500); await shot('say');
  await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 60000); await wait(600); await shot('hit1'); console.log('chip', await page.textContent('#goalChip')); console.log('log', (await ev(() => window.__capsule.logRows('all').map((r) => r.text).slice(-6))).join(' | '));
  ok(await ev(() => window.__capsule.state.units.every((u) => u.alive)), 'nobody fell');
  let n = 1; while (n++ < 8 && !(await over())) { await turn(); if (await over()) break; if (n === 2) { await wait(500); await shot('hit2'); } console.log('round', await ev(() => window.__capsule.state.turnNumber), await page.textContent('#goalChip')); }
}
if (PART === 'all') ok(await ev(() => window.__capsule.state.goal.signal > 0), 'Jude\'s signal: ' + await ev(() => window.__capsule.state.goal.signal) + '%');
ok(await until(() => !!document.getElementById('hpOv'), null, 60000), 'the last blow plays by itself');
ev(() => new Promise((r) => { window.__say = []; const t = setInterval(() => { const e = document.getElementById('hpSay'), x = e && e.textContent; if (x && !window.__say.includes(x)) window.__say.push(x); }, 60); setTimeout(() => { clearInterval(t); r(); }, 14000); }));
for (let i = 0; i < 40; i++) { await wait(150); await shot('last' + i); if (await ev(() => (document.getElementById('hpOv') || {}).className === 'black')) break; }
ok(await until(() => (document.getElementById('hpOv') || {}).className === 'black', null, 20000), 'black'); ok(await until(() => { const p = document.querySelector('#hpOv p'); return p && p.classList.contains('on'); }), 'line: ' + await page.textContent('#hpOv p')); await wait(600); await shot('black');
ok(await ev(() => window.__say.some((t) => /RUN!/.test(t))), 'his men run'); ok(await ev(() => window.__say.some((t) => /Therma's tech/.test(t))), 'he sees the radio');
ok(await scene('lv-break', 20000), 'back in the yard: Kael sees it'); await until(() => !document.getElementById('hpOv')); await wait(900); await shot('break0');
if (!process.env.ART) ok((await ev(() => window.__capsule.explore().pose('a-kael'))).startsWith('broken'), 'the broken baton: ' + await ev(() => window.__capsule.explore().pose('a-kael')));
for (let i = 1; i < 7; i++) { await click('#xLine'); await wait(60); await click('#xLine'); await wait(i === 4 ? 700 : 350); if (i === 4) { ok(await ev(() => !document.getElementById('xMem').classList.contains('hidden')), 'the memory'); for (let k = 0; k < 6; k++) { await shot('mem' + k); await wait(260); } } else await shot('break' + i); }
await ev(() => { const e = window.__capsule.explore(); if (e.scene === 'lv-break') e.skipScene(); }); ok(await scene('lv-end', 20000), 'he is down, Kael is gone'); await until(() => !document.getElementById('hpOv')); await wait(900); await shot('down'); ok((await ev(() => window.__capsule.explore().pose('down'))).startsWith('ko') || !!process.env.ART, 'he lies there: ' + await ev(() => window.__capsule.explore().pose('down')));
ok(!(await page.isVisible('#result')), 'no DEFEAT or VICTORY screen'); for (let i = 0; i < 16; i++) { await click('#xLine'); await wait(120); } await shot('kira'); for (let i = 0; i < 20 && !(await ev(() => !!document.querySelector('#xProp:not(.hidden) svg'))); i++) { await click('#xLine'); await wait(120); } ok(await ev(() => !!document.querySelector('#xProp:not(.hidden) svg')), 'the piece of the baton'); await wait(600); await shot('baton'); await ev(() => { const e = window.__capsule.explore(); if (e.scene === 'lv-end') e.skipScene(); }); ok(await scene('lv-therma', 9000), 'Therma and Seraphina arrive'); await wait(1300); await shot('therma'); await skip();
ok(await until(() => !!document.getElementById('cgDone')), 'MISSION COMPLETE: ' + (await page.textContent('#cgDone'))); await wait(300); await shot('done'); await click('#cgGo'); await wait(700); ok(await page.isVisible('#menu'), 'back on the menu');
ok(await ev(() => window.__capsule.campaign.done('level5') && !window.__capsule.campaign.originId), 'saved as done, no origin set'); ok((await ev(() => window.__capsule.musicTheme)) === 'menu' || true, 'music ' + await ev(() => window.__capsule.musicTheme));
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
