// v2.13 exploration hub (Ashford – Slum Sector 3): EXPLORE button, HUD, walking (keys, thumbstick, tap-to-move),
// collision, caches, trader, NPC bubbles, locked exits, wild encounter -> Ashford battle -> back on the same spot.
// Usage: node tools/e2e-explore.mjs 390 844 portrait   (URL env var to test the live site: URL=https://galosman.github.io/capsule-collisuem-/)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/vx-${tag}-${n}.png` });
const X = () => ev(() => window.__capsule.explore());
const me = () => ev(() => { const m = window.__capsule.explore().me; return { x: m.x, z: m.z }; });
const tp = async (x, z) => { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await page.waitForTimeout(700); };
const tapAt = async (x, z, y = 0.3) => { const p = await ev(([x, z, y]) => window.__capsule.explore().screenOf(x, z, y), [x, z, y]); await page.touchscreen.tap(p.x, p.y); };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };

await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500);
ok(await page.isVisible('#btnExplore'), 'EXPLORE button on the menu');
const ver = await ev(() => window.__capsule.version); console.log('version', ver);
await page.tap('#btnExplore'); await page.waitForTimeout(1200);
ok(await ev(() => window.__capsule.explore().active && document.body.classList.contains('exploring')), 'hub open');
ok(await page.isVisible('#xZone') && (await page.textContent('#xZone')).includes('ASHFORD – SLUM SECTOR 3'), 'zone banner');
ok(!(await page.isVisible('#hud')) && !(await page.isVisible('#menu')), 'battle HUD and menu hidden');
ok(await page.isVisible('#xRadar') && await page.isVisible('#xStick') && await page.isVisible('#xMenu'), 'minimap, thumbstick, MENU');
ok(await ev(() => document.querySelectorAll('#xSquad .sq').length) === 6, 'squad portraits (lead + 5)');
ok((await page.textContent('#xCount')).includes('CACHES 0/3'), 'cache counter: ' + await page.textContent('#xCount'));
await page.waitForTimeout(600);
const ri = await ev(() => window.__capsule.explore().renderInfo());
console.log('render', JSON.stringify(ri)); ok(ri.calls < 160, 'draw calls ' + ri.calls);
const fps = await ev(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else r(n / 1.5); }; requestAnimationFrame(f); }));
console.log('fps (software GL in a headless test box)', Math.round(fps));
await shot('start');

// Keyboard walking.
let a = await me();
await page.keyboard.down('d'); await page.waitForTimeout(500); await page.keyboard.up('d');
let b = await me();
ok(Math.hypot(b.x - a.x, b.z - a.z) > 1, 'D key walks (' + JSON.stringify(a) + ' -> ' + JSON.stringify(b) + ')');
// Collision: walk into the north wall.
await tp(20.5, 3.5);
await page.keyboard.down('ArrowUp'); await page.waitForTimeout(1500); await page.keyboard.up('ArrowUp');
b = await me(); ok(b.z >= 2.27 && b.z < 2.6, 'buildings block (' + b.x.toFixed(2) + ', ' + b.z.toFixed(2) + ')');
// Canal blocks, bridge crosses.
await tp(6.5, 14.5); await page.keyboard.down('s'); await page.keyboard.down('d'); await page.waitForTimeout(900); await page.keyboard.up('s'); await page.keyboard.up('d');
b = await me(); ok(b.z < 16, 'fence + frozen canal block (z ' + b.z.toFixed(2) + ')');

// Thumbstick (drag the knob right).
await tp(13.5, 10.5); a = await me();
const sb = await page.locator('#xStick').boundingBox();
const cdp = await ctx.newCDPSession(page);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
await touch('touchStart', sb.x + sb.width / 2, sb.y + sb.height / 2);
for (let i = 1; i <= 5; i++) { await touch('touchMove', sb.x + sb.width / 2 + i * 10, sb.y + sb.height / 2); await page.waitForTimeout(30); }
await page.waitForTimeout(600); await touch('touchEnd', 0, 0);
b = await me(); ok(Math.hypot(b.x - a.x, b.z - a.z) > 1, 'thumbstick walks (' + JSON.stringify(b) + ')');
await page.waitForTimeout(200);
ok(await ev(() => !document.querySelector('#xStick i').style.transform), 'knob springs back');

// Tap-to-move around the canal via the bridge.
await tp(6.5, 14.5);
await tapAt(8.5, 21.5); await page.waitForTimeout(200);
ok(await until(() => { const m = window.__capsule.explore().me; return Math.hypot(m.x - 8.5, m.z - 21.5) < 0.6; }, 15000), 'tap-to-move crosses the bridge to the far bank');

// NPC speech bubble.
const lines = () => ev(() => [...document.querySelectorAll('.xb:not(.mark)')].map((e) => e.textContent).join(' | '));
await tp(16.4, 21.5); await page.waitForTimeout(700); ok(await lines() === '', 'nobody talks by themselves ' + await lines());
await ev(() => document.getElementById('xAct').click()); await page.waitForTimeout(300);
ok(await ev(() => [...document.querySelectorAll('.xb')].some((e) => e.textContent.includes('Canal froze'))), 'NPC speech bubble near the canal');
await page.waitForTimeout(400); await shot('bubble');

