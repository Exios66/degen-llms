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
| `FONTS` | folder with the lettering: `marc.ttf`, `fig.ttf`, `figb.ttf`, `figx.ttf`, `yell.ttf` (Marcellus, Figtree in three weights, Yellowtail; all SIL OFL) |
| `LIB`, `MATERIALS` | the library of things: `NAME.glb` with its low version `NAME_lo`, and its materials; a missing thing is reported and left out |
| `THREADS`, `SPP`, `BOUNCES` | for the path tracer; a layer's own `spp` goes before `SPP` |
| `LAYER`, `W`, `H`, `FLIP` | for `look`: which light, picture size; `FLIP=1` paints the backs of faces red, which must not be seen anywhere |

| File | |
| --- | --- |
| `shapes.py` | meshes in metres, each with the place it takes on the lightmap: `sweep`, `lathe`, `box`, `wall`, `floor`, `slabs`, letters |
| `classic.py` | the hotel's halls: piers, cornices, coffers, panelling, doors, lifts, lanterns, desks, stone floors with inlay |
| `street.py` | roads, kerbs, drains, pavings, planters, basins, garden walls, canopy, shelter, signposts |
| `roomkit.py` | `Room`: `add(material, mesh, dens)`, `thing(name)` from the library, `proto`, `put`, `lamp`; the layout of the lightmap; the model file |
| `stage.py` | everything that touches Blender: materials, lamps, the town's light, baking, filtering, pictures |
| `lighting.py`, `sun.json` | sun, sky and the lamps of the town at the clock's hours, the same as in the rings of the skyline |
| `bakery.py` | the layers and the files |
| `rooms/` | one file for each room, with `build(R)` |

## Shapes

x east, y up, z south, as in the walk. A profile's `a` stands out of the wall and `b` goes up; it runs from top to bottom. `rect(…)` goes round a thing with open air outside, `inside(…)` round a room. `dens` is the number of lightmap texels for a metre: 0 leaves the thing to the light in the air, which is right for letters, handles, rails, leaves and lamps. The room kit scales all densities until everything fits.

## Light

Lamps are placed where the fittings are and carry the name of their layer; `power` is what a white wall one metre away shows. Halls without windows have one layer, `always`. With windows the five hours of the day are added (`R.world`: place, bearing), outdoors also the town's four groups of lamps. A surface that glows (`glow_*`, `crystal`, `milk`) does not light the room by itself: put a lamp next to it, that is far less noisy.

Faces that lie inside something are found by a bake of their own, in which all backs shine, and are filled from their neighbours before filtering, so nothing dark creeps out from under walls.
