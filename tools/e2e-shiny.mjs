// v2.154: 1x / 2x speed, Quick Quota, Ink-Touched capsules (reveal, catch, wear), the win streak and CUSTOMIZE, city packs as Quick Quotas.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-shiny.mjs 390 844 portrait   PART=play | wear | story (default all)   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART || '', URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(query = '', seed = null) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
  const page = await ctx.newPage(); watch(page, logs, { circle: true, closeCam: true, bigTurns: true, subs: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  if (seed) await page.addInitScript((s) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); } }, seed);
  await page.goto(URL0 + '?' + query + (process.env.ART ? '&art=' + process.env.ART : ''), { waitUntil: 'load' });
  const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 25000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(150); } return false; };
  await until(() => !!window.__capsule); return { page, ev, until, ctx, shot: (n) => page.screenshot({ path: `${SCRATCH}/shiny-${tag}-${n}.png` }), click: (s) => ev((q) => document.querySelector(q).click(), s) };
}
// every enemy fighter knocked out, one of them with the look `v`
const win = (v) => { const C = window.__capsule, s = C.state; for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol') { u.hp = 0; u.alive = false; } s.win && (s.win.score.player = 2); C.forceEnd('player', 'objective'); };
const lose = () => window.__capsule.forceEnd('enemy', 'objective');
const seenResult = () => !document.getElementById('result').classList.contains('hidden');
const calm = () => { const s = window.__capsule.state; return s && s.turn === 'player' && !document.getElementById('btnEnd').disabled; };

if (!PART || PART === 'play') {   // a regular player, a streak of 4: the next win is the fifth
  const { page, ev, until, shot, click, ctx } = await open('', { 'capsule.profile.v1': { coliseumStreak: { current: 4, best: 4 }, unlockedTitles: ['on_quota'], equippedTitle: 'on_quota' } });
  ok(/🔥 4/.test(await page.textContent('#stkPill')) && /1 in 25/.test(await page.textContent('#stkNote')), 'the pill shows the streak, the odds are doubled');
  ok(!(await page.$('#btnDevInk')), 'no dev button for players');
  await click('#segWin button[data-v=quick]'); ok(/1 in 10/.test(await page.textContent('#stkNote')) && /2 KOs/.test(await page.textContent('#winNote')) && !(await page.isVisible('#segBig')), 'Quick Quota in the menu');
  await shot('menu'); await click('#btnStart'); ok(await until(calm), 'the fight starts');
  const st = await ev(() => { const s = window.__capsule.state; return { size: s.board.length, squad: s.units.filter((u) => u.team === 'player' && u.type !== 'symbol').length, ap: s.ap, chip: document.getElementById('goalChip').textContent, bench: !!s.bench }; });
  ok(st.size === 6 && st.squad === 3 && st.ap === 8 && /0 : 0/.test(st.chip) && !st.bench, '6x6, 3v3, 8 AP, no bench: ' + JSON.stringify(st));
  await click('#btnSpeed'); ok(/2/.test(await page.textContent('#btnSpeed')), '2x'); await shot('fight');
  const board1 = await ev(() => window.__capsule.state.arena);
  await ev(win); ok(await until(seenResult), 'result'); await page.waitForTimeout(900); await shot('result');
  ok(await page.textContent('#resultTitle') === 'QUOTA MADE' && /Streak: 5/.test(await page.textContent('#resultRun')), 'QUOTA MADE, streak 5');
  ok(/UNLOCKED: "Cellar Survivor" Title & Cellar Cyan Watch Dial/.test(await page.textContent('#resultRun')), 'the unlock is a line on the sheet');
  await click('#btnAgain'); ok(await until(() => window.__capsule.state.units.some((u) => u.variant)), 'after 5 wins in a row one is Ink-Touched for sure');
  ok(await ev(() => !!document.querySelector('#turnDial svg')), 'the new dial is in the HUD');
  ok(await until(calm), 'the reveal ends and it is your turn'); const n = await ev(() => window.__capsule.state.arena); ok(n !== board1, 'another board: ' + board1 + ', ' + n);
  await ev(win); await until(seenResult); await page.waitForTimeout(900); await shot('caught');
  ok(/NEW LOOK/.test(await page.textContent('#resultRun')), 'NEW LOOK');
  const got = await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1'))); ok(got.unlockedVariants.length >= 1 && got.coliseumStreak.current === 6 && got.coliseumStreak.best === 6 && got.unlockedWatchDials[0] === 'cellar_cyan', 'saved: ' + JSON.stringify([got.unlockedVariants, got.coliseumStreak]));
  await click('.inkGot button'); ok(await ev(() => Object.keys(JSON.parse(localStorage.getItem('capsule.profile.v1')).equippedVariants).length === 1), 'WEAR IT');
  ok(await ev(() => JSON.parse(localStorage.getItem('capsule.settings.v2')).battleSpeed === 2), '2x is saved');
  await click('#btnAgain'); await until(calm); await ev(lose); await until(seenResult);
  ok(/Streak: 0/.test(await page.textContent('#resultRun')) && await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1')).coliseumStreak.best === 6), 'a loss ends the streak, the best stays');
  await ctx.close();
}
if (!PART || PART === 'wear') {   // dev: everything open
  const { page, ev, until, shot, click, ctx } = await open('dev');
  await click('#segWin button[data-v=quick]'); await click('#btnFlex'); ok(await page.isVisible('#flex'), 'CUSTOMIZE opens');
  for (const id of ['cellar_cyan', 'khemet_gold', 'dark_quota', 'zero_quota']) { await click(`#fxIn [data-k=dial][data-v=${id}]`); ok(await ev((d) => window.__capsule.profile.dial === d, id), 'dial ' + id); }
  await click('#fxIn [data-k=title][data-v=level_5_threat]'); await click('#fxIn [data-k=ring][data-v="1"]');
  for (const [u, v] of [['flameDragon', 'overclocked'], ['ironKnight', 'gilded_ink'], ['seaSerpent', 'zero_quota']]) await click(`#fxIn [data-u=${u}][data-v=${v}]`);
  await page.waitForTimeout(300); await shot('flex'); await page.keyboard.press('Escape'); ok(!(await page.isVisible('#flex')) && await page.isVisible('#menu'), 'Esc closes only the drawer');
  ok(/Level 5 Threat/.test(await page.textContent('#pfMenuTitle')), 'the title is on the profile');
  await click('#btnTeam'); ok(/Overclocked/.test(await page.textContent('.vchip[data-ink=flameDragon]')), 'Edit Team shows the look'); await click('.vchip[data-ink=flameDragon]');
  ok(await ev(() => window.__capsule.profile.variantOf('flameDragon') === 'zero_quota' && document.querySelectorAll('#teamSlots .full').length === 3), 'a tap on it changes the look, not the team'); await shot('team'); await click('#btnTeamDone');
  for (const v of ['gilded_ink', 'overclocked', 'zero_quota']) {
    await click('#btnDevInk'); await click('#btnStart'); ok(await until((x) => window.__capsule.state.units.some((u) => u.variant === x), 20000, v), v + ' turns up');
    await until(() => document.querySelector('#banner.ink')); await page.waitForTimeout(350); await shot(v); await until(calm); await shot(v + '-2');
    if (v === 'overclocked') { await ev(() => { const C = window.__capsule; C.select(C.state.units.find((u) => u.type === 'seaSerpent').id); }); await click('#btnView'); await click('#btnView'); await page.waitForTimeout(1800); await shot('pov'); await click('#btnView'); }
    await ev(() => window.__capsule.quit()); await until(() => !document.getElementById('menu').classList.contains('hidden'));
  }
  await ctx.close();
}
if (!PART || PART === 'story') {
  const { page, ev, until, shot, click, ctx } = await open('dev');
  await ev(() => { document.querySelector('#segMode button[data-v=story]').click(); }); ok(!(await page.isVisible('#stkNote')), 'no streak line in Story mode');
  await click('#btnStart'); ok(await until(() => window.__capsule.explore().active), 'in the city'); await page.waitForTimeout(1200);
  await ev(() => { const e = window.__capsule.explore(); e.stop(); e.me.x = 25.5; e.me.z = 5.4; });
  ok(await until(calm), 'a city pack attacks');
  const s = await ev(() => { const q = window.__capsule.state; return { win: q.win && q.win.mode, size: q.board.length, foes: q.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol').length, me: q.units.filter((u) => u.team === 'player' && u.type !== 'symbol').length }; });
  ok(s.win === 'quick' && s.size === 6 && s.foes === 3 && s.me === 3, 'it is a Quick Quota: ' + JSON.stringify(s)); await shot('pack');
  const soft = await ev(() => { const u = window.__capsule.state.units.filter((q) => q.type !== 'symbol'); return { foe: u.filter((q) => q.team === 'enemy').map((q) => q.maxHp), ward: u.filter((q) => q.team === 'player' && q.status && q.status.ward).length }; });
  ok(soft.foe[0] === 63 && soft.ward === 3, 'a short, easy fight: a Flame Dragon with 63 of 90 health, a shield on all three of yours: ' + JSON.stringify(soft));
  await ev(win); await until(seenResult); await page.waitForTimeout(500); await shot('pack-result'); ok(await page.textContent('#resultTitle') === 'ENCOUNTER CLEARED' && !/Streak/.test(await page.textContent('#resultRun')), 'cleared, no streak');
  await click('#btnAgain'); ok(await until(() => window.__capsule.explore().active), 'back in the city');
  await ctx.close();
}
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ').slice(0, 900) : ''));
await browser.close();
