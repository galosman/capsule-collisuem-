// v2.19 test (e2e-humans): the 4 Quota humans. Edit Team tiles (portraits, ⚙ NEUTRAL, locks), board pieces,
// all 4 abilities through the gold button (barricade, stim, mark + reticle, baton + stun), the enemy turn with a
// stunned unit, the full card, then the unlocks (wild recruit, Thug for hire at the trader, ladder stages).
// Usage: node tools/e2e-humans.mjs 390 844 portrait   (URL=https://galosman.github.io/capsule-collisuem-/ for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html';
const HUM = ['scrapper', 'thug', 'bountyHunter', 'enforcerRecruit'];
const browser = await launch();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

async function open(dev) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const logs = []; watch(page, logs);
  if (!process.env.URL) await installRoutes(page, ROOT);
  await page.goto(BASE + (dev ? (BASE.includes('?') ? '&dev' : '?dev') : ''), { waitUntil: 'load' }); await page.waitForTimeout(1500);
  return { ctx, page, logs, ev: (f, a) => page.evaluate(f, a) };
}

/* ---------------- dev mode: everything unlocked ---------------- */
{
  const { page, logs, ev } = await open(true);
  const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
  console.log('version', await ev(() => window.__capsule.version));
  ok(+(await ev(() => window.__capsule.version)).split('.')[1] >= 19, 'version 2.19.0+');
  // Edit Team
  await page.tap('#btnTeam'); await page.waitForTimeout(1200);
  const tiles = await ev(() => [...document.querySelectorAll('#teamRoster .mtile')].map((t) => ({ name: t.querySelector('.nm').innerText, img: t.querySelector('img').src, w: t.querySelector('img').naturalWidth })));
  for (const n of ['Slum Scrapper', 'Black Market Thug', 'Quota Bounty Hunter', 'Enforcer Recruit']) {
    const t = tiles.find((x) => x.name.startsWith(n));
    ok(t && /\.jpg$/.test(t.img) && t.w > 0, n + ': tile with portrait');
    ok(t && t.name.includes('⚙ NEUTRAL'), n + ': ⚙ NEUTRAL instead of an element');
  }
  ok(!tiles.some((t) => /Barricade/.test(t.name)), 'barricade is not a pickable unit');
  await page.evaluate(() => { const el = [...document.querySelectorAll('#teamRoster .mtile')].find((t) => t.innerText.includes('Slum Scrapper')); el.scrollIntoView(); });
  await page.waitForTimeout(400); await page.screenshot({ path: `${SCRATCH}/hum-${tag}-team.png` });
  await page.tap('#btnTeamDone'); await page.waitForTimeout(300);
  ok(await ev(() => window.__capsule.profile.setTeam(['scrapper', 'thug', 'bountyHunter', 'enforcerRecruit', 'flameDragon'])), 'team of 4 humans + Dragon saved');
  await ev(() => { window.__capsule.settings.mode = 'skirmish'; window.__capsule.settings.map = 'classic'; });
  await page.tap('#btnStart'); await page.waitForTimeout(3500);
  ok(await ev((H) => H.every((t) => { const c = window.__capsule; const u = c.state.units.find((v) => v.team === 'player' && v.type === t); return u && c.views.get(u.id) && c.views.get(u.id).root.visible; }), HUM), 'all 4 humans on the board');
  // Stage: put the pieces where the abilities can be tried (plains), plenty of AP.
  await ev(() => {
    const c = window.__capsule, s = c.state;
    const place = { 'player-scrapper': [3, 5], 'player-thug': [4, 4], 'player-bountyHunter': [1, 5], 'player-enforcerRecruit': [5, 4], 'enemy-ironKnight': [5, 3], 'enemy-flameDragon': [4, 3], 'enemy-seaSerpent': [3, 2] };
    for (const [id, [x, z]] of Object.entries(place)) {
      const u = s.units.find((v) => v.id === id), o = s.units.find((v) => v.alive && v !== u && v.x === x && v.z === z);
      if (o) { o.x = u.x; o.z = u.z; }
      u.x = x; u.z = z; s.board[z][x] = 'Plains';
    }
    for (const u of s.units) { const v = c.views.get(u.id), p = c.world(u.x, u.z); v.root.position.set(p.x, p.y, p.z); }
    s.ap = 20; c.refresh();
  });
  const useAbility = async (id, x, z) => {
    await ev((i) => window.__capsule.select(i), id); await page.waitForTimeout(300);
    const label = await page.textContent('#btnAbility');
    await page.tap('#btnAbility'); await page.waitForTimeout(300);
    if (x != null) { await ev(([x, z]) => window.__capsule.aimTap(x, z), [x, z]); await page.waitForTimeout(250); }
    const pv = await ev(() => document.getElementById('preview').innerText);
    await page.tap('#btnAbility');
    await until(() => !window.__capsule.busy);
    await page.waitForTimeout(300);
    return { label, pv };
  };
  // Scrap Barricade
  let r = await useAbility('player-scrapper', 3, 4);
  console.log('  ' + r.label + ' | ' + r.pv);
  ok(/SCRAP BARRICADE · 2 AP/.test(r.label), 'gold button: Scrap Barricade · 2 AP');
  const bar = await ev(() => { const c = window.__capsule, b = c.state.units.find((u) => u.type === 'barricade' && u.alive); return b && { x: b.x, z: b.z, vis: c.views.get(b.id) && c.views.get(b.id).root.visible }; });
  ok(bar && bar.x === 3 && bar.z === 4 && bar.vis, 'barricade built on the picked tile and drawn');
  // Mark Target
  r = await useAbility('player-bountyHunter', 3, 2);
  console.log('  ' + r.label + ' | ' + r.pv);
  ok(await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === 'enemy-seaSerpent'); return !!(u.status && u.status.mark) && !!c.views.get(u.id).status.mark; }), 'Mark Target: Sea Serpent marked, red reticle shown');
  // Contraband Stim
  const hp0 = await ev(() => window.__capsule.state.units.find((v) => v.id === 'player-thug').hp);
  r = await useAbility('player-thug');
  console.log('  ' + r.label + ' | ' + r.pv);
  ok(await ev((hp) => { const u = window.__capsule.state.units.find((v) => v.id === 'player-thug'); return u.status.stim && u.hp === hp - Math.round(u.maxHp * 0.1); }, hp0), 'Contraband Stim: stimmed, paid 10% HP');
  // Shock Baton
  r = await useAbility('player-enforcerRecruit', 5, 3);
  console.log('  ' + r.label + ' | ' + r.pv);
  ok(/STUN/.test(r.pv), 'baton preview shows STUN');
  const kn = await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'enemy-ironKnight'); return { hp: u.hp, max: u.maxHp, stun: !!(u.status && u.status.stun), alive: u.alive, x: u.x, z: u.z }; });
  ok(kn.hp < kn.max && kn.stun, 'Shock Baton: Iron Knight hit (' + kn.hp + '/' + kn.max + ') and stunned');
  // Stimmed thug attack preview
  await ev(() => window.__capsule.select('player-thug')); await page.waitForTimeout(200);
  const df = await ev(() => window.__capsule.screenOf(4, 3, 0.6));
  await page.touchscreen.tap(df.x, df.y); await page.waitForTimeout(400);
  const pv = await ev(() => document.getElementById('preview').innerText); console.log('  attack preview: ' + pv);
  ok(/STIM/.test(pv), 'attack preview shows the stim');
  await page.screenshot({ path: `${SCRATCH}/hum-${tag}-abilities.png` });
  // Full card of a human: hold-free path (tap the strip)
  await ev(() => window.__capsule.select('player-bountyHunter')); await page.waitForTimeout(300);
  await page.tap('#card'); await page.waitForTimeout(500);
  const card = await ev(() => { const o = document.getElementById('pfOv'); return o && !o.classList.contains('hidden') ? o.innerText : ''; });
  ok(/QUOTA BOUNTY HUNTER/.test(card) && /⚙ NEUTRAL/.test(card) && /Mark Target/.test(card), 'full card: name, ⚙ NEUTRAL, ability');
  await page.screenshot({ path: `${SCRATCH}/hum-${tag}-card.png` });
  await ev(() => { const o = document.getElementById('pfOv'); const x = o.querySelector('.pfX'); if (x) x.click(); });
  // End turn: the stunned Knight must not act on the enemy turn.
  await ev(() => window.__capsule.endTurn());
  ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, 60000), 'enemy turn played out');
  const kn2 = await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'enemy-ironKnight'); return { x: u.x, z: u.z, attacked: u.attackedAt, stun: !!(u.status && u.status.stun), alive: u.alive }; });
  ok(!kn2.alive || (kn2.x === kn.x && kn2.z === kn.z && !kn2.attacked && !kn2.stun), 'stunned Knight skipped its turn and the stun wore off ' + JSON.stringify(kn2));
  ok(await ev(() => window.__capsule.logText()).then((t) => /Shock Baton|barricade|Barricade/i.test(t)), 'battle log lines');
  await page.screenshot({ path: `${SCRATCH}/hum-${tag}-after.png` });
  // Close-up of the pieces for the record.
  const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'dev: no console errors ' + errs.join(' | '));
}

