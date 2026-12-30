/**
 * The real Las Vegas round a room, behind a window or on a page: ray-traced pictures of the true city, blended by the clock.
 *
 * ── Round an outdoor room ──
 *   const city = new Skyline("strip_sidewalk", { quality: "medium" });      // a key of PLACES (vegas/data.js) or a spot { x, y, ground, eye, bearing }
 *   scene.add(city.group);                                                  // it is the sky as well: no dome behind it
 *   city.show(hour);                                                        // hour from hourAt(clock): whenever the clock has moved
 *   city.meet([15, 15], [15, 15], 0.15);                                    // the ground of a set turns into the city's round its plan
 *   city.appear(0.9, () => {}); city.tick(t, dt);                           // come in over a painted sky
 *   city.face(yaw, share);                                                  // for a camera that turns: the lowered horizon stays level ahead of it
 *   city.dispose();                                                         // with the room; pictures leave the memory
 *   In the walk Outlook.js does all this for every room whose theme says `city: true` (or `city: { place, lens, dip }`).
 *
 * ── Behind glass, on a page ──
 *   cityWindow and cityPicture of skyline-frames.js draw the same mesh into a texture or a canvas; CityLive (vegas/live.js) keeps one going on a page;
 *   drawFlat of skyline-sums.js needs no WebGL at all.
 *
 *   options   bearing  the compass direction of the room's -Z, the place's own unless told
 *             lens     size of the city straight ahead: 1 as the eye sees it, 0.5 half as large, as through a wide lens. Sideways it grows again, so that the
 *                      whole circle still closes, every wall stays upright and every building keeps its proportions
 *             dip      degrees the horizon is lowered, for a camera that looks down on its room and would have it over the top of the picture
 *             grade    { sat, contrast } of a room's own finish (its theme), which the city then goes through unharmed
 *             stage    true round an outdoor set: a little brighter, and a breath of haze
 *             bright   how much brighter than its photograph the lit town stands by night, behind the window of a dark room; the day stays as it is
 *             lit      the same by day, for a town that lies in the shade of its towers
 *             quality  "low" shows the small set and fewer lamps
 *             sharp    on "low" too the outline and the daylight on show come at full size: for a telephone with a fine screen
 *             linear   light instead of screen colours, for a traced room whose last pass has the pictures' own tone curve (traced/tone.js)
 *   returns   group (mesh "skyline" and points "skyline-lights"), ready (the small set is there), whole (the pictures due now are there at full size)
 *
 * ── Files ──  docs/assets/skyline, made by scripts/skyline (README.md: how to run it; LAYERS.md: format; install.py puts a finished view here)
 *   NAME.small.webp   all layers on one sheet: comes first, and is all a phone ever loads
 *   NAME.LAYER.webp   full size, each fetched when its hour comes
 *   NAME.json         camera and coding, and where roofs, roads and fountains stand
 *   A place without pictures of its own shows the nearest one at its own true bearing (pictureFor), until its own are installed under its key.
 *
 * ── How it is drawn ──
 *   One sphere round the camera. For each pixel the direction is turned level, widened by the lens, and looked up in the pictures by compass bearing and
 *   height. Behind the town's edge stands the sky it was rendered under, with sun, moon and stars, and over all of it one sheet of cirrus and vapour trails
 *   (look.clouds.webp, clouds.py), lit by the hour. Screen colours come out of the pictures'
 *   own tone curve; where the walk's curve still follows, they are taken back through it first, so both ways show the same.
 *   Windows and street lamps come on one by one, in the order of a noise. Cars, aircraft, the High Roller's cabins and Bellagio's jets are points of light that move
 *   on the graphics card alone, along their true lines, and go behind what stands nearer. SHARED.uCalm holds everything still.
 */
import {
  BackSide, BufferGeometry, DataTexture, Float32BufferAttribute, FrontSide, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix3, Mesh,
  PlaneGeometry, Points, RepeatWrapping, ShaderMaterial, Sphere, SphereGeometry, Texture, Vector2, Vector3, Vector4,
} from "../../vendor/three.bundle.js";
import { HALO_SCALE, SHARED } from "./kit.js";
import { LAMPS, burning, daylights, edgeColor, loadClouds, loadLayer, loadLook, loadSmall, loadView, pictureFor, skyLight } from "./skyline-sums.js";
import { PLACES } from "./vegas/data.js";

const RAD = Math.PI / 180;

/** How each room frames the city; places not listed show it as the eye sees it, with the horizon where it is. */
export const FRAMES = {
  mandalay_beach: { lens: 0.58, dip: 8 }, beach_club: { lens: 0.45, dip: 8 }, cabana_row: { lens: 0.5, dip: 8 }, lazy_river: { lens: 0.5, dip: 8 }, rave_stage: { lens: 0.5, dip: 8 },
  strip_sidewalk: { lens: 0.38, dip: 7 }, front_drive: { lens: 0.8, dip: 7 }, strip_luxor: { lens: 0.5, dip: 7 }, strip_excalibur: { lens: 0.55, dip: 7 },
  excalibur_courtyard: { lens: 0.5, dip: 9 }, sky_bridge: { lens: 0.55, dip: 6 }, valet_garage: { lens: 0.5, dip: 7 },
};

/** Stretches of road that carry cars, at each quality. */
const TRAFFIC = { low: 160, medium: 700, high: 1400, ultra: 2400 };
/** The day's lights that keep turning, in metres on the map: [east, north, height of the middle, radius]. */
const WHEEL = [573, 2874, 71.6, 80]; const BALL = [1118, 3300, 13.5, 78.5]; const LAKE = [61, 2362, -7];

/** Both shaders look places up in the pictures, and turn directions of the room into compass directions and back. */
const LOOKUP = `uniform mat3 uDip; uniform float uLens; uniform vec4 uCut; uniform vec4 uFlat;
  // Share of the picture from its left and top edge at which a thing stands that is q radians beside the picture's axis, at the slope tall.
  vec2 at(float b, float tall) {
    float q = b - uCut.x;
    if (uFlat.x == 0.0) { q -= 6.2831853 * floor(q / 6.2831853 + 0.5); return vec2(q / uCut.y + 0.5, 1.0 - atan(tall) / uCut.z - uCut.w); }
    float z = cos(q), f = z * uFlat.z + tall * uFlat.w;
    return f > 0.02 ? vec2(sin(q) / f / uFlat.x + 0.5, 0.5 - (tall * uFlat.z - z * uFlat.w) / f / uFlat.y) : vec2(-1.0);
  }`;

/** Farther than anything, and drawn after everything solid, so that nothing hidden behind the set costs a sum. */
const SKY_VERT = `varying vec3 vRay; varying vec4 vOn;
  #ifdef RIM
  uniform vec4 uPlan; void main() { vec4 at = modelMatrix * vec4(position, 1.0); vRay = at.xyz - cameraPosition; vOn = vec4(at.xz - uPlan.xy, uPlan.zw); gl_Position = projectionMatrix * viewMatrix * at; }
  #else
  void main() { vRay = position; vOn = vec4(0.0); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = vec4(p.xy, p.w * 0.9999999, p.w); }
  #endif`;

