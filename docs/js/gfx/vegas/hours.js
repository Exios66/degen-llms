/**
 * The light over Las Vegas at any moment of the resort day, on a clock that runs 0..1 from first light to first light
 * (the walk's session clock: 0 to 0.25 dawn, to 0.5 midday, to 0.75 neon dusk, to 1 late night).
 *
 *   const hour = newHour();                      // once
 *   hourAt(clock, hour);                         // any time: fills the record, allocates nothing
 *   applyHour(hour, bearing);                    // writes the sky, the town and the share of lights for a room that looks along `bearing`
 *   PHASE_CLOCK[phase]                           // the clock at the heart of each of the four named hours
 *
 * Sun and moon are where they really are over Las Vegas on 24 December 2026: sunrise at 119 degrees (east-south-east), 30 degrees high in the south
 * at noon, sunset at 241 (west-south-west), and that night's full moon opposite the sun, rising in the east-north-east at dusk. Colours are
 * linear and blend between the moments of KEYS; the hours between 9 and 5 and the depth of the night pass quicker than the two twilights.
 */
import { Color } from "../../../vendor/three.bundle.js";
import { SHARED, SKY } from "../kit.js";
import { CITY, compass } from "./kit.js";

const RAD = Math.PI / 180;
const LATITUDE = 36.1 * RAD;
const SUN = -23.4 * RAD;
const MOON = 27 * RAD;

/** Clock against solar time in hours: how the two-hour resort day is shared out over a real one. */
const PACE = [[0, 6.35], [0.07, 7.12], [0.12, 7.72], [0.25, 9.6], [0.375, 12], [0.5, 15.85], [0.585, 16.88], [0.62, 17.2], [0.7, 18], [0.75, 18.6], [1, 30.35]];

/** The clock in the middle of dawn, midday, neon dusk and late night: a low sun, noon, a quarter of an hour after sunset, midnight. */
export const PHASE_CLOCK = [0.12, 0.375, 0.62, 0.87];

/**
 * The look of the sky and the town at moments of the clock. top, mid, low: the sky; sun: the disc and its glow; light, power: sunlight (moonlight at
 * night) on walls; fill: what the sky sends into the shade; earth: what the ground throws up; haze, glow, air: what far things fade into, its
 * brightness on the sun's side, and how much; lamps: the share of the evening's lights that are on; neon: SHARED.uGlow; bloom: brightness above which light spills.
 */
