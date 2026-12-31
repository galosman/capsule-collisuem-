// v2.208 Therma vs. Valen: the way in, three phases with their scenes, a level 30 burst that can't skip one, SKIP, losing and trying again, the placeholder ending.
// Usage: node tools/e2e-valen.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2, DEAD=1 = only his ULT + skeletons, SOLO=1 = only the boss fight button, SHOTS=dir)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = [], missing = new Set(); watch(page, logs, { closeCam: true, pathPreview: true });
page.on('response', (r) => { if (r.status() === 404) missing.add(new URL(r.url()).pathname.replace(/^.*assets/, 'assets')); });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/valen-${tag}-${n}.png` });
const until = async (f, a, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const song = (name) => until((n) => { const t = window.__capsule.musicTrack(); return t && t.src.includes(n) && t.playing > 0; }, name, 15000);   // v2.219 Justin's two songs
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const ready = () => until(() => !!window.__capsule);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const line = (t, ms) => until((q) => { const b = document.getElementById('hpSay'); return b && b.textContent.includes(q); }, t, ms);
const mine = (ms) => until(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy && !document.getElementById('ppSkip')); }, null, ms || 90000);
const info = () => ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'valenBoss'), t = s.units.find((u) => (u.base || u.type) === 'thermaMoods'); return { phase: s.goal.phase || 0, round: s.turnNumber, boss: b.hp, max: b.maxHp, her: t.type, dead: s.units.filter((u) => u.type.startsWith('undead') && u.alive).length, music: window.__capsule.musicTheme, chip: document.getElementById('goalChip').textContent }; });
// everybody can take a lot
const strong = () => ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = Math.max(u.maxHp, 900); });
const reach = async (n) => { for (let i = 0; i < 5; i++) { if ((await info()).phase >= n) return true; await strong(); await ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'valenBoss'), p = s.goal.phases[(s.goal.phase || 0) + 1]; if (p) b.hp = Math.ceil(b.maxHp * p.below); window.__capsule.endTurn(); }); if (await until((k) => (window.__capsule.state.goal.phase || 0) >= k && !!document.getElementById('ppSkip'), n, 60000)) return true; } return false; };

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(500); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-valenWar')) && !(await page.isVisible('#btnValenFight')), 'a regular player does not see it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await page.keyboard.press('Shift'); await page.mouse.click(3, 3); await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-valenWar'), 'button: ' + await page.textContent('#btnChapter-valenWar'));
if (!process.env.SOLO) {
  await click('#btnChapter-valenWar'); ok(await scene('vl-gate'), 'at the gate'); await wait(1600); await shot('gate'); await skip(); await wait(900); await shot('field'); console.log(await page.textContent('#xGoal'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
  await ev(() => { const e = window.__capsule.explore(), g = e.goal.at[0]; e.me.x = g.x - 0.6; e.me.z = g.z; }); ok(await scene('vl-meet'), 'Valen between the swords'); await wait(1800); await shot('meet'); await skip();
} else await click('#btnValenFight');
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'valen'), 'the fight starts'); await wait(3200); await shot('p1'); console.log(JSON.stringify(await info()), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
ok(await until(() => window.__capsule.spriteLoadsLeft() === 0, null, 60000), 'the art is in');

ok(await song('blackened-pier'), 'part 1 plays Vigil');

// SORA=1 = only this part: Sora patches herself up with a real tap (v2.221)
if (process.env.SORA) {
  await ev(() => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.type === 'warSora'); for (const q of s.units) if (q !== u && q.team === 'player') q.hp = q.maxHp; u.hp = 50; s.ap = 8; c.syncViews(); c.select(u.id); }); await wait(900);
  await click('#btnAbility'); await wait(1300); const p = await ev(() => { const u = window.__capsule.state.units.find((q) => q.type === 'warSora'); return window.__capsule.screenOf(u.x, u.z); }); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(600); await shot('sora'); console.log(await page.textContent('#preview'), '|', await page.textContent('#btnAbility'));
  await click('#btnAbility'); await wait(1500); ok(await ev(() => { const s = window.__capsule.state; return s.units.find((q) => q.type === 'warSora').hp === 70 && s.ap === 7; }), 'Sora heals herself for 1 AP'); ok(await ev(() => JSON.stringify(window.__capsule.logRows().slice(-3)).includes('patches herself up')), 'and the log says so');
  // v2.222: she hits somebody two tiles away
  const foe = await ev(() => { const c = window.__capsule, s = c.state, a = s.units.find((q) => q.type === 'warSora'), f = s.units.find((q) => q.type === 'valenBoss'); a.acted = 0; s.ap = 8;
    for (const [dx, dz] of [[0, -2], [2, 0], [-2, 0], [0, 2]]) { const x = a.x + dx, z = a.z + dz, free = (i, j) => s.board[j] && ['Plains', 'Forest'].includes(s.board[j][i]) && !s.units.some((q) => q.alive && q !== f && q.x === i && q.z === j); if (free(x, z) && free(a.x + dx / 2, a.z + dz / 2)) { f.x = x; f.z = z; break; } }
    c.syncViews(); c.select(a.id); return { id: f.id, hp: f.hp, x: f.x, z: f.z, d: Math.max(Math.abs(f.x - a.x), Math.abs(f.z - a.z)) }; }); await wait(1500);
  const q = await ev((f) => window.__capsule.screenOf(f.x, f.z), foe); await (w < 1000 ? page.touchscreen.tap(q.x, q.y) : page.mouse.click(q.x, q.y)); await wait(700); await shot('sora-range'); console.log(foe, await page.textContent('#preview')); await click('#btnAttack'); await wait(500); await shot('sora-throw'); await wait(1800);
  ok(foe.d === 2 && await ev((f) => window.__capsule.state.units.find((u) => u.id === f.id).hp < f.hp, foe), 'Sora hits from two tiles away');
  ok(!logs.filter((l) => !/^\[warning\]/.test(l)).length, 'no errors'); await browser.close(); process.exit();
}
// ARROWS=1 = only this part: the undead Cassius marks an area in phase 2, and it comes down on whoever stays (v2.260)
if (process.env.ARROWS) {
  ok(await reach(1), 'phase 2'); await wait(300); await click('#ppSkip'); ok(await mine(), 'back to the fight'); await strong();
  await ev(() => { const c = window.__capsule, s = c.state, by = (t) => s.units.find((u) => u.type === t), k = by('undeadCassius'), b = by('valenBoss'); s.board = s.board.map((r) => r.map(() => 'Plains')); s.units.forEach((u) => { if (u.team === 'enemy' && u !== k && u !== b) { u.alive = false; u.hp = 0; } });
    const put = [[4, 5], [5, 5], [4, 6], [5, 6]]; s.units.filter((u) => u.team === 'player' && !u.isSymbol && u.type !== 'symbol').forEach((u, i) => { [u.x, u.z] = put[i]; }); Object.assign(k, { x: 2, z: 3, alive: true, hp: 48 }); Object.assign(b, { x: 8, z: 1 }); delete s.rain; delete s.tell; delete k.reignAt; c.syncViews(); c.endTurn(); });
  ok(await until(() => window.__capsule.reign().marks.enemy === 9, null, 60000), 'nine red tiles'); ok(await mine(), 'my turn'); await wait(700); await shot('arrows-marked'); console.log(await page.textContent('#hint'));
  const was = await ev(() => { const s = window.__capsule.state, r = s.rain[0], l = s.units.filter((u) => u.team === 'player' && u.alive && r.tiles.some((t) => t.x === u.x && t.z === u.z)).map((u) => [u.id, u.hp]); window.__capsule.endTurn(); return l; }); await until(() => /Arrow Reign/.test(JSON.stringify(window.__capsule.logRows().slice(-6))) && !window.__capsule.reign().marks.enemy, null, 30000); await shot('arrows-land');
  ok(await mine(), 'the fight goes on'); const now = await ev(() => window.__capsule.state.units.map((u) => [u.id, u.hp])); ok(was.length > 0 && was.every(([id, hp]) => now.find((q) => q[0] === id)[1] <= hp - 24), 'everybody who stayed is hurt: ' + JSON.stringify(was));
  ok(!logs.filter((l) => !/^\[warning\]/.test(l)).length, 'no errors ' + logs.slice(0, 3).join('|')); await browser.close(); process.exit();
}
// DEAD=1 = only this part: his ULT and the skeletons. Run it next to the full test.
if (process.env.DEAD) {
ok(await reach(1), 'phase 2'); await wait(300); await click('#ppSkip'); ok(await mine(), 'skipped'); ok(await song('blackened-pier'), 'the ice too, from where it was: ' + await ev(() => window.__capsule.musicTrack().at.toFixed(1)) + ' s'); await wait(400);
// Sora heals the others twice: they notice
await ev(() => { const c = window.__capsule, s = c.state, by = (t) => s.units.find((u) => u.type === t), a = by('warSora'), k = by('warKwame'); for (const u of s.units) if (u.x === 4 && u.z === 8 || u.x === 5 && u.z === 8) { u.x = 9; u.z = 8 - s.units.indexOf(u) % 3; } a.x = 4; a.z = 8; k.x = 5; k.z = 8; k.hp = 40; a.mended = 20; delete a.acted; delete a.status; s.ap = 9; c.syncViews(); c.select(a.id); }); await wait(500);
await click('#btnAbility'); await wait(500); { const q = await ev(() => { const c = window.__capsule, k = c.state.units.find((u) => u.type === 'warKwame'); return c.screenOf(k.x, k.z); }); await page.touchscreen.tap(q.x, q.y); await wait(400); if (await ev(() => /CONFIRM/.test(document.querySelector('#btnAbility').textContent))) await click('#btnAbility'); }
ok(await until(() => window.__capsule.logRows().some((r) => /They noticed/.test(JSON.stringify(r))), null, 12000), 'the log says they are coming for Sora'); await shot('noticed'); await until(() => !window.__capsule.busy);
// his ULT: the two royals and two skeletons fell a moment ago, their marks are on the board, he calls all of them back; then he raises a skeleton
await strong(); await ev(() => { const c = window.__capsule, s = c.state, b = s.units.find((u) => u.type === 'valenBoss'), R = s.units.filter((u) => u.type.startsWith('undead')), P = s.units.filter((u) => u.team === 'player' && !u.isSymbol);
  window.__held = s.goal.phases[2].below; s.goal.phases[2].below = 0.1; b.x = 4; b.z = 3; b.hp = b.maxHp; P.forEach((u, i) => { u.x = [1, 3, 5, 7, 8][i]; u.z = 9; }); const spots = [[2, 6], [6, 6], [4, 6], [7, 7]];
  s.units = s.units.filter((u) => u.type !== 'boneSoldier'); for (const i of [0, 1]) s.units.push({ id: 'enemy-t' + i, type: 'boneSoldier', team: 'enemy', x: 0, z: 0, hp: 10, maxHp: 10, alive: true });
  [...R.slice(0, 2), ...s.units.filter((u) => u.type === 'boneSoldier')].forEach((u, i) => { u.x = spots[i][0]; u.z = spots[i][1]; s.board[u.z][u.x] = 'Plains'; u.hp = 0; u.alive = false; u.downed = true; u.fell = i ? 2 : 1; }); b.callAt = 0; c.syncViews(); });
await wait(700); await shot('marks'); ok(await ev(() => window.__capsule.fallenMarks()) === 4, 'four marks where they fell');
await ev(() => { const q = window.__capsule.aura(); window.__aura = []; if (q) for (const k of ['charge', 'release']) { const f = q[k]; q[k] = function (...a) { window.__aura.push(k); return f.apply(this, a); }; } window.__capsule.endTurn(); }); ok(await until(() => window.__capsule.logRows().some((r) => JSON.stringify(r).includes('calls the fallen back')), null, 30000), 'he calls them back'); ok(!!process.env.ART || (await ev(() => window.__aura.join())).startsWith('charge,release'), 'with the full aura'); await wait(250); await shot('ult-rise');
ok(await ev(() => { const s = window.__capsule.state; return s.units.filter((u) => u.team === 'enemy' && u.alive).length === 5; }), 'all four stand again'); ok(await mine(), 'and my turn comes'); ok(await ev(() => window.__capsule.fallenMarks()) === 0, 'no marks left'); await wait(500); await shot('army');
await strong(); await ev(() => { const s = window.__capsule.state; s.units = s.units.filter((u) => u.type !== 'boneSoldier' || !u.alive); const b = s.units.find((u) => u.type === 'valenBoss'); delete b.bonesAt; window.__capsule.syncViews(); window.__capsule.endTurn(); });
ok(await until(() => window.__capsule.logRows().slice(-12).some((r) => JSON.stringify(r).includes('raises a')), null, 30000), 'he raises a skeleton'); await wait(150); await shot('bones'); ok(await mine(), 'my turn'); await strong(); const was = await ev(() => { const s = window.__capsule.state, k = s.units.find((u) => u.type === 'boneSoldier'); if (!k.alive) { k.alive = true; k.hp = k.maxHp; delete k.downed; delete k.fell; window.__capsule.syncViews(); } window.__capsule.endTurn(); return [k.id, k.x, k.z]; });
ok(await mine(), 'my turn again'); ok(await ev(([id, x, z]) => { const k = window.__capsule.state.units.find((u) => u.id === id); return k.x !== x || k.z !== z || !k.alive; }, was), 'it goes by itself'); await wait(400); await shot('bones-walk');
await ev(() => { window.__capsule.state.goal.phases[2].below = window.__held; });
const bad0 = logs.filter((l) => !/^\[warning\]/.test(l)); ok(!bad0.length && !missing.size, 'no errors ' + bad0.slice(0, 5).join(' | ') + [...missing].join()); await browser.close(); process.exit();
}
ok(await reach(1), 'phase 2 begins'); let i = await info(); ok(i.phase === 1 && i.her === 'thermaIce', 'she is ice: ' + JSON.stringify(i));
ok(await line('Swords'), 'first line'); await wait(300); await shot('c1-a'); const film = await until(() => { const v = document.querySelector('video'); return v && v.currentTime > 1; }, null, 20000); console.log(film ? 'the movie runs' : 'NOTE the still picture'); await shot('c1-film');
ok(await line('GET OUT', 30000), 'the shockwave'); await shot('c1-blast'); ok(await line('Therma, are you okay?'), 'Justin\'s first line'); await wait(250); await shot('c1-okay');
ok(await until(() => window.__capsule.state.units.filter((u) => u.type.startsWith('undead')).length === 2), 'two undead'); await until(() => /ICE COLD/.test(document.body.textContent), null, 20000); await wait(400); await shot('c1-card');
ok(await mine(), 'back to the fight'); await wait(900); await shot('p2'); i = await info(); ok(i.dead === 2 && /PHASE 2/.test(i.chip) && i.music === 'warField', JSON.stringify(i));
await ev(() => { const s = window.__capsule.state, u = s.units.find((q) => q.type === 'thermaIce'); window.__capsule.select(u.id); }); await wait(500); await shot('p2-her'); ok(!(await page.isVisible('#btnShield')), 'no dome now');

// First Maiden: every kind of help once, on a phone in the enemy's turn
await ev(() => { const s = window.__capsule.state; window.__held = s.goal.phases[2].below; s.goal.phases[2].below = 0.1; });
for (const need of ['power', 'heal', 'shield', 'free']) {
  await strong(); await ev((need) => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'valenBoss'), m = s.units.find((u) => u.type === 'undeadMaiden'), c = s.units.find((u) => u.type === 'undeadCassius');
    m.x = Math.max(0, b.x - 2); m.z = Math.max(0, b.z - 2); if (s.units.some((q) => q !== m && q.alive && q.x === m.x && q.z === m.z)) m.z = Math.max(0, m.z - 1); s.board[m.z][m.x] = 'Plains'; for (const u of [m, c]) { u.alive = true; u.hp = u.maxHp; } b.hp = need === 'heal' ? 150 : b.maxHp; delete b.hype; b.status = need === 'free' ? { stun: 'x' } : {}; m.served = need === 'heal' ? 'power' : undefined;
    s.units.filter((u) => u.team === 'player' && !u.isSymbol).forEach((u, i) => { const n = need === 'shield' && i < 2; if (n) { u.x = b.x + (i ? 1 : -1); u.z = b.z; } else if (need !== 'shield' && Math.max(Math.abs(u.x - b.x), Math.abs(u.z - b.z)) < 2) { u.x = [0, 9, 1, 8, 2][i]; u.z = b.z > 4 ? 0 : 8; } }); window.__capsule.syncAll && window.__capsule.syncAll(); window.__capsule.endTurn(); }, need);
  const word = { power: 'strength', heal: 'heals Valen', shield: 'shields Valen', free: 'frees Valen' }[need];
  const seen = await until((w) => window.__capsule.logRows().some((r) => JSON.stringify(r).includes(w)), word, 30000); await shot('maiden-' + need); if (!seen) console.log(await ev(() => JSON.stringify([window.__capsule.logRows().slice(-8), window.__capsule.state.units.filter((u) => u.team === 'enemy').map((u) => [u.type, u.x, u.z, u.hp, u.status, u.served])]))); ok(seen, 'First Maiden: ' + need); ok(await mine(), 'and the turn goes on');
}
await ev(() => { window.__capsule.state.goal.phases[2].below = window.__held; });

ok(await reach(2), 'phase 3 begins'); i = await info(); ok(i.phase === 2 && i.her === 'thermaFire', 'flame: ' + JSON.stringify(i));
ok(await line('The war isn'), 'he shouts'); await wait(1500); await shot('c2-strike'); ok(await line('permission'), 'Justin\'s second line'); await wait(300); await shot('c2-permission');
await until(() => /CRASH OUT/.test(document.body.textContent), null, 20000); await wait(350); await shot('c2-card'); ok(await mine(), 'back to the fight'); await wait(900); await shot('p3'); i = await info(); ok(/PHASE 3/.test(i.chip) && i.music === 'warFlame', JSON.stringify(i)); ok(await song('iron-piston'), 'fire mode plays the Iron Piston');
await strong(); await ev(() => window.__capsule.endTurn()); ok(await mine(), 'a round in flame mode'); await wait(700); await shot('p3-tell');
await ev(() => document.getElementById('btnDevWin').click()); ok(await line('I don', 30000), 'the placeholder ending'); await shot('end'); 
ok(await until(() => !document.querySelector('#result').hidden && getComputedStyle(document.querySelector('#result')).display !== 'none'), 'result'); await wait(900); await shot('result'); console.log((await page.textContent('#result')).replace(/\s+/g, ' ').slice(0, 260));

// again, with SKIP in both scenes, then she falls
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await click('#btnValenFight'); ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'valen'), 'JUST THE FIGHT'); await wait(2500);
for (const n of [1, 2]) { ok(await reach(n), 'phase ' + (n + 1)); await wait(200); const t = Date.now(); await click('#ppSkip'); ok(await mine(20000), 'skipped in ' + (Date.now() - t) + ' ms'); i = await info(); ok(i.her === ['', 'thermaIce', 'thermaFire'][n] && i.music === ['', 'warField', 'warFlame'][n], JSON.stringify(i)); ok(await ev(() => { const c = window.__capsule; return c.state.units.every((u) => !u.alive || c.views.has(u.id)); }), 'every piece is on the board'); await shot('skip' + n); }
await ev(() => { const s = window.__capsule.state, t = s.units.find((u) => u.type === 'thermaFire'), b = s.units.find((u) => u.type === 'valenBoss'); t.hp = 1; b.x = t.x; b.z = Math.max(0, t.z - 1); for (const u of s.units) if (u !== t && u !== b && u.x === b.x && u.z === b.z) { u.x = 9; u.z = 4; } b.atk = 200; window.__capsule.endTurn(); });
const lost = await until(() => window.__capsule.state.winner === 'enemy', null, 90000); console.log(lost ? 'PASS she falls = lost' : 'NOTE he picked somebody else'); if (lost) { await wait(6000); await shot('lost'); console.log((await page.textContent('#result')).replace(/\s+/g, ' ').slice(0, 200)); }
const bad = logs.filter((l) => !/^\[warning\]/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 5).join(' | ')); ok(!missing.size, 'no missing files ' + [...missing].join());
await browser.close();
