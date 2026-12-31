// v2.253 voice lines: silent and hidden without recordings; with (fake, hummed) ones a picked character says hi, "What?" when
// pestered, screams when knocked out, crits shout, ⚙ Fight voices and the Voices slider switch them off.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-barks.mjs 390 844 portrait   (URL env without a query for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
import { LINE_IDS } from '../src/barks.js';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const HOME = process.env.URL || 'http://game.test/index.html';
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const wav = () => { const n = 22050 * 0.4 | 0, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(9000 * Math.sin(i / 12), 44 + i * 2); return b; };
const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
async function open(have) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(), logs = [], asked = []; watch(page, logs);
  if (!process.env.URL) await installRoutes(page, ROOT);
  await page.route('**/audio/voices/**', (r) => { const u = r.request().url(); if (u.includes('voices.json')) return have ? r.fulfill({ contentType: 'application/json', body: JSON.stringify(have) }) : r.fallback(); asked.push(u); r.fulfill({ contentType: 'audio/wav', body: wav() }); });
  await page.goto(HOME + '?dev', { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady);
  await page.evaluate(() => { const c = window.__capsule; c.profile.setCommander('cleo'); c.profile.setTeam(['kira', 'bram', 'talia', 'flameDragon']); c.settings.map = 'khemet'; c.settings.squad = 5; });
  await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForFunction(() => window.__capsule.state.turn === 'player' && !document.querySelector('#menu:not(.hidden)')); await page.waitForTimeout(2500);
  return { page, logs, asked, ev: (f, a) => page.evaluate(f, a), errs: () => logs.filter((l) => /pageerror/.test(l)) };
}
if (!process.env.HAS) {   // HAS=1 once real recordings are in
  const { page, ev, asked, errs } = await open(null);
  ok(await ev(() => { const c = window.__capsule, u = c.state.units.find((o) => o.type === 'kira'); c.select(u.id); return !c.voices.any && !c.bark(u.id, 'crit', 2); }), 'no recordings: silent');
  ok(!asked.length && !errs().length, 'nothing asked for, no errors ' + errs());
  await page.tap('#btnGear'); ok(!(await page.isVisible('#setVoices')), 'no switch for something nobody can hear'); await page.context().close();
}
const { page, ev, asked, logs, errs } = await open({ everyone: Object.fromEntries(LINE_IDS.map((l) => [l, [0.4, 0.4]])) });
const heard = () => ev(() => window.__capsule.voices.log.map((l) => l.line)), last = async () => (await heard()).slice(-1)[0];
const quiet = () => ev(() => window.__capsule.chat().stop()).then(() => page.waitForTimeout(900));
ok(asked.length === LINE_IDS.length * 2, 'the fight fetched its lines ahead (' + asked.length + ')');
const U = await ev(() => Object.fromEntries(window.__capsule.state.units.map((u) => [u.team[0] + '_' + u.type, u.id])));
const pick = async (id) => { await ev((id) => window.__capsule.select(id), id); };
await quiet(); await pick(U.p_kira); ok(await last() === 'hi', 'picked for the first time: hi');
for (let i = 0; i < 3; i++) { await page.waitForTimeout(750); await pick(U.p_kira); } ok(await last() === 'what', 'pestered: what');
await quiet(); let n = (await heard()).length; await pick(U.p_flameDragon); ok((await heard()).length === n, 'the dragon does not talk');
await quiet(); ok(await ev((id) => window.__capsule.bark(id, 'crit', 2), U.p_bram) && await last() === 'crit', 'the crit hook speaks');
await quiet();   // a real knock-out by a real attack
await ev(() => { const c = window.__capsule, s = c.state, a = s.units.find((u) => u.team === 'player' && u.type === 'bram'), d = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'boneSoldier'); a.x = 4; a.z = 4; d.x = 4; d.z = 5; d.hp = 1; s.board[4][4] = s.board[5][4] = 'Plains'; c.attack(a.id, d.id); });
await page.waitForFunction(() => window.__capsule.voices.log.some((l) => l.line === 'ahhh'), null, { timeout: 15000 }).catch(() => {}); ok((await heard()).includes('ahhh'), 'knocked out: ahhh (' + (await heard()).join(' ') + ')');
await page.waitForTimeout(2500);
await page.tap('#btnGear'); await page.locator('#setVoices').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SCRATCH}/barks-${tag}.png` });
await page.tap('#setVoices'); ok(!(await ev((id) => window.__capsule.bark(id, 'crit', 2), U.p_bram)), 'switched off: silent'); await page.tap('#setVoices');
ok(await ev((id) => window.__capsule.bark(id, 'crit', 2), U.p_bram), 'and on again');
ok(!errs().length, 'no errors ' + errs());
await browser.close();