const SKY_FRAG = `${LOOKUP}
  uniform sampler2D dayA, dayB, lampW, lampT, lampF, lampG, thin, matte, tSky, tNoise, tClouds;
  uniform vec2 kA, kB, kW, kT, kF, kG, kL, uTone, uSize, uGrade;
  uniform float uMix, uTime, uCalm, uExposure, uIn, uNorth, uOwn, uStars, uMoon, uVeil, uGain, uSoft, uShow, uDayScreen, uFade, uEvening; uniform vec4 uShare;
  uniform vec3 uVeilLight, uBeam, uEdge, uBeacon, uSlice, uSunAt, uMoonAt; uniform vec4 uBall; uniform mat3 uUnIn, uUnOut;
  varying vec3 vRay; varying vec4 vOn;
  vec2 uv, gx, gy;
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  /** Value noise with one bump a unit, and five octaves of it in one, both read from one sheet: sums like these for every dot of the sky would cost more than the city. */
  float no(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return textureLod(tNoise, (i + f + 0.5) / 256.0, 0.0).g; }
  float fbm(vec2 p) { return textureLod(tNoise, p / 16.0, 0.0).r; }
  vec3 lin(sampler2D t, vec2 k) { return (exp2(textureGrad(t, uv, gx, gy).rgb * k.y) - 1.0) / k.x; }
  /** The open sky at a height and an angle from the sun, both radians: [sun height][height][angle] stacked in one texture. */
  vec3 air(float up, float off) {
    // Rounded off right under and over the sun, or both sides would meet there in an upright edge.
    float o = off * 10.1859; if (o < 1.0) o *= o * (2.0 - o);
    float x = (o + 0.5) / 33.0, y = sqrt(clamp(up, 0.0, 1.5708) / 1.5708) * 47.0 + 0.5;
    float rows = float(textureSize(tSky, 0).y);
    return mix(texture2D(tSky, vec2(x, (uSlice.x * 48.0 + y) / rows)).rgb, texture2D(tSky, vec2(x, (uSlice.y * 48.0 + y) / rows)).rgb, uSlice.z);
  }
  /** Lamps of one kind go on in an order of their own; the same share of them burns as the share of the light. */
  float lit(float share, float order) { return share > 0.995 ? 1.0 : smoothstep(order - 0.12, order + 0.12, share * 1.24 - 0.12); }

  vec3 heaven(vec3 d, float b, float up) {
    float sunB = atan(uSunAt.x, -uSunAt.z), off = abs(b - sunB); off = min(off, 6.2831853 - off);
    vec3 c = air(up, off); float now = uTime * (1.0 - uCalm), high = max(up, 0.0), dusky = 0.0;
    // An evening with dust in the air, for the views that ask for one (evening in their json): yellow and orange low down and towards the sun, peach over it, blue overhead. The glow is a little darker than the air it colours: brighter, it would burn out to white.
    if (uEvening > 0.0) {
      float to = cos(off) * 0.5 + 0.5; dusky = uEvening * smoothstep(-9.0, -2.0, degrees(uSunAt.y)) * (1.0 - smoothstep(7.0, 12.0, degrees(uSunAt.y)));
      float side = 0.45 + 0.65 * to, band = min(exp(-pow(high * 2.0, 1.5)) * side, 1.0), fire = min(exp(-pow(high * 2.6, 1.5)) * side, 1.0);
      vec3 glow = mix(vec3(0.40, 0.95, 2.40), mix(vec3(1.80, 0.97, 0.22), vec3(2.50, 0.86, 0.01), fire), band) * (1.0 - 0.6 * band);
      c = mix(c, dot(c, vec3(0.2126, 0.7152, 0.0722)) * glow, 0.97 * dusky * exp(-high * 0.25));
    }
    if (uStars > 0.01 && up > 0.0) {
      vec2 g = vec2(b * 70.0 * max(cos(up), 0.2), up * 70.0), f = fract(g) - 0.5; float s = h2(floor(g));
      // Over the lights of the Strip only the brightest stars are left, and none low down.
      c += vec3(1.0, 0.95, 0.88) * step(0.972, s) * smoothstep(clamp(70.0 * length(vec2(dFdx(up), dFdy(up))) * 1.5, 0.02, 0.16), 0.0, length(f + (vec2(h2(floor(g) + 3.1), h2(floor(g) + 7.7)) - 0.5) * 0.6)) * (0.75 + 0.25 * sin(now * 2.2 + s * 900.0)) * (0.1 + 3.0 * (s - 0.972) * 12.0) * 0.28 * uStars * smoothstep(0.08, 0.5, up);
    }
    if (uMoon > 0.01) {
      float m = dot(d, uMoonAt), disc = smoothstep(0.99955, 0.99965, m); vec2 q = (d.xy - uMoonAt.xy) * 90.0;
      c += uMoon * (disc * mix(vec3(0.75, 0.74, 0.7), vec3(1.6, 1.52, 1.35), smoothstep(0.3, 0.6, fbm(q + 5.0))) + vec3(0.05, 0.06, 0.09) * pow(max(m, 0.0), 600.0) + vec3(0.012, 0.014, 0.022) * pow(max(m, 0.0), 40.0));
    }
    float ray = max(dot(d, uSunAt), 0.0); vec3 near = air(0.05, 0.12);
    if (uSunAt.y > -0.06) c += near * (smoothstep(0.99965, 0.9998, ray) * 14.0 + pow(ray, 1800.0) * 1.6 + pow(ray, 160.0) * 0.3) * smoothstep(-0.03, 0.0, d.y);
    if (up > 0.0 && uOwn > 0.0) {
      // Straight up is the middle of the sheet and the horizon its rim; it is drawn by the compass and creeps round with the hours.
      float n = b + uNorth + 0.05 * sin(now * 0.004), r = 0.5 * tan(0.7853982 - 0.5 * up); vec2 veil = texture2D(tClouds, vec2(0.5 + r * sin(n), 0.5 - r * cos(n))).rg; veil *= veil;
      float k = max(veil.r * 0.95, veil.g * 0.9) * uOwn, near01 = cos(off) * 0.5 + 0.5, low = smoothstep(14.0, 5.0, degrees(uSunAt.y));
      // A low sun turns the ice beside it gold and leaves the rest in the shade of the sky.
      vec3 light = uVeilLight * mix(vec3(1.0), vec3(1.9, 1.35, 0.75), low * pow(near01, 10.0) * exp(-up * 2.6)) * mix(1.0, 0.55 + 0.8 * near01 * near01, low);
      light = mix(light, dot(uVeilLight, vec3(0.2126, 0.7152, 0.0722)) * mix(vec3(1.20, 1.0, 0.95), vec3(2.40, 1.0, 0.18), exp(-high * 1.8)) * (0.55 + 0.75 * near01), dusky);
      c = c * (1.0 - k * 0.45) + light * k;
    }
    return c;
  }

  vec3 screen(vec3 c) {
    c = max(c, 1e-10) * mat3(0.842479062253094, 0.0784335999999992, 0.0792237451477643, 0.0423282422610123, 0.878468636469772, 0.0791661274605434, 0.0423756549057051, 0.0784336, 0.879142973793104);
    c = (clamp(log2(max(c, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
    c = clamp((((((15.5 * c - 40.14) * c + 31.96) * c - 6.868) * c + 0.4298) * c + 0.1191) * c - 0.00232, 0.0, 1.0);
    c = pow(c, vec3(uTone.x)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = l + (c - l) * uTone.y;
    return clamp(c * mat3(1.19687900512017, -0.0980208811401368, -0.0990297440797205, -0.0528968517574562, 1.15190312990417, -0.0989611768448433, -0.0529716355144438, -0.0980434501171241, 1.15107367264116), 0.0, 1.0);
  }

  void main() {
    float here = uFade;
    #if defined(RIM) && !defined(SHEET)
      // Behind the set and on both sides, further out than its plan, its ground turns into the city's: none of it at the edge, all of it six steps on.
      here *= uShow * smoothstep(0.0, 6.0, length(max(vec2(abs(vOn.x), -vOn.y) - vOn.zw, 0.0))); if (here < 0.004) discard;
    #endif
    vec3 d = uDip * normalize(vRay);
    float a = clamp(atan(d.x, -d.z), -3.1415, 3.1415), t = tan(a * 0.5), grow = (1.0 + t * t) / (uLens + t * t / uLens);
    float b = 2.0 * atan(t / uLens), tall = d.y / max(length(d.xz), 1e-4) * grow, up = atan(tall);
    d = normalize(vec3(sin(b), tall, -cos(b)));
    uv = at(b, tall); gx = dFdx(uv); gy = dFdy(uv);
    // Where the ends of the full circle meet, neighbours lie a whole picture apart.
    gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5); gx *= uSoft; gy *= uSoft;
    // Under the lower edge its last line goes on, softer and softer.
    float past = max(uv.y - 1.0, 0.0); gx.x += past * 0.15; uv.y = min(uv.y, 1.0 - past * 0.02);
    float in_ = uCut.y > 6.28 && uFlat.x == 0.0 ? 1.0 : smoothstep(0.0, 0.02, uv.x) * smoothstep(1.0, 0.98, uv.x);
    float under = step(0.0, uv.y) * in_ * uShow;
    // The small sheet's compression leaves walls a hair short of solid, and a sunset burns through that.
    vec2 m = textureGrad(matte, uv, gx, gy).rg; float cover = min(m.r * 1.06, 1.0) * under, metres = 50.0 * (pow(1201.0, m.g) - 1.0);
    // The light that lifts the town behind toys in full sun would wash out the blue over it.
    vec3 c = cover < 0.995 ? heaven(d, b, max(up, 0.0)) * (1.0 - cover) / mix(1.0, uGain, smoothstep(0.0, 0.25, up)) : vec3(0.0);
    float now = uTime * (1.0 - uCalm); vec2 cell = uv * uSize;
    if (in_ > 0.0) {
      vec3 day = lin(dayA, kA); if (uMix > 0.0) day = mix(day, lin(dayB, kB), uMix);
      c += day * under;
      float order = smoothstep(0.12, 0.88, no(cell * 0.31 + 17.0));
      // Far windows go on one by one; near ones are larger than the dice and rise as a whole.
      if (uShare.x > 0.0) c += lin(lampW, kW) * mix(uShare.x, lit(uShare.x, order), smoothstep(150.0, 450.0, metres)) * under * (0.94 + 0.12 * no(cell * 0.5 + floor(now * 0.11)));
      if (uShare.y > 0.0) {
        // Air over the valley makes its lamps tremble, the more of it the more.
        float far = smoothstep(900.0, 5000.0, metres) * cover * (1.0 - uCalm);
        c += lin(lampT, kT) * mix(uShare.y, lit(uShare.y, smoothstep(0.12, 0.88, no(cell * 0.05 + 3.0))), smoothstep(250.0, 700.0, metres)) * under * (1.0 + far * 0.55 * (no(cell * 0.7 + vec2(uTime * 2.3, -uTime * 1.7)) * 2.0 - 1.0));
      }
      if (uShare.z > 0.0) c += lin(lampF, kF) * mix(uShare.z, lit(uShare.z, smoothstep(0.12, 0.88, no(vec2(cell.x * 0.012, 1.0)))), smoothstep(250.0, 700.0, metres)) * under;
      if (uShare.w > 0.0) {
        vec3 g = lin(lampG, kG) * uShare.w;
        #ifdef BALL
        // The Sphere plays something else every forty seconds.
        vec2 q = vec2(b - uBall.x, up - uBall.y) / uBall.z; float r2 = dot(q, q), turn = now / 40.0, act = mod(floor(turn), 5.0);
        if (r2 < 1.0 && act > 0.5 && abs(metres - uBall.w) < 160.0) {
          vec3 n = vec3(q, sqrt(1.0 - r2)); float s = now * 0.12; vec2 w = vec2(atan(n.x, n.z) + s, asin(clamp(n.y, -1.0, 1.0))); vec3 p;
          if (act < 1.5) p = mix(vec3(0.02, 0.10, 0.45), vec3(0.10, 0.42, 0.10), smoothstep(0.5, 0.56, fbm(w * 2.4))) + smoothstep(0.55, 0.8, fbm(w * 3.1 + 9.0));
          else if (act < 2.5) p = 0.5 + 0.5 * cos(6.2831 * (w.y * 1.6 + fbm(w * 1.8 + now * 0.05) + vec3(0.0, 0.33, 0.67)));
          else if (act < 3.5) p = mix(vec3(0.9, 0.22, 0.02), vec3(0.03), smoothstep(0.90, 0.94, max(abs(sin(w.x * 2.0)), 1.0 - abs(w.y) * 1.2)));
          else p = vec3(0.75, 0.74, 0.72) * (0.35 + 0.75 * fbm(w * 5.0));
          float cut = smoothstep(0.0, 0.03, fract(turn)) * smoothstep(1.0, 0.97, fract(turn)) * smoothstep(1.0, 0.94, r2);
          g = mix(g, p * n.z * 1.7 * max(uShare.w, uDayScreen), cut);
          c = mix(c, c * 0.3, cut * uDayScreen);
        }
        #endif
        c += g * under;
      }
      // The beam goes on over the top edge of the picture, straight up.
      vec3 l = lin(thin, kL) * in_ * uShow;
      c += uBeam * l.r * (1.0 + 0.10 * sin(now * 0.9 + uv.y * 40.0) * no(vec2(uv.y * 60.0, now * 0.7))) + (uEdge * l.g + uBeacon * l.b) * under;
      // A breath of the hour's air holds the town back behind the toys before it, but never the blaze round a low sun: what stands against that is dark.
      float aside = abs(b - atan(uSunAt.x, -uSunAt.z)); c = mix(c, air(0.04, max(min(aside, 6.2831853 - aside), 0.9)) * 0.9, cover * uVeil * (1.0 - exp(-metres / 2600.0)));
    }
    #ifdef LINEAR
      // In a traced room everything shares one curve, which comes last.
      gl_FragColor = vec4(c * uGain, here);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    #elif defined(TONE_MAPPING)
      c = screen(c * uGain * toneMappingExposure / uExposure);
      gl_FragColor = vec4(c + (h2(gl_FragCoord.xy) - 0.5) / 200.0, here);
    #else
      c = screen(c * uGain);
      // Contrast and saturation of the room's own finish come later: taken off here, or a photograph's shadows would drown in them.
      c = mix(c, 0.5 - sin(asin(1.0 - 2.0 * c) / 3.0), uGrade.y); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = clamp(l + (c - l) / uGrade.x, 0.0, 1.0);
      // Back through the curve that is still to come (three.js' ACES), short of where it can no longer tell bright from brighter.
      c = min(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)), 0.86);
      c = clamp(uUnOut * c, 0.0, 0.93); vec3 p = 1.0 - 0.983729 * c, q = 0.0245786 - 0.432951 * c, r = -(0.000090537 + 0.238081 * c);
      gl_FragColor = vec4(uUnIn * ((-q + sqrt(q * q - 4.0 * p * r)) / (2.0 * p)) * 0.6 / uExposure, here);
    #endif
  }`;

