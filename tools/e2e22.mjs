import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
const fightIfAsked = (pg) => pg.evaluate(() => { const b = document.getElementById('pfFight'); if (b && !document.getElementById('pfOv').classList.contains('hidden')) b.click(); }); // v2.7 rival card before ladder fights
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(300);
const nodes = () => ev(() => [...document.querySelectorAll('#ladderBar .node')].map(n => n.className.replace('node ', '')));
console.log('nodes fresh:', JSON.stringify(await nodes()), '| count:', await page.textContent('#ladderCount'));
await page.screenshot({ path: `${SCRATCH}/v22-${tag}-menu-fresh.png` });
await page.tap('#ladderBar .node >> nth=3'); await page.waitForTimeout(200);
console.log('tap locked stage 4 -> selected stays:', await ev(() => window.__capsule.settings.stage));
console.log('start label:', await page.textContent('#btnStart'));
await page.tap('#btnStart'); await page.waitForTimeout(300); await fightIfAsked(page); await page.waitForTimeout(2600);
console.log('match:', JSON.stringify(await ev(() => ({ ...window.__capsule.match, map: window.__capsule.state.map, apBy: window.__capsule.state.apBy }))));
// force a win
await ev(async () => {
  const { world } = await import('http://game.test/src/models.js');
  const c = window.__capsule, s = c.state, mv = (id, x, z) => { const u = s.units.find(u => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  mv('player-flameDragon', 5, 2); mv('enemy-ironKnight', 7, 3); s.units.find(u => u.id === 'enemy-symbol').hp = 1;
});
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
let p = await ev(() => window.__capsule.screenOf(7, 0, 0.6)); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
await page.tap('#btnAttack'); await page.waitForTimeout(3800);
console.log('winner:', await ev(() => window.__capsule.state.winner), '|', await page.textContent('#resultTitle'), '|', await page.textContent('#resultText'));
console.log('reward:', await page.textContent('#rewardTitle'), '| offers', await ev(() => document.querySelectorAll('#rewardList .ctile').length), '| buttons hidden', await ev(() => document.getElementById('resultBtns').classList.contains('hidden')));
await page.screenshot({ path: `${SCRATCH}/v22-${tag}-stage-clear.png` });
await page.tap('#rewardList .ctile >> nth=0'); await page.waitForTimeout(400);
console.log('picked:', await page.textContent('#rewardTitle'), '| next visible:', await ev(() => !document.getElementById('btnNext').classList.contains('hidden')), '| again label:', await page.textContent('#btnAgain'));
console.log('cleared:', await ev(() => window.__capsule.profile.ladderCleared), '| saved:', await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1')).ladder.cleared));
await page.screenshot({ path: `${SCRATCH}/v22-${tag}-picked.png` });
await page.tap('#btnNext'); await page.waitForTimeout(300); await fightIfAsked(page); await page.waitForTimeout(2800);
console.log('next ->', JSON.stringify(await ev(() => ({ stage: window.__capsule.match.stage, map: window.__capsule.state.map, water: window.__capsule.state.board.flat().filter(t => t === 'Water').length, alive: window.__capsule.state.units.filter(u => u.alive).length }))));
await page.screenshot({ path: `${SCRATCH}/v22-${tag}-stage2.png` });
// reload: progress persists
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(300);
console.log('after reload nodes:', JSON.stringify(await nodes()), '| count:', await page.textContent('#ladderCount'));
await page.screenshot({ path: `${SCRATCH}/v22-${tag}-menu-progress.png` });
await browser.close();

// boss scenario with seeded progress
const b2 = await launch();
const c2 = await b2.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await c2.addInitScript(() => { try { if (!localStorage.getItem('capsule.profile.v1')) localStorage.setItem('capsule.profile.v1', JSON.stringify({ wins: 5, losses: 0, collection: { vitality: 2, sharpened: 2, bulwark: 2 }, deck: ['vitality', 'sharpened', 'bulwark'], ladder: { cleared: 4 } })); localStorage.setItem('capsule.settings.v2', JSON.stringify({ mode: 'ladder', stage: 4, difficulty: 'normal', map: 'classic' })); } catch (e) {} });
const pg = await c2.newPage(); const l2 = []; watch(pg, l2);
await installRoutes(pg, ROOT);
await pg.goto('http://game.test/index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1200);
console.log('boss menu:', await pg.textContent('#ladderCount'), '|', await pg.textContent('#btnStart'));
await pg.screenshot({ path: `${SCRATCH}/v22-${tag}-menu-boss.png` });
await pg.tap('#btnStart'); await pg.waitForTimeout(300); await fightIfAsked(pg); await pg.waitForTimeout(2800);
console.log('boss state:', JSON.stringify(await pg.evaluate(() => { const s = window.__capsule.state; return { apBy: s.apBy, enemySymbolHp: s.units.find(u => u.id === 'enemy-symbol').maxHp, ap: s.ap, dots: document.querySelectorAll('#apDots i').length }; })));
await pg.tap('#btnEnd'); await pg.waitForTimeout(250); await pg.tap('#btnEnd').catch(() => {});
await pg.waitForTimeout(2300);
console.log('during enemy turn: turn=', await pg.evaluate(() => window.__capsule.state.turn), 'dots=', await pg.evaluate(() => document.querySelectorAll('#apDots i').length), 'apText=', await pg.textContent('#apNum'));
await pg.screenshot({ path: `${SCRATCH}/v22-${tag}-boss-enemy-turn.png` });
await pg.waitForTimeout(9000);
console.log('back to player? turn=', await pg.evaluate(() => window.__capsule.state.turn), 'dots=', await pg.evaluate(() => document.querySelectorAll('#apDots i').length));
console.log('errors:', [...logs, ...l2].filter(l => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)).join('\n') || 'none');
await b2.close();
