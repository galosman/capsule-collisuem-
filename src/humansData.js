// Capsule Coliseum — Quota humans (v2.19, Justin's design). Four people trapped in Quota's dark world who fight
// with gear and tech, not magic: element "Neutral" (no advantage or weakness either way, a cog icon instead of an
// element icon). Plus the Scrapper's barricade, a destructible prop that is NOT a monster (isProp).
// Imports nothing from the game: rules.js merges HUMANS_CONFIG into CONFIG.monsters. THREE is passed in for the
// meshes, so this file also loads in Node tests.

export const NEUTRAL = 'Neutral';
export const GEAR_ICON = '⚙';

export const HUMANS = {
  scrapper: {
    name: 'Slum Scrapper', element: NEUTRAL, human: true, hp: 88, atk: 20, def: 15, move: 3, range: 1, crit: 0.05, model: 'scrapper',
    role: 'Utility', trait: 'Human (Neutral: no element edge either way). Cheap, scrappy fighter who builds cover.',
    ability: { id: 'barricade', name: 'Scrap Barricade', kind: 'build', cost: 2, once: true, desc: 'Builds a barricade on an adjacent empty tile. It blocks movement and ranged shots and can be destroyed (32 HP). Max 1 at a time.' }
  },
  thug: {
    name: 'Black Market Thug', element: NEUTRAL, human: true, hp: 116, atk: 28, def: 8, move: 2, range: 1, crit: 0.08, model: 'thug',
    role: 'Bruiser', trait: 'Human (Neutral). Hits hard and soaks hits with his HP, but his DEF is paper thin.',
    ability: { id: 'stim', name: 'Contraband Stim', kind: 'self', cost: 1, atkMult: 1.4, hpCost: 0.1, quick: true, desc: '+40% ATK for the rest of this turn. Costs 10% of his max HP. Doesn\'t use up one of his two actions.' }
  },
  bountyHunter: {
    name: 'Quota Bounty Hunter', element: NEUTRAL, human: true, hp: 60, atk: 18, def: 7, move: 2, range: 4, crit: 0.1, model: 'bountyHunter',
    role: 'Sniper', trait: 'Human (Neutral). Shoots from 4 tiles away; very fragile up close.',
    ability: { id: 'mark', name: 'Mark Target', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Marks an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  },
  enforcerRecruit: {
    name: 'Enforcer Recruit', element: NEUTRAL, human: true, hp: 106, atk: 19, def: 25, move: 2, range: 1, crit: 0.03, model: 'enforcerRecruit',
    role: 'Frontline tank', trait: 'Human (Neutral). Heavy armour, steady HP, modest damage.',
    ability: { id: 'baton', name: 'Shock Baton', kind: 'enemy', cost: 4, range: 1, mult: 1.3, once: true, desc: 'Heavy hit on an adjacent enemy (no counter) that stuns it: it skips its next turn. Once per turn.' }
  }
};
export const HUMAN_IDS = Object.keys(HUMANS);

// The Scrapper's barricade. Not a monster: not in the roster, never counts for a wipeout, cannot act.
export const BARRICADE = {
  name: 'Scrap Barricade', element: NEUTRAL, hp: 32, atk: 0, def: 12, move: 0, range: 0, crit: 0, model: 'barricade',
  isProp: true, lavaImmune: true, role: 'Cover', trait: 'Blocks movement and ranged shots. Destroy it to clear the way.'
};

// How each human joins your roster. recruit = beat their wild encounter in Explore Ashford (the Thug can also be
// bought from the Capsule Trader); stage = number of Coliseum Ladder stages cleared.
export const HUMAN_UNLOCK = {
  scrapper: { recruit: true, how: 'Beat the Scrapper Gang in Explore Ashford to recruit him.' },
  thug: { recruit: true, price: 150, how: 'Beat the Black Market Crew in Explore Ashford, or buy him from the Capsule Trader.' },
  bountyHunter: { stage: 2, how: 'Clear Coliseum Ladder stage 2 to unlock.' },
  enforcerRecruit: { stage: 3, how: 'Clear Coliseum Ladder stage 3 to unlock.' },
  kaelYoung: { recruit: true, how: 'Finish Kael\'s prologue, Aethel Harbor, in Story mode to unlock him.' },
  londonBeak: { stage: 4, how: 'Clear Coliseum Ladder stage 4 to unlock.' },
  lucienHealer: { stage: 4, how: 'Clear Coliseum Ladder stage 4, when Seraphina joins you, to unlock her best friend.' },
  thermaMoods: { recruit: true, how: 'In Story mode only as your commander.' },
  valen: { recruit: true, how: 'He isn\'t on your side in Story mode.' },
  firstMaiden: { recruit: true, how: 'She isn\'t on your side in Story mode.' },
  cassius: { recruit: true, how: 'He isn\'t on your side in Story mode.' },
  ...Object.fromEntries(['kael', 'seraphina', 'orphan', 'cleo', 'phattra'].map((id) => [id, { recruit: true, how: 'In Story mode only as your commander.' }])),   // v2.226 heroes.js
  kwame: { recruit: true, how: 'He isn\'t on your team in Story mode yet.' },
  sora: { recruit: true, how: 'She isn\'t on your team in Story mode yet.' },
  sphinxBull: { recruit: true, how: 'They aren\'t on your team in Story mode.' },
  rio: { recruit: true, how: 'He isn\'t on your team in Story mode.' }
};

export const HUMANS_CONFIG = { ...HUMANS, barricade: BARRICADE };

// v2.33 Cleo's West Side devotees (Justin's art + spec): Khemet humans, also Neutral. Kept apart from HUMANS so
// the roster order (and Edit Team) stays as it was; rules.js merges them after Rimeback.
export const DEVOTEES = {
  horusBlade: {
    name: 'Horus Blade', element: NEUTRAL, human: true, devotee: true, hp: 96, atk: 27, def: 14, move: 3, range: 1, crit: 0.1, model: 'horusBlade',
    role: 'Duelist', trait: 'Human (Neutral). A hooded blade of the West Side; the Eye of Horus sees the gaps in any armour.',
    ability: { id: 'horusStrike', name: 'Horus Strike', kind: 'enemy', cost: 3, range: 1, mult: 1.2, pierce: 0.5, desc: 'A 1.2x strike on an adjacent enemy that ignores half its DEF (no counter).' }
  },
  compassScout: {
    name: 'Compass Scout', element: NEUTRAL, human: true, devotee: true, movement: 'stride', hp: 82, atk: 21, def: 13, move: 3, range: 1, crit: 0.08, model: 'compassScout',
    role: 'Pathfinder', trait: 'Human (Neutral). Strides 2 tiles at a time; her compass always finds a way back to a friend.',
    ability: { id: 'waypoint', name: 'Waypoint', kind: 'ally', cost: 2, range: 4, desc: 'Swaps places with an ally within 4 tiles (no line of sight needed). Not the Commander, Symbol or a 2-tile Colossus.' }
  },
  veiledSpy: {
    name: 'Veiled Spy', element: NEUTRAL, human: true, devotee: true, hp: 64, atk: 17, def: 9, move: 3, range: 3, crit: 0.08, model: 'veiledSpy',
    role: 'Spotter', trait: 'Human (Neutral). Shoots from 3 tiles; her spyglass finds the one moment a target is open.',
    ability: { id: 'spot', name: 'Spotted', kind: 'enemy', cost: 2, range: 5, dmgMult: 2, turns: 2, desc: 'Spots an enemy in sight within 5 tiles: the next hit your team lands on it deals DOUBLE damage. Fades after your next turn. Not on the Commander/Symbol.' }
  },
  trayServant: {
    name: 'Tray Servant', element: NEUTRAL, human: true, devotee: true, hp: 78, atk: 16, def: 12, move: 3, range: 1, crit: 0.05, model: 'trayServant', hiddenDagger: 2,
    role: 'Support', trait: 'Human (Neutral). Hidden Dagger: her FIRST attack of the match deals double damage.',
    ability: { id: 'offering', name: 'Offering', kind: 'ally', cost: 1, range: 1, heal: 18, desc: 'Heals an adjacent ally 18 HP and clears stun, freeze, burn, Mark and Spotted.' }
  }
};
export const DEVOTEE_IDS = Object.keys(DEVOTEES);
// Each devotee joins after you beat one of the Khemet encounters (Explore Khemet).
Object.assign(HUMAN_UNLOCK, {
  compassScout: { recruit: true, how: 'Beat the Dune Stalkers in Explore Khemet to recruit her.' },
  veiledSpy: { recruit: true, how: 'Beat the Pyre Brood in Explore Khemet to recruit her.' },
  horusBlade: { recruit: true, how: 'Beat the Tomb Guard in Explore Khemet to recruit him.' },
  trayServant: { recruit: true, how: 'Defeat Ankhara, Warden of the Seal, in Explore Khemet to recruit her.' }
});

// v2.41 Orphan Man's cellar squad (Justin's notes + art): five orphans he trains as one tactical unit. Neutral
// humans with `orphan: true`. Squad passives live in rules.js: Cellar Squad (+2 DEF next to another orphan) and
// Kira's Natural Leader (+10% damage to orphans within 2 of her). Kira takes 2 team slots but stands on 1 tile.
export const ORPHANS = {
  kira: {
    name: 'Kira', element: NEUTRAL, human: true, orphan: true, squadCost: 2, hp: 145, atk: 26, def: 20, move: 3, range: 2, crit: 0.1, model: 'kira',
    role: 'Squad leader', leader: true,
    trait: 'Human (Neutral). The squad’s leader, 16. Smarter than Orphan Man in many things and an expert in every squad skill. Takes 2 team slots. Natural Leader: orphans within 2 tiles deal +10% damage. Her own Quota power is still sealed.',
    ability: { id: 'formation', name: 'Formation Call', kind: 'self', cost: 1, range: 2, desc: 'Every orphan within 2 tiles who already used their skill this turn gets that action back and can use it again.' }
  },
  talia: {
    name: 'Talia', element: NEUTRAL, human: true, orphan: true, movement: 'stride', hp: 80, atk: 23, def: 10, move: 4, range: 1, crit: 0.12, model: 'talia',
    role: 'Scout', trait: 'Human (Neutral). The scout, 14. Fast and fragile, twin knives, strides 2 tiles at a time.',
    ability: { id: 'hitRun', name: 'Hit & Run', kind: 'enemy', cost: 3, range: 1, mult: 1.0, desc: 'Slashes an adjacent enemy (no counter, no Pile-On), then her next move this turn is free.' }
  },
  bram: {
    name: 'Bram', element: NEUTRAL, human: true, orphan: true, hp: 142, atk: 21, def: 25, move: 2, range: 1, crit: 0.04, model: 'bram',
    role: 'Vanguard', trait: 'Human (Neutral). The vanguard, 16. Armoured tank who lifts rubble other people climb over. Slow.',
    ability: { id: 'holdLine', name: 'Hold the Line', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  ezra: {
    name: 'Ezra', element: NEUTRAL, human: true, orphan: true, hp: 60, atk: 21, def: 7, move: 2, range: 4, crit: 0.1, model: 'ezra', closeShot: 0.6,
    role: 'Marksman', trait: 'Human (Neutral). The marksman, 15. Shoots from 4 tiles; up close his shots deal only 60%.',
    ability: { id: 'longShot', name: 'Long Shot', kind: 'enemy', cost: 3, range: 6, mult: 1.2, desc: 'A 1.2x shot on an enemy in sight up to 6 tiles away. Can\'t be used with an enemy next to him.' }
  },
  jude: {
    name: 'Jude', element: NEUTRAL, human: true, orphan: true, hp: 80, atk: 19, def: 12, move: 3, range: 2, crit: 0.05, model: 'jude',
    role: 'Tech', trait: 'Human (Neutral). The tech, 14. Builds gadgets from scrap and can jam a Quota watch.',
    ability: { id: 'jam', name: 'Watch Jammer', kind: 'enemy', cost: 2, range: 3, turns: 2, desc: 'Jams an enemy within 3 tiles (no line of sight needed): no skills and 1 less move until the end of its next turn. Not the Commander.' }
  }
};
export const ORPHAN_IDS = Object.keys(ORPHANS);
for (const id of ORPHAN_IDS) HUMAN_UNLOCK[id] = { stage: 5, how: 'Clear all 5 Coliseum Ladder stages (when Orphan Man joins you) to unlock the cellar squad.' };

/* ------------------------------ 3D pieces ------------------------------ */
// Chibi capsule people on the usual team base. +z is the front. Shared geometries/materials per THREE instance.
const caches = new WeakMap();
function kit(THREE) {
  let c = caches.get(THREE);
  if (!c) { c = { geo: new Map(), mat: new Map() }; caches.set(THREE, c); }
  const geo = (k, make) => { if (!c.geo.has(k)) c.geo.set(k, make()); return c.geo.get(k); };
  const mat = (color, roughness = 0.6, metalness = 0.15, emissive = 0x000000, ei = 0.5) => {
    const k = [color, roughness, metalness, emissive, ei].join('|');
    if (!c.mat.has(k)) c.mat.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: ei }));
    return c.mat.get(k);
  };
  return {
    sphere: () => geo('s', () => new THREE.SphereGeometry(1, 14, 10)),
    cyl: () => geo('c', () => new THREE.CylinderGeometry(1, 1, 1, 10)),
    taper: () => geo('t', () => new THREE.CylinderGeometry(0.78, 1, 1, 10)),
    cone: () => geo('k', () => new THREE.ConeGeometry(1, 1, 8)),
    box: () => geo('b', () => new THREE.BoxGeometry(1, 1, 1)),
    torus: () => geo('o', () => new THREE.TorusGeometry(1, 0.16, 6, 18)),
    mat
  };
}

