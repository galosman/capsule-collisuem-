// ULTs you find in Story mode (v2.174, Justin 2026-12-26: "introduce the ult drop system for your main story commander").
// Pure data + rules of finding them, no DOM. Every name, number and chance is here and is Claude's pick: change them freely.
//   - Whoever leads your story squad can carry ONE of these instead of their own ULT (the starter one in chapters).
//   - A boss gives its own for sure, the first time you beat it. Bosses you beat before this existed count too.
//   - Every won city pack has PACK.chance to give that city's ULT, and gives it for sure on win number PACK.sure without it.
//   - One comes with your level in Story mode (`from.level`).
//   - Secret ones are shown as ??? with a hint. Nothing ever drops twice.
//   - Only in fights with a level (storyPassive.js FIGHTS): never in prologues, Level 5 or the free modes.
// Three of them are AURAS around the commander (Justin's names, "easier to remember"): white = medic, fire = attack, tree =
// defense. All last 3 turns and every one has a price you feel.
// Adding one = an entry here. `ult.id` says what it does (rules.js performUlt), `ult.kind` how it is aimed (row | fallen |
// enemy | area | self), `color` paints its effect (main.js ultScene). An effect that exists already needs nothing else.
// Tune with: node tools/ult-sim.mjs, node tools/boss-sim.mjs 60 serpent, ULT=<id> node tools/boss-sim.mjs 60.
export const PACK = { chance: 0.1, sure: 10 };
export const QUICK_WIN = 2;   // "Stolen Minute": a city fight won in this many rounds or fewer

export const DROPS = {
  // the five cities
  lastMarch: { from: { pack: 'ash' }, color: 0xd8f0ff,
    ult: { id: 'lastMarch', name: 'Last March', kind: 'self', charge: 110, short: 'A free move + attack for everybody', desc: 'Everybody of yours gets one free move and one free attack this turn.' } },
  resurrection: { from: { pack: 'khe' }, color: 0xfff0b0,
    ult: { id: 'resurrection', name: 'Resurrection', kind: 'fallen', charge: 70, short: 'One of your fallen gets back up', desc: 'One of your fallen gets back up at 50% health next to your commander, shielded, and can act right away.' } },
  curfew: { from: { pack: 'the' }, color: 0xb8a8ff,
    ult: { id: 'curfew', name: 'Curfew', kind: 'area', size: 3, fixed: true, effect: 'calm', charge: 65, uses: 2, short: 'Enemies in a 3×3 can\'t attack', desc: 'Enemies in a 3×3 you choose can\'t attack or use abilities on their next turn.' } },
  treeAura: { from: { pack: 'mar' }, color: 0x5fd07a,
    ult: { id: 'treeAura', name: 'Tree Aura', kind: 'self', aura: 'tree', r: 2, cut: 0.35, turns: 3, charge: 75, short: 'Your circle takes 35% less, you stand', desc: 'For 3 turns your commander takes root: everybody of yours within 2 tiles takes 35% less damage and can\'t be pushed. The price: your commander can\'t move, not even out of a boss attack.' } },
  whiteAura: { from: { pack: 'sou' }, color: 0xf4fbff,
    ult: { id: 'whiteAura', name: 'White Aura', kind: 'self', aura: 'white', shout: 'FIELD MEDIC!', r: 1, heal: 14, turns: 3, charge: 70, short: 'You run, your circle heals', desc: 'Field medic! For 3 turns your commander moves 2 tiles for 1 AP and carries a healing circle: everybody of yours next to them heals 14 now and at the start of your turns. The price: you run around where they can hit you.' } },
  // the bosses
  tombSeal: { from: { boss: 'khe-boss' }, who: 'Ankhara', color: 0x46e0a0,
    ult: { id: 'tombSeal', name: 'Seal of the Tomb', kind: 'enemy', charge: 60, uses: 2, short: 'Freezes one enemy for a turn', desc: 'Freezes one enemy until your next turn: no moving, no attacks, no abilities. Commanders and bosses shrug it off.' } },
  rally: { from: { boss: 'the-mayor' }, who: 'Mayor Therma', color: 0xff6aa8,
    ult: { id: 'rally', name: 'Rally', kind: 'self', charge: 95, short: '+25% damage, +1 move, 2 turns', desc: 'Your whole squad deals +25% damage and moves 1 tile further, this turn and the next.' } },
  steamCurtain: { from: { boss: 'mar-boss' }, who: 'The Auctioneer', color: 0xbfdcff,
    ult: { id: 'steamCurtain', name: 'Steam Curtain', kind: 'self', charge: 100, short: 'Nobody can target you for a turn', desc: 'Steam hides your whole side until your next turn: nobody can be targeted. Attacks shown on the ground still land.' } },
  tidalWave: { from: { boss: 'serpent' }, who: 'Harbor Serpent', color: 0x3fb8ff,
    ult: { id: 'tidalWave', name: 'Tidal Wave', kind: 'row', rows: 3, dmg: 16, charge: 80, short: 'Hits three whole rows', desc: 'A wave rolls over three rows side by side: every enemy in them takes 16 damage.' } },
  closingTime: { from: { boss: 'beak' }, who: 'London Beak', color: 0xe0304a,
    ult: { id: 'closingTime', name: 'Closing Time', kind: 'self', under: 0.25, charge: 80, short: 'Fells everybody under 25%', desc: 'Every enemy at 25% health or less falls at once. Commanders and bosses don\'t.' } },
  // your own level (storyPassive.js)
  fireAura: { from: { level: 5 }, color: 0xff7a2a,
    ult: { id: 'fireAura', name: 'Fire Aura', kind: 'self', aura: 'fire', atk: 28, def: -8, hp: 40, weak: 0.25, turns: 3, charge: 90, short: 'You fight, your squad gets weaker', desc: 'For 3 turns your commander fights in person: 28 more ATK, 40 more health and 2 tiles per move, but 8 less DEF. The price: the rest of your squad deals 25% less damage meanwhile.' } },
  quotaDome: { from: { level: 8 }, color: 0xffc23a,   // numbers in domes.js
    ult: { id: 'quotaDome', name: 'Quota Dome', kind: 'area', size: 3, fixed: true, effect: 'dome', charge: 60, uses: 2, short: 'A 3×3 dome nothing can break, 1 turn', desc: 'A dome over a 3×3 you choose, for 1 enemy turn. Nothing can break it, nobody gets in or out. The price: everybody inside loses 9 health when your turn starts, but your people inside gain attack and defense for 2 turns. Bosses and commanders can\'t be locked in.' } },
  // the secrets
  inkStorm: { from: { secret: 'ink' }, hint: 'Somebody out there shimmers. Catch them.', color: 0x9a7cff,
    ult: { id: 'inkStorm', name: 'Ink Storm', kind: 'area', size: 5, fixed: true, effect: 'ink', dmg: 8, charge: 75, short: 'A 5×5 that hurts and marks', desc: 'Ink rains on a 5×5 you choose: enemies in it take 8 damage and are marked, so your next hits on them do +25%.' } },
  stolenMinute: { from: { secret: 'quick' }, hint: 'Be done before they look at their watch.', color: 0xffd75a,
    ult: { id: 'stolenMinute', name: 'Stolen Minute', kind: 'self', ap: 2, charge: 75, uses: 2, short: 'They get 2 AP less next turn', desc: 'You take a minute off their watch: the enemy has 2 AP less on their next turn.' } }
};
export const DROP_IDS = Object.keys(DROPS);
export const isDrop = (id) => typeof id === 'string' && Object.hasOwn(DROPS, id);
export const dropUlt = (id) => (isDrop(id) ? DROPS[id].ult : null);
export const CITY_NAMES = { ash: 'Ashford', khe: 'Khemet', the: 'Therma City', mar: 'the Black Market', sou: 'the South' };
export const cityOfFight = (fight) => { const p = String(fight).slice(0, 3); return CITY_NAMES[p] && String(fight)[3] === '-' ? p : null; };
const byFrom = (k, v) => DROP_IDS.find((id) => DROPS[id].from[k] === v) || null;
export const bossDrop = (fight) => byFrom('boss', fight);
export const cityDrop = (fight) => (bossDrop(fight) ? null : byFrom('pack', cityOfFight(fight)));

