# The things: cars, plants, furniture, tables, machines

Models in metres, made by code with Blender as a Python module (`pip install bpy numpy scipy pillow`). Every model has two levels, `name` and `name_lo`.

    SCANS=<folder> FONTS=<folder> WORK=<folder> ./build.sh            # everything
    ./build.sh cars casino                                            # two modules
    python quick.py out.png -c 4 slot_1 car_taxi@120                  # a look in seconds; backs of faces are magenta
    python make.py -f -s out.png -c 4 slot_1 car_taxi                 # the same, path traced
    python install.py ../../../docs/assets/world                      # pictures p_*.webp and materials p_* for the game

Written to `WORK`: `lib/NAME.glb` (both levels, no pictures inside), `lib/library.blend`, `lib/materials.json`, `lib/tex/`, `lib/list.json`, `LIST.md` with sizes, triangles and the props each model replaces.

| File | |
| --- | --- |
| `kit.py` | the modelling kit: `box`, `lathe`, `tube`, `loft`, `grid`, `cushion`, `extrude`, `text`, `cut` (booleans), `sculpt` (melts parts into one carved skin); materials; UVs; hollows (`_AO`); the glb writer |
| `models/*.py` | one function for each thing, `@model(name, what it replaces, ...)` |
| `tex.py` | shared surfaces: colour made neutral, normal, occlusion/roughness/metal |
| `leaf.py`, `art.py`, `sym.py`, `art2.py`, `flame.py` | drawn pictures: leaves and petals; plates, papers, labels, screens; reel symbols; felts, cards, chips, slot screens; fire |
| `use.py` | `place(name, at, turn, lo, tint)` in any Blender scene |

## Conventions

- Blender axes: Z up, front to -Y (that is +Z in the game). Origin on the floor in the middle; what hangs has its origin at the hook or on the wall.
- Colour of a part is a vertex colour (`COLOR_0`), pictures are neutral. So a dozen materials serve everything, and a thing is dyed by exchanging one colour (`tint` in the list names the material).
- `TEXCOORD_0` in metres, or the place in an atlas for `p_art`, `p_print`, `p_screen`, `p_layout`, `p_card`, `p_slot`, `p_leaf`, `p_flame`. `TEXCOORD_1` lies flat without overlaps, for a lightmap.
- `p_glow`, `p_soft`, `p_screen`, `p_slot` shine with vertex colour times picture. `p_glass` keeps its opacity in the alpha of the vertex colour.
- No brands but the resort names of the game. Humour is in the signs, not in the shapes.

## Sources

Scans from [Poly Haven](https://polyhaven.com), all [CC0](https://polyhaven.com/license), 2K jpg, in `SCANS/<name>/<name>_{diff,nor_gl,rough,ao}_2k.jpg`: `oak_veneer_01`, `wood_table_001`, `leather_white`, `velour_velvet`, `rough_linen`, `curly_teddy_natural`, `palm_tree_bark`, `brushed_concrete`, `painted_plaster_wall`, `gravel_floor`, `dirty_carpet`, `rock_face`. The other surfaces and all drawn pictures come from the scripts. `FONTS` holds the site's own fonts as `marc.ttf` (Marcellus), `fig.ttf`, `figb.ttf`, `figx.ttf` (Figtree 400, 700, 900) and `yell.ttf` (Yellowtail). No model from outside is used.
