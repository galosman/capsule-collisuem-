// v2.19 Phattra: Choose Commander card (photo, title), commander card (passive, Life-Break, bio), Life-Break
// from the gold button (tap an enemy to target), freeze holds through the enemy turn, cooldown on the button.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e35.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const pickCmd = () => ev(() => { const b = document.querySelector('#ultPanel .ultRow[data-key=cmd]'); if (b) b.click(); });   // v2.130 the panel lists the whole team first
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/v35-${tag}-${n}.png` });

await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
ok((await page.textContent('#ver')).includes('2.21.0'), 'version 2.21.0 on the menu');
await page.tap('#btnCommander'); await page.waitForTimeout(400);
const card = '.cmCard[data-id=phattra]';
ok(await page.isVisible(card), 'Phattra listed in Choose Commander');
ok(!(await ev((c) => document.querySelector(c).classList.contains('lk'), card)), 'Phattra unlocked from the start');
ok(await ev((c) => { const i = document.querySelector(c + ' img'); return i.complete && i.naturalWidth > 0 && i.getAttribute('src') === 'assets/avatars/phattra.webp'; }, card), 'her portrait loads');
const txt = await page.textContent(card);
ok(/WEST SIDE/.test(txt) && /DISRUPTOR/.test(txt) && txt.includes("No One's Vessel") && txt.includes('Life-Break') && txt.includes('every 4 turns'), 'card shows district, title, passive, Life-Break, cooldown');
await page.tap(card); await page.waitForTimeout(300);
await page.locator(card).scrollIntoViewIfNeeded(); await shot('chooser');
await page.tap('#cmDone'); await page.waitForTimeout(300);
ok((await page.textContent('#cmSumName')).startsWith('Phattra · LV '), 'Phattra picked, menu line updated');
ok(await ev(() => JSON.parse(localStorage.getItem('capsule.profile.v1')).commander) === 'phattra', 'choice saved');

await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok(await ev(() => window.__capsule.state.cmd.player) === 'phattra', 'Phattra leads the player team');
ok(await ev(() => { const v = window.__capsule.views.get('player-symbol'); return !!(v && v.cmd === 'phattra'); }), 'her 3D model replaces the Symbol');
ok(await ev(() => { const c = window.__capsule; const u = c.state.units.find((x) => x.id === 'player-flameDragon'); return c.state && u && true; }), 'state ok');
// Commander card
await ev(() => window.__capsule.select('player-symbol')); await page.waitForTimeout(300);
await page.tap('#card'); await page.waitForTimeout(500);
const cc = await page.textContent('#pfBody');
ok(cc.includes("No One's Vessel") && cc.includes('Life-Break') && cc.includes('4-turn cooldown') && cc.includes('Cleo') && cc.includes('READY'), 'commander card: passive, active, cooldown, bio, READY');
ok((await ev(() => document.querySelector('#pfBody .pfBig').getAttribute('src'))) === 'assets/avatars/phattra.webp', 'commander card shows her portrait');
await shot('cmd-card');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(250);
await ev(() => window.__capsule.select(null)).catch(() => {});
await page.waitForTimeout(200);
// Life-Break from the button
ok((await page.textContent('#ultBtn')).includes('READY') && await ev(() => document.getElementById('ultBtn').classList.contains('ready')), 'button READY at the start');
await page.tap('#ultBtn'); await page.waitForTimeout(200); await pickCmd(); await page.waitForTimeout(350);
ok((await page.textContent('#ultPanel')).includes('LIFE-BREAK') && await ev(() => document.getElementById('ultUse').disabled), 'panel open, USE waits for a target');
const modes = await ev(() => window.__capsule.overlayModes());
ok(modes.filter(([, m]) => m === 'ability').length >= 5, 'enemies glow gold as targets (' + modes.length + ' tiles)');
await shot('pick');
// Tap the enemy Flame Dragon on screen (fall back to any visible enemy).
const tgt = await ev(() => {
  const c = window.__capsule, vw = innerWidth, vh = innerHeight;
  const list = c.state.units.filter((u) => u.team === 'enemy' && u.alive && !u.cmd);
  for (const u of list) { const p = c.screenOf(u.x, u.z, 0.5); if (p.x > 20 && p.x < vw - 20 && p.y > 90 && p.y < vh * 0.55) return { id: u.id, ...p }; }
  const u = list[0]; return { id: u.id, ...c.screenOf(u.x, u.z, 0.5) };
});
await page.touchscreen.tap(tgt.x, tgt.y); await page.waitForTimeout(400);
ok((await page.textContent('#ultPanel')).includes('Target:') && !(await ev(() => document.getElementById('ultUse').disabled)), 'tapping an enemy picks it (' + tgt.id + ')');
ok((await page.textContent('#hint')).includes('freeze'), 'hint explains the pick');
await page.tap('#ultUse'); await page.waitForTimeout(600); await page.waitForFunction(() => !window.__capsule.busy, null, { timeout: 30000 });
const fz = await ev((id) => { const u = window.__capsule.state.units.find((x) => x.id === id); return { frozen: !!u.frozen, x: u.x, z: u.z }; }, tgt.id);
ok(fz.frozen, 'target frozen');
ok((await page.textContent('#ultBtn')).includes('CD 4'), 'button shows cooldown CD 4');
ok(await ev((id) => window.__capsule.views.get(id).iceFx && window.__capsule.views.get(id).iceFx.visible, tgt.id), 'ice glow on the frozen unit');
ok((await ev(() => window.__capsule.logText())).includes('Life-Break'), 'battle log mentions Life-Break');
await shot('frozen');
// Enemy turn: the frozen unit stays put; it thaws when our turn starts.
await ev(() => window.__capsule.endTurn());
await page.waitForFunction(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy); }, null, { timeout: 90000 });
const after = await ev((id) => { const u = window.__capsule.state.units.find((x) => x.id === id); return { frozen: !!u.frozen, x: u.x, z: u.z }; }, tgt.id);
ok(after.x === fz.x && after.z === fz.z, 'frozen unit did not move on the enemy turn');
ok(!after.frozen, 'thawed when our turn came round');
ok((await page.textContent('#ultBtn')).includes('CD 3'), 'cooldown ticks to CD 3');
// +1 move passive shows on the slim card
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
ok(Number(await page.textContent('#cMove')) === 3, 'Flame Dragon shows Move 3 (v2.39: no extra move)');
await shot('after');
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
