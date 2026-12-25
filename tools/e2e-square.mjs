// v2.136 The Square: a brand new player starts the story here, plays the prologue and walks on into Slum Sector 3.
// Usage: node tools/e2e-square.mjs 390 844 portrait   (URL env without a query for the live site, PART=new|old|hub, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART || 'new';
const URL = (process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : '');
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true, newGame: true }); page.on("pageerror", (e) => { if (!logs.st) { logs.st = 1; console.log(e.stack); } });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/square-${tag}-${n}.png` });
const until = async (f, a, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(150); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const lines = async (n) => { const out = []; for (let i = 0; i < n; i++) { await ev(() => window.__capsule.explore().advance()); await wait(120); out.push(await ev(() => [document.getElementById('xName').textContent, document.getElementById('xText').textContent].join(': '))); await ev(() => window.__capsule.explore().advance()); await wait(200); } return out; };
const goTo = (x, z) => ev(([a, b]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = a; e.me.z = b; }, [x, z]);
const near = async (x, z, label) => { await goTo(x, z); const t = await until((l) => { const b = document.getElementById('xAct'); return !b.classList.contains('hidden') && b.textContent.includes(l); }, label, 6000); ok(t, label + ' button: ' + (await page.textContent('#xAct')).trim()); };
const calls = () => ev(() => window.__capsule.explore().renderInfo());

// Every sound that starts and stops, to check that the piano never stops at the cut.
await page.addInitScript(() => { window.__songs = []; const P = AudioBufferSourceNode.prototype, a = P.start, z = P.stop; P.start = function (...q) { if (this.loop && this.buffer.duration > 30) window.__songs.push({ on: true, t: performance.now() }); return a.apply(this, q); }; P.stop = function (...q) { if (this.loop && this.buffer && this.buffer.duration > 30) window.__songs.push({ on: false, t: performance.now() }); return z.apply(this, q); }; });
await page.goto(URL, { waitUntil: 'load' });
if (PART !== 'new') { await ev(() => localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 70, caches: ['ash-c1'], cleared: ['ash-ember'], pos: { ashford: { x: 13.5, z: 9 } }, where: 'ashford' }))); await page.reload({ waitUntil: 'load' }); }
ok(await until(() => !!window.__capsule, null, 60000), 'game loads, version ' + await ev(() => document.querySelector('meta[name=game-version]').content)); await wait(800);

if (PART === 'new') {
  ok(/START THE STORY/.test(await page.textContent('#btnExplore')), 'explore button of a new game: ' + await page.textContent('#btnExplore'));
  await click('#segMode button[data-v=story]'); await wait(400); ok(await page.textContent('#btnStart') === 'START THE STORY', 'start button in Story mode'); await shot('menu');
  ok(await ev(() => window.__capsule.travel.look('ashford') === 'locked' && window.__capsule.travel.look('square') === 'open'), 'travel map: the Square is open, Ashford is locked');
  await click('#btnStart'); await wait(500); ok(await ev(() => document.querySelectorAll('#cgOv .cgO button').length === 1), 'one prologue on the first screen'); await shot('first');
  await ev(() => { document.getElementById('cgName').value = 'Ro'; document.querySelector('#cgOv [data-p="0"]').click(); }); await click('#cgGo');
  ok(await scene('sera-arrive'), 'the story opens in front of the two homes'); await wait(2500); await shot('scene1'); await lines(1); await wait(2200); await shot('scene2'); await lines(2);
  ok(await until(() => !window.__capsule.explore().scene), 'free to walk'); await wait(1500); await shot('start'); console.log('INFO draw calls', JSON.stringify(await calls()));
  ok((await page.textContent('#xGoal')).includes('Lucien'), 'goal: ' + (await page.textContent('#xGoal')).trim());
  await near(3.4, 21.5, 'LOCKED'); await click('#xAct'); await wait(300); ok(/Finish the prologue/.test(await page.textContent('#xToast')), 'the way out is shut: ' + await page.textContent('#xToast')); await shot('gate');
  await near(8.6, 7.3, 'TALK'); await click('#xAct'); ok(await scene('sera-lucien'), 'Lucien talks'); await wait(900);
  const said = await lines(7); ok(said.includes('LUCIEN: From crafting hand paint to Seraphina the great… wow.'), 'her line: ' + said[2]); await wait(1200); await shot('party');
  if (process.env.ART !== 'classic') { await goTo(12.5, 9.5); const legs = await until(() => ['seraphinaYoung', 'lucien'].some((id) => { const p = window.__capsule.explore().pose(id); return /^walk/.test(p); }), null, 5000); ok(legs, 'the two friends walk along on their drawn legs'); await shot('walk'); }
  // v2.143 the longer day: three colours, the studio, the gallery, the market walk (two of Justin's clips).
  for (const [x, z, id, n] of [[12.5, 10.7, 'sera-orange', 2], [28.5, 11.9, 'sera-blue', 3], [24.5, 9.7, 'sera-white', 3]]) { ok(/three colors/.test(await page.textContent('#xGoal')), (await page.textContent('#xGoal')).trim()); await near(x, z, 'TALK'); await shot(id); await click('#xAct'); ok(await scene(id), id); await wait(500); await lines(n); await until(() => !window.__capsule.explore().scene); await wait(300); }
  await near(8.5, 6.6, 'GO IN'); await shot('studio0'); await click('#xAct'); ok(await scene('sera-studio'), 'into the studio'); await lines(2);
  const film = async (n, name) => { for (let i = 0; i < n; i++) { ok(await until((k) => { const s = window.__capsule.stills(); return s && s.line === k; }, i, 15000), name + ': ' + await page.textContent('#ssSay')); if (!i) ok(await ev(() => { const v = document.querySelector('#ssPush .f.on video'); return v && v.videoWidth > 0 && v.currentTime > 0.3; }), 'the clip runs'); await wait(500); await shot(name + i); await ev(() => document.getElementById('ssOv').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); } ok(await ev(() => window.__capsule.musicTheme === 'exploreSquare'), 'the music of the Square plays on'); ok(await until(() => !window.__capsule.stills(), null, 9000), 'back in the Square'); };
  await film(4, 'studio'); await near(18.5, 6.8, 'TALK'); await wait(900); await shot('gallery'); await click('#xAct'); ok(await scene('sera-gallery'), 'the art collector'); await wait(500); await lines(5); await film(2, 'walk');
  await near(14.5, 11.9, 'TALK'); await wait(1200); await shot('news'); await click('#xAct'); ok(await scene('sera-news'), 'the newspaper'); await wait(700); await lines(6); await wait(800);
  await near(20.5, 18.2, 'ENGAGE'); await shot('toll'); await click('#xAct'); ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'square'), 'the first fight starts, no squad to pick'); await wait(3800); await shot('fight');
  ok(await ev(() => /TIP/.test(document.getElementById('hint').textContent)), 'tutorial tip: ' + (await page.textContent('#hint')).trim());
  if (process.env.ART !== 'classic') {   // v2.137 Justin's full drawings: each friend smacks a toll man, the blow lands on the drawing where it should
    ok(await until(() => window.__capsule.state.units.filter((u) => u.type === 'lucien' || u.type === 'seraphinaYoung').every((u) => { const b = window.__capsule.views.get(u.id).ink; return b && b.seq('attack') && b.seq('hit') && b.seq('ko') && b.has('walk'); })), 'both have their drawn moves');
    for (const type of ['seraphinaYoung', 'lucien']) {
      await until(() => !window.__capsule.busy);
      const r = await ev(async (t) => {
        const c = window.__capsule, u = c.state.units.find((q) => q.type === t), foe = c.state.units.find((q) => q.team === 'enemy' && q.type !== 'symbol' && q.hp > 0), at = (q) => { const v = c.views.get(q.id); v.root.position.copy(c.world(q.x, q.z)); };
        const free = (x, z) => c.state.board[z][x] === 'Plains' && !c.state.units.some((q) => q.hp > 0 && q.x === x && q.z === z);
        out: for (let z = 2; z < 7; z++) for (let x = 2; x < 7; x++) if (free(x, z) && free(x + 1, z)) { u.x = x; u.z = z; foe.x = x + 1; foe.z = z; break out; }
        at(u); at(foe); c.refresh(); const b = c.views.get(u.id).ink, hp = foe.hp; let go = true, seen = [], blow = -1;
        const D = c.views.get(foe.id); const watch = () => { if (b.state === 'attack') { seen.push(b.li); if (blow < 0 && D.flashing) blow = b.li; } if (go) requestAnimationFrame(watch); }; watch();
        c.select(u.id); await c.attack(u.id, foe.id); go = false; return { hp: hp - foe.hp, last: Math.max(...seen), drawings: new Set(seen).size, blow };
      }, type);
      ok(r.hp > 0 && r.last >= 8 && r.blow >= 6 && r.blow <= 10, type + ' smacks: ' + JSON.stringify(r)); await shot('smack-' + type);
    }
  }
  // v2.138 Justin's ending: at the start of your fifth turn they give up, throw paint and run. No result screen.
  await until(() => !window.__capsule.busy); await ev(() => { const s = window.__capsule.state; s.turnNumber = 4; if (s.turn === 'player') window.__capsule.endTurn(); });
  const yells = new Set(); page.on('response', (r) => { const m = /dad_yell_(\d)/.exec(r.url()); if (m) yells.add(m[1] + ':' + r.status()); });
  const says = (q) => until((t) => { const e = document.getElementById('hpSay'); return e && e.classList.contains('on') && e.textContent.includes(t); }, q, 40000);
  ok(await says('out of our tax bracket here'), 'turn 5: ' + await page.textContent('#hpSay')); await shot('bracket');
  ok(await says('Yeaaa'), 'Lucien agrees'); await shot('yeaaa');
  ok(await until(() => window.__capsule.logRows().some((r) => /throws paint/.test(r.text)), null, 30000), 'paint in their eyes'); await wait(300); await shot('blind');
  ok(await says('RUNN!'), 'and off: ' + await page.textContent('#hpSay')); await shot('paint'); await wait(700); await shot('run');
  ok(await scene('sera-bye'), 'in front of their homes, at dusk'); await until(() => !document.getElementById('hpOv'), null, 4000); ok(await ev(() => document.getElementById('result').classList.contains('hidden') && !document.body.classList.contains('holdEnd') && !document.getElementById('hpOv')), 'straight on, no result screen'); await wait(1500); await shot('bye'); await lines(5);
  // v2.139 Sera goes home
  ok(await scene('home-enter'), 'Sera at home'); ok(await ev(() => window.__capsule.explore().zone.id === 'seraHome'), 'another place'); await wait(1800); await shot('home1'); const hi = await lines(2); ok(hi.includes('SERAPHINA: Dad! Dad, you here?'), hi[1]);
  await wait(1300); await shot('home'); console.log('INFO home draw calls', JSON.stringify(await calls())); ok(/Look for Dad 0\/3/.test(await page.textContent('#xGoal')), 'goal: ' + (await page.textContent('#xGoal')).trim());
  if (process.env.ART !== 'classic') { await ev(() => { const e = window.__capsule.explore(); e.me.face = 0; }); }
  await near(4, 5.6, 'LOOK'); await click('#xAct'); ok(await scene('home-bottles'), 'the table'); await wait(900); await shot('table'); await lines(2);
  await until(() => !window.__capsule.explore().scene); await near(2.6, 6.5, 'LOOK'); await click('#xAct'); ok(await scene('home-easel'), 'her easel'); await lines(1); await until(() => !window.__capsule.explore().scene); await near(9.6, 6.8, 'KNOCK'); await shot('knock'); await click('#xAct'); ok(await scene('home-wall'), 'Lucien knocks back'); await lines(2); ok(await scene('home-noise'), 'something falls over'); await wait(1300); await shot('noise'); await lines(1);
  await until(() => !window.__capsule.explore().scene); await near(8.5, 5.7, 'OPEN'); await wait(900); await shot('door'); await click('#xAct'); ok(await scene('home-door'), 'the bathroom door'); await wait(900); await shot('dad1'); await lines(1);
  const still = (shotNo, line) => until(([a, b]) => { const s = window.__capsule.stills(); return s && s.shot === a && s.line >= b; }, [shotNo, line], 15000), tapStill = async () => { await wait(350); await ev(() => document.getElementById('ssOv').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); };
  ok(await still(0, 0), 'he turns round'); await wait(500); await shot('dad2'); await tapStill(); ok(await still(0, 1) && /Ahhh, leave me alone!/.test(await page.textContent('#ssSay')), await page.textContent('#ssSay')); await wait(400); await shot('dad3'); await tapStill();
  ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'dad'), 'the fight starts by itself'); await until(() => !window.__capsule.busy); await wait(3600); await shot('bath');
  const st = () => ev(() => { const s = window.__capsule.state, u = s.units[0]; return { round: s.turnNumber, turn: s.turn, dodged: s.goal.dodged || 0, tell: s.tell && s.tell.name, hint: document.getElementById('hint').textContent, chip: document.getElementById('goalChip').textContent, x: u.x, z: u.z, hp: u.hp / u.maxHp, ult: !!document.getElementById('ultBtn') && getComputedStyle(document.getElementById('ultBtn')).display !== 'none' && !document.getElementById('ultBtn').classList.contains('hidden') }; });
  let q = await st(); ok(q.tell === 'Wild Swing' && /GET OFF/.test(q.chip) && /Tap Seraphina/.test(q.hint) && !q.ult, 'round 1: ' + JSON.stringify(q));
  for (let r = 1; r < 3; r++) {
    await ev(() => window.__capsule.select(window.__capsule.state.units[0].id)); await wait(500); if (r === 1) { await shot('bath-sel'); ok(/purple/.test((await st()).hint) && await page.isDisabled('#btnAbility'), 'taught to dodge: ' + (await st()).hint + ' / ' + await page.textContent('#btnAbility')); }
    const to = await ev(async (n) => { const c = window.__capsule, s = c.state, u = s.units[0], hot = (x, z) => s.tell.tiles.some((t) => t.x === x && t.z === z), R = await import('./src/autoPlay.js'); for (let i = 0; i < 4 && hot(u.x, u.z); i++) { const a = R.autoAction(s); if (a.type !== 'move') break; await c.playAction(a, 'player'); } c.refresh(); return [u.x, u.z, hot(u.x, u.z)]; }, r);
    ok(!to[2], 'she got out of the way ' + JSON.stringify(to)); await wait(300); if (r === 1) await shot('bath-safe'); await ev(() => { window.__capsule.endTurn(); });
    ok(await says(r === 1 ? 'Dad, stop' : 'warning you'), 'she tells him: ' + await page.textContent('#hpSay')); await shot('warn' + r);
    ok(await until((n) => window.__capsule.state.turnNumber > n && window.__capsule.state.turn === 'player' && !window.__capsule.busy, r, 40000), 'round ' + (r + 1)); await wait(300);
  }
  await wait(1500); q = await st(); ok(q.dodged === 2 && !q.tell && q.hp === 1 && /Use Paint Splash/.test(q.hint) && /USE PAINT SPLASH/.test(q.chip), 'now her ability: ' + JSON.stringify(q));
  await ev(() => window.__capsule.select(window.__capsule.state.units[0].id)); await wait(600); await shot('bath-ready'); await click('#btnAbility'); await wait(700); await shot('bath-aim'); ok(/Tap Dad/.test((await st()).hint), (await st()).hint);
  await ev(() => { const c = window.__capsule, d = c.state.units[1]; c.aimTap(d.x, d.z); }); await wait(500); if (await ev(() => window.__capsule.aiming)) await ev(() => { const c = window.__capsule, d = c.state.units[1]; c.aimTap(d.x, d.z); });
  ok(await until(() => window.__capsule.logRows().some((r) => /goes down and stays down/.test(r.text)), null, 20000), 'the paint hits him'); await shot('ko1'); await wait(900); await shot('ko2'); await wait(1200); await shot('ko3'); ok(await until(() => /28, 44, 68/.test(document.body.style.background), null, 4000), 'the lamp is broken');
  { const y = [...yells].sort().join(' '); ok(y === '1:200 2:200 3:200', 'his three yells are loaded: ' + y); } ok(await says('…Dad?'), await page.textContent('#hpSay')); await shot('ko4');
  { const inked = process.env.ART !== 'classic', ink = (i, k) => until(([a, b]) => { const c = window.__capsule, v = c.views.get(c.state.units[a].id); return v && v.ink && v.ink.state === b; }, [i, k], 9000); if (inked) ok(await ink(1, 'down'), 'he lies there'); ok(await until(() => window.__capsule.knock.phase === 'walk', null, 9000), 'now you walk her over'); await wait(700);
    const gap = () => ev(() => { const [u, f] = window.__capsule.state.units; return Math.max(Math.abs(u.x - f.x), Math.abs(u.z - f.z)); }), g0 = await gap(); await shot('walk'); if (g0 > 1) ok(!(await page.$('#kpGo')) && /Walk over to Dad/.test(await page.textContent('#kpTip')), 'he lies ' + g0 + ' tiles away, no button yet');
    if (inked) ok(await ink(0, 'sad'), 'she stands there sad');
    const at = await ev(() => { const c = window.__capsule, f = c.state.units[1]; return c.screenOf(f.x, f.z); }); await page.mouse.click(at.x, at.y); if (inked && g0 > 1) { ok(await ink(0, 'sadwalk'), 'she walks over slowly'); await shot('sadwalk'); }
    ok(await until(() => { const b = document.getElementById('kpGo'); return b && b.textContent === 'SIT'; }, null, 12000) && await gap() === 1, 'SIT comes up next to him'); await wait(900); await shot('sit0'); await click('#kpGo'); if (inked) ok(await ink(0, 'sit'), 'she sits down next to him'); ok(await says('*sigh*'), 'she sighs'); await shot('sit');
    ok(await until(() => { const b = document.getElementById('kpGo'); return b && b.textContent === 'LIE DOWN'; }, null, 9000), 'LIE DOWN'); await wait(2500); await shot('sit2'); ok(await ev(() => window.__capsule.knock.phase === 'sit' && !window.__capsule.stills()), 'she stays as long as you like'); await click('#kpGo'); if (inked) ok(await ink(0, 'lie'), 'she drops to the floor'); await wait(350); await shot('drop'); }
  ok(await still(0, -1), 'the bathroom floor'); await wait(1300); await shot('floor'); ok(await still(0, 0) && /I'm sorry, Dad\./.test(await page.textContent('#ssSay')), await page.textContent('#ssSay')); await wait(300); await shot('sorry'); await tapStill();
  ok(await still(1, -1), 'straight to the tree'); ok(await ev(() => document.querySelectorAll('#ssPush .f.on').length === 1), 'one film at a time'); await wait(600); await shot('tree'); ok(await still(1, 0) && /north east isn't gonna wait/.test(await page.textContent('#ssSay')), await page.textContent('#ssSay')); await wait(400); await shot('tree2'); await tapStill(); ok(await still(1, 1), await page.textContent('#ssSay')); { const s = await ev(() => window.__songs.map((q) => q.on)); ok(s.length === 1 && s[0], 'one piano piece from the floor to the tree, no stop: ' + JSON.stringify(s)); } await tapStill();
  ok(await until(() => window.__songs.length === 2 && !window.__songs[1].on, null, 9000), 'and it fades out after the last picture');
  ok(await until(() => { const e = document.getElementById('wmOv'); return e && !e.classList.contains('load'); }), 'YOU ARE HERE'); await wait(600); await click('#wmOv'); await wait(700); await click('#wmOv');
  ok(await until(() => !!document.getElementById('cgDone')), 'prologue complete'); await wait(400); await shot('done'); await click('#cgGo');
}
if (PART === 'old') {
  ok(/THE PROLOGUE/.test(await page.textContent('#btnOrigins')) && await page.isVisible('#btnOrigins'), 'existing save: ' + await page.textContent('#btnOrigins'));
  ok(/EXPLORE ASHFORD/.test(await page.textContent('#btnExplore')), 'the slums stay open: ' + await page.textContent('#btnExplore'));
  await click('#btnOrigins'); await wait(400); ok(await ev(() => document.querySelector('#cgOv .cgO button.on').dataset.o === 'seraphina' && !document.querySelector('#cgOv [data-o=kael]').classList.contains('lock')), 'The Square is picked, the harbor is still there'); await shot('origins'); await click('#cgOv .pfX'); await wait(300);
  await click('#segMode button[data-v=story]'); await wait(300); await shot('story'); ok(await ev(() => ['square', 'ashford'].every((q) => window.__capsule.travel.look(q) !== 'locked')), 'both places open on the travel map');
  await click('#btnStart'); ok(await until(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'ashford'), 'Slum Sector 3 as before'); await wait(1200);
  ok(await ev(() => window.__capsule.explore().save.gold === 70), 'gold kept'); await near(31.4, 16.5, 'THE SQUARE'); await shot('steps'); await click('#xAct');
}
if (PART === 'hub') { await ev(() => { const e = JSON.parse(localStorage.getItem('capsule.explore.v1')); e.where = 'square'; localStorage.setItem('capsule.explore.v1', JSON.stringify(e)); }); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule, null, 60000); await wait(500); await click('#btnExplore'); }
ok(await until(() => { const e = window.__capsule.explore(); return e.active && e.zone.id === 'square' && !window.__capsule.mission; }), 'walking in The Square'); await wait(1800); await shot('hub');
if (PART === 'hub') for (const [n, x, z] of [['homes', 7, 7.6], ['gallery', 18, 7], ['market', 27, 8.6], ['plaza', 17, 16], ['walk', 17, 23], ['arch', 4, 21], ['east', 31, 20]]) { await goTo(x, z); await wait(1500); await shot('hub-' + n); console.log('INFO', n, JSON.stringify(await calls())); }
const gold = await ev(() => window.__capsule.explore().save.gold); await near(31.6, 4.4, 'OPEN CACHE'); await click('#xAct'); await wait(300); ok(await ev((g) => window.__capsule.explore().save.gold === g + 40, gold), 'a cache pays 40 gold');
await near(26.5, 16.8, 'TRADE'); await click('#xAct'); await wait(300); ok(await page.isVisible('#xShop'), 'the trader opens'); await click('#xShopDone'); await wait(200);
const spot = () => ev(() => { const n = window.__capsule.explore().zone.npcs.find((q) => q.id === 'sqBasket'); return [n.x, n.z]; }), a = await spot(); await goTo(7, 9); await wait(6000); const b = await spot(); ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.2, 'townspeople walk about');
await near(3.4, 21.5, 'SLUM SECTOR 3'); await click('#xAct'); ok(await until(() => window.__capsule.explore().zone.id === 'ashford'), 'through the archway to Slum Sector 3'); await wait(1500); await shot('slums');
ok(!logs.some((l) => /pageerror|\[error\]/.test(l)), 'no errors ' + logs.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 4).join(' | '));
await browser.close();
