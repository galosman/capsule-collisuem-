// v2.186 Cleo's full animation kit: every loop loads, plays when it should, and her ULT lets go of the raised staff.
// Usage: node tools/e2e-cleo.mjs W H tag   (URL env = live, without a query)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html', browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900, deviceScaleFactor: 2 });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), until = (f, a, ms = 30000) => page.waitForFunction(f, a, { timeout: ms, polling: 30 }).then(() => true, () => false);
const shoot = (n) => page.screenshot({ path: `${SCRATCH}/cleo-${tag}-${n}.png` });
await page.goto(base + '?dev&art=ink', { waitUntil: 'load' }); await until(() => window.__capsuleReady && window.__capsule, null, 60000); console.log('version', await ev(() => window.__capsule.version));
// field Cleo (the advisor holds the back line), Impact effects on
await ev(() => { const c = window.__capsule; Object.assign(c.settings, { map: 'classic', chatter: false, devUlt: false, juice: true }); c.profile.setCommander('cleo'); window.__e2eField = 'horusBlade'; document.querySelector('#btnStart').click(); });
await until(() => !window.__capsule.busy && window.__capsule.state.turn === 'player' && window.__capsule.started, null, 60000);
await until(() => window.__capsule.spriteLoadsLeft() === 0, null, 60000); await page.waitForTimeout(600);
const ID = 'player-fieldCleo';
ok(await ev((id) => { const e = window.__capsule.views.get(id).ink.entry, n = (k) => (e.loops[k] ? e.loops[k].tex.length : 0); return [n('idle'), n('walk'), n('attack'), n('hit'), n('ko'), n('ult'), n('release'), n('skill')].join(); }, ID) === '12,4,6,6,6,6,5,6', 'all eight animations are loaded');
await ev((id) => { const seen = (window.__seen = {}); const t = () => { const v = window.__capsule.views.get(id); if (v && v.ink) (seen[v.ink.state] ||= new Set()).add(v.ink.li); requestAnimationFrame(t); }; t(); }, ID);
const seen = (k) => ev((q) => [...((window.__seen || {})[q] || [])], k), idle = () => until(() => !window.__capsule.busy, null, 60000), during = async (k, n) => { const r = await until(([id, q]) => window.__capsule.views.get(id).ink.state === q, [ID, k], 20000); await shoot(n || k); return r; };
await ev((id) => window.__capsule.select(id), ID); await page.waitForTimeout(1600); await shoot('idle'); ok(await ev(() => document.querySelector('#cPic').src === window.__capsule.thumb('symbol', 'player', 128, 'cleo')), 'her own picture on the info card'); ok((await seen('idle')).length > 3, 'she breathes on the board');
// walk
await ev((id) => { const c = window.__capsule, m = c.overlayModes().filter(([, k]) => k === 'move').map(([k]) => k.split(',').map(Number)), u = c.state.units.find((q) => q.id === id); m.sort((a, b) => Math.abs(b[0] - u.x) + Math.abs(b[1] - u.z) - Math.abs(a[0] - u.x) - Math.abs(a[1] - u.z)); c.tapTile(...m[0]); }, ID);
ok(await during('walk'), 'she walks'); await idle();
// a foe two tiles away: staff thrust, then her Royal Decree
const foe = await ev((id) => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.id === id), f = s.units.find((q) => q.team === 'enemy' && q.alive && !q.cmd), N = s.board.length; const at = [[1, 0], [-1, 0], [0, -1], [0, 1]].map(([x, z]) => [u.x + x, u.z + z]).find(([x, z]) => x >= 0 && z >= 0 && x < N && z < N && !s.units.some((q) => q.alive && q.x === x && q.z === z)); [f.x, f.z] = at; f.hp = f.maxHp = 400; c.views.get(f.id).root.position.copy(c.world(...at)); s.ap = 9; c.refresh(); c.attack(id, f.id); return f.id; }, ID);
ok(await during('attack'), 'she thrusts the staff'); await until(() => window.__seen.attack.has(2) || window.__seen.attack.has(3), null, 5000); await idle(); console.log('attack drawings seen', (await seen('attack')).join());
ok(await ev((f) => window.__capsule.state.units.find((q) => q.id === f).hp < 400, foe), 'the blow lands');
// ULT: raises the staff while the power gathers, lets go when it goes off
await ev((id) => { const c = window.__capsule, s = c.state, f = s.units.find((q) => q.id === id); s.ult.player.used = 0; s.ult.player.from = {}; delete s.ult.player.at; s.ult.player.meter = 9999; c.refresh(); window.__order = []; c.useUlt({ x: f.x, z: f.z, size: 1, effect: 'element', el: 'Fire' }); }, foe);
ok(await during('ult'), 'the ULT raises her staff'); await until(() => window.__seen.ult.has(5), null, 8000); await shoot('ult-top'); ok((await seen('ult')).includes(5), 'up to the last drawing');
ok(await until(() => window.__seen.release, null, 15000), 'and lets go when it goes off'); await shoot('release'); await idle(); await page.waitForTimeout(900); ok(await ev((id) => window.__capsule.views.get(id).ink.state === 'idle', ID), 'back to standing');
// hit + fall, by the computer's own action
await ev(([id, f]) => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.id === f), me = s.units.find((q) => q.id === id); s.turn = 'enemy'; s.ap = 9; u.x = me.x; u.z = me.z + (me.z > 0 ? -1 : 1); s.units.forEach((q) => { if (q !== u && q !== me && q.x === u.x && q.z === u.z) { q.x = 0; q.z = 0; } }); u.acted = 0; delete u.attackedAt; me.hp = me.maxHp; c.views.get(f).root.position.copy(c.world(u.x, u.z)); window.__p = c.playAction({ type: 'attack', unitId: f, targetId: id, attackerId: f, defenderId: id }); }, [ID, foe]);
ok(await during('hit'), 'she flinches when hit'); await page.waitForTimeout(2500);
await ev(([id, f]) => { const c = window.__capsule, s = c.state, u = s.units.find((q) => q.id === f), me = s.units.find((q) => q.id === id); me.hp = 1; u.acted = 0; delete u.attackedAt; s.ap = 9; window.__p = c.playAction({ type: 'attack', unitId: f, targetId: id, attackerId: f, defenderId: id }); }, [ID, foe]);
ok(await during('ko'), 'she falls'); await until(() => window.__seen.ko.has(4) || window.__seen.ko.has(5), null, 4000); await shoot('ko-down'); console.log('fall drawings seen', (await seen('ko')).join());
const bad = logs.filter((l) => /pageerror|\[error\]|WebGL|shader/i.test(l) && !/404|Failed to load resource|GPU stall|ReadPixels/i.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
