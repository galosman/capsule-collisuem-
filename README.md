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


## v2.1 — special moves, rewards, deck

- **Special moves (purple tiles, 2 AP):** Flame Dragon flies in straight lines 2–4 tiles over anything; Iron Knight leaps in an L; Sea Serpent slides diagonally up to 3; Shadow Fiend skips diagonally over a block; Forest Golem vaults 2 tiles straight. Rules live in `src/rules.js` (`specialMoves`).
- **Cards and deck (`src/cards.js`, `src/profile.js`):** after each match pick a reward card (3 choices for a win, 2 for a loss). Duplicates level a card up (max 3). Equip cards in the Deck screen; slots grow from 3 to 5 with wins. Progress is saved in the browser (`localStorage`, key `capsule.profile.v1`).
- **Scaling:** Easy enemy has no cards, Normal brings about half as many as you, Hard brings as many (random).
- Tests: `node --test tests/*.test.mjs`

## v2.2 — Coliseum Ladder

A second mode next to Skirmish (menu → MODE → COLISEUM LADDER). Five stages, each unlocked by beating the one before it; any unlocked stage can be replayed. Progress is saved in the browser (`capsule.profile.v1`, field `ladder.cleared`).

| # | Opponent | Arena | AI |
|---|----------|-------|----|
| 1 | The Gatekeeper | Classic map | Standard AI |
| 2 | Tidecaller | Heavy water (24 tiles) | Sea Serpent hunts from the water |
| 3 | Ashborn | Lava corridors (18 tiles) | Aggressive Fire units, at home on lava |
| 4 | Ironwood | Dense forest (30 tiles) | Golems hold forests, retreat there to heal |
| 5 | Coliseum Champion (boss) | Mixed hazards | 7 AP per turn, Symbol with +50% HP |

Every win gives a pick of 3 cards. Later stages boost uncommon/rare odds and the chance of bonus levels; stages 2–5 guarantee at least one uncommon-or-better offer. Stage data lives in `src/ladder.js`; AI personalities are per-unit style weights passed to `planAction`.