// Where it comes from, in words. `dry` = wins in that city without it.
export function sourceText(id, dry = 0) {
  const d = DROPS[id], f = d.from;
  if (f.boss) return 'Beat ' + d.who + '.';
  if (f.level) return 'Reach level ' + f.level + ' in Story mode.';
  if (f.secret) return d.hint;
  const left = PACK.sure - dry;
  return 'City fights in ' + CITY_NAMES[f.pack] + ', ' + Math.round(PACK.chance * 100) + '% per win, for sure ' + (left > 1 ? 'within ' + left + ' wins.' : 'with the next win.');
}
// What is due without a roll: your level's, and those of bosses beaten before there were drops. beaten(fight) → boolean.
export const owedDrops = (owned, beaten, level = 1) => DROP_IDS.filter((id) => { const f = DROPS[id].from; return !owned.includes(id) && (f.boss ? beaten(f.boss) : f.level ? level >= f.level : false); });
// What one WON fight gives: { got: [ids], dry: the new counter of that city or null }.
//   run = { fight, rounds, ink: an Ink-Touched was caught }, owned = ids you have, dry = wins in that city without its ULT.
export function rollDrops(run, owned, dry = 0, rng = Math.random) {
  const got = [], add = (id) => { if (id && !owned.includes(id) && !got.includes(id)) got.push(id); };
  add(bossDrop(run.fight));
  const c = cityDrop(run.fight); let next = null;
  if (c && !owned.includes(c)) { next = dry + 1; if (next >= PACK.sure || rng() < PACK.chance) { add(c); next = 0; } }
  if (cityOfFight(run.fight) && !bossDrop(run.fight)) {
    if (run.ink) add(byFrom('secret', 'ink'));
    if (run.rounds <= QUICK_WIN) add(byFrom('secret', 'quick'));
  }
  return { got, dry: next };
}
