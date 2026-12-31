import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

// Playwright lives in another folder on every kind of test machine
const require = createRequire(fs.existsSync('/opt/npm-tools') ? '/opt/npm-tools/noop.js' : '/opt/node-tools/noop.js');
export const { chromium } = require('playwright');

export const SCRATCH = process.env.SCRATCH || '/tmp/capsule-scratch';
export const THREE_DIR = SCRATCH + '/three-dl/three-src';

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json'
};

export async function launch(extra = []) {
  return chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', ...extra]
  });
}

// Serve `root` at http://game.test/ and stub the jsdelivr Three.js URLs from the local r160 checkout.
export async function installRoutes(page, root) {
  await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => {
    const u = new URL(r.request().url());
    const rel = u.pathname.replace('/npm/three@0.160.0/', '');
    const f = path.join(THREE_DIR, rel);
    if (fs.existsSync(f)) {
      r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
    } else {
      r.fulfill({ status: 404, body: 'not found' });
    }
  });
  await page.route('http://game.test/**', (r) => {
    const u = new URL(r.request().url());
    let rel = decodeURIComponent(u.pathname.replace(/^\//, '')) || 'index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(root, rel);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) {
      r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    } else {
      if (process.env.SHOW404) console.log('404 ' + rel);
      r.fulfill({ status: 404, body: 'not found: ' + rel });
    }
  });
}

// v2.33: the game previews a move path on the first tap of a blue tile and moves on the second. Older tests
// tap once to move, so they run with one-tap moves unless they pass { pathPreview: true }.
export function watch(page, sink, { pathPreview = false, closeCam = false, cards = false, bigTurns = false, circle = false, ranked = false, newGame = false, subs = false, menuPages = false, pregame = false } = {}) {
  if (!menuPages) page.addInitScript(() => { window.__e2eFlatMenu = true; });   // v2.162 the menu has pages; older tests find every option on one long page
  if (!subs) page.addInitScript(() => { window.__e2eNoSubs = true; });   // the placement step + bench of Skirmish (testers), unless { subs: true }
  // v2.136 a new game starts in The Square with its prologue; older tests start in Slum Sector 3, like a save from before that
  if (!newGame) page.addInitScript(() => { try { for (const k of ['capsule.explore.v1', 'dev.capsule.explore.v1', 'demo.capsule.explore.v1']) if (!localStorage.getItem(k)) localStorage.setItem(k, '{"where":"ashford"}'); } catch { /* about:blank */ } });
  if (!pregame) page.addInitScript(() => { window.__e2eNoPre = true; });   // v2.245 Ranked opens a pre-game page first, only with { pregame: true }
  if (!ranked) page.addInitScript(() => { window.__e2eStages = true; });   // v2.128 the ladder opens on Ranked; older tests want the five stages
  // v2.61: the default battle camera is close and follows the action; older tests tap tiles all over the board
  if (!closeCam) page.addInitScript(() => { window.__e2eCam = 'tac'; });
  if (!bigTurns) page.addInitScript(() => { window.__e2eNormalTurns = true; });   // ?dev duels with the normal AP, unless { bigTurns: true }
  if (!circle) page.addInitScript(() => { window.__e2eDuel = true; });   // v2.120 Skirmish opens with the circle mode, unless { circle: true } the tests start with the duel
  if (!cards) page.addInitScript(() => { window.__e2eNoCards = true; });   // v2.94 no arrival cards, unless { cards: true }
  page.addInitScript(() => { window.__e2eNoHold = !window.__e2eHold; });   // v2.196 the result buttons wait half a second; tests press them at once
  if (!pathPreview) page.addInitScript(() => { window.__e2eOneTapMove = true; });
  page.on('console', (m) => sink.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', (e) => sink.push('[pageerror] ' + e.message));
}
