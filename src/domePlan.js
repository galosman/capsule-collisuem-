// Where the computer puts a commander's dome when it plays YOUR side (auto play and the balance fights; the enemy never has one).
// It looks the way a person does: play the turn without a dome, play it with a few likely domes, let the other side answer, and
// keep what leaves you best off. Pure, no DOM.   const mind = createDomeMind(planAction); mind.next(state, team, level, rng)
import { cloneState, endTurn, livingUnits, cfgOf, isProp, opposing, chebyshev, ultReady, performUlt, performDome, domeBlocked, domeSpot, domeTiles, undomeable, ultDef } from './rules.js';
import { DOMES_CONFIG, DOME_KINDS, domesOf } from './domes.js';
import { act, standing } from './foresight.js';

const noCrit = () => 0.5;
const MARGIN = 1.5;   // how much better a dome has to be than doing without (standing in foresight.js: a person is worth 12 to 23)

// The best middle for a dome around `u`: with as many of its own side as possible, and none of the other.
function spotFor(s, team, kind, u) {
  let best = null;
  for (let z = u.z - 1; z <= u.z + 1; z++) for (let x = u.x - 1; x <= u.x + 1; x++) {
    if (domeBlocked(s, team, kind, x, z, kind === 'quotaDome')) continue;
    const at = domeSpot(s.board.length, x, z), tiles = domeTiles(at); if (!tiles.some((t) => t.x === u.x && t.z === u.z)) continue;
    let v = 0;
    for (const o of livingUnits(s)) if (!isProp(o) && tiles.some((t) => t.x === o.x && t.z === o.z)) v += (o.team === u.team ? 1 : -1.6) * (o.type === 'symbol' ? 0.6 : 1);
    if (!best || v > best.v) best = { v, x, z };
  }
  return best && best.v > 0 ? best : null;
}
const toAction = (kind, at) => (kind === 'quotaDome' ? { type: 'ult', target: { x: at.x, z: at.z } } : { type: 'dome', kind, x: at.x, z: at.z });
const cast = (s, team, a) => (a.type === 'ult' ? performUlt(s, team, a.target) : performDome(s, team, a.kind, a.x, a.z));

function choices(s, team) {
  const kinds = DOME_KINDS.filter((k) => !domeBlocked(s, team, k));
  if (ultReady(s, team) && ultDef(s, team).id === 'quotaDome') kinds.push('quotaDome');
  if (!kinds.length || domesOf(s).some((d) => d.team === team)) return null;
  const foes = livingUnits(s, opposing(team)).filter((f) => !isProp(f)), mine = livingUnits(s, team).filter((u) => !isProp(u));
  const near = (u, list) => list.some((o) => chebyshev(o, u) <= cfgOf(o).move + cfgOf(o).range + 1);
  const hurt = mine.filter((u) => near(u, foes)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 2);
  const mean = foes.filter((f) => !undomeable(s, f) && cfgOf(f).atk > 0 && mine.some((m) => chebyshev(m, f) <= cfgOf(f).move + cfgOf(f).range)).sort((a, b) => cfgOf(b).atk - cfgOf(a).atk).slice(0, 2);
  return { kinds, ids: [...hurt, ...mean].map((u) => u.id) };
}

export function createDomeMind(plan) {
  let turn = null, pick = null;
  // One action of a turn that ends with this dome: play on with the AP it costs held back, then put it up.
  function step(s, team, c, level, rng, style) {
    if (!c) return plan(s, team, level, rng, style);
    const cost = DOMES_CONFIG[c.kind].cost, u = s.units.find((o) => o.id === c.id);
    if (!u || !u.alive || s.ap < cost || (c.kind === 'quotaDome' && !ultReady(s, team))) { c.off = true; return plan(s, team, level, rng, style); }
    s.ap -= cost; const a = plan(s, team, level, rng, style); s.ap += cost;
    if (a.type !== 'end') return a;
    c.off = true; const at = spotFor(s, team, c.kind, u);
    return at ? toAction(c.kind, at) : plan(s, team, level, rng, style);
  }
  function judge(state, team, c) {
    const s = cloneState(state), k = c && { ...c }; let used = !c;
    for (let g = 0; g < 60 && !s.winner && s.turn === team; g++) {
      const a = step(s, team, k && !k.off ? k : null, 'normal', noCrit);
      if (a.type === 'end') break;
      if (a.type === 'dome' || (a.type === 'ult' && c && c.kind === 'quotaDome')) { if (!cast(s, team, a)) break; used = true; } else if (!act(s, a, noCrit)) break;
    }
    if (!used) return -Infinity;
    if (!s.winner) endTurn(s);
    for (let g = 0; g < 60 && !s.winner && s.turn !== team; g++) { const a = plan(s, s.turn, 'normal', noCrit); if (a.type === 'end' || !act(s, a, noCrit)) { endTurn(s); break; } }
    return standing(s, team);
  }
  return {
    forget() { turn = pick = null; },
    next(state, team, level = 'normal', rng = Math.random, style = null) {
      const now = state.seed + ':' + state.turnNumber + state.turn;
      if (now !== turn) {
        turn = now; pick = null;
        const list = choices(state, team);
        if (list && list.ids.length) {
          let top = judge(state, team, null) + MARGIN;
          const look = (kind, id) => { const c = { kind, id }, v = judge(state, team, c); if (v > top) { top = v; pick = c; } };
          const first = list.kinds[Math.min(1, list.kinds.length - 1)];   // where: with the middle one. Then: which one there
          for (const id of list.ids) look(first, id);
          if (pick) { const id = pick.id; for (const k of list.kinds) if (k !== first) look(k, id); }
        }
      }
      return step(state, team, pick && !pick.off ? pick : null, level, rng, style);
    }
  };
}
