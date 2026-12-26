// Capsule Coliseum: the Daily Fight (Justin approved 2026-12-25): one Quick Quota a day, the same for everybody in the world,
// with a result you can text to a friend. Pure, no DOM. Screens: dailyUI.js. The fights: dailyFights.js.
//  - Fair scores: everybody gets the same board, the same enemy AND the same squad and commander, whatever they own. The dice
//    are the same too (dailyDice): the same moves have the same luck, also after a reload.
//  - The first try of the day is your result. After it you can play it again for fun, that changes nothing.
//  - The day turns at midnight on the player's own clock, like Wordle.
import { mulberry32 } from './rules.js';
import { WIN_MODES } from './objectives.js';
import { QUICK } from './quickQuota.js';
import { ARENAS } from './arenas.js';
import { FIGHTS } from './dailyFights.js';

export const DAY_ONE = [2026, 11, 25];   // Daily Fight #1 (month counts from 0)
export const GAME_NAME = 'Capsule Coliseum';
export const DAILY_KEY = 'capsule.daily.v1';

// The boards: 6x6, turned by 180 degrees, so only the top three rows are written down. Each has one thing to think about (`twist`).
const board = (theme, name, twist, top, more = {}) => ({ name, short: name.toUpperCase(), size: 6, theme, twist, note: twist, rows: [...top, ...top.map((r) => [...r].reverse().join('')).reverse()], ...more });
export const BOARDS = {
  dailyWall: board('khemet', 'The Wall', 'A wall blocks the middle. Go around it, or let them come.', ['......', '......', '..PPC.']),
  dailyIce: board('ashford', 'Black Ice', 'Ice in the middle: whoever stops on it slides one tile further.', ['......', '.I..I.', '..II..']),
  dailyFire: board('khemet', 'Fire Line', 'Cursed rifts burn anybody who starts a turn in them.', ['......', '...L..', 'L.L...']),
  dailyLane: board('azurea', 'Narrow Lane', 'Two corners are missing, so everything happens in one lane. Mind the edge.', ['__....', '_.....', '..C...'], { fall: true }),
  dailyRoof: board('azurea', 'Broken Roof', 'Holes in the roof. A hard enough hit throws somebody in.', ['......', '.._...', '_....C'], { fall: true }),
  dailyGates: board('ashford', 'Two Ways', 'A long wall splits the yard. Left or right, pick your side.', ['......', '..PC..', '..PC..']),
  dailyCanal: board('ashford', 'Flooded Yard', 'Most people have to walk around the water.', ['......', '.~~...', '~...F.']),
  dailyWoods: board('khemet', 'Palm Grove', 'Trees everywhere. They slow you down and give cover.', ['.F....', 'F..F..', '..F..F'])
};
Object.assign(ARENAS, BOARDS);

export const dayNumber = (d = new Date()) => Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(...DAY_ONE)) / 864e5) + 1);
export const untilNext = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d;
export function waitText(ms) { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60); return h ? h + ' h ' + (m % 60) + ' min' : m + ' min'; }

// Day n. After the last fight in the list it starts over.
export function dailyFight(n, list = FIGHTS) {
  const f = list[(n - 1) % list.length], [map, cmd, team, foeCmd, foeTeam, goal, turns] = f;
  return { n, map, cmd, team: team.split(' '), foeCmd, foeTeam: foeTeam.split(' '), goal: { id: goal, n: turns || 0 }, seed: 7001 + n * 31 };
}
export const dailySetup = (f) => ({
  map: f.map, seed: f.seed, squad: QUICK.squad, win: 'quick', bigTurns: WIN_MODES.quick.turnRule,
  teams: { player: f.team, enemy: f.foeTeam }, commanders: { player: f.cmd, enemy: f.foeCmd }
});
// The dice of one action: they depend on the day and on how the board looks, nothing else.
export function dailyDice(seed, s) {
  let h = seed | 0; const t = s.turnNumber + s.turn + s.ap + s.units.map((u) => u.id + u.x + ',' + u.z + ',' + u.hp).join(' ');
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return mulberry32(h);
}

/* ---------------- the result ---------------- */
// rounds: one entry per turn: { k: their people down, l: yours down, c: true = a commander fell }.
export function dailyResult(s, goalDone = false) {
  const falls = (s.win && s.win.falls) || [], rounds = Array.from({ length: s.turnNumber }, (_, i) => ({ k: falls.filter((f) => f[0] === i + 1 && f[1] === 'enemy').length, l: falls.filter((f) => f[0] === i + 1 && f[1] === 'player').length }));
  if (s.winReason === 'symbol') rounds[rounds.length - 1].c = true;
  return { won: s.winner === 'player' ? 1 : s.winner === 'draw' ? 0 : -1, turns: s.turnNumber, rounds, goal: !!goalDone };
}
export const GAVE_UP = { won: -1, turns: 0, rounds: [], goal: false };
const glyph = (r, won) => ('💥'.repeat(r.k) + '💀'.repeat(r.l) + (r.c ? (won > 0 ? '👑' : '☠️') : '')) || '⬜';
export const resultLine = (r) => (!r.turns ? '🏳️ Walked out' : r.won > 0 ? '🏆 Won in ' + r.turns + (r.turns === 1 ? ' turn' : ' turns') + (r.goal ? ' ⭐' : '') : r.won ? '💀 Beaten in turn ' + r.turns : '🤝 Draw after ' + r.turns + ' turns');
// Says how it went, never how it was done: no names, no board.
export const shareText = (n, r, url) => [GAME_NAME + ' · Daily Fight #' + n, resultLine(r), ...(r.rounds.length ? [r.rounds.map((q) => glyph(q, r.won)).join(' ')] : []), (r.won > 0 ? 'Can you beat that? ' : 'Can you do better? ') + url].join('\n');
export const shareUrl = (href) => { const u = new URL(href); return u.origin + u.pathname.replace(/index\.html$/, '') + '?daily'; };

/* ---------------- what is kept ---------------- */
const clean = (r) => (r && typeof r === 'object' && [1, 0, -1].includes(r.won) ? { won: r.won, turns: Math.max(0, Math.min(99, r.turns | 0)), goal: !!r.goal, rounds: (Array.isArray(r.rounds) ? r.rounds : []).slice(0, 20).map((q) => ({ k: Math.min(3, (q && q.k) | 0), l: Math.min(3, (q && q.l) | 0), ...(q && q.c ? { c: true } : {}) })) } : null);
export function createDailySave(store) {
  let days = {}; try { const d = JSON.parse((store && store.getItem(DAILY_KEY)) || 'null'); for (const [n, r] of Object.entries((d && d.days) || {})) { const c = clean(r); if (c && +n > 0) days[+n] = c; } } catch (e) { days = {}; }
  const write = () => { try { if (store) store.setItem(DAILY_KEY, JSON.stringify({ days })); } catch (e) { /* private mode */ } };
  return {
    get: (n) => days[n] || null,
    // Only the first result of a day counts. true = this was it.
    settle(n, r) { if (days[n]) return false; days[n] = clean(r); write(); return true; },
    forget(n) { delete days[n]; write(); },   // dev
    get played() { return Object.keys(days).length; }, get won() { return Object.values(days).filter((r) => r.won > 0).length; }
  };
}
