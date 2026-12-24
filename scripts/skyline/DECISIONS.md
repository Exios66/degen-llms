# Which pictures the game needs, and why (for the render queue)

From trying real layers in the real rooms (`docs/js/gfx/skyline.js`), 24 December. The game takes any view in the format of LAYERS.md: `python scripts/skyline/install.py web/NAME [KEY] [x,y,ground,eye]` copies it, makes the small sheet and enters it in `docs/js/gfx/vegas/pictures.js`. A second install under the same name replaces the first. A place without its own picture shows the nearest one that looks its way, at its own true bearing.

## Two kinds of picture

**Ring, for rooms out of doors:** `"pano":1, "fov":360`. Always the full circle: photo mode turns, and one ring serves every room that stands there.

* Width **4096**, 5120 for `mandalay_beach` (shown larger). At 1080 lines the walk shows 21 dots a degree times the lens (0.38 to 0.58); 4096 gives 11.4. The proofs (2880 and 3264) are visibly soft in the walk even at 720 lines. 8192 is the most many cards take.
* Height: `"below":0.16`, `h = w * 50/360` (4096 x 568): 8 degrees under the horizon, 42 above. The set hides what is lower. Where a tower stands within 200 m (strip_sidewalk, front_drive, valet_garage, dest_mandalay_bay, dest_luxor) use 62 degrees, `h = w * 62/360`, `"below":0.13`: at 40 degrees Mandalay Bay's tower lost its roof and its name at the top edge.
* The bearing in the json only says where the picture's middle is. The game turns the ring itself.

**Pane, for windows and pages:** perspective. The rooms ask for tangents -1.3..1.3 sideways, -0.5..0.36 up and down: `"fov":108, "pitch":-4, "w":4096, "h":1300`. Smaller fields leave open sky at the sides of the glass. The size matters most here: a window wall fills half the screen with 35 degrees of town, 27 dots a degree at 1080 lines; the proof (1440 for 96 degrees) is clearly soft there.

`spp`: the proofs have 5 or 6, and the denoiser smears leaves and small windows at that; take what LAYERS.md uses (32) if time allows. That is a judgement from the proofs, 32 was not tried in the game. quality 84 of pack.py is right. Measured: 0.5 to 0.6 MB a view for the proofs with small sheets of 0.19 to 0.26 MB; at the sizes above expect two to four times that. `smoke-test-skyline.mjs` allows 9 MB a view and 0.9 MB a small sheet.

## What each room needs

| key | standpoint, `at` | kind | lens, dip in the game | what must be seen |
|---|---|---|---|---|
| `mandalay_beach` | -95, -133, ground 4, eye 2; bearing 232 | ring 5120 | 0.58, 8 | photographs 10 and 11: over the water the convention centre and the McCullough Range, sunset right of the middle; tower behind the guest |
| `beach_club`, `cabana_row`, `lazy_river`, `rave_stage` | as in data.js | ring | 0.45 to 0.5, 8 | gold tower and W. **Most urgent after the first three:** until then they show the beach's ring, in which a wall of the wing beside the sand fills the view to the north-east. One ring at lazy_river can serve all four at first |
| `strip_sidewalk` | 174, 10, -2, 2; the game looks along 302 | ring, 62 degrees high | 0.38, 7 | hotel left of the middle, Luxor right, New York and the Strip at the right edge |
| `strip_luxor`, `strip_excalibur`, `excalibur_courtyard`, `front_drive`, `valet_garage`, `sky_bridge` | data.js | ring | 0.4 to 0.8 | `sky_bridge` looks far down: `"below":0.4`. The kerbs of the Boulevard must have their own ring, the nearest one shows another crossing |
| `foundation_room`, `guest_room`, `guest_corridor`, `delano_wing`, `skyfall_lounge` | data.js | pane, bearing of the room | 0.75 to 1.2 | hide the building you stand in |
| `mandalay_place` (luxor_atrium looks three ways) | data.js | ring | 1 | |
| pages: `guest_room` and `foundation_room` at bearing 1 for the balcony, `dest_*` and the five kerbs in `SIGHTS` of docs/js/ui/city-scene.js | there | the panes above serve the balcony; kerbs need a ring each | 1 | their stills in docs/assets/venues/sets are still of the old city: run `scripts/capture-city-stills.cjs` when the views are in |

## What the picture must leave to the room

The set in front is built by the game, so these must not stand in the picture a second time: leave out everything within 25 m of the standpoint (loungers, palms, kerb furniture, people, parked cars); for `mandalay_beach` also the wave wall, the beach stage, the light masts and the rock work, all built in the room: in the proof a second blue stage roof with the name on it stands behind the toy one, and a second pool behind the hedge. For `strip_sidewalk` the low brown building on the near side (bearing 40 to 140) comes out huge and blurred in photo mode when it is nearer than about 60 m; leave out what is nearer than that on the east side, or move the standpoint 10 m north. Ground and road may stay: the set's own ground thins out over the last fifth of its radius and the picture's shows through.

## How it is lit in the game

* Tone: the picture's own AgX. The engine takes the later ACES curve and the room's contrast and saturation off again, so what rebuild.py shows is what the guest sees. Two things are added in rooms out of doors, not on pages: gain 1.15 at night to 1.55 by day, because the toys in front stand in full sun, and 30 % of the hour's haze by distance (e-folding 2.6 km), which holds the town back.
* No lens blur on the city: the miniature lens of the higher tiers now stops at the set. Blur made it a cheap backdrop; sharp, it reads as the real place outside.
* Horizon: lowered 6 to 9 degrees in the camera's direction, so that it lies at about a third of the frame. In photo mode it stays level in every direction, and rises to the height of the eye as the camera comes down.
* Beam: the top row of `lamp_thin` goes on straight up above the picture, so Luxor's beam must leave the picture through the top edge, at full strength.
* Sphere, cars, aircraft, wheel cabins and fountains move by themselves on top. Keep the still versions in: the moving ones are light and pass over them. Traffic lamps should stay in `lamp_streets` faint, or cars look doubled.

## For the castle and pool builders

* `strip_sidewalk`: the billboard on the right ("So close") covers exactly the place where New York and the Strip would show. Lower it, or move it to the left side. On a phone, where it is cut off, the view is much better.
* Hedges and palms at the north edge of the pool take the lower half of the town. Nothing solid higher than about 1.6 there.

## How the proofs were made

`extra/engine/q5.sh "side found beach"` with near-model/n7.blend: 2880 x 400, 1440 x 720 and 3264 x 450. `p.py` beside it is shot.py with a memory: every finished light is kept, so a run that the machine's memory killer took goes on where it stopped (three renders at once need 15 GB; that cost most of the time). Useful for the final queue: it changes nothing in the pictures.