// Cache: tap it from a distance, walk there, it opens.
await tp(5.5, 5.5);
await tapAt(2.5, 2.5, 0.3);
ok(await until(() => window.__capsule.explore().save.cache('ash-c1'), 10000), 'tapping the NW cache walks there and opens it');
await page.waitForTimeout(300);
ok((await page.textContent('#xToast')).includes('+50 GOLD') && (await page.textContent('#xGold')).includes('50'), 'cache gives 50 gold: ' + await page.textContent('#xGold'));
ok((await page.textContent('#xCount')).includes('CACHES 1/3'), 'counter 1/3');
await shot('cache');
// The card cache.
await tp(31.5, 11.5); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('OPEN CACHE'), 'INTERACT button reads OPEN CACHE');
const cardsBefore = await ev(() => JSON.stringify(window.__capsule.profile.collection));
await page.tap('#xAct'); await page.waitForTimeout(300);
ok(cardsBefore === await ev(() => JSON.stringify(window.__capsule.profile.collection)), 'card cache pays gold instead (cards off): ' + await page.textContent('#xToast'));

// Trader.
await tp(17.5, 6.6); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('TRADE'), 'TRADE near the stall');
await page.tap('#xAct'); await page.waitForTimeout(400);
ok(await page.isVisible('#xShop') && await ev(() => document.querySelectorAll('#xShop .row:not([id^="xHire"])').length) === 0, 'no cards for sale (cards off)');
ok(await ev(() => !!document.getElementById('xHire-thug') === !window.__capsule.profile.earned('thug')), 'Thug for hire until he is on the roster');
await shot('shop');
ok(await ev(() => window.__capsule.explore().save.gold) === 150 && await page.isEnabled('#xHire-thug .buy'), '150 gold, the Thug is affordable');
await page.tap('#xShopDone'); await page.waitForTimeout(200);
ok(!(await page.isVisible('#xShop')), 'shop closes');

// Locked exits.
await tp(5.5, 3.4); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('LOCKED'), 'Khemet gate is locked');
await page.tap('#xAct'); await page.waitForTimeout(250);
ok((await page.textContent('#xToast')).includes('Clear the wild yard'), 'gate message: ' + await page.textContent('#xToast'));
await tp(30.8, 21.5); await page.waitForTimeout(300);
ok((await page.textContent('#xAct')).includes('LOCKED'), 'Train to Therma City is locked (Khemet boss not beaten)');
await shot('train');

