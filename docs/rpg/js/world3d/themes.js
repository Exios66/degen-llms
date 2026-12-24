/**
 * Lighting and finish presets for the resort's rooms. Pure data: a room's
 * dressing names a `base` and overrides whatever makes it itself.
 */

const INDOOR = {
  outdoor: false,
  mood: "indoor",
  wall: "casino",
  wallHeight: 3.1,
  /** Height the outer walls reach above the cove; 0 stops them at `wallHeight`. */
  tall: 6.6,
  cap: null,
  /** Light strip along the top of the walls; null for none. */
  cove: 0xffb25e,
  sconce: 0xffc27a,
  door: 0xffc866,
  trim: 0xb98438,
  floors: {},
  patches: [],
  water: { shallow: 0x3fd0cc, deep: 0x0b4a78, glow: 0.5, glint: 0x6a7a70, basin: 0x2f9fb0, coping: 0xf0e2c4 },
  sky: { top: 0x120c18, mid: 0x120c18, low: 0x0b0710 },
  ground: 0x07050b,
  fog: { color: 0x0b0710, near: 26, far: 60 },
  key: { color: 0xffe2bc, intensity: 2.0, dir: [-0.45, 1, 0.55], shadow: 0.82 },
  ambient: { sky: 0xe6d2ee, ground: 0x5a2a40, intensity: 0.86 },
  reflections: 0.75,
  lamps: 1,
  /** Share of window light that is on in the buildings outside. */
  windows: 1,
  /** How much of the hour comes in from outside, 0..1; 0 is a room without a window. */
  view: 0,
  /**
   * `look` is the height the camera aims at: higher lets the sky in over a street.
   * `top` and `south` let it travel that many more tiles north or south, for low, wide views.
   */
  cam: { pitch: 50, dist: 15.5, fov: 34, look: 0.7 },
  /** What drifts in the air (see air.js): a kind, `{ kind, n, color, alpha, night }`, or a list. */
  air: "dust",
  /** Pools of ceiling light on the floor: strength 0..1 and tiles between lamps. */
  pools: { strength: 0.55, every: 5 },
  /** Smoke or mist that thickens with distance: 0..1, tiles from the camera, and its colour. */
  haze: { amount: 0.16, near: 15, far: 34, color: null },
  /** The finish of the picture: saturation, contrast, tints for shadows and lights, bloom strength. */
  grade: { sat: 1.1, contrast: 1.08, shadow: 0x0c0612, light: 0xfff6ea, bloom: 0.42 },
  /** Miniature-lens blur toward the near and far edges, 0..1. */
  lens: 0.8,
};

const OUTDOOR = {
  ...INDOOR,
  outdoor: true,
  mood: "outdoor",
  wall: "hedge",
  wallHeight: 0.7,
  tall: 0,
  air: null,
  pools: { strength: 0, every: 5 },
  haze: { amount: 0, near: 20, far: 90, color: null },
  grade: { sat: 1.16, contrast: 1.12, shadow: 0x0a0a20, light: 0xffffff, bloom: 0.42 },
  lens: 0.45,
  cove: null,
  sconce: null,
  trim: 0xc9b48c,
  sky: { top: 0x1a2a66, mid: 0xc7688a, low: 0xffa56a, stars: 0.6, cloud: 0xffa08c, clouds: 0.36, sun: 0xff9a5a },
  ground: 0x2a2028,
  fog: { color: 0x9c5a72, near: 45, far: 190 },
  key: { color: 0xffb37a, intensity: 2.1, dir: [-0.7, 0.75, 0.45], shadow: 0.7 },
  ambient: { sky: 0x93a4f0, ground: 0x7a4a48, intensity: 1.15 },
  reflections: 0.7,
  cam: { pitch: 42, dist: 17, fov: 38, look: 0.7 },
};

