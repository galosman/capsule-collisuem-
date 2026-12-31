// Capsule Coliseum: "Quick Quota" (v2.154, Justin 2026-12-25: a two minute fight, "the game could be too demanding or dragged out").
// A Skirmish win mode (objectives.js) on tiny 6x6 boards, 3v3: the first team with 2 KOs wins on the spot. The commander's fall
// still wins too. It is also the best place to look for Ink-Touched capsules (inkTouched.js). Pure, no DOM. ALL numbers are in QUICK.
import { WIN_MODES, winNow } from './objectives.js';
import { opposing, cfgOf, squadCost } from './rules.js';

export const QUICK = {
  kos: 2,          // knock-outs that win
  squad: 3,
  base: 1.6,       // commander health compared with a duel: rushing the base is possible, KOs are the point
  turns: 8,        // after this many rounds whoever has more KOs wins, then whoever has more health left
  // Whoever goes first walks into the first punch, so their fighters start with this shield where `shield` says so. The switch: true / false.
  // The Daily Fight was picked WITH that disadvantage, the shield tips it over (see CLAUDE.md). City packs have it because they should be easy.
  first: { hp: 30, turns: 4 }, shield: { skirmish: true, ranked: true, city: true, daily: false },
  pack: 0.63,      // health of the fighters in a story city pack: "short and easy" (Justin 2026-12-26). `foeHp` on a pack = its own number, 1 = full
  ap: 2            // times the normal AP of a 3v3 (4), from the first round on: nobody just walks for two turns
};

// The AP rule of a Quick Quota in one of those places (createState bigTurns).
export const quickRule = (where) => ({ ap: QUICK.ap, calm: false, ...(QUICK.shield[where] ? { first: QUICK.first } : {}) });

WIN_MODES.quick = {
  name: 'Quick Quota', short: 'QUICK QUOTA', ready: true, squad: QUICK.squad, shuffle: true, quick: true,
  maps: ['quickKhemet', 'quickAshford', 'quickAzurea', 'quickSteam'],
  get turnRule() { return quickRule('skirmish'); },
  note: 'About two minutes. 3v3 on a tiny board, the first team with 2 KOs wins on the spot. ★ The best place to hunt Ink-Touched capsules.',
  banner: 'FIRST TO ' + QUICK.kos + ' KOS',
  wonText: QUICK.kos + ' KOs. Quota made.',
  lostText: 'They got ' + QUICK.kos + ' KOs first.',
  rounds: QUICK.turns,
  setup(s, { foeHp = 1 } = {}) { for (const u of s.units) { const k = cfgOf(u).isSymbol ? QUICK.base : u.team === 'enemy' ? foeHp : 1; if (k !== 1) u.hp = u.maxHp = Math.round(u.maxHp * k); } return { need: QUICK.kos }; },
  turn: () => [],
  goals: () => [],
  hunt: () => 0.4,
  chip: (s) => 'KOs  YOU ' + s.win.score.player + ' : ' + s.win.score.enemy + ' THEM · FIRST TO ' + s.win.need,
  limit(s) {
    const d = s.win.score.player - s.win.score.enemy; if (d) return d > 0 ? 'player' : 'enemy';
    const hp = (t) => s.units.filter((u) => u.alive && u.team === t).reduce((n, u) => n + u.hp / u.maxHp, 0), h = hp('player') - hp('enemy');
    return Math.abs(h) < 1e-9 ? 'draw' : h > 0 ? 'player' : 'enemy';
  },
  // `fallen` = everybody who was just knocked out (fighters only). Both teams there at once: the team whose turn it is wins.
  deaths(s, fallen) {
    for (const u of fallen) s.win.score[opposing(u.team)]++;
    s.win.falls = [...(s.win.falls || []), ...fallen.map((u) => [s.turnNumber, u.team])];   // for the Daily Fight's result (daily.js)
    const there = ['player', 'enemy'].filter((t) => s.win.score[t] >= s.win.need);
    if (there.length) winNow(s, there.length > 1 ? s.turn : there[0]);
  }
};

/* ---------------- the packs in the story cities (Justin 2026-12-25: "the courtyard fights in story should be quick quotas") ----------------
   Every pack you walk into is a Quick Quota; bosses, prologues and chapters stay full fights. The first 3 team slots go in on both
   sides, so a pack's leader comes first in its list. They are meant to be short and easy, the hard fights are the bosses and missions; `trio` on a pack = other people than those first three. `quick: false` = a full 5v5 again. */
const PIT = { ashford: 'quickAshford', south: 'quickAshford', outskirts: 'quickAshford', khemet: 'quickKhemet' };   // everywhere else: the rooftops
export const isQuickPack = (enc) => !!enc && !enc.boss && enc.quick !== false;
export function firstSlots(list, n = QUICK.squad) {
  const out = []; let used = 0; for (const t of list) if (used + squadCost(t) <= n) { out.push(t); used += squadCost(t); } return out;
}
export function packFight(enc, zone) {
  const place = zone.arena || zone.theme, map = PIT[place] || 'quickAzurea', theme = zone.arenaTheme || (place === 'south' || place === 'outskirts' ? place : null);
  return { opts: { map, squad: QUICK.squad, win: 'quick', winOpts: { foeHp: enc.foeHp || QUICK.pack }, bigTurns: quickRule('city'), symbolHpMult: { enemy: enc.symbolHp || 1 } }, team: firstSlots(enc.trio || enc.team), theme };
}
