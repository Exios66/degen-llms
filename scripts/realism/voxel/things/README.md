# Things of cubes

Every movable thing of the walk (188 names in `docs/assets/world/things/list.json`) as small cubes: 2.5 cm for the large, 1.25 cm and less for the fine.
Screens, reels, lettering, felt prints, cards, glass, water and flames stay sharp: they are ordinary surfaces. They are the same for near and far, so they stand once, in `NAME_lo.vox` (`leaf()` in `pack.py`, `sharpParts()` in `things.js`).

| file | what it does |
| --- | --- |
| `vkit.py` | the grid `V` with its shapes (box, ball, cyl, lathe, poly, tube, ring, sdf, hull, skin), its patterns (speck, grain, bands), signs, panes and `v.old(name)`, which takes a model of `../../props` and turns it into cubes |
| `models/*.py` | the things. `@thing(name, cell=, lo=, far=, hang=, held=)`; `zz_rest.py` converts whatever has no drawing of its own |
| `look.py` | a picture of things under studio light: `look.py out.png -q 24 -c 5 -w 330 sofa_2 gilt_lion@30` (`-f` far level, `-p` pitch) |
| `pack.py` | writes `docs/assets/world/things/NAME.vox`, `NAME_lo.vox`, `list.json` and `docs/assets/people/held.vox` (what people carry) |

    pack.py                      # everything
    pack.py gilt_lion sofa_2     # some things
    pack.py lobby. casino.       # all of a file in models/

Needs Python 3.11 with numpy, numba, Pillow and `bpy`; `WORK` is a folder of its own for `lib/`, `FONTS` holds the open fonts of `../../props`.

- Axes as in the game: x right, y up, front to +z. Metres.
- A tone is a string: `'cloth #a82329 dye'` = stuff, colour, and `dye` if a room may tint it. The dye multiplies, so what is to take any colour is drawn in light greys.
- A room places things by name: `R.cubes = True`, then `R.thing(...)` as before; the browser reads them with `docs/js/gfx/voxel/things.js`, carried things with `docs/js/gfx/voxel/held.js`.
- Three levels: near, far (cubes twice as large, or as large as `lo=` says) and, for leaves and flowers (`HEAVY` in `pack.py`), a leanest one, the second part of `NAME_lo.vox`. The game chooses by how large a cube is seen and by what the quality can bear (`COARSE`, `MOST` in `things.js`); mirrors get the leanest.
- A thing is never cut by an open wall of the room: it is there or not (`ROOM_WHOLE`).
- `node scripts/smoke-test-traced.mjs` checks the files and the choice of levels.
- All shapes and drawings are own work; the lettering uses the open fonts listed in `../../props/README.md`.
