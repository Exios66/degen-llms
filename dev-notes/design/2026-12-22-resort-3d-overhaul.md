# Resort 3D overhaul — design

**Why.** The simulation is deep, but it presented as a text menu and a repeating
tile wallpaper. It sits in a portfolio beside polished work and should read as a
finished indie game and an homage to Mandalay Bay and the south Strip.

**Keep.** Rules engines (JS and Python), save format, quests, dialogue, NPCs, the
33 rooms and their collision grids, keyboard shortcuts, and the rule that a game
screen is written once and mounted by both the casino and the RPG.

**Change.**

1. *Renderer.* Phaser's 2D tiles are replaced by a three.js scene built from the
   same 30x30 map JSON. Logic stays in tile/pixel units (32 px per tile);
   the 3D layer converts to one world unit per tile.
2. *Shared art library* (`docs/js/gfx/`). Every prop, sign, material and person is
   built in code, and used by the RPG, the casino title and the key-art renders.
3. *Casino UI.* A resort design system: blue-hour Strip palette, self-hosted type,
   venue cards with art rendered from the 3D rooms, direct manipulation at tables.
4. *Statistics.* Odds are computed from the shipped rules and shown to the player,
   with a simulator and the player's own results against expectation.
5. *Game shell.* Options (graphics, audio, motion), achievements, gamepad.

**Approaches considered.** (a) Better 2D tiles: cheapest, but still flat and
repetitive. (b) HD-2D, pixel sprites in 3D rooms: striking, but the existing
32x44 sprites are the weakest art. (c) Full stylised 3D, chosen: one lighting model
for rooms and people, and the same models can feed the casino's art.

**Constraints.** No runtime CDN. Works from a static file server. Quality tiers
from integrated graphics up; software WebGL must still run for tests. Respects
reduced motion. Parody disclaimer stays visible.