/** Kinds of moving light: cars, aircraft, cabins of the wheel, jets of the lake. */
const [CAR, PLANE, CABIN, JET] = [0, 1, 2, 3];
const LIGHT_VERT = `${LOOKUP}
  attribute vec3 goal; attribute vec4 info; attribute vec3 tint;
  uniform sampler2D matte; uniform float uTime, uCalm, uScale, uDark, uShow; uniform vec4 uLit;
  varying vec3 vTint; varying float vKind; varying vec4 vJet, vFoot; varying vec2 vWay;
  float hs(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  /** Where a thing b beside the middle and at the slope tall falls on the screen. */
  vec4 shown(float b, float tall) {
    float t = uLens * tan(clamp(b, -3.14, 3.14) * 0.5), grow = (1.0 + t * t) / (uLens + t * t / uLens), a = 2.0 * atan(t);
    return projectionMatrix * vec4(mat3(viewMatrix) * (transpose(uDip) * normalize(vec3(sin(a), tall / grow, -cos(a)))) * 240.0, 1.0);
  }
  void main() {
    float now = uCalm > 0.5 ? 40.0 : uTime, kind = info.x, size = 1.0, least = 1.2, most = 9.0; vec3 p = position; vTint = tint; vKind = kind; vJet = vec4(0.0); vFoot = vec4(0.0); vWay = vec2(1.0, 0.0);
    if (kind < 0.5) {
      // Cars drive along a chain of short stretches: whichever is due on this one, its colour and whether there is one at all come from its number.
      float s = now * info.w + hs(info.y) * 9.0, id = info.z - floor(s); p = mix(position, goal, fract(s)); float who = hs(id * 0.731 + info.y * 3.17);
      bool back = length(goal) > length(position); vTint = back ? vec3(1.0, 0.07, 0.035) : vec3(1.0, 0.93, 0.80); vTint *= (back ? 0.7 : 1.15) * uLit.x; size = back ? 1.5 : 2.1;
      if (who > tint.x) vTint = vec3(0.0);
    } else if (kind < 1.5) { float k = fract(now / info.y + info.z); p = mix(position, goal, k); size = info.w; least = 1.4; vTint *= uDark * smoothstep(0.0, 0.03, k) * smoothstep(1.0, 0.97, k); if (tint.r > 0.99 && tint.b > 0.99) vTint *= uCalm > 0.5 ? 0.5 : step(0.86, fract(now * 0.9 + info.z * 7.0)) * 2.0; }
    else if (kind < 2.5) { float a = now * 0.012 + info.y; p = position + goal * cos(a) + vec3(0.0, info.w * sin(a), 0.0); size = 5.0; vTint *= uLit.y; least = 1.0; }
    else {
      // The show: rows rise one after the other, then all together, then the lake lies still for a while.
      float act = mod(now, 90.0), wave = pow(max(0.0, sin(act * 0.7 + info.y * 6.2831)), 2.0), high = act < 40.0 ? wave : act < 66.0 ? 0.45 + 0.55 * sin(act * 1.3 + info.y) : 0.0;
      // By night the picture holds the whole show as it stands at its height: over it these only swell. Some cards draw no point above 511 pixels, so a near jet ends sooner instead.
      size = info.w * max(high, 0.0) * smoothstep(0.0, 4.0, act); float far = length(p.xz); size = min(size, 420.0 * far / (projectionMatrix[1][1] * uScale));
      vJet = vec4(size, info.z, info.y, far); vFoot = vec4(atan(p.x, -p.z), p.y / far, size / far, 0.0); p.y += size * 0.5; vTint *= mix(0.9, 0.3, uLit.z); if (size < 1.0) vTint = vec3(0.0);
    }
    float away = length(p.xz), b = atan(p.x, -p.z), tall = p.y / away, t = uLens * tan(clamp(b, -3.14, 3.14) * 0.5), grow = (1.0 + t * t) / (uLens + t * t / uLens);
    vec2 uv = at(b, tall); vec2 m = textureLod(matte, uv, 0.0).rg; float wall = 50.0 * (pow(1201.0, m.g) - 1.0);
    if (uv.x < 0.0 || uv.x > 1.0 || (kind < 2.5 && uv.y >= 0.0 && m.r > 0.5 && wall < away * 0.97 - 6.0)) vTint = vec3(0.0);
    vec4 q = shown(b, tall); float px = size / away / grow * projectionMatrix[1][1] * uScale;
    if (kind > 2.5) {
      // A jet leans the way everything upright does under a tilted camera.
      vec4 low = shown(b, vFoot.y), high = shown(b, vFoot.y + vFoot.z); if (low.w > 0.0 && high.w > 0.0) { vec2 f = low.xy / low.w, h = high.xy / high.w; px = min((h.y - f.y) * uScale, 510.0); q = vec4((f + h) * 0.5, 0.0, 1.0); vFoot.w = (h.x - f.x) / max(h.y - f.y, 1e-4) * projectionMatrix[1][1] / projectionMatrix[0][0]; vWay = vec2(high.w * length(vec2(grow, vFoot.y + vFoot.z)) / (low.w * length(vec2(grow, vFoot.y))), 1.0 - uLit.z); } else vTint = vec3(0.0);
    }
    vTint *= uShow * min(1.0, 0.35 + px / least); if (vTint.r + vTint.g + vTint.b < 0.004) q = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = kind > 2.5 ? px : clamp(px * 2.2, least * 2.0, most); gl_Position = q;
  }`;