export function buildHumanMesh(THREE, id, team = 'player') {
  const K = kit(THREE);
  const body = new THREE.Group(), anim = [];
  const add = (g, m, [x, y, z], [sx, sy, sz], rot = [0, 0, 0], parent = body) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rot[0], rot[1], rot[2]);
    o.castShadow = true; parent.add(o); return o;
  };
  const skin = K.mat(0xd9a27c, 0.75, 0), hair = K.mat(0x3a2a1e, 0.8, 0), boot = K.mat(0x3b2a1e, 0.75, 0.05);
  const steel = K.mat(0xa4afbd, 0.4, 0.35), leather = K.mat(0x6a4426, 0.7, 0.05), cyan = K.mat(0x5ff2ff, 0.3, 0.2, 0x2fd8ff, 1.1);
  const teamMat = team === 'player' ? K.mat(0x7bc7ff, 0.3, 0.5, 0x0c5cbb) : K.mat(0xff8995, 0.3, 0.5, 0x790d25);
  // Shared figure: boots, legs, coat/torso, head. Returns nothing; callers add gear.
  const figure = (coat, legs, { coatLen = 0.5, wide = 1 } = {}) => {
    for (const s of [-1, 1]) { add(K.cyl(), legs, [s * 0.1, 0.32, 0], [0.075, 0.26, 0.075]); add(K.box(), boot, [s * 0.1, 0.2, 0.03], [0.12, 0.09, 0.19]); }
    add(K.taper(), coat, [0, 0.38 + coatLen / 2, 0], [0.24 * wide, coatLen, 0.2 * wide]);                 // coat skirt + torso
    add(K.sphere(), coat, [0, 0.38 + coatLen, 0], [0.24 * wide, 0.12, 0.2 * wide]);                       // shoulders
    for (const s of [-1, 1]) add(K.cyl(), coat, [s * 0.27 * wide, 0.7, 0], [0.065, 0.3, 0.065], [0, 0, s * 0.12]);   // arms
    add(K.sphere(), skin, [0, 1.06, 0.01], [0.15, 0.16, 0.15]);                                          // head
  };
  const eyes = () => { for (const s of [-1, 1]) add(K.sphere(), K.mat(0x1a1410, 0.5, 0), [s * 0.055, 1.08, 0.14], [0.022, 0.026, 0.015]); };
  const flatCap = (m) => { add(K.sphere(), m, [0, 1.16, -0.01], [0.17, 0.09, 0.17]); add(K.box(), m, [0, 1.15, 0.14], [0.24, 0.03, 0.12], [0.12, 0, 0]); };
  switch (id) {
    case 'scrapper': {     // brown patched coat, flat cap, pipe wrench, satchel
      const coat = K.mat(0x4a3b30, 0.85, 0.02), patch = K.mat(0x7a5a3a, 0.9, 0), cap = K.mat(0x5a4a38, 0.85, 0);
      figure(coat, K.mat(0x2e2a24, 0.8, 0));
      for (const [x, y, z] of [[0.17, 0.62, 0.15], [-0.19, 0.5, 0.13], [0.05, 0.78, 0.19]]) add(K.box(), patch, [x, y, z], [0.09, 0.08, 0.02]);
      flatCap(cap); eyes();
      for (const s of [-1, 1]) add(K.box(), hair, [s * 0.14, 1.04, 0.0], [0.04, 0.12, 0.12]);              // shaggy hair
      add(K.box(), K.mat(0x8a7a52, 0.85, 0), [-0.2, 0.52, 0.12], [0.16, 0.13, 0.08]);                     // satchel
      add(K.cyl(), leather, [0, 0.72, 0.17], [0.018, 0.5, 0.018], [0, 0, 0.85]);                           // strap
      const wrench = new THREE.Group(); wrench.position.set(0.33, 0.5, 0.1); wrench.rotation.z = -0.35; body.add(wrench);
      const rust = K.mat(0xa4542a, 0.6, 0.5);
      add(K.cyl(), rust, [0, 0, 0], [0.03, 0.42, 0.03], [0, 0, 0], wrench); add(K.box(), rust, [0.03, 0.22, 0], [0.13, 0.06, 0.06], [0, 0, 0], wrench);
      add(K.box(), steel, [0.06, 0.28, 0], [0.05, 0.08, 0.05], [0, 0, 0], wrench);
      break;
    }
    case 'thug': {         // dark brown leather coat, scar, crowbar, glowing cyan tech case, vials
      const coat = K.mat(0x3a2618, 0.6, 0.12);
      figure(coat, K.mat(0x262420, 0.8, 0), { wide: 1.15 });
      flatCap(K.mat(0x3d3a34, 0.85, 0)); eyes();
      add(K.box(), K.mat(0x8a2a24, 0.7, 0), [0.06, 1.07, 0.14], [0.02, 0.1, 0.01], [0, 0, 0.5]);         // scar
      for (let i = 0; i < 3; i++) add(K.cyl(), cyan, [-0.1 + i * 0.07, 0.8, 0.2], [0.022, 0.07, 0.022], [0.3, 0, 0.6]);   // vial bandolier
      const crow = new THREE.Group(); crow.position.set(-0.36, 0.55, 0.08); crow.rotation.z = 0.25; body.add(crow);
      add(K.cyl(), steel, [0, 0, 0], [0.025, 0.62, 0.025], [0, 0, 0], crow); add(K.cyl(), steel, [0.05, -0.31, 0], [0.025, 0.12, 0.025], [0, 0, 1.3], crow);
      const caseG = new THREE.Group(); caseG.position.set(0.4, 0.4, 0.1); caseG.rotation.y = -0.5; body.add(caseG);
      add(K.box(), K.mat(0x7a6438, 0.5, 0.4), [0, 0, 0], [0.26, 0.22, 0.14], [0, 0, 0], caseG);
      add(K.box(), steel, [0, 0.13, 0], [0.12, 0.04, 0.03], [0, 0, 0], caseG);
      const glow = add(K.box(), cyan, [-0.03, 0, 0.075], [0.15, 0.13, 0.02], [0, 0, 0], caseG);
      add(K.box(), K.mat(0xffa040, 0.3, 0.1, 0xff7a10, 1), [0.085, 0, 0.075], [0.04, 0.13, 0.022], [0, 0, 0], caseG);
      anim.push({ o: glow, kind: 'glow' });
      break;
    }
    case 'bountyHunter': { // hood, gas mask, cyan visor, cyber arm, rifle, torn red-lined cape
      const cloak = K.mat(0x3a3a30, 0.85, 0.02), red = K.mat(0x6a1a1a, 0.8, 0);
      figure(K.mat(0x34382c, 0.75, 0.05), K.mat(0x2c3028, 0.8, 0));
      add(K.cone(), cloak, [0, 0.62, -0.08], [0.34, 0.66, 0.24]);                                         // torn cape
      add(K.cone(), red, [0, 0.6, -0.1], [0.31, 0.6, 0.21]);
      for (const s of [-1, 0, 1]) add(K.cone(), cloak, [s * 0.18, 0.28, -0.14], [0.07, 0.14, 0.05], [Math.PI, 0, 0]);
      add(K.sphere(), cloak, [0, 1.11, -0.02], [0.2, 0.21, 0.2]);                                         // hood
      add(K.sphere(), K.mat(0x22262a, 0.5, 0.4), [0, 1.03, 0.1], [0.12, 0.1, 0.09]);                    // gas mask
      add(K.cyl(), K.mat(0x22262a, 0.5, 0.4), [0, 0.97, 0.2], [0.04, 0.05, 0.04], [Math.PI / 2, 0, 0]);
      const visor = add(K.box(), cyan, [0, 1.11, 0.17], [0.2, 0.04, 0.03]); anim.push({ o: visor, kind: 'glow' });
      add(K.cyl(), steel, [0.28, 0.68, 0.05], [0.07, 0.28, 0.07], [0, 0, -0.15]);                       // cyber arm
      add(K.box(), cyan, [0.31, 0.62, 0.11], [0.02, 0.12, 0.02]);
      const rifle = new THREE.Group(); rifle.position.set(0.06, 0.64, 0.22); rifle.rotation.set(0, -1.0, 0.35); body.add(rifle);
      add(K.box(), K.mat(0x4a4e54, 0.4, 0.7), [0, 0, 0.08], [0.07, 0.09, 0.62], [0, 0, 0], rifle);
      add(K.cyl(), K.mat(0x4a4e54, 0.4, 0.7), [0, 0.01, 0.45], [0.022, 0.2, 0.022], [Math.PI / 2, 0, 0], rifle);
      add(K.box(), leather, [0, -0.03, -0.24], [0.06, 0.1, 0.14], [0, 0, 0], rifle);
      add(K.cyl(), cyan, [0, 0.08, 0.1], [0.025, 0.14, 0.025], [Math.PI / 2, 0, 0], rifle);
      add(K.box(), cyan, [0.04, 0, 0.18], [0.01, 0.03, 0.2], [0, 0, 0], rifle);
      break;
    }
    case 'enforcerRecruit': { // navy / steel armour, blue insignia, helmet on, crackling shock baton
      const navy = K.mat(0x22345e, 0.6, 0.15), plate = K.mat(0x8f99a8, 0.4, 0.4);
      figure(navy, navy, { coatLen: 0.42, wide: 1.1 });
      add(K.box(), plate, [0, 0.72, 0.13], [0.36, 0.3, 0.1]);                                             // chest plate
      for (const s of [-1, 1]) {
        add(K.sphere(), plate, [s * 0.29, 0.86, 0], [0.12, 0.08, 0.12]);                                  // pauldrons
        add(K.box(), K.mat(0x3a6ad8, 0.4, 0.3, 0x1a3a90, 0.6), [s * 0.33, 0.86, 0.06], [0.02, 0.06, 0.06]);   // insignia
        add(K.sphere(), plate, [s * 0.1, 0.36, 0.08], [0.06, 0.06, 0.04]);                                 // knee pads
      }
      add(K.sphere(), plate, [0, 1.1, 0], [0.18, 0.18, 0.18]);                                            // helmet
      add(K.box(), K.mat(0x1a2330, 0.2, 0.8), [0, 1.07, 0.14], [0.22, 0.07, 0.06]);                     // dark visor
      add(K.box(), steel, [0.13, 1.2, -0.02], [0.015, 0.12, 0.015]);                                       // antenna
      const baton = new THREE.Group(); baton.position.set(-0.36, 0.52, 0.16); baton.rotation.set(0.45, 0, 0.55); body.add(baton);
      add(K.cyl(), K.mat(0x2a2e34, 0.5, 0.6), [0, 0.12, 0], [0.03, 0.14, 0.03], [0, 0, 0], baton);
      add(K.cyl(), K.mat(0xbfe8ff, 0.2, 0.4, 0x5fc8ff, 1.4), [0, -0.16, 0], [0.032, 0.44, 0.032], [0, 0, 0], baton);
      const spark = add(K.torus(), K.mat(0x9fe4ff, 0.2, 0.1, 0x5fd0ff, 1.6), [0, -0.3, 0], [0.08, 0.08, 0.08], [Math.PI / 2, 0, 0], baton);
      anim.push({ o: spark, kind: 'spark' });
      break;
    }
    // v2.33 Cleo's West Side devotees: black/gold/emerald Khemet gear, matching Justin's art.
    case 'horusBlade': {   // black armour, dark hood + face veil, glowing gold Eye of Horus, emerald khopesh, torn cape
      const black = K.mat(0x1c1f22, 0.45, 0.45), gold = K.mat(0xd8aa48, 0.3, 0.75), em = K.mat(0x2a8a5a, 0.5, 0.2);
      const glowG = K.mat(0xffd76a, 0.2, 0.2, 0xffb21a, 1.6), blade = K.mat(0x9fffc8, 0.2, 0.3, 0x2fe07a, 1.4);
      figure(black, K.mat(0x16181a, 0.7, 0.1), { wide: 1.05 });
      add(K.cone(), K.mat(0x23281f, 0.85, 0.02), [0, 0.6, -0.1], [0.34, 0.7, 0.22]);                     // cape
      add(K.cone(), em, [0, 0.58, -0.12], [0.3, 0.62, 0.19]);
      add(K.sphere(), K.mat(0x202224, 0.8, 0.05), [0, 1.11, -0.02], [0.2, 0.21, 0.2]);                // hood
      add(K.box(), K.mat(0x141516, 0.8, 0), [0, 1.0, 0.12], [0.2, 0.1, 0.06]);                         // face veil
      const eye = add(K.box(), glowG, [0, 1.1, 0.165], [0.13, 0.04, 0.02]); anim.push({ o: eye, kind: 'glow' });
      add(K.box(), gold, [0, 0.86, 0.16], [0.3, 0.05, 0.04]);                                           // winged collar
      for (const s of [-1, 1]) { add(K.sphere(), gold, [s * 0.28, 0.86, 0], [0.11, 0.07, 0.11]); add(K.box(), em, [s * 0.28, 0.82, 0.07], [0.05, 0.03, 0.03]); }
      add(K.box(), gold, [0, 0.5, 0.15], [0.12, 0.05, 0.04]);                                           // belt buckle
      const kh = new THREE.Group(); kh.position.set(0.34, 0.5, 0.14); kh.rotation.set(0.5, 0, -0.5); body.add(kh);
      add(K.cyl(), gold, [0, 0.12, 0], [0.025, 0.16, 0.025], [0, 0, 0], kh);
      add(K.box(), blade, [0, -0.12, 0], [0.05, 0.36, 0.02], [0, 0, 0], kh);
      const tip = add(K.box(), blade, [0.06, -0.32, 0], [0.16, 0.06, 0.02], [0, 0, 0.5], kh); anim.push({ o: tip, kind: 'glow' });
      break;
    }
    case 'compassScout': { // sand hood + scarf, gold armour with emerald gems, glowing compass, curved scimitar
      const sand = K.mat(0xcdb98e, 0.85, 0), gold = K.mat(0xd9b04e, 0.3, 0.75), em = K.mat(0x2a9a62, 0.4, 0.2, 0x0f5a32, 0.5);
      figure(K.mat(0xb9a47a, 0.8, 0.02), K.mat(0x2a241c, 0.8, 0));
      add(K.box(), gold, [0, 0.74, 0.13], [0.34, 0.28, 0.09]);                                           // cuirass
      add(K.box(), em, [0, 0.76, 0.18], [0.06, 0.06, 0.02], [0, 0, 0.78]);
      for (const s of [-1, 1]) add(K.sphere(), gold, [s * 0.28, 0.86, 0], [0.12, 0.08, 0.12]);
      add(K.box(), em, [0, 0.5, 0.15], [0.32, 0.05, 0.05]);                                             // green sash
      add(K.sphere(), sand, [0, 1.12, -0.02], [0.19, 0.2, 0.19]);                                       // hood
      add(K.sphere(), sand, [0, 0.93, 0.02], [0.2, 0.07, 0.18]);                                        // scarf
      add(K.box(), K.mat(0x2a2a2a, 0.3, 0.6), [0, 1.15, 0.13], [0.2, 0.04, 0.03]);                     // goggles on the hood
      eyes();
      const comp = new THREE.Group(); comp.position.set(-0.36, 0.66, 0.16); body.add(comp);
      add(K.cyl(), gold, [0, 0, 0], [0.09, 0.03, 0.09], [Math.PI / 2, 0, 0], comp);
      const needle = add(K.box(), K.mat(0x9fffcf, 0.2, 0.2, 0x2fe08a, 1.6), [0, 0.13, 0.02], [0.02, 0.12, 0.02], [0, 0, 0.6], comp);
      anim.push({ o: needle, kind: 'glow' });
      const sc = new THREE.Group(); sc.position.set(0.33, 0.48, 0.1); sc.rotation.z = -0.7; body.add(sc);
      add(K.cyl(), K.mat(0x4a3220, 0.7, 0.1), [0, 0.1, 0], [0.025, 0.12, 0.025], [0, 0, 0], sc);
      add(K.box(), steel, [0.03, -0.14, 0], [0.06, 0.36, 0.02], [0, 0, 0.25], sc);
      break;
    }
    case 'veiledSpy': {    // charcoal hooded robe with gold trim, face mask, brass spyglass with a cyan lens, dagger
      const robe = K.mat(0x2a2c30, 0.85, 0.02), trim = K.mat(0xb48a3e, 0.45, 0.6);
      figure(robe, K.mat(0x1e2024, 0.8, 0), { coatLen: 0.56 });
      add(K.sphere(), robe, [0, 1.12, -0.02], [0.2, 0.21, 0.2]);                                        // hood
      add(K.box(), trim, [0, 1.25, 0.06], [0.2, 0.025, 0.12]);
      add(K.box(), K.mat(0x17181b, 0.8, 0), [0, 1.0, 0.12], [0.2, 0.09, 0.06]);                         // mask
      eyes();
      add(K.box(), trim, [0, 0.4, 0.15], [0.05, 0.3, 0.02]);                                            // robe trim
      add(K.box(), K.mat(0x5a3a22, 0.7, 0.05), [0, 0.52, 0.15], [0.34, 0.05, 0.05]);                   // belt
      const sg = new THREE.Group(); sg.position.set(0.08, 0.98, 0.22); sg.rotation.set(0, -0.5, 0); body.add(sg);
      add(K.cyl(), K.mat(0xb88a40, 0.35, 0.7), [0, 0, 0.1], [0.035, 0.32, 0.035], [Math.PI / 2, 0, 0], sg);
      const lens = add(K.cyl(), K.mat(0xa8f4ff, 0.1, 0.2, 0x3fd8ff, 1.8), [0, 0, 0.27], [0.04, 0.02, 0.04], [Math.PI / 2, 0, 0], sg);
      anim.push({ o: lens, kind: 'glow' });
      add(K.box(), steel, [-0.2, 0.42, 0.13], [0.03, 0.2, 0.02], [0, 0, 0.3]);                          // sheathed dagger
      break;
    }
    case 'trayServant': {  // white robe with gold borders, green sash, brass tray with jug + cup, hidden dagger
      const white = K.mat(0xeee6d4, 0.8, 0), gold = K.mat(0xd2a64a, 0.35, 0.7), em = K.mat(0x2a7a56, 0.6, 0.05);
      figure(white, K.mat(0x7a5a3a, 0.8, 0), { coatLen: 0.6 });
      add(K.box(), gold, [0, 0.12 + 0.38, 0.0], [0.5, 0.03, 0.42]);                                     // hem band
      add(K.box(), em, [0, 0.62, 0.16], [0.36, 0.07, 0.05]);                                            // sash
      add(K.box(), em, [0.08, 0.48, 0.17], [0.07, 0.22, 0.02]);
      for (const s of [-1, 1]) add(K.box(), hair, [s * 0.13, 1.06, -0.01], [0.05, 0.16, 0.14]);
      add(K.sphere(), hair, [0, 1.16, -0.03], [0.16, 0.08, 0.16]);
      eyes();
      add(K.box(), K.mat(0x3fe09a, 0.3, 0.2, 0x1fa060, 1), [0.15, 1.07, 0.02], [0.02, 0.05, 0.02]);   // earpiece
      const tray = new THREE.Group(); tray.position.set(0.22, 0.72, 0.24); body.add(tray);
      add(K.cyl(), gold, [0, 0, 0], [0.2, 0.02, 0.2], [0, 0, 0], tray);
      add(K.cyl(), gold, [-0.06, 0.08, 0], [0.04, 0.14, 0.04], [0, 0, 0], tray);                        // jug
      add(K.cyl(), gold, [0.08, 0.04, 0.04], [0.03, 0.06, 0.03], [0, 0, 0], tray);                      // cup
      add(K.box(), K.mat(0xf2ead6, 0.9, 0), [0.07, 0.02, -0.08], [0.1, 0.03, 0.05]);                    // scroll
      add(K.box(), steel, [-0.26, 0.45, 0.1], [0.025, 0.18, 0.02], [0, 0, -0.4]);                       // hidden dagger
      break;
    }
    // v2.41 Orphan Man's cellar squad, from Justin's art.
    case 'kira': {   // black hair, dark tank top, crimson wrap, goggles round the neck, glowing tablet
      const top = K.mat(0x26282c, 0.7, 0.05), dk = K.mat(0x7a4a32, 0.75, 0), black = K.mat(0x121316, 0.8, 0);
      const skinD = K.mat(0x9a6a4a, 0.75, 0);
      for (const sd of [-1, 1]) { add(K.cyl(), K.mat(0x3a3d34, 0.8, 0), [sd * 0.1, 0.32, 0], [0.08, 0.26, 0.08]); add(K.box(), boot, [sd * 0.1, 0.2, 0.03], [0.12, 0.09, 0.19]); }
      add(K.taper(), top, [0, 0.66, 0], [0.22, 0.42, 0.18]);
      for (const sd of [-1, 1]) add(K.cyl(), skinD, [sd * 0.26, 0.7, 0], [0.06, 0.3, 0.06], [0, 0, sd * 0.12]);
      add(K.sphere(), skinD, [0, 1.06, 0.01], [0.15, 0.16, 0.15]); eyes();
      add(K.sphere(), black, [0, 1.13, -0.02], [0.17, 0.12, 0.17]);                                       // short black hair
      for (const sd of [-1, 1]) add(K.box(), black, [sd * 0.13, 1.03, 0.02], [0.05, 0.16, 0.13]);
      add(K.box(), K.mat(0xa82a2a, 0.7, 0), [0, 0.5, 0.0], [0.42, 0.07, 0.36]);                          // crimson wrap
      add(K.box(), leather, [0, 0.46, 0.15], [0.3, 0.05, 0.05]);
      add(K.torus(), K.mat(0x3a4048, 0.4, 0.5), [0, 0.92, 0.06], [0.1, 0.1, 0.1], [Math.PI / 2.4, 0, 0]);   // goggles
      for (const sd of [-1, 1]) { const g = add(K.cyl(), cyan, [sd * 0.06, 0.92, 0.15], [0.035, 0.02, 0.035], [Math.PI / 2, 0, 0]); if (sd > 0) anim.push({ o: g, kind: 'glow' }); }
      const tab = new THREE.Group(); tab.position.set(0.3, 0.72, 0.16); tab.rotation.set(-0.3, -0.4, 0.2); body.add(tab);
      add(K.box(), K.mat(0x1a2026, 0.4, 0.5), [0, 0, 0], [0.2, 0.26, 0.02], [0, 0, 0], tab);
      const scr = add(K.box(), cyan, [0, 0, 0.012], [0.17, 0.22, 0.01], [0, 0, 0], tab); anim.push({ o: scr, kind: 'glow' });
      add(K.box(), dk, [-0.24, 0.5, 0.1], [0.08, 0.12, 0.06]);                                            // hip pouch
      break;
    }
    case 'talia': {  // brown ponytail, cream top, red torn cape, cargo pants, twin knives
      const cream = K.mat(0xd8cab0, 0.8, 0), cargo = K.mat(0x4a4a3a, 0.8, 0), red = K.mat(0x7a1e22, 0.8, 0), brown = K.mat(0x5a3a22, 0.8, 0);
      figure(cream, cargo, { coatLen: 0.4 });
      add(K.cone(), red, [0, 0.66, -0.1], [0.32, 0.56, 0.2]);                                            // cape
      add(K.sphere(), red, [0, 0.9, 0.02], [0.22, 0.07, 0.19]);                                          // scarf
      add(K.sphere(), brown, [0, 1.13, -0.02], [0.16, 0.11, 0.16]);
      add(K.cone(), brown, [0, 1.12, -0.2], [0.06, 0.28, 0.06], [-1.1, 0, 0]);                          // ponytail
      eyes();
      for (const sd of [-1, 1]) {
        const kn = new THREE.Group(); kn.position.set(sd * 0.32, 0.5, 0.12); kn.rotation.set(0.4, 0, sd * -0.6); body.add(kn);
        add(K.cyl(), leather, [0, 0.06, 0], [0.02, 0.08, 0.02], [0, 0, 0], kn);
        add(K.box(), steel, [0, -0.1, 0], [0.04, 0.22, 0.012], [0, 0, 0], kn);
      }
      break;
    }
    case 'bram': {   // dark skin, short hair, sleeveless armour vest, cargo pants, big arms
      const vest = K.mat(0x3a3e44, 0.5, 0.45), cargo = K.mat(0x3a3e30, 0.8, 0), skinD = K.mat(0x5a3a26, 0.75, 0);
      for (const sd of [-1, 1]) { add(K.cyl(), cargo, [sd * 0.12, 0.32, 0], [0.095, 0.26, 0.095]); add(K.box(), boot, [sd * 0.12, 0.2, 0.03], [0.14, 0.1, 0.21]); }
      add(K.taper(), vest, [0, 0.68, 0], [0.3, 0.46, 0.24]);
      add(K.box(), K.mat(0x4a5058, 0.45, 0.5), [0, 0.74, 0.16], [0.36, 0.3, 0.08]);                    // chest plate
      for (const sd of [-1, 1]) {
        add(K.sphere(), vest, [sd * 0.3, 0.9, 0], [0.12, 0.08, 0.12]);
        add(K.cyl(), skinD, [sd * 0.36, 0.66, 0], [0.09, 0.34, 0.09], [0, 0, sd * 0.14]);                // big arms
        add(K.sphere(), K.mat(0x26282a, 0.7, 0.1), [sd * 0.4, 0.48, 0.02], [0.08, 0.08, 0.08]);           // gloves
      }
      add(K.box(), leather, [0, 0.48, 0.1], [0.5, 0.06, 0.3]);
      add(K.sphere(), skinD, [0, 1.1, 0.01], [0.15, 0.16, 0.15]); eyes();
      add(K.sphere(), K.mat(0x141210, 0.9, 0), [0, 1.18, -0.01], [0.155, 0.07, 0.155]);                // short hair
      break;
    }
    case 'ezra': {   // black hoodie, black hair, backpack, scoped rifle, blue earpiece
      const hood = K.mat(0x1e2024, 0.85, 0.02), black = K.mat(0x121316, 0.8, 0);
      figure(hood, K.mat(0x1a1c20, 0.8, 0), { coatLen: 0.46 });
      add(K.sphere(), hood, [0, 0.93, -0.12], [0.2, 0.1, 0.12]);                                          // hood down
      add(K.sphere(), black, [0, 1.13, 0.0], [0.17, 0.11, 0.17]);
      add(K.box(), black, [0.03, 1.1, 0.13], [0.16, 0.05, 0.04], [0, 0, -0.3]);                          // fringe
      eyes();
      add(K.sphere(), K.mat(0x4aa8ff, 0.3, 0.2, 0x2a7aff, 1.2), [0.15, 1.06, 0.02], [0.025, 0.035, 0.025]);   // earpiece
      add(K.box(), K.mat(0x5a4a32, 0.8, 0), [0, 0.7, -0.18], [0.28, 0.32, 0.12]);                       // backpack
      const rifle = new THREE.Group(); rifle.position.set(0.12, 0.66, 0.2); rifle.rotation.set(0, -0.9, 0.3); body.add(rifle);
      add(K.box(), K.mat(0x2a2c30, 0.4, 0.7), [0, 0, 0.1], [0.06, 0.08, 0.66], [0, 0, 0], rifle);
      add(K.cyl(), K.mat(0x2a2c30, 0.4, 0.7), [0, 0.08, 0.06], [0.03, 0.2, 0.03], [Math.PI / 2, 0, 0], rifle);   // scope
      const lens = add(K.cyl(), K.mat(0x9fd8ff, 0.1, 0.2, 0x3fa8ff, 1.5), [0, 0.08, 0.17], [0.03, 0.01, 0.03], [Math.PI / 2, 0, 0], rifle);
      anim.push({ o: lens, kind: 'glow' });
      break;
    }
    case 'jude': {   // red curly hair, cream shirt, brown overalls with tools, glowing jar capacitor
      const shirt = K.mat(0xe2d6bc, 0.85, 0), over = K.mat(0x6a4a2c, 0.8, 0), redH = K.mat(0xc2502a, 0.8, 0);
      figure(shirt, over, { coatLen: 0.4 });
      add(K.box(), over, [0, 0.62, 0.14], [0.26, 0.28, 0.05]);                                           // bib
      for (const sd of [-1, 1]) add(K.box(), over, [sd * 0.1, 0.82, 0.12], [0.04, 0.18, 0.03]);           // straps
      add(K.box(), steel, [-0.08, 0.55, 0.18], [0.03, 0.12, 0.02], [0, 0, 0.3]);                          // wrench in pocket
      for (const [x, y, z] of [[0, 1.15, 0], [-0.1, 1.12, 0.04], [0.1, 1.12, 0.04], [0, 1.1, -0.1], [-0.12, 1.05, -0.06], [0.12, 1.05, -0.06]]) add(K.sphere(), redH, [x, y, z], [0.09, 0.08, 0.09]);   // curls
      eyes();
      const jar = new THREE.Group(); jar.position.set(0.32, 0.66, 0.16); body.add(jar);
      const glow = add(K.cyl(), K.mat(0x8affe0, 0.1, 0.1, 0x2fe0c0, 1.5), [0, 0, 0], [0.07, 0.16, 0.07], [0, 0, 0], jar);
      add(K.cyl(), steel, [0, 0.1, 0], [0.075, 0.03, 0.075], [0, 0, 0], jar);
      anim.push({ o: glow, kind: 'glow' });
      break;
    }
    case 'barricade': {    // scrap wall: planks, sheet metal, a tyre, a team-coloured hazard strip
      const wood = K.mat(0x6a4a2c, 0.9, 0), rust = K.mat(0x8a5a3a, 0.6, 0.55);
      add(K.box(), wood, [0, 0.36, 0], [0.92, 0.18, 0.18], [0, 0, 0.06]);
      add(K.box(), wood, [0.05, 0.58, 0.02], [0.86, 0.16, 0.16], [0, 0, -0.08]);
      add(K.box(), rust, [-0.2, 0.5, 0.1], [0.36, 0.48, 0.04], [0, 0.1, 0.05]);
      add(K.box(), K.mat(0x55606a, 0.4, 0.8), [0.26, 0.46, -0.08], [0.3, 0.44, 0.04], [0, -0.2, -0.04]);
      add(K.torus(), K.mat(0x1d1d1f, 0.9, 0), [0.3, 0.22, 0.14], [0.16, 0.16, 0.22], [0, 0.4, 0]);
      for (const s of [-1, 1]) add(K.box(), wood, [s * 0.38, 0.42, -0.06], [0.08, 0.6, 0.08], [0, 0, s * 0.08]);
      add(K.box(), teamMat, [0, 0.7, 0.02], [0.8, 0.05, 0.17], [0, 0, -0.08]);
      break;
    }
  }
  return { body, anim };
}
