// v2.228 Kael, Seraphina, Orphan Man, Cleo, Phattra on the squad: Edit Team tiles, LEADS, the free place when they take over, drawings, every skill and ULT by its button.
// node tools/e2e-heroes.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', classic = process.env.ART === 'classic'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/heroes-${tag}-${n}.png` });
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const free = () => until(() => !window.__capsule.busy, null, 40000), tap = async (x, z) => { const p = await ev(([a, b]) => window.__capsule.screenOf(a, b), [x, z]); await (w < 1000 ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(500); };
const txt = (s) => ev((q) => (document.querySelector(q) || {}).textContent || '', s);
await page.goto(BASE + (classic ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(600);   // a regular player, no ?dev
console.log('version', await ev(() => window.__capsule.version)); const H = ['kael', 'seraphina', 'orphan', 'cleo', 'phattra'];
ok(await ev((l) => l.every((t) => window.__capsule.profile.isUnlocked(t)), H), 'open to a regular player');
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.squad = 5; c.profile.setCommander('therma'); c.profile.setTeam(['kael', 'cleo', 'ironKnight']); });
// Edit Team: the tiles, then Kael takes over
await click('#btnTeam'); await wait(700); const tile = (n) => ev((q) => { const t = [...document.querySelectorAll('.mtile')].find((x) => x.querySelector('.nm').firstChild.textContent === q); t.scrollIntoView({ block: 'center' }); return { badge: t.querySelector('.badge').textContent, text: t.textContent }; }, n);
for (const n of ['Kael', 'Seraphina', 'Orphan Man', 'Cleo', 'Phattra', 'Therma, On Edge']) { const t = await tile(n); ok(/2 team slots/.test(t.text) && /★ ULT/.test(t.text) && t.badge === (/^Therma/.test(n) ? 'LEADS' : n === 'Kael' || n === 'Cleo' ? 'IN' : 'ADD'), n + ' has a tile: two slots, an ULT, ' + t.badge); }
await wait(500); await shot('team'); await page.keyboard.press('Escape'); await wait(300);
await click('#btnCommander'); await wait(400); ok(!(await ev(() => !!document.querySelector('#cmField'))), 'no FIGHTS FROM switch any more');
await click('.cmCard[data-id=kael]'); await wait(400); ok(/Kael leads now, so .+ take/.test(await txt('#cmSwap')), 'says who takes the place: ' + await txt('#cmSwap')); await ev(() => document.querySelector('#cmSwap').scrollIntoView({ block: 'center' })); await wait(200); await shot('swap');
await click('#cmDone'); await wait(300); await click('#btnTeam'); await wait(500); ok((await tile('Kael')).badge === 'LEADS', 'his tile says LEADS');
await ev(() => [...document.querySelectorAll('.mtile')].find((x) => x.querySelector('.nm').firstChild.textContent === 'Kael').click()); ok(/already leads/.test(await txt('#teamInfo')), await txt('#teamInfo')); await wait(200); await shot('leads'); await page.keyboard.press('Escape'); await wait(300);
await click('#btnCommander'); await wait(300); await click('.cmCard[data-id=therma]'); await click('#cmDone'); await wait(200); ok(await ev(() => window.__capsule.profile.team.includes('kael')), 'Kael is back on the squad once Therma leads');
// Therma, On Edge steps back while commander Therma leads
await ev(() => { const c = window.__capsule; c.profile.setCommander('cleo'); c.profile.setTeam(['thermaMoods', 'ironKnight', 'forestGolem', 'shadowFiend']); });
await click('#btnCommander'); await wait(300); await click('.cmCard[data-id=therma]'); await wait(300); ok(/Therma leads now, so .+ take/.test(await txt('#cmSwap')) && await ev(() => !window.__capsule.profile.team.includes('thermaMoods')), 'Therma: ' + await txt('#cmSwap'));
await click('#cmDone'); await click('#btnTeam'); await wait(500); ok((await tile('Therma, On Edge')).badge === 'LEADS', 'her tile says LEADS'); await wait(300); await shot('leads2'); await page.keyboard.press('Escape'); await wait(300);
// every skill + ULT in a fight
const KIT = { kael: { foe: [3, 3], skill: [3, 3], pre: /Baton Break/, ult: [3, 2], bar: /damage/ }, seraphina: { foe: [3, 3], skill: [3, 3], pre: /Clean Slate/, ult: [3, 2], bar: /damage/ }, phattra: { foe: [3, 2], skill: [3, 2], pre: /Life-Bind/, ult: [3, 2], bar: /Freezes/ }, orphan: { foe: [3, 2], skill: [4, 4], pre: /Shield Projection/, bar: /A shield/ }, cleo: { foe: [3, 2], skill: [4, 4], pre: /Royal Decree/, ult: [3, 3], bar: /Stronger|No skills/ } };
for (const t of H.filter((q) => !process.env.ONLY || process.env.ONLY.split(',').includes(q))) {   // ONLY=kael,cleo = just these
  const k = KIT[t]; await ev((q) => { const c = window.__capsule; if (c.started) c.quit(); c.profile.setTeam([q, 'ironKnight', 'forestGolem', 'shadowFiend']); }, t); await wait(400);
  await click('#btnStart'); await until(() => window.__capsule.started); await wait(2200);
  await ev(([q, foe]) => { const c = window.__capsule, s = c.state, by = (y, m = 'player') => s.units.find((u) => u.team === m && u.type === y); s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9;
    const at = { [q]: [3, 4], ironKnight: [4, 4], forestGolem: [5, 5], shadowFiend: [1, 5] }; for (const [y, [x, z]] of Object.entries(at)) Object.assign(by(y), { x, z });
    const e = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); e.forEach((u, i) => Object.assign(u, { x: 7 - i, z: 0 })); Object.assign(e[0], { x: foe[0], z: foe[1], hp: e[0].maxHp }); e[0].hype = { by: 'enemy', turns: 2 }; window.__f = e[0]; window.__u = by(q); c.syncViews(); c.refresh(); for (const v of c.views.values()) { const u = s.units.find((o) => o.id === v.id); v.root.position.copy(c.world ? c.world(u.x, u.z) : v.root.position); } }, [t, k.foe]);
  if (!classic) ok(await until(() => { const v = window.__capsule.views.get(window.__u.id); return v.ink && (window.__u.type === 'kael' || v.ink.has('attack'));   /* Kael has one drawing so far */ }, null, 60000), t + ': drawings are there');
  await ev(() => window.__capsule.select(window.__u.id)); await wait(1200); await shot(t + '-1stand');
  await click('#btnAbility'); await wait(900); await ev(([x, z]) => window.__capsule.aimTap(x, z), k.skill); await wait(400); ok(k.pre.test(await txt('#preview')), t + ': ' + (await txt('#preview')).slice(0, 110)); await shot(t + '-2aim');
  const b = await ev(() => ({ hp: window.__f.hp, ap: window.__capsule.state.ap })); await click('#btnAbility'); await wait(700); await shot(t + '-3skill'); await free();
  ok(await ev((q) => window.__capsule.state.ap < q.ap && (window.__f.hp < q.hp || window.__capsule.state.units.some((u) => u.team === 'player' && (u.hype || (u.status && u.status.aegis))) || !!(window.__f.status && window.__f.status.jam)), b), t + ': the skill works');
  await ev(() => { const s = window.__capsule.state; s.ult.player.meter += 500; window.__f.alive = true; window.__f.hp = window.__f.maxHp; window.__capsule.refresh(); }); await wait(200);
  await click('#ultBtn'); await wait(500); if (t === 'kael') await shot('ultlist'); await ev((id) => { const r = document.querySelector('#ultPanel .ultRow[data-key="' + id + '"]'); if (r) r.click(); }, await ev(() => window.__u.id)); await wait(700);
  if (k.ult) { if (t === 'kael') await tap(...k.ult); else await ev(() => document.querySelector('#ultPanel .aimPics button').click()); await wait(900); }
  ok(k.bar.test(await txt('#ultPanel')), t + ' ULT bar: ' + (await txt('#ultPanel')).slice(0, 160)); await shot(t + '-4ult');
  await ev(() => { const r = [...document.querySelectorAll('#ultPanel button')].find((q) => /^\s*USE/i.test(q.textContent)); if (r) r.click(); }); await wait(1500); await shot(t + '-5cut'); await wait(1300); await shot(t + '-6cast'); await free(); await wait(300);
  ok(await ev(() => !!window.__capsule.state.ult.player.spent[window.__u.id]), t + ': the ULT went off'); await shot(t + '-7after');
}
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
