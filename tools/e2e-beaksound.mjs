// v2.190 test: London Beak's sounds. Each one plays at its moment (warning, his line, the card falling apart, the hat, Red Arc),
// the lettering follows his line, a skip silences it, and Voices off means none of them. Prints how loud everything is.
// Usage: node tools/e2e-beaksound.mjs W H tag   (URL env = the live site, without a query; ONLY=voice | rest = measure just that half,
//        MOVIE=1 = instead: the clip in Sera's boss fight, once per fight, again after a loss, SKIP)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
import fs from 'fs'; fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html', only = process.env.ONLY || '';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
await page.addInitScript(() => {
  window.__clips = []; window.__rms = [];
  const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop, con = AudioNode.prototype.connect, name = new WeakMap(), F = window.fetch, D = BaseAudioContext.prototype.decodeAudioData;
  const urls = new WeakMap(), ab = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () { const b = await ab.call(this); urls.set(b, this.url); return b; };
  BaseAudioContext.prototype.decodeAudioData = function (b, ok, bad) { const u = urls.get(b); return D.call(this, b, (x) => { name.set(x, u); ok && ok(x); }, bad); };
  AudioNode.prototype.connect = function (d, ...a) { if (d instanceof GainNode && name.get(this.buffer)) this.__vol = d.gain.value;
    if (d instanceof AudioDestinationNode && this instanceof GainNode && !window.__an) { const an = window.__an = this.context.createAnalyser(); an.fftSize = 2048; con.call(this, an); const q = new Float32Array(2048); setInterval(() => { an.getFloatTimeDomainData(q); window.__rms.push([performance.now(), Math.sqrt(q.reduce((s, x) => s + x * x, 0) / 2048)]); }, 45); }
    return con.call(this, d, ...a); };
  AudioBufferSourceNode.prototype.start = function (...a) { const u = name.get(this.buffer); if (u && /londonBeak/.test(u) && this.__vol > 0) { this.__rec = { f: u.split('_').pop().split('.')[0], vol: +this.__vol.toFixed(2), t: performance.now(), stop: 0 }; window.__clips.push(this.__rec); } return start.apply(this, a); };
  AudioBufferSourceNode.prototype.stop = function (...a) { if (this.__rec) this.__rec.stop = performance.now(); return stop.apply(this, a); };
});
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const idle = () => page.waitForFunction(() => !window.__capsule.busy && window.__capsule.state.turn === 'player', null, { timeout: 90000 });
const clips = () => ev(() => window.__clips.map((c) => ({ ...c })));
const loud = (a, b) => ev(([x, y]) => { const r = window.__rms.filter(([t]) => t >= x && t <= y).map((q) => q[1]); return r.length ? { avg: +(20 * Math.log10(Math.sqrt(r.reduce((s, v) => s + v * v, 0) / r.length) + 1e-6)).toFixed(1), top: +(20 * Math.log10(Math.max(...r) + 1e-6)).toFixed(1) } : null; }, [a, b]);
const ready = (o) => ev((q) => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'londonBeak'); Object.assign(u, q); u.hp = u.maxHp; c.syncViews(); c.select(u.id); }, o);

