// v2.11 test (e2e31): the 3 Quota arenas. Picker buttons, board size, theme, obstacles drawn, ice slide,
// an enemy turn on each map, draw calls, no console errors. Screenshots per arena.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const waitIdle = async (ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy && window.__capsule.state.turn === 'player')) return true; await page.waitForTimeout(150); } return false; };
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
ok((await page.textContent('#ver')).includes('VERSION 2.1'), 'version marker shown');
const labels = await ev(() => [...document.querySelectorAll('#segMap button')].map((b) => b.textContent));
ok(['KHEMET', 'ASHFORD', 'AZUREA'].every((l) => labels.includes(l)), 'picker has the 3 new arenas: ' + labels.join(','));
await page.screenshot({ path: `${SCRATCH}/v31-${tag}-menu.png` });
const want = { khemet: [10, 'khemet', 'Lava'], ashford: [11, 'ashford', 'Ice'], azurea: [12, 'azurea', 'Void'] };
for (const [id, [n, theme, twist]] of Object.entries(want)) {
  if (await ev(() => window.__capsule.started)) { await ev(() => window.__capsule.quit()); await page.waitForTimeout(600); }
  await page.tap(`#segMap button[data-v="${id}"]`); await page.waitForTimeout(150);
  ok((await page.textContent('#mapNote')).length > 20, id + ' note: ' + (await page.textContent('#mapNote')).slice(0, 60));
  await page.tap('#btnStart'); await page.waitForTimeout(3000);
  const st = await ev(() => { const c = window.__capsule; return { n: c.state.board.length, arena: c.state.arena, key: c.arenaKey, bg: getComputedStyle(document.body).backgroundImage, flat: c.state.board.flat() }; });
  ok(st.n === n && st.arena === id && st.key === theme + '|' + n, `${id}: ${n}x${n} board, theme ${st.key}`);
  ok(st.flat.includes(twist) && st.flat.includes('Pillar') && st.flat.includes('Crate'), id + ' has its twist tiles and both obstacle heights');
  // every unit is on screen (camera fits the bigger board)
  const off = await ev(() => { const c = window.__capsule; return c.state.units.filter((u) => u.alive).map((u) => c.screenOf(u.x, u.z, 0.5)).filter((p) => p.x < 0 || p.y < 60 || p.x > innerWidth || p.y > innerHeight - 60).length; });
  ok(off === 0, id + ': all units on screen (' + off + ' off)');
  await page.waitForTimeout(500);
  const ri = await ev(() => window.__capsule.renderInfo());
  console.log('  render', id, JSON.stringify(ri));
  ok(ri.calls < 700, id + ' draw calls ' + ri.calls);
  await page.screenshot({ path: `${SCRATCH}/v31-${tag}-${id}.png` });
  // one enemy turn on this map
  await ev(() => window.__capsule.endTurn()); await page.waitForTimeout(500);
  ok(await waitIdle(), id + ': enemy turn finished, back to the player');
  await page.screenshot({ path: `${SCRATCH}/v31-${tag}-${id}-after.png` });
}
// ice slide in the browser: put the player Iron Knight (the Dragon flies, so it never slides) next to an ice tile on Ashford and move onto it
if (await ev(() => window.__capsule.started)) { await ev(() => window.__capsule.quit()); await page.waitForTimeout(600); }
await page.tap('#segMap button[data-v="ashford"]'); await page.tap('#btnStart'); await page.waitForTimeout(3000);
const slid = await ev(async () => {
  const c = window.__capsule, s = c.state, u = s.units.find((v) => v.id === 'player-ironKnight');
  s.board[5][3] = 'Ice'; s.board[5][2] = 'Plains'; s.board[5][4] = 'Plains';
  for (const v of s.units) if (v.alive && v !== u && v.x >= 1 && v.x <= 5 && v.z === 5) return 'blocked';
  u.x = 2; u.z = 5; c.views.get(u.id).root.position.copy(c.world(2, 5)); s.ap = 6;
  c.select(u.id); c.refresh();
  return c.overlayModes().map(([k]) => k);
});
ok(Array.isArray(slid) && slid.includes('4,5') && !slid.includes('3,5'), 'ice tile is not a stop; the tile behind it is offered: ' + JSON.stringify(slid).slice(0, 80));
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
