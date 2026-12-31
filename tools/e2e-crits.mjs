// v2.254 crits: camera punch-in, crit streaks (ULT charge, one tile back). The dice are fixed, so every hit crits.
// Usage: SCRATCH=/tmp/x node tools/e2e-crits.mjs 390 844 tag   (FILM=1 = pictures of the blow step by step, URL env without a query for the live site, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (process.env.FILM) await page.clock.install(); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), click = (s) => ev((q) => document.querySelector(q).click(), s);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev' + (process.env.ART ? '&art=' + process.env.ART : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(800);
console.log('version', await ev(() => document.querySelector('meta[name=game-version]').content));
await ev(() => window.__capsule.profile.setTeam(['shadowFiend', 'kaelYoung', 'bountyHunter', 'ironKnight', 'seaSerpent']));
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await until(() => window.__capsule.started); await wait(3500);
// An enemy with plenty of health next to them, a free tile behind.
const face = (type) => ev((ty) => {
  const c = window.__capsule, s = c.state, a = s.units.find((u) => u.team === 'player' && u.type === ty), d = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol' && u.alive && !u.cmd && !['ironKnight', 'enforcer'].includes(u.type)), n = s.board.length;
  const free = (x, z) => s.board[z] && ['Plains', 'Forest'].includes(s.board[z][x]) && !s.units.some((u) => u.alive && u !== d && u.x === x && u.z === z);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) if (!window.__at && free(x, z) && free(x + dx, z + dz) && free(x + 2 * dx, z + 2 * dz) && Math.abs(x - n / 2) < 3 && Math.abs(z - n / 2) < 3) window.__at = [x, z, dx, dz];
  const [x, z, dx, dz] = window.__at; window.__at = null; const T = 1.35, put = (u, X, Z) => { const v = c.views.get(u.id).root.position; v.set(v.x + (X - u.x) * T, v.y, v.z + (Z - u.z) * T); u.x = X; u.z = Z; };
  put(a, x, z); put(d, x + dx, z + dz); d.hp = d.maxHp = 300; d.status = {}; s.ap = 6; c.select(a.id); return { a: a.id, d: d.id, to: [x + 2 * dx, z + 2 * dz] };
}, type);
for (const [type, n] of [['shadowFiend', 2], ['kaelYoung', 3]]) {
  const f = await face(type); await wait(1200);
  for (let i = 0; i < 4 && !await ev((q) => document.querySelector('#preview').textContent.includes(q + ' HIT') && !document.querySelector('#btnAttack').disabled, n === 2 ? 'DOUBLE' : 'TRIPLE'); i++) { await ev((k) => window.__capsule.select(k), f.a); await wait(800); const p = await ev((k) => { const u = window.__capsule.state.units.find((x) => x.id === k); return window.__capsule.screenOf(u.x, u.z); }, f.d); await page.touchscreen.tap(p.x, p.y); await wait(700); }
  console.log(await page.textContent('#preview')); const foes = () => ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy').reduce((n, u) => n + u.hp, 0)), hp0 = await foes(), m0 = await ev(() => window.__capsule.state.ult.player.meter);
  await ev(() => { const c = window.__capsule, r = Math.random; window.__top = []; window.__barks = 0; Math.random = () => 0.001; document.querySelector('#btnAttack').click(); Math.random = r; const id = setInterval(() => { const k = c.crits.on; if (k && window.__top[window.__top.length - 1] !== k) window.__top.push(k); if (!c.busy) clearInterval(id); }, 8); });
  if (process.env.FILM) { await page.clock.pauseAt(await ev(() => Date.now() + 200)); for (let i = 0; i < +process.env.FILM; i++) { await page.clock.runFor(60); await page.screenshot({ path: `${SCRATCH}/cr-${tag}-${type}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 }); } await page.clock.resume(); }
  ok(await until(() => !window.__capsule.busy), type + ': the attack plays through');
  const r = await ev((k) => { const c = window.__capsule, d = c.state.units.find((u) => u.id === k), p = c.views.get(k).root.position, q = c.views.get(k); return { x: d.x, z: d.z, meter: c.state.ult.player.meter, hp: d.hp, top: window.__top, row: JSON.stringify(c.logRows()).slice(-400), p: [p.x, p.z] }; }, f.d);
  ok(r.x === f.to[0] && r.z === f.to[1], 'thrown one tile back'); const lost = hp0 - await foes(), extra = r.meter - m0 - lost * 0.3; ok(Math.abs(extra - 3 * n) < 0.05, 'ULT +' + 3 * n + ' (got ' + extra.toFixed(2) + ', the hits took ' + lost + ')');   // all of them: some commanders share a hit ok(r.top.length >= 1 && r.top[r.top.length - 1] === 'CRIT ×' + n, 'punch-ins ' + r.top.join(', ')); ok(r.row.includes('knocked back') && r.row.includes('ULT +' + 3 * n), 'the log says so');
  const drawn = await ev((k) => { const c = window.__capsule, d = c.state.units.find((u) => u.id === k), a = c.views.get(k).root.position, o = c.state.units.find((u) => u.alive && u.id !== k), b = c.views.get(o.id).root.position; return [(a.x - b.x) / 1.35 - (d.x - o.x), (a.z - b.z) / 1.35 - (d.z - o.z)]; }, f.d); ok(Math.hypot(...drawn) < 0.6, 'drawn where they stand ' + drawn.map((q) => q.toFixed(2)));
}
const bad = logs.filter((l) => /error/i.test(String(l)) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | ')); await browser.close();
