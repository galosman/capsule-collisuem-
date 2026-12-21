// Capsule Coliseum v2.39 — art style switch. 'ink' = Sumi-e / ink-wash HD-2D (billboard unit sprites on glowing
// team rings, ink-wash arenas, parchment HUD); 'classic' = the v2.38 look (3D unit models, glossy arenas).
// main.js sets art.ink from settings.art right after the settings load, before anything is built, and the
// switch in the ⚙ panel reloads the page, so every module can read art.ink at build time.
export const art = { ink: true };

// Ink palette shared by sprites, rings, overlays, effects and the HUD.
export const INK = {
  ink: 0x1b1814, paper: 0xf1e8d6, paperDark: 0xd9ccb2,
  ally: 0x3d63ff, allyDeep: 0x1f2f8a,        // indigo
  enemy: 0xff4a24, enemyDeep: 0x8a1a0c       // vermilion
};
