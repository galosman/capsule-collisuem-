// v2.206 free roam: no story leaks into a city, nobody turns you into somebody else, no fight starts without its button.
// SCRATCH=/tmp/x node tools/e2e-freeroam.mjs 390 844 tag  (URL = live page without a query, ART=classic)
import { launch, installRoutes, watch } from './lib.mjs';
import path from 'node:path';
const [W, H, tag] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || 'freeroam'], URL_ = process.env.URL || 'http://game.test/', art = process.env.ART || 'ink', out = process.env.SCRATCH || '/tmp';
const b = await launch(), c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 900 }), p = await c.newPage(), log = []; watch(p, log);
if (!process.env.URL) await installRoutes(p, path.resolve(new URL('..', import.meta.url).pathname));
let bad = 0; const ok = (v, t) => { console.log((v ? 'PASS ' : 'FAIL ') + t); if (!v) bad++; }, ev = (f, a) => p.evaluate(f, a), nap = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
const until = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 200) { if (await ev(f)) return true; await nap(200); } return false; };
const click = (id) => ev((id) => document.getElementById(id).click(), id), menu = () => ev(() => !document.getElementById('menu').classList.contains('hidden'));
const quiet = () => ev(() => !__capsule.started && !__capsule.explore().scene && !document.body.classList.contains('xScene') && !document.body.classList.contains('xChanting') && document.getElementById('xScene').classList.contains('hidden'));
await p.goto(URL_ + 'index.html');
// A tester without cheats who has beaten Khemet, leads with Seraphina, and has never been to Therma City.
await ev(() => { localStorage.setItem('capsule.tester', '1'); localStorage.setItem('capsule.devChoice', 'off'); localStorage.setItem('capsule.explore.v1', JSON.stringify({ cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-dune', 'khe-pyre', 'khe-tomb', 'khe-boss'], pos: {}, hour: 13, seen: ['ashford-gate', 'khemet-arrive', 'khemet-ward', 'khemet-boss', 'khemet-won'], where: 'therma', slums: true })); });
await p.goto(URL_ + `index.html?art=${art}`); await p.waitForFunction(() => window.__capsule && window.__capsule.explore); await nap(800);
const start = async () => { await click('btnExplore'); await until(() => __capsule.explore().active); await nap(700); };
await start(); const lead = (id) => ev((id) => { __capsule.profile.unlockCommander(id); return __capsule.profile.setCommander(id) && __capsule.profile.storyCommander === id; }, id); ok(await lead('phattra'), 'Phattra leads the Story team');
// 1. walk out in the middle of a scene
ok(await until(() => __capsule.explore().scene === 'therma-arrive'), 'the city\'s own welcome'); await click('xMenu'); await nap(1500);
ok(await quiet() && await menu(), 'menu in the middle of it: nothing goes on behind it');
// 2. a story scene left in the middle of the chant
await click('btnChapter-pressDay'); ok(await until(() => __capsule.explore().scene === 'pc-arrive', 30000), 'the press conference'); ok(await ev(() => __capsule.explore().walker) === 'cmd:seraphina', 'there you are Seraphina');
await ev(() => __capsule.explore().skipScene()); await nap(800);
if (art === 'ink') {
  let said = ''; await until(() => { const q = __capsule.explore().crowd; return q && q.ready; });
  for (let i = 0; i < 60 && !said; i++) { await ev((i) => { const e = __capsule.explore(), l = e.crowd.list.filter((q) => q.a > 0.9), q = l[(i >> 3) * 7 % l.length]; if (i % 8 === 0) { e.me.x = q.x + 1; e.me.z = q.z; } }, i); await nap(300); said = await ev(() => ([...document.querySelectorAll('.xb:not(.mark)')].map((e) => e.textContent).find((t) => t) || '')); }
  ok(said, 'strangers recognize her here: ' + said);
}
await ev(() => { const e = __capsule.explore(); e.me.x = 11.5; e.me.z = 8.8; }); await nap(500); await click('xAct'); await until(() => __capsule.explore().scene === 'pc-stage'); await ev(() => __capsule.explore().skipScene());
await until(() => __capsule.explore().scene === 'pc-snatch'); for (let i = 0; i < 40 && !(await ev(() => document.body.classList.contains('xChanting'))); i++) { await ev(() => __capsule.explore().advance()); await nap(200); }
ok(await ev(() => document.body.classList.contains('xChanting')), 'the crowd chants'); await shot('chant'); await click('xMenu'); await nap(1800); ok(await quiet() && await menu(), 'left in the middle: the chant is over');
// 3. Therma City afterwards
await start(); await nap(1500); ok(await ev(() => __capsule.explore().zone.id === 'therma' && __capsule.explore().walker === 'cmd:phattra'), 'Therma City: you are your commander again, not Seraphina'); ok(await quiet() && await ev(() => document.getElementById('xGoal').classList.contains('hidden')), 'no scene, no objective');
await ev(() => { const e = __capsule.explore(); e.me.x = 9.5; e.me.z = 12.9; }); await nap(3500); const talk = await ev(() => [...document.querySelectorAll('.xb')].map((e) => e.textContent).join(' / ')); ok(!/cleanse|Seraphina|Art Cleanser/i.test(talk), 'nobody takes you for her: ' + talk); await shot('therma');
// nobody talks by themselves; TALK = one line, gone when you walk off
{ const lines = () => ev(() => [...document.querySelectorAll('.xb:not(.mark)')].map((e) => e.textContent).join(' | ')), folk = await ev(() => __capsule.explore().zone.npcs.filter((n) => !n.walk && !n.hours).map((n) => [n.x, n.z])); let loud = '', met = 0;
  const to = (q) => ev(([x, z]) => { const m = __capsule.explore().me; m.x = x + 0.5; m.z = z + 1.4; }, q);
  for (const q of folk) { await to(q); await nap(350); loud += await lines(); if (await ev(() => (__capsule.explore().near || {}).kind === 'npc')) met++; }
  ok(!loud && met >= 5, `past ${met} people, not a word ` + loud);
  let last = ''; for (const q of folk) { await to(q); await nap(350); if (await ev(() => (__capsule.explore().near || {}).kind !== 'npc')) continue; await click('xAct'); await nap(300); const a = await lines(); await click('xAct'); await nap(300); const z = await lines(); ok(a && z && !/ \| /.test(a + z), 'TALK: ' + a + ' / ' + z); await shot('talk'); last = q; break; }
  const away = folk.find((q) => Math.hypot(q[0] - last[0], q[1] - last[1]) > 9); await to(away); await nap(400); ok(await lines() === '', 'walk off and it is gone'); }
// your own pick is what counts: another leader = another walker, and still no story of hers in the city
ok(await lead('seraphina'), 'Seraphina leads now'); await click('xMenu'); await nap(800); await start(); ok(await ev(() => __capsule.explore().walker) === 'cmd:seraphina' && await quiet(), 'you walk as her because you picked her, no scene starts');
await ev(() => { __capsule.explore().playScene('therma-boss'); }); await until(() => __capsule.explore().scene === 'therma-boss');
{ let who = ''; for (let i = 0; i < 8 && who !== 'SERAPHINA'; i++) { await ev(() => __capsule.explore().advance()); await nap(250); who = (await p.textContent('#xName')).trim(); } ok(who === 'SERAPHINA', 'in a city scene your commander speaks for you: ' + who); await shot('speaks'); await ev(() => __capsule.explore().skipScene()); await nap(500); }
await lead('phattra'); await click('xMenu'); await nap(800); await start();
// 4. packs wait
const pack = await ev(() => { const e = __capsule.explore().zone.encounters.find((x) => x.id === 'the-riot'); return [e.x, e.z]; });
await ev(([x, z]) => { const m = __capsule.explore().me; m.x = x; m.z = z + 0.3; }, pack); await nap(2500); ok(await quiet(), 'standing right in a pack starts nothing');
ok(/SPAR/.test(await p.textContent('#xAct')), 'button: ' + await p.textContent('#xAct')); await shot('spar');
{ const s = await ev(([x, z]) => __capsule.explore().screenOf(x, z, 0.6), pack); await p.touchscreen.tap(s.x, s.y); await nap(1500); ok(await quiet(), 'a tap on them starts nothing either'); }
await click('xAct'); await nap(200); await click('xMenu'); await nap(2000); ok(await quiet() && await menu(), 'SPAR, then menu at once: no fight over the menu');
await start(); await until(() => (__capsule.explore().near || {}).kind === 'encounter'); await click('xAct'); ok(await until(() => __capsule.started && __capsule.match.mode === 'wild'), 'SPAR starts the fight');
// 5. walking out during a trip
await nap(1500); await ev(() => __capsule.forceEnd('player', 'wipeout')); await until(() => !document.getElementById('result').classList.contains('hidden')); await nap(500); await click('btnAgain'); await until(() => __capsule.explore().active); await nap(800);
await ev(() => { const e = __capsule.explore(); e.travel(e.zone.exits.find((x) => x.id === 'ashford')); }); await nap(150); await click('xMenu'); await nap(2000); ok(await quiet() && await menu() && await ev(() => !document.getElementById('xFade').classList.contains('on')), 'menu during a trip: no black screen, no city behind it');
const errs = log.filter((l) => /pageerror|Error/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
await b.close(); process.exit(bad ? 1 : 0);
