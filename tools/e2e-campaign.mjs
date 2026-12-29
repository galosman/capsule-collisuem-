// v2.65 Story prologues: Origin Select, Kael's Aethel Harbor and the Cellar, start to finish.
// Usage: node tools/e2e-campaign.mjs 390 844 portrait   (URL env var for the live site, PART=kael|orphan)
//        PLAYER=new|old = a regular player without ?dev (kael only): a first visit, or a save from before v2.72
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PLAYER = process.env.PLAYER || '', PART = PLAYER ? 'kael' : process.env.PART || '';
const URL = (process.env.URL || 'http://game.test/index.html') + (process.env.PLAYER ? '' : '?dev');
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
  if (!PLAYER) { await click('#segMode button[data-v=story]'); await wait(200); }
  ok(await page.isVisible('#btnOrigins'), 'prologue button: ' + await page.textContent('#btnOrigins')); await shot(o + '-menu'); await click('#btnOrigins'); await wait(400);
  ok(await page.isVisible('#cgOv .cgO'), 'Origin Select opens');
  ok((await ev(() => document.querySelectorAll('#cgOv .cgO button.lock').length)) === (PLAYER ? 4 : 1), 'the other origins are locked');
  if (PLAYER) { await click('#cgGo'); await wait(900); const q = await page.locator('#cgOv [data-p="0"]').boundingBox(), g = await page.locator('#cgGo').boundingBox(); ok(await page.isVisible('#cgOv .cgO') && q.y > 0 && q.y + q.height <= g.y + 1, 'START before answering scrolls to the question'); await shot(o + '-question'); }
  await ev(({ o, played }) => { document.querySelector(`#cgOv [data-o=${o}]`).click(); document.getElementById('cgName').value = 'Ro'; document.querySelector(`#cgOv [data-p="${played ? 1 : 0}"]`).click(); }, { o, played });
  await shot(o + '-origins'); await click('#cgGo');
  ok(await until(() => window.__capsule.explore().active && window.__capsule.mission), 'mission starts');
};
const fight = async (id) => {
  await useGoal();
  ok(await until(() => !document.querySelector('#cgOv').classList.contains('hidden')), id + ': squad picker'); await wait(300); await shot(id + '-squad'); await click('#cgGo');
  ok(await until((q) => window.__capsule.started && window.__capsule.match.fight === q, id), id + ': fight starts'); await wait(3000); await shot(id + '-fight');
};
// the world map after a prologue: first tap = straight to the place, second = continue
const map = async (o, name) => {
  ok(await until(() => { const e = document.getElementById('wmOv'); return e && !e.classList.contains('load'); }), 'world map opens'); await wait(500); await shot(o + '-map-wide'); await wait(1900); await shot(o + '-map-mid');
  if (o === 'kael') ok(await until(() => document.getElementById('wmOv').classList.contains('there'), null, 15000), 'the zoom arrives by itself'); else { await click('#wmOv'); await wait(100); ok(await ev(() => document.getElementById('wmOv').classList.contains('there')), 'a tap skips the zoom'); }
  await wait(600); await shot(o + '-map'); const t = (await page.textContent('#wmTag')).toUpperCase(), r = await page.locator('#wmTag').boundingBox();
  ok(t.includes('YOU ARE HERE' + name) && r.x >= 0 && r.y >= 0 && r.x + r.width <= w && r.y + r.height <= h, 'sign on screen: ' + t); await click('#wmOv');
};
const win = async () => { await ev(() => window.__capsule.forceEnd('player')); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'result screen: ' + await page.textContent('#resultTitle')); await wait(300); await shot('result'); await click('#btnAgain'); await wait(900); };

