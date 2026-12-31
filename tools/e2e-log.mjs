// v2.58 test (e2e-log): the battle log. Opens from ⚙ and the result screen, records moves, hits, KOs and turns,
// undo takes a move back out, filters, closes by ✕ / outside tap / Esc, starts empty in a new fight.
// Usage: node tools/e2e-log.mjs W H tag   (URL env = run against the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (process.env.URL) await page.goto(process.env.URL, { waitUntil: 'load' }); else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const all = (f) => ev((x) => window.__capsule.logRows(x), f);
const rows = async (f) => (await all(f)).filter((x) => x.kind !== 'say');   // dialog lines come at random; they have their own check
const isOpen = () => ev(() => window.__capsule.battleLog.isOpen());
const openLog = async () => { await page.tap('#btnGear'); await page.waitForTimeout(150); await ev(() => document.getElementById('setLog').scrollIntoView({ block: 'nearest' })); await page.tap('#setLog'); await page.waitForTimeout(200); };
await page.waitForFunction(() => window.__capsule && window.__capsule.state, null, { timeout: 60000 });
await page.waitForTimeout(1500);
await page.tap('#btnStart'); await page.waitForTimeout(3500);

let r = await rows();
ok(r.some((x) => x.kind === 'turn' && x.text === 'TURN 1 · YOU'), 'fight starts with a TURN 1 header');
await page.tap('#btnGear'); await page.waitForTimeout(200);
await page.screenshot({ path: `${SCRATCH}/vlog-${tag}-gear.png` });
const pb = await ev(() => { const b = document.getElementById('setPanel').getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; });
ok(pb[1] <= pb[2], '⚙ panel fits on screen ' + pb.map(Math.round));
await page.tap('#btnGear'); await page.waitForTimeout(150);

// a move, then undo
const D = 'player-flameDragon';
const n0 = (await rows()).length;
const M = await ev(() => { const c = window.__capsule; for (const u of c.state.units) { if (u.team !== 'player' || u.type === 'symbol') continue; c.select(u.id); if (c.overlayModes().some(([, m]) => m === 'move')) return u.id; } return null; });
await page.waitForTimeout(300);
const tiles = await ev(() => window.__capsule.overlayModes().filter(([, m]) => m === 'move').map(([k]) => { const [x, z] = k.split(',').map(Number), p = window.__capsule.screenOf(x, z); return { ...p, hit: (document.elementFromPoint(p.x, p.y) || {}).tagName }; }).filter((t) => t.hit === 'CANVAS'));
for (const t of tiles) { await page.touchscreen.tap(t.x, t.y); await page.waitForTimeout(1200); if ((await rows()).length > n0) break; await ev((id) => window.__capsule.select(id), M); await page.waitForTimeout(200); }
r = await rows();
ok(r.length === n0 + 1 && / (moves|uses) /.test(r[r.length - 1].text), `a move is logged (${M}): ` + r[r.length - 1].text);
await page.waitForFunction(() => !document.getElementById('btnUndo').disabled); await page.tap('#btnUndo'); await page.waitForTimeout(300);
ok((await rows()).length === n0, 'undo takes the move back out');

await ev(() => { const c = window.__capsule, d = c.chat(); d.stop(); for (let i = 0; i < 60 && !d.note('start', null, c.state.units.filter((u) => u.team === 'player').map((u) => ({ id: u.id, who: u.cmd || u.type, name: u.type, leader: !!u.cmd }))); i++) d.reset(); });
await page.waitForFunction(() => window.__capsule.logRows().some((x) => x.kind === 'say'), null, { timeout: 15000 }).catch(() => {});
ok((await all()).some((x) => x.kind === 'say'), 'spoken lines are kept: ' + ((await all()).find((x) => x.kind === 'say') || {}).text);

// a KO: the dragon attacks an enemy with 1 HP left
const duel = (foe) => ev(async ({ D, foe }) => {
  const { world } = await import(new URL('src/models.js', location.href).href), c = window.__capsule, s = c.state;
  const mv = (id, x, z) => { const u = s.units.find((q) => q.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); return u; };
  const d = mv(D, 3, 3), f = mv(foe, 3, 4); d.frozen = null; d.status = {};   // the random enemy commander may be Phattra (Life-Break)
  for (let i = 0; i < 4 && f.alive; i++) { s.ap = 4; f.hp = 1; await c.attack(D, foe); }   // the random enemy commander may shield it (Orphan Man intercepts twice)
}, { D, foe });
await duel('enemy-shadowFiend');
await page.waitForTimeout(800);
r = await rows();
const iKo = r.findIndex((x) => x.kind === 'ko');
ok(iKo > 0 && / hits /.test(r.slice(0, iKo).map((x) => x.text).join('|')) && /Shadow Fiend is knocked out/.test(r[iKo].text), 'KO row follows its hit: ' + (r[iKo] || {}).text);

