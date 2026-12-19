// Capsule Coliseum — pure game rules.
import { modFor, isEmptyMod } from './cards.js';
import { NEW_MONSTERS, NEW_MONSTERS_CONFIG, NEW_SPECIAL_KINDS } from './newMonstersData.js';
// No DOM and no Three.js in here, so everything can be unit-tested in Node.
// Stats, formulas and costs are carried over unchanged from the original game.

const KNIGHT = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const DIAG2 = [[2,2],[2,-2],[-2,2],[-2,-2]];
const ORTH2 = [[2,0],[-2,0],[0,2],[0,-2]];

export const CONFIG = {
  boardSize: 8,
  startingAP: 6,
  attackCost: 2,
  lavaDamage: 5,
  critMultiplier: 1.55,
  turnLimit: 60,
  terrain: {
    Plains: { move: 1, color: 0x6f936e },
    Forest: { move: 2, color: 0x285d48 },
    Lava: { move: 1, color: 0x9d4930 },
    Water: { move: 1, color: 0x285f91, impassableTo: ['Fire', 'Light', 'Dark', 'Wood'] }
  },
  elements: {
    Fire: { strong: ['Wood'], weak: ['Water'], color: 0xff633d },
    Wood: { strong: ['Water'], weak: ['Fire'], color: 0x72c77c },
    Water: { strong: ['Fire'], weak: ['Wood'], color: 0x55b9f2 },
    Light: { strong: ['Dark'], weak: ['Dark'], color: 0xffdf8a },
    Dark: { strong: ['Light'], weak: ['Light'], color: 0xa98aff }
  },
  monsters: {
    flameDragon: { name: 'Flame Dragon', element: 'Fire', hp: 92, atk: 29, def: 13, move: 3, range: 2, crit: 0.08, model: 'dragon', role: 'Ranged striker', trait: 'Hits from 2 tiles away. +20% ATK on lava, immune to lava.', special: { name: 'Wing Dash', kind: 'slide', dirs: 'orth', min: 2, max: 4, cost: 2, fly: true, desc: 'Flies in a straight line up to 4 tiles, over anything.' } },
    ironKnight: { name: 'Iron Knight', element: 'Light', hp: 112, atk: 22, def: 25, move: 2, range: 1, crit: 0.04, counter: 1.35, model: 'knight', role: 'Bulwark', trait: 'Counterattacks for +35% damage.', special: { name: 'Knight Leap', kind: 'leap', offsets: KNIGHT, cost: 2, desc: 'Jumps in an L-shape (2+1), over anything.' } },
    seaSerpent: { name: 'Sea Serpent', element: 'Water', hp: 96, atk: 23, def: 18, move: 3, range: 1, crit: 0.07, model: 'serpent', waterWalk: true, role: 'Skirmisher', trait: 'Only unit that can cross water. +20% DEF in water.', special: { name: 'Tide Slide', kind: 'slide', dirs: 'diag', min: 1, max: 3, cost: 2, desc: 'Slithers diagonally up to 3 tiles in a clear line.' } },
    shadowFiend: { name: 'Shadow Fiend', element: 'Dark', hp: 70, atk: 26, def: 9, move: 4, range: 1, crit: 0.28, model: 'fiend', role: 'Assassin', trait: 'Fast, fragile, 28% critical chance.', special: { name: 'Shadow Step', kind: 'leap', offsets: DIAG2, cost: 2, desc: 'Skips diagonally over a block, landing 2 tiles away.' } },
    forestGolem: { name: 'Forest Golem', element: 'Wood', hp: 125, atk: 19, def: 24, move: 2, range: 1, crit: 0.03, model: 'golem', forestHeal: 10, role: 'Tank', trait: '+20% DEF in forest and heals 10 HP when entering one.', special: { name: 'Earth Vault', kind: 'leap', offsets: ORTH2, cost: 2, desc: 'Vaults 2 tiles straight, over a block.' } },
    symbol: { name: 'Symbol', element: 'Light', hp: 180, atk: 0, def: 20, move: 1, range: 0, crit: 0, model: 'symbol', isSymbol: true, role: 'King piece', trait: 'Destroy the enemy Symbol, or all of their monsters, to win. It cannot attack.' }
  }
};

