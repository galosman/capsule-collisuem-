// v2.232 the Quota beast before the bandits (quotaBeast.js): tracks, the small one, it grows, its attacks, it shrinks back, the collar.
// Usage: node tools/e2e-beast.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/beast-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404 && !/hero_|audio\/sfx/.test(r.url())) missing.add(r.url()); });
const ready = () => until(() => !!window.__capsule, null, 40000);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const read = async (re) => { for (let i = 0; i < 60 && !(await ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re)); i++) { await click('#xLine'); await wait(150); } return ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re); };

const song = () => ev(() => window.__capsule.musicTheme);
const go = (x, z) => ev(([a, b]) => { const e = window.__capsule.explore(); e.me.x = a; e.me.z = b; }, [x, z]), G = () => page.textContent('#xGoal'), chip = () => page.textContent('#goalChip');
const info = () => ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.team === 'enemy'); return { type: b.type, hp: b.hp, max: b.maxHp, phase: s.goal.phase || 0, round: s.turnNumber, tell: s.tell && s.tell.name, win: s.winner }; });
const mine = () => until(() => { const c = window.__capsule; return c.state.winner || (c.state.turn === 'player' && !c.busy && !document.getElementById('ppSkip')); }, null, 90000);
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); await click('#btnChapter-rafiRoad'); ok(await scene('bs-morning'), 'morning in the woods'); await wait(1800); await shot('morning'); await skip(); await wait(1200); await shot('woods'); console.log(await G(), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
for (const [x, z, id] of [[9.5, 8.3, 'bs-claws'], [14, 9.8, 'bs-cart'], [17.5, 7.3, 'bs-tracks']]) { await go(x, z); await wait(700); await click('#xAct'); ok(await scene(id), id); await wait(1100); await shot(id); await skip(); await wait(400); }
ok(await song() !== 'coldTalk', 'not before they are seen'); console.log(await G()); await go(20.5, 7.6); ok(await scene('bs-found'), 'found it'); await ev(() => { window.__songs = []; setInterval(() => { const m = window.__capsule.musicTheme, l = window.__songs; if (l[l.length - 1] !== m) l.push(m); }, 30); }); await wait(2300); await shot('found'); await skip();
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'petbeast'), 'the fight starts'); await wait(3000); await shot('small'); console.log('chip', await chip(), JSON.stringify(await info()));
ok(await ev(() => { const g = document.getElementById('goalChip').getBoundingClientRect(); return g.left >= 0 && g.right <= innerWidth; }), 'the chip fits');
await mine(); await ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.team === 'enemy'); b.hp = Math.ceil(b.maxHp * 0.25); for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 900; window.__capsule.endTurn(); }); await mine(); await wait(500); console.log('chip', await chip()); await shot('cleanse-now');
const say = (t) => until((q) => { const b = document.getElementById('hpSay'); return b && b.textContent.includes(q); }, t, 60000);
await page.keyboard.press('p'); ok(await say('Is it dead'), 'the cleanse ends part one'); ok(await song() === 'coldTalk', 'the cat and dog track plays on'); await page.mouse.click(5, 5); await wait(500); ok(await song() === 'coldTalk', 'after a tap too'); await shot('dead'); ok(await until(() => window.__capsule.views.get(window.__capsule.state.units.find((u) => u.team === 'enemy').id).type === 'petBeastBig'), 'it grows'); await wait(900); await shot('grown'); ok(await say('LOOK at us'), 'the cat talks'); { const l = await ev(() => window.__songs); ok(l.join() === 'coldTalk,beastFight', 'one song without a break, then Boss 1: ' + l); } await wait(500); await shot('big-say');
await until(() => !document.getElementById('ppSkip'), null, 40000); await page.keyboard.press('p'); await mine(); let i = await info(); ok(i.type === 'petBeastBig' && i.max === 280 && i.phase === 1, 'a new bar, phase 2 ' + JSON.stringify(i)); await wait(900); await shot('big'); console.log('chip', await chip());
for (const name of ['Fetch This!', 'Our Own Water Bowl!', 'Two-Legs’ Leash']) { for (let k = 0; k < 4 && (await info()).tell !== name; k++) { await ev(() => window.__capsule.endTurn()); await wait(600); await mine(); } i = await info(); ok(i.tell === name, 'shows ' + name + ' in round ' + i.round); await wait(700); await shot('tell-' + name.replace(/\W/g, '')); console.log('chip', await chip()); }
ok(await ev(() => { const g = document.getElementById('goalChip').getBoundingClientRect(); return g.left >= 0 && g.right <= innerWidth; }), 'the long chip fits');
await ev(() => { window.__capsule.state.units.find((u) => u.team === 'enemy').hp = 1; }); await page.keyboard.press('p'); ok(await until(() => window.__capsule.state.winner === 'player', null, 90000), 'the last blow'); for (let k = 0; k < 16; k++) { await wait(900); await shot('end' + k); if (await ev(() => !document.getElementById('result').classList.contains('hidden'))) break; }
ok(await until(() => !document.getElementById('result').classList.contains('hidden'), null, 30000), 'won'); await wait(900); await shot('result'); console.log(await page.textContent('#resultTitle'), '|', await page.textContent('#resultText')); await click('#btnAgain');
ok(await scene('bs-after'), 'afterwards'); await wait(2300); await shot('after'); ok(await read('down to the last number'), 'the drawing'); await wait(1000); await shot('watches'); ok(await read('gone between'), 'they run'); await wait(600); await shot('runs'); await skip(); await wait(600); console.log(await G()); await go(24.4, 8.4); ok(await scene('pr-arrive'), 'on to the bandits'); await wait(1500); await shot('road');
ok(!missing.size, 'no missing files ' + [...missing].join()); ok(!logs.filter((l) => /error/i.test(l) && !/404/.test(l)).length, 'no errors ' + logs.filter((l) => /error/i.test(l) && !/404/.test(l)).slice(0, 4).join(' | '));
await browser.close();
