# Capsule Coliseum — Tactical RPG

A 3D turn-based tactical duel for phone and desktop. Command five capsule monsters and destroy the enemy **Symbol**.

**Play:** https://galosman.github.io/capsule-collisuem-/

## How to play
- Tap a blue capsule to select it. Blue tiles are moves, red enemies are in attack range.
- 6 AP per turn, shared by your whole team. Moves cost terrain cost (forest 2), attacks cost 2.
- Tap an enemy once for a damage forecast, tap again (or press Attack) to strike. Tap any enemy to see its threat range.
- Fire > Wood > Water > Fire. Light and Dark hit each other hard.
- Lava burns non-Fire units, only the Sea Serpent crosses water, Golems heal in forests.
- Drag to orbit, pinch to zoom. Undo takes back moves (not attacks).

## Project layout
| Path | What it is |
| --- | --- |
| `index.html` | Page, HUD and styles |
| `src/rules.js` | Pure game rules (stats, movement, damage, turns). No DOM, no Three.js |
| `src/ai.js` | Enemy AI (Easy / Normal / Hard) |
| `src/main.js` | Scene, input, UI and animation sequencing |
| `src/models.js`, `src/fx.js`, `src/audio.js` | Models and board, effects, synthesized sound |
| `vendor/` | Three.js r160 and OrbitControls (bundled, MIT, no CDN needed) |
| `tests/` | Rules and AI tests |

## Tests
```
node --test tests/rules.test.mjs tests/ai.test.mjs
```

## History
The original single-file version is commit `e8695ef`. To get it back:
`git checkout e8695ef -- index.html`
