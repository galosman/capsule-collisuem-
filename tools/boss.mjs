import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const b = await launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await c.addInitScript(() => { try { localStorage.setItem('capsule.profile.v1', JSON.stringify({ wins: 5, collection: { vitality: 2, sharpened: 2, bulwark: 2 }, deck: ['vitality','sharpened','bulwark'], ladder: { cleared: 4 } })); localStorage.setItem('capsule.settings.v2', JSON.stringify({ mode: 'ladder', stage: 4 })); } catch (e) {} });
const pg = await c.newPage(); const logs = []; watch(pg, logs);
await installRoutes(pg, ROOT);
await pg.goto('http://game.test/index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1200);
await pg.tap('#btnStart'); await pg.waitForTimeout(3000);
await pg.tap('#btnEnd'); await pg.waitForTimeout(300); await pg.tap('#btnEnd');
const seen = new Set();
for (let i = 0; i < 40; i++) {
  const r = await pg.evaluate(() => ({ turn: window.__capsule.state.turn, ap: window.__capsule.state.ap, dots: document.querySelectorAll('#apDots i').length, txt: document.getElementById('apNum').textContent }));
  seen.add(JSON.stringify(r));
  if (r.turn === 'enemy' && !seen.has('shot')) { seen.add('shot'); await pg.screenshot({ path: SCRATCH + '/v22-boss-enemy.png' }); }
  await pg.waitForTimeout(500);
}
console.log([...seen].join('\n'));
console.log('errors:', logs.filter(l => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)).join('\n') || 'none');
await b.close();