// the enemy's turn, with the log open the whole time
await page.waitForFunction(() => !document.getElementById('btnEnd').disabled);
await ev(() => { document.getElementById('btnEnd').click(); document.getElementById('btnEnd').click(); });
await page.waitForTimeout(300); await openLog();
ok(await isOpen(), 'log opens from ⚙ during the enemy turn');
await page.waitForFunction(() => window.__capsule.state.turnNumber === 2 && window.__capsule.logRows().some((x) => x.text === 'TURN 2 · YOU'), null, { timeout: 120000 });
r = await rows();
const a = r.findIndex((x) => x.text === 'TURN 1 · ENEMY'), b = r.findIndex((x) => x.text === 'TURN 2 · YOU');
ok(a > 0 && b > a + 1 && r.slice(a + 1, b).some((x) => x.side === 'e'), `enemy turn recorded (${b - a - 1} rows)`);
await page.waitForTimeout(1500);
const d = await ev(() => { const l = document.getElementById('logList'), s = document.querySelector('#logOv .sheet').getBoundingClientRect(); return { n: l.children.length, end: l.scrollHeight - l.scrollTop - l.clientHeight, box: [s.left, s.top, s.right, s.bottom].map(Math.round), over: l.scrollWidth - l.clientWidth }; });
ok(d.n === (await all()).length && d.end < 45, 'open log updates live and stays at the newest line');
ok(d.box[0] >= 0 && d.box[1] >= 0 && d.box[2] <= w && d.box[3] <= h && d.over <= 0, 'log fits on screen ' + d.box);
await page.screenshot({ path: `${SCRATCH}/vlog-${tag}-open.png` });
await page.tap('#logOv [data-f="ko"]'); await page.waitForTimeout(150);
ok(await ev(() => [...document.querySelectorAll('#logList .lr')].every((e) => e.classList.contains('ko'))), 'KOs filter');
await page.tap('#logX'); ok(!(await isOpen()), '✕ closes it');
await openLog(); await page.keyboard.press('Escape'); ok(!(await isOpen()), 'Esc closes it');
await openLog(); await page.touchscreen.tap(w / 2, 4); await page.waitForTimeout(150); ok(!(await isOpen()), 'a tap outside closes it');

await page.waitForFunction(() => !document.getElementById('btnEnd').disabled, null, { timeout: 30000 });
// result screen: knock out the last enemy monster
await ev(() => { const c = window.__capsule; for (const u of c.state.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'ironKnight') { u.alive = false; u.hp = 0; } const d = c.state.units.find((u) => u.id === 'player-flameDragon'); d.alive = true; d.hp = d.maxHp; });
await duel('enemy-ironKnight');
await page.waitForFunction(() => !document.getElementById('result').classList.contains('hidden'), null, { timeout: 30000 });
if (await page.$('#rewardList .ctile')) { await page.tap('#rewardList .ctile >> nth=0'); await page.waitForTimeout(400); }
await page.screenshot({ path: `${SCRATCH}/vlog-${tag}-result.png` });
await page.tap('#btnLog'); await page.waitForTimeout(300);
r = await rows();
ok(/earns \d+ XP/.test(r.pop().text), 'last row: the commander\'s XP (v2.62)'); r = r.filter((x) => !/^Best play/.test(x.text));
ok(await isOpen() && /^VICTORY/.test(r[r.length - 1].text) && /Iron Knight is knocked out/.test(r[r.length - 2].text), 'VIEW LOG on the result screen, ends with: ' + r[r.length - 1].text);
await page.screenshot({ path: `${SCRATCH}/vlog-${tag}-end.png` });
await page.tap('#logX'); await page.tap('#btnAgain'); await page.waitForTimeout(1500);
ok(!(await rows()).some((x) => x.kind === 'ko' || /TURN 2/.test(x.text)), 'a new fight starts a fresh log');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