/* ---------------- normal save: locks and unlocks ---------------- */
{
  const { page, logs, ev } = await open(false);
  ok(await ev((H) => H.every((t) => !window.__capsule.profile.earned(t)), HUM), 'fresh save: all 4 humans still to earn in Story mode');
  await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300);
  await page.tap('#btnTeam'); await page.waitForTimeout(1000);
  await page.evaluate(() => { const el = [...document.querySelectorAll('#teamRoster .mtile')].find((t) => t.innerText.includes('Black Market Thug')); el.scrollIntoView(); el.click(); });
  await page.waitForTimeout(300);
  const info = await page.textContent('#teamInfo'); console.log('  ' + info);
  ok(/joined your story/.test(info) && /Trader/.test(info), 'locked tile says how to get him');
  await page.tap('#btnTeamDone').catch(() => {}); await ev(() => document.getElementById('team').classList.add('hidden'));
  // Wild recruit
  await page.tap('#btnStart'); await page.waitForTimeout(1500);
  const encs = await ev(() => window.__capsule.explore().zone.encounters.map((e) => e.id));
  ok(encs.includes('ash-scrappers') && encs.includes('ash-blackmarket'), 'Scrapper Gang + Black Market Crew in Ashford');
  const res = await ev(() => { const x = window.__capsule.explore(); return x.battleResult(x.zone.encounters.find((e) => e.id === 'ash-scrappers'), true); });
  ok(res.recruit === 'scrapper' && await ev(() => window.__capsule.profile.earned('scrapper')), 'beating the Scrapper Gang recruits the Scrapper');
  // Trader hire
  await ev(() => window.__capsule.explore().save.addGold(200));
  await ev(() => { const x = window.__capsule.explore(); x.stop(); x.me.x = 17.5; x.me.z = 6.6; });
  await page.waitForTimeout(500);
  await page.tap('#xAct'); await page.waitForTimeout(500);
  ok(await page.isVisible('#xHire-thug'), 'Capsule Trader offers the Thug');
  await page.screenshot({ path: `${SCRATCH}/hum-${tag}-trader.png` });
  await page.tap('#xHire-thug .buy'); await page.waitForTimeout(400);
  ok(await ev(() => window.__capsule.profile.earned('thug')), 'hired the Thug');
  ok(!(await page.isVisible('#xHire-thug')), 'hire row gone once hired');
  // Ladder stages
  ok(await ev(() => { const p = window.__capsule.profile; p.clearStage(0); p.clearStage(1); return p.earned('bountyHunter') && !p.earned('enforcerRecruit'); }), 'stage 2 unlocks the Bounty Hunter');
  ok(await ev(() => { const p = window.__capsule.profile; p.clearStage(2); return p.earned('enforcerRecruit'); }), 'stage 3 unlocks the Enforcer Recruit');
  const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'normal: no console errors ' + errs.join(' | '));
}
await browser.close();