export const BASES = {
  casino: INDOOR,
  marble: {
    ...INDOOR, wall: "marble", wallHeight: 3.6, cove: 0xffcf8a,
    ambient: { sky: 0xeadff0, ground: 0x7a5048, intensity: 0.82 }, reflections: 0.85,
  },
  wood: { ...INDOOR, wall: "wood", key: { ...INDOOR.key, color: 0xffcf96, intensity: 1.35 } },
  hotel: {
    ...INDOOR, wall: "hotel", floors: { CARPET: "hotelCarpet" }, cove: 0xffd9a4,
    ambient: { sky: 0xdcdcf4, ground: 0x4a3a4c, intensity: 0.85 },
  },
  club: {
    ...INDOOR, wall: "club", cove: 0xff4fa8, sconce: 0xff6fb4, door: 0xff7ac0, trim: 0xc850a0,
    floors: { CARPET: "clubCarpet" },
    key: { ...INDOOR.key, color: 0xe8a8ff, intensity: 0.95 }, ambient: { sky: 0xc890ff, ground: 0x4a1838, intensity: 0.75 },
    sky: { top: 0x0a0514, mid: 0x0a0514, low: 0x0a0514 }, ground: 0x050209, fog: { color: 0x0a0514, near: 24, far: 55 },
  },
  reef: {
    ...INDOOR, mood: "water", wall: "reef", cove: 0x35d6e8, sconce: null, door: 0x7de8e0, trim: 0x2f8c98,
    floors: { AQUA: "reefStone", LOBBY: "reefStone", CARPET: "reefStone", PATH: "blackMarble" },
    key: { ...INDOOR.key, color: 0x9fe4ff, intensity: 0.95 }, ambient: { sky: 0x6fd0f0, ground: 0x0e3048, intensity: 0.95 },
    sky: { top: 0x04101e, mid: 0x04101e, low: 0x04101e }, ground: 0x020810, fog: { color: 0x04121f, near: 22, far: 52 },
  },
  spa: {
    ...INDOOR, wall: "spa", cove: 0xd8f0c8, sconce: 0xffe0a8, trim: 0x9a8a5a,
    key: { ...INDOOR.key, color: 0xfff2da, intensity: 1.4 }, ambient: { sky: 0xe8fff0, ground: 0x5a5a40, intensity: 1.1 },
  },
  service: {
    ...INDOOR, wall: "service", cove: null, sconce: 0xe8f4ff, trim: 0x8a8a90, door: 0x9fe0ff,
    key: { ...INDOOR.key, color: 0xeaf4ff, intensity: 1.45 }, ambient: { sky: 0xe4eeff, ground: 0x4a4a54, intensity: 1.05 },
  },
  strip: OUTDOOR,
  pool: {
    ...OUTDOOR, wall: "stucco", wallHeight: 1.1, trim: 0xe8d8b0, ground: 0x9a7a54, windows: 0.5, sunset: true,
    sky: { top: 0x2f6fc0, mid: 0xffc08a, low: 0xffb07a, stars: 0.1, cloud: 0xffe6cc, clouds: 0.5 }, fog: { color: 0xe09a78, near: 50, far: 200 },
    key: { color: 0xffdca8, intensity: 2.7, dir: [-0.6, 0.9, 0.4], shadow: 0.72 },
    ambient: { sky: 0xa8d4ff, ground: 0xb08860, intensity: 1.3 },
  },
  night: {
    ...OUTDOOR, sky: { top: 0x080a24, mid: 0x3a1650, low: 0x6a2450, stars: 1 }, ground: 0x140c1c,
    fog: { color: 0x2a1038, near: 36, far: 150 },
    key: { color: 0x9aa8ff, intensity: 1.0, dir: [0.5, 1, 0.4], shadow: 0.7 },
    ambient: { sky: 0x7a70e0, ground: 0x4a1c3c, intensity: 0.9 },
  },
};

const WING_BASE = {
  Casino: "casino", Hotel: "hotel", Pool: "pool", Strip: "strip", Attractions: "casino", Arrival: "marble",
};

