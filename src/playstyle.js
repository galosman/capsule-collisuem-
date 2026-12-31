// What a squad is out to do, in one line (v2.249). Justin 2026-12-31: from Silver up Ranked shows only the commander and the playstyle
// of whoever waits, not the squad. Pure. It is read off the squad itself, so it is always true and new characters just work:
// every trait is compared with the average character, the one that sticks out most is the playstyle.
import { CONFIG, ROSTER, squadCost } from './rules.js';

const HELPS = ['aegis', 'offering', 'mend', 'attend', 'regrowth', 'holdLine', 'cleanSlate', 'decree', 'waypoint', 'formation'];   // skills that keep friends going
const HOLDS = ['baton', 'jam', 'stringLoop', 'glasses', 'glacierWall', 'barricade', 'spot', 'mark'];                               // skills that get in your way
const has = (list) => (c) => (c.ability && list.includes(c.ability.id) ? 1 : 0);
export const STYLES = {
  far: { name: 'LONG RANGE', tip: 'Shoots from far away. Get close fast or use cover.', of: (c) => c.range },
  rush: { name: 'FAST ATTACK', tip: 'Quick on their feet. Protect your commander.', of: (c) => c.move + (c.movement === 'stride' ? 0.5 : 0) + (c.flying ? 0.5 : 0) },
  wall: { name: 'TOUGH DEFENSE', tip: 'Hard to break. Gang up on one at a time.', of: (c) => c.hp * (1 + c.def / 40) / (c.squadCost || 1) },
  power: { name: 'HEAVY HITTERS', tip: 'Every blow hurts. Hit first.', of: (c) => c.atk },
  care: { name: 'TEAM SUPPORT', tip: 'They keep each other going. Take out the helpers first.', of: has(HELPS) },
  hold: { name: 'CONTROL', tip: 'They slow you down and get in your way. Don\'t rely on one plan.', of: has(HOLDS) },
  even: { name: 'ALL-ROUND', tip: 'A bit of everything, no clear weak spot.', of: null }
};
const NORM = Object.fromEntries(Object.entries(STYLES).filter(([, s]) => s.of).map(([id, s]) => {
  const v = ROSTER.map((t) => s.of(CONFIG.monsters[t])), m = v.reduce((a, b) => a + b, 0) / v.length;
  return [id, { m, sd: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1 }];
}));
export const CLEAR = 1;   // how far something has to stick out before it counts as a style
export function playstyle(team) {
  const slots = team.reduce((n, t) => n + squadCost(t), 0) || 1; let best = 'even', top = CLEAR;
  for (const [id, n] of Object.entries(NORM)) {
    const v = team.reduce((a, t) => a + STYLES[id].of(CONFIG.monsters[t]) * squadCost(t), 0) / slots, z = (v - n.m) / n.sd * Math.sqrt(team.length);
    if (z > top) { top = z; best = id; }
  }
  return best;
}
