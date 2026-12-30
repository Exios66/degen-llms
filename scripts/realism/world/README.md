# Building and baking a traced room

    node export-plan.mjs OUT [map id…]        # what stands where in the walk now: size, walls, doors, signs, things with place, turn and size
    python textures.py SCANS ../../../docs/assets/world     # tiling surfaces and their entries in materials.json
    python build.py ROOM look [view…]         # quick path traced pictures of the room's own views
    python build.py ROOM lay                  # draws, triangles, how full the lightmap is
    python build.py ROOM bake [layer…]        # light on surfaces and in the air, one layer after the other; what is done is kept
    python build.py ROOM pack                 # writes docs/assets/world/ROOM/

Needs Python with `bpy` (Blender as a module), `numpy`, `pillow`, `scipy`, `shapely`, `xatlas`, `opencv-python-headless`, `fonttools` and `pyoidn` (the lightmap filter), and Node with the packages of `../optimise.mjs`.

| Environment | |
| --- | --- |
| `WORK` | folder for unfinished work: pictures, layers, layout. Changed geometry throws the layers away, changed lamps do not (`REDO=1`) |
| `FONTS` | folder with the lettering, made by `python fonts.py FOLDER` from the game's own fonts |
| `PLANS` | the folder OUT of `export-plan.mjs`, for `rooms/hall.py` |
| `ROOMS` | another folder with room files, to try something out |
| `LIB` | the library of things (`../props`): `NAME.glb` with its low version `NAME_lo`; a missing thing is reported and left out |
| `MATERIALS` | another table of materials to look into, if a thing's materials are not in `docs/assets/world/materials.json` yet |
| `THREADS`, `SPP`, `BOUNCES` | for the path tracer; a layer's own `spp` goes before `SPP` |
| `LAYER`, `W`, `H`, `FLIP` | for `look`: which light, picture size; `FLIP=1` paints the backs of faces red, which must not be seen anywhere |

| File | |
| --- | --- |
| `shapes.py` | meshes in metres, each with the place it takes on the lightmap: `sweep`, `lathe`, `box`, `wall`, `floor`, `slabs`, letters |
| `classic.py` | the hotel's halls: piers, cornices, coffers, panelling, doors, lifts, lanterns, desks, stone floors with inlay |
| `street.py` | roads, kerbs, drains, pavings, planters, basins, garden walls, canopy, shelter, signposts |
| `roomkit.py` | `Room`: `add(material, mesh, dens)`, `thing(name)` from the library, `proto`, `put`, `lamp`; the layout of the lightmap; the model file |
| `stage.py` | everything that touches Blender: materials, lamps, the town's light, baking, filtering, pictures |
| `filter.py` | takes the noise out: broad pieces by Open Image Denoise, narrow ones among their neighbours in the room, so that nothing smears across the sheet |
| `lighting.py`, `sun.json` | sun, sky and the lamps of the town at the clock's hours, the same as in the rings of the skyline |
| `bakery.py` | the layers and the files |
| `rooms/` | one file for each room, with `build(R)` |

## A new room

1. `rooms/hall.py` makes a start out of the plan: `shell(R, plan('spa'), H=4.4, …)` builds walls with skirting, panels and cornice round the ground there is, doorways with doors where the walk has its doors, a floor with a border, a coffered ceiling with a lamp in each coffer, wall lamps, windows with the town behind them (`PANES`, or `glazed=[(x, z, width, height, sill)]`), light grid, probe, camera and views; `things(R, P)` puts the library's things where the walk has theirs and prints what the library has nothing for. `MAKE` (rugs, lifts, doors of guest rooms: built here), `TAKE` (old name to name in the library) and `SHINE` (which things are lamps) are tables to be added to. That is a clean plain hall, not a finished room: give it its own walls, fittings and light, and build what was printed.
2. Look at it from every side with `look`, then `lay`, then `bake`, then `pack`.
3. When the folder is complete, add the id to `docs/assets/world/rooms.json`, then run `node scripts/smoke-test-traced.mjs`. After new pictures in `docs/assets/world/tex` run `python ../small.py`.

`R.white = (r, g, b)` multiplies the light of all the room's own lamps: exposure and white balance in one place. `R.layers['day_gold']['gain'] = 2.4` lifts one layer when it is packed, without a new bake (a front that lies in its own shadow in the evening). `R.extra['grade'] = {'contrast': 1.2}` gives a room whose walls are all pale its darks back. `R.few` is the number of triangles below which copies of a thing are melted into the room instead of being drawn as copies. `R.keep` names things of the walk that the walk goes on drawing. `R.thing(name, model, lo, tint=…, swap={material: other})` changes a thing of the library for this room.

## Shapes

x east, y up, z south, as in the walk. The walk leaves out the wall between the eye and the room down to .04 above the floor, so whatever stands in a front opening begins at .042. A profile's `a` stands out of the wall and `b` goes up; it runs from top to bottom. `rect(…)` goes round a thing with open air outside, `inside(…)` round a room. `dens` is the number of lightmap texels for a metre: 0 leaves the thing to the light in the air, which is right for letters, handles, rails, leaves and lamps. The room kit scales all densities until everything fits.

## Light

Lamps are placed where the fittings are and carry the name of their layer; `power` is what a white wall one metre away shows. Halls without windows have one layer, `always`. With windows the five hours of the day are added (`R.world`: place, bearing), outdoors also the town's four groups of lamps. A surface that glows (`glow_*`, `crystal`, `milk`) does not light the room by itself: put a lamp next to it, that is far less noisy.

Faces that lie inside something are found by a bake of their own, in which all backs shine, and are filled from their neighbours before filtering, so nothing dark creeps out from under walls.

## How long it takes

On four shared cores without a graphics card, both proof rooms with a sheet of 2048 x 2048:

| | Lobby (6 layers) | Front of the hotel on the Strip (10 layers) |
| --- | --- | --- |
| preparing the scene | 3 to 7 min | 4 to 5 min |
| the room's own lamps | 13 to 21 min | |
| a daylight | 1 to 2.5 min | 1.5 to 3 min |
| a group of the town's lamps, half size | | 1.5 to 2 min |
| the light in the air, per layer | 1 to 4 min | 1 to 3 min |
| all layers | about 35 min | about 50 min |
| filtering and packing | 1.5 min | 1.2 min |

Memory stays under 4 GB. Colours, small things and a layer's `gain` need a new `pack` only.
