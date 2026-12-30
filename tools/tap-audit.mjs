// How often does a thumb hit what it was aimed at? For every piece of yours and every tile it can use: taps in the middle of
// the tile and a little off it, on several maps, in both battle cameras. Prints the share that lands and what got in the way.
// Usage: node tools/tap-audit.mjs [W H] [maps] [squad] [type,type..]   e.g. node tools/tap-audit.mjs 390 844 khemet,court14 6
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844)], maps = (process.argv[4] || 'classic,khemet,azurea').split(','), squad = Number(process.argv[5] || 5), team = process.argv[6] ? process.argv[6].split(',') : null;
const browser = await launch();
for (const map of maps) for (const cam of ['close', 'tac']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
  const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
  await installRoutes(page, ROOT);
  await page.addInitScript(([map, squad, cam, team]) => { if (!localStorage.getItem('capsule.settings.v2')) { localStorage.setItem('capsule.settings.v2', JSON.stringify({ map, squad, mode: 'skirmish', cam, camV: 2, quality: 'low' })); if (team) localStorage.setItem('capsule.profile.v1', JSON.stringify({ team })); } }, [map, squad, cam, team]);
  await page.goto('http://game.test/index.html'); const ev = (f, a) => page.evaluate(f, a);
  const settle = async () => { let a = null; for (let i = 0; i < 30; i++) { await page.waitForTimeout(150); const c = await ev(() => window.__capsule.cam), k = JSON.stringify([c.target, c.dist].flat().map((v) => +v.toFixed(2))); if (!c.go && k === a) return; a = k; } };
  await page.waitForTimeout(500); await ev(() => document.getElementById('btnStart').click()); await page.waitForTimeout(1200); await page.waitForFunction(() => !window.__capsule.busy, null, { timeout: 20000 });
  // bring the two sides together, so pieces stand in front of each other like in the middle of a fight
  await ev(() => { const c = window.__capsule, s = c.state, n = s.board.length, free = (x, z) => x >= 0 && z >= 0 && x < n && z < n && ['Plains', 'Forest', 'Ice'].includes(s.board[z][x]) && !s.units.some((u) => u.alive && u.x === x && u.z === z);
    const spots = []; for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if ((x * 2 + z) % 3 === 0 && free(x, z)) spots.push([x, z, Math.hypot(x - n / 2, z - n / 2)]); spots.sort((a, b) => a[2] - b[2]);
    for (const u of s.units) if (u.type === 'sphinxBull') { u.type = 'sphinxBullBig'; u.maxHp = u.hp = 140; }   // the tall one
    const us = s.units.filter((u) => u.alive && u.type !== 'symbol' && u.type !== 'enforcer'); us.forEach((u, i) => { const k = spots.splice(0, 1)[0]; if (k) { u.x = k[0]; u.z = k[1]; } }); c.syncViews(); c.refresh(); });
  await page.waitForTimeout(400);
  const T = { move: [0, 0, 0], attack: [0, 0, 0] }, why = {}; let shot = 0;
  for (const id of await ev(() => window.__capsule.state.units.filter((u) => u.alive && u.team === 'player').map((u) => u.id))) {
    await ev((id) => window.__capsule.select(id), id); await settle();
    if (shot++ === 1) await page.screenshot({ path: `${SCRATCH}/audit-${map}-${cam}.png` });
    for (const r of await ev(() => {
      const c = window.__capsule, s = c.state, me = c.selected, out = [];
      for (const [k, m] of c.overlayModes()) if (['move', 'special', 'attack'].includes(m)) {
        const [x, z] = k.split(',').map(Number), a = c.screenOf(x, z, 0.05), b = c.screenOf(x + 1, z, 0.05), d = c.screenOf(x, z + 1, 0.05);
        for (const [i, j] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
          const X = a.x + (b.x - a.x) * i + (d.x - a.x) * j, Y = a.y + (b.y - a.y) * i + (d.y - a.y) * j, e = document.elementFromPoint(X, Y);
          let no = null;
          if (!e || e.tagName !== 'CANVAS') no = 'HUD ' + (e ? (e.closest('[id]') || e).id : 'off screen');
          else { const p = c.pickAt(X, Y), u = p && p.unitId && s.units.find((q) => q.id === p.unitId), w = s.units.find((q) => q.alive && q.x === x && q.z === z);
            if (m === 'attack') { if (!(u ? u.team === 'enemy' && u === w : p && p.x === x && p.z === z)) no = u ? 'piece' : p ? 'tile' : 'nothing'; }
            else if (!(p && !u && p.x === x && p.z === z)) no = u ? (u.id === me ? 'own piece' : u.team === 'player' ? 'friend' : 'enemy') : p ? 'tile' : 'nothing'; }
          out.push([m === 'attack' ? 'attack' : 'move', i || j ? 1 : 0, no]);
        }
      }
      return out;
    })) { const t = T[r[0]]; if (!r[1]) { t[0]++; if (r[2]) t[1]++; } if (r[2]) { t[2]++; const k = r[0] + ': ' + r[2]; why[k] = (why[k] || 0) + 1; } }
  }
  const pc = (n, d) => (d ? Math.round(100 * n / d) + '%' : '-');
  console.log(`${map} ${cam}: move ${T.move[0]} tiles, middle lands ${pc(T.move[0] - T.move[1], T.move[0])}, with a sloppy thumb ${pc(5 * T.move[0] - T.move[2], 5 * T.move[0])} | attack ${T.attack[0]}, ${pc(T.attack[0] - T.attack[1], T.attack[0])} / ${pc(5 * T.attack[0] - T.attack[2], 5 * T.attack[0])}  ` + JSON.stringify(why));
  const bad = logs.filter((l) => l.includes('pageerror')); if (bad.length) console.log(bad.slice(0, 3)); await ctx.close();
}
await browser.close();