// The 5 newer capsules (Valkyrie, Wraith, Pyroclast, Tidewarden, Briarbow) live in newMonstersData.js.
Object.assign(CONFIG.monsters, NEW_MONSTERS_CONFIG);
export const ORIGINAL_TEAM = ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
// Every playable monster (all but the Symbol), originals first.
export const ROSTER = Object.keys(CONFIG.monsters).filter((t) => !CONFIG.monsters[t].isSymbol);
export const TEAM_SIZE = 5;

export const SIZE = CONFIG.boardSize;
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const DIAGS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/* ------------------------------ board ------------------------------ */

// board[z][x]. . plains  F forest  L lava  ~ water. 180-degree symmetric, spawn zones are plains.
export const CLASSIC_MAP = [
  '.F.~....',
  '..F.L...',
  '~....F..',
  '.L.F.~..',
  '..~.F.L.',
  '..F....~',
  '...L.F..',
  '....~.F.'
];
const GLYPH = { '.': 'Plains', F: 'Forest', L: 'Lava', '~': 'Water' };
export const parseMap = (rows) => rows.map((r) => [...r].map((c) => GLYPH[c]));

export const SPAWNS = {
  player: [['symbol', 0, 7], ['flameDragon', 1, 7], ['ironKnight', 0, 6], ['seaSerpent', 2, 7], ['shadowFiend', 1, 6], ['forestGolem', 2, 6]],
  enemy: [['symbol', 7, 0], ['flameDragon', 6, 0], ['ironKnight', 7, 1], ['seaSerpent', 5, 0], ['shadowFiend', 6, 1], ['forestGolem', 5, 1]]
};

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inHomeZone = (x, z) => (z >= 6 && x <= 2) || (z <= 1 && x >= 5);

// Can a ground unit that cannot swim (e.g. Fire) walk from the player Symbol to the enemy Symbol,
// and from there to every spawn tile?
export function isBoardFair(board, { maxWater = 10, maxLava = 8 } = {}) {
  const seen = new Set(['0,7']);
  const queue = [[0, 7]];
  while (queue.length) {
    const [x, z] = queue.shift();
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz, k = nx + ',' + nz;
      if (nx < 0 || nz < 0 || nx >= SIZE || nz >= SIZE || seen.has(k) || board[nz][nx] === 'Water') continue;
      seen.add(k); queue.push([nx, nz]);
    }
  }
  for (const side of Object.values(SPAWNS)) for (const [, x, z] of side) if (!seen.has(x + ',' + z)) return false;
  let water = 0, lava = 0;
  for (const row of board) for (const t of row) { if (t === 'Water') water++; if (t === 'Lava') lava++; }
  return water <= maxWater && lava <= maxLava;
}

// Random battlefield, mirrored by 180 degrees so neither side gets an edge.
export function generateBoard(seed) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const rng = mulberry32((seed * 7919 + attempt * 104729 + 17) | 0);
    const board = Array.from({ length: SIZE }, () => Array(SIZE).fill('Plains'));
    for (let z = 0; z < SIZE / 2; z++) {
      for (let x = 0; x < SIZE; x++) {
        if (inHomeZone(x, z)) continue;
        const r = rng();
        const t = r < 0.17 ? 'Forest' : r < 0.27 ? 'Lava' : r < 0.39 ? 'Water' : 'Plains';
        board[z][x] = t; board[SIZE - 1 - z][SIZE - 1 - x] = t;
      }
    }
    if (isBoardFair(board)) return board;
  }
  return parseMap(CLASSIC_MAP);
}

/* ------------------------------ state ------------------------------ */

