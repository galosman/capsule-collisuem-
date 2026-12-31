// v2.248 Cancelling a skill while aiming and taking it back afterwards (Lucien, Rio's two skills), with real taps.
// node tools/e2e-cancel.mjs 390 844 portrait   (PART=all = the quick-tap box of every character, URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/cancel-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);
if (process.env.PART === 'all') {   // everybody with a skill: the box is there, a tap on it aims, the same again goes
  await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; }); await click('#btnStart'); await until(() => window.__capsule.started && !window.__capsule.busy); await wait(2500);
  const { ROSTER, CONFIG } = await import('../src/rules.js'), none = [];
  for (const type of ROSTER) for (const two of [false, true]) {
    const ab = CONFIG.monsters[type][two ? 'ability2' : 'ability']; if (!ab) continue;
    const r = await ev(async ([t, w]) => {
      const c = window.__capsule, s = c.state; s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9; s.strings = []; const l = s.units.filter((u) => u.team === 'player' && u.type !== 'symbol'), e = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'), me = window.__me = l[0];
      s.units.forEach((u, i) => { for (const k of ['acted', 'abilityUsed', 'abilityUsed2', 'status', 'contract', 'stealth', 'hype', 'free', 'bonesAt', 'form', 'base']) delete u[k]; }); me.type = t; me.hp = 60; me.maxHp = 100;
      l.slice(1).forEach((u, i) => { u.type = ['ironKnight', 'horusBlade', 'bram', 'ezra'][i]; Object.assign(u, { x: [3, 0, 1, 0][i], z: [5, 5, 7, 4][i], hp: 40, maxHp: 100 }); }); e.forEach((u, i) => { u.type = ['ironKnight', 'horusBlade', 'bram', 'ezra', 'scrapper'][i]; Object.assign(u, { x: [4, 7, 6, 5, 4][i], z: [3, 0, 0, 0, 0][i], hp: 100, maxHp: 100 }); }); Object.assign(me, { x: 4, z: 4 });
      if (t === 'ezra') e[0].z = 2; c.syncViews(); c.select(me.id); await new Promise((q) => setTimeout(q, 60)); const b = document.querySelector(w ? '#btnTwo' : '#btnAbility'); if (b.disabled) return { skip: b.textContent }; b.click();
      const now = () => JSON.stringify({ ...s, units: s.units.map((u) => ({ ...u, sk2: 0 })) }), q = c.quick(), v = () => [...document.querySelectorAll('#quickBox button')], conf = () => /CONFIRM/.test(document.querySelector('#btnAbility').textContent); if (!v().length) { const c0 = conf(), was = now(); c.aimTap(me.x, me.z); return { n: 0, conf: c0, mine: true, out: !c.aiming && now() === was, out2: true }; }
      const text = v().map((z) => z.textContent + (z.querySelector('em') ? '' : '')).join('|'); v()[0].click(); const conf0 = conf(), lit = v().some((z) => z.classList.contains('on')), vis = v()[0].getBoundingClientRect().height, was = now(); c.aimTap(me.x, me.z); const out = !c.aiming && now() === was;
      // a skill that can land on themselves: the first tap on them picks them, the second is the way out
      if (c.aiming) c.aimTap(me.x, me.z); b.click(); c.aimTap(me.x, me.z); const mine = !!c.aiming && conf(); if (mine) c.aimTap(me.x, me.z); const out2 = !mine || (!c.aiming && now() === was);
      return { n: q.length, text, conf: conf0, out, mine, out2, lit, vis };
    }, [type, two]);
    if (['firstMaiden', 'thermaMoods', 'rimeback', 'enforcer', 'rio', 'forestGolem'].includes(type)) { await wait(700); await shot('q-' + type + (two ? '2' : '')); }
    ok(type === 'kira' ? /NOT YET/.test(r.skip) : !r.skip && r.conf && r.out && r.out2 && (ab.kind === 'self' ? r.n === 0 : r.n > 0 && r.lit && r.vis >= 44), type + ' · ' + ab.name + ': ' + JSON.stringify(r)); if (!r.n) none.push(type);
    await ev(() => document.querySelector('#btnUndo').click());
  }
  console.log('no box, one tap on CONFIRM is all it needs:', none.join(', ')); const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close(); process.exit();
}
await ev(() => window.__capsule.profile.setTeam(['lucienHealer', 'rio', 'forestGolem', 'ironKnight'])); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800);
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; c.profile.setCommander('therma'); });
await click('#btnStart'); await until(() => window.__capsule.started); await wait(2500);
await ev(() => { const c = window.__capsule, s = c.state, by = (t) => s.units.find((u) => u.team === 'player' && u.type === t); s.board = s.board.map((r) => r.map(() => 'Plains'));
  const at = { lucienHealer: [3, 6], rio: [4, 4], forestGolem: [3, 4], ironKnight: [2, 5] }; for (const [t, [x, z]] of Object.entries(at)) Object.assign(by(t), { x, z }); by('ironKnight').hp -= 40; by('forestGolem').hp -= 40;
  const e = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); e.forEach((u, i) => Object.assign(u, { x: 7 - i, z: 0 })); Object.assign(e[0], { x: 4, z: 1 }); window.__foe = e[0].id; s.ap = 9; c.syncViews(); });
