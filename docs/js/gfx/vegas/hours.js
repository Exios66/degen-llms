/**
 * The light over Las Vegas at any moment of the resort day, on a clock that runs 0..1 from first light to first light
 * (the walk's session clock: 0 to 0.25 dawn, to 0.5 midday, to 0.75 neon dusk, to 1 late night).
 *
 *   const hour = newHour();                      // once
 *   hourAt(clock, hour);                         // any time: fills the record, allocates nothing
 *   applyHour(hour, bearing);                    // writes the sky and the share of lights for a room that looks along `bearing`
 *   PHASE_CLOCK[phase]                           // the clock at the heart of each of the four named hours
 *
 * Sun and moon are where they really are over Las Vegas on 24 December 2026: sunrise at 119 degrees (east-south-east), 30 degrees high in the south
 * at noon, sunset at 241 (west-south-west), and that night's full moon opposite the sun, rising in the east-north-east at dusk. Colours are
 * linear and blend between the moments of KEYS; the hours between 9 and 5 and the depth of the night pass quicker than the two twilights.
 */
import { Color, Vector3 } from "../../../vendor/three.bundle.js";
import { SHARED, SKY } from "../kit.js";

const RAD = Math.PI / 180;
const LATITUDE = 36.1 * RAD;
const SUN = -23.4 * RAD;
const MOON = 27 * RAD;

/** Clock against solar time in hours: how the two-hour resort day is shared out over a real one. */
const PACE = [[0, 6.35], [0.07, 7.12], [0.12, 7.72], [0.25, 9.6], [0.375, 12], [0.5, 15.85], [0.585, 16.88], [0.62, 17.2], [0.7, 18], [0.75, 18.6], [1, 30.35]];

/** The clock in the middle of dawn, midday, neon dusk and late night: a low sun, noon, a quarter of an hour after sunset, midnight. */
export const PHASE_CLOCK = [0.12, 0.375, 0.62, 0.87];

/**
 * The look of the sky at moments of the clock, taken from the sky the pictures of the city stand under (look.sky.bin), as it reads through their tone curve:
 * top, mid, low: well up, a hand over the horizon and on it, a quarter turn from the sun; sun: how much brighter it is on the sun's own side.
 * clouds: a few thin ones, as in the pictures: they are gone a moment later. lamps: the share of the evening's lights that are on; neon: SHARED.uGlow; bloom: brightness above which light spills.
 */