const KEYS = [
  [0, { top: 0x0c1536, mid: 0x323768, low: 0x86607c, cloud: 0x4c4568, clouds: 0.4, stars: 0.7, sun: 0x5c2c20, light: 0xffa070, power: 0, sky: 0x5a66a4, fill: 0.3, earth: 0x3c303c, haze: 0x565277, glow: 0x3a1c18, air: 0.9, lamps: 0.88, neon: 1.02, bloom: 0.92 }],
  [0.045, { top: 0x2b4a98, mid: 0xac8cb0, low: 0xf0a68e, cloud: 0xeda4a6, clouds: 0.6, stars: 0.12, sun: 0xc86a3c, light: 0xffa070, power: 0, sky: 0x7a86c0, fill: 0.46, earth: 0x5e4c52, haze: 0x9a88a8, glow: 0x7a4426, air: 0.86, lamps: 0.5, neon: 0.92, bloom: 1.05 }],
  [0.075, { top: 0x4272c8, mid: 0xdca8aa, low: 0xffc08c, cloud: 0xffbcae, clouds: 0.7, stars: 0, sun: 0xffa45c, light: 0xff9c5c, power: 0.75, sky: 0x8492cc, fill: 0.55, earth: 0x70565a, haze: 0xb098b0, glow: 0x9a6236, air: 0.84, lamps: 0.34, neon: 0.85, bloom: 1.2 }],
  [0.12, { top: 0x4a80d6, mid: 0xe2b8b4, low: 0xffd8a8, cloud: 0xffdccc, clouds: 0.7, stars: 0, sun: 0xffc27a, light: 0xffba7c, power: 1.75, sky: 0x8a9cd0, fill: 0.64, earth: 0x826458, haze: 0xb0a4bc, glow: 0x8e6a44, air: 0.8, lamps: 0.2, neon: 0.75, bloom: 1.4 }],
  [0.19, { top: 0x2c72d0, mid: 0x94c2ea, low: 0xe8dcd0, cloud: 0xfff4ea, clouds: 0.75, stars: 0, sun: 0x8a6a40, light: 0xffe0b4, power: 2, sky: 0x94b0e0, fill: 0.76, earth: 0x927860, haze: 0xa0b6d2, glow: 0x3c3224, air: 0.76, lamps: 0.03, neon: 0.5, bloom: 2.4 }],
  [0.27, { top: 0x1e6cd4, mid: 0x72b6ee, low: 0xc6e0f2, cloud: 0xffffff, clouds: 0.8, stars: 0, sun: 0, light: 0xfff1da, power: 2.05, sky: 0x9cbdea, fill: 0.85, earth: 0x9c8264, haze: 0x8fb4da, glow: 0x101010, air: 0.74, lamps: 0, neon: 0.42, bloom: 3 }],
  [0.44, { top: 0x1f6cd2, mid: 0x76b8ee, low: 0xcae0f0, cloud: 0xffffff, clouds: 0.8, stars: 0, sun: 0, light: 0xfff0d4, power: 2.05, sky: 0x9cbdea, fill: 0.85, earth: 0x9c8264, haze: 0x90b4d8, glow: 0x141210, air: 0.74, lamps: 0, neon: 0.42, bloom: 3 }],
  [0.51, { top: 0x2f70cc, mid: 0x98bee4, low: 0xf4deb8, cloud: 0xfff0dc, clouds: 0.72, stars: 0, sun: 0xa07a40, light: 0xffd49a, power: 2, sky: 0x93a8dc, fill: 0.74, earth: 0x927258, haze: 0xa4b0cc, glow: 0x5a4428, air: 0.78, lamps: 0.03, neon: 0.5, bloom: 2.2 }],
  [0.56, { top: 0x3866ba, mid: 0xcaa6b0, low: 0xffc286, cloud: 0xffcaa4, clouds: 0.62, stars: 0, sun: 0xffa050, light: 0xff9e54, power: 1.6, sky: 0x8590cc, fill: 0.6, earth: 0x7c5c54, haze: 0xa894b0, glow: 0x9a5c30, air: 0.82, lamps: 0.14, neon: 0.72, bloom: 1.4 }],
  [0.588, { top: 0x2f509e, mid: 0xc88a9a, low: 0xffa872, cloud: 0xff9e84, clouds: 0.56, stars: 0.05, sun: 0xff8a44, light: 0xff7c40, power: 0.5, sky: 0x7680c4, fill: 0.5, earth: 0x64484e, haze: 0x8e7698, glow: 0x9a4e2c, air: 0.84, lamps: 0.42, neon: 0.9, bloom: 1.05 }],
  [0.62, { top: 0x243a84, mid: 0x9a6896, low: 0xf0946c, cloud: 0xe8807c, clouds: 0.5, stars: 0.3, sun: 0xf07a3c, light: 0xff7c40, power: 0, sky: 0x6a74bc, fill: 0.42, earth: 0x543c48, haze: 0x6e5a84, glow: 0x883e28, air: 0.86, lamps: 0.84, neon: 1, bloom: 0.92 }],
  [0.67, { top: 0x121d50, mid: 0x443c7c, low: 0xa65a68, cloud: 0x74486c, clouds: 0.42, stars: 0.7, sun: 0x8a3c22, light: 0x8ea2ff, power: 0, sky: 0x444c90, fill: 0.27, earth: 0x43303e, haze: 0x453c62, glow: 0x4a2018, air: 0.88, lamps: 0.97, neon: 1.03, bloom: 0.92 }],
  [0.73, { top: 0x070c26, mid: 0x1e1d4c, low: 0x5c3450, cloud: 0x443860, clouds: 0.34, stars: 0.95, sun: 0x1c0a06, light: 0x8ea2ff, power: 0.06, sky: 0x2e346a, fill: 0.18, earth: 0x3c2632, haze: 0x2a2646, glow: 0x0a0404, air: 0.9, lamps: 1, neon: 1.05, bloom: 0.92 }],
  [0.79, { top: 0x040716, mid: 0x13153c, low: 0x482a42, cloud: 0x3a3258, clouds: 0.3, stars: 1, sun: 0, light: 0x8ea2ff, power: 0.09, sky: 0x2c3268, fill: 0.16, earth: 0x3a2430, haze: 0x221f3a, glow: 0, air: 0.9, lamps: 1, neon: 1.05, bloom: 0.92 }],
  [0.95, { top: 0x040818, mid: 0x14173e, low: 0x452a44, cloud: 0x3a3258, clouds: 0.3, stars: 1, sun: 0, light: 0x8ea2ff, power: 0.08, sky: 0x2c3268, fill: 0.17, earth: 0x36242f, haze: 0x23213c, glow: 0, air: 0.9, lamps: 0.96, neon: 1.05, bloom: 0.92 }],
];
const COLOURS = ["top", "mid", "low", "cloud", "sun", "light", "sky", "earth", "haze", "glow"];
const AMOUNTS = ["clouds", "stars", "power", "fill", "air", "lamps", "neon", "bloom"];
for (const [, key] of KEYS) for (const name of COLOURS) key[name] = new Color(key[name]);
KEYS.push([1, KEYS[0][1]]);

