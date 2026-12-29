// v2.12 commanders: Choose Commander screen + locks, commander models on the board, ULT button/meter,
// Fogfall / Sands (row pick) / Resurrection (fallen pick) from the UI, enemy AI ULT, ladder rival order.
// Usage: node tools/e2e32.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/v32-${tag}-${n}.png` });
const fightIfAsked = () => ev(() => { const b = document.getElementById('pfFight'); if (b && !document.getElementById('pfOv').classList.contains('hidden')) b.click(); });
const fill = (team) => ev((t) => { const c = window.__capsule; Object.assign(c.state.ult[t], { meter: 999, from: {}, at: null }); c.refresh(); }, team);
const pickCmd = () => ev(() => { const b = document.querySelector('#ultPanel .ultRow[data-key=cmd]'); if (b) b.click(); });   // v2.130 the panel lists the whole team first
async function start(url, mode = 'skirmish') {
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1200);
  await page.tap(`#segMode button[data-v=${mode}]`); await page.waitForTimeout(200);
  await page.tap('#btnStart'); await page.waitForTimeout(300); await fightIfAsked(); await page.waitForTimeout(2600);
}

// Choose Commander (normal save) in Story mode: Cleo default, Therma open, Kael / Seraphina / Orphan Man to earn (v2.86:
// every commander is open in the free modes).
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
ok((await page.textContent('#cmSumName')).startsWith('Cleo · LV '), 'menu shows Cleo as the default commander');
await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300);
await page.tap('#btnCommander'); await page.waitForTimeout(400);
ok(await ev(() => document.querySelectorAll('.cmCard').length) === 6, '6 commanders listed');
ok(await ev(() => document.querySelectorAll('.cmCard.lk').length) === 3, '3 locked at the start');
ok(!(await ev(() => document.body.innerText.includes('Orin'))), 'no Orin anywhere');
const pics = await ev(() => Object.fromEntries([...document.querySelectorAll('.cmCard')].map((c) => [c.dataset.id, c.querySelector('img').getAttribute('src').slice(0, 30)])));
ok(['cleo', 'therma', 'phattra', 'kael', 'seraphina', 'orphan'].every((id) => pics[id] === 'assets/avatars/' + id + '.webp'), 'commander photos on the cards (v2.39: Orphan Man too): ' + JSON.stringify(pics));
ok(await ev(() => [...document.querySelectorAll('.cmCard img')].slice(0, 5).every((i) => i.complete && i.naturalWidth >= 256)), 'photos load (256px+)');
await shot('chooser');
await page.tap('.cmCard[data-id=kael]'); await page.waitForTimeout(200);
ok(await ev(() => window.__capsule.profile.commander) === 'cleo', 'locked Kael cannot be picked');
await page.tap('#cmDone'); await page.waitForTimeout(200); await page.tap('#segMode button[data-v=skirmish]'); await page.waitForTimeout(300); await page.tap('#btnCommander'); await page.waitForTimeout(300);
ok(await ev(() => document.querySelectorAll('.cmCard.lk').length) === 0, 'Skirmish: nobody locked');
await page.tap('.cmCard[data-id=therma]'); await page.waitForTimeout(300);
await page.tap('#cmDone'); await page.waitForTimeout(300);
ok((await page.textContent('#cmSumName')).startsWith('Therma · LV '), 'Therma picked');
ok((await ev(() => document.getElementById('cmSumPic').getAttribute('src'))) === 'assets/avatars/therma.webp', 'menu line shows Therma\'s photo');

