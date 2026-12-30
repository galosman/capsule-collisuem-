# Unit sprites (ink style)

Drop a transparent PNG here named after the unit id, e.g. `flameDragon.png`, `ironKnight.png`, `cleo.png`.
Draw the unit facing RIGHT with its feet on the bottom edge. Then add the id to `manifest.json`:

    ["flameDragon", "ironKnight"]

or with a height in world units (default 1.6, a tile is 1.35):

    {"flameDragon": {"h": 1.9}}

Listed units stand as 2D billboards on their glowing team ring (idle bob, attack lunge, white hit flash + shake).
Units that are not listed keep their 3D piece. Ids: see `ROSTER` in src/rules.js (monsters/humans),
COMMANDERS in src/commanders.js, RIVALS in src/ladderRivals.js.

Optional per-unit settings: `"smooth": true` (painted art, linear filtering instead of crisp pixels),
`"scale": 1.1` (multiplies the height), `"flip": true` (the art faces LEFT, so mirror it):

    {"kael": {"h": 2.3, "smooth": true, "scale": 1.05, "flip": true}}

Trim transparent margins so the feet touch the bottom edge (they then stand flush on the base).

Pose frames (optional): put extra poses in a folder named after the id, e.g. `shadowFiend/windup.png`, and list them:

    {"shadowFiend": {"h": 2.2, "smooth": true, "frames": ["windup", "attack", "hit", "walk", "ko", "ult"]}}

All frames must share one canvas size with `<id>.png` (the idle pose) and keep the feet on the same line.
Used: windup (before a melee lunge), attack (lunge/impact), hit (taking damage), walk (moving), ko (defeat), ult (monster ULT cast).

Pose SHEETS (several poses of one character side by side in one picture, transparent or on a flat background):

    python3 -I tools/slice-sheet.py SHEET.png phattra idle,attack,hit --preview /tmp/check.png

Names go left to right. The tool cuts each pose out (keys out a flat background and the red rim some
generators paint around figures), drops ink specks, lines the poses up on their feet, scales to 512 px tall,
quantizes, and writes `<id>.png` + `<id>/<pose>.png`. Then list the other poses under "frames" here.
Commanders: `attack` (or `ult`) shows while they cast their ULT; `hit` when they take damage.

Frame LOOPS (an animation drawn as N frames in equal grid cells, over one or more sheets):

    python3 -I tools/slice-sheet.py A.jpg,B.jpg,C.jpg kira --loop idle --grid 4 --holes

writes `kira/idle_00.png ... idle_11.png`; list it as `"loops": {"idle": {"n": 12, "fps": 8}}`. A looping state plays on
repeat (desynced per piece); a drawn idle loop turns off the code's idle bob. Every file of an id shares one canvas
(the tool pads them all to the widest, feet centred), so run the sheets for one character into the same folder.
Extra poses the game uses (all optional): `tap` (before the wind-up, then the wind-up also plays for ranged attacks),
`follow` (follow-through after a hit), `ready` (fighting stance while the piece is selected).

Play-once animations (a ULT): slice like a loop, with `--like idle` when drawn in the same cell framing as the idle loop
(keeps her size and feet spot), then list it with `"once": true`, e.g. `"ult": {"n": 12, "fps": 9, "once": true}`.
The game plays these names as sequences when they exist: `ult` (ULT cast), `hit` (hit-and-recover, back to rest when it ends),
`ko` (falls, holds the last frame, then fades). `walk` as a repeating loop plays while the piece moves. A later sheet drawn
at a different cell size: slice the first loop of it without `--like` (e.g. walk), then `--like walk` for the others.
If the tool says the canvas grew (effects below the feet / above the head), set the `h` and `"y0"` it prints.


Commanders: `ult` once-sequence plays on their ULT; `skill` once-sequence plays before any ability effect of that unit.
`"as": "otherId"` in the manifest reuses another id's art (e.g. `"mayor": {"as": "therma"}`). Add `"scale": 0.8` to show it smaller there.
`release` (v2.186): art whose `ult` drawings end wound up plays this once-sequence when the ULT goes off (Cleo borrows it from her attack).

## Loading (v2.56)
The game waits only for `manifest.json` and each `<id>.png` before it starts. Everything in the `<id>/` folders
(poses, loops) loads in the background afterwards, so adding more animation frames doesn't slow startup.
Until a pose or loop has fully arrived, the piece just shows its main `<id>.png`.