/** Where something at declination `dec` stands `turn` radians after it crossed the south, in degrees: writes `azimuth` and `height`. */
function stand(out, dec, turn) {
  const up = Math.sin(LATITUDE) * Math.sin(dec) + Math.cos(LATITUDE) * Math.cos(dec) * Math.cos(turn);
  out.height = Math.asin(up) / RAD;
  out.azimuth = (Math.atan2(-Math.cos(dec) * Math.sin(turn), Math.sin(dec) * Math.cos(LATITUDE) - Math.cos(dec) * Math.cos(turn) * Math.sin(LATITUDE)) / RAD + 360) % 360;
}

const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** An empty record for hourAt to fill. */
export function newHour() {
  const hour = { clock: 0, solar: 0, sunAt: { azimuth: 0, height: 0 }, moonAt: { azimuth: 0, height: 0 }, lightAt: { azimuth: 0, height: 0 }, moon: 0 };
  for (const name of COLOURS) hour[name] = new Color();
  for (const name of AMOUNTS) hour[name] = 0;
  return hour;
}

/** Fills `out` with the sky, the sun, the moon and the town's lights at `clock` (any number; whole days are left out). */
export function hourAt(clock, out = newHour()) {
  const at = clock - Math.floor(clock); out.clock = at;
  let i = 1; while (PACE[i][0] < at) i += 1;
  const [t0, s0] = PACE[i - 1]; const [t1, s1] = PACE[i];
  out.solar = s0 + ((s1 - s0) * (at - t0)) / (t1 - t0);
  const turn = ((out.solar - 12) / 12) * Math.PI;
  stand(out.sunAt, SUN, turn); stand(out.moonAt, MOON, turn - Math.PI);
  let k = 1; while (KEYS[k][0] < at) k += 1;
  const [a, from] = KEYS[k - 1]; const [b, to] = KEYS[k]; const share = (at - a) / (b - a);
  for (const name of COLOURS) out[name].lerpColors(from[name], to[name], share);
  for (const name of AMOUNTS) out[name] = from[name] + (to[name] - from[name]) * share;
  // The light on the walls comes from the sun until it is well down, then from the moon; there is none of either while they change over.
  const { sunAt, moonAt } = out; const by = sunAt.height > -5 ? sunAt : moonAt;
  out.lightAt.azimuth = by.azimuth; out.lightAt.height = Math.max(by.height, 1);
  out.moon = ramp(-1, 3, moonAt.height) * ramp(1, -7, sunAt.height);
  return out;
}

/**
 * Where something in the sky is drawn over a town that is drawn through a wide `lens` (FRAMES in view.js), so that it still rises and sets
 * behind the hill it should. Its light keeps the true direction.
 */
function over(at, bearing, lens, out, height = at.height) {
  compass(at.azimuth, height, bearing, out); out.z /= lens;
  return out.normalize();
}

/**
 * Hands an hour to every shader that draws the open air, for a room whose -Z looks along the compass `bearing`: the dome (SKY), the town (CITY) and the
 * share of lights (SHARED.uWindows, uGlow). `lamps: false` leaves the last two to the caller; `lens` is the one the town is drawn through.
 */
export function applyHour(hour, bearing = 0, { sky = true, lamps = true, lens = 1 } = {}) {
  compass(hour.lightAt.azimuth, hour.lightAt.height, bearing, CITY.uSunAt.value);
  CITY.uSunLight.value.copy(hour.light).multiplyScalar(hour.power);
  CITY.uSkyLight.value.copy(hour.sky).multiplyScalar(hour.fill);
  CITY.uGroundLight.value.copy(hour.earth).multiplyScalar(hour.fill * 0.8);
  CITY.uHaze.value.copy(hour.haze); CITY.uGlowAir.value.copy(hour.glow); CITY.uAir.value = hour.air;
  if (lamps) { SHARED.uWindows.value = hour.lamps; SHARED.uGlow.value = hour.neon; }
  if (!sky) return;
  SKY.uTop.value.copy(hour.top); SKY.uMid.value.copy(hour.mid); SKY.uLow.value.copy(hour.low); SKY.uCloud.value.copy(hour.cloud); SKY.uSun.value.copy(hour.sun);
  SKY.uClouds.value = hour.clouds; SKY.uStars.value = hour.stars; SKY.uMoon.value = hour.moon;
  over(hour.sunAt, bearing, lens, SKY.uSunAt.value); over(hour.sunAt, bearing, lens, SKY.uSunDir.value, 0);
  over(hour.moonAt, bearing, lens, SKY.uMoonAt.value);
}
