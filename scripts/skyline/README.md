# The real Las Vegas, ray-traced

These scripts model the valley round Mandalay Bay from public data, light it for six kinds of daylight and five kinds of lamps, and write the pictures in [`docs/assets/skyline/`](../../docs/assets/skyline/) that [`docs/js/gfx/skyline.js`](../../docs/js/gfx/skyline.js) blends by the resort's clock. They are run by hand when the city changes, never in CI. Nothing they download is kept in this repository.

The city is that of December 2026: the ballpark under construction on the old Tropicana lot, the blue guitar where the volcano was, no Tropicana, no Mirage. Names on the hotels are plain lettering; the pictures on the screens are our own (`pictures.py`).

## Run it

Needs Linux, Python 3.13, Node, 25 GB of disk and 10 GB of free memory. Fonts: Liberation, DejaVu and Inter in `/usr/share/fonts`.

```bash
cp -r scripts/skyline /somewhere/city && cd /somewhere/city      # everything runs inside a copy: it leaves gigabytes beside itself
export GAME=/path/to/this/repository
python3 -m venv venv && . venv/bin/activate
pip install bpy==5.3.1 numpy==2.5.5 scipy==1.18.1 opencv-python-headless==5.1.0.95 shapely==2.2.0 pyarrow==27.0.0 laspy==2.7.0 lazrs==0.9.0 rasterio==1.5.2 OpenEXR==3.5.5 pillow==13.0.0 requests==2.34.2
./fetch.sh          # map, laser scan, satellite pictures: about 800 MB
./make.sh           # model, lamps and sky: city.blend
python shot.py '{"place":"guest_room","hide":["mandalay_tower"],"hour":"dusk","w":800,"h":400,"spp":8,"out":"look.png"}'      # one quick picture
python clouds.py web/look.clouds.webp && python pack.py look web/look && python install.py web/look      # the sky, once for all views
./queue.sh          # every view of views.txt, straight into the game; 10 to 20 minutes each
node $GAME/scripts/smoke-test-skyline.mjs
```

After new views, `node scripts/capture-city-stills.cjs` takes the stills of the balcony and the limousine's stops again.

`data.json` (buildings, roads and standpoints) is written by `places.mjs` from the game's own `docs/js/gfx/vegas/data.js`, which `scripts/build-vegas-skyline.py` makes from the same map. Change a standpoint there, never here.

## What does what

| step | scripts |
|---|---|
| fetch | `fetch.sh`, `map.py` (map and terrain), `lidar.py` (laser scan), `sat.py` (satellite) |
| measure | `prep.py` finds solids, trees, cars and bare earth in the scan; `ground.py` colours the ground; `glow.py` places every street lamp and the light it throws; `mkskins.py` holds colour and window pattern of the hotels; `pictures.py` paints the screens; `planes.json` are the aircraft the scan saw parked |
| model | `build.py` writes `city.blend`. `walls.py`: plain buildings. `near.py` and its parts `near_*.py`: everything from Mandalay Bay to New York-New York, measured in the scan, window by window |
| light and place | `shot.py` loads the city and renders one view. Its parts: `relight.py` (lamps by group), `night.py`, `towers.py` (the farther Strip), `special.py` (Sphere, wheel, Eiffel Tower, signs, screens), `props.py` (trees, cars, poles), `streets.py` (the pavement at one's feet), `grove.py`, `valley.py`, `cull.py` (leaves out what a view cannot see), `light.py` (sun, sky, camera), `grade.py`, `layers.py` |
| look | `look.py`: sky, haze, exposure, which lamps burn when, tone. The shader does the same sums. `skybake.py` and `skyset.py` compute the sky, `clouds.py` the high clouds, `regrade.py` develops a saved picture again |
| pack | `pack.py` and `rebuild.py` (its proof), format in [LAYERS.md](LAYERS.md); `glint.py` takes a baked glint of the moon off dark glass; `install.py` puts a view into the game; `queue.sh` does it all for `views.txt` |
| helpers | `nodes.py` (short hand for shader graphs), `hold.py` (keeps memory free for a render that still grows) |

## The views

The parts of `shot.py`'s order, as in `views.txt`: `NAME|x,y,ground,eye|what else shot.py is told`.

* **Rooms out of doors** get a ring: `"pano":1,"fov":360`, 4096 wide. 50 degrees high with `"below":0.16`; 62 degrees and 0.13 where a tower stands within 200 m; `"below":0.4` on the sky bridge, which looks down. The game turns the ring itself.
* **Windows** get a pane: `"fov":108,"pitch":-4`. The rooms ask for tangents of -1.3 to 1.3 sideways and -0.5 to 0.36 up and down.
* **The limousine's stops** get a pane a little wider than the picture on the page (`SIGHTS` in `docs/js/ui/city-scene.js`).
* `hide` leaves out the building one stands in, and whatever the room builds itself: Luxor's sphinx and obelisk, Excalibur's castle, the wave pool with its stage and masts (`poolside`, `loungers`; `"grove":1` plants over the water). `without` drops low buildings in a box on the map that would only be a wall in front of the camera; `clear` keeps plants and cars at a distance.
* `spp` is the number of light samples by day (`nightspp` for the moonlit layer), `lampspp` for the lamps, `thinspp` for the beam and the pyramid's edges. 6 to 8 and 10 are enough with the denoiser; the picture hardly changes above that.
* A view weighs 0.8 to 1.5 MB. `smoke-test-skyline.mjs` allows 9 MB a view and 0.9 MB for its small sheet, which phones load first.
* `delano_wing` sees the moon in the pyramid: `python glint.py web/delano_wing 1776 520 100`, then install it again.

A place without a picture of its own shows the nearest one that looks its way.

## Sources and licences

| what | from | terms |
|---|---|---|
| buildings, roads, land use, water | Overture Maps, release 2026-12-16.0: OpenStreetMap contributors, Microsoft and others | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); credited in [CREDITS.md](../../CREDITS.md) and in the game |
| laser scan `NV_ClarkCo_2_B22` | U.S. Geological Survey, 3D Elevation Program, through AWS Open Data | public domain |
| terrain | AWS Terrain Tiles; 3DEP and SRTM data courtesy of the U.S. Geological Survey | public domain |
| ground colour, September and October 2026 | contains modified Copernicus Sentinel-2 data 2026, through AWS Open Data | free and open, with that notice |

The renderer is Blender's Cycles, used as the Python module `bpy` (GPL; it is a tool here, no part of it ships). Shapes, colours and lights of the hotels were judged from photographs, none of which is in the model, the pictures or this repository.