// Spawn tiles for the Symbol + 5 monsters, filled in team order (slot i gets team[i]).
const spawnsFor = (team, types) => {
  if (!types) return SPAWNS[team];
  const slots = SPAWNS[team];
  return [slots[0], ...types.slice(0, TEAM_SIZE).map((t, i) => [t, slots[i + 1][1], slots[i + 1][2]])];
};
export const isValidTeam = (types) => Array.isArray(types) && types.length === TEAM_SIZE && new Set(types).size === TEAM_SIZE && types.every((t) => ROSTER.includes(t));

// teams: optional { player: [5 types], enemy: [5 types] }; a missing or invalid side uses the original 5.
export function createState({ map = 'classic', seed = 1, cards = {}, mapRows = null, apBy = null, symbolHpMult = null, teams = null } = {}) {
  const board = mapRows ? parseMap(mapRows) : map === 'random' ? generateBoard(seed) : parseMap(CLASSIC_MAP);
  const ap = { player: CONFIG.startingAP, enemy: CONFIG.startingAP, ...(apBy || {}) };
  const units = [];
  for (const team of ['player', 'enemy']) {
    const picked = teams && isValidTeam(teams[team]) ? teams[team] : null;
    for (const [type, x, z] of spawnsFor(team, picked)) {
      const c = CONFIG.monsters[type];
      const m = cards[team] && cards[team].length ? modFor(cards[team], type) : null;
      const mod = m && !isEmptyMod(m) ? m : null;
      let hp = mod ? Math.round(c.hp * (1 + mod.hpPct)) : c.hp;
      if (c.isSymbol && symbolHpMult && symbolHpMult[team]) hp = Math.round(hp * symbolHpMult[team]);
      const unit = { id: team + '-' + type, type, team, x, z, hp, maxHp: hp, alive: true };
      if (mod) unit.mod = mod;
      units.push(unit);
    }
  }
  return { board, units, turn: 'player', ap: ap.player, apBy: ap, turnNumber: 1, winner: null, winReason: null, map: mapRows ? 'custom' : map, seed };
}

// AP a team receives at the start of each of its turns (7 for the ladder boss, otherwise 6).
export const apMaxOf = (s, team) => (s.apBy && s.apBy[team]) || CONFIG.startingAP;
export const cloneState = (s) => JSON.parse(JSON.stringify(s));
export const key = (x, z) => x + ',' + z;
export const inBounds = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE;
export const terrainAt = (s, x, z) => s.board[z][x];
// Effective stats of a unit: base config plus any card modifiers (u.mod). Cached per type+mod.
const cfgCache = new Map();
export function cfgOf(u) {
  const base = CONFIG.monsters[u.type];
  if (!u.mod) return base;
  const k = u.type + '|' + JSON.stringify(u.mod);
  let c = cfgCache.get(k);
  if (!c) {
    const m = u.mod;
    c = { ...base };
    if (base.atk > 0) c.atk = base.atk + (m.atk || 0);
    c.def = base.def + (m.def || 0);
    c.crit = Math.min(0.9, base.crit + (m.crit || 0));
    if (base.counter) c.counter = base.counter + (m.counter || 0);
    if (base.forestHeal) c.forestHeal = base.forestHeal + (m.forestHeal || 0);
    if (!base.isSymbol) c.move = base.move + (m.move || 0);
    if (base.special && m.specialCost != null) c.special = { ...base.special, cost: m.specialCost };
    cfgCache.set(k, c);
  }
  return c;
}
export const unitById = (s, id) => s.units.find((u) => u.id === id) || null;
export const unitAt = (s, x, z, except = null) => s.units.find((u) => u.alive && u !== except && u.x === x && u.z === z) || null;
export const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
export const opposing = (team) => (team === 'player' ? 'enemy' : 'player');
export const livingUnits = (s, team = null) => s.units.filter((u) => u.alive && (!team || u.team === team));
export const symbolOf = (s, team) => s.units.find((u) => u.team === team && cfgOf(u).isSymbol) || null;

/* ---------------------------- movement ---------------------------- */

