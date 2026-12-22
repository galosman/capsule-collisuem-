// v2.60 cards + post-fight rewards switched off: an old save with a strong deck keeps its data but fights without it,
// no deck group, no reward pick (win and loss), ladder progress still counts, trader without cards.
// Usage: SCRATCH=/tmp/capsule-scratch [URL=https://galosman.github.io/capsule-collisuem-/] node tools/e2e-nocards.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL_ = process.env.URL || 'http://game.test/index.html';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const browser = await launch(), logs = [];
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => { try { if (!localStorage.getItem('capsule.profile.v1')) {
  localStorage.setItem('capsule.profile.v1', JSON.stringify({ wins: 7, losses: 2, collection: { vitality: 3, sharpened: 3, bulwark: 2, swiftWings: 1, keenEye: 2 }, deck: ['sharpened', 'vitality', 'swiftWings'], ladder: { cleared: 1 } }));
  localStorage.setItem('capsule.settings.v2', JSON.stringify({ mode: 'ladder', stage: 1, difficulty: 'normal', map: 'classic' }));
  localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 200, where: 'khemet', cleared: ['ash-ember', 'ash-tide', 'ash-enforcer'], seen: ['ashford-arrive', 'khemet-arrive'], pos: { khemet: { x: 5.5, z: 19.6 } } }));
} } catch (e) {} });
const page = await ctx.newPage(); watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const shot = (n) => page.screenshot({ path: `${SCRATCH}/nocards-${tag}-${n}.png` });
await page.goto(URL_, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule && window.__capsuleReady, null, { timeout: 30000 }); await page.waitForTimeout(800);
console.log(await page.textContent('#ver'));
ok(!(await page.isVisible('#deckGroup')), 'no YOUR DECK in the menu');
ok(!/reward|deck|card/i.test(await page.textContent('#stageInfo')), 'stage info has no reward / enemy deck: ' + await page.textContent('#stageInfo'));
ok(!/reward|deck|\bcards?\b/i.test(await page.textContent('#how')), 'how to play mentions no cards');
await ev(() => document.getElementById('ladderOpts').scrollIntoView()); await shot('ladder');
const fight = async () => { await page.waitForTimeout(400); if (await page.isVisible('#pfFight')) { ok(!/\bCARDS\b/.test(await page.textContent('#pfBody')), 'rival card has no CARDS stat'); await shot('rival'); await page.tap('#pfFight'); } await page.waitForTimeout(2800); };
await page.tap('#btnStart'); await fight();
ok(await ev(() => window.__capsule.state.units.every((u) => !u.mod)), 'nobody on the board has card bonuses');
ok(await ev(() => window.__capsule.state.units.find((u) => u.type === 'flameDragon' && u.team === 'player').maxHp === window.__capsule.state.units.find((u) => u.type === 'flameDragon' && u.team === 'enemy').maxHp), 'same HP on both sides');
{ const rows = JSON.stringify(await ev(() => window.__capsule.logRows('all'))); ok(rows.length > 40 && !/\bdeck\b|\bcards?\b/i.test(rows), 'battle log mentions no cards'); }
// End the fight for real: strike the last hit point of a Symbol.
const kill = async (winner) => {
  if (winner === 'enemy') { await ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'player' && u.id !== 'player-symbol' && u.type !== 'flameDragon') { u.alive = false; u.hp = 0; } }); }
  await ev(async (win) => {
    const { world } = await import(new URL('src/models.js', location.href).href);
    const c = window.__capsule, s = c.state, put = (u, x, z) => { u.x = x; u.z = z; c.views.get(u.id).root.position.copy(world(x, z)); };
    const d = s.units.find((u) => u.id === 'player-flameDragon'), foe = s.units.find((u) => u.id === 'enemy-ironKnight');
    if (win === 'player') { const sy = s.units.find((u) => u.id === 'enemy-symbol'); put(foe, 3, 0); put(d, sy.x - 2, sy.z + 2); sy.hp = 1; }
    else { d.hp = 1; put(foe, d.x + 1, d.z); }
  }, winner);
  if (winner === 'player') {
    await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
    const p = await ev(() => { const s = window.__capsule.state.units.find((u) => u.id === 'enemy-symbol'); return window.__capsule.screenOf(s.x, s.z, 0.6); });
    await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300); await page.tap('#btnAttack');
  } else await ev(() => { const b = document.getElementById('btnEnd'); b.click(); b.click(); });
  await page.waitForFunction(() => window.__capsule.state.winner, null, { timeout: 30000 }).catch(() => {});
  await page.waitForFunction(() => !document.getElementById('result').classList.contains('hidden'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
  ok(await ev(() => window.__capsule.state.winner) === winner, winner + ' won');
};
await kill('player');
ok(!(await page.isVisible('#reward')) && await page.isVisible('#btnNext') && await page.isVisible('#btnAgain'), 'win: no reward pick, buttons right away: ' + await page.textContent('#resultText'));
await shot('win');
ok(await ev(() => window.__capsule.profile.ladderCleared) === 2 && await ev(() => window.__capsule.profile.wins) === 8, 'stage cleared and win counted');
ok(/Bounty Hunter/.test(await page.textContent('#resultText')), 'stage 2 still unlocks the Bounty Hunter');
await page.tap('#btnToMenu'); await page.waitForTimeout(600); await page.tap('#segMode button[data-v=skirmish]'); await page.waitForTimeout(400);
ok(!/card/i.test(await page.textContent('#diffNote')), 'difficulty note: ' + await page.textContent('#diffNote'));
await page.tap('#btnStart'); await fight(); await kill('enemy');
ok(!(await page.isVisible('#reward')) && await page.isVisible('#btnAgain'), 'loss: no consolation card'); await shot('loss');
await page.tap('#btnToMenu'); await page.waitForTimeout(500);
const sv = await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1')));
ok(sv.collection.sharpened === 3 && sv.collection.swiftWings === 1 && sv.deck.join() === 'sharpened,vitality,swiftWings', 'old cards and deck still in the save');
// Khemet trader: nothing on sale yet.
await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300); await page.tap('#btnStart'); await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await ev(() => !!window.__capsule.explore().scene); i++) { await ev(() => window.__capsule.explore().skipScene()); await page.waitForTimeout(900); }
ok((await page.textContent('#xAct')).includes('TRADE'), 'at the Sun Bazaar');
await page.tap('#xAct'); await page.waitForTimeout(400);
const shop = await page.textContent('#xShopList'); ok(!/COMMON|RARE/.test(shop) && await page.isVisible('#xHire-thug'), 'trader sells only the Thug: ' + shop); await shot('shop');
await page.tap('#xHire-thug .buy'); await page.waitForTimeout(400);
ok(/Nothing for sale/.test(await page.textContent('#xShopList')), 'then nothing for sale: ' + await page.textContent('#xShopList'));
const errs = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)); ok(!errs.length, 'no errors ' + errs.join(' | '));
await browser.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
