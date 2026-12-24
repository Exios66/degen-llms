> The owner's photographs (REFERENCE.md) are from late 2025 and early 2026; the Strip shown is that of December 2026, see CHANGED.md.

# The city in layers: one view, any time of day

Format version 2, fixed since 20:55 on 24 December. Numbers in look.json (shares, colours, tone) may still move: read them, do not copy them.

`shot.py` with `"layers":1` renders one viewpoint once per light and leaves linear pictures without sky. `pack.py` turns them into 8-bit WebP. The game adds them up by the clock. `rebuild.py` does the same sums in numpy and is the proof that nothing but the packed files is needed.

```
python shot.py '{"place":"foundation_room","hide":["mandalay_tower"],"w":2048,"h":950,"fov":80,"pitch":-4,"spp":32,"layers":1,"out":"out/foundation_room.png"}'
# `"keep":1` keeps every finished light in out/foundation_room.ck/: a run that was stopped goes on where it was
python pack.py out/foundation_room.layers.npz web/foundation_room          # a second call with a quality and a width (1024) makes the set for phones
python pack.py look web/look                                               # once for all views, and again after every change in look.py
python rebuild.py web/foundation_room out.png -4.5 245                     # sun height, sun bearing; then `am` for a morning, hour, minute
python rebuild.py web/foundation_room strip.png day                        # twelve times of day
```

A panorama: add `"pano":1`, `"fov":360` (or any width in degrees), and `"below":0.35`, the share of the picture that lies under the horizon. Columns are true compass bearings, rows are degrees of height: `bearing = J.bearing + (u - .5) * J.fov`, `height = J.fov * J.h / J.w * (1 - v - J.below)`. At 360 degrees the left edge joins the right one.

## The files of a view

| file | what | encoding |
|---|---|---|
| `x.day_dawn, day_morning, day_noon, day_gold, day_dusk, day_night` | town lit by sun and sky at that hour, haze of that hour in it, exposed for that hour. No lamps. Premultiplied by the coverage. Over the town's outline it holds the high ice clouds of that hour (south and west only), which fade out towards the upper edge | log, below |
| `x.lamp_windows, lamp_streets, lamp_floods, lamp_signs` | light of the town alone: rooms; street lamps, traffic, runways, aircraft; lit hotel fronts; names, screens and neon. The shine round the lamps reaches over the sky | log, below |
| `x.lamp_thin` | three masks, one colour each: R Luxor's beam, G the lines up the pyramid's corners, B the red lamps on the roofs. Their colours are in `look.json` (`beam`, `edges`, `beacon`) | log, below |
| `x.matte` | R coverage (0 sky, 1 town, soft at edges), G distance: `metres = 50*(pow(1201.0, G)-1)` | plain |
| `x.json` | camera, `k` and `S` of every layer, and where things stand in the picture (0..1 from left and top, metres): `beacons`, `roads` as lines of points `[u,v,metres]` (first entry: is it the Boulevard) for moving traffic, `fountains`, `eiffel` | |
| `look.sky.bin` | the sky itself, half floats RGBA, `[sun height][height above horizon][angle from the sun]`: rows at `90*(i/47)^2` degrees, columns 0 to 180 degrees, sun heights in `look.json` | float |
| `look.json` | knots and weights below, colours of the thin lights, `power` and `saturation` of the tone | |

A layer holds linear light. 8 bits are enough because they are spent on ratios, not on differences:

    v = log2(1 + L*k) / log2(1 + S*k)          L = (exp2(v * log2(1 + S*k)) - 1) / k

`S` is the brightest value kept (99.97 %, by day never above 8), `k` how far down into the dark the ratios reach (120; read both from `x.json`). One step is about 3 %, dark or bright.
The matte is stored without loss: a ground that lets one part in 250 of a setting sun through shows it as orange tiles.
Load these textures as data: `NoColorSpace`, no mipmaps made in sRGB, linear filter. Filtering the coded value is fine at the sizes used.

## Weights

`el` is the height of the sun in degrees (`hourAt(clock).sunAt.height`), `az` its bearing. The day layers crossfade between neighbours and always sum to 1; between two knots `f = smoothstep`.

| morning | -11 night | 4 dawn | 16 morning | 30.5 noon |
|---|---|---|---|---|
| **evening** | **-11 night** | **-4.5 dusk** | **5 gold** | **30.5 noon** |

The exposure is in the layers already, so nothing else is scaled. Lamps simply add, with these shares by the height of the sun (straight lines between the points, `lamps` in look.json):

| light | share that burns |
|---|---|
| `windows` | -9° 100 %, -4.5° 85 %, -1° 45 %, 3° 14 %, 8° 0 % |
| `streets` | -5° 100 %, -2.5° 80 %, 0° 25 %, 2° 0 % |
| `floods` | -6° 100 %, -3.5° 80 %, -1° 25 %, 1° 0 % |
| `signs` | -6° 100 %, -3° 95 %, 0° 70 %, 4° 40 %, 10° 16 %, 31° 10 % |
| `beam` | -10° 100 %, -7.5° 75 %, -4.5° 40 %, -2.5° 0 % |
| `edges` | -6° 100 %, -3.5° 70 %, -1.5° 0 % |
| `beacons` | -5° 100 %, 0° 60 %, 3° 0 % |

times these by the hour (`late` in look.json; the rest is 100 %). After two most fronts are dark and only names, screens and streets burn on:

| light | share by the clock |
|---|---|
| `floods` | 1:00 100 %, 2:30 14 %, 6:00 14 % |
| `windows` | 0:00 100 %, 3:00 45 %, 6:00 50 % |
| `beam` | 2:00 100 %, 2:36 0 %, 6:00 0 % |
| `streets` (less traffic) | 1:00 100 %, 3:00 62 %, 5:00 62 %, 6:00 100 % |

