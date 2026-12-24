// Picture of the Choose Commander screen + a check that every card shows the health the fight really uses. node tools/shot-commanders.mjs W H out.png   URL env for live
import path from 'path';
import { launch, installRoutes } from './lib.mjs';
import { COMMANDERS, COMMANDER_IDS } from '../src/commanders.js';
const [w = 390, h = 844, out = '/tmp/commanders.png'] = process.argv.slice(2);
const url = process.env.URL || 'http://game.test/index.html';
const b = await launch(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
if (!process.env.URL) await installRoutes(p, path.resolve(import.meta.dirname, '..'));
await p.goto(url); await p.waitForFunction(() => window.__capsule && window.__capsule.state);
await p.evaluate(() => document.getElementById('btnCommander').click()); await p.waitForTimeout(1200);
const got = await p.$$eval('.cmCard', (l) => Object.fromEntries(l.map((c) => [c.dataset.id, c.querySelector('.cmHp b').textContent])));
const ok = COMMANDER_IDS.every((id) => got[id] === COMMANDERS[id].hp + ' HP'); console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(got));
await p.screenshot({ path: out }); await b.close(); process.exit(ok ? 0 : 1);
