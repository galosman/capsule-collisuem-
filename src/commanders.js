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
  }
};
export const COMMANDER_IDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan'];
// Ladder opponents, stage 1..5 (Orphan Man is the final boss). unlockAt = stages cleared, so beating a
// commander on the ladder unlocks them: Therma + Cleo (stages 1-2) are the starters.
export const LADDER_COMMANDERS = ['therma', 'cleo', 'kael', 'seraphina', 'orphan'];
// Later: Phattra, Silas, Kai, Jacob.
export const STARTER_COMMANDERS = COMMANDER_IDS.filter((id) => COMMANDERS[id].unlockAt === 0);
export const commanderOf = (id) => COMMANDERS[id] || null;
// Meter needed for this commander's ULT.
export const ultCharge = (id) => (COMMANDERS[id] && COMMANDERS[id].ult.charge) || ULT_MAX;

// Tunables for passives and ultimates (balance lives here).
export const CMD = {
  cleoFireAtk: 0.10,
  thermaStrideMove: 1,
  kaelEvery: 3, kaelBonusAp: 1,
  seraphinaHeal: 12,
  orphanRage: 2, orphanRageMax: 4,
  sandsHit: 24, sandsBurn: 12, sandsTurns: 2,
  resurrectFrac: 0.5
};