const sel = (t) => ev((q) => { const c = window.__capsule; c.select(c.state.units.find((u) => u.team === 'player' && u.type === q).id); }, t), txt = (q) => ev((z) => document.querySelector(z).textContent, q);
const free = async () => { await until(() => !window.__capsule.busy, null, 30000); await wait(300); };
// a real tap in the middle of the button: it has to be on top of everything
const tap = async (q) => { const p = await ev((z) => { const r = document.querySelector(z).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, q); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(300); };
const snap = () => ev(() => { const s = window.__capsule.state, r = s.units.find((u) => u.type === 'rio' && u.team === 'player'); return { ap: s.ap, hp: s.units.map((u) => u.hp).join(), at: r.x + ',' + r.z, contract: r.contract || null, watch: !!(r.status && r.status.watch) }; });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), start = await snap();
const box = () => ev(() => { const b = document.querySelector('#btnUndo'), r = b.getBoundingClientRect(); return { t: b.textContent, w: r.width, h: r.height, off: b.disabled, in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, dock: [...document.querySelectorAll('#dock button')].filter((q) => q.getClientRects().length).every((q) => { const z = q.getBoundingClientRect(); return z.left >= 0 && z.right <= innerWidth + 1 && z.bottom <= innerHeight + 1 && q.scrollWidth <= q.clientWidth + 1; }) }; });
await sel('lucienHealer'); await wait(900); ok(/UNDO/.test((await box()).t), 'not aiming: UNDO');
for (const [who, btn, at, name] of [['lucienHealer', '#btnAbility', [3, 5], 'Shared Canvas'], ['rio', '#btnAbility', [4, 1], 'Bounty Mark'], ['rio', '#btnTwo', [4, 3], 'Quick-Draw']]) {
  await sel(who); await wait(700); await tap(btn); await wait(900); let b = await box(); ok(/CANCEL/.test(b.t) && !b.off && b.w >= 80 && b.h >= 44 && b.in && b.dock, name + ', nothing picked: ' + JSON.stringify(b));
  await tap('#btnUndo'); ok(!/CANCEL/.test((await box()).t) && await ev(() => document.querySelector('#preview').classList.contains('hidden')), name + ': out of it');
  await tap(btn); await wait(700); await ev(([x, z]) => window.__capsule.aimTap(x, z), at); await wait(500); ok(/CONFIRM/.test(await txt('#btnAbility')), await txt('#btnAbility')); await shot(name.replace(/\W/g, '')); b = await box(); ok(/CANCEL/.test(b.t) && b.dock, name + ', spot picked: still CANCEL');
  await tap('#btnUndo'); ok(same(await snap(), start) && /✦/.test(await txt('#btnAbility')), name + ': cancelled, nothing spent');
  await tap(btn); await wait(500); await ev(([x, z]) => window.__capsule.aimTap(x, z), at); await wait(300); await tap('#btnAbility'); await wait(300); await free(); const used = await snap(); ok(!same(used, start), name + ' used: ' + JSON.stringify(used)); await shot(name.replace(/\W/g, '') + '-used');
  ok(!(await box()).off, 'UNDO is there'); await tap('#btnUndo'); await wait(400); ok(same(await snap(), start), name + ' taken back'); await shot(name.replace(/\W/g, '') + '-undone');
}
// v2.249.1 (Justin) real taps on the character themselves: always out, never the skill, also with them as the target
let n9 = 0; const tapAt = async (x, z) => { const p = await ev(([a, b]) => { const c = window.__capsule, p = c.screenOf(a, b), t = document.elementFromPoint(p.x, p.y); return { x: p.x, y: p.y, top: t && (t.id || t.tagName), pick: c.pickAt(p.x, p.y), aiming: c.aiming }; }, [x, z]); if (process.env.DBG) { console.log(JSON.stringify(p)); await shot('dbg' + (n9++)); } await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(500); }, aiming = () => ev(() => !!window.__capsule.aiming);
await ev(() => { const c = window.__capsule; Object.assign(c.state.units.find((u) => u.type === 'lucienHealer' && u.team === 'player'), { x: 2, z: 3 }); c.syncViews(); }); await sel('lucienHealer'); await wait(600); await tap('#btnAbility'); await wait(1300); await tap('#quickBox button'); await wait(700);  await tapAt(2, 3); ok(!await aiming() && same(await snap(), start), 'friend picked, tap on Lucien: out, nothing spent');
await tap('#btnAbility'); await wait(1300); await tapAt(2, 3); ok(/CONFIRM/.test(await txt('#btnAbility')), 'nothing picked, tap on Lucien: the spot is hers · ' + await txt('#hint')); await shot('self'); await tapAt(2, 3); ok(!await aiming() && same(await snap(), start), 'tap on her again: out, nothing spent');
await ev(() => { const c = window.__capsule; Object.assign(c.state.units.find((u) => u.type === 'lucienHealer' && u.team === 'player'), { x: 3, z: 6 }); c.syncViews(); }); 
// the quick-tap box: a real tap on a face aims, the same face again goes
await sel('lucienHealer'); await wait(600); await tap('#btnAbility'); await wait(1200); ok(await ev(() => document.querySelectorAll('#quickBox button').length) === 2, 'faces: ' + await txt('#quickBox')); await shot('box'); await tap('#quickBox button'); await wait(500); ok(/CONFIRM/.test(await txt('#btnAbility')) && await ev(() => document.querySelectorAll('#quickBox .on').length) === 2, 'one tap aims at both hurt ones'); await shot('box2');
await tap('#quickBox button'); await wait(300); await free(); ok((await snap()).ap === 7, 'the same face again: done'); await tap('#btnUndo'); await wait(300); ok(same(await snap(), start) && await ev(() => !document.querySelector('#card').classList.contains('quick')), 'and back');
await sel('rio'); await wait(600); await tap('#btnTwo'); await wait(1200); await tap('#quickBox button'); await wait(500); await shot('box3'); ok(/CONFIRM/.test(await txt('#btnAbility')), 'Quick-Draw arrows: ' + await txt('#quickBox')); await tap('#btnUndo');
// used again after an undo, and a walk before it: both come back one by one
await sel('rio'); await ev(() => window.__capsule.tapTile(4, 5)); await wait(300); await free(); const moved = await snap(); ok(moved.at === '4,5', 'he walked'); await sel('rio'); await wait(400); await tap('#btnTwo'); await wait(500); await ev(() => window.__capsule.aimTap(4, 4)); await wait(300); await tap('#btnAbility'); await wait(300); await free(); ok((await snap()).watch, 'watches');
await tap('#btnUndo'); await wait(300); ok(same(await snap(), moved), 'first the line'); await tap('#btnUndo'); await wait(300); ok(same(await snap(), start), 'then the walk');
// a blow can't be taken back
await ev(() => { const c = window.__capsule, f = c.state.units.find((u) => u.id === window.__foe); Object.assign(f, { x: 4, z: 3, hp: 400, maxHp: 400 }); c.syncViews(); c.timing.aim = 'green'; }); await sel('rio'); await ev(() => window.__capsule.attack(window.__capsule.state.units.find((u) => u.type === 'rio' && u.team === 'player').id, window.__foe)); await free(); ok((await box()).off, 'an attack still can\'t be undone');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
