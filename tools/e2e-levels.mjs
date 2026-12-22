// v2.62 commander levels: level lines + reward track in Choose Commander, field version locked until level 5, a real win
// and a real loss pay XP on the result screen (level-up + WEAR button), recolours on the board / in the hub, commander
// profile picture, an old save that already fields a commander keeps it, saves persist.
// Usage: SCRATCH=/tmp/capsule-scratch [URL=https://galosman.github.io/capsule-collisuem-/] node tools/e2e-levels.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL_ = process.env.URL || 'http://game.test/index.html';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const part = (p) => !process.env.PART || process.env.PART === p;   // PART=A..E runs one scenario
const browser = await launch(), logs = [];
async function open(profile, settings = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(([p, s]) => { try { if (!localStorage.getItem('capsule.profile.v1')) { localStorage.setItem('capsule.profile.v1', JSON.stringify(p)); localStorage.setItem('capsule.settings.v2', JSON.stringify({ mode: 'skirmish', map: 'classic', ...s })); } } catch (e) {} }, [profile, settings]);
  const page = await ctx.newPage(); watch(page, logs); if (!process.env.URL) await installRoutes(page, ROOT);
  const ready = async () => { await page.waitForFunction(() => window.__capsule && window.__capsuleReady, null, { timeout: 30000 }); await page.waitForTimeout(700); };
  await page.goto(URL_, { waitUntil: 'load' }); await ready();
  return { page, ctx, ready, ev: (f, a) => page.evaluate(f, a), shot: (n) => page.screenshot({ path: `${SCRATCH}/levels-${tag}-${n}.png` }) };
}
// Ends the running fight for real: a Symbol on 1 HP takes the last hit.
async function finish({ page, ev }, winner) {
  await ev(async (win) => {
    const { world } = await import(new URL('src/models.js', location.href).href);
    const c = window.__capsule, s = c.state, put = (u, x, z) => { u.x = x; u.z = z; c.views.get(u.id).root.position.copy(world(x, z)); };
    const d = s.units.find((u) => u.id === 'player-flameDragon'), foe = s.units.find((u) => u.id === 'enemy-ironKnight');
    if (win) { const sy = s.units.find((u) => u.id === 'enemy-symbol'); put(foe, 3, 0); put(d, sy.x - 2, sy.z + 2); sy.hp = 1; }
    else { const me = s.units.find((u) => u.id === 'player-symbol'); me.hp = 1; put(foe, me.x + 1, me.z); }   // (hits on his monsters would be intercepted)
  }, winner === 'player');
  if (winner === 'player') {
    await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
    const p = await ev(() => { const s = window.__capsule.state.units.find((u) => u.id === 'enemy-symbol'); return window.__capsule.screenOf(s.x, s.z, 0.6); });
    await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300); await page.tap('#btnAttack');
  } else await ev(() => { const b = document.getElementById('btnEnd'); b.click(); b.click(); });
  await page.waitForFunction(() => window.__capsule.state.winner && !document.getElementById('result').classList.contains('hidden'), null, { timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(1300);
  ok(await ev(() => window.__capsule.state.winner) === winner, winner + ' won');
}
const skinOnBoard = (id) => window.__capsule.views.get(id).ink.mat.userData.skin || '';

// 1) A save close to level 3 with Orphan Man.
if (part('A')) {
const A = await open({ wins: 9, losses: 4, ladder: { cleared: 5 }, commander: 'orphan', xp: { orphan: 160 }, team: ['kira', 'flameDragon', 'ironKnight', 'seaSerpent'] });
console.log(await A.page.textContent('#ver'));
ok(/Orphan Man · LV 2/.test(await A.page.textContent('#cmSumName')), 'menu line: ' + await A.page.textContent('#cmSumName'));
await A.page.tap('#btnCommander'); await A.page.waitForTimeout(500);
ok(await A.ev(() => document.querySelectorAll('.cmCard .cmLv').length) === 6, 'level line on every commander');
ok(await A.ev(() => document.querySelector('#cmField button[data-f=field]').disabled) && /Reach level 5 with Orphan Man/.test(await A.page.textContent('#cmField')), 'field version locked below level 5');
ok(await A.ev(() => [...document.querySelectorAll('#cmRewards .rwLine')].map((r) => r.dataset.kind + (r.classList.contains('lk') ? '-' : '+')).join()) === 'avatar+,skin-,field-,capsule-,accessory-', 'reward track at level 2');
ok(/Coming soon/.test(await A.page.textContent('#cmRewards .rwLine[data-kind=accessory]')), 'main character accessory is only announced');
await A.ev(() => document.getElementById('cmRewards').scrollIntoView({ block: 'center' })); await A.page.waitForTimeout(200); await A.shot('track');
const y0 = await A.ev(() => document.querySelector('#cmOv .sheet').scrollTop);
await A.page.tap('#cmRewards button[data-av]'); await A.page.waitForTimeout(300);
ok(Math.abs(await A.ev(() => document.querySelector('#cmOv .sheet').scrollTop) - y0) < 3, 'a switch keeps the scroll place');
await A.ev(() => document.getElementById('cmDone').click()); await A.page.waitForTimeout(300);
ok(/orphan\.webp/.test(await A.ev(() => document.getElementById('pfMenuPic').src)), 'commander portrait is the profile picture');
await A.page.tap('#btnStart'); await A.page.waitForTimeout(2800);
ok(await A.ev(skinOnBoard, 'player-symbol') === '', 'original colours in the fight');
await finish(A, 'player');
let t = await A.page.textContent('#resultXp');
ok(/\+100 XP/.test(t) && /LEVEL 3!/.test(t) && /Crimson Coat/.test(t) && /Next at level 5: Orphan Man on the field/.test(t), 'win: ' + t);
await A.shot('win');
await A.page.tap('#resultXp button[data-skin=orphan]'); await A.page.waitForTimeout(300);
ok(/ON/.test(await A.page.textContent('#resultXp button[data-skin=orphan]')), 'recolour switched on from the result screen');
await A.page.tap('#btnAgain'); await A.page.waitForTimeout(2800);
ok(await A.ev(skinOnBoard, 'player-symbol') === 'Crimson Coat' && await A.ev(skinOnBoard, 'player-kira') === '', 'Orphan Man wears it, Kira does not');
await A.shot('board');
await finish(A, 'enemy');
t = await A.page.textContent('#resultXp'); ok(/\+60 XP/.test(t) && !/LEVEL 4!/.test(t), 'loss: ' + t); await A.shot('loss');
ok(await A.ev(() => window.__capsule.profile.xpOf('orphan')) === 320, '160 + 100 + 60 XP, paid once per fight');
await A.page.tap('#btnToMenu'); await A.page.waitForTimeout(500);
await A.page.reload({ waitUntil: 'load' }); await A.ready();
ok(await A.ev(() => window.__capsule.profile.xpOf('orphan')) === 320 && await A.ev(skinOnBoard, 'player-symbol') === 'Crimson Coat', 'XP and recolour survive a reload');
await A.page.tap('#btnStart'); await A.page.waitForTimeout(2500); await A.page.tap('#btnMenu').catch(() => {}); await A.page.waitForTimeout(400);
await A.ev(() => { const b = document.getElementById('btnQuit'); b.click(); b.click(); }); await A.page.waitForTimeout(600);
ok(await A.ev(() => window.__capsule.profile.xpOf('orphan')) === 320, 'quitting pays nothing');
await A.ctx.close();
}

// 2) Level 7: field version + Kira's recolour. Fielded Orphan Man wears his too.
if (part('B')) {
const B = await open({ wins: 30, losses: 10, ladder: { cleared: 5 }, commander: 'orphan', xp: { orphan: 1400 }, skins: ['orphan', 'kira'] });
await B.page.tap('#btnCommander'); await B.page.waitForTimeout(400);
await B.ev(() => document.querySelector('#cmField button[data-f=field]').click()); await B.page.waitForTimeout(400);
ok(await B.ev(() => document.querySelectorAll('#cmField .cmAdv>div').length) === 2, 'level 7: the field version opens');
await B.ev(() => document.getElementById('cmRewards').scrollIntoView({ block: 'center' })); await B.page.waitForTimeout(200); await B.shot('track7');
await B.ev(() => document.getElementById('cmDone').click()); await B.page.waitForTimeout(300); await B.page.tap('#btnStart'); await B.page.waitForTimeout(3000);
ok(await B.ev(() => !!window.__capsule.state.field.player) && await B.ev(skinOnBoard, 'player-fieldOrphan') === 'Crimson Coat' && await B.ev(skinOnBoard, 'player-symbol') === 'Crimson Fatigues', 'fielded Orphan Man and advisor Kira wear their recolours');
await B.shot('field'); await B.ctx.close();
}

// 3) Before levels existed this player already fielded Cleo: they keep it, Phattra stays locked.
if (part('C')) {
const C = await open({ wins: 12, losses: 6, ladder: { cleared: 2 }, commander: 'cleo' }, { field: { cleo: 'horusBlade' } });
ok(/ON THE FIELD/.test(await C.page.textContent('#cmSumSub')), 'old save keeps its fielded Cleo at level 1');
await C.page.tap('#btnCommander'); await C.page.waitForTimeout(300); await C.page.tap('.cmCard[data-id=phattra]'); await C.page.waitForTimeout(300);
ok(await C.ev(() => document.querySelector('#cmField button[data-f=field]').disabled), 'Phattra still needs level 5');
await C.ctx.close();
}

// 4) Hub: Orphan Man's recolour shows there as well.
if (part('D')) {
const D = await open({ wins: 5, ladder: { cleared: 5 }, commander: 'cleo', xp: { orphan: 900 }, skins: ['orphan'] }, { mode: 'story' });
await D.page.tap('#btnStart'); await D.page.waitForTimeout(2500);
for (let i = 0; i < 3 && await D.ev(() => !!window.__capsule.explore().scene); i++) { await D.ev(() => window.__capsule.explore().skipScene()); await D.page.waitForTimeout(900); }
await D.shot('hub'); await D.ctx.close();
}

// 5) Classic 3D style: commander + capsule recolours on 3D pieces.
if (part('E')) {
const E = await open({ wins: 30, ladder: { cleared: 5 }, commander: 'kael', xp: { kael: 1400 }, skins: ['kael', 'enforcerRecruit'], team: ['enforcerRecruit', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] }, { art: 'classic' });
await E.page.tap('#btnCommander'); await E.page.waitForTimeout(400); await E.ev(() => document.getElementById('cmRewards').scrollIntoView({ block: 'center' })); await E.page.waitForTimeout(200); await E.shot('classic');
ok(/Coming soon/.test(await E.page.textContent('#cmRewards .rwLine[data-kind=field]')), 'Kael: field version announced as coming soon');
await E.ctx.close();
}
const errs = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)); ok(!errs.length, 'no errors ' + errs.join(' | '));
await browser.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
