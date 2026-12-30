// v2.183 Rafi on the road to the northeast: arrival, the ring of bandits, the fight with Calming Voice, afterwards, meeting Therma.
// Usage: node tools/e2e-rafi.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/rafi-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url()); });
const ready = () => until(() => !!window.__capsule, null, 40000);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const read = async (re) => { for (let i = 0; i < 60 && !(await ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re)); i++) { await click('#xLine'); await wait(150); } return ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re); };

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-rafiRoad')), 'a regular player does not see it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-rafiRoad'), 'button: ' + await page.textContent('#btnChapter-rafiRoad'));
await ev(() => { for (const f of ['seen:bs-morning', 'seen:bs-claws', 'seen:bs-cart', 'seen:bs-tracks', 'seen:bs-near', 'seen:bs-found', 'won:petbeast', 'seen:bs-after', 'seen:bs-on']) window.__capsule.campaign.set('rafiRoad', f); });   // the beast before it: e2e-beast.mjs
await click('#btnChapter-rafiRoad'); ok(await scene('pr-arrive'), 'morning'); await wait(1800); await shot('arrive'); await skip(); await wait(1200); await shot('road'); console.log(await page.textContent('#xGoal'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
await ev(() => { const e = window.__capsule.explore(); e.me.x = 11; e.me.z = 9; }); await wait(900); await shot('ahead'); await ev(() => { const e = window.__capsule.explore(); e.me.x = 13.6; e.me.z = 8.5; });
ok(await scene('pr-ring'), 'four bandits and one calm man'); await wait(2200); await shot('ring'); await click('#xSkip'); ok(await until(() => !!document.querySelector('#xPick button')), 'the choice'); await wait(400); await shot('choice');
const big = await ev(() => [...document.querySelectorAll('#xPick button')].every((b) => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.right <= innerWidth && r.bottom <= innerHeight; })); ok(big, 'buttons fit'); await click('#xPick button:nth-child(2)'); await wait(1300); console.log('answer:', await page.textContent('#xText')); await skip();
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'rafi'), 'the fight starts'); await wait(3000); if (!(await page.$('#goalChip'))) console.log(logs.slice(-6).join('\n')); await shot('fight'); console.log('chip', await page.textContent('#goalChip'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
await ev(() => window.__capsule.select(window.__capsule.state.units.find((u) => u.type === 'roadRafi').id)); await wait(600); await shot('rafi'); await click('#btnAbility'); await wait(900);
let tapped = await ev(() => { const s = window.__capsule.state, f = s.units.find((u) => u.type === 'pineChief'); return window.__capsule.screenOf(f.x, f.z); }); await page.touchscreen.tap(tapped.x, tapped.y); await wait(600); await shot('aim'); console.log('aim', await page.textContent('#preview')); await click('#btnAbility'); await wait(650); await shot('voice');
ok(await until(() => { const s = window.__capsule.state; return s.units.some((u) => u.status && u.status.calm) && s.units.some((u) => u.fume); }, null, 8000), 'one calm, the rest angrier'); await wait(500); await shot('angry'); await wait(1600); await shot('bubble'); console.log('chip', await page.textContent('#goalChip')); ok(/ANGER \+10%/.test(await page.textContent('#goalChip')), 'the chip counts the anger');
const c = await ev(() => { const g = document.getElementById('goalChip').getBoundingClientRect(); return g.left >= 0 && g.right <= innerWidth; }); ok(c, 'the chip fits');
await until(() => !window.__capsule.busy); await ev(() => window.__capsule.forceEnd('player', 'wipeout')); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'won'); await wait(900); await shot('result'); console.log(await page.textContent('#resultTitle'), await page.textContent('#resultText')); await click('#btnAgain');
ok(await scene('pr-late'), 'after the fight'); await wait(1500); await shot('after'); ok(await read('twenty minutes'), 'Kwame on the radio'); await wait(900); await shot('radio'); ok(await read('goes sprinting'), 'he sprints off'); await wait(700); await shot('sprint'); ok(await read('have sushi'), 'sushi?'); await wait(900); await shot('hungry'); await skip(); await wait(700);
console.log(await page.textContent('#xGoal')); ok(await ev(() => !window.__capsule.explore().pose('r-rafi')), 'Rafi is gone'); await ev(() => { const e = window.__capsule.explore(); e.me.x = 26.8; e.me.z = 8.5; });
ok(await scene('pr-sushi'), 'the sushi place'); await wait(2500); await shot('sushi'); await skip(); await wait(1500); await shot('room'); console.log(await page.textContent('#xGoal'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
await ev(() => { const e = window.__capsule.explore(); e.me.x = 5.5; e.me.z = 4.6; }); await wait(700); await click('#xAct'); ok(await scene('pr-order'), 'at the counter'); await wait(1200); await shot('order'); await click('#xSkip'); ok(await until(() => !!document.querySelector('#xPick button')), 'what to eat'); await wait(300); await click('#xPick button:nth-child(' + (process.env.PICK || 2) + ')'); await wait(1200);
ok(await read('Where is she now'), 'the briefing on the radio'); await wait(700); await shot('briefing'); await click('#xSkip'); ok(await scene('pr-fetch'), 'Kwame at the door'); await wait(2500); await shot('kwame'); await click('#xSkip');
ok(await scene('pr-meet'), 'the war room'); await wait(2200); await shot('war'); ok(await read('heard a lot about you'), 'Therma has heard of her'); await wait(2200); await shot('therma'); ok(await read('B class Quota beast'), 'what it really was'); await wait(900); await shot('bclass'); ok(await read('with a team'), 'with a team'); ok(await read('Behind him'), 'the shelf'); await wait(1200); await shot('shelf'); await skip(); await wait(2500); await shot('end');
console.log(await ev(() => (document.querySelector('#ogOv, .ogDone, #coda') || document.body).textContent.slice(0, 200)));
ok(!missing.size, 'no missing files ' + [...missing].join()); ok(!logs.filter((l) => /error/i.test(l)).length, 'no errors ' + logs.filter((l) => /error/i.test(l)).slice(0, 4).join(' | '));
await browser.close();