const LIGHT_FRAG = `${LOOKUP}
  uniform sampler2D matte, tNoise; uniform float uTime, uCalm; varying vec3 vTint; varying float vKind; varying vec4 vJet, vFoot; varying vec2 vWay;
  void main() {
    vec2 q = gl_PointCoord - 0.5; float k, solid = 0.0;
    if (vKind > 2.5) {
      // A rod at the nozzle that opens as it climbs, rounds off at the top and tears into spray; what stands before it hides it dot by dot. In the sun it is white and hides the view, by night it only shines.
      float up = 0.5 - q.y, x = q.x - vFoot.w * (up - 0.5), u = x * vJet.x / vJet.y; up /= (1.0 - up) * vWay.x + up; float w = u / (0.16 + 0.55 * up), e = max(1.0 - u * u, 0.0), top = min((1.0 - up) / 0.42, 1.0); if (e <= 0.0) discard;
      vec2 m = textureLod(matte, at(vFoot.x + x * vFoot.z, vFoot.y + up * vFoot.z), 0.0).rg; if (m.r > 0.5 && 50.0 * (pow(1201.0, m.g) - 1.0) < vJet.w * 0.97 - 6.0) discard;
      float n = texture2D(tNoise, vec2(u * 0.05 + vJet.z * 3.7, up * vJet.x * 0.011 + (uCalm > 0.5 ? 0.0 : uTime * 0.16))).r;
      k = exp(-2.6 * w * w) * e * e * top * (2.0 - top) * smoothstep(0.0, 0.02, up) * clamp(n * 2.4 - 0.5, 0.0, 1.3) * (1.05 - 0.62 * up); solid = min(k, 1.0) * vWay.y;
    } else { float r = length(q) * 2.0; k = smoothstep(1.0, 0.0, r); k *= k * 1.4; }
    gl_FragColor = vec4(vTint * k, solid);
  }`;

