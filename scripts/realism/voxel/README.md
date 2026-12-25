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
| `rooms/NAME.py` | a room; it wins over `../world/rooms/NAME.py` |
| `room.py` | joins a room of cubes to `../world`: faces, light, files |
| `things/`, `people_*.py` | furniture and people, see there |

In the game: `docs/js/gfx/voxel/` (`vox-file.js` reads, `cubes.js` is the look of a cube, `room-cubes.js`, `things.js`, `reef.js`).

## Converting a room
1. Copy the room's script from `../world/rooms` to `rooms/`. Volume, layers, world, probes, camera, views, lamps and `furnish` stay as they are; `R.cubes = True` takes furniture from the files of cubes.
2. `H = R.hall = masonry.Hall(lo, hi)`: a block of rock. `H.seeds`: a point in the open air of the room. `H.carve(…)` every space first, then draw into it. The grid's cell is 2.5 cm; plain walls and floors use cubes of two cells, so their edges lie on whole 5 cm.
3. Colours: three or four close tones a stuff (`H.look`). Contrast belongs to the pattern (borders, inlays, panels), not to noise. Floors are drawn for the grid: widths in whole cubes, the same in all quarters.
4. `with H.group(name, …)` for what needs a flag: `cut=1` (gives way before the guest: piers, desks), `cut=0` (never: ceilings), `mirror=1` (polished floor), `mirror=0` (not seen in it), `hide='y>6.9'`, `light=0` (lit by the air, for what glows), `fine=1` (not on phones).
5. What stays sharp goes through `R.add` as before: panes (`glass`, `city_glass`), letters (`title`), water.

The commands are those of `../world` (README there): `python ../world/build.py NAME look VIEW`, `bake`, `pack`. `pack` writes `room.vox` and `room.small.vox` beside the usual files. A cube face has a quarter of a dot of light or more (`light`: cells a dot, 2 unless said otherwise); nothing lies between the pieces on the sheet, the game reads each from the middle of its first dot to the middle of its last.

Checks: `node scripts/smoke-test-traced.mjs`.
