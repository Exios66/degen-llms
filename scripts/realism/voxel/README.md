# Rooms, things and people of cubes

The walk is drawn as ray-traced voxels: everything solid is made of small cubes (people 1.25 cm, things 1.25 to 2.5 cm, rooms 5 cm with ornament of 2.5 cm), lit by light that was traced in Cycles.
Not cubes: glass, water, flames, screens, cards, letters, the town outside.

| file | what for |
|---|---|
| `cubes.c`, `native.py` | the quick parts: meshes to cubes without holes, air, rectangles, hollows (compiled on first use) |
| `voxfile.py` | palette, `.vox` files (the format is described there), the layout of the light's sheet |
| `sample.py` | meshes with pictures on them to cubes with few clean tones |
| `masonry.py` | drawing a room: one grid, walls with axes of their own, frames, mouldings, patterns of stone |
| `ornament.py` | leaves, scrolls, Greek keys, compass stars, carpets as small drawings |
| `cubes_classic.py` | the classical hotel: piers, capitals, cornices, trays, galleries, doors, lifts, desks, lustres |
| `cubes_hotel.py` | the quiet floors upstairs: silk between ivory panels, numbered doors of guest rooms, beams on slim piers, curtains, the woven carpet of linked rings, windows over the town |
| `cubes_seas.py`, `carpets.py` | the gaming halls: mahogany and damask, coffers with bowls of capiz, vaults, palm columns, the frieze of waves, cage, lit signs, planted dividers, rows, islands and carousels of machines, neon, wheels, a thatched bar; carpets drawn for the grid (`python carpets.py OUT.png` shows them) |
| `cubes_street.py` | the boulevard: pavements of drawn stone, a sunk wet road with kerbs, neon of cubes that glow, pools and fountains, porte cochere, wings with arched windows, gates, garden walls |
| `rooms/NAME.py` | a room; it wins over `../world/rooms/NAME.py` |
| `room.py` | joins a room of cubes to `../world`: faces, light, files |
| `things/` | furniture and what people carry, see there |
| `people*.py`, `people-*.mjs` | people, see below |

In the game: `docs/js/gfx/voxel/` (`vox-file.js` reads, `cubes.js` is the look of a cube, `room-cubes.js`, `things.js`, `reef.js`).

## Converting a room
1. Copy the room's script from `../world/rooms` to `rooms/`. Volume, layers, world, probes, camera, views, lamps and `furnish` stay as they are; `R.cubes = True` takes furniture from the files of cubes.
2. `H = R.hall = masonry.Hall(lo, hi)`: a block of rock. `H.seeds`: a point in the open air of the room. `H.carve(…)` every space first, then draw into it. The grid's cell is 2.5 cm; plain walls and floors use cubes of two cells, so their edges lie on whole 5 cm.
3. Colours: three or four close tones a stuff (`H.look`). Contrast belongs to the pattern (borders, inlays, panels), not to noise. Floors are drawn for the grid: widths in whole cubes, the same in all quarters.
4. `with H.group(name, …)` for what needs a flag: `cut=1` (gives way before the guest: piers, desks), `cut=0` (never: ceilings), `mirror=1` (polished floor), `mirror=0` (not seen in it), `hide='y>6.9'`, `light=0` (lit by the air, for what glows), `fine=1` (not on phones), `gives=1` (gives way as a whole and at once, never cube by cube: piers; the floor and whatever else lies behind it gets its faces as if it were not there).
5. Ornament that is only seen from afar costs as much as that before one's eyes, and shimmers: `H.blunt(box)` cuts it again in whole cubes of 5 cm. A room of 30 by 30 m should stay under 250 000 rectangles (`build.py NAME look` prints them).
   Lines of gold one cell wide fall to crumbs in the simple room of 5 cm cubes. Make them of a look with `wins=1` (`T.line1` in the lobby): one cell is then enough for a large cube of gold. Draw repeating ornament in whole 5 cm (`even`, `frieze` in `cubes_classic.py`), and look at the simple room as well: `SMALL=1 python ../world/build.py NAME look VIEW`. Nearly everything one sees beyond a few metres is that room.
6. What stays sharp goes through `R.add` as before: panes (`glass`, `city_glass`), letters (`title`), water. Letters and screens on a sign that gives way (`H.group(NAME, gives=1)`) say `cut=0, gives='NAME'` and go with it; neon on it is a group `neon_NAME`. Letters that burn need dark sides, or they run together when seen at an angle. A screen painted by the game (`live='screen:…'`) runs its `uv` from (0, 0) below left to (1, -1) above right.
7. Outdoors `R.extra['deepSun']` says how far bright and dark are spread under the sun, `deep` how far at night. `node ../../check-rooms.mjs` finds whoever stands in the cubes.

A change of colour within one stuff leaves the light's sheet as it is; another stuff (gold instead of brass) cuts the rectangles anew and needs a new bake.

