// One Therma who changes form (v2.199, Justin: "we combine these characters together, she can go into flame mode or calm mode, her base
// is her dome shield mode, when she goes to enable or calm somebody down her meter goes up or down, do one too much she transforms").
// Steady she keeps a dome over whoever stands next to her and uses Glasses Off (glasses.js). Every use pushes her meter one step: firing
// people up toward the fire form (fireTherma.js), calming people down toward the ice form (iceTherma.js). At the end of the meter she
// loses it for a few turns, then she is steady again. Justin: "this Therma won't be a commander, she's too unstable to take the lead, and I think she's a two slot". All
// numbers and names are Claude's picks. TESTERS ONLY: `tester: true` keeps her
// out of the ROSTER until openTesterUnits() (rules.js); delete the flag to open her to everybody.
//
// How a form works: the unit's `type` changes, so stats, skill, ULT and drawings all follow by themselves. u.base = who she really is,
// u.mood = the meter (-3 ice .. +3 fire), u.formLeft = how many of her own turns the form still lasts, this one included.
// Every form has its own ULT with its own uses (ultKey in rules.js). The two form units are never in the ROSTER themselves.
import { GLASSES, GLASSES_ABILITY, HUMAN_DRUG } from './glasses.js';

export const MOOD = {
  steps: 3,         // this many the same way (more than the other way) and she changes
  turns: 3,         // the turn she changes in + 2 more
  dome: 0.4, reach: 1   // steady: friends this close, and she, take this much less damage
};
export const FORMS = { hot: 'thermaFire', cold: 'thermaIce' };
const DOME_TEXT = `Steady: a dome over the 3x3 around her, friends in it (not the commander) and she take ${Math.round(MOOD.dome * 100)}% less damage.`;
export const THERMA_MOODS = {
  name: 'Therma, On Edge', element: 'Neutral', human: true, roster: true, tester: true, forms: FORMS, squadCost: 2, hp: 160, atk: 26, def: 20, move: 3, range: 3, crit: 0,
  model: 'thermaMoods', coat: 0x1c2030, hat: 0x141216, unitClass: 'melee', form: 'therma', support: true,
  role: 'Three Moods', trait: `Human. ${DOME_TEXT} But every time she uses Glasses Off it gets to her: firing people up pulls her toward FIRE, calming them pulls her toward ICE. ${MOOD.steps} steps too far one way and she loses control for ${MOOD.turns} turns, with other skills, another ULT and no dome. Mix both to stay steady.`,
  ability: { ...GLASSES_ABILITY, desc: GLASSES_ABILITY.desc + ' Each use moves her meter one step, toward ice when she calms, toward fire when she fires up.' }
};
export const MOODS_ULT = {
  ...HUMAN_DRUG, play: 'drug', uses: 1, charge: 65, color: 0xb8a8ff,
  desc: HUMAN_DRUG.desc + ' These don\'t move her meter.'
};
export const formOf = (type) => (type === FORMS.hot ? 'fire' : type === FORMS.cold ? 'ice' : null);
export const moodOf = (u) => u.mood || 0;
// The words on her card and above her head
export function moodText(u) {
  const f = u.base && formOf(u.type); if (f) return (f === 'fire' ? 'FIRE' : 'ICE') + ' · ' + (u.formLeft > 1 ? u.formLeft + ' turns left' : 'last turn');
  const m = moodOf(u); return m ? (m > 0 ? 'Toward FIRE ' : 'Toward ICE ') + Math.abs(m) + ' of ' + MOOD.steps : 'Steady';
}