const ACES_IN = new Matrix3().set(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777).invert();
const ACES_OUT = new Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
/** Exposure of the walk's renderer (stage.js); a photographer's own stops come on top. */
const EXPOSURE = 1.05;

let blank = null;
/** One black pixel, for layers that are still on their way. */
function nothing() {
  if (!blank) { blank = new DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; }
  return blank;
}

/** The noise of the sky's veils and the lamps: five octaves that close at the edges (red) and plain dice (green). */
let dice = null;
function noiseSheet() {
  if (dice) return dice;
  const n = 256; const data = new Uint8Array(n * n * 4); const roll = new Float32Array(n * n); let seed = 7;
  for (let i = 0; i < roll.length; i += 1) { seed = (seed * 16807) % 2147483647; roll[i] = seed / 2147483647; }
  const ease = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    let sum = 0;
    for (let o = 0, share = 0.5; o < 5; o += 1, share /= 2) {
      const step = 16 >> o; const cells = n / step; const [cx, cy] = [Math.floor(x / step), Math.floor(y / step)]; const [fx, fy] = [ease((x % step) / step), ease((y % step) / step)];
      const at = (i, j) => roll[(((cy + j) % cells) * n + ((cx + i) % cells) + o * 9472) % roll.length]; const a = at(0, 0) + (at(1, 0) - at(0, 0)) * fx; const b = at(0, 1) + (at(1, 1) - at(0, 1)) * fx; sum += (a + (b - a) * fy) * share;
    }
    const i = (y * n + x) * 4; data[i] = Math.min(255, sum * 263); data[i + 1] = roll[y * n + x] * 255; data[i + 3] = 255;
  }
  dice = new DataTexture(data, n, n); dice.wrapS = dice.wrapT = RepeatWrapping; dice.minFilter = dice.magFilter = LinearFilter; dice.needsUpdate = true; return dice;
}

/** The sky's light, one texture for all views. */
let heaven = null;
function skyTexture(look) {
  if (heaven) return heaven;
  const { width, height, depth } = look.sky; heaven = new DataTexture(look.light, width, height * depth, undefined, HalfFloatType);
  heaven.minFilter = heaven.magFilter = LinearFilter; heaven.needsUpdate = true; return heaven;
}

/** The high clouds, one sheet for all views as well. */
let veil = null;
const cloudTexture = (small) => (veil ??= loadClouds(small).then((bitmap) => { const map = new Texture(bitmap); map.flipY = false; map.minFilter = LinearMipmapLinearFilter; map.anisotropy = 4; map.needsUpdate = true; return map; }, (error) => { veil = null; throw error; }));

/** Pictures on the card, shared by every view that shows them (three sides of one hall look out of the same one), and gone with the last. */
const shelf = new Map();
function take(key, load) {
  const old = shelf.get(key); if (old) { old.users += 1; return old.maps; }
  const mapped = (bitmap) => { const map = new Texture(bitmap); map.flipY = false; map.generateMipmaps = true; map.minFilter = LinearMipmapLinearFilter; map.needsUpdate = true; return map; };
  const entry = { users: 1, maps: load().then((got) => (got instanceof ImageBitmap ? mapped(got) : Object.fromEntries(Object.entries(got).map(([k, b]) => [k, mapped(b)])))) };
  shelf.set(key, entry); entry.maps.catch(() => { if (shelf.get(key) === entry) shelf.delete(key); });
  return entry.maps;
}
function putBack(key) {
  const entry = shelf.get(key); if (!entry || (entry.users -= 1) > 0) return;
  shelf.delete(key); entry.maps.then((got) => { for (const map of got.isTexture ? [got] : Object.values(got)) { map.dispose(); map.image?.close?.(); } }, () => {});
}

/** Shaders outlive their view, so that the next room finds them compiled. */
const spare = new Map();
const borrow = (kind, make) => { const pile = spare.get(kind) ?? spare.set(kind, []).get(kind); return pile.pop() ?? make(); };
const giveBack = (kind, material) => spare.get(kind).push(material);

