// v2.33 test (e2e39): polish pass. ⚙ settings panel (sound moved inside, danger / path / impact toggles),
// danger zone tiles, move path preview (tap = preview, tap again = move), KO badge + board tag, hit flash +
// hit-stop, ULT cut-in with portrait, WebGL context loss + restore, audio context running after a tap.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL;
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { pathPreview: true });
if (!URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const waitIdle = async (ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy)) return true; await page.waitForTimeout(120); } return false; };
const P = () => ev(() => window.__capsule.polish());
const tapTile = async (x, z, y = 0.1) => { const p = await ev(([x, z, y]) => window.__capsule.screenOf(x, z, y), [x, z, y]); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(260); };
const tapUnit = (id) => ev((id) => { const u = window.__capsule.state.units.find((u) => u.id === id); return [u.x, u.z]; }, id).then(([x, z]) => tapTile(x, z, 0.6));
const put = (id, x, z) => ev(([id, x, z]) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(c.world(x, z)); c.refresh(); }, [id, x, z]);

await page.goto((URL || 'http://game.test/') + '');
await page.waitForFunction(() => window.__capsule && document.getElementById('ver'), null, { timeout: 30000 });
ok((await page.textContent('#ver')).includes('2.33.0'), 'version 2.33.0');
// classic map, normal skirmish
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.mode = 'skirmish'; });
await page.tap('#btnStart'); await page.waitForTimeout(1200);
ok(await ev(() => !!window.__capsule.started), 'fight started');
ok(await P().then((p) => p.audio === 'running'), 'audio context running after the first tap');

// settings panel
ok(await page.isVisible('#btnGear') && !(await page.isVisible('#setSound')), '⚙ in the top bar, sound sliders tucked away');
await page.tap('#btnGear'); await page.waitForTimeout(200);
ok(await page.isVisible('#setPanel') && await page.isVisible('#setSound'), 'panel opens with the sound sliders');
ok((await page.textContent('#setDanger')) === 'OFF' && (await page.textContent('#setPath')) === 'ON' && (await page.textContent('#setJuice')) === 'ON', 'defaults: danger off, path on, impact on');
await page.screenshot({ path: '/tmp/e2e39-panel-' + tag + '.png' });
await page.tap('#setDanger'); await page.waitForTimeout(200);
ok(await ev(() => window.__capsule.settings.danger === true), 'danger toggled on');
const dz = await ev(() => window.__capsule.overlayModes().filter(([, m]) => m === 'danger').length);
ok(dz > 0, 'danger tiles shown: ' + dz);
ok(await ev(() => JSON.parse(localStorage.getItem('capsule.settings.v2')).danger === true), 'setting saved');
await page.touchscreen.tap(w * 0.5, h * 0.72); await page.waitForTimeout(150);   // v2.47: the taller panel (Focus fade row) covers tile 3,3
ok(!(await page.isVisible('#setPanel')), 'tapping the board closes the panel');
await page.screenshot({ path: '/tmp/e2e39-danger-' + tag + '.png' });

// move path preview: first player unit that has blue tiles
let me = null, dest = null;
for (const id of await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player' && u.alive && u.type !== 'symbol').map((u) => u.id))) {
  await ev((id) => window.__capsule.select(id), id);
  const m = await ev(() => window.__capsule.overlayModes().filter(([, m]) => m === 'move').map(([k]) => k.split(',').map(Number)));
  if (m.length) { me = await ev((id) => { const u = window.__capsule.state.units.find((u) => u.id === id); return { id, x: u.x, z: u.z }; }, id); m.sort((a, b) => (b[0] - a[0]) + (a[1] - b[1])); dest = m[0]; break; }
}
ok(!!me, 'a unit with move tiles: ' + (me && me.id));
await tapTile(dest[0], dest[1]);
let p = await P();
ok(p.pend && p.pend.x === dest[0] && p.pend.z === dest[1] && p.dots > 2, 'first tap previews the path: ' + JSON.stringify(p.pend) + ' dots ' + p.dots);
ok(await ev(([id, x, z]) => { const u = window.__capsule.state.units.find((u) => u.id === id); return u.x === x && u.z === z; }, [me.id, me.x, me.z]), 'unit has not moved yet');
ok((await page.textContent('#hint')).includes('again to move'), 'hint asks for a second tap');
await page.screenshot({ path: '/tmp/e2e39-path-' + tag + '.png' });
await tapTile(dest[0], dest[1]); await waitIdle();
ok(await ev(([id, x, z]) => { const u = window.__capsule.state.units.find((u) => u.id === id); return u.x === x && u.z === z; }, [me.id, dest[0], dest[1]]), 'second tap moves there');
p = await P(); ok(!p.pend && p.dots === 0, 'path cleared after the move');

