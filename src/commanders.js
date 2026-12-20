// Commanders (from Justin's anime "Quota"): leaders that replace a team's Symbol on the board.
// Pure data only; the mechanics live in rules.js (passives, ULT meter, ultimates).
// They are not playable units: same HP / rules as the Symbol, destroying one wins the match.

export const ULT_MAX = 100;   // default meter size; a commander may set ult.charge (bigger = slower ULT)
// Meter gain: per HP of damage your monsters deal / take, and per monster of yours KO'd.
export const ULT_GAIN = { dealt: 0.3, taken: 0.22, ko: 16 };

export const COMMANDERS = {
  cleo: {
    id: 'cleo', name: 'Cleo', district: 'Khemet', colors: { primary: '#E08A2E', accent: '#2A2018', glow: 0xff8a2a },
    unlockAt: 0,
    // v2.33 rework (Justin): her staff rewrites quotas — what people are, not how hard they hit.
    passive: { name: 'Sun-Called', desc: 'Your monsters deal +10% damage, your humans +15%. Everyone gets +1 move on your first turn.' },
    ult: { id: 'rewrite', name: 'Rewrite the Quota', kind: 'area', charge: 70, maxSize: 3, desc: 'Pick a square (1×1, 2×2 or 3×3) anywhere on the board and one effect. Every monster and human inside, friend or foe, becomes the element you choose, or grows wings and flies. Your own units caught in it also hit +15% harder. Lasts until the end of your second turn after casting.' }
  },
  // The old Cleo kit (Fire +10%, Sands of the Dead), kept for the ladder rival and the Khemet boss that borrow it.
  // Not in COMMANDER_IDS, so it can't be picked.
  solar: {
    id: 'solar', name: 'Solar Dynasty', district: 'Khemet', colors: { primary: '#E08A2E', accent: '#2A2018', glow: 0xff8a2a },
    unlockAt: 99, hidden: true,
    passive: { name: 'Solar Dynasty', desc: 'Fire monsters deal +10% ATK.' },
    ult: { id: 'sands', name: 'Sands of the Dead', kind: 'row', charge: 70, desc: 'A molten rift splits a row you choose: every enemy in it (Commander included) takes 24 damage now and burns for 12 at the start of each of their next 2 turns.' }
  },
  therma: {
    id: 'therma', name: 'Therma', district: 'Azurea', colors: { primary: '#5FA8E8', accent: '#141A2A', glow: 0x6ec8ff },
    unlockAt: 0,
    passive: { name: 'Mistwalker', desc: 'Stride monsters get +1 move.' },
    ult: { id: 'fogfall', name: 'Fogfall', kind: 'self', charge: 185, desc: 'Fog hides your whole team: enemies cannot target or damage your units during their next turn.' }
  },
  kael: {
    id: 'kael', name: 'Kael', district: 'Cyber District', colors: { primary: '#38E6F0', accent: '#E040C8', glow: 0x38e6f0 },
    unlockAt: 3,
    passive: { name: 'Uplink', desc: '+1 AP on every 3rd turn of yours.' },
    ult: { id: 'overclock', name: 'Overclock', kind: 'self', charge: 90, desc: 'Double AP: gain a full extra set of AP this turn.' }
  },
  seraphina: {
    id: 'seraphina', name: 'Seraphina', district: 'The Sanctum', colors: { primary: '#F4E2A8', accent: '#FFFFFF', glow: 0xfff0b0 },
    unlockAt: 4,
    passive: { name: 'Grace', desc: 'At the start of your turn, every monster of yours heals 12 HP.' },
    ult: { id: 'resurrection', name: 'Resurrection', kind: 'fallen', charge: 40, desc: 'Revive one fallen monster at 50% HP next to your Commander, shielded (its next hit is halved). It can act this turn.' }
  },
  orphan: {
    id: 'orphan', name: 'Orphan Man', district: 'The Outskirts', colors: { primary: '#8C8C96', accent: '#1A1A1F', glow: 0xd8f0ff },
    unlockAt: 5,
    passive: { name: 'Nothing Left to Lose', desc: 'Each time one of your monsters falls, the rest gain +2 ATK (up to +4).' },
    ult: { id: 'lastMarch', name: 'Last March', kind: 'self', charge: 130, desc: 'Every monster of yours gets one free move and one free attack this turn.' }
  },
  // Phattra (v2.19, Justin's design): a cooldown active instead of a once-per-match meter ULT.
  phattra: {
    id: 'phattra', name: 'Phattra', district: 'West Side', title: 'Disruptor · Cunning Tactician', colors: { primary: '#E2B84A', accent: '#1E8C62', glow: 0x46e0a0 },
    unlockAt: 0,
    passive: { name: 'No One\'s Vessel', desc: 'Your monsters get +1 move, and deal +15% damage when they attack after moving 2+ tiles that turn.' },
    ult: { id: 'lifeBreak', name: 'Life-Break', kind: 'enemy', cooldown: 3, desc: 'Freeze one enemy monster or the enemy Commander until your next turn: it cannot move, attack, use abilities, parry or counter (a frozen Commander cannot use its ULT). Ready again 3 turns later.' },
    bio: 'A sharp-tongued West Side refugee whom Cleo took in, named, and dressed in Khemet\'s gold, only to treat her as a vessel. Breaking free from her mentor\'s shadow, Phattra fights with the same cunning ruthlessness Cleo taught her, turning stolen Khemet tactics and her Life-Break freeze against anyone trying to cage her again.'
  }
};
export const COMMANDER_IDS = ['cleo', 'therma', 'phattra', 'kael', 'seraphina', 'orphan'];
// unlockAt = ladder stages cleared (Therma + Cleo are the starters). Since v2.14 the ladder opponents are
// their own rivals (ladderRivals.js), which borrow these kits under their own names.
// Later: Silas, Kai, Jacob. (Phattra joined in v2.21 as a starter.)
export const STARTER_COMMANDERS = COMMANDER_IDS.filter((id) => COMMANDERS[id].unlockAt === 0);
export const commanderOf = (id) => COMMANDERS[id] || null;
// Meter needed for this commander's ULT.
export const ultCharge = (id) => (COMMANDERS[id] && COMMANDERS[id].ult.charge) || ULT_MAX;
// Turns between uses for a cooldown active (Phattra's Life-Break); 0 = a normal once-per-match ULT.
export const ultCooldown = (id) => (COMMANDERS[id] && COMMANDERS[id].ult.cooldown) || 0;

// Tunables for passives and ultimates (balance lives here).
export const CMD = {
  cleoFireAtk: 0.10,
  cleoRushMove: 1,
  cleoDmg: 0.10, cleoHumanDmg: 0.15,   // Sun-Called damage
  rewriteTurns: 3,           // shifts / wings count down on the caster's turns: this one and her next two
  rewriteAtk: 0.15,          // your own units caught in Rewrite the Quota hit +15% harder while shifted / winged
  rewriteEls: ['Fire', 'Water', 'Wood', 'Light', 'Dark', 'Neutral'],
  thermaStrideMove: 1,
  kaelEvery: 3, kaelBonusAp: 1,
  seraphinaHeal: 12,
  orphanRage: 2, orphanRageMax: 4,
  sandsHit: 24, sandsBurn: 12, sandsTurns: 2,
  resurrectFrac: 0.5,
  phattraMove: 1, phattraDash: 0.15, phattraDashTiles: 2
};
