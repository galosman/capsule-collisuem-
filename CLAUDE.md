# Capsule Coliseum — handoff notes for the next Claude session

Owner: Justin (mostly on iPhone; does not want to edit code or learn GitHub; never ask for passwords/tokens).
Repo: galosman/capsule-collisuem-, branch `main`, live at https://galosman.github.io/capsule-collisuem-/ (GitHub Pages, static, `.nojekyll`).
Current version: **2.6.0** (marker: `<meta name="game-version">`, "VERSION x.y.z" on the menu, `VERSION` in `src/main.js`).

## Rules for working on this project
- Commit to `main` and push; never claim a deployment worked until the live page is verified. If the page-reading tool returns a stale copy, say so and ask Justin to reload and look for the version marker.
- Git tags cannot be pushed (HTTP 403). Restore points are commits: original game = `e8695ef`, v2.0 = `c36feab`, v2.1 = `5b7ba02`, v2.2 = `f6d230c` (handoff notes `eacac13`), v2.3 = `1640f5e`, v2.4 = see `git log` ("v2.4.0"), v2.5 = see `git log` ("v2.5.0"), v2.6 = see `git log` ("v2.6.0").
- Commit trailers: Co-Authored-By + Claude-Session lines as given by the session reminder.
- Keep replies short (phone). Test before every push.