Between those, take what the game likes: a power cut on the Strip is `signs = floods = 0`, New Year's Eve is `signs = 1.4`.

The corners of the pyramid drift through the colours of `edges`, once round in about twenty minutes (`edge()` in rebuild.py): green, turquoise, blue, violet, and back. With reduced motion keep the first one.

## The sums

    city  = sum(day[i] * w[i])
    thin  = beam*share.beam*T.r + edge*share.edges*T.g + beacon*share.beacons*T.b
    lin   = city + sky(up, off, el) * (1 - alpha) + sum(lamp[j] * share[j]) + thin
    out   = tone(lin)

The shine round bright lamps is in the layers (pack.py), so the game adds none. `tone` is AgX in its short form. The output is ready for an sRGB screen: do not run the game's ACES over it (`toneMapped: false`, and no colour-space chunk).

```glsl
precision highp float;
uniform sampler2D dayA, dayB, lampW, lampT, lampF, lampG, thin, matte, skyMap;   // the two day layers that are due now
uniform vec2 kA, kB, kW, kT, kF, kG, kL;                                         // x = k, y = log2(1 + S*k)
uniform float mixAB; uniform vec4 share;                                          // windows, streets, floods, signs
uniform vec3 beam, edge, beacon;                                                  // colour * share
varying vec2 vUv; varying vec2 vSky;                                              // vSky: where to read the sky for this pixel
vec3 lin(sampler2D t, vec2 k){ return (exp2(texture2D(t, vUv).rgb * k.y) - 1.0) / k.x; }
vec3 agx(vec3 c){
  c = mat3(.842479062253094,.0784335999999992,.0792237451477643, .0423282422610123,.878468636469772,.0791661274605434, .0423756549057051,.0784336,.879142973793104) * max(c, 1e-10);
  c = (clamp(log2(max(c, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
  c = clamp((((((15.5*c - 40.14)*c + 31.96)*c - 6.868)*c + .4298)*c + .1191)*c - .00232, 0., 1.);
  c = pow(c, vec3(1.38)); float l = dot(c, vec3(.2126,.7152,.0722)); c = l + (c - l) * 1.34;
  return clamp(mat3(1.19687900512017,-.0980208811401368,-.0990297440797205, -.0528968517574562,1.15190312990417,-.0989611768448433, -.0529716355144438,-.0980434501171241,1.15107367264116) * c, 0., 1.);
}
void main(){
  float a = texture2D(matte, vUv).r;
  vec3 c = mix(lin(dayA,kA), lin(dayB,kB), mixAB) + texture2D(skyMap, vSky).rgb * (1.0 - a);
  c += lin(lampW,kW)*share.x + lin(lampT,kT)*share.y + lin(lampF,kF)*share.z + lin(lampG,kG)*share.w;
  vec3 t = lin(thin,kL); c += beam*t.r + edge*t.g + beacon*t.b;
  gl_FragColor = vec4(agx(c) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) - .5) / 255., 1.0);   // a grain of noise: a night sky has fewer than twenty steps
}
```

(The two numbers in `pow` and in the saturation line are `power` and `saturation` of look.json: read them from there.)

Only two day layers are ever needed at once, so a phone holds nine textures, not thirteen; the next one can load while the sun moves.
The sky changes slowly over the picture: write `look.sky` for the view into a 64 x 64 half-float texture whenever the sun has moved by half a degree, or give the sky dome of the game the same colours.

## What the game can move

* `beacons`: 40 flashes a minute, `beacon *= .35 + .65*pulse`; all together is what one sees, since they are switched by one clock on most roofs.
* `beam`: a slow noise of a few per cent; off after half past two.
* `roads`: a white point towards the viewer, a red one away, along each line at 15 m/s; size by the metres.
* windows: multiply `lamp_windows` by a slow noise of `floor(uv * 400)` around 1 and a few rooms go on and off.
* haze, rain, dust: `metres` from the matte gives any extra fog, `lin = mix(fog, lin, exp(-metres * density))`, before the tone.

## STATUS, 24 December 2026, 22:50: the game shows these layers

Finished: `docs/js/gfx/skyline.js` (interface at its head) draws a view round an outdoor room, `skyline-frames.js` behind windows and on pages, `skyline-sums.js` holds the sums without three.js and a version for browsers without WebGL. `Outlook.js`, `RoomBuilder.js`, `View3D.js`, `vegas/window.js`, `vegas/live.js` and `ui/city-scene.js` use them; nothing a guest sees draws the box city any more. `scripts/skyline/install.py` puts a packed view into `docs/assets/skyline` and lists it in `docs/js/gfx/vegas/pictures.js`. Three proof views are in: strip_sidewalk, mandalay_beach (new standpoint on the sand, looking at 232 degrees over the water) and foundation_room; stills of the balcony and of the kerb at Mandalay Bay are taken from them.
Left: final renders under the same names, sizes and what to leave out in DECISIONS.md; a view of its own for every other place (they borrow the nearest one until then, which is wrong for the kerbs of Luxor, Excalibur, Bellagio and Circa and poor in the gardens); then `scripts/capture-city-stills.cjs` for all stills: those of stop-luxor, stop-excalibur, stop-bellagio and stop-circa still show the box city.
Check: `node scripts/smoke-test-skyline.mjs` (files, sizes, blending, bearings), `smoke-test-vegas-data.mjs`, `smoke-test-vegas-view.mjs`, `check-rooms.mjs`; then look at a room at five hours in the walk and in photo mode.