// KO preview + hit flash + hit-stop: weak enemy next to the dragon
const foe = await ev(() => window.__capsule.state.units.find((u) => u.team === 'enemy' && u.alive && u.type !== 'symbol' && !u.cmd).id);
const fx_ = dest[0] < 7 ? dest[0] + 1 : dest[0] - 1;
await put(foe, fx_, dest[1]);
await ev((id) => { const c = window.__capsule, u = c.state.units.find((u) => u.id === id); u.hp = 3; c.state.ap = 6; c.refresh(); }, foe);
await ev((id) => window.__capsule.select(id), me.id); await tapUnit(foe);
ok((await page.innerHTML('#preview')).includes('class="kob"'), 'preview shows the KO badge');
p = await P(); ok(p.ko && p.koTarget === foe, 'KO tag floats over the target');
await page.screenshot({ path: '/tmp/e2e39-ko-' + tag + '.png' });
await page.tap('#btnAttack');
let sawFlash = false, sawFreeze = false; const t0 = Date.now();
while (Date.now() - t0 < 2500) { const q = await P(); if (q.flashing) sawFlash = true; if (q.freezeUntil > 0) sawFreeze = true; if (sawFlash && sawFreeze) break; await page.waitForTimeout(20); }
await waitIdle();
ok(sawFlash, 'struck unit flashed white');
ok(sawFreeze, 'KO triggered a hit-stop');
ok(await ev((id) => !window.__capsule.state.units.find((u) => u.id === id).alive, foe), 'foe KO');

// ULT cut-in (Cleo, Sands of the Dead)
await ev(() => { const c = window.__capsule; c.state.ult.player.meter = 999; c.refresh(); });
const z = await ev(() => window.__capsule.state.units.find((u) => u.team === 'enemy' && u.alive && u.type !== 'symbol').z);
const ultP = ev((z) => window.__capsule.ult({ z }), z);
let cut = null; const t1 = Date.now();
while (Date.now() - t1 < 1500) { cut = await ev(() => { const c = document.getElementById('cutIn'); return c.classList.contains('show') ? { txt: c.textContent, img: (c.querySelector('img') || {}).src || '' } : null; }); if (cut) break; await page.waitForTimeout(30); }
ok(cut && /ULTIMATE/.test(cut.txt) && cut.img, 'ULT cut-in with portrait: ' + JSON.stringify(cut && { txt: cut.txt, img: cut.img.slice(-30) }));
if (cut) await page.screenshot({ path: '/tmp/e2e39-cutin-' + tag + '.png' });
await ultP; await waitIdle();
ok(await ev(() => !document.getElementById('cutIn').classList.contains('show')), 'cut-in gone after ~1 s');

// WebGL context loss + restore
await ev(() => { window.__lc = window.__capsule.renderer().getContext().getExtension('WEBGL_lose_context'); window.__lc.loseContext(); });
await page.waitForTimeout(400);
ok(await P().then((q) => q.glLost) && await page.isVisible('#glNote'), 'context lost: note shown, rendering paused');
await ev(() => window.__lc.restoreContext());
await page.waitForTimeout(1200);
ok(!(await P().then((q) => q.glLost)) && !(await page.isVisible('#glNote')), 'context restored: note hidden');
const calls = await ev(() => window.__capsule.renderInfo().calls);
ok(calls > 20, 'scene renders again (' + calls + ' draw calls)');
await page.screenshot({ path: '/tmp/e2e39-restored-' + tag + '.png' });
const errs = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/favicon|404/.test(l));
ok(!errs.length, 'no errors' + (errs.length ? ': ' + errs.slice(0, 4).join(' / ') : ''));
await browser.close();
