# Traced rooms: how they are made and what the game reads

A converted room is drawn from files made in Blender instead of being put together in the browser. Its light is path traced once and stored; the browser adds
up the layers that burn at the hour on show, with the same clock and shares as the city (`docs/js/gfx/skyline-sums.js`), and one tone curve for room, people and city.

| Here | What |
| --- | --- |
| `world/` | rooms: geometry, materials, lamps, bake (`python build.py ROOM lay`, `look`, `bake`, `pack`) |
| `voxel/figures/` | everybody in the game, one recipe each: `docs/assets/people` |
| `people/` | movements from the Rocketbox library: `docs/assets/people/motion*.bin` |
| `people/rb_cast.py` | one Rocketbox character or costume into mesh, atlas and masks: `ROCKETBOX=<library> python rb_cast.py [--costumes <folder>] <Name> ...` (needs `bpy`, `opencv`, `scipy`; `meshoptimizer` for `rb_pack.mjs`); who gets which colours, tags and repairs: `rb_people.json`; `--list` writes `docs/assets/people/cast.json` anew |
| `pack.py` | lightmaps, light volume, `room.json` |
| `small.py` | the materials' pictures in small, for low graphics; run it whenever `docs/assets/world/tex` has changed |
| `optimise.mjs` | `raw.glb` to `room.glb`: welded, quantised, meshopt; prints size, draws, triangles. Beside it `room.small.glb` for low graphics: without what is `fine`, softer edges, about half the triangles |

Python runs with Blender as a module (`pip install bpy numpy pillow`). The reader is `docs/js/gfx/traced/` and `docs/rpg/js/world3d/TracedRoom.js`; `node scripts/smoke-test-traced.mjs` checks every room that `docs/assets/world/rooms.json` lists. A room that is not in the list, or whose files cannot be had, is built the old way.

## `docs/assets/world/<map id>/`

**Space.** 1 unit = 1 m = 1 tile. x east 0..30, y up, z south 0..30, floor at 0; in Blender X = x, Y = -z, Z = y. Walls and ceilings are one-sided and face into the room: the camera sees through them from behind.

**`room.glb`**, no pictures inside, packed with gzip.
- `TEXCOORD_0` beyond 0..1 is squeezed into that range by `optimise.mjs`; the primitive's extras `uv0: [x, y, span]` say where it lay.
- `TEXCOORD_0` the material's, in metres. `TEXCOORD_1` the lightmap's. `COLOR_0` multiplies the colour (and the light of what glows).
- Extras on nodes:

| Key | Meaning |
| --- | --- |
| `lm: n` | lightmap atlas; without it a thing is lit by the light volume, as instances and people are |
| `cut: 0/1` | whether it thins out when it stands between eye and guest; tall things do so unless told otherwise |
| `mirror: 0` | not in the floor's reflection |
| `when: "2,3"` | only in these quarters of the day |
| `hide: "y>6.4"` | not drawn while the camera is there; `g` is how far south the guest stands, `&` joins rules: `"z>27.6&g<26.4"` |
| `lamp: "lamp_x"` | glows by the share of that layer |
| `live: "screen:NAME"` | a surface the game paints: `room.screens[NAME]` is its texture |
| `fine: 1` | left out on low graphics |
| `crisp: 1` | a thing of cubes that keeps its middle level far away, where the leanest would crumble (balloons) |

- `EXT_mesh_gpu_instancing`, if wanted with `_LMST` (scale and offset in the lightmap for each instance). `_AO` on vertices darkens hollows of things without a lightmap.
- Material names are keys of `materials.json` (fields: head of `docs/js/gfx/traced/materials.js`); `city_glass` shows the city, a `water_*` without an entry there is left out and the game's own water put in.

**`lm<n>.<layer>.webp`**, and `.small.webp` at half size for low graphics: what a white surface shows, direct and bounced, linear, exposed so that 1 is white under the tone curve. Coded `log2(1+L*k)/log2(1+S*k)`, k and S in `room.json`. Layers: `always`, `day_dawn … day_night`, `lamp_windows|streets|floods|signs`, any other `lamp_<name>`.

**`volume.bin`**: gzip, half floats, `[layer][y][z][x][red, green, blue, sun][level, x, y, z]`, the light in the air on a grid of about 2 m. Day layers leave the sun's disc out and give the share of it that is seen in `sun`.

**`room.json`**

| Key | Meaning |
| --- | --- |
| `layers` | `{ name: { sun: { dir, color }, share: [[height of the sun, share], …], as: "signs", blink } }` |
| `atlases`, `volume` | written by `pack.py` |
| `probes` | `[{ at, box }]`: where the engine takes the pictures the room mirrors, and the walls they are thrown on |
| `camera` | `pitch, dist, fov, look, rise, ahead, turn, margin, roof, min [x,z], max [x,z]`; indoors at least `roof`, `min`, `max`. `walls: [west x, east x, south z]` if they are not the box of the first probe: what hangs within 45 cm of a wall is left out while the camera is behind it. `end`: where the floor ends in the south; on an upright screen the eye then comes nearer instead of looking over that edge |
| `deep` | `[power, level]`: deepens the light for room, things and people alike: a place is darkened the more it lies below `level` times the brightness of the middle of the room. The lobby has `[.5, 2]`; without it the light is as it was traced |
| `city` | `{ place, bearing }`, or `false` |
| `ground` | `{ y, half, middle, reach }`: run the city's ground in round the plan |
| `live` | up to three `{ color, kind: "beat" or "blink", every, low, as }` for the groups in `lm<n>.live.webp` |
| `signed`, `keep` | doors with a sign of their own; things of the old dressing that move and stay; `stripTraffic` drives with the cars of `things/`, `road: { y }` says how low the road lies |
| `furnish` | `{"most": [near, far], "clear": m}`: triangles that finer levels of the things may add on high, and how near to the line from the eye to the guest a thing gives way too |
| `spouts` | fountains: `[x, y, z, rise, run, direction in degrees]` each, falling into pools whose water lies at y -0.1 |
| `camera.round` | the eye goes round somebody who stands between it and the guest |

Budgets: a room's own files 4 MB for the first picture on high and 1.5 MB on low, what rooms share 8 MB and 1.5 MB, 250 draws and 700 000 triangles on medium with the crowd.
