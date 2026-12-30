// Day and night in the cities (v2.180). SCRATCH=/tmp/x node tools/e2e-daynight.mjs 390 844 tag  (URL = live page, ART=classic)
import { launch, installRoutes, watch } from './lib.mjs';
import path from 'node:path';
const [W, H, tag] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || 'dn'], URL_ = process.env.URL || 'http://game.test/', art = process.env.ART || 'ink', out = process.env.SCRATCH || '/tmp';
const b = await launch(), c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 900 }), p = await c.newPage(), log = []; watch(p, log);
if (!process.env.URL) await installRoutes(p, path.resolve(new URL('..', import.meta.url).pathname));
let bad = 0; const ok = (v, t) => { console.log((v ? 'PASS ' : 'FAIL ') + t); if (!v) bad++; }, ev = (f, a) => p.evaluate(f, a), nap = (ms) => p.waitForTimeout(ms);
const until = async (f, ms = 12000) => { for (let t = 0; t < ms; t += 250) { if (await ev(f)) return true; await nap(250); } return false; };
await p.goto(URL_ + 'index.html');
await ev(() => { localStorage.setItem('capsule.tester', '1'); localStorage.setItem('dev.capsule.explore.v1', JSON.stringify({ gold: 0, caches: [], cleared: [], pos: { south: { x: 6, z: 15, face: 0 } }, hour: 13, offers: {}, seen: ['south-arrive'], where: 'south', slums: true })); });
await p.goto(URL_ + `index.html?dev&art=${art}`); await p.waitForFunction(() => window.__capsule && window.__capsule.explore); await nap(1200);
const set = async (v) => ev((v) => document.querySelector(`#segSky [data-v="${v}"]`).click(), v), when = () => ev(() => document.getElementById('xWhen').textContent), x = (f) => ev(f);
await ev(() => document.getElementById('btnExplore').click()); await nap(3000); await ev(() => { const e = __capsule.explore(); if (e.scene) e.skipScene(); }); await nap(400);
ok(/^DAY/.test(await when()), 'it is day: ' + await when());
const bubble = async () => { await ev(() => { const n = __capsule.explore().near; if (n && n.kind === 'npc') document.getElementById('xAct').click(); }); await nap(300); return ev(() => [...document.querySelectorAll('.xb')].some((e) => /Carrots|onion/i.test(e.textContent))); };
let there = false; for (let i = 0; i < 20 && !there; i++) there = await bubble(); ok(there, 'the vegetable seller is out');
await p.screenshot({ path: `${out}/${tag}-day.png` });
const h0 = await x(() => __capsule.explore().hour); await nap(2500); ok(await x(() => __capsule.explore().hour) > h0, 'time goes by while you are there');
await x(() => __capsule.explore().setHour(19)); await nap(400); ok(/^SUNSET/.test(await when()), 'sunset');
await x(() => __capsule.explore().setHour(1)); await nap(1500); ok(/^NIGHT/.test(await when()), 'night'); ok(!(await bubble()), 'the seller has packed up');
await p.screenshot({ path: `${out}/${tag}-night.png` });
if (art === 'ink') { await x(() => { const e = __capsule.explore(); e.me.x = 11; e.me.z = 9; }); ok(await until(() => { const w = __capsule.explore().watcher; return w && w.a > 0.5; }), 'the man in the top hat is out'); await x(() => __capsule.explore().setHour(13)); ok(await until(() => __capsule.explore().watcher.a === 0, 5000), 'and gone by day'); await x(() => __capsule.explore().setHour(1)); }
await set('day'); await nap(500); ok(/^DAY/.test(await when()), 'settings: always day'); await set('night'); await nap(500); ok(/^NIGHT/.test(await when()), 'settings: always night'); await set('moves');
await x(() => { const e = __capsule.explore(), q = e.zone.encounters.find((n) => !n.boss); e.me.x = q.x; e.me.z = q.z; });
await until(() => (__capsule.explore().near || {}).kind === 'encounter'); await ev(() => document.getElementById('xAct').click());
ok(await until(() => __capsule.match.mode === 'wild'), 'a fight starts'); ok(await x(() => __capsule.state.night === true), 'and it is fought in the dark'); await nap(1500); await p.screenshot({ path: `${out}/${tag}-fight.png` });
const errs = log.filter((l) => /pageerror|Error/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
await b.close(); process.exit(bad ? 1 : 0);
