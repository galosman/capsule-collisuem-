// The Normal and Hard computer in big turns (state.big: double AP): it thinks a whole turn ahead (pure, no DOM).
// planAction (ai.js) only ever picks the next best action. Here the computer plays several complete turns on a copy
// of the fight, lets the other side answer each of them, and keeps the turn that leaves it best off.
//   const mind = createForesight();
//   mind.next(state, team, level, rng, style)           the next action, thinking to the end at once (tests, sims)
//   await mind.nextSoon(..., pause)               the same, but calls pause() every few ms so the picture never freezes
// The plan is kept while the fight goes as pictured; a crit, a parry or a KO that was not expected makes it think again.
import { cloneState, endTurn, livingUnits, cfgOf, isProp, isBones, opposing, unitById, performMove, performAttack, performAbility, performUlt, performMonsterUlt, performSnap, performTurn, performDome, performShield } from './rules.js';
import { performSub } from './safeZone.js';
import { planAction, DIFFICULTY } from './ai.js';
import { counter } from './campBreaker.js';
import { camping } from './campWatch.js';

// Per difficulty: whole turns tried at the start / after a surprise. Easy doesn't think ahead. slice = ms of thinking between two pictures.
export const FORESIGHT = { normal: { plans: 3, again: 2 }, hard: { plans: 10, again: 5 }, slice: 8 };
// What the end of a turn is worth: a person still standing, their health on top, a commander's health, 1% on the way to the win.
export const WORTH = { alive: 12, life: 11, base: 60, score: 0.5 };
// `think` = {plans, again} from the caller (the ranked Coliseum, ranked.js): thinks ahead in normal turns too, as deep as it says.
export const thinksAhead = (state, level, think = null) => !!think || (!!FORESIGHT[level] && !!state.big);

// The ways it tries to play a turn: the usual one first, then bolder, more careful and simply different ones.
const { normal, hard } = DIFFICULTY;
const WAYS = [
  { ...normal, noise: 0.2 }, { ...hard, noise: 0.2 }, { ...hard, danger: 2 }, { ...normal, danger: 0.1, aggression: 1.3 },
  { ...normal, noise: 1.5 }, { ...hard, noise: 1.5, danger: 1.5 }, { ...normal, noise: 2.5 }, { ...hard, noise: 2.5 }
];
const REPLY = { ...normal, noise: 0.2 };

// One action on a state. False = the turn is over (or the action is not possible any more).
export function act(s, a, rng) {
  switch (a.type) {
    case 'move': return !!performMove(s, unitById(s, a.unitId), a.x, a.z);
    case 'attack': return !!performAttack(s, unitById(s, a.attackerId), unitById(s, a.defenderId), rng);
    case 'ability': return !!performAbility(s, unitById(s, a.unitId), a.x, a.z, a.how);
    case 'ult': return !!performUlt(s, s.turn, a.target || {});
    case 'mult': return !!performMonsterUlt(s, unitById(s, a.unitId), a.x, a.z);
    case 'turn': return !!performTurn(s, unitById(s, a.unitId));
    case 'snap': return !!performSnap(s, unitById(s, a.unitId));
    case 'dome': return !!performDome(s, s.turn, a.kind, a.x, a.z);
    case 'shield': return !!performShield(s, unitById(s, a.unitId), a.size, a.x, a.z, rng);
    case 'sub': return !!performSub(s, unitById(s, a.unitId), a.inId);
    default: return false;
  }
}

// How well `team` stands: people (a hurt one is worth less), commanders, and the win % of an objective.
export function standing(s, team, W = WORTH) {
  if (s.winner) return s.winner === team ? 1000 : s.winner === 'draw' ? 0 : -1000;
  let v = 0;
  for (const u of livingUnits(s)) {
    if (isProp(u)) continue; if (isBones(u)) { v += (u.team === team ? 1 : -1) * W.alive * 0.35; continue; }
    const life = u.hp / u.maxHp, w = cfgOf(u).isSymbol ? W.base * life : W.alive + W.life * life;
    v += u.team === team ? w : -w;
  }
  if (s.win && s.win.score) v += (s.win.score[team] - s.win.score[opposing(team)]) * W.score;
  return v;
}

const noCrit = () => 0.5;
const picture = (s) => s.turnNumber + s.turn + s.ap + livingUnits(s).map((u) => u.id + ':' + u.x + ',' + u.z + ',' + u.hp + (u.base || u.mood ? u.type + (u.mood || 0) : '')).join(' ');

export function createForesight() {
  let plan = null, lastTurn = null;
  const known = (s) => (plan && plan.length && plan[0].seen === picture(s) ? plan.shift().action : null);

  // Generator: yields after every single step, returns the best turn as [{seen, action}].
  function* think(state, team, rng, style, tries, look = 1, worth = WORTH) {
    let best = null; const seen = new Set(), extra = camping(state, opposing(team)) ? state.breakCamps : 0;
    for (let i = 0; i < (extra || tries); i++) {
      const s = cloneState(state), steps = [];
      if (extra) {   // they camp: only turns made to break it (campBreaker.js); its usual ones look good and walk into the next volley
        yield* counter(s, team, i, rng, { act, standing, style, push: (action) => steps.push({ seen: picture(s), action }) });
        if (!s.winner) steps.push({ seen: picture(s), action: { type: 'end' } });
      } else for (let g = 0; g < 60 && !s.winner && s.turn === team; g++) {
        const before = picture(s), a = planAction(s, team, WAYS[i % WAYS.length], rng, style);
        yield;
        steps.push({ seen: before, action: a });
        if (a.type === 'end' || !act(s, a, noCrit)) break;
      }
      const end = picture(s); if (seen.has(end)) continue; seen.add(end);
      if (!s.winner) endTurn(s);
      for (let ply = 0; ply < (extra ? 1 : look) && !s.winner; ply++) {   // what would they do about it? (look 2: and what could I do then?)
        const who = s.turn;
        for (let g = 0; g < 60 && !s.winner && s.turn === who; g++) {
          const a = planAction(s, who, REPLY, noCrit);
          yield;
          if (a.type === 'end' || !act(s, a, noCrit)) { endTurn(s); break; }
        }
      }
      const score = standing(s, team, worth);
      if (!best || score > best.score) best = { score, steps };
      if (s.winner === team) break;
    }
    return best ? best.steps : [{ seen: picture(state), action: { type: 'end' } }];
  }
  const start = (state, team, level, rng, style, deep) => {
    const turn = state.turnNumber + state.turn, first = turn !== lastTurn; lastTurn = turn;
    const f = deep || FORESIGHT[level];
    return think(state, team, rng, style, f[first ? 'plans' : 'again'], f.look, f.worth);
  };
  return {
    forget() { plan = lastTurn = null; },   // a new turn or fight
    next(state, team, level = 'hard', rng = Math.random, style = null, deep = null) {
      const a = known(state); if (a) return a;
      const t = start(state, team, level, rng, style, deep); let r; do r = t.next(); while (!r.done);
      plan = r.value; return plan.shift().action;
    },
    async nextSoon(state, team, level, rng, style, pause, deep = null) {
      const a = known(state); if (a) return a;
      const t = start(state, team, level, rng, style, deep); let r, t0 = performance.now();
      do { r = t.next(); if (!r.done && performance.now() - t0 > FORESIGHT.slice) { if (await pause() === false) return { type: 'end' }; t0 = performance.now(); } } while (!r.done);
      plan = r.value; return plan.shift().action;
    }
  };
}
