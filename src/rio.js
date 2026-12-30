// Rio, bounty hunter and gunslinger (v2.240, Justin's concept 2026-12-30: "Rival to Kael, on Therma's S-Class quota deviant fugitive list").
// ALL his numbers and words. Justin's: who he is, the four moves and their names. Claude's picks: how exactly each one works, the numbers,
// two squad slots. Free modes only, not part of Story mode yet (HUMAN_UNLOCK in humansData.js): his story waits, write no scenes for him.
//  - Fan the Hammer   his normal attack, three shots (multiHit.js), timed with Draw & Release (shots.js `hold`, its first owner)
//  - Bounty Mark      one contract at a time (`u.contract` on Rio = the unit id). First attack each turn that hits it = a short free walk,
//                     and Dead-Eye finds it anywhere. Justin's note said "bonus ULT charge OR a reposition": this is the reposition.
//  - Quick-Draw       `status.watch` {dir, shots}: a straight line; the first enemy who WALKS onto it before Rio's next turn is shot at (laneShot,
//                     performMove in rules.js). Pushes, swaps and dives don't set it off, neither does somebody who already stood there.
//  - Dead-Eye         ULT, `play: 'deadeye'`
// Kept for later, not built: random effects from the bounties he caught (burn, blink, AP theft, short hop).
export const RIO = { slip: 2, watchDmg: 1.2 };   // tiles of the free walk; the reaction shot against a normal attack
export const RIO_UNITS = {
  rio: {
    name: 'Rio', element: 'Neutral', human: true, roster: true, foe: true, squadCost: 2, hp: 118, atk: 25, def: 13, move: 3, range: 3, crit: 0.1, movement: 'stride',
    model: 'rio', coat: 0x5a4a30, hat: 0x4a3a26, unitClass: 'ranger', skillTag: 'DRAW & RELEASE', shot: 'hold', aim: { acc: 0.6, miss: 0.85, green: 2, gold: 3 }, slips: true,
    role: 'Bounty Hunter',
    trait: 'Human (Neutral). Takes 2 squad slots. S-Class on Mayor Therma\'s list, and every bounty he catches leaves something behind on him. Fan the Hammer: his attack is three shots in a row.',
    ability: { id: 'bounty', name: 'Bounty Mark', kind: 'enemy', cost: 1, range: 5, quick: true, once: true, desc: 'Puts a contract on an enemy within 5 tiles, the commander too. It stays until they fall or he picks somebody else. Once per turn, after his first attack that hits them, he may walk up to 2 tiles for free. Dead-Eye finds them anywhere. Once per turn, doesn\'t use up an action.' },
    ability2: { id: 'quickDraw', name: 'Quick-Draw', kind: 'line', cost: 2, length: 5, once: true, color: 0xffb03a, desc: 'Aims down a straight line, 5 tiles long, until his next turn. The first enemy who walks onto it is shot for 120% damage on the spot (no counter). Tall obstacles block the line. Stunning or freezing him stops it. Once per turn.' }
  }
};
export const DEAD_EYE = {
  id: 'deadEye', play: 'deadeye', name: 'Dead-Eye', kind: 'self', slots: 2, charge: 80, uses: 1, radius: 4, dmg: 14, marked: 32, color: 0xff7a2a,
  short: 'Shoots everybody in sight, the contract hardest',
  desc: 'The cursed arm takes over: 14 damage to every enemy he can see within 4 tiles. Whoever his contract is on takes 32 instead, wherever they are, walls or not.'
};
