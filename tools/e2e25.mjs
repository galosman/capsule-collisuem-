// v2.5 test: Edit Team screen (10 monsters with stats + portraits), pick 5, team spawns in the next fight.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
ok((await page.textContent('#teamSum')).includes('Flame Dragon'), 'menu shows the default team');
await page.tap('#btnTeam'); await page.waitForTimeout(500);
ok(await ev(() => document.querySelectorAll('#teamRoster .mtile').length) === 28, '28 units listed (12 monsters + 4 humans + Rimeback + 4 devotees + 5 orphans + young Kael + London Beak)');
ok(await ev(() => document.querySelectorAll('#teamSlots .tslot.full').length) === 5, '5 fighters in battle');
// portraits: data URLs with real (non-transparent) pixels
const pics = await ev(async () => {
  const out = [];
  for (const img of document.querySelectorAll('#teamRoster .pic')) {
    await img.decode().catch(() => {});
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 64, 64);
    const d = g.getImageData(0, 0, 64, 64).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++;
    out.push(n);
  }
  return out;
});
const art = await ev(() => [...document.querySelectorAll('#teamRoster .pic.art')].map((i) => i.getAttribute('src')));
ok(art.length === 24 && art.some((a) => a.includes('portraits/valkyrie')), 'hand-made portraits in Edit Team (' + art.length + ')');
ok(pics.length === 28 && pics.every((n) => n > 300), 'every portrait has a visible monster (' + pics.join(',') + ')');
ok((await page.textContent('#teamRoster')).includes('Phase Step') && (await page.textContent('#teamRoster')).includes('ATK'), 'stats and moves shown');
await page.screenshot({ path: `${SCRATCH}/v25-${tag}-team.png` });
// full team: adding a 6th is refused
await page.tap('#teamRoster .mtile:nth-child(6)'); await page.waitForTimeout(150);
ok((await page.textContent('#teamInfo')).includes('full'), 'cannot add a 6th');
// bench 2 originals, add Valkyrie + Briarbow
await page.tap('#teamSlots .tslot:nth-child(1)'); await page.waitForTimeout(100);
ok((await page.textContent('#btnTeamDone')) === 'FILL 1 MORE', 'done asks for 1 more');
await page.tap('#btnTeamDone'); await page.waitForTimeout(100);
ok(!(await ev(() => document.getElementById('team').classList.contains('hidden'))), 'cannot close with 4');
await page.tap('#teamSlots .tslot:nth-child(1)'); await page.waitForTimeout(100);
await page.tap('#teamRoster .mtile:nth-child(6)'); await page.waitForTimeout(100);
await page.tap('#teamRoster .mtile:nth-child(10)'); await page.waitForTimeout(100);
await page.evaluate(() => document.querySelector('#team .sheet').scrollTop = 0);
await page.screenshot({ path: `${SCRATCH}/v25-${tag}-team-picked.png` });
ok(await ev(() => !!document.querySelector('#teamSlots img.art[src*="portraits/valkyrie"]')), 'Valkyrie portrait in her team slot');
await page.tap('#btnTeamDone'); await page.waitForTimeout(300);
ok(await ev(() => document.getElementById('team').classList.contains('hidden')), 'team screen closes');
const saved = await ev(() => window.__capsule.profile.team);
ok(JSON.stringify(saved) === JSON.stringify(['seaSerpent','shadowFiend','forestGolem','valkyrie','briarbow']), 'saved team ' + saved);
ok((await page.textContent('#teamSum')).includes('Valkyrie'), 'menu summary updated');
await page.tap('#btnStart'); await page.waitForTimeout(2800);
const types = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player').map((u) => u.type));
ok(JSON.stringify(types) === JSON.stringify(['symbol', ...saved]), 'fight uses the new team');
ok(await ev(() => window.__capsule.views.has('player-valkyrie') && window.__capsule.views.has('player-briarbow')), 'new monsters rendered');
// a new monster's purple move works in the real game
await ev(() => window.__capsule.select('player-valkyrie')); await page.waitForTimeout(400);
await page.screenshot({ path: `${SCRATCH}/v25-${tag}-fight.png` });
ok((await ev(() => document.getElementById('cPic').src)).startsWith('data:image/png'), 'in-fight unit card keeps the 3D snapshot');
await page.tap('#card'); await page.waitForTimeout(500);
const mon = await ev(async () => { const i = document.querySelector('#pfBody .pfMon'); await i.decode().catch(() => {}); return { src: i.getAttribute('src'), w: i.naturalWidth }; });
ok(mon.src.includes('portraits/valkyrie') && mon.w === 512, 'monster card shows the Valkyrie portrait (' + mon.w + 'px)');
await page.screenshot({ path: `${SCRATCH}/v25-${tag}-valk-card.png` });
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);
// persists after reload
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1000);
ok(JSON.stringify(await ev(() => window.__capsule.profile.team)) === JSON.stringify(saved), 'team survives a reload');
const errs = logs.filter((l) => /error/i.test(l));
ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
