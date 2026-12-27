// The Daily Fight: menu button, its page, the same fight twice, the first try counts, SHARE / COPY, reload, quitting, a friend's link.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-daily.mjs 390 844 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(query = '', { share = true, seed = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
  const page = await ctx.newPage(); watch(page, logs, { circle: true, closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((on) => { window.__sent = []; Object.defineProperty(navigator, 'share', { configurable: true, value: on ? async (d) => { window.__sent.push(d.text); } : undefined }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__sent.push(t); } } }); }, share);
  if (seed) await page.addInitScript((s) => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(s[k])); }, seed);
  const go = (q) => page.goto(URL0 + '?' + [q, process.env.ART && 'art=' + process.env.ART].filter(Boolean).join('&'), { waitUntil: 'load' }); await go(query);
  const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 25000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(150); } return false; };
  await until(() => !!window.__capsule); return { page, ev, until, ctx, go, shot: (n) => page.screenshot({ path: `${SCRATCH}/daily-${tag}-${n}.png` }), click: (s) => ev((q) => document.querySelector(q).click(), s) };
}
const calm = () => { const s = window.__capsule.state; return s && window.__capsule.match.mode === 'daily' && s.turn === 'player' && !document.getElementById('btnEnd').disabled; };
const seenResult = () => !document.getElementById('result').classList.contains('hidden');
const setup = () => { const s = window.__capsule.state; return JSON.stringify([s.seed, s.arena, s.cmd, s.ap, s.units.map((u) => [u.id, u.x, u.z, u.hp, u.variant])]); };
const win = () => { const C = window.__capsule, s = C.state; s.turnNumber = 3; s.win.falls = [[2, 'enemy'], [2, 'player'], [3, 'enemy']]; s.win.score = { player: 2, enemy: 1 }; const f = s.units.filter((u) => u.type !== 'symbol'); C.match.tale = []; C.forceEnd('player', 'objective'); };
const today = () => JSON.parse(localStorage.getItem('capsule.daily.v1') || '{"days":{}}').days;

