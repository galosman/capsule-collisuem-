// v2.194 Therma on the field: picked with Kwame, Glasses Off on two people, her ULT Human Drug with its free uses.
// Usage: SCRATCH=/tmp/x node tools/e2e-fieldtherma.mjs 390 844 tag   (URL env for the live site without a query, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url().split('/').slice(-2).join('/')); });
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/ft-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await ev(() => { window.__e2eField = 'rescueKwame'; }); await click('#btnCommander'); await wait(300); await click('.cmCard[data-id=therma]'); await wait(200); await click('#cmDone'); await wait(300);   // since v2.228 only the story puts her on the board like this
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(() => window.__capsule.started); await wait(3500);
const id = await ev(() => { const c = window.__capsule, s = c.state, t = s.units.find((u) => u.type === 'fieldTherma'), foes = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); const free = []; for (let z = 0; z < s.board.length; z++) for (let x = 0; x < s.board.length; x++) if (s.board[z][x] === 'Plains' && !s.units.some((u) => u.alive && u.x === x && u.z === z)) free.push([x, z]); const near = free.filter(([x, z]) => Math.max(Math.abs(x - t.x), Math.abs(z - t.z)) <= 3); foes.slice(0, 2).forEach((f, i) => { const p = near[near.length - 1 - i]; f.x = p[0]; f.z = p[1]; const v = c.views.get(f.id); if (v) { const q = c.views.get(t.id).root.position; v.root.position.set(q.x + f.x - t.x, v.root.position.y, q.z + f.z - t.z); } }); s.ult.player.meter = 100; c.select(t.id); return t.id; });
await wait(900); await shot('2-therma');
const tapUnit = async (q) => { const p = await ev((k) => { const u = window.__capsule.state.units.find((x) => x.id === k); return window.__capsule.screenOf(u.x, u.z); }, q); await page.touchscreen.tap(p.x, p.y); };
const foe = await ev(() => { const s = window.__capsule.state, t = s.units.find((u) => u.type === 'fieldTherma'); return s.units.find((u) => u.team === 'enemy' && Math.max(Math.abs(u.x - t.x), Math.abs(u.z - t.z)) <= 3).id; });
await click('#btnAbility'); await wait(1200); await tapUnit(foe); await wait(700); const pv = await page.textContent('#preview'); console.log(pv); ok((pv.match(/−50%/g) || []).length === 2, 'the preview names two people'); await shot('3-aim');
await click('#btnAbility'); ok(await until(() => window.__capsule.state.units.filter((u) => u.status && u.status.hush).length === 2), 'two people calm down'); await wait(500); await shot('4-calm'); await until(() => !window.__capsule.busy);
await click('#ultBtn'); await wait(500); await shot('5-ultlist'); await ev(() => { const b = document.querySelector('#ultPanel [data-k="cmd"], #ultPanel [data-key="cmd"]'); if (b && !document.querySelector('#ultUse')) b.click(); }); await wait(400); await shot('6-ult'); await click('#ultUse');
ok(await until((k) => (window.__capsule.state.units.find((u) => u.id === k).drug || 0) === 6, id, 5000), 'six free uses'); await wait(1500); await shot('7-closeup'); await until(() => !window.__capsule.busy, null, 20000); await wait(800);
console.log(await page.textContent('#hint'), '|', await page.textContent('#btnAbility')); await shot('8-aim');
const pal = await ev(() => { const s = window.__capsule.state; return s.units.find((u) => u.team === 'player' && u.type !== 'symbol' && u.type !== 'fieldTherma').id; });
await tapUnit(pal); await wait(600); console.log(await page.textContent('#preview')); await click('#btnAbility');
ok(await until((k) => (window.__capsule.state.units.find((u) => u.id === k).status || {}).fired === 2, pal), 'your own fire up at full strength'); await until(() => !window.__capsule.busy); await wait(500); await shot('9-fired');
ok(await ev(() => /×5/.test(document.querySelector('#btnAbility').textContent) || /5 free/.test(document.querySelector('#hint').textContent)), 'five left, straight on to the next person');
console.log('404:', [...missing].join(' ')); const bad = logs.filter((l) => /error/i.test(String(l)) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | ')); await browser.close();
