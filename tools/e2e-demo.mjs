// v2.86 test: everybody open in the free modes, Story mode's own team, a ladder prize, and the demo preview.
// Usage: node tools/e2e-demo.mjs W H tag   (URL env = the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html', KEY = 'capsule.profile.v1';
const browser = await launch(), logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(seed = {}, q = '') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DSF || 1, hasTouch: true, isMobile: w < 900 });
  const page = await ctx.newPage(); watch(page, logs); if (!process.env.URL) await installRoutes(page, ROOT);
  const got = []; page.on('request', (r) => { if (/sprites\/londonBeak\//.test(r.url())) got.push(r.url()); });
  await page.addInitScript((d) => { if (!localStorage.getItem('e2e.seeded')) { localStorage.setItem('e2e.seeded', '1'); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } }, seed);
  const ready = async () => { await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 }); await page.waitForTimeout(900); };
  await page.goto(base + q, { waitUntil: 'load' }); await ready();
  const ev = (f, a) => page.evaluate(f, a);
  return { ctx, page, got, ready, ev, wait: (n) => page.waitForTimeout(n), click: (s) => ev((x) => document.querySelector(x).click(), s), text: (s) => page.textContent(s), shot: (n) => page.screenshot({ path: `${SCRATCH}/demo-${tag}-${n}.png` }) };
}
const tile = (name) => { const t = [...document.querySelectorAll('#teamRoster .mtile')].find((x) => x.querySelector('.nm').textContent.startsWith(name)); t.click(); };
const raw = (k) => JSON.parse(localStorage.getItem(k) || 'null');