export function enterCost(unit, terrain) {
  const c = cfgOf(unit);
  if (c.isSymbol) return 1;
  if (terrain === 'Water' && CONFIG.terrain.Water.impassableTo.includes(c.element) && !c.waterWalk) return Infinity;
  return CONFIG.terrain[terrain].move;
}

// Dijkstra over terrain cost. Units block movement. maxCost defaults to the unit's Move stat.
export function reachable(state, unit, maxCost = cfgOf(unit).move) {
  const dist = new Map([[key(unit.x, unit.z), 0]]);
  const prev = new Map();
  const open = [{ x: unit.x, z: unit.z, c: 0 }];
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c !== dist.get(key(cur.x, cur.z))) continue;
    for (const [dx, dz] of DIRS) {
      const x = cur.x + dx, z = cur.z + dz;
      if (!inBounds(x, z) || unitAt(state, x, z, unit)) continue;
      const step = enterCost(unit, terrainAt(state, x, z));
      if (!Number.isFinite(step)) continue;
      const c = cur.c + step;
      if (c > maxCost) continue;
      const k = key(x, z);
      if (!dist.has(k) || c < dist.get(k)) { dist.set(k, c); prev.set(k, key(cur.x, cur.z)); open.push({ x, z, c }); }
    }
  }
  // Special moves (slides / leaps) for a flat AP cost, on top of walking.
  const special = new Map();
  const origin = key(unit.x, unit.z);
  for (const sp of specialMoves(state, unit)) {
    if (sp.cost > maxCost) continue;
    const k = key(sp.x, sp.z);
    if (!dist.has(k) || sp.cost < dist.get(k)) { dist.set(k, sp.cost); prev.set(k, origin); special.set(k, sp); }
  }
  return { dist, prev, special };
}

const NEW_MOVE_STYLE = { radiantDive: 'fly', phaseThrough: 'leap', magmaSurge: 'slide', undertow: 'slide', canopyVault: 'leap' };

// Landing tiles of the unit's signature movement (empty, enterable terrain).
export function specialMoves(state, unit) {
  const sp = cfgOf(unit).special;
  if (!sp) return [];
  const out = [];
  const land = (x, z) => inBounds(x, z) && !unitAt(state, x, z, unit) && Number.isFinite(enterCost(unit, terrainAt(state, x, z)));
  if (sp.kind === 'leap') {
    for (const [dx, dz] of sp.offsets) {
      const x = unit.x + dx, z = unit.z + dz;
      if (land(x, z)) out.push({ x, z, cost: sp.cost, style: 'leap', name: sp.name, path: [{ x, z }] });
    }
  } else if (NEW_SPECIAL_KINDS.includes(sp.kind)) {
    const style = NEW_MOVE_STYLE[sp.kind];
    for (const t of NEW_MONSTERS[unit.type].purpleMoveTiles(unit, { board: state.board, units: state.units })) {
      out.push({ x: t.x, z: t.z, cost: sp.cost, style, name: sp.name, path: t.path });
    }
  } else if (sp.kind === 'slide') {
    for (const [dx, dz] of (sp.dirs === 'diag' ? DIAGS : DIRS)) {
      const path = [];
      for (let i = 1; i <= sp.max; i++) {
        const x = unit.x + dx * i, z = unit.z + dz * i;
        if (!inBounds(x, z)) break;
        const blocked = unitAt(state, x, z, unit) || !Number.isFinite(enterCost(unit, terrainAt(state, x, z)));
        if (blocked && !sp.fly) break;
        path.push({ x, z });
        if (i >= (sp.min || 1) && land(x, z)) out.push({ x, z, cost: sp.cost, style: sp.fly ? 'fly' : 'slide', name: sp.name, path: path.slice() });
      }
    }
  }
  return out;
}

export function pathTo(prev, from, x, z) {
  const path = [];
  let k = key(x, z);
  const start = key(from.x, from.z);
  let guard = 0;
  while (k !== start && k !== undefined && guard++ < 64) {
    const [px, pz] = k.split(',').map(Number);
    path.unshift({ x: px, z: pz });
    k = prev.get(k);
  }
  return path;
}

