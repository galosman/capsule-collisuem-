// One Therma who changes form (v2.199, Justin: "we combine these characters together, she can go into flame mode or calm mode, her base
// is her dome shield mode, when she goes to enable or calm somebody down her meter goes up or down, do one too much she transforms").
// Steady she puts up domes (SHIELD below) and uses Glasses Off (glasses.js). Every Glasses Off pushes her meter one step: firing
// people up toward the fire form (fireTherma.js), calming people down toward the ice form (iceTherma.js). At the end of the meter she
// loses it for a few turns, then she is steady again. Justin: "this Therma won't be a commander, she's too unstable to take the lead, and I think she's a two slot". All
// numbers and names are Claude's picks. Open to everybody in the free modes since v2.231 (Justin), never next to commander Therma
// (personOf in heroes.js), not part of Story mode. `tester: true` on a story unit = only testers get it (openTesterUnits in rules.js).
//
// How a form works: the unit's `type` changes, so stats, skill, ULT and drawings all follow by themselves. u.base = who she really is,
// u.mood = the meter (-3 ice .. +3 fire), u.formLeft = how many of her own turns the form still lasts, this one included.
// Every form has its own ULT, once per fight, but all share one bar that goes back to 0 whenever one of them goes off (barKey in rules.js). The two form units are never in the ROSTER themselves.
import { GLASSES_ABILITY, HUMAN_DRUG } from './glasses.js';

export const MOOD = {
  steps: 3,         // this far one way and she changes
  turns: 3,         // the turn she changes in + 2 more
  bar: 70           // points her one ULT bar needs, the same in every form (v2.211), so it never jumps when she changes
};
export const LOCKED = 99;   // u.formLeft of a form the story holds her in (phases in rules.js): it doesn't count down
// Her dome (v2.200, Justin: "an ability you can put anywhere, any size, and it's 50/50 what meter goes up: the biggest one 3, small and
// medium 2, small costs 1 AP, medium 2"). `n` = tiles along one side, `push` = steps on the meter, fire or ice by the toss of a coin.
// One dome at a time: a new one takes the old one down. It stays when she changes form and falls with her.
export const SHIELD = {
  id: 'moodDome', name: 'Dome', cut: 0.4, turns: 2,   // turns = enemy turns it stands
  sizes: [{ id: 'small', name: 'Small', n: 2, cost: 1, push: 2 }, { id: 'medium', name: 'Medium', n: 3, cost: 2, push: 2 }, { id: 'big', name: 'Big', n: 5, cost: 3, push: 3 }]
};
SHIELD.desc = `Put a dome anywhere on the map: ${SHIELD.sizes.map((z) => `${z.name.toLowerCase()} ${z.n}×${z.n} for ${z.cost} AP`).join(', ')}. Your people under it (not the commander) take ${Math.round(SHIELD.cut * 100)}% less damage for ${SHIELD.turns} enemy turns. One dome at a time, and it falls with her. Holding it up gets to her: a coin flip pushes her meter toward fire or ice, ${SHIELD.sizes[0].push} steps for small and medium, ${SHIELD.sizes[2].push} for the big one.`;
export const shieldSize = (id) => SHIELD.sizes.find((z) => z.id === id) || null;
// The tiles of a dome when you point at (x, z) on a board of `size`: that tile is the middle, pushed in from the edge.
export function shieldTiles(size, n, x, z) {
  const k = Math.min(n, size), c = (v) => Math.max(0, Math.min(size - k, v - Math.floor((n - 1) / 2))), a = c(x), b = c(z);
  return Array.from({ length: k * k }, (_, i) => ({ x: a + i % k, z: b + Math.floor(i / k) }));
}
// Both ways the coin can fall from here: [{to, form?}] for fire, then ice.
export const shieldOdds = (mood, push) => [push, -push].map((by) => ({ to: mood + by, form: Math.abs(mood + by) >= MOOD.steps }));
export const FORMS = { hot: 'thermaFire', cold: 'thermaIce' };
export const THERMA_MOODS = {
  name: 'Therma, On Edge', element: 'Neutral', human: true, roster: true, foe: true, forms: FORMS, squadCost: 2, hp: 140, atk: 22, def: 18, move: 3, range: 3, crit: 0,
  model: 'thermaMoods', coat: 0x1c2030, hat: 0x141216, unitClass: 'melee', form: 'therma', support: true, shield: SHIELD,
  role: 'Three Moods', trait: `Human. She puts up domes for your people and talks to everybody with Glasses Off, but it all gets to her. Firing people up pulls her toward FIRE, calming them pulls her toward ICE, and a dome pulls her either way. ${MOOD.steps} steps too far and she loses control for ${MOOD.turns} turns, with another skill, another ULT and no new domes. All three share one ULT bar: use one and it starts over. Go both ways to stay steady. Can't be on the squad while Therma is your commander.`,
  ability: { ...GLASSES_ABILITY, desc: GLASSES_ABILITY.desc + ' Each use moves her meter one step, toward ice when she calms, toward fire when she fires up.' }
};
export const MOODS_ULT = {
  ...HUMAN_DRUG, play: 'drug', slots: 2, uses: 1, charge: MOOD.bar, color: 0xb8a8ff,
  desc: HUMAN_DRUG.desc + ' These don\'t move her meter.'
};
export const formOf = (type) => (type === FORMS.hot ? 'fire' : type === FORMS.cold ? 'ice' : null);
export const moodOf = (u) => u.mood || 0;
// The words on her card and above her head
export function moodText(u) {
  const f = u.base && formOf(u.type); if (f) return (f === 'fire' ? 'FIRE' : 'ICE') + ' · ' + (u.formLeft >= LOCKED ? 'she can\'t get out of it' : u.formLeft > 1 ? u.formLeft + ' turns left' : 'last turn');
  const m = moodOf(u); return m ? (m > 0 ? 'Toward FIRE ' : 'Toward ICE ') + Math.abs(m) + ' of ' + MOOD.steps : 'Steady';
}