// Skirmish with Therma: commander on the board, meter, Fogfall from the button.
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2600);
ok(await ev(() => window.__capsule.state.cmd.player) === 'therma' && !!(await ev(() => window.__capsule.state.cmd.enemy)), 'both sides have commanders');
ok(await ev(() => { const v = window.__capsule.views.get('player-symbol'); return !!(v && v.cmd === 'therma' && v.aura); }), 'Therma model replaces the Symbol');
ok(await page.isVisible('#ultBtn') && (await page.textContent('#ultBtn')).includes('0%'), 'ULT button with empty meter');
await page.tap('#ultBtn'); await page.waitForTimeout(200);
ok(await page.isVisible('#ultPanel') && await ev(() => [...document.querySelectorAll('.ultRow')].every((b) => b.disabled)), 'empty meter: the list, nothing usable yet'); await ev(() => window.__capsule.cu().close());
await ev(() => window.__capsule.select('player-symbol')); await page.waitForTimeout(300);
await page.tap('#card'); await page.waitForTimeout(400);
ok((await ev(() => document.querySelector('#pfBody .pfBig') && document.querySelector('#pfBody .pfBig').getAttribute('src'))) === 'assets/avatars/therma.webp', 'in-fight commander card shows the photo');
await shot('cmd-card');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);
await ev(() => window.__capsule.select(null)).catch(() => {});
await fill('player'); await page.waitForTimeout(300);
ok(await ev(() => document.getElementById('ultBtn').classList.contains('ready')), 'button lights up when full');
ok(await ev(() => { const c = window.__capsule, a = c.aura && c.aura(); return c.views.get('player-symbol').aura.visible || !!(a && a.list.has('player-symbol')); }), 'aura shows when ready');
await shot('ready');
await page.tap('#ultBtn'); await page.waitForTimeout(200); await pickCmd(); await page.waitForTimeout(300);
// v2.39 Glasses Off: pick HYPE, tap one of ours, USE.
ok((await page.textContent('#ultPanel')).includes('GLASSES OFF') && /CALM|HYPE/.test(await page.textContent('#aimFlip')), 'panel offers Glasses Off CALM / HYPE');
if ((await page.textContent('#aimFlip')).includes('CALM')) await page.tap('#aimFlip'); await page.waitForTimeout(200);
const mineU = await ev(() => { const u = window.__capsule.state.units.find((v) => v.team === 'player' && v.alive && v.type !== 'symbol'); return { x: u.x, z: u.z, id: u.id }; });
const mp = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.1), [mineU.x, mineU.z]);
await page.touchscreen.tap(mp.x, mp.y); await page.waitForTimeout(300);
ok(/[1-9] of yours hyped/.test(await page.textContent('#ultPanel')), 'square placed on our monster');
await shot('glasses-pick');
await page.tap('#ultUse'); await page.waitForTimeout(2600);
ok(await ev((id) => !!window.__capsule.state.units.find((v) => v.id === id).hype && window.__capsule.state.ult.player.used, mineU.id), 'HYPE applied, ULT used');
ok((await page.textContent('#ultBtn')).includes('%'), 'the meter starts again, for the monsters');
await shot('hype');

// Dev mode (all unlocked): Cleo's Rewrite the Quota (v2.36, was Sands): tap the board to place the square, then USE.
await page.goto('http://game.test/index.html?dev', { waitUntil: 'load' }); await page.waitForTimeout(1200);
await ev(() => window.__capsule.profile.setCommander('cleo'));
await start('http://game.test/index.html?dev');
const row = await ev(() => { const s = window.__capsule.state, e = s.units.find((u) => u.team === 'enemy' && u.alive && u.type !== 'symbol'); return { x: e.x, z: e.z, id: e.id, hp: e.hp }; });
await fill('player'); await page.tap('#ultBtn'); await page.waitForTimeout(200); await pickCmd(); await page.waitForTimeout(1200); // bird's-eye camera glide (v2.39.1)
ok(await ev(() => document.getElementById('ultUse').disabled), 'Rewrite needs a square first');
const pt = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.1), [row.x, row.z]);
await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(300);
ok(/[1-9] enem\w+, \d of yours/.test(await page.textContent('#ultPanel')), 'tapping the board places the square on that enemy');
await shot('rewrite-pick');
await page.tap('#ultUse'); await page.waitForTimeout(3500);
ok(await ev((id) => { const u = window.__capsule.state.units.find((v) => v.id === id); return !!(u.elx && u.elx.el === 'Water'); }, row.id), 'enemy in the square turned Water');
ok(await ev(() => window.__capsule.state.ult.player.used), 'Rewrite used');

