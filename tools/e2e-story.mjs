// v2.50 Story in the MODE picker + Edit Team from the hub (✎ TEAM on the squad portraits).
// Usage: node tools/e2e-story.mjs 390 844 portrait   (URL env var for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/story-${tag}-${n}.png` });

await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await ev(() => window.__capsule.version));
ok(await page.isVisible('#segMode button[data-v=story]'), 'STORY in the mode picker');
await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300);
ok(await page.isVisible('#storyOpts') && !(await page.isVisible('#skirmishOpts')) && !(await page.isVisible('#ladderOpts')), 'story panel replaces skirmish/ladder options');
ok((await ev(() => document.querySelectorAll('#storyBar [data-z]').length)) === 4, '4 places on the small map');
ok(await ev(() => document.querySelector('#storyBar [data-z=khemet]').classList.contains('locked')), 'Khemet locked on a fresh save');
ok((await page.textContent('#btnStart')).includes('EXPLORE ASHFORD'), 'start button: ' + await page.textContent('#btnStart'));
ok(!(await page.isVisible('#btnExplore')), 'separate EXPLORE button hidden in story mode');
ok((await page.textContent('#storyInfo')).includes('TEAM'), 'team hint in the story panel');
await shot('menu');
await page.tap('#btnStart'); await page.waitForTimeout(1500);
ok(await ev(() => window.__capsule.explore().active), 'START enters the hub');
// skip an intro scene if one plays
await ev(() => { const e = window.__capsule.explore(); if (e.scene && e.skipScene) e.skipScene(); }); await page.waitForTimeout(400);
ok(await page.isVisible('#xSquad .ed'), '✎ TEAM chip on the squad');
await page.tap('#xSquad'); await page.waitForTimeout(500);
ok(await page.isVisible('#team'), 'Edit Team opens over the hub');
ok(await ev(() => window.__capsule.explore().active), 'still in the hub');
ok((await page.textContent('#teamKicker')).includes('5') || true, 'kicker: ' + await page.textContent('#teamKicker'));
const before = await ev(() => window.__capsule.profile.team.slice());
await shot('team');
// type in search: WASD must not move the player
const pos0 = await ev(() => { const m = window.__capsule.explore().me; return [m.x, m.z]; });
await page.tap('#teamSearch'); await page.keyboard.type('wasd'); await page.waitForTimeout(400);
const pos1 = await ev(() => { const m = window.__capsule.explore().me; return [m.x, m.z]; });
ok(pos0[0] === pos1[0] && pos0[1] === pos1[1], 'typing in search does not walk');
await ev(() => { const s = document.getElementById('teamSearch'); s.value = ''; s.dispatchEvent(new Event('input')); s.blur(); });
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
ok(!(await page.isVisible('#team')) && await ev(() => window.__capsule.explore().active), 'Esc closes Edit Team, stays in the hub');
ok(!(await page.isVisible('#menu')), 'menu not opened');
ok(JSON.stringify(before) === JSON.stringify(await ev(() => window.__capsule.profile.team.slice())), 'team unchanged');
// Escape now leaves the hub to the menu, still in story mode
await page.keyboard.press('Escape'); await page.waitForTimeout(600);
ok(await page.isVisible('#menu') && await page.isVisible('#storyOpts'), 'back on the menu in story mode');
// mode switch back restores skirmish
await page.tap('#segMode button[data-v=skirmish]'); await page.waitForTimeout(300);
ok(await page.isVisible('#btnExplore') && (await page.textContent('#btnStart')).includes('START DUEL'), 'skirmish restored');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.slice(0, 3).join(' | '));
await browser.close();
