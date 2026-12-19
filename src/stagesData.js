// stagesData.js — Capsule Coliseum campaign stages
// Standalone data module. No game logic, no DOM, no Three.js import needed.
//
// Map orientation:  map[row][col], 8x8
//   rows 0–1 = enemy (rival) deployment zone
//   rows 6–7 = player deployment zone
// Tiles: "plain" | "forest" | "water" | "lava"
//
// Theme colors are plain hex numbers so they can go straight into
// new THREE.Color(...), new THREE.Fog(...), AmbientLight, DirectionalLight.
// Lighting is kept to 1 ambient + 1 directional with no shadows, so it holds 60 FPS on phones.

const P = "plain";
const F = "forest";
const W = "water";
const L = "lava";

export const COLISEUM_STAGES = [
  // ───────────────────────────────────────── STAGE 1
  {
    id: 1,
    name: "Proving Grounds",
    theme: {
      background: 0x9fc8e8,
      fogColor: 0x9fc8e8,
      fogNear: 14,
      fogFar: 34,
      ambientColor: 0xffffff,
      ambientIntensity: 0.65,
      sunColor: 0xfff1d6,
      sunIntensity: 0.9,
      accentColor: 0x4caf50,
      castShadows: false,
    },
    map: [
      [P, P, P, P, P, P, P, P], // 0  enemy
      [P, P, P, P, P, P, P, P], // 1  enemy
      [P, F, P, P, P, P, F, P], // 2
      [P, P, P, F, F, P, P, P], // 3
      [P, P, P, F, F, P, P, P], // 4
      [P, F, P, P, P, P, F, P], // 5
      [P, P, P, P, P, P, P, P], // 6  player
      [P, P, P, P, P, P, P, P], // 7  player
    ],
    rival: {
      name: "Kael",
      title: "The Iron Recruit",
      avatar: "assets/avatars/kael.webp",
      passiveName: "Drill Formation",
      passiveDesc: "Kael's units gain +1 DEF while standing on a Plain tile next to an ally.",
      aiStyle: "balanced",
      introDialogue: [
        "First time in the Coliseum? It shows.",
        "Keep your line tight, or I'll break it for you.",
      ],
      victoryLine: "Discipline beats luck. Every time.",
      defeatLine: "Huh. Maybe you're not just a rookie.",
    },
  },

  // ───────────────────────────────────────── STAGE 2
  {
    id: 2,
    name: "Sunken Basin",
    theme: {
      background: 0x2a5f7a,
      fogColor: 0x3d7f96,
      fogNear: 10,
      fogFar: 28,
      ambientColor: 0xb8e6ff,
      ambientIntensity: 0.6,
      sunColor: 0xdff6ff,
      sunIntensity: 0.75,
      accentColor: 0x29b6f6,
      castShadows: false,
    },
    // Two water channels split the field; land bridges on cols 1 and 6
    // are the only dry crossings, which suits Serpent flanking.
    map: [
      [P, P, P, P, P, P, P, P], // 0  enemy
      [P, P, P, P, P, P, P, P], // 1  enemy
      [P, P, W, P, P, W, P, P], // 2
      [W, P, W, W, W, W, P, W], // 3  bridges at col 1 & 6
      [W, P, W, W, W, W, P, W], // 4  bridges at col 1 & 6
      [P, P, W, P, P, W, P, P], // 5
      [P, P, P, P, P, P, P, P], // 6  player
      [P, P, P, P, P, P, P, P], // 7  player
    ],
    rival: {
      name: "Seraphina",
      title: "Tidecaller of the Basin",
      avatar: "assets/avatars/seraphina.webp",
      passiveName: "Undertow",
      passiveDesc: "Seraphina's units move through Water for 1 AP, and enemies that end a turn next to Water lose 1 AP next turn.",
      aiStyle: "defensive_water",
      introDialogue: [
        "The tide always wins. Always.",
        "Step off those bridges and you'll sink.",
      ],
      victoryLine: "Washed away, just like the rest.",
      defeatLine: "The current... turned against me.",
    },
  },

  // ───────────────────────────────────────── STAGE 3
  {
    id: 3,
    name: "The Crucible",
    theme: {
      background: 0x2b0f0a,
      fogColor: 0x5a1e10,
      fogNear: 9,
      fogFar: 26,
      ambientColor: 0xffb27a,
      ambientIntensity: 0.55,
      sunColor: 0xff7a3d,
      sunIntensity: 1.0,
      accentColor: 0xff5722,
      castShadows: false,
    },
    // The outer columns burn (the flanks), and two lava pillars cut
    // the middle into three corridors: col 1, cols 3–4 and col 6.
    map: [
      [P, P, P, P, P, P, P, P], // 0  enemy
      [P, P, P, P, P, P, P, P], // 1  enemy
      [L, P, P, P, P, P, P, L], // 2
      [L, P, L, P, P, L, P, L], // 3
      [L, P, L, P, P, L, P, L], // 4
      [L, P, P, P, P, P, P, L], // 5
      [P, P, P, P, P, P, P, P], // 6  player
      [P, P, P, P, P, P, P, P], // 7  player
    ],
    rival: {
      name: "Therma",
      title: "Matron of the Forge",
      avatar: "assets/avatars/therma.webp",
      passiveName: "Kindled Fury",
      passiveDesc: "Therma's units take no Lava damage and gain +1 ATK on any turn they start next to Lava.",
      aiStyle: "aggressive_fire",
      introDialogue: [
        "Feel that heat? That's your plan melting.",
        "I don't wait for openings. I burn them.",
      ],
      victoryLine: "Ash. That's all you were.",
      defeatLine: "You... walked through the fire?",
    },
  },

  // ───────────────────────────────────────── STAGE 4
  {
    id: 4,
    name: "Overgrown Ruins",
    theme: {
      background: 0x1f3a24,
      fogColor: 0x2f5233,
      fogNear: 8,
      fogFar: 24,
      ambientColor: 0xc9f2c0,
      ambientIntensity: 0.6,
      sunColor: 0xe8ffd0,
      sunIntensity: 0.7,
      accentColor: 0x7cb342,
      castShadows: false,
    },
    // Dense 2-AP forest blocks on both flanks and in the center.
    // Open lanes run down cols 2 and 5.
    map: [
      [P, P, P, P, P, P, P, P], // 0  enemy
      [P, P, P, P, P, P, P, P], // 1  enemy
      [F, F, P, P, P, P, F, F], // 2
      [F, F, P, F, F, P, F, F], // 3
      [F, F, P, F, F, P, F, F], // 4
      [F, F, P, P, P, P, F, F], // 5
      [P, P, P, P, P, P, P, P], // 6  player
      [P, P, P, P, P, P, P, P], // 7  player
    ],
    rival: {
      name: "Cleo",
      title: "Warden of the Thicket",
      avatar: "assets/avatars/cleo.webp",
      passiveName: "Root Network",
      passiveDesc: "Cleo's units that start a turn in a Forest heal 2 HP. Golems heal 3.",
      aiStyle: "flank_purple",
      introDialogue: [
        "The roots remember every step you take.",
        "Come into the trees. I dare you.",
      ],
      victoryLine: "The forest swallows the impatient.",
      defeatLine: "Even old roots can be torn up...",
    },
  },

  // ───────────────────────────────────────── STAGE 5 (BOSS)
  {
    id: 5,
    name: "The Fracture",
    theme: {
      background: 0x120a1f,
      fogColor: 0x2a1240,
      fogNear: 9,
      fogFar: 25,
      ambientColor: 0xb99cff,
      ambientIntensity: 0.5,
      sunColor: 0xff4f8b,
      sunIntensity: 0.95,
      accentColor: 0x9c27b0,
      castShadows: false,
    },
    // Symmetrical on both axes: water corners, lava edges, a 2x2
    // forest at the center for cover. In phase 2 that cover turns to Lava.
    map: [
      [P, P, P, P, P, P, P, P], // 0  enemy
      [P, P, P, P, P, P, P, P], // 1  enemy
      [W, L, P, P, P, P, L, W], // 2
      [L, P, P, F, F, P, P, L], // 3
      [L, P, P, F, F, P, P, L], // 4
      [W, L, P, P, P, P, L, W], // 5
      [P, P, P, P, P, P, P, P], // 6  player
      [P, P, P, P, P, P, P, P], // 7  player
    ],
    rival: {
      name: "Orphan Man",
      title: "Lord of the Quota",
      avatar: "assets/avatars/orphan_man.webp",
      passiveName: "Overtime",
      passiveDesc: "Whenever one of Orphan Man's units is defeated, he gains +1 AP next turn (max 9).",
      aiStyle: "boss_planner",
      introDialogue: [
        "Every champion is just a number to me.",
        "Your number is up.",
      ],
      victoryLine: "Quota met. Next.",
      defeatLine: "Impossible... you broke the system.",
    },
    bossConfig: {
      startingAP: 7,
      symbolHpMultiplier: 1.5,
      phase2TriggerHpRatio: 0.5,
      phase2Banner: "PHASE 2: QUOTA BROKEN",
      phase2Dialogue: "No more rules. No more mercy. EVERYTHING BURNS!",
      phase2LavaTiles: [
        [3, 3],
        [3, 4],
        [4, 3],
        [4, 4],
      ],
      phase2AtkBonus: 2,
    },
  },
];

export function getStageById(id) {
  return COLISEUM_STAGES.find((s) => s.id === id) || null;
}

// Also exposed globally, so a plain <script> setup can read it after a bundler or module loader.
if (typeof window !== "undefined") {
  window.COLISEUM_STAGES = COLISEUM_STAGES;
}
