// v2.8 test (e2e29): the Enforcer (2-tile Colossus) in Edit Team, on the board, moving, attacking, Lockdown Slam.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const waitIdle = async (ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy)) return true; await page.waitForTimeout(150); } return false; };
const tapTile = async (x, z) => { const p = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.05), [x, z]); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250); };
const E = () => ev(() => { const u = window.__capsule.state.units.find((u) => u.id === 'player-enforcer'); return u && { x: u.x, z: u.z, hp: u.hp, alive: u.alive }; });

await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
// Edit Team: pick the Enforcer through the UI
await page.tap('#btnTeam'); await page.waitForTimeout(500);
ok(await ev(() => document.querySelectorAll('#teamRoster .mtile').length) === 12, '12 monsters listed');
const tiles = await page.$$('#teamRoster .mtile');
const names = await Promise.all(tiles.map((t) => t.textContent()));
const enfIdx = names.findIndex((n) => n.includes('Enforcer'));
ok(enfIdx >= 0 && names[enfIdx].includes('2 team slots') && names[enfIdx].includes('Lockdown Slam'), 'Enforcer tile shows slots + ability');
// bench Sea Serpent only: 4 slots used, Enforcer needs 2 -> refused
await page.tap('#teamSlots .tslot >> nth=2'); await page.waitForTimeout(150);
await (await page.$$("#teamRoster .mtile"))[enfIdx].tap(); await page.waitForTimeout(150);
ok((await page.textContent('#teamInfo')).includes('needs 2 free slots'), 'needs 2 free slots message');
await page.tap('#teamSlots .tslot >> nth=2'); await page.waitForTimeout(150);   // bench one more
await (await page.$$('#teamRoster .mtile'))[enfIdx].tap(); await page.waitForTimeout(200);
ok(await ev(() => document.querySelectorAll('#teamSlots .tslot.wide').length) === 1, 'Enforcer fills a double slot');
ok((await page.textContent('#btnTeamDone')) === 'DONE', 'team complete with 4 monsters');
await page.screenshot({ path: `${SCRATCH}/v29-${tag}-team.png` });
await page.tap('#btnTeamDone'); await page.waitForTimeout(300);
const team = await ev(() => window.__capsule.profile.team);
ok(team.includes('enforcer') && team.length === 4, 'saved team: ' + team.join(','));
// fight
await page.tap('#btnStart'); await page.waitForTimeout(2800);
let e = await E(); ok(e && e.x === 1 && e.z === 6, 'Enforcer spawned on (1,6)-(2,6)');
const centred = await ev(() => { const c = window.__capsule, v = c.views.get('player-enforcer'); return Math.abs(v.root.position.x - 0.5 * (c.world(1, 6).x + c.world(2, 6).x)) < 0.01; });
ok(centred, 'model centred between its 2 tiles');
await page.screenshot({ path: `${SCRATCH}/v29-${tag}-board.png` });
// move: select, tap the right half destination -> anchor one left
await ev(() => { const s = window.__capsule.state; s.board = s.board.map((r) => r.map(() => 'Plains')); });
await ev(() => window.__capsule.select('player-enforcer')); await page.waitForTimeout(250);
const hl = await ev(() => [...window.__capsule.overlayModes()].filter(([, m]) => m === 'move').map(([k]) => k));
ok(hl.includes('3,5') && hl.includes('2,5'), 'move highlights cover both halves');
await tapTile(3, 5); await waitIdle();
e = await E(); ok(e.x === 2 && e.z === 5, 'tapping a tile moves so the body covers it (anchor ' + e.x + ',' + e.z + ')');
ok(await ev(() => window.__capsule.state.ap) === 4, '2 steps = 2 AP');
// attack an enemy diagonal to the right half; then slam
await ev(() => { const c = window.__capsule, s = c.state, put = (id, x, z) => { const u = s.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(c.world(x, z)); };
  put('enemy-flameDragon', 2, 4); put('enemy-ironKnight', 3, 4); put('enemy-symbol', 3, 3); s.ap = 6; c.refresh(); });
await ev(() => window.__capsule.select('player-enforcer')); await page.waitForTimeout(200);
await page.tap('#btnAbility'); await page.waitForTimeout(250);
const gold = await ev(() => [...window.__capsule.overlayModes()].filter(([, m]) => m === 'ability').map(([k]) => k).sort());
ok(JSON.stringify(gold) === JSON.stringify(['2,4', '3,4']), 'slam offers the 2 tiles in front: ' + gold.join(' '));
await tapTile(3, 4); await page.waitForTimeout(150);
ok((await page.textContent('#preview')).includes('Slam'), 'slam preview: ' + await page.textContent('#preview'));
await page.screenshot({ path: `${SCRATCH}/v29-${tag}-aim.png` });
await page.tap('#btnAbility'); await page.waitForTimeout(400); await page.screenshot({ path: `${SCRATCH}/v29-${tag}-slam.png` }); await waitIdle();
const after = await ev(() => { const s = window.__capsule.state, g = (id) => s.units.find((u) => u.id === id); return { d: [g('enemy-flameDragon').x, g('enemy-flameDragon').z], k: [g('enemy-ironKnight').x, g('enemy-ironKnight').z], ap: s.ap }; });
ok(after.d[1] === 3 && after.k[1] === 4, 'dragon knocked back, knight crashed into its Symbol ' + JSON.stringify(after));
ok(after.ap === 2, 'slam cost 4 AP');
const dv = await ev(() => { const c = window.__capsule, v = c.views.get('enemy-flameDragon'); return Math.abs(v.root.position.z - c.world(2, 3).z) < 0.01; });
ok(dv, 'dragon model moved with the knockback');
ok((await page.textContent('#ticker')).includes('Lockdown Slam'), 'battle log line');
// enemy turn with the Enforcer on board
await page.tap('#btnEnd'); await page.waitForTimeout(300); if ((await page.textContent('#btnEnd')).includes('AGAIN')) await page.tap('#btnEnd');
await page.waitForTimeout(1500); await waitIdle(30000);
ok(await ev(() => window.__capsule.state.turn === 'player' || !!window.__capsule.state.winner), 'enemy AI played around the Enforcer');
await page.screenshot({ path: `${SCRATCH}/v29-${tag}-after.png` });
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