const KEYS = [
  [0, { top: 0x171e41, mid: 0x28355e, low: 0x374869, cloud: 0x3c4a6c, clouds: 0.18, stars: 0.7, sun: 0x2f3330, lamps: 0.88, neon: 1.02, bloom: 0.92 }],
  [0.045, { top: 0x1f2e62, mid: 0x33497f, low: 0x47587e, cloud: 0x7c7684, clouds: 0.2, stars: 0.12, sun: 0xc48a74, lamps: 0.5, neon: 0.92, bloom: 1.05 }],
  [0.075, { top: 0x264779, mid: 0x4d698f, low: 0x8a6c70, cloud: 0xc4a698, clouds: 0.2, stars: 0, sun: 0xf0a878, lamps: 0.34, neon: 0.85, bloom: 1.2 }],
  [0.12, { top: 0x295394, mid: 0x467fb8, low: 0x959990, cloud: 0xd8cdb8, clouds: 0.2, stars: 0, sun: 0xd8c08c, lamps: 0.2, neon: 0.75, bloom: 1.4 }],
  [0.19, { top: 0x2a5cb1, mid: 0x3d8be9, low: 0x8bb1c5, cloud: 0xe4e6e2, clouds: 0.2, stars: 0, sun: 0x9c9a88, lamps: 0.03, neon: 0.5, bloom: 2.4 }],
  [0.27, { top: 0x2a61bc, mid: 0x3b90fa, low: 0x8dbbd7, cloud: 0xeef2f4, clouds: 0.2, stars: 0, sun: 0x70787a, lamps: 0, neon: 0.42, bloom: 3 }],
  [0.44, { top: 0x2a61bc, mid: 0x3b90fa, low: 0x8dbbd7, cloud: 0xeef2f4, clouds: 0.2, stars: 0, sun: 0x70787a, lamps: 0, neon: 0.42, bloom: 3 }],
  [0.51, { top: 0x2a58a3, mid: 0x4386d1, low: 0x94a6a9, cloud: 0xe2dccc, clouds: 0.2, stars: 0, sun: 0xb0a888, lamps: 0.03, neon: 0.5, bloom: 2.2 }],
  [0.56, { top: 0x274c81, mid: 0x48739c, low: 0x928376, cloud: 0xd6bda2, clouds: 0.2, stars: 0, sun: 0xe8b478, lamps: 0.14, neon: 0.72, bloom: 1.4 }],
  [0.588, { top: 0x264274, mid: 0x4c618b, low: 0x76626e, cloud: 0xb89484, clouds: 0.2, stars: 0.05, sun: 0xeca678, lamps: 0.42, neon: 0.9, bloom: 1.05 }],
  [0.62, { top: 0x1d2b5d, mid: 0x31467c, low: 0x46587d, cloud: 0x756f80, clouds: 0.2, stars: 0.3, sun: 0xb88068, lamps: 0.84, neon: 1, bloom: 0.92 }],
  [0.67, { top: 0x161d3e, mid: 0x27335b, low: 0x364565, cloud: 0x3a4664, clouds: 0.18, stars: 0.7, sun: 0x272e2e, lamps: 0.97, neon: 1.03, bloom: 0.92 }],
  [0.73, { top: 0x0f121e, mid: 0x1a1c29, low: 0x252632, cloud: 0x252a38, clouds: 0.16, stars: 0.95, sun: 0x101c22, lamps: 1, neon: 1.05, bloom: 0.92 }],
  [0.79, { top: 0x0f121d, mid: 0x1a1b27, low: 0x252530, cloud: 0x22252f, clouds: 0.16, stars: 1, sun: 0, lamps: 1, neon: 1.05, bloom: 0.92 }],
  [0.95, { top: 0x0f121d, mid: 0x1a1b27, low: 0x252530, cloud: 0x22252f, clouds: 0.16, stars: 1, sun: 0, lamps: 0.96, neon: 1.05, bloom: 0.92 }],
];
const COLOURS = ["top", "mid", "low", "cloud", "sun"];
const AMOUNTS = ["clouds", "stars", "lamps", "neon", "bloom"];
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
  const hour = { clock: 0, solar: 0, sunAt: { azimuth: 0, height: 0 }, moonAt: { azimuth: 0, height: 0 }, moon: 0 };
  for (const name of COLOURS) hour[name] = new Color();
  for (const name of AMOUNTS) hour[name] = 0;
  return hour;
}

/** Fills `out` with the sky, the sun, the moon and the share of lights at `clock` (any number; whole days are left out). */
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
  const { sunAt, moonAt } = out;
  out.moon = ramp(-1, 3, moonAt.height) * ramp(1, -7, sunAt.height);
  return out;
}

/** Direction of a compass bearing and an elevation (degrees) in a room whose -Z looks along `bearing`. */
export function compass(azimuth, elevation, bearing = 0, out = new Vector3()) {
  const a = (azimuth - bearing) * RAD; const e = elevation * RAD;
  return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

/**
 * Where something in the sky is drawn over a town that is drawn through a wide `lens` (FRAMES in skyline.js), so that it still rises and sets
 * behind the hill it should. Its light keeps the true direction.
 */
function over(at, bearing, lens, out, height = at.height) {
  compass(at.azimuth, height, bearing, out); out.z /= lens;
  return out.normalize();
}

/**
 * Hands an hour to every shader that draws the open air, for a room whose -Z looks along the compass `bearing`: the dome (SKY) and the
 * share of lights (SHARED.uWindows, uGlow). `lamps: false` leaves the lights to the caller; `lens` is the one the town is drawn through.
 */
export function applyHour(hour, bearing = 0, { lamps = true, lens = 1 } = {}) {
  if (lamps) { SHARED.uWindows.value = hour.lamps; SHARED.uGlow.value = hour.neon; }
  SKY.uTop.value.copy(hour.top); SKY.uMid.value.copy(hour.mid); SKY.uLow.value.copy(hour.low); SKY.uCloud.value.copy(hour.cloud); SKY.uSun.value.copy(hour.sun);
  SKY.uClouds.value = hour.clouds; SKY.uStars.value = hour.stars; SKY.uMoon.value = hour.moon;
  over(hour.sunAt, bearing, lens, SKY.uSunAt.value); over(hour.sunAt, bearing, lens, SKY.uSunDir.value, 0);
  over(hour.moonAt, bearing, lens, SKY.uMoonAt.value);
}