// Tiles the unit may move to right now (respects the AP pool).
export function movableTiles(state, unit) {
  if (state.winner || state.turn !== unit.team || !unit.alive) return [];
  const r = reachable(state, unit);
  const out = [];
  for (const [k, cost] of r.dist) {
    if (cost <= 0 || cost > state.ap) continue;
    const [x, z] = k.split(',').map(Number);
    out.push({ x, z, cost });
  }
  return out;
}

/* ------------------------------ combat ------------------------------ */

// `from` lets the AI ask "what could I hit if I stood over there?"
export function attackTargets(state, unit, from = unit) {
  const c = cfgOf(unit);
  if (c.isSymbol || c.atk === 0) return [];
  return state.units.filter((v) => v.alive && v.team !== unit.team && chebyshev(v, from) <= c.range);
}

export function elementalMultiplier(aType, dType) {
  const a = CONFIG.monsters[aType].element, d = CONFIG.monsters[dType].element;
  if (CONFIG.elements[a].strong.includes(d)) return 1.3;
  if (CONFIG.elements[a].weak.includes(d)) return 0.75;
  return 1;
}
export function defenseMultiplier(type, terrain) {
  const c = CONFIG.monsters[type];
  if (terrain === 'Forest') return c.element === 'Wood' ? 1.2 : 0.9;
  if (terrain === 'Water' && c.element === 'Water') return 1.2;
  return 1;
}
export const attackMultiplier = (type, terrain) => (terrain === 'Lava' && CONFIG.monsters[type].element === 'Fire' ? 1.2 : 1);

// Damage forecast. attackerAt / defenderAt let callers evaluate hypothetical positions.
export function previewDamage(state, attacker, defender, o = {}) {
  const ac = cfgOf(attacker), dc = cfgOf(defender);
  const aPos = o.attackerAt || attacker, dPos = o.defenderAt || defender;
  const aT = terrainAt(state, aPos.x, aPos.z), dT = terrainAt(state, dPos.x, dPos.z);
  let atk = ac.atk;
  if (o.counter && ac.counter) atk = Math.round(atk * ac.counter);
  let raw = Math.max(3, atk * attackMultiplier(attacker.type, aT) - dc.def * defenseMultiplier(defender.type, dT) * 0.42);
  if (ac.lavaAttackBonus && aT === 'Lava') raw += ac.lavaAttackBonus; // Pyroclast: Magma Surge bonus
  const mult = elementalMultiplier(attacker.type, defender.type);
  raw *= mult;
  return {
    normal: Math.max(1, Math.round(raw)),
    crit: Math.max(1, Math.round(raw * CONFIG.critMultiplier)),
    mult,
    critChance: ac.crit
  };
}

export function canAttack(state, attacker, defender) {
  return !state.winner && attacker.alive && defender.alive && state.turn === attacker.team && attacker.team !== defender.team &&
    state.ap >= CONFIG.attackCost && attackTargets(state, attacker).includes(defender);
}

function resolveHit(state, a, d, counter, rng) {
  const p = previewDamage(state, a, d, { counter });
  const crit = rng() < cfgOf(a).crit;
  const damage = crit ? p.crit : p.normal;
  d.hp = Math.max(0, d.hp - damage);
  const killed = d.hp <= 0;
  if (killed) {
    d.alive = false;
    if (cfgOf(d).isSymbol) { state.winner = a.team; state.winReason = 'symbol'; }
    else checkWipeout(state);
  }
  return {
    type: 'attack', attackerId: a.id, defenderId: d.id, damage, crit, counter, killed, mult: p.mult,
    ranged: cfgOf(a).range > 1 && !counter, hpAfter: d.hp, from: { x: a.x, z: a.z }, to: { x: d.x, z: d.z }
  };
}