await page.goto(URL, { waitUntil: 'load' }); await wait(1500);
await until(() => !!window.__capsule, null, 40000); await wait(500);
const OLD = { wins: 7, losses: 3, ladder: { cleared: 2 }, team: ['ironKnight', 'flameDragon', 'seaSerpent', 'forestGolem', 'shadowFiend'], player: { name: 'Vet', avatar: '' }, commander: 'therma', recruits: ['scrapper'] };
if (PLAYER === 'old') { await ev((o) => localStorage.setItem('capsule.profile.v1', JSON.stringify(o)), OLD); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule, null, 40000); await wait(800); }
const real = () => ev(() => { const p = window.__capsule.profile; return [p.ladderCleared, p.commander, p.team.join(), p.recruits.includes('scrapper')].join('|'); });
const before = await real();
if (PLAYER) {
  ok(!(await ev(() => window.__capsule.dev || window.__capsule.tester)), 'a regular player, no dev mode');
  ok(!(await ev(() => window.__capsule.profile.earned('kaelYoung') || window.__capsule.profile.isCommanderEarned('kael'))), 'Kael still locked');
  const r = await page.locator('#btnOrigins').boundingBox(); ok(r && r.y + r.height < h, 'prologue button on screen without scrolling');
  await click('#segMode button[data-v=story]'); await wait(300);   // v2.86: only Story mode still has to earn him
  await click('#btnTeam'); await wait(400); await ev(() => { const t = [...document.querySelectorAll('#teamRoster .mtile')].find((e) => /Young Kael|Kael/.test(e.textContent)); t.scrollIntoView({ block: 'center' }); t.click(); }); await wait(500);
  ok(/prologue/.test(await page.textContent('#teamInfo')), 'Edit Team: ' + await page.textContent('#teamInfo')); await shot('team-locked'); await click('#btnTeamBack'); await wait(300); await click('#segMode button[data-v=skirmish]'); await wait(300);
}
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
  ok(await until(() => !!document.getElementById('svOv')), 'closing video opens'); await wait(1200); await shot('video'); await ev(() => { window.__e2eNoCards = false; }); await click('#svSkip');
  ok(await until(() => !!document.querySelector('#xArrive.wide img')), 'the burning harbor right after the video'); await wait(1500); await shot('burning'); await page.touchscreen.tap(w / 2, h / 2); ok(await until(() => !window.__capsule.explore().arrival.on), 'a tap moves on'); await ev(() => { window.__e2eNoCards = true; });
  await map('kael', 'AETHEL');
  ok(await until(() => !!document.getElementById('cgDone')), 'PROLOGUE COMPLETE'); await wait(300); await shot('kael-done'); await click('#cgGo'); await wait(700);
  ok(await page.isVisible('#menu') && !(await ev(() => window.__capsule.explore().active)), 'back on the menu');
  ok(await ev(() => window.__capsule.campaign.originId === 'kael' && window.__capsule.campaign.done('kael')), 'origin saved as Kael');
  if (PLAYER) { ok(/SERAPHINA/.test(await page.textContent('#btnOrigins')), 'finished: the button offers the next prologue, The Square'); ok(await ev(() => window.__capsule.profile.earned('kaelYoung') && window.__capsule.profile.isCommanderEarned('kael')), 'both Kaels unlocked');
    await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnOrigins'), 'Story mode keeps it: ' + await page.textContent('#btnOrigins')); await click('#segMode button[data-v=skirmish]'); ok((await real()) === before, 'the rest of the save is untouched: ' + before);
    await click('#btnTeam'); await wait(400); await ev(() => [...document.querySelectorAll('#teamRoster .mtile')].find((e) => /Kael/.test(e.textContent)).scrollIntoView({ block: 'center' })); await wait(300); await shot('team-open'); await click('#btnTeamBack'); await wait(300); }
  // the torn outfit + Orin's picture
  await ev(() => { window.__capsule.profile.setCommander('kael'); }); await click('#btnCommander'); await wait(500);
  ok(await page.isVisible('[data-kind=outfit]'), 'outfit row under Kael'); await ev(() => document.querySelector('[data-kind=outfit]').scrollIntoView({ block: 'center' })); await click('[data-kind=outfit] button'); await wait(500); await shot('outfit');
  ok(await ev(() => window.__capsule.profile.skinOn('kaelYoung') && window.__capsule.profile.setAvatar('npc:orin')), 'outfit worn, Orin picture set');
  await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule, null, 40000); await wait(1500);
  ok(await ev(() => window.__capsule.profile.skinOn('kaelYoung') && document.getElementById('pfMenuPic').src.includes('orin.webp')), 'both kept after a reload'); await ev(() => document.getElementById('btnProfile').scrollIntoView()); await shot('orin-pic');
}
if (PART !== 'kael') {
  await begin('orphan', true);
  ok(await scene('cell-arrive'), 'cellar opens'); await wait(700); await skip(); await wait(500); await shot('cellar-hub');
  await useGoal(); ok(await scene('cell-kira'), 'Kira talks'); await skip();
  for (const k of ['bram', 'talia', 'ezra', 'jude']) { await useGoal(); ok(await until(() => window.__capsule.explore().scene), 'stranger talks: ' + k); await skip(); }
  await useGoal(); ok(await scene('cell-choice'), 'Orphan Man chooses'); await wait(700); await shot('choice'); await skip(); await wait(400); await shot('cellar-door');
  await fight('breakout'); ok(!(await ev(() => document.getElementById('hint').classList.contains('coach'))), 'no tips after YES, played before'); ok((await page.textContent('#goalChip')) === 'GET THE KEY', 'goal chip');
  // v2.127 two actions: Shield Projection twice in one turn, then he is stuck
  await ev(() => { const c = window.__capsule, s = c.state, o = s.units.find((u) => u.type === 'fieldOrphan'); c.select(o.id); }); await wait(700);
  for (const n of [1, 2]) {
    ok(/SHIELD PROJECTION · 2 AP$/.test(await page.textContent('#btnAbility')), 'shield ' + n + ' is ready: ' + await page.textContent('#btnAbility')); await click('#btnAbility'); await wait(900);
    const at = await ev(() => { const c = window.__capsule, s = c.state, o = s.units.find((u) => u.type === 'fieldOrphan'), a = s.units.find((u) => u.team === 'player' && u.alive && u !== o && !(u.status && u.status.aegis) && Math.max(Math.abs(u.x - o.x), Math.abs(u.z - o.z)) <= 3); return a && c.screenOf(a.x, a.z); });
    await page.touchscreen.tap(at.x, at.y); await wait(400); if (await ev(() => window.__capsule.aiming)) await click('#btnAbility'); await until(() => !window.__capsule.busy); await wait(900);
    await ev(() => { const c = window.__capsule, o = c.state.units.find((u) => u.type === 'fieldOrphan'); if (c.selected !== o.id) c.select(o.id); }); await wait(400); console.log('  hint: ' + await page.textContent('#hint'));
  }
  ok(await ev(() => window.__capsule.state.units.filter((u) => u.status && u.status.aegis).length === 2), 'two people are shielded'); ok(/\(DONE\)/.test(await page.textContent('#btnAbility')) && /used both actions|is done/.test(await page.textContent('#hint')), 'then he is stuck: ' + await page.textContent('#hint')); await shot('breakout-stuck');
  await ev(() => window.__capsule.endTurn()); ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 90000), 'enemy turn'); await wait(1200); await shot('breakout-r2');
  await win(); ok(await scene('cell-end'), 'ending scene'); await wait(900); await shot('cellar-end'); await skip();
  await map('orphan', 'THE DOCKS');
  ok(await until(() => !!document.getElementById('cgDone')), 'PROLOGUE COMPLETE'); await wait(300); await shot('orphan-done'); await click('#cgGo'); await wait(500);
}
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no page errors ' + bad.slice(0, 5).join(' | '));
await browser.close();
