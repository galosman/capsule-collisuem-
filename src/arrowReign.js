// Arrow Reign, Former King Cassius' ability (v2.259, Justin 2026-12-31: "a 1 turn warning aoe move with 2-3 turn cooldown called arrow reign!").
// "Reign" is his spelling, on purpose. Pure. ALL numbers and words are here; Justin's: a bombed area, shown one turn ahead, 2-3 turns of rest,
// about 3 AP "because of stun abilities". The rest (3x3, 3 tiles, the damage) = Claude's picks.
// How it goes: he marks a 3x3 (state.rain gets an entry, both sides see it), the other side has its whole turn to walk out, and the arrows land as
// his side's next turn begins. Only enemies are hurt, walls of theirs too. Falls he before that, no arrows come.
// The damage is FLAT on purpose: no defense, no element, no boost (Therma, Kira, a mark ...) changes it, so nobody can pump up a bomb that
// hits a whole team at once, and with somebody held in place it still takes only a part of a healthy person's life (tested).
// Give it to somebody else = put this object (with other numbers if you like) into their `ability`: rules, computer and screen follow.
import { mendArea } from './artNurse.js';
export const ARROW_REIGN = {
  id: 'arrowReign', name: 'Arrow Reign', kind: 'rain', cost: 3, range: 3, radius: 1, dmg: 24, every: 3,
  get desc() { return `Marks a 3x3 up to ${this.range} tiles away, over walls too. Arrows come down on it at the start of your next turn: ${this.dmg} damage to every enemy still there, whatever their defense. Everybody sees the marks and can walk out. Nothing makes the arrows stronger, and none fall if he is knocked out first. Ready again ${this.every} turns later.`; }
};
export const rainArea = (x, z, size, r) => mendArea(x, z, size, r);
// Every spot arrows are still coming to: [{by, team, x, z, tiles, dmg}]. by = the unit's id.
export const rains = (s) => (s.rain || []).filter((r) => s.units.some((u) => u.id === r.by && u.alive));
export const aiming = (s, u) => !!s.rain && !!u.alive && s.rain.some((r) => r.by === u.id);
// Damage somebody of `team` would take from arrows if they stood on these tiles as the turn changes (0 = safe).
export const rainOn = (s, team, tiles) => (s.rain ? rains(s).reduce((n, r) => n + (r.team !== team && tiles.some((p) => r.tiles.some((t) => t.x === p.x && t.z === p.z)) ? r.dmg : 0), 0) : 0);