{ /* brand-new player */
  const A = await open(); console.log(await A.text('#ver'));
  ok(await A.ev(() => window.__capsule.settings.mode) === 'skirmish' && !/still to meet/.test(await A.text('#teamSum')), 'new player: ' + (await A.text('#teamSum')).slice(-60));
  await A.click('#btnTeam'); await A.wait(500);
  ok(await A.ev(() => document.querySelectorAll('#teamRoster .mtile.locked').length) === 0, 'Edit Team: nobody locked');
  ok(!A.got.length, 'London Beak\'s big art is not downloaded until someone picks him');
  await A.click('#teamSlots .tslot'); await A.ev(tile, 'London Beak'); await A.wait(1500); await A.shot('team'); await A.click('#btnTeamDone'); await A.wait(500);
  await A.click('#btnCommander'); await A.wait(400);
  ok(await A.ev(() => document.querySelectorAll('.cmCard.lk').length) === 0, 'all six commanders open');
  await A.click('.cmCard[data-id=kael]'); await A.wait(300);
  ok(await A.ev(() => !document.querySelector('#cmField button[data-f=field]').disabled), 'field version open at level 1');
  ok(!/on the field/.test(await A.text('#cmRewards')), 'levels give only looks'); await A.shot('commanders');
  await A.click('#cmDone'); await A.wait(300);
  await A.click('#btnStart'); await A.wait(2500);
  ok(await A.ev(() => { const s = window.__capsule.state; return s.cmd.player === 'kael' && s.units.some((u) => u.team === 'player' && u.type === 'londonBeak'); }), 'skirmish: Kael leads, London Beak fights');
  ok(await A.ev(() => { const v = window.__capsule.views.get('player-londonBeak'); return !!(v && v.ink); }), 'he is drawn with his own art'); ok(A.got.length > 5, 'his poses loaded (' + A.got.length + ' files)');
  await A.ev(() => window.__capsule.quit()); await A.wait(500);
  /* story keeps its own people */
  await A.click('#segMode button[data-v=story]'); await A.wait(500);
  ok(await A.ev(() => { const p = window.__capsule.profile; return p.commander === 'cleo' && !p.team.includes('londonBeak'); }) && /still to meet in the story/.test(await A.text('#teamSum')), 'story: own commander and team'); await A.shot('story');
  await A.click('#btnTeam'); await A.wait(300); await A.ev(tile, 'London Beak');
  ok(/STORY TEAM/.test(await A.text('#teamKicker')) && /joined your story/.test(await A.text('#teamInfo')), 'story: ' + await A.text('#teamInfo'));
  await A.click('#btnTeamBack'); await A.wait(300); await A.click('#btnCommander'); await A.wait(300);
  ok(await A.ev(() => document.querySelectorAll('.cmCard.lk').length) === 3, 'story: 3 commanders to earn'); await A.click('#cmDone'); await A.wait(200);
  await A.click('#segMode button[data-v=skirmish]'); await A.wait(400);
  ok(await A.ev(() => { const p = window.__capsule.profile; return p.commander === 'kael' && p.team.includes('londonBeak'); }), 'back in Skirmish: the free team is untouched');
  await A.click('#btnPractice'); await A.wait(1500); ok(await A.ev(() => window.__capsule.practice().on && window.__capsule.state.units.some((u) => u.type === 'londonBeak')), 'practice uses the free team');
  await A.ctx.close();
}
{ /* an old save, then the ladder prize */
  const old = { wins: 9, losses: 4, ladder: { cleared: 1 }, team: ['scrapper', 'ironKnight', 'seaSerpent', 'shadowFiend', 'flameDragon'], commander: 'therma', recruits: ['scrapper'], player: { name: 'Vet', avatar: 'wraith' } };
  const B = await open({ [KEY]: old, 'capsule.settings.v2': { mode: 'ladder', stage: 1 } });
  ok(await B.ev((o) => { const p = window.__capsule.profile; return p.team.join() === o.team.join() && p.commander === o.commander && p.wins === 9 && p.name === 'Vet' && p.avatar === 'wraith'; }, old), 'old save: team, commander, wins, name, picture kept');
  ok(/Prize: Nerissa/.test(await B.text('#stageInfo')), 'stage card names the prize');
  await B.click('#btnStart'); await B.wait(600); await B.ev(() => { const b = [...document.querySelectorAll('#pfOv button')].find((x) => /FIGHT/.test(x.textContent)); b.click(); }); await B.wait(2500);
  await B.ev(() => window.__capsule.forceEnd('player', 'wipeout')); await B.page.waitForFunction(() => !document.getElementById('result').classList.contains('hidden'), null, { timeout: 20000 }); await B.wait(300);
  const t = await B.text('#resultText'); ok(/NEW PICTURE: Nerissa/.test(t) && /JOINS YOU IN STORY MODE: Quota Bounty Hunter/.test(t), 'stage 2: ' + t); await B.shot('prize');
  await B.click('#btnToMenu'); await B.wait(500); await B.ev(() => { const p = window.__capsule.profile; p.setAvatar('rival:tidecaller'); }); await B.click('#segMode button[data-v=ladder]'); await B.wait(300);
  ok(await B.ev(() => document.getElementById('pfMenuPic').src.startsWith('data:image')), 'her picture is worn'); await B.ctx.close();
}
{ /* the demo preview: testers only, its own save */
  const N = await open(); ok(!(await N.page.locator('#devGroup').count()), 'regular players have no demo switch'); await N.ctx.close();
  const mine = { wins: 5, ladder: { cleared: 5 }, team: ['londonBeak', 'solarion', 'wraith', 'valkyrie', 'briarbow'], commander: 'seraphina' };
  const D = await open({ [KEY]: mine, 'capsule.tester': '1' });
  await D.click('#segDev button[data-v=demo]'); await D.page.waitForTimeout(500); await D.ready();
  ok(/DEMO PREVIEW/.test(await D.text('#ver')), await D.text('#ver'));
  ok(/in the full game/.test(await D.text('#teamSum')), await D.text('#teamSum'));
  await D.click('#btnTeam'); await D.wait(600);
  const g = await D.ev(() => [...document.querySelectorAll('#teamRoster .mtile')].map((t) => t.querySelector('.nm').firstChild.textContent + (t.classList.contains('later') ? '*' : '')));
  ok(g.slice(0, 8).every((x) => !x.endsWith('*')) && g[8] === 'London Beak*' && g.slice(8).every((x) => x.endsWith('*')), 'order: ' + g.slice(0, 11).join(', '));
  await D.ev(tile, 'London Beak'); ok(/In the full game/.test(await D.text('#teamInfo')), await D.text('#teamInfo'));
  await D.ev(() => document.querySelectorAll('#teamRoster .mtile')[8].scrollIntoView({ block: 'center' })); await D.wait(300); await D.shot('locked');
  await D.click('#btnTeamBack'); await D.wait(300); await D.click('#btnCommander'); await D.wait(500);
  ok(await D.ev(() => [...document.querySelectorAll('.cmCard.lk')].map((c) => c.dataset.id).sort().join()) === 'phattra,seraphina,therma' && /In the full game/.test(await D.text('.cmCard.lk .lock')), 'three commanders are silhouettes'); await D.ev(() => document.querySelector('.cmCard.lk').scrollIntoView({ block: 'center' })); await D.wait(200); await D.shot('locked-cmd');
  await D.click('.cmCard[data-id=kael]'); await D.wait(300); await D.click('#cmDone'); await D.wait(200);
  await D.click('#btnStart'); await D.wait(2000); ok(await D.ev(() => window.__capsule.state.cmd.player) === 'kael', 'a demo fight starts');
  ok(await D.ev(raw, KEY).then((p) => JSON.stringify(p) === JSON.stringify(mine)), 'the real save was not touched');
  await D.ev(() => window.__capsule.quit()); await D.wait(400);
  /* Ranked ends at Bronze I */
  const rk = () => D.ev(() => window.__capsule.profile.rank), card = () => D.text('#rankCard'), view = async (n, id = 'climbGroup') => { await D.ev((x) => document.getElementById(x).scrollIntoView(), id); await D.wait(300); await D.shot(n); };
  const rf = async (who) => { await D.click('#btnStart'); await D.page.waitForFunction(() => window.__capsule.match.mode === 'ranked' && document.getElementById('menu').classList.contains('hidden')); await D.wait(700); if (who) await D.ev((x) => window.__capsule.forceEnd(x, 'symbol'), who); else return; await D.page.waitForFunction(() => !document.getElementById('result').classList.contains('hidden'), null, { timeout: 20000 }); await D.wait(400); };
  await D.click('#segMode button[data-v=ladder]'); await D.click('#segClimb button[data-v=ranked]'); await D.wait(500);
  ok(/BRONZE III/.test(await card()) && /Silver to Legend: in the full game/.test(await card()), 'demo Ranked opens at Bronze III, Silver and up are the full game'); await view('ranked');
  await rf('player'); ok((await rk()).pts === 30, 'a win counts in the demo'); await D.click('#btnToMenu'); await D.wait(400);
  await D.click('#btnDemoRank'); await D.wait(500); ok(/10 points to Bronze I, the top of the demo/.test(await card()), 'one win away');
  await rf('player'); ok(/TOP OF THE DEMO/.test(await D.text('#resultRank')) && /BRONZE I/.test(await D.text('#resultRank')) && (await rk()).div === 2, 'Bronze I: ' + await D.text('#resultRank')); await D.shot('ranked-top');
  await D.click('#btnToMenu'); await D.wait(500); ok(/JUST FOR FUN/.test(await card()) && !(await D.page.locator('#rankCard .rkStake').count()), 'nothing at stake any more'); await view('ranked-done');
  await rf('enemy'); { const q = await rk(); ok(q.div === 2 && q.pts === 0 && q.losses === 1, 'a loss costs nothing'); } ok(!/−|\+0/.test(await D.text('#resultRank')), 'and says nothing about points'); await D.shot('ranked-loss');
  await D.click('#btnToMenu'); await D.wait(400); await rf(null); await D.click('#btnMenu'); await D.wait(300); ok(await D.text('#btnQuit') === 'QUIT FIGHT', 'quitting is free too'); await D.click('#btnQuit'); await D.click('#btnQuit'); await D.wait(500);
  ok((await rk()).div === 2 && !/walked out/.test(await card()), 'still Bronze I'); await D.click('#segMode button[data-v=skirmish]'); await D.wait(300);
  ok(await D.ev(raw, KEY).then((p) => JSON.stringify(p) === JSON.stringify(mine)), 'the real save (and its rank) is still untouched');
  await D.click('#segDev button[data-v=off]'); await D.page.waitForTimeout(500); await D.ready();
  ok(await D.ev(() => { const p = window.__capsule.profile; return p.commander === 'seraphina' && p.team.join() === 'londonBeak,solarion,wraith,valkyrie,briarbow'; }), 'back to the full game: everything as it was'); await D.ctx.close();
}
const errs = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 5).join(' | '));
await browser.close();