const PICTURE_SLOTS = ["dayA", "dayB", "lampW", "lampT", "lampF", "lampG", "thin", "matte", "tSky", "tClouds"];
/** The numbers of three.js' CustomBlending, OneFactor and OneMinusSrcAlphaFactor, which the bundle leaves out: blend by alpha, though not sorted with what is see-through, and keep the canvas whole. */
const [CUSTOM, ONE, LESS] = [5, 201, 205];
const dome = (plain, linear) => new ShaderMaterial({
  // Drawn among the solid things, so that what they hide costs nothing, and yet it can come in over the painted sky.
  name: "skyline", side: BackSide, depthWrite: false, fog: false, blending: CUSTOM, blendSrcAlpha: ONE, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, defines: { ...(plain ? {} : { BALL: 1 }), ...(linear ? { LINEAR: 1 } : {}) },
  uniforms: {
    ...Object.fromEntries(PICTURE_SLOTS.map((k) => [k, { value: null }])),
    ...Object.fromEntries(["kA", "kB", "kW", "kT", "kF", "kG", "kL", "uTone", "uSize", "uGrade"].map((k) => [k, { value: new Vector2(1, 1) }])),
    ...Object.fromEntries(["uBeam", "uEdge", "uBeacon", "uSlice", "uSunAt", "uMoonAt", "uVeilLight"].map((k) => [k, { value: new Vector3() }])),
    ...Object.fromEntries(["uMix", "uIn", "uNorth", "uOwn", "uStars", "uMoon", "uShow", "uDayScreen"].map((k) => [k, { value: 0 }])),
    tNoise: { value: noiseSheet() }, uVeil: { value: 0 }, uGain: { value: 1 }, uEvening: { value: 0 }, uSoft: { value: 1 }, uExposure: { value: EXPOSURE }, uFade: { value: 1 }, uPlan: { value: new Vector4() }, uShare: { value: new Vector4() }, uBall: { value: new Vector4() }, uUnIn: { value: ACES_IN }, uUnOut: { value: ACES_OUT },
    uTime: SHARED.uTime, uCalm: SHARED.uCalm, uDip: { value: new Matrix3() }, uLens: { value: 1 }, uCut: { value: new Vector4(0, 6.3, 1, 0) }, uFlat: { value: new Vector4() },
  },
});
/** The same picture laid over the ground at the rim of a set. */
const rim = (material) => { const out = material.clone(); out.uniforms = material.uniforms; out.name = "skyline-rim"; out.defines = { ...material.defines, RIM: 1 }; out.side = FrontSide; out.transparent = true; return out; };
/** The same picture on a surface of the room that stands in for the open air, where another part of the map lies behind a window. */
const sheet = (material) => { const out = rim(material); out.name = "city_sheet"; out.defines.SHEET = 1; out.transparent = false; out.depthWrite = true; return out; };
const sparks = () => new ShaderMaterial({
  name: "skyline-lights", transparent: true, depthWrite: false, fog: false, blending: CUSTOM, blendSrc: ONE, blendDst: LESS, vertexShader: LIGHT_VERT, fragmentShader: LIGHT_FRAG,
  uniforms: { matte: { value: null }, tNoise: { value: noiseSheet() }, uTime: SHARED.uTime, uCalm: SHARED.uCalm, uScale: HALO_SCALE, uDark: { value: 0 }, uShow: { value: 0 }, uLit: { value: new Vector4() }, uDip: { value: null }, uLens: { value: 1 }, uCut: { value: null }, uFlat: { value: null } },
});

/** Which uniform each layer fills. */
const SLOT = { lamp_windows: ["lampW", "kW"], lamp_streets: ["lampT", "kT"], lamp_floods: ["lampF", "kF"], lamp_signs: ["lampG", "kG"], lamp_thin: ["thin", "kL"] };

export class Skyline {
  /** @param {string | object} place @param {object} [options] see the head of this file */
  constructor(place, options = {}) {
    const id = typeof place === "string" ? place : options.name ?? ""; const spot = typeof place === "string" ? PLACES[place] : place;
    if (!spot) throw new Error(`skyline: no place called "${place}"`);
    this.place = spot; this.bearing = options.bearing ?? spot.bearing; this.quality = options.quality ?? "medium"; this.sharp = Boolean(options.sharp); this.picture = pictureFor({ ...spot, eye: options.eye ?? spot.eye, bearing: this.bearing }, id);
    const { lens, dip } = { lens: 1, dip: 0, ...FRAMES[id], ...(options.lens == null ? {} : { lens: options.lens }), ...(options.dip == null ? {} : { dip: options.dip }) };
    this.frame = { lens, dip }; this.group = new Group(); this.group.name = `skyline:${id}`;
    this.plain = this.quality === "low"; this.kind = `dome${this.plain}${options.linear ? " linear" : ""}`; this.material = borrow(this.kind, () => dome(this.plain, options.linear)); this.sparks = borrow("sparks", sparks); const u = this.uniforms = this.material.uniforms;
    for (const k of PICTURE_SLOTS) u[k].value = nothing();
    u.uShow.value = u.uOwn.value = 0; u.uLens.value = lens; u.uSoft.value = options.soft ?? 0.85; u.uGrade.value.set(options.grade?.sat ?? 1, Math.min(1, Math.max(0, ((options.grade?.contrast ?? 1) - 1) * 2)));
    /** Behind a set of toys in full sun the town stands a little brighter, and a breath of air farther off, than in a photograph by itself. */
    this.stage = options.stage ? 1 : 0; this.bright = options.bright ?? 1; this.lit = options.lit ?? 1; u.uVeil.value = 0.3 * this.stage;
    this.mesh = new Mesh(new SphereGeometry(250, 32, 16), this.material); this.mesh.name = "skyline"; this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; this.mesh.userData.owned = false;
    this.group.add(this.mesh); u.uFade.value = 1; this._coming = 0; this.faced = null; this.face(0);
    /** The small set, the layers at full size so far, how many deliveries there were, and which files this view holds. */
    this.small = {}; this.full = new Map(); this.arrived = 0; this.held = new Set(); this.day = {}; this._want = -1; this.over = false;
    this._risen = 0; /** The open sky is there, still without the town: soon after the room. */ this.sky = new Promise((done) => { this._skied = done; });
    this.ready = this._open(); this.whole = this.ready.then(() => this._fetching);
    this.ready.catch((error) => { if (!this.over) console.warn("The skyline stays an open sky.", error); }); this.whole.catch(() => {});
  }

  /**
   * Lower the horizon in the direction the camera looks, `yaw` radians to the left of ahead, so that it lies level in every picture. `share` 0 leaves it at
   * the height of the eye, where it belongs for a camera that looks level; the town then also stands at its true size, as in a photograph.
   */
  face(yaw, share = 1) {
    if (yaw === this.faced && share === this._share) return;
    this.faced = yaw; this._share = share; const { lens } = this.frame; this.uniforms.uLens.value = lens + (Math.max(lens, 1) - lens) * (1 - share); if (this.points) this.sparks.uniforms.uLens.value = this.uniforms.uLens.value; const [x, z] = [Math.cos(yaw), -Math.sin(yaw)]; const a = this.frame.dip * share * RAD; const c = Math.cos(a); const s = Math.sin(a); const n = 1 - c;
    this.uniforms.uDip.value.set(c + x * x * n, -z * s, x * z * n, z * s, c, -x * s, x * z * n, x * s, c + z * z * n);
  }

  /**
   * Run the city's ground in under a set: a plan `half` tiles wide and deep each way round `middle` ([x, z] of the room) keeps its own, and at the height `y`
   * the picture takes over from it bit by bit, `reach` tiles out at the most: no less than the set's own ground, whose far end would stand on the horizon like a bar. So the two meet in the same colour at every hour, whatever the set is paved with.
   */
  meet(middle, half, y, reach = 250) {
    const material = this.material.userData.rim ??= rim(this.material); this.uniforms.uPlan.value.set(...middle, ...half);
    const sheet = new PlaneGeometry(reach * 2, reach * 2); sheet.rotateX(-Math.PI / 2); this.rim = new Mesh(sheet, material); this.rim.name = "skyline-rim"; this.rim.position.set(middle[0], y, middle[1]);
    this.rim.renderOrder = -9.5; this.rim.userData.owned = false; this.group.add(this.rim); return this.rim;
  }

  /** What a pane of the material `city_sheet` is made of: the town in the direction one looks through it. */
  sheet() { return this.material.userData.sheet ??= sheet(this.material); }

