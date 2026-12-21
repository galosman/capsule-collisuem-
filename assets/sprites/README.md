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