## Architecture (all ES modules, no build step, Three.js r160 vendored in `vendor/`)
- `src/rules.js` pure rules (no DOM): board, Dijkstra movement + special moves (`specialMoves`), combat (win by Symbol kill OR wipeout: `checkWipeout` / `monstersLeft`, winReason `'wipeout'`; AI gives +500 for killing the last monster), AP pool (`apBy` per team), `cfgOf(unit)` applies card modifiers.
- `src/ai.js` greedy utility AI. `planAction(state, team, level, rng, style)`; `style` = per-unit-type personality used by ladder stages.
- `src/cards.js` card definitions, reward odds (`rewardChoices`, `grantLevels`). `src/profile.js` saved progress (key `capsule.profile.v1`: collection, deck, wins, ladder.cleared). Settings key: `capsule.settings.v2`.
- `src/ladder.js` the 5 ladder stages (maps, enemy decks, AI styles, boss AP/HP, reward odds).
- `src/main.js` rendering, input, UI, turn flow. `src/models.js`, `src/fx.js`, `src/audio.js` (WebAudio sfx), `src/music.js` (generated music, "mix by stage": themes menu / arena (skirmish) / stage1-5; step sequencer with lookahead; `playTheme(id, delay)` crossfades). Settings: `music`, `musicVol`. Theme choice is `updateMusic()` in main.js (called from refreshUI and on every first pointerdown).
- Rival portraits: `src/rivals.js` maps ladder stage i to `COLISEUM_STAGES[i].rival` (`src/stagesData.js`) + colors from `src/avatarManifest.js`; shown in the stage info panel, the fight-start banner, the battle log (intro lines) and the result screen (defeat/victory line). CSS is injected from JS. Only the rival art/text is used; stagesData maps/themes/passives are not wired in.
- Dev mode: open with `?dev` (https://galosman.github.io/capsule-collisuem-/?dev). All ladder stages open; profile + settings use separate `dev.`/`.dev` storage keys so the real save is untouched. Menu shows "VERSION x · DEV MODE" and "DEV: ALL OPEN".
- Monster roster (v2.5): 10 monsters. Originals + 5 newer capsules in `src/newMonstersData.js` (Valkyrie, Wraith, Pyroclast, Tidewarden, Briarbow: stats, terrain perks, pure purple-move tile helpers, low-poly mesh builder). rules.js merges them into `CONFIG.monsters`, exports `ROSTER`, `ORIGINAL_TEAM`, `TEAM_SIZE`, `isValidTeam`; `createState({teams:{player:[5 types]}})` (invalid/missing side = original 5; enemy/ladder always original 5). New special kinds dispatch to `purpleMoveTiles`. Pyroclast `lavaImmune` + `lavaAttackBonus` (+2 flat from lava) in previewDamage. Profile saves `team` (5 types; `setTeam`). Edit Team screen (`#team` in index.html, `paintTeam()` in main.js): portraits rendered once via the main renderer into a render target (`monsterThumb`), stat bars, purple move text; DONE needs exactly 5. Wraith's dash is "Phase Step".
- Abilities (v2.6, Justin's design rule: NOT every monster needs an ability; strong-stat monsters can have none; abilities should be varied, not movement). `ability` on a monster config, resolved in rules.js: `abilityTargets`, `abilityBlocked`, `performAbility`, `abilityDamage`, `novaDamage`, `laneTiles`. One per unit per turn (`u.abilityUsed`), statuses in `u.status` (fortify / aegis / charge), cleared at the start of the owner's next turn in `endTurn` (which also counts down and fires the Nova Cannon). Roster: Knight Fortify (2 AP, +60% DEF, rooted), Golem Regrowth (2 AP, heal adjacent 15), Valkyrie Aegis (2 AP, ally's next hit halved), Pyroclast Eruption (4 AP, 1.1x + 30% splash, no counter), Briarbow Piercing Volley (4 AP, 5-tile lane, 1.25x), Solarion Nova Cannon (6 AP, charge 2 turns, whole lane, friendly fire). Stat-only: Flame Dragon, Sea Serpent, Tidewarden. Dashes (`special`) kept only for Shadow Fiend (Shadow Step) and Wraith (Phase Step). Windrunner card: dashes 1 AP, abilities -1 AP (not Nova). AI scores abilities in `abilityOptions()` (ai.js). UI: gold `#btnAbility`, aim mode (`aim`/`aimPick`, tap target then tap again/Confirm), gold overlays, red pulsing Nova lane, status bubbles (`syncStatus`), `playAbility()` animations.
- Solarion (rare, 11th monster) unlocks after clearing all 5 ladder stages (`profile.isUnlocked`; dev mode unlocks all). Shown locked in Edit Team.
- Balance (v2.6 sims, normal AI): newer 5 vs original 5 ≈ 57%; Solarion team ≈ 50%; ladder stage wins ≈ 56/48/56/40/51% (S3 emberCore→2, S5 sharpened→3 retuned after old movement moves were removed).
- Quit Fight (menu, two taps): `quitFight()` in main.js resets to an idle board and the menu; no reward, no win/loss recorded (same as Restart).
- Test hook: `window.__capsule` (state, views, select, screenOf, profile, match, quit, musicTheme).

## Testing
- Unit/AI/sim tests: `node --test tests/*.test.mjs tests/*.test.js` (85 tests; `newMonstersData.test.js` is .js; abilities in `abilities.test.mjs`).
- Balance sims: `node tools/sim.mjs 30`, `node tools/ladder-sim.mjs 60 normal`, `node tools/cards-sim.mjs`.
- Phone-size browser tests (headless Chrome via Playwright, e.g. `/opt/npm-tools`): `SCRATCH=/tmp/capsule-scratch node tools/e2e21.mjs 390 844 portrait` (skirmish, special moves, deck, rewards) `tools/e2e22.mjs` (ladder) and `tools/e2e23.mjs` (music: themes per stage, toggle, volume, persistence, measures loudness via an analyser tap), `tools/e2e24.mjs` (Quit Fight, wipeout win/loss), `tools/e2e25.mjs` (Edit Team: portraits, pick 5, fight uses team, persists), `tools/e2e26.mjs` (abilities via the gold button, enemy AI, Solarion lock + dev unlock, Nova charge/fire). Not tested on a real iPhone.

## Known caveats
- Hard AI is only modestly stronger than Normal. Ladder stage difficulty was tuned in simulation (AI stand-in wins ≈ 63/65/42/41/44% on stages 1-5); stage 5 may need tuning from real play.
- Card effects are strongly non-linear (a +2 ATK step swings win rate a lot); retune ladder enemy decks with care.

## Pending
- Nothing queued. Music (v2.3) is untested on a real iPhone: check it starts on first tap, iPhone silent switch mutes Web Audio, and the volume feels right next to sfx.