await page.goto(base + '?dev', { waitUntil: 'load' });
await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 });
await ev((o) => { const c = window.__capsule; c.settings.devUlt = false; if (o === 'voice') { c.settings.fxOn = false; c.settings.music = false; } if (o === 'rest') c.settings.voiceVol = 0.01; c.profile.setTeam(['londonBeak', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem']); localStorage.setItem('capsule.settings.v2.dev', JSON.stringify(c.settings)); }, only);
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__capsuleReady && window.__capsule && window.__capsule.spriteLoadsLeft() === 0, null, { timeout: 90000 });
console.log('settings', await ev(() => { const s = window.__capsule.settings; return [s.fxOn, s.music, s.voiceVol, s.quality].join(' '); }));
if (process.env.MOVIE) {
  const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(80); } return false; };
  const half = () => ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'beakBoss'); for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 900; s.goal.snares = []; b.hp = 150; window.__clips.length = 0; window.__capsule.endTurn(); });
  await ev(() => { document.querySelector('#segMode button[data-v=story]').click(); document.querySelector('#btnBeakFight').click(); });
  await until(() => window.__capsule.started && window.__capsule.match.fight === 'beak'); await idle(); await page.waitForTimeout(3000);
  await half(); ok(await until(() => !!document.querySelector('#svOv')), 'under half health: the clip'); const t = Date.now();
  const film = await until(() => { const v = document.querySelector('#svOv video'); return v && v.currentTime > 0.5; }, null, 6000); console.log(film ? 'it runs, ' + await ev(() => document.querySelector('#svOv video').src.slice(0, 5)) : 'NOTE this browser shows the still picture'); await page.waitForTimeout(500); await page.screenshot({ path: `${SCRATCH}/beaksound-${tag}-movie.png` });
  ok(await ev(() => { const r = document.querySelector('#svSkip').getBoundingClientRect(); return r.right <= innerWidth && r.top >= 0; }), 'SKIP is on screen'); ok(!(await ev(() => document.querySelector('#snapOv.show'))) && !(await clips()).length, 'no card and no extra roar with it');
  ok(await until(() => !document.querySelector('#svOv'), null, 9000), 'it ends by itself after ' + (Date.now() - t) + ' ms');
  await page.waitForTimeout(250); await page.screenshot({ path: `${SCRATCH}/beaksound-${tag}-after.png` });
  const b = () => ev(() => { const c = window.__capsule, u = c.state.units.find((x) => x.type === 'beakBoss'), v = c.views.get(u.id); return { zerk: u.zerk, form: v.ink && v.ink.form, state: v.ink && v.ink.state }; });
  console.log('back on the board', JSON.stringify(await b())); await idle(); ok((await b()).form === 'zerk' && !(await clips()).some((c) => c.f === 'roar'), 'berserk, still no second roar ' + JSON.stringify([await b(), await clips()]));
  await ev(() => window.__capsule.forceEnd('enemy')); await until(() => !document.getElementById('result').classList.contains('hidden')); await page.waitForTimeout(400); await page.click('#btnAgain');
  await until(() => window.__capsule.started && !window.__capsule.state.winner && document.getElementById('result').classList.contains('hidden')); await idle(); await page.waitForTimeout(3000);
  await half(); ok(await until(() => !!document.querySelector('#svOv')), 'lost and tried again: the clip is back'); await page.waitForTimeout(500); await page.click('#svSkip'); ok(await until(() => !document.querySelector('#svOv'), null, 1500), 'SKIP ends it'); await idle(); ok((await b()).form === 'zerk', 'and he is berserk');
  const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|Failed to load resource/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close(); process.exit();
}
await page.locator('#btnStart').scrollIntoViewIfNeeded(); await page.tap('#btnStart'); await idle(); await page.waitForTimeout(1500);
await ev(() => { const s = window.__capsule.state, b = s.units.find((u) => u.type === 'londonBeak'); for (const r of s.board) r.fill('Plains'); b.x = 3; b.z = 4; s.units.filter((u) => u.team === 'enemy' && !u.cmd).forEach((u, i) => { u.x = i < 2 ? 3 + i : 7 - i; u.z = i < 2 ? 3 : 0; u.frozen = { by: 'player' }; }); for (const u of s.units) if (u.team === 'enemy') u.frozen = { by: 'player' }; });

// one turn passes and his patience is gone: the warning
await ready({ fury: { n: 2, left: 0, saw: false } }); await ev(() => window.__capsule.endTurn());
await page.waitForFunction(() => window.__clips.some((c) => c.f === 'rattle'), null, { timeout: 40000 }).catch(() => {});
let q = await clips(); ok(q.length === 1 && q[0].f === 'rattle', 'warning turn: ' + JSON.stringify(q)); await idle(); await page.waitForTimeout(1500);
if (q[0]) console.log('  loud', await loud(q[0].t, q[0].t + 1300));

