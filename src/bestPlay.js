// Capsule Coliseum: the best play of a fight, one plain line on the result screen (Justin approved 2026-12-25). Pure, no DOM.
// It only shows up when something really stood out, and the line says exactly what: no hidden score.
// tale = every knock-out in order: { t: turn, by: unit id or null, who: unit id, how: 'strike' | '' } (main.js noteKo; kept with the fight).
import { cfgOf, unitById, isProp, isBones } from './rules.js';

const name = (u) => u.alias || cfgOf(u).name;
// The kinds, best first. Each one gets { s, won, kos: your knock-outs with `by`, by: unit id -> its knock-outs } and returns { u, text } or null.
const KINDS = [
  ({ by }) => { for (const [u, l] of by) { const t = l.find((k) => l.filter((q) => q.t === k.t).length >= 2); if (t) return { u, text: l.filter((q) => q.t === t.t).length + ' KOs in one turn' }; } },
  ({ by }) => { for (const [u, l] of by) if (l.length >= 2 && u.alive && u.hp === u.maxHp) return { u, text: l.length + ' KOs without a scratch' }; },
  ({ kos }) => { const k = kos.find((q) => q.how === 'strike'); return k && { u: k.u, text: 'Parried the hit and struck back for the KO' }; },
  ({ won, kos }) => { const k = kos[kos.length - 1]; return won && k && k.u.alive && k.u.hp * 100 <= k.u.maxHp * 15 && { u: k.u, text: 'Landed the last blow with ' + k.u.hp + ' health left' }; },
  ({ s, won, tale, kos }) => { const team = (id) => (unitById(s, id) || {}).team, down = tale.findIndex((q, i) => { const a = tale.slice(0, i + 1); return a.filter((r) => team(r.who) === 'player').length - a.filter((r) => team(r.who) === 'enemy').length >= (s.win && s.win.mode === 'quick' ? 1 : 2); }), k = kos[kos.length - 1]; return won && down >= 0 && k && kos.length >= 2 && { u: k.u, text: 'Turned it around after your side fell behind' }; },
  ({ by }) => { for (const [u, l] of by) if (l.length >= 3) return { u, text: l.length + ' KOs in one fight' }; }
];
export function bestPlay(tale, s) {
  const kos = (tale || []).map((k) => ({ ...k, u: k.by && unitById(s, k.by) })).filter((k) => { const w = unitById(s, k.who); return k.u && k.u.team === 'player' && !isProp(k.u) && w && w.team === 'enemy'; });
  if (!kos.length) return null;
  const by = new Map(); for (const k of kos) by.set(k.u, [...(by.get(k.u) || []), k]);
  for (const f of KINDS) { const r = f({ s, won: s.winner === 'player', tale, kos, by }); if (r) return { unitId: r.u.id, type: r.u.type, name: name(r.u), text: r.text + '.' }; }
  return null;
}
// One more knock-out for the tale. The killer only counts if it stood on the other side.
export function noteKo(tale, s, who, by, how = '') {
  if (tale.some((k) => k.who === who)) return; const w = unitById(s, who), a = by && unitById(s, by);
  if (w && !isProp(w) && !isBones(w)) tale.push({ t: s.turnNumber, by: a && a.team !== w.team ? by : null, who, how });
}