// Returns the list of events (hit, then optional counterattack) or null if the attack is illegal.
export function performAttack(state, attacker, defender, rng = Math.random) {
  if (!canAttack(state, attacker, defender)) return null;
  state.ap -= CONFIG.attackCost;
  const events = [resolveHit(state, attacker, defender, false, rng)];
  if (!state.winner && defender.alive && attacker.alive) {
    const dc = cfgOf(defender);
    if (!dc.isSymbol && dc.atk > 0 && chebyshev(defender, attacker) <= dc.range) events.push(resolveHit(state, defender, attacker, true, rng));
  }
  return events;
}

export function performMove(state, unit, x, z) {
  if (state.winner || state.turn !== unit.team || !unit.alive || !inBounds(x, z)) return null;
  const r = reachable(state, unit);
  const cost = r.dist.get(key(x, z));
  if (cost === undefined || cost <= 0 || cost > state.ap) return null;
  const sp = r.special.get(key(x, z));
  const path = sp ? sp.path : pathTo(r.prev, unit, x, z);
  const from = { x: unit.x, z: unit.z };
  state.ap -= cost; unit.x = x; unit.z = z;
  let heal = 0;
  const c = cfgOf(unit);
  if (terrainAt(state, x, z) === 'Forest' && c.forestHeal) { heal = Math.min(c.forestHeal, unit.maxHp - unit.hp); unit.hp += heal; }
  return { type: 'move', unitId: unit.id, from, to: { x, z }, path, cost, heal, style: sp ? sp.style : 'walk', skill: sp ? sp.name : null };
}

// Switches the active team, refills AP, applies start-of-turn lava damage.
export function endTurn(state) {
  if (state.winner) return [];
  const next = opposing(state.turn);
  state.turn = next; state.ap = apMaxOf(state, next);
  if (next === 'player') state.turnNumber++;
  const events = [{ type: 'turn', team: next, turnNumber: state.turnNumber }];
  for (const u of livingUnits(state, next)) {
    const c = cfgOf(u);
    if (terrainAt(state, u.x, u.z) === 'Lava' && c.element !== 'Fire' && !c.lavaImmune) {
      u.hp = Math.max(0, u.hp - CONFIG.lavaDamage);
      const killed = u.hp <= 0;
      if (killed) { u.alive = false; if (c.isSymbol) { state.winner = opposing(next); state.winReason = 'symbol'; } else checkWipeout(state); }
      events.push({ type: 'lava', unitId: u.id, damage: CONFIG.lavaDamage, killed, hpAfter: u.hp });
      if (state.winner) break;
    }
  }
  if (!state.winner && next === 'player' && state.turnNumber > CONFIG.turnLimit) decideByHealth(state);
  return events;
}

// Monsters (everything but the Symbol) still alive for a team.
export const monstersLeft = (state, team) => livingUnits(state, team).filter((u) => !cfgOf(u).isSymbol).length;

// A team that loses all of its monsters loses the match, even if its Symbol still stands.
export function checkWipeout(state) {
  if (state.winner) return;
  for (const t of ['player', 'enemy']) if (monstersLeft(state, t) === 0) { state.winner = opposing(t); state.winReason = 'wipeout'; return; }
}

// Turn limit reached: higher Symbol health fraction wins, then total army health, else a draw.
export function decideByHealth(state) {
  const frac = (t) => { const s = symbolOf(state, t); return s && s.alive ? s.hp / s.maxHp : 0; };
  const total = (t) => livingUnits(state, t).reduce((n, u) => n + u.hp, 0);
  const a = frac('player'), b = frac('enemy');
  let w = 'draw';
  if (Math.abs(a - b) > 1e-9) w = a > b ? 'player' : 'enemy';
  else if (total('player') !== total('enemy')) w = total('player') > total('enemy') ? 'player' : 'enemy';
  state.winner = w; state.winReason = 'limit';
}

// Any action left for the active team? (Used to hint that the turn can be ended.)
export function hasUsefulAction(state, team = state.turn) {
  if (state.winner || state.turn !== team) return false;
  for (const u of livingUnits(state, team)) {
    if (state.ap >= CONFIG.attackCost && attackTargets(state, u).length) return true;
    if (movableTiles(state, u).length) return true;
  }
  return false;
}