  /** Come in over what stands there now, within `seconds`; `done` once nothing of that is to be seen any more. */
  appear(seconds, done) { this.uniforms.uFade.value = 0; this._coming = 1 / seconds; this._come = done; }

  /** Be there with the next frame, without the fading in: for stills. */
  hasten() { if (this._coming) this._coming = 1e6; if (this._risen) this._risen = -1e6; }

  async _open() {
    if (typeof createImageBitmap === "undefined" || !this.picture) return;
    const [look, view] = await Promise.all([loadLook(), loadView(this.picture)]); if (this.over) return;
    this.look = look; this.view = view; const u = this.uniforms; u.tSky.value = skyTexture(look); u.uTone.value.set(look.power, look.saturation); u.uSize.value.set(view.w, view.h); u.uEvening.value = view.evening ?? 0;
    u.uCut.value.set((view.bearing - this.bearing) * RAD, view.fov * RAD, ((view.fov * view.h) / view.w) * RAD, view.below ?? 0); const t = 2 * Math.tan((view.fov / 2) * RAD); const p = (view.pitch ?? 0) * RAD;
    if (view.pano) u.uFlat.value.set(0, 1, 1, 0); else u.uFlat.value.set(t, (t * view.h) / view.w, Math.cos(p), Math.sin(p));
    u.uNorth.value = this.bearing * RAD; this._ball(); this._lights();
    if (this.hour) this.show(this.hour);
    this._skied(); if (view.clouds === false) cloudTexture(this.plain).then((map) => { if (!this.over) { u.tClouds.value = map; u.uOwn.value = 1; } }, () => {});
    const key = `${this.picture}.small`; this.held.add(key); this.small = await take(key, () => loadSmall(this.picture, view));
    if (this.over) return;
    this._risen = performance.now(); u.uShow.value = this.sparks.uniforms.uShow.value = SHARED.uCalm.value || !this.stage ? 1 : 0.01; this.arrived += 1; this._want = -1; this._bind();
    if (this.hour) this.show(this.hour);
  }

  /** Hand the pictures that are due to the shader. */
  _bind() {
    const u = this.uniforms; const { view } = this; const map = (layer) => this.full.get(layer) ?? this.small[layer] ?? nothing(); const code = (at, layer) => { const l = view.layers[layer]; if (l) at.value.set(l.k, Math.log2(1 + l.S * l.k)); };
    for (const [layer, [slot, k]] of Object.entries(SLOT)) { u[slot].value = map(layer); code(u[k], layer); }
    u.matte.value = this.sparks.uniforms.matte.value = map("matte");
    if (!this.day.from) return;
    u.dayA.value = map(`day_${this.day.from}`); code(u.kA, `day_${this.day.from}`); u.dayB.value = map(`day_${this.day.to}`); code(u.kB, `day_${this.day.to}`);
  }

  /** Fetch at full size what this hour needs, the daylight on show first, and let go of daylights that are over. */
  _more() {
    const { from, to, mix } = this.day; const low = this.quality === "low"; if ((low && !this.sharp) || !this.arrived) return;
    const share = this.uniforms.uShare.value; let want = Object.keys(this.look.hours).indexOf(from) * 8 + Object.keys(this.look.hours).indexOf(to) + (mix < 1 ? 64 : 0) + (mix > 0 ? 128 : 0) + (low && mix < 0.5 ? 1 << 20 : 0) + (this._red > 0 ? 256 : 0); for (let i = 0; i < 4; i += 1) if (share.getComponent(i) > 0.02) want += 512 << i;
    if (want === this._want) return;
    this._want = want; const due = ["matte"]; if (low) due.push(`day_${mix < 0.5 ? from : to}`); else { if (mix < 1) due.push(`day_${from}`); if (mix > 0) due.push(`day_${to}`); LAMPS.forEach((g, i) => { if (share.getComponent(i) > 0.02) due.push(`lamp_${g}`); }); if (this._red > 0) due.push("lamp_thin"); }
    for (const layer of [...this.full.keys()]) if (layer.startsWith("day_") && !due.includes(layer)) { this.full.delete(layer); this._release(`${this.picture}.${layer}`); }
    this._bind(); this._fetching = this._fetch(due, want);
  }

  async _fetch(due, want) {
    for (const layer of due) {
      const key = `${this.picture}.${layer}`; if (this.over || this._want !== want) return;
      if (this.held.has(key)) continue;
      this.held.add(key);
      try { const map = await take(key, () => loadLayer(this.picture, layer)); if (this.held.has(key) && !this.over) { this.full.set(layer, map); this.arrived += 1; this._bind(); } } catch (error) { this.held.delete(key); console.warn(error); }
    }
  }

  _release(key) { if (this.held.delete(key)) putBack(key); }

