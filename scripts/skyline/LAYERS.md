# The city in layers: one view, any time of day

`shot.py` with `"layers":1` renders one viewpoint once per light and leaves linear pictures without sky. `pack.py` turns them into 8-bit WebP. The game adds them up by the clock. `rebuild.py` does the same sums in numpy and is the proof that nothing but the packed files is needed.

```
python shot.py '{"place":"foundation_room","hide":["mandalay_tower"],"w":2048,"h":950,"fov":80,"pitch":-4,"spp":32,"layers":1,"out":"far-and-light/layers/foundation_room.png"}'
python far-and-light/dev/pack.py far-and-light/layers/foundation_room.layers.npz far-and-light/layers/web/foundation_room
python far-and-light/dev/rebuild.py far-and-light/layers/web/foundation_room out.png -4.5 245        # sun height, sun bearing (add `am` for a morning)
python far-and-light/dev/rebuild.py far-and-light/layers/web/foundation_room strip.png day           # twelve times of day
```

## The files of a view

| file | what | encoding |
|---|---|---|
| `x.day_dawn, day_morning, day_noon, day_gold, day_dusk, day_night` | town lit by sun and sky at that hour, haze of that hour in it, exposed for that hour. No lamps. Premultiplied by the coverage | log, below |
| `x.lamp_windows, lamp_streets, lamp_signs, lamp_beam` | light of the town alone: rooms; street lamps, traffic, runways, aircraft; names, screens, floodlight, beacons, fountains; Luxor's beam. The beam and the glow reach over the sky | log, below |
| `x.matte` | R coverage (0 sky, 1 town, soft at edges), G distance: `metres = 50*(pow(1201.0, G)-1)` | plain |
| `x.json` | camera, `k` and `S` of every layer, and where things stand in the picture (0..1 from left and top, metres): `beacons` to blink, `roads` as lines of points `[u,v,metres]` (first entry: is it the Boulevard) for moving traffic, `fountains`, `eiffel` | |
| `sky.npz` | the sky itself, `lut[sun height][height above horizon][angle from the sun]`, for all views | float |

A layer holds linear light. 8 bits are enough because they are spent on ratios, not on differences:

    v = log2(1 + L*k) / log2(1 + S*k)          L = (exp2(v * log2(1 + S*k)) - 1) / k

`S` is the brightest value kept (99.97 %), `k` is 24 for the day layers and 48 for the lamps. One step is about 3 %, dark or bright.
Load these textures as data: `NoColorSpace`, no mipmaps made in sRGB, linear filter. Filtering the coded value is fine at the sizes used.

## Weights

`el` is the height of the sun in degrees (`hourAt(clock).sunAt.height`), `az` its bearing. The day layers crossfade between neighbours and always sum to 1; between two knots `f = smoothstep`.

| morning | -11 night | 4 dawn | 16 morning | 30.5 noon |
|---|---|---|---|---|
| **evening** | **-11 night** | **-4.5 dusk** | **5 gold** | **30.5 noon** |

The exposure is in the layers already, so nothing else is scaled. Lamps simply add, with these shares (straight lines between the points, `look.LAMPS`):

LAMPTABLE

Between those, take what the game likes: a power cut on the Strip is `signs = 0`, New Year's Eve is `signs = 1.4`.

## The sums

    city  = sum(day[i] * w[i])
    lin   = city + sky(up, off, el) * (1 - alpha) + sum(lamp[j] * share[j])
    out   = tone(lin + bloom(lin))

`tone` is AgX in its short form. The output is ready for an sRGB screen: do not run the game's ACES over it (`toneMapped: false`, and no colour-space chunk).

```glsl
precision highp float;
uniform sampler2D dayA, dayB, lampW, lampT, lampG, lampB, matte, skyMap;   // the two day layers that are due now
uniform vec2 kA, kB, kW, kT, kG, kL;                                       // x = k, y = log2(1 + S*k)
uniform float mixAB; uniform vec4 share;                                    // windows, streets, signs, beam
varying vec2 vUv; varying vec2 vSky;                                        // vSky: where to read the sky for this pixel
vec3 lin(sampler2D t, vec2 k){ return (exp2(texture2D(t, vUv).rgb * k.y) - 1.0) / k.x; }
vec3 agx(vec3 c){
  c = mat3(.842479062253094,.0784335999999992,.0792237451477643, .0423282422610123,.878468636469772,.0791661274605434, .0423756549057051,.0784336,.879142973793104) * max(c, 1e-10);
  c = (clamp(log2(max(c, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
  c = clamp((((((15.5*c - 40.14)*c + 31.96)*c - 6.868)*c + .4298)*c + .1191)*c - .00232, 0., 1.);
  c = pow(c, vec3(1.22)); float l = dot(c, vec3(.2126,.7152,.0722)); c = l + (c - l) * SAT;
  return clamp(mat3(1.19687900512017,-.0980208811401368,-.0990297440797205, -.0528968517574562,1.15190312990417,-.0989611768448433, -.0529716355144438,-.0980434501171241,1.15107367264116) * c, 0., 1.);
}
void main(){
  float a = texture2D(matte, vUv).r;
  vec3 c = mix(lin(dayA,kA), lin(dayB,kB), mixAB) + texture2D(skyMap, vSky).rgb * (1.0 - a);
  c += lin(lampW,kW)*share.x + lin(lampT,kT)*share.y + lin(lampG,kG)*share.z + lin(lampB,kL)*share.w;
  gl_FragColor = vec4(agx(c), 1.0);
}
```

Only two day layers are ever needed at once, so a phone holds seven textures, not eleven; the next one can load while the sun moves.
The sky changes slowly over the picture: write `look.sky` for the view into a 64 x 64 half-float texture whenever the sun has moved by half a degree, or give the sky dome of the game the same colours.

## What the game can move

* `beacons`: a red sprite that breathes at 40 flashes a minute. They are small in `lamp_signs`, so a sprite on top is enough.
* `roads`: a white point towards the viewer, a red one away, along each line at 15 m/s; size by the metres.
* windows: multiply `lamp_windows` by a slow noise of `floor(uv * 400)` around 1 and a few rooms go on and off.
* haze, rain, dust: `metres` from the matte gives any extra fog, `lin = mix(fog, lin, exp(-metres * density))`, before the tone.