// v2.39 Seraphina: Masterstroke picks one of our monsters on the board.
await ev(() => window.__capsule.profile.setCommander('seraphina'));
await start('http://game.test/index.html?dev');
await fill('player'); await page.tap('#ultBtn'); await page.waitForTimeout(200); await pickCmd(); await page.waitForTimeout(1200); // bird's-eye camera glide
const kn = await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'player-ironKnight'); return { x: u.x, z: u.z }; });
const kp = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.4), [kn.x, kn.z]);
await page.touchscreen.tap(kp.x, kp.y); await page.waitForTimeout(300);
ok((await page.textContent('#ultPanel')).includes('Chosen'), 'tapping our Knight picks it for Masterstroke');
await shot('masterstroke-pick');
await page.tap('#ultUse'); await page.waitForTimeout(2500);
ok(await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === 'player-ironKnight'); return !!(u.free && u.free.attack && u.status && u.status.masterstroke); }), 'Knight gets a free move + attack and Masterstroke');

// Enemy AI: the old Grace kit (rival Old Thorne) with a fallen monster revives it at the start of its turn.
await ev(() => { const c = window.__capsule, s = c.state; s.cmd.enemy = 'grace'; const u = s.units.find((v) => v.id === 'enemy-flameDragon'); u.hp = 0; u.alive = false; c.views.get(u.id).root.visible = false; s.ult.enemy.meter = 999; s.ult.enemy.used = 0; s.ult.enemy.from = {}; delete s.ult.enemy.at; });
await page.tap('#btnEnd'); await page.waitForTimeout(400); if (await page.isVisible('#btnEnd')) { await page.tap('#btnEnd').catch(() => {}); }
for (let i = 0; i < 40 && await ev(() => window.__capsule.state.turn === 'enemy'); i++) await page.waitForTimeout(500);
ok(await ev(() => window.__capsule.state.ult.enemy.used && window.__capsule.state.units.find((v) => v.id === 'enemy-flameDragon').alive), 'enemy AI used Resurrection');

// Ladder (v2.19): rivals are pixel sprites, not commanders. Stage 1 Brakka (Therma's kit), stage 5 Valen (Orphan Man's kit).
await page.goto('http://game.test/index.html?dev', { waitUntil: 'load' }); await page.waitForTimeout(1200);
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(200);
await page.tap('#btnStart'); await page.waitForTimeout(400);
ok((await page.textContent('#pfBody')).includes('BRAKKA') && !(await page.textContent('#pfBody')).includes('THERMA'), 'stage 1 rival is Brakka');
await page.tap('#pfFight'); await page.waitForTimeout(2600);
ok(await ev(() => window.__capsule.state.cmd.enemy === 'mist' && window.__capsule.state.rival.id === 'gatekeeper'), 'stage 1 enemy leads with Brakka (Therma kit)');
ok(await ev(() => { const v = window.__capsule.views.get('enemy-symbol'); return !!(v && v.cmd && v.root.userData.rival === 'gatekeeper' && v.aura); }), 'Brakka stands on the board as a sprite');
await shot('ladder1');
await ev(() => window.__capsule.quit()); await page.waitForTimeout(500);
await page.tap('#ladderBar .node >> nth=4'); await page.waitForTimeout(200);
await page.tap('#btnStart'); await page.waitForTimeout(400);
ok((await page.textContent('#pfBody')).includes('VALEN SKYREIGN') && !(await page.textContent('#pfBody')).includes('ORPHAN'), 'stage 5 rival is Valen Skyreign');
ok((await ev(() => document.querySelector('#pfBody .pfSprite').src)).startsWith('data:image/png'), 'Valen card shows his sprite');
await shot('champion');
await page.tap('#pfFight'); await page.waitForTimeout(2600);
ok(await ev(() => window.__capsule.state.cmd.enemy === 'march' && window.__capsule.state.rival.name === 'Valen Skyreign'), 'final boss is Valen (Orphan Man kit)');
await shot('champion-board');
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