/** @param {object} [theme] a room's own theme @param {string} [wing] */
export function resolveTheme(theme = {}, wing = "Casino") {
  const base = BASES[theme.base ?? WING_BASE[wing] ?? "casino"] ?? INDOOR;
  const out = { ...base, ...theme };
  for (const key of ["floors", "sky", "fog", "key", "ambient", "cam", "haze", "grade", "pools"]) out[key] = { ...base[key], ...(theme[key] ?? {}) };
  out.water = theme.water === null ? null : { ...base.water, ...(theme.water ?? {}) };
  out.patches = theme.patches ?? base.patches;
  return out;
}

/**
 * The open air at each part of the resort day, by world-cycle phase id. A
 * room's own theme is its neon dusk; the other hours pull it toward these by
 * `mix`, so every place keeps some of its own colour. The sun comes up low in
 * the east, stands high at midday and leaves the moon in its place. The pools
 * are sunny by nature, so `sunset` rooms are pulled toward a dusk as well.
 * `up` is how high the sun's disc stands, so that it rises and sets rather than fading in place.
 * `key.dir` is on the disc's side of the sky, or the moon's, so shadows fall away from it.
 * `outside` lights the city beyond a window, and `shaft` is what comes in through the glass: colour, amount.
 */
const HOURS = {
  0: {
    mix: 0.88, lamps: 0.5, glow: 0.8, shine: 1.1, bloom: 1.3, windows: 0.3, sky: { top: 0x5c8ade, mid: 0xffb49a, low: 0xffdc9c, stars: 0, cloud: 0xffd2c4, clouds: 0.7, sun: 0xffc27a, up: 0.12 }, ground: 0x6a5a64, fog: 0xe2b0ac,
    key: { color: 0xffbe80, intensity: 3.6, dir: [0.82, 0.5, 0.5] }, ambient: { sky: 0xb0c4ff, ground: 0xb08468, intensity: 1.25 },
    outside: [0xf0b8a0, 0.9], shaft: [0xffb878, 0.8],
  },
  1: {
    mix: 0.96, lamps: 0.12, glow: 0.42, shine: 1.1, bloom: 3, windows: 0, sky: { top: 0x1f6fd6, mid: 0x7cc0f2, low: 0xd4ecfa, stars: 0, cloud: 0xffffff, clouds: 0.8, sun: 0x000000, up: 0.32 }, ground: 0x9a8a74, fog: 0xb4d8ee,
    key: { color: 0xfff0d0, intensity: 3.3, dir: [-0.5, 1, 0.5] }, ambient: { sky: 0xc4e0ff, ground: 0xb89a78, intensity: 1.6 },
    outside: [0xfff4e4, 1], shaft: [0xffdfa4, 0.95],
  },
  2: {
    mix: 0.85, lamps: 1.1, glow: 1, shine: 0.8, windows: 0.85, sky: { top: 0x26387e, mid: 0xee8674, low: 0xffb070, stars: 0.4, cloud: 0xffa890, clouds: 0.5, sun: 0xff9a5a, up: 0.12 }, ground: 0x4a3440, fog: 0xbc7078,
    key: { color: 0xff9258, intensity: 1.9, dir: [-0.85, 0.5, 0.4] }, ambient: { sky: 0x8f96f0, ground: 0x8a5450, intensity: 0.95 },
    outside: [0x9a5a80, 0.6], shaft: [0xff9a58, 0.8],
  },
  3: {
    mix: 0.85, lamps: 1.25, glow: 1.05, shine: 0.45, windows: 1, sky: { top: 0x040716, mid: 0x12133a, low: 0x3c1c4c, stars: 1, cloud: 0x3a3266, clouds: 0.3, sun: 0x000000, up: -0.08 }, ground: 0x0e0a16, fog: 0x1a1230,
    key: { color: 0x8ea2ff, intensity: 0.7, dir: [0.5, 1, 0.4] }, ambient: { sky: 0x4c58c0, ground: 0x241a34, intensity: 0.6 },
    outside: [0x4a50a0, 0.3], shaft: [0x9cb0ff, 0.34],
  },
};

const DUSK = 2;

