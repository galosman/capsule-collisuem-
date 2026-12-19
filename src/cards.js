// Capsule Coliseum — deck cards. Pure data + helpers (no DOM), so it is unit-testable.
// A card has levels 1..max. Owning a duplicate levels it up. Equipped cards boost your team at match start.

export const RARITY = { common: { weight: 60, color: '#9db8d8' }, uncommon: { weight: 30, color: '#7be0a2' }, rare: { weight: 10, color: '#ffc861' } };

export const CARDS = {
  vitality:    { name: 'Vitality',      icon: '❤', rarity: 'common',   max: 3, target: 'all',         text: (l) => `+${6 * l}% max HP, whole team`,           mod: (l) => ({ hpPct: 0.06 * l }) },
  sharpened:   { name: 'Sharpened',     icon: '⚔', rarity: 'common',   max: 3, target: 'all',         text: (l) => `+${2 * l} ATK, whole team`,                mod: (l) => ({ atk: 2 * l }) },
  bulwark:     { name: 'Bulwark',       icon: '🛡', rarity: 'common',   max: 3, target: 'all',         text: (l) => `+${2 * l} DEF, whole team`,                mod: (l) => ({ def: 2 * l }) },
  keenEye:     { name: 'Keen Eye',      icon: '🎯', rarity: 'uncommon', max: 3, target: 'all',         text: (l) => `+${4 * l}% crit chance, whole team`,       mod: (l) => ({ crit: 0.04 * l }) },
  emberCore:   { name: 'Ember Core',    icon: '🔥', rarity: 'uncommon', max: 3, target: 'flameDragon', text: (l) => `Flame Dragon +${5 * l} ATK`,               mod: (l) => ({ atk: 5 * l }) },
  mirrorShield:{ name: 'Mirror Shield', icon: '✦', rarity: 'uncommon', max: 3, target: 'ironKnight',  text: (l) => `Iron Knight counter +${12 * l}% damage`,    mod: (l) => ({ counter: 0.12 * l }) },
  tidalVeil:   { name: 'Tidal Veil',    icon: '🌊', rarity: 'uncommon', max: 3, target: 'seaSerpent',  text: (l) => `Sea Serpent +${3 * l} DEF, +${4 * l} ATK`, mod: (l) => ({ def: 3 * l, atk: 4 * l }) },
  venomEdge:   { name: 'Venom Edge',    icon: '☠', rarity: 'uncommon', max: 3, target: 'shadowFiend', text: (l) => `Shadow Fiend +${7 * l}% crit, +${2 * l} ATK`, mod: (l) => ({ crit: 0.07 * l, atk: 2 * l }) },
  thornBark:   { name: 'Thorn Bark',    icon: '🌿', rarity: 'uncommon', max: 3, target: 'forestGolem', text: (l) => `Forest Golem +${3 * l} ATK, forest heal +${4 * l}`, mod: (l) => ({ atk: 3 * l, forestHeal: 4 * l }) },
  swiftWings:  { name: 'Swift Wings',   icon: '🪽', rarity: 'rare',     max: 1, target: 'all',         text: () => 'All units walk 1 tile further',             mod: () => ({ move: 1 }) },
  windrunner:  { name: 'Windrunner',    icon: '💨', rarity: 'rare',     max: 1, target: 'all',         text: () => 'Special moves cost 1 AP instead of 2',      mod: () => ({ specialCost: 1 }) }
};

export const CARD_IDS = Object.keys(CARDS);
export const starterCollection = () => ({ vitality: 1, sharpened: 1, bulwark: 1 });
export const BASE_SLOTS = 3;
export const slotsForWins = (wins) => Math.min(5, BASE_SLOTS + (wins >= 2 ? 1 : 0) + (wins >= 5 ? 1 : 0));

const applies = (card, type) => card.target === 'all' || card.target === type;

// Combine the equipped cards into one stat-modifier for a monster type. cards: [{id, level}]
export function modFor(cards, type) {
  const m = { hpPct: 0, atk: 0, def: 0, crit: 0, counter: 0, forestHeal: 0, move: 0, specialCost: null };
  for (const { id, level } of cards || []) {
    const card = CARDS[id];
    if (!card || !applies(card, type)) continue;
    const x = card.mod(Math.max(1, Math.min(card.max, level || 1)));
    for (const k of ['hpPct', 'atk', 'def', 'crit', 'counter', 'forestHeal', 'move']) m[k] += x[k] || 0;
    if (x.specialCost !== undefined) m.specialCost = m.specialCost === null ? x.specialCost : Math.min(m.specialCost, x.specialCost);
  }
  return m;
}
export const isEmptyMod = (m) => !m.hpPct && !m.atk && !m.def && !m.crit && !m.counter && !m.forestHeal && !m.move && m.specialCost === null;

// n distinct card offers, weighted by rarity, skipping cards already at max level.
export function rewardChoices(n, rng, collection) {
  const pool = CARD_IDS.filter((id) => (collection[id] || 0) < CARDS[id].max);
  const out = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((t, id) => t + RARITY[CARDS[id].rarity].weight, 0);
    let r = rng() * total, pick = pool[pool.length - 1];
    for (const id of pool) { r -= RARITY[CARDS[id].rarity].weight; if (r <= 0) { pick = id; break; } }
    out.push(pick); pool.splice(pool.indexOf(pick), 1);
  }
  return out;
}

// Random cards for the Hard AI, scaled to the player's deck size.
export function randomDeck(n, rng) {
  const ids = [...CARD_IDS]; const out = [];
  while (out.length < n && ids.length) {
    const id = ids.splice(Math.floor(rng() * ids.length), 1)[0];
    out.push({ id, level: 1 + (CARDS[id].max > 1 && rng() < 0.4 ? 1 : 0) });
  }
  return out;
}
