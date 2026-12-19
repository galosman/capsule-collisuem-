import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('ready:', await page.evaluate(() => window.__capsuleReady), '| version:', await page.textContent('#ver'));
console.log('deck summary:', (await page.textContent('#deckSum')).replace(/\s+/g,' '));
await page.screenshot({ path: `${SCRATCH}/v21-${tag}-menu.png` });
await page.tap('#btnDeck'); await page.waitForTimeout(400);
console.log('deck info:', await page.textContent('#deckInfo'));
await page.screenshot({ path: `${SCRATCH}/v21-${tag}-deck.png` });
// unequip first card, then re-equip it
await page.tap('#deckSlots .ctile >> nth=0'); await page.waitForTimeout(200);
console.log('after unequip:', await page.evaluate(() => document.querySelectorAll('#deckSlots .ctile:not(.empty)').length), 'equipped,', await page.evaluate(() => document.querySelectorAll('#deckColl .ctile').length), 'in collection');
await page.tap('#deckColl .ctile >> nth=0'); await page.waitForTimeout(200);
console.log('after re-equip:', await page.evaluate(() => document.querySelectorAll('#deckSlots .ctile:not(.empty)').length), 'equipped');
await page.tap('#btnDeckDone'); await page.waitForTimeout(200);
await page.tap('#btnStart'); await page.waitForTimeout(2600);

// special move via touch
const info = await page.evaluate(async () => {
  const R = await import('http://game.test/src/rules.js'); const c = window.__capsule, s = c.state;
  const out = {};
  for (const id of ['player-shadowFiend','player-ironKnight','player-flameDragon','player-seaSerpent','player-forestGolem']) {
    const u = s.units.find(u => u.id === id), r = R.reachable(s, u);
    out[id] = [...r.special.values()].map(v => v.x + ',' + v.z + ':' + v.style).slice(0, 4);
  }
  return out;
});
console.log('special tiles at start:', JSON.stringify(info));
await page.evaluate(() => window.__capsule.select('player-shadowFiend')); await page.waitForTimeout(400);
await page.screenshot({ path: `${SCRATCH}/v21-${tag}-fiend.png` });
const card = await page.textContent('#cSkill'); console.log('card skill:', card);
const tgt = await page.evaluate(async () => {
  const R = await import('http://game.test/src/rules.js'); const c = window.__capsule, s = c.state;
  const u = s.units.find(u => u.id === 'player-shadowFiend'); const r = R.reachable(s, u);
  const sp = [...r.special.values()][0]; return sp ? { x: sp.x, z: sp.z, from: [u.x, u.z] } : null;
});
console.log('target special tile:', JSON.stringify(tgt));
let p = await page.evaluate(([x, z]) => window.__capsule.screenOf(x, z, 0.1), [tgt.x, tgt.z]);
await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250);
await page.screenshot({ path: `${SCRATCH}/v21-${tag}-leaping.png` });
await page.waitForTimeout(1500);
const after = await page.evaluate(() => { const s = window.__capsule.state, u = s.units.find(u => u.id === 'player-shadowFiend'); return { at: [u.x, u.z], ap: s.ap, busy: window.__capsule.busy }; });
console.log('after special move:', JSON.stringify(after), '(expected', tgt.x + ',' + tgt.z, 'ap 4)');

// win + reward flow
await page.evaluate(async () => {
  const { world } = await import('http://game.test/src/models.js');
  const c = window.__capsule, s = c.state, mv = (id, x, z) => { const u = s.units.find(u => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  mv('player-flameDragon', 5, 2); mv('enemy-ironKnight', 7, 3); s.units.find(u => u.id === 'enemy-symbol').hp = 1;
});
await page.evaluate(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
p = await page.evaluate(() => window.__capsule.screenOf(7, 0, 0.6)); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
await page.tap('#btnAttack'); await page.waitForTimeout(3800);
console.log('winner:', await page.evaluate(() => window.__capsule.state.winner));
console.log('reward title:', await page.textContent('#rewardTitle'), '| offers:', await page.evaluate(() => document.querySelectorAll('#rewardList .ctile').length), '| buttons hidden:', await page.evaluate(() => document.getElementById('resultBtns').classList.contains('hidden')));
await page.screenshot({ path: `${SCRATCH}/v21-${tag}-reward.png` });
await page.tap('#rewardList .ctile >> nth=1'); await page.waitForTimeout(500);
console.log('picked ->', await page.textContent('#rewardTitle'), '|', await page.textContent('#rewardNote'));
await page.screenshot({ path: `${SCRATCH}/v21-${tag}-picked.png` });
console.log('saved profile:', await page.evaluate(() => localStorage.getItem('capsule.profile.v1')));
await page.tap('#btnAgain'); await page.waitForTimeout(2500);
console.log('new match: winner=', await page.evaluate(() => window.__capsule.state.winner), 'alive=', await page.evaluate(() => window.__capsule.state.units.filter(u => u.alive).length));
console.log('errors:', logs.filter(l => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)).join('\n') || 'none');
await browser.close();
