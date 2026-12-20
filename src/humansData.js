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
    ability: { id: 'barricade', name: 'Scrap Barricade', kind: 'build', cost: 2, desc: 'Builds a barricade on an adjacent empty tile. It blocks movement and ranged shots and can be destroyed (32 HP). Max 1 at a time.' }
  },
  thug: {
    name: 'Black Market Thug', element: NEUTRAL, human: true, hp: 116, atk: 28, def: 8, move: 2, range: 1, crit: 0.08, model: 'thug',
    role: 'Bruiser', trait: 'Human (Neutral). Hits hard and soaks hits with his HP, but his DEF is paper thin.',
    ability: { id: 'stim', name: 'Contraband Stim', kind: 'self', cost: 1, atkMult: 1.4, hpCost: 0.1, desc: '+40% ATK for the rest of this turn. Costs 10% of his max HP.' }
  },
  bountyHunter: {
    name: 'Quota Bounty Hunter', element: NEUTRAL, human: true, hp: 60, atk: 18, def: 7, move: 2, range: 4, crit: 0.1, model: 'bountyHunter',
    role: 'Sniper', trait: 'Human (Neutral). Shoots from 4 tiles away; very fragile up close.',
    ability: { id: 'mark', name: 'Mark Target', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Marks an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  },
  enforcerRecruit: {
    name: 'Enforcer Recruit', element: NEUTRAL, human: true, hp: 106, atk: 19, def: 25, move: 2, range: 1, crit: 0.03, model: 'enforcerRecruit',
    role: 'Frontline tank', trait: 'Human (Neutral). Heavy armour, steady HP, modest damage.',
    ability: { id: 'baton', name: 'Shock Baton', kind: 'enemy', cost: 4, range: 1, mult: 1.3, desc: 'Heavy hit on an adjacent enemy (no counter) that stuns it: it skips its next turn.' }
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
  enforcerRecruit: { stage: 3, how: 'Clear Coliseum Ladder stage 3 to unlock.' }
};

export const HUMANS_CONFIG = { ...HUMANS, barricade: BARRICADE };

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