// Minimap reflects the player.
ok(await ev(() => { const c = document.querySelector('#xRadar canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i] === 95 && d[i + 1] === 224 && d[i + 2] === 255) return true; return false; }), 'player dot on the minimap');

// MENU leaves, EXPLORE returns to the same spot.
const spot = await me();
await page.tap('#xMenu'); await page.waitForTimeout(500);
ok(await page.isVisible('#menu') && !(await ev(() => window.__capsule.explore().active)), 'MENU goes back to the main menu');
await page.tap('#btnExplore'); await page.waitForTimeout(600);
b = await me(); ok(Math.hypot(b.x - spot.x, b.z - spot.z) < 0.05, 'back at the same spot');

// Wild encounter: tap the Flame Dragon in the yard -> walk up -> SPAR -> battle on the Ashford arena.
await tp(21, 6);
await tapAt(25.5, 4.5, 0.6);
ok(await until(() => (window.__capsule.explore().near || {}).kind === 'encounter' && !window.__capsule.explore().me.moving, 14000), 'walked up to the Flame Dragon');
await page.waitForTimeout(1500); ok(!(await page.evaluate(() => window.__capsule.started)), 'walking into them starts nothing'); await page.tap('#xAct');
ok(await until(() => window.__capsule.started, 14000), 'SPAR starts the battle');
const enc = await ev(() => ({ mode: window.__capsule.match.mode, arena: window.__capsule.state.arena, foes: window.__capsule.state.units.filter((u) => u.team === 'enemy').map((u) => u.type) }));
ok(enc.mode === 'wild' && enc.arena === 'quickAshford' && enc.foes.includes('flameDragon') && enc.foes.includes('pyroclast'), 'wild battle on Ashford vs the Ember Pack: ' + JSON.stringify(enc));
ok(await page.isVisible('#hud') && !(await page.isVisible('#xHud')), 'battle HUD back, hub HUD hidden');
await page.waitForTimeout(2200); await shot('battle');
const hubSpot = await ev(() => window.__capsule.explore().save.pos('ashford'));
// Win it fast (wipeout): one enemy left at 1 HP next to our Flame Dragon.
await ev(async () => {
  const { world } = await import(new URL('src/models.js', location.href).href);
  const c = window.__capsule, s = c.state, mv = (id, x, z) => { const u = s.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'flameDragon') { u.alive = false; u.hp = 0; c.views.get(u.id).root.visible = false; }
  mv('player-flameDragon', 2, 3); mv('enemy-flameDragon', 2, 4); s.units.find((u) => u.id === 'enemy-flameDragon').hp = 1;
});
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
let p = await ev(() => window.__capsule.screenOf(2, 4, 0.6)); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
await page.tap('#btnAttack'); await page.waitForTimeout(800);
if (await ev(() => !window.__capsule.state.winner)) { await page.touchscreen.tap(w / 2, h / 2); await page.waitForTimeout(400); }
ok(await until(() => window.__capsule.state.winner === 'player', 8000), 'wild battle won');
await page.waitForFunction(() => document.getElementById('resultTitle').textContent === 'ENCOUNTER CLEARED', null, { timeout: 6000 }).catch(() => {});
ok((await page.textContent('#resultTitle')) === 'ENCOUNTER CLEARED' && (await page.textContent('#resultText')).includes('+60 GOLD'), 'result: ' + await page.textContent('#resultText'));
await shot('won');
ok(await page.evaluate(() => document.getElementById('reward').classList.contains('hidden') && !document.getElementById('resultBtns').classList.contains('hidden')), 'no reward pick (cards off, v2.60)');
ok((await page.textContent('#btnAgain')) === 'BACK TO ASHFORD', 'BACK TO ASHFORD button');
await page.tap('#btnAgain'); await page.waitForTimeout(900);
ok(await ev(() => window.__capsule.explore().active && !window.__capsule.started), 'back in the hub');
b = await me(); ok(Math.hypot(b.x - hubSpot.x, b.z - hubSpot.z) < 0.05, 'returned to the exact spot (' + b.x.toFixed(2) + ', ' + b.z.toFixed(2) + ')');
ok(await ev(() => window.__capsule.explore().save.cleared('ash-ember')) && (await page.textContent('#xCount')).includes('WILD 4'), 'encounter cleared, 4 left');
ok(await ev(() => window.__capsule.explore().save.gold) === 210, 'gold 150 + 60');
await page.waitForTimeout(400); await shot('after');

// Lose path: engage the Sea Serpent via the button, quit the fight -> back to the hub, encounter still there.
await tp(29, 4.5); await page.waitForTimeout(250);
ok((await page.textContent('#xAct')).includes('SPAR'), 'SPAR button near the Sea Serpent');
await page.tap('#xAct');
ok(await until(() => window.__capsule.started && window.__capsule.match.mode === 'wild', 6000), 'Sea Serpent battle started');
await page.waitForTimeout(2200);
await page.tap('#btnMenu'); await page.waitForTimeout(300);
await ev(() => { const b = document.getElementById('btnQuit'); b.click(); b.click(); }); await page.waitForTimeout(900);   // two quick taps (real taps can be >2.5 s apart on a slow test box)
ok(await ev(() => window.__capsule.explore().active), 'quitting a wild fight returns to the hub');
ok(!(await ev(() => window.__capsule.explore().save.cleared('ash-tide'))), 'Sea Serpent still there');
await page.waitForTimeout(500);
ok(!(await ev(() => window.__capsule.started)), 'no fight by itself on the return spot');

// Shoulder (first-person style) camera: the CAM button, walking relative to the view, drag to look, shared setting.
await tp(13.5, 10.5);
ok((await page.textContent('#xCam')).includes('ISO'), 'CAM button shows ISO');
await page.tap('#xCam'); await page.waitForTimeout(500);
ok(await ev(() => window.__capsule.explore().pov) && (await page.textContent('#xCam')).includes('BEHIND'), 'CAM switches to the shoulder view');
ok(await ev(() => window.__capsule.settings.hubCam) === 'pov' && await ev(() => window.__capsule.cam.mode) !== 'pov', 'remembered for the cities, fights keep their own camera');
await page.waitForTimeout(600); await shot('pov');
a = await me(); const yaw = await ev(() => window.__capsule.explore().camYaw);
await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
b = await me();
const dx = b.x - a.x, dz = b.z - a.z, along = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / Math.hypot(dx, dz);
ok(Math.hypot(dx, dz) > 0.5 && along > 0.9, 'W walks where the camera looks (' + along.toFixed(2) + ')');
const cdp2 = await ctx.newCDPSession(page);
const t2 = (type, x, y) => cdp2.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 2 }] });
const y0 = await ev(() => window.__capsule.explore().camYaw);
await t2('touchStart', w / 2, h / 2); for (let i = 1; i <= 6; i++) { await t2('touchMove', w / 2 + i * 20, h / 2); await page.waitForTimeout(30); } await t2('touchEnd', 0, 0);
ok(Math.abs((await ev(() => window.__capsule.explore().camYaw)) - y0) > 0.3, 'drag looks around');
await tp(16.5, 21.5); await page.waitForTimeout(500); await shot('pov-canal');
ok(await ev(() => window.__capsule.explore().renderInfo().calls) < 200, 'shoulder view draw calls ' + await ev(() => window.__capsule.explore().renderInfo().calls));
await page.tap('#xCam'); await page.waitForTimeout(300);
ok(!(await ev(() => window.__capsule.explore().pov)) && await ev(() => window.__capsule.settings.cam) === 'close', 'CAM back to isometric');

const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]'));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