/** Brightness above which light spills; sunlit stone must stay under it. */
const BLOOM = 0.92;

const mixHex = (a, b, k) => [16, 8, 0].reduce((out, shift) => {
  const from = (a >> shift) & 255;
  return out | (Math.round(from + (((b >> shift) & 255) - from) * k) << shift);
}, 0);

/** The sky every window in the resort looks out on. */
const BOULEVARD = OUTDOOR;

/**
 * An indoor room with a window. Its own theme is its neon dusk; `view` 0..1 is how much of the
 * other hours gets in, from a bar with its back to the glass to a white hall full of arches.
 */
function lightInside(theme, phase, now) {
  const { view, key, ambient } = theme;
  const hour = HOURS[phase] ?? HOURS[DUSK];
  const home = HOURS[DUSK];
  const beyond = lightAt(BOULEVARD, phase);
  const num = (a, b) => a + (b - a) * view;
  const tint = hour === home ? 0 : view * 0.5;
  return {
    ...now,
    sky: beyond.sky, windows: hour.windows, outside: hour.outside, shaft: hour.shaft,
    key: { ...key, color: mixHex(key.color, hour.key.color, tint), intensity: key.intensity * num(1, hour.key.intensity / home.key.intensity) },
    ambient: {
      sky: mixHex(ambient.sky, hour.ambient.sky, tint), ground: mixHex(ambient.ground, hour.ambient.ground, tint),
      intensity: ambient.intensity * num(1, hour.ambient.intensity / home.ambient.intensity),
    },
    shade: theme.windows * num(1, hour === home ? 1 : hour.windows), bloom: num(BLOOM, Math.min(hour.bloom ?? BLOOM, 1.4)),
  };
}

/**
 * How a room is lit at one part of the day. Indoors it changes only where there is a window (`view`),
 * and a theme with `hours: false` (the moonlight rave, the tinted bridge) is always at its own hour.
 */
export function lightAt(theme, phase) {
  const { sky, fog, key, ambient, ground, lamps } = theme;
  const now = { backdrop: sky.low, sky: { stars: 0, clouds: 0, cloud: 0, sun: 0, up: 0.12, from: key.dir, ...sky, moon: sky.moon ?? ((sky.stars ?? 0) >= 1 ? 1 : 0) }, windows: theme.windows, fog: fog.color, key, ambient, ground, lamps, glow: 1, shine: theme.reflections, bloom: BLOOM, shade: theme.windows };
  if (theme.view) return lightInside(theme, phase, now);
  const hour = theme.outdoor && theme.hours !== false && (phase !== DUSK || theme.sunset) ? HOURS[phase] : null;
  if (!hour) return now;
  const k = hour.mix;
  const num = (a, b) => a + (b - a) * k;
  const low = mixHex(sky.low, hour.sky.low, k);
  return {
    backdrop: low,
    sky: {
      top: mixHex(sky.top, hour.sky.top, k), mid: mixHex(sky.mid, hour.sky.mid, k), low,
      stars: num(sky.stars ?? 0, hour.sky.stars), moon: hour.sky.stars >= 1 ? 1 : 0, clouds: hour.sky.clouds, cloud: hour.sky.cloud, sun: hour.sky.sun, up: hour.sky.up, from: hour.key.dir,
    },
    windows: hour.windows, shade: hour.windows,
    fog: mixHex(fog.color, hour.fog, k),
    key: { ...key, color: mixHex(key.color, hour.key.color, k), intensity: num(key.intensity, hour.key.intensity), dir: hour.key.dir },
    ambient: {
      sky: mixHex(ambient.sky, hour.ambient.sky, k), ground: mixHex(ambient.ground, hour.ambient.ground, k),
      intensity: num(ambient.intensity, hour.ambient.intensity),
    },
    ground: mixHex(ground, hour.ground, k),
    lamps: lamps * hour.lamps, glow: hour.glow, shine: theme.reflections * hour.shine, bloom: hour.bloom ?? BLOOM,
  };
}