// SNAP: his line, the card falls apart, the hat
await ev(() => { window.__clips.length = 0; }); await ready({}); await page.tap('#btnSnap');
await page.waitForFunction(() => document.querySelector('#snapOv.show'), null, { timeout: 8000 }); const t0 = await ev(() => performance.now());
await page.waitForFunction(() => [...document.querySelectorAll('#snapOv .big i')].length && document.querySelector('#snapOv .big.on'), null, { timeout: 8000 });
await page.waitForTimeout(1500); await page.screenshot({ path: `${SCRATCH}/beaksound-${tag}-1.png` });
const at = await ev(() => { const l = document.querySelector('#snapOv .big'); return l ? [...l.querySelectorAll('.w')].map((e) => parseInt(e.querySelector('i').style.animationDelay) + +l.dataset.at) : null; }); console.log('words start at', at);
await page.waitForFunction(() => document.querySelector('#snapOv.broken'), null, { timeout: 8000 }); await page.waitForTimeout(400); await page.screenshot({ path: `${SCRATCH}/beaksound-${tag}-2.png` });
await idle(); q = await clips();
ok(q.map((c) => c.f).join() === 'snap,snarl,roar', 'the snap: ' + q.map((c) => c.f + ' at ' + Math.round(c.t - t0) + ' ms, vol ' + c.vol).join(' | '));
if (q.length === 3) for (const [c, d] of [[q[0], 3300], [q[1], 1200], [q[2], 2500]]) console.log('  ' + c.f, await loud(c.t, c.t + d));

// Red Arc: a short snarl with the swing
await page.waitForTimeout(1500); await ev(() => { window.__clips.length = 0; window.__capsule.state.ap = 6; }); await ready({ abilityUsed: false, acted: 0 });
await page.tap('#btnAbility'); await page.waitForTimeout(500); await ev(() => window.__capsule.aimTap(3, 3)); await page.waitForTimeout(300); await page.tap('#btnAbility'); await page.waitForTimeout(600); await idle();
q = await clips(); ok(q.length === 1 && q[0].f === 'snarl' && q[0].vol === 0.25, 'Red Arc: ' + JSON.stringify(q)); if (q[0]) console.log('  loud', await loud(q[0].t, q[0].t + 1200));

// skipping the card silences his line; Voices off = nothing at all
for (const off of [false, true]) {
  await ev((o) => { const c = window.__capsule, s = c.state; if (o) { c.settings.voiceOn = false; const b = document.querySelector('#setSound button[data-kind], #setSound button'); window.__b = !!b; } }, off);
  if (off) await ev(async () => { const a = [...performance.getEntriesByType('resource')].map((r) => r.name).find((n) => /src\/audio\.js/.test(n)); const m = await import(a); m.setLevels({ all: 1, fx: 1, voice: 0 }); });
  await ev(() => { window.__clips.length = 0; }); await ready({ zerk: 0, fury: { n: 3, left: 2, saw: false } }); await page.waitForTimeout(300); await page.tap('#btnSnap');
  await page.waitForFunction(() => document.querySelector('#snapOv.show .big.on'), null, { timeout: 8000 }); await page.waitForTimeout(700);
  await ev(() => document.querySelector('#snapOv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await page.waitForTimeout(400);
  q = await clips(); if (off) ok(!q.length, 'Voices off: silent ' + JSON.stringify(q)); else ok(q[0] && q[0].f === 'snap' && q[0].stop > 0 && !q.some((c) => c.f === 'snarl'), 'skipped: his line stops ' + JSON.stringify(q)); await idle();
}
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404|Failed to load resource/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
