// Character avatar manifest for Capsule Coliseum.
// Paths match the `avatar` fields in src/stagesData.js.
// Colors are pulled from each character's reference art:
//   primary -> VS banner glow, portrait border
//   accent  -> secondary trim, stage lighting tint
// Entries with `colors: null` are waiting on reference art.

export const AVATARS = {
  kael: {
    name: "Kael",
    avatar: "assets/avatars/kael.webp",
    colors: { primary: "#3C6D6E", accent: "#7A5544" }, // teal-lit jacket edges, rust-stained leather
  },
  seraphina: {
    name: "Seraphina",
    avatar: "assets/avatars/seraphina.webp",
    colors: { primary: "#C03B31", accent: "#4595BA" }, // crimson cape, sky-blue suit
  },
  therma: {
    name: "Therma",
    avatar: "assets/avatars/therma.webp",
    colors: { primary: "#EAAE4E", accent: "#97B7B2" }, // amber eyes/lamplight, pale steam wisps
  },
  cleo: {
    name: "Cleo",
    avatar: "assets/avatars/cleo.webp",
    colors: { primary: "#CEA04B", accent: "#3A7559" }, // pharaoh gold, emerald inlay
  },
  phattra: {
    name: "Phattra",
    avatar: "assets/avatars/phattra.webp",
    colors: { primary: "#44915D", accent: "#BC944B" }, // jade earrings, brass studs
  },
};

// Look up by rival name as written in stagesData.js (e.g. "Phattra").
export function avatarFor(name) {
  return Object.values(AVATARS).find((a) => a.name === name) || null;
}

// Convert "#RRGGBB" to a Three.js-style number (0xRRGGBB).
export function hexToInt(hex) {
  return hex ? parseInt(hex.slice(1), 16) : null;
}
