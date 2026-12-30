// v2.215 ready-made teams: Edit Team button, the page, USE THIS TEAM, other squad sizes, old team back, Story mode, the demo's lock, a fight with one.
// node tools/e2e-presets.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = (process.env.URL || 'http://game.test/index.html') + (process.env.ART === 'classic' ? '?art=classic' : ''); fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 }), page = await ctx.newPage();
  watch(page, logs, { circle: true, closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  if (seed) await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, seed);
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__capsule, null, { timeout: 60000 }); await page.waitForTimeout(600); return page;
}
const kit = (page) => ({ ev: (f, a) => page.evaluate(f, a), wait: (n) => page.waitForTimeout(n), shot: (n) => page.screenshot({ path: `${SCRATCH}/presets-${tag}-${n}.png` }),
  tap: async (s) => { const e = page.locator(s).first(); await e.scrollIntoViewIfNeeded(); await (w < 1000 ? e.tap() : e.click()); await page.waitForTimeout(350); }, text: (s) => page.locator(s).first().innerText() });
{
  const page = await open(), { ev, wait, shot, tap, text } = kit(page); console.log('version', await ev(() => window.__capsule.version));
  await ev(() => document.querySelector('#btnTeam').click()); await wait(700); await shot('edit');
  ok(/5 teams to try/.test(await text('#btnReady')), 'button in Edit Team: ' + (await text('#btnReady')).replace(/\n/g, ' '));
  await tap('#btnReady'); await wait(500); await shot('page');
  ok(await ev(() => document.querySelectorAll('.rdC').length === 5 && document.querySelectorAll('.rdC.open li').length === 3 && !document.querySelector('.rdC.lock')), 'five open teams, the first one unfolded with 3 tips'); ok(/6V6/.test(await text('#rdKick')), 'squads for the 6v6 circle mode');
  ok(await ev(() => [...document.querySelectorAll('#ready button')].filter((b) => b.getClientRects().length).every((b) => b.getBoundingClientRect().height >= 44)), 'every button is big enough for a thumb');
  ok(await ev(() => document.querySelector('#ready .sheet').scrollWidth <= document.querySelector('#ready .sheet').clientWidth), 'nothing sticks out sideways');
  await tap('.rdC[data-id=healers] .rdH'); await wait(300); await shot('healers'); ok(/Lucien heals/.test(await text('.rdC.open')), 'another card unfolds');
  await tap('.rdC.open .rdUse'); await wait(1200); await shot('used');
  let s = await ev(() => { const p = window.__capsule.profile; return { cmd: p.commander, six: p.teamFor(6), three: p.teamFor(3), five: p.teamFor(5), info: document.querySelector('#teamInfo').textContent, btn: document.querySelector('#btnReady').textContent }; });
  ok(s.cmd === 'therma' && s.six.length === 6 && s.six[0] === 'lucienHealer' && s.three.length === 3 && s.three[0] === 'lucienHealer' && s.five[0] === 'lucienHealer', 'set for 6v6, 5v5 and 3v3, Therma leads'); ok(/NEVER DOWN/.test(s.btn) && /ready/.test(s.info), s.info);
  await tap('#btnTeamDone'); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => !!window.__capsule); await wait(700);
  await ev(() => { window.__capsule.profile.setTeamFor(3, ['wraith', 'talia', 'jude']); document.querySelector('#btnTeam').click(); }); await wait(500);
  ok(/NEVER DOWN/.test(await text('#btnReady')), 'still known after a reload'); await tap('#btnReady'); ok(/IN USE/.test(await text('.rdC[data-id=healers]')), 'marked IN USE, its tips open');
  await tap('.rdC[data-id=wall] .rdH'); await tap('.rdC.open .rdUse'); await wait(700);
  s = await ev(() => { const p = window.__capsule.profile; return { cmd: p.commander, three: p.teamFor(3), six: p.teamFor(6), info: document.querySelector('#teamInfo').textContent }; });
  ok(s.cmd === 'orphan' && s.six.includes('kira') && s.three.join() === 'wraith,talia,jude' && /own 3v3 squad stays/.test(s.info), 'a squad you built yourself is left alone: ' + s.info);
  await tap('#btnReady'); await tap('#rdBack'); await wait(500); s = await ev(() => { const p = window.__capsule.profile; return { cmd: p.commander, five: p.teamFor(5), six: p.teamFor(6) }; });
  ok(s.cmd === 'cleo' && s.five[0] === 'flameDragon' && s.five.length === 5 && !s.six.includes('kira'), 'the old team and Cleo are back');
  await tap('#btnReady'); ok(await ev(() => document.querySelector('#rdBack').classList.contains('hidden')), 'nothing left to put back'); await page.keyboard.press('Escape'); await wait(200);
  ok(await ev(() => document.querySelector('#ready').classList.contains('hidden') && !document.querySelector('#team').classList.contains('hidden')), 'Esc closes only the page');
  // the player's own
  await tap('#btnReady'); await tap('#rdSave'); await page.locator('#rdName').fill('Boss <b>Killers'); await tap('#rdForm button'); await wait(300); await shot('own');
  ok(await ev(() => { const c = document.querySelector('.rdC[data-id=my1]'); return /Boss bKillers|Boss .*Killers/.test(c.textContent) && /IN USE/.test(c.textContent) && !c.querySelector('.rdN b') && !document.querySelector('#rdSave'); }), 'own team saved under a name, in use');
  await tap('.rdRen'); await page.locator('#rdName').fill('Old Five'); await page.keyboard.press('Enter'); await wait(300); ok(/Old Five/.test(await text('.rdC[data-id=my1]')), 'renamed: ' + (await text('#rdMineBox')).replace(/\n/g, ' '));
  await tap('.rdC[data-id=combo] .rdH'); await tap('.rdC.open .rdUse'); await wait(400); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => !!window.__capsule); await wait(700);
  await ev(() => document.querySelector('#btnTeam').click()); await wait(400); await tap('#btnReady'); await tap('.rdC[data-id=my1] .rdH'); await tap('.rdC.open .rdUse'); await wait(500);
  ok(await ev(() => { const p = window.__capsule.profile; return p.commander === 'cleo' && p.teamFor(6)[0] === 'flameDragon' && /OLD FIVE/.test(document.querySelector('#btnReady').textContent); }), 'loaded again after a reload');
  await tap('#btnReady'); await tap('.rdDel'); ok(await ev(() => window.__capsule.profile.myTeams.length === 1), 'DELETE asks first'); await tap('.rdDel'); ok(await ev(() => !window.__capsule.profile.myTeams.length && !document.querySelector('.rdC[data-id=my1]')), 'then it is gone');
  await page.keyboard.press('Escape'); await tap('.tslot.full'); await tap('#btnReady'); ok(/FILL/.test(await text('#rdSave')), 'an unfinished squad can\'t be saved'); await page.keyboard.press('Escape');
  await tap('#btnReady'); await tap('.rdC[data-id=shooters] .rdH'); await tap('.rdC.open .rdUse'); await tap('#btnTeamDone'); await ev(() => document.querySelector('#btnStart').click()); await page.waitForFunction(() => window.__capsule.started, null, { timeout: 60000 }); await wait(2500); await shot('fight');
  ok(await ev(() => { const st = window.__capsule.state; return st.cmd.player === 'seraphina' && st.units.filter((u) => u.team === 'player' && u.type !== 'symbol').map((u) => u.type).join() === 'tidewarden,ezra,valkyrie,pyroclast,briarbow,rimeback'; }), 'the fight has exactly that team');
  await page.context().close();
}
{
  const page = await open({ 'capsule.settings.v2': JSON.stringify({ mode: 'story' }) }), { ev, wait } = kit(page); await ev(() => document.querySelector('#btnTeam').click()); await wait(400);
  ok(await ev(() => document.querySelector('#btnReady').classList.contains('hidden')), 'not in Story mode'); await page.context().close();
}
{
  const page = await open({ 'capsule.tester': '1', 'capsule.devChoice': 'demo' }), { ev, wait, shot, tap, text } = kit(page); await ev(() => document.querySelector('#btnTeam').click()); await wait(700);
  ok(/2 teams to try/.test(await text('#btnReady')), 'demo: 2 teams'); await tap('#btnReady'); await wait(600); await shot('demo');
  ok(await ev(() => document.querySelectorAll('.rdC.lock').length === 3 && !document.querySelector('#rdList .rdC').classList.contains('lock')), 'three are locked, the open ones come first');
  await tap('.rdC.lock .rdH'); ok(await ev(() => !document.querySelector('.rdC.lock.open')), 'a locked one stays shut');
  for (const id of ['rush', 'wall']) { if (id === 'wall') { await tap('#btnReady'); await tap('.rdC[data-id=wall] .rdH'); } await tap('.rdC.open .rdUse'); await wait(500); ok(await ev((q) => { const p = window.__capsule.profile; return p.commander === q && p.teamFor(6).length >= 5; }, id === 'rush' ? 'kael' : 'orphan'), id + ' works in the demo'); }
  await page.context().close();
}
const bad = logs.filter((l) => /error|exception/i.test(l) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
