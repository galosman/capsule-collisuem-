// Grown Lucien (cardigan + art book since v2.212) in the older chapters: board piece, blow, hit, knock-out, talk box, walks along; the white tee stays in the prologue.
// node tools/e2e-lucienart.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, menuPages: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/lucienart-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const open = async () => { await page.goto(BASE + '?dev' + (classic ? '&art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600); };
await open(); console.log('version', await ev(() => window.__capsule.version));
// 1. a piece on the board (The Night Walk, only the fight)
await click('#segMode button[data-v=story]'); await click('#btnChapters'); await wait(300); await click('#btnBeakFight'); await until(() => window.__capsule.started && window.__capsule.match.fight === 'beak'); await wait(3000);
await until(() => { const c = window.__capsule; return c.state.turn === 'player' && !c.busy; }, null, 120000);
await ev(() => { const c = window.__capsule; window.__u = c.state.units.find((q) => q.type === 'huntLucien'); window.__v = c.views.get(window.__u.id); c.select(window.__u.id); });
if (!classic) ok(await until(() => window.__v.ink && ['walk', 'attack', 'hit', 'ko'].every((k) => window.__v.ink.has(k)), null, 40000), 'every state is there'); await wait(1200); await shot('stand');
const foe = await ev(() => { const c = window.__capsule, s = c.state, b = s.units.find((u) => u.type === 'beakBoss'), k = window.__u; s.ap = 9; for (const u of s.units) if (u !== b && u !== k && u.x === k.x && u.z === k.z - 1) { u.x = 0; u.z = 0; } b.x = k.x; b.z = k.z - 1; c.syncViews(); return b.id; });
void ev((b) => { void window.__capsule.attack(window.__u.id, b); }, foe);
if (!classic) { ok(await until(() => window.__v.ink.state === 'attack' && window.__v.ink.li >= 2 && window.__v.ink.li < 5, null, 15000), 'the book blow'); await shot('punch'); }
await wait(2500); if (!classic) { ok(await until(() => window.__v.ink.state === 'idle', null, 8000), 'back to standing');
  await ev(() => { const i = window.__v.ink; i.tick = () => {}; }); for (const [k, n] of [['walk', 0], ['hit', 1], ['ko', 5]]) { await ev(([k, n]) => { const i = window.__v.ink; i.play(k, n); i.setFrame(k); i.li = n; i.setView(1); i.view = 'back'; i.setView(1); }, [k, n]); await wait(150); await shot('pose-' + k); } }
// 2. the older chapters: the talk box and whoever walks along (the press conference: e2e-press.mjs)
for (const id of ['seraRoad', 'rafiRoad', 'beakHunt']) {
  await open(); await click('#segMode button[data-v=story]'); await click('#btnChapters'); await wait(300); await click('#btnChapter-' + id); await until(() => window.__capsule.explore().active, null, 40000); await wait(2500);
  for (let i = 0; i < 25; i++) { const k = await ev(() => { const v = document.querySelector('video'); const b = [...document.querySelectorAll('button')].find((q) => /^SKIP/.test(q.textContent) && q.offsetParent && q.id !== 'xSkip'); if (v && b) { b.click(); return 1; } return 0; }); if (!k) break; await wait(800); }
  await until(() => !!window.__capsule.explore().scene, null, 15000); let seen = null; for (let i = 0; i < 60 && !seen; i++) { seen = await ev(() => { const n = document.querySelector('#xName'), t = document.querySelector('#xScene'); return t && /lucien/i.test(t.textContent.slice(0, 40)) ? [...t.querySelectorAll('img')].map((q) => q.src).join() || t.innerHTML.slice(0, 200) : null; }); if (!seen) { if (!(await ev(() => window.__capsule.explore().scene))) break; await click('#xLine'); await wait(180); } }
  ok(/lucienHealer/.test(seen || ''), id + ': grown Lucien talks ' + String(seen).slice(-40)); await wait(500); await shot(id);
  await ev(() => window.__capsule.explore().skipScene()); await wait(1200);
  if (!classic) { const me = id === 'beakHunt' ? 'huntLucien' : 'roadLucien'; ok(await ev((q) => !!window.__capsule.explore().pose(q), me), id + ': walks along'); await ev(() => { window.__moved = {}; }); await page.keyboard.down('KeyD'); ok(await until((q) => /^walk/.test(window.__capsule.explore().pose(q) || ''), me, 6000), id + ': legs move'); await shot(id + '-walk'); await page.keyboard.up('KeyD'); }
}
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