{ // the menu, the page, a win
  const { page, ev, until, shot, click, ctx, go } = await open('', { seed: { 'capsule.profile.v1': { coliseumStreak: { current: 4, best: 4 } } } });
  ok(/DAILY FIGHT/.test(await page.textContent('#btnDaily')) && await page.isVisible('#btnDaily'), 'the button in the menu'); await shot('menu');
  await click('#btnDaily'); ok(await page.isVisible('#daily') && /Bonus/.test(await page.textContent('#dyIn')) && /first try counts/.test(await page.textContent('#dyIn')) && !(await page.$('#dyIn [data-d]')), 'the page of the day, no dev buttons'); await page.waitForTimeout(500); await shot('page');
  ok(await ev(() => [...document.querySelectorAll('#dyIn img')].every((i) => i.complete && i.naturalWidth > 0)), 'every picture is there');
  await page.keyboard.press('Escape'); ok(!(await page.isVisible('#daily')), 'Esc closes it'); await click('#btnDaily');
  await click('#dyStart'); ok(await until(calm), 'the fight starts'); await shot('fight'); const a = await ev(setup);
  ok(JSON.parse(a)[3] === 8 && await ev(() => window.__capsule.state.board.length === 6 && !window.__capsule.state.bench), '6x6 with 8 AP');
  ok(await ev(() => { document.getElementById('btnMenu').click(); return document.getElementById('btnRestart').classList.contains('hidden') && /USES UP YOUR TRY/.test(document.getElementById('btnQuit').textContent) && document.getElementById('btnDaily').classList.contains('hidden'); }), 'no restart while the try counts');
  await page.reload(); await until(() => !!window.__capsule); ok(/Daily Fight #/.test(await page.textContent('#resumeCard')) && /uses up your try/.test(await page.textContent('#resumeCard')), 'after a reload it waits'); await click('#btnResume'); ok(await until(calm) && await ev(setup) === a, 'and goes on as it was');
  await ev(win); ok(await until(seenResult), 'result'); await page.waitForTimeout(700); await shot('result');
  const t = await page.textContent('#resultDaily pre'); console.log(t); ok(/Daily Fight #\d+\n🏆 Won in 3 turns.*\n⬜ 💥💀 💥\nCan you beat that\? https?:\/\/\S+\?daily$/.test(t), 'the text to send');
  await click('.dyShare'); await click('.dyCopy'); ok(JSON.stringify(await ev(() => window.__sent)) === JSON.stringify([t, t]), 'SHARE and COPY send exactly that');
  const p = await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1'))); ok(p.coliseumStreak.current === 4 && p.wins === 1, 'counts as a win, not for the streak');
  await click('#btnAgain'); ok(await until(calm) && await ev(setup) === a, 'the second time is the very same fight'); const before = JSON.stringify(await ev(today));
  await ev(() => window.__capsule.forceEnd('enemy', 'objective')); await until(seenResult); ok(/Just for fun/.test(await page.textContent('#resultDaily')) && JSON.stringify(await ev(today)) === before && await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1')).losses === 0), 'playing again changes nothing');
  await click('#btnToMenu'); ok(/Won in 3 turns/.test(await page.textContent('#btnDaily')), 'the menu shows the result'); await click('#btnDaily'); await shot('page-done'); ok(await page.isVisible('#dyRes pre'), 'and shares it again'); await click('#dyBack');
  await click('#segWin button[data-v=quick]'); await click('#btnStart'); ok(await until(() => window.__capsule.match.mode === 'skirmish' && window.__capsule.state.turn === 'player'), 'other fights start as before'); await ctx.close();
}
{ // a normal Quick Quota: a bonus goal, a star, the best play
  const { page, ev, until, shot, click, ctx } = await open('', { seed: { 'capsule.profile.v1': { stars: 4 }, 'capsule.settings.v2': { win: 'quick', winV: 1 } } });
  await click('#btnStart'); ok(await until(() => window.__capsule.state.win && window.__capsule.state.win.mode === 'quick' && window.__capsule.state.turn === 'player' && window.__capsule.match.goal), 'a Quick Quota with a bonus goal'); ok(/Bonus: win/.test(await page.textContent('#ticker')), 'said at the start');
  await ev(() => { const C = window.__capsule, s = C.state, me = s.units.find((u) => u.team === 'player' && u.type !== 'symbol'), them = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); C.match.goal = { id: 'calm' }; C.match.tale = them.slice(0, 2).map((u) => ({ t: 1, by: me.id, who: u.id, how: '' })); for (const u of them.slice(0, 2)) { u.hp = 0; u.alive = false; } s.win.score.player = 2; C.forceEnd('player', 'objective'); });
  ok(await until(seenResult), 'result'); await page.waitForTimeout(700); await shot('extras'); const t = await page.textContent('#resultExtras');
  ok(/BONUS GOAL DONE/.test(t) && /5 of 20/.test(t) && /BEST PLAY.*2 KOs in one turn/.test(t), 'star and best play: ' + t); ok(/Overachiever/.test(await page.textContent('#resultRun')), 'five stars open a title');
  await click('#btnToMenu'); await click('#btnFlex'); ok(/⭐ 5/.test(await page.textContent('#fxIn')) && /20 ⭐ bonus goals/.test(await page.textContent('#fxIn')), 'CUSTOMIZE counts them'); await ctx.close();
}
{ // a friend's link on a computer without a share sheet, then walking out
  const { page, ev, until, click, ctx } = await open('daily', { share: false });
  ok(await page.isVisible('#daily'), 'the link opens the page'); await click('#dyStart'); ok(await until(calm), 'starts');
  await click('#btnMenu'); await click('#btnQuit'); await click('#btnQuit'); ok(await until(() => !document.getElementById('menu').classList.contains('hidden')) && /Walked out/.test(await page.textContent('#btnDaily')), 'walking out uses up the try');
  await click('#btnDaily'); ok(!(await page.$('.dyShare')) && await page.isVisible('.dyCopy'), 'only COPY where there is no share sheet'); await ctx.close();
}
{ const { page, click, ctx } = await open('dev&daily'); const a = await page.textContent('#dyIn .logo'); await click('#dyIn [data-d="1"]'); ok(await page.textContent('#dyIn .logo') !== a, 'dev: the next day is another board'); await ctx.close(); }
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ').slice(0, 900) : ''));
await browser.close();