  /** Light the city for an hour as hourAt fills it. Runs a few times a second at most. */
  show(hour) {
    this.hour = hour; const u = this.uniforms; const { height, azimuth } = hour.sunAt; const { look, bearing } = this;
    const stand = (out, at) => { const a = (at.azimuth - bearing) * RAD; const h = at.height * RAD; out.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); };
    stand(u.uSunAt.value, hour.sunAt); stand(u.uMoonAt.value, hour.moonAt); u.uMoon.value = hour.moon; u.uStars.value = hour.stars;
    if (!look) return;
    const { suns } = look.sky; let i = 1; while (i < suns.length - 1 && suns[i] < height) i += 1; u.uSlice.value.set(i - 1, i, Math.min(1, Math.max(0, (height - suns[i - 1]) / (suns[i] - suns[i - 1]))));
    const { from, to } = this.day; daylights(look, height, hour.solar, this.day); u.uMix.value = this.day.mix;
    skyLight(look.veil, height, u.uVeilLight.value);
    const share = (g) => burning(look, g, height, hour.solar); const [w, t, f, g] = LAMPS.map(share); u.uShare.value.set(w, t, f, g); u.uDayScreen.value = Math.max(0, 0.55 * (1 - t)); u.uGain.value = (1 + this.stage * (0.15 + 0.4 * Math.min(1, Math.max(0, (height + 5) / 9)))) * (1 + (this.bright - 1) * t) * (1 + (this.lit - 1) * (1 - t));
    u.uBeam.value.fromArray(look.beam).multiplyScalar(share("beam")); u.uEdge.value.fromArray(edgeColor(look, hour.clock * 120, this._edge ??= [0, 0, 0])).multiplyScalar(share("edges"));
    this._red = share("beacons"); u.uBeacon.value.fromArray(look.beacon).multiplyScalar(this._red); this.sparks.uniforms.uLit.value.set(t, g, f, 0); this.sparks.uniforms.uDark.value = Math.max(0.12, t);
    if (from !== this.day.from || to !== this.day.to) this._bind();
    this._more();
  }

  /** Once a frame: the red lamps on the roofs flash forty times a minute, together, as they do. */
  tick(t, dt = 0) {
    if (this._coming) { const { uFade } = this.uniforms; uFade.value = Math.min(1, uFade.value + Math.min(dt, 0.1) * this._coming); if (uFade.value === 1) { this._coming = 0; this._come?.(); } }
    if (!this.look) return;
    // The town comes out of the haze when its pictures are there.
    const { uShow } = this.uniforms; if (this._risen && uShow.value < 1) { const k = Math.min(1, (performance.now() - this._risen) / 700); uShow.value = this.sparks.uniforms.uShow.value = k * k * (3 - 2 * k); }
    const beat = SHARED.uCalm.value ? 0.7 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 4.19)) ** 2; const { value } = this.uniforms.uBeacon; const [r, g, b] = this.look.beacon; value.set(r, g, b).multiplyScalar(this._red * beat);
  }

  /** Metres on the map to metres in the room's axes round the eye the picture was taken from. */
  _here(x, y, z, out = []) {
    const { eye } = this; const dx = x - eye[0]; const dy = y - eye[1]; const a = this.bearing * RAD; const far = Math.hypot(dx, dy);
    out[0] = dx * Math.cos(a) - dy * Math.sin(a); out[1] = z - eye[2] - (far * far * 0.87) / 12742000; out[2] = -(dx * Math.sin(a) + dy * Math.cos(a)); return out;
  }

  get eye() { return this.view.eye; }

  _ball() { const [x, y, z] = this._here(BALL[0], BALL[1], BALL[2]); const far = Math.hypot(x, z); this.uniforms.uBall.value.set(Math.atan2(x, -z), Math.atan(y / far), Math.asin(Math.min(1, BALL[3] / far)), far); }

  /** Everything that moves, as one cloud of points. */
  _lights() {
    const { view, quality } = this; const from = []; const goal = []; const info = []; const tint = []; const low = quality === "low";
    const add = (a, b, i, c) => { from.push(...a); goal.push(...b); info.push(...i); tint.push(...c); };
    // Roads come as chains of places in the picture, 25 metres apart: back to metres in the room's axes.
    const back = ([u, v, m]) => {
      let off; let tall;
      if (view.pano) { off = (u - 0.5) * view.fov * RAD; tall = Math.tan((1 - v - view.below) * ((view.fov * view.h) / view.w) * RAD); }
      else { const t = 2 * Math.tan((view.fov / 2) * RAD); const p = view.pitch * RAD; const x = (u - 0.5) * t; const y = ((0.5 - v) * t * view.h) / view.w; const f = Math.cos(p) - y * Math.sin(p); off = Math.atan2(x, f); tall = (Math.sin(p) + y * Math.cos(p)) / Math.hypot(x, f); }
      const b = off + (view.bearing - this.bearing) * RAD; const flat = m / Math.hypot(1, tall); return [Math.sin(b) * flat, tall * flat, -Math.cos(b) * flat];
    };
    let left = TRAFFIC[quality] ?? TRAFFIC.medium; const runs = view.roads.map((r, k) => [r, k, Math.min(...r[1].map((p) => p[2]))]).sort((a, b) => a[2] - b[2]);
    for (const [[strip, run], k] of runs) {
      if (left <= 0) break;
      const at = run.map(back); for (let i = 0; i < at.length - 1 && left > 0; i += 1) { if (run[i][2] < 70 || Math.abs(run[i][0] - run[i + 1][0]) > 0.5) continue; add(at[i], at[i + 1], [CAR, k, i, strip ? 0.5 : 0.75], [strip ? 0.55 : 0.4, 0, 0]); left -= 1; }
    }
    // Aircraft: four in line for the runways from the east, two leaving to the west, one to the north.
    const jet = (a, b, period, phase, front) => {
      const [p, q] = [this._here(...a), this._here(...b)]; const lamp = (size, c) => add(p, q, [PLANE, period, phase, size], c);
      if (front) lamp(9, [1.5, 1.45, 1.25]); lamp(3, [1, 1, 1]); if (!low) lamp(2.4, [0.9, 0.12, 0.06]);
    };
    for (let i = 0; i < 4; i += 1) jet([17800, -1673, 700], [4300, -1673, -10], 210, i / 4 + 0.05, true);
    for (let i = 0; i < 2; i += 1) jet([1900, -1980, -10], [-7600, -2900, 1500], 130, i / 2 + 0.2, false);
    jet([1250, -600, -8], [-900, 7600, 1300], 150, 0.6, false);
    const hub = this._here(WHEEL[0], WHEEL[1], WHEEL[2]); const rim = this._here(WHEEL[0], WHEEL[1] + WHEEL[3], WHEEL[2]); const arm = [rim[0] - hub[0], 0, rim[2] - hub[2]];
    if (Math.hypot(...hub) < 6000) for (let i = 0; i < 28; i += 1) add(hub, arm, [CABIN, (i / 14) * Math.PI, 0, WHEEL[3]], i % 2 ? [0.5, 0.16, 0.9] : [0.9, 0.14, 0.5]);
    // Bellagio's lake: an arc of low jets, a ring, and five tall ones, each on the nozzle it has in the picture; the arc's ends lie ashore.
    const jets = (dx, dy, high, turn, wide) => { const p = this._here(LAKE[0] + dx, LAKE[1] + dy, LAKE[2]); add(p, p, [JET, turn, wide, high], [0.95, 0.9, 0.82]); };
    if (Math.hypot(...this._here(...LAKE)) < 700) {
      for (let i = 7; i < 55; i += 1) { const a = (Math.PI * i) / 57; jets(-52 + 92 * Math.sin(a), 122 * Math.cos(a), 11 + 9 * Math.sin(i * 0.33) ** 2, i / 57, 1.3); }
      for (let i = 0; i < 26; i += 1) { const a = (Math.PI * i) / 13; jets(30 * Math.cos(a), 34 * Math.sin(a), 24 + 4 * Math.sin(a * 4), i / 26, 1.9); }
      for (const [k, high] of [[-62, 46], [-22, 40], [0, 84], [22, 40], [62, 46]]) jets(0, k, high, 0.5, k ? 3 : 4.2);
    }
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute(from, 3)); geometry.setAttribute("goal", new Float32BufferAttribute(goal, 3)); geometry.setAttribute("info", new Float32BufferAttribute(info, 4)); geometry.setAttribute("tint", new Float32BufferAttribute(tint, 3));
    geometry.boundingSphere = new Sphere(new Vector3(), 1e6); const u = this.sparks.uniforms; for (const k of ["uDip", "uLens", "uCut", "uFlat"]) u[k].value = this.uniforms[k].value;
    this.points = new Points(geometry, this.sparks); this.points.name = "skyline-lights"; this.points.frustumCulled = false; this.points.renderOrder = -9; this.points.userData.owned = false; this.group.add(this.points);
  }

  dispose() {
    if (this.over) return;
    this.over = true; this.group.removeFromParent(); this.mesh.geometry.dispose(); this.rim?.geometry.dispose(); this.points?.geometry.dispose();
    for (const key of [...this.held]) this._release(key);
    this.full.clear(); this.small = {}; for (const k of PICTURE_SLOTS) this.uniforms[k].value = nothing(); this.sparks.uniforms.matte.value = nothing(); giveBack(this.kind, this.material); giveBack("sparks", this.sparks);
  }
}