The commands are those of `../world` (README there): `python ../world/build.py NAME look VIEW`, `bake`, `pack`. `pack` writes `room.vox` and `room.small.vox` beside the usual files. The small one is the same room cut again in cubes of 5 cm, about a third of the rectangles (`room.coarse`; `R.coarse = dict(least=…, flat=…)` for bars, leaves and carpets), its light looked up from the full bake: low graphics draw it, and on high the polished floor mirrors it. A cube face has a quarter of a dot of light or more (`light`: cells a dot, 2 unless said otherwise); nothing lies between the pieces on the sheet, the game reads each from the middle of its first dot to the middle of its last.

What a room may ask of the game (words in `room.json`, set through `R.extra`, `R.camera`, `R.layers`):
`city={'place', 'bearing', 'behind': 1}` a town behind windows that lie at the guest's back, loaded when a photographer turns round; `pond={'at', 'r', 'floor'}` water with koi (`docs/js/gfx/voxel/pond.js`);
`camera parts=[[[x0, z0, x1, z1], {min, max, end, walls}], …]` for a plan of several halls: other bounds of the eye where the guest stands in that part; a group `wall_NAME` with `gives=1` is a whole wall between two of them; `city lens, dip`: how large the town stands in the windows and how low its horizon, `bright`: how much brighter its lamps are by night than in the photograph; `live='screen:plates'`: door plates with the numbers of the stay (`cubes_hotel.plate`); the material `city_sheet` shows the town where another part of the map lies behind the window;
`camera front=True` for a hall whose front wall is open: the eye keeps away from the corners, so that nothing beyond the side walls shows; `share=[[height of the sun, share], …]` on a layer, also on `always`: lamps dimmed by day and late at night;
`R.under = [(x0, z0, x1, z1)]` lights the floor under a thing that gives way like the floor round it. `R.steps = .12` lights the edges of dunes and footprints lower than 12 cm like the ground beside them (no black lines on sand by night). `R.even = True` takes the last blotches of colour and light out of large quiet walls (`even` in `../world/filter.py`); a thing with `dear=1` keeps its fine cubes from afar and on low graphics: the landmark of a room.
Staff stand clear of their desks, every thing that can be used is there in cubes, and the tiles that the plan shuts (`solid` in `docs/rpg/js/world3d/rooms/`) fit the cubes that stand on them.

Checks: `node scripts/smoke-test-traced.mjs`, `node scripts/check-rooms.mjs`.

## Near and far

`room.small.vox` serves three times: as the whole room on low, as what a polished floor mirrors on high and ultra, and there also for every part that stands far off
(`docs/js/gfx/voxel/room-cubes.js`, `pair` and `look`). A part keeps its fine cubes while a cube of 5 cm is larger on the screen than `COARSE` dots and the triangles this
costs in all stay under `MOST`; `dear=5` on a group lets it count as five times nearer. The pieces of the plan carry their edges (`tile`): faces of the simple room are cut
there (`cut_up`), faces of the fine room that reach into the next piece stay drawn, so that no hole opens between two levels. Patterns one cell wide on a flat ground, such as
the net on the lift doors, are lost in the simple room.

## People
Every person of `docs/assets/people/cast.json` becomes solid pieces, one a bone: no skin bends, so nothing stretches, and the pieces reach into each other at the joints, so nothing opens.

| file | what for |
|---|---|
| `people-read.mjs`, `people-figure.mjs` | the dressed characters that `../people/rb_cast.py` writes (`CAST`: `cast.json` and `cast/`, 43 MB, not in the repository) as plain points, triangles and pictures |
| `people_body.py` | a body on a field of 5 mm: closed cloth, straight folds, left like right, which matter every place is made of |
| `people_pieces.py` | cuts it into pieces: trunk, balls for shoulders and knees, sleeves and legs drawn out evenly, seven hands, rings for skirts and the tails of jackets |
| `people_paint.py` | few clean tones, collars, ties, buttons; the places of eyes, brows, lips and beards, which the game draws |
| `people.py` | writes `docs/assets/people/vox/ID.vox` (cubes of 1.25 cm, head and hands 1 cm) and `ID_s.vox` (2.5 and 5 cm) |
| `people_worn.py` | hats, glasses, souvenirs, boxing gloves: `docs/assets/people/worn.vox` |
| `people-solid.mjs` | the pieces as solids for checks without a browser: hands in the body, open joints, soles |

    ROCKETBOX=… python ../people/rb_cast.py --out CAST …       once: the characters, see ../README.md
    node people-read.mjs CAST RAW                               once
    python people.py RAW [ID…]                                  about 20 s a person on one core
    node ../../smoke-test-people.mjs; node ../../smoke-test-people-motion.mjs

The header of a file holds beside the usual: `paint` (what each tone is: rgb, stuff, light, `dye` 0 to 2, `zone` and `cell` of a face), `figure` (joints, anchors, foot, tall), `measures` (seat, thighs, widths), and for each part
`name`, `level` (0 fine, 1, 2 far), `bone`, `frame` and `origin`; rings of skirts also `high`, `under`, `walls` and `legs`. In the game: `folk.js` fetches, `figure-vox.js` makes one skinned mesh of a body and paints it for a person,
`figure-face.js` draws the face, `figure-rig.js` moves the pieces (soles flat, skirts over both legs, which hand is shown), `people.js` is what everybody else uses.
The bodies are Rocketbox characters (MIT, `docs/assets/people/LICENSE-rocketbox.txt`) in costumes of our own.
