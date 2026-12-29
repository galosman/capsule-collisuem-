// Therma on the board (v2.194, Justin: "calm two people at once, not stunning them, cutting their attack by 50%, do it
// again 75%", "a real field support"): Glasses Off, ability id 'glasses'. Pure numbers, the rules are in rules.js.
// The tapped person decides: an enemy = calm, one of yours = fire up. Whoever stands closest to them hears it too.
export const GLASSES = {
  cost: 1, range: 3, people: 2,
  calm: [0, 0.5, 0.75],   // less damage dealt, by how often they were calmed; lasts through their next turn
  fire: [0, 0.3, 0.6],    // more damage dealt, by how often they were fired up; lasts until this turn ends
  // v2.205 (Justin: "calm and empower herself, potentially as a solo fallback so her kit isn't dead if all teammates are KO'd"): only
  // while nobody else of hers is standing. Firing herself up = `fire`, calming herself = less damage TAKEN until her next turn, and she
  // shakes off what the enemy put on her. It costs the same AP and one of her two actions, like talking to anybody else (without the
  // action Therma, On Edge went from 64 to 75% in Quick Quota).
  still: [0, 0.25, 0.4],
  // Her ULT on the field (Justin: "six actions and an enhanced version of her ability, if six is too much take it off"):
  // `times` free uses this turn, each one goes straight to the strongest step and reaches further.
  ult: { times: 6, range: 5, charge: 60, uses: 2 }
};
export const hushOf = (u) => (u.status && u.status.hush ? u.status.hush.n : 0);
export const fireOf = (u) => (u.status && u.status.fired ? u.status.fired : 0);
export const glassesMult = (u) => (1 - GLASSES.calm[hushOf(u)]) * (1 + GLASSES.fire[fireOf(u)]);
export const stillOf = (u) => (u.status && u.status.still ? u.status.still.n : 0);
const pct = (list) => list.slice(1).map((v) => Math.round(v * 100));
const [c1, c2] = pct(GLASSES.calm), [f1, f2] = pct(GLASSES.fire), [s1, s2] = pct(GLASSES.still);
export const ALONE_TEXT = `If nobody else of yours is left, she can talk to herself: fire up, or calm down and take ${s1}% less damage until her next turn (${s2}% if she does it again), free of Mark, Calm and the like.`;
export const GLASSES_ABILITY = {
  id: 'glasses', name: 'Glasses Off', kind: 'either', cost: GLASSES.cost, range: GLASSES.range,
  desc: `Pick somebody within ${GLASSES.range} tiles, the person closest to them hears it too. Enemies calm down: ${c1}% less damage through their next turn, ${c2}% if you do it again. Your own fire up: +${f1}% damage this turn, +${f2}% if you do it again. ${ALONE_TEXT}`
};
export const GLASSES_FREE = {   // while u.drug (free uses left) is up
  ...GLASSES_ABILITY, cost: 0, again: true, range: GLASSES.ult.range,
  desc: `Free this turn: reaches ${GLASSES.ult.range} tiles and goes straight to ${c2}% less damage for enemies, +${f2}% damage for your own. Two people at once.`
};
export const HUMAN_DRUG = {
  id: 'humanDrug', name: 'Human Drug', kind: 'self', charge: GLASSES.ult.charge, uses: GLASSES.ult.uses, short: `${GLASSES.ult.times} free, stronger Glasses Off`,
  desc: `She stops holding back. This turn she can use Glasses Off ${GLASSES.ult.times} more times for free, from ${GLASSES.ult.range} tiles away, two people each time, and it goes straight to full strength: enemies deal ${c2}% less damage, your own deal +${f2}%.`
};
