/**
 * Lighting and finish presets for the resort's rooms, as plain data: a room's
 * dressing names a `base` and overrides whatever makes it itself. Below them, how the hour changes each (RoomLight).
 */
import { Color } from "../../../vendor/three.bundle.js";
import { PHASE_CLOCK, hourAt, newHour } from "../../../js/gfx/vegas/hours.js";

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
  ambient: { sky: 0x94a6d4, ground: 0x7a5446, intensity: 1.15 },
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
 * How a room is lit at moments of the resort day (0 to 1, see js/world-cycle.js). Between two of them everything blends, so the light
 * never stands still and never jumps. Sky, stars, sun, moon, lit windows and neon come from js/gfx/vegas/hours.js, which the town outside is
 * lit by as well; this holds what only a room has. The moments at 0.12, 0.375, 0.62 and 0.87 are the four named hours.
 *
 * A room's own theme is its neon dusk: `own` is how much of that comes back at dusk, and at other times the room is pulled toward
 * the hour by `mix`, so every place keeps some of its own colour. The pools are sunny by nature, so `sunset` rooms never go back.
 * `key` is the sun, its afterglow or the moon, and `ambient` the sky: colour(s), strength. `lamps` and `shine` multiply the room's own.
 * Nights are a near-neutral deep blue: the town behind is lit by warm lamps under a black sky, and a violet set in front of it looks cut out.
 * `outside` lights the city beyond a window, and `shaft` is what comes in through the glass: colour, amount.
 */
const DAY = [
  [0, { mix: 0.86, own: 0, lamps: 1.1, shine: 0.55, ground: 0x241c2c, fog: 0x3e3a50, key: [0xe0909a, 0.7], ambient: [0x6a7cb0, 0x4a3c3e, 0.76], outside: [0x5a5490, 0.4], shaft: [0xa89cd8, 0.36] }],
  [0.045, { mix: 0.87, own: 0, lamps: 0.9, shine: 0.8, ground: 0x453a48, fog: 0xa88098, key: [0xff9a80, 1.5], ambient: [0x94a4d2, 0x8a6660, 0.98], outside: [0xb08098, 0.6], shaft: [0xf0a08c, 0.5] }],
  [0.075, { mix: 0.88, own: 0, lamps: 0.72, shine: 0.95, ground: 0x5a4c58, fog: 0xd0a0a8, key: [0xffa468, 2.5], ambient: [0xa2b2f6, 0xa07864, 1.1], outside: [0xe0a090, 0.78], shaft: [0xffa468, 0.7] }],
  [0.12, { mix: 0.88, own: 0, lamps: 0.5, shine: 1.1, ground: 0x6a5a64, fog: 0xe2b0ac, key: [0xffbe80, 3.6], ambient: [0xb0c4ff, 0xb08468, 1.25], outside: [0xf0b8a0, 0.9], shaft: [0xffb878, 0.8] }],
  [0.19, { mix: 0.92, own: 0, lamps: 0.24, shine: 1.1, ground: 0x867868, fog: 0xc8c8d0, key: [0xffdeac, 3.55], ambient: [0xb8d2ff, 0xb68f70, 1.45], outside: [0xfadcc4, 0.96], shaft: [0xffcc90, 0.9] }],
  [0.27, { mix: 0.96, own: 0, lamps: 0.12, shine: 1.1, ground: 0x9a8a74, fog: 0xb4d8ee, key: [0xfff0d0, 3.35], ambient: [0xc4e0ff, 0xb89a78, 1.6], outside: [0xfff4e4, 1], shaft: [0xffdfa4, 0.95] }],
  [0.44, { mix: 0.96, own: 0, lamps: 0.12, shine: 1.1, ground: 0x9a8a74, fog: 0xb4d8ee, key: [0xfff0d0, 3.25], ambient: [0xc4e0ff, 0xb89a78, 1.6], outside: [0xfff4e4, 1], shaft: [0xffdfa4, 0.95] }],
  [0.51, { mix: 0.93, own: 0.05, lamps: 0.22, shine: 1.05, ground: 0x8a7462, fog: 0xccc0c4, key: [0xffd6a0, 3.3], ambient: [0xb4ccff, 0xb08c6c, 1.42], outside: [0xf4d8c0, 0.95], shaft: [0xffcc8c, 0.92] }],
  [0.56, { mix: 0.88, own: 0.35, lamps: 0.5, shine: 0.98, ground: 0x6a5450, fog: 0xd09c90, key: [0xffaa66, 3.1], ambient: [0xa2b4e0, 0xa07058, 1.18], outside: [0xe0a088, 0.84], shaft: [0xffaa60, 0.9] }],
  [0.588, { mix: 0.86, own: 0.7, lamps: 0.82, shine: 0.9, ground: 0x584248, fog: 0xbc8a7c, key: [0xff9458, 2.6], ambient: [0x98a8d6, 0x946054, 1.06], outside: [0xbc7884, 0.72], shaft: [0xff9e58, 0.86] }],
  [0.62, { mix: 0.85, own: 1, lamps: 1.1, shine: 0.8, ground: 0x44363a, fog: 0xa87a72, key: [0xff9258, 1.9], ambient: [0x8a9acc, 0x86604e, 0.95], outside: [0x9a5a80, 0.6], shaft: [0xff9a58, 0.8] }],
  [0.67, { mix: 0.85, own: 0.6, lamps: 1.2, shine: 0.62, ground: 0x241e26, fog: 0x463a4c, key: [0xd08a70, 1.1], ambient: [0x6678b2, 0x50393a, 0.78], outside: [0x68509a, 0.42], shaft: [0xc890b0, 0.5] }],
  [0.73, { mix: 0.85, own: 0.15, lamps: 1.25, shine: 0.5, ground: 0x131116, fog: 0x1a1c2c, key: [0xaebfea, 0.6], ambient: [0x50649c, 0x362b2c, 0.66], outside: [0x4e52a0, 0.32], shaft: [0x9cb0ff, 0.36] }],
  [0.79, { mix: 0.85, own: 0, lamps: 1.25, shine: 0.45, ground: 0x0d0c11, fog: 0x10131f, key: [0xaebfea, 0.7], ambient: [0x485d94, 0x30282a, 0.6], outside: [0x4a50a0, 0.3], shaft: [0x9cb0ff, 0.34] }],
  [0.95, { mix: 0.85, own: 0, lamps: 1.25, shine: 0.45, ground: 0x0d0c11, fog: 0x11141f, key: [0xaebfea, 0.7], ambient: [0x485d94, 0x30282a, 0.6], outside: [0x4a50a0, 0.3], shaft: [0x9cb0ff, 0.34] }],
];
for (const [, now] of DAY) {
  for (const name of ["ground", "fog"]) now[name] = new Color(now[name]);
  for (const name of ["key", "ambient", "outside", "shaft"]) now[name] = now[name].map((v, i, all) => (i < all.length - 1 ? new Color(v) : v));
}
DAY.push([1, DAY[0][1]]);
const [, DUSK] = DAY.find(([at]) => at === PHASE_CLOCK[2]);

/** Brightness above which light spills; sunlit stone must stay under it. */
const BLOOM = 0.92;
/** How much of a theme's own sky shows at its dusk; the rest is the sky the town stands under. */
const OWN_SKY = 0.16;
/** Clock at which the sun's afterglow has left the walls and the moon takes over, and at which it gives them back; the lamp is out for a moment. */
const MOON = { from: 0.7, to: 0.99, fade: 0.035 };

/** The sky every window in the resort looks out on. */
const BOULEVARD = OUTDOOR.sky;

const SKY_PARTS = ["top", "mid", "low", "cloud", "sun"];
const [ONES, TINTS, PAIRS] = [["mix", "own", "lamps", "shine"], ["ground", "fog"], ["key", "ambient", "outside", "shaft"]];
const mix = (a, b, k) => a + (b - a) * k;
const blend = (out, a, b, k) => { for (let i = 0; i < out.length; i += 1) if (typeof out[i] === "number") out[i] = mix(a[i], b[i], k); else out[i].lerpColors(a[i], b[i], k); };

/**
 * One room's light through the day. `at(clock)` fills in the record and returns it, and makes nothing new.
 * Indoors only a room with a window (`view`) changes, and a theme with `hours: false` (the moonlight rave, the tinted bridge)
 * keeps its own hour whatever the clock says.
 */
export class RoomLight {
  constructor(theme) {
    this.theme = theme;
    /** Whether the clock changes anything in here. */
    this.timed = Boolean(theme.outdoor || theme.view) && theme.hours !== false;
    /** Sun, moon, sky and town, from hours.js. */
    this.hour = newHour();
    /** Whether the key light is the moon's, and no more the sun's or its afterglow. */
    this.moonlit = false;
    const { sky, fog, key, ambient, ground, lamps, windows, reflections } = theme;
    this._own = {
      sky: Object.fromEntries(SKY_PARTS.map((name) => [name, new Color((theme.view ? BOULEVARD : sky)[name] ?? 0)])),
      stars: (theme.view ? BOULEVARD : sky).stars ?? 0, clouds: (theme.view ? BOULEVARD : sky).clouds ?? 0,
      ground: new Color(ground), fog: new Color(fog.color), key: new Color(key.color), up: new Color(ambient.sky), down: new Color(ambient.ground),
    };
    this.now = { mix: 0, own: 0, lamps: 0, shine: 0, ground: new Color(), fog: new Color(), key: [new Color(), 0], ambient: [new Color(), new Color(), 0], outside: [new Color(), 0], shaft: [new Color(), 0] };
    this.sky = { ...Object.fromEntries(SKY_PARTS.map((name) => [name, this._own.sky[name].clone()])), stars: this._own.stars, clouds: this._own.clouds };
    this.backdrop = new Color(sky.low); this.ground = this._own.ground.clone(); this.fog = this._own.fog.clone();
    this.key = { color: this._own.key.clone(), intensity: key.intensity, dir: key.dir, shadow: key.shadow };
    this.ambient = { sky: this._own.up.clone(), ground: this._own.down.clone(), intensity: ambient.intensity };
    this.outside = this.now.outside; this.shaft = this.now.shaft;
    /** Share of lamps and windows that are on outside, the glow of neon, the strength of reflections, the bloom's threshold, and how dark it is for the vignette. */
    this.windows = windows; this.lamps = lamps; this.glow = 1; this.shine = reflections; this.bloom = BLOOM; this.shade = windows;
  }

  /** @param {number} clock 0..1 of the resort day */
  at(clock) {
    const { theme, hour, now, timed, _own: own } = this;
    // A room with an hour of its own is under that hour's stars and town: late night, unless its theme says otherwise.
    hourAt(timed ? clock : theme.clock ?? PHASE_CLOCK[(theme.sky.stars ?? 0) >= 1 ? 3 : 2], hour);
    if (!theme.outdoor && !theme.view) return this;
    const { clock: t } = hour;
    let i = 1; while (DAY[i][0] < t) i += 1;
    const [from, a] = DAY[i - 1]; const [to, b] = DAY[i]; const share = (t - from) / (to - from);
    for (const name of ONES) now[name] = mix(a[name], b[name], share);
    for (const name of TINTS) now[name].lerpColors(a[name], b[name], share);
    for (const name of PAIRS) blend(now[name], a[name], b[name], share);

    this.moonlit = t > MOON.from && t < MOON.to;
    const back = theme.sunset || theme.view ? 0 : now.own;
    // A room that keeps its hour keeps its sky; with the town in it, only as far as the two can stand together.
    const k = timed ? now.mix * (1 - back) : theme.city ? 0.5 : 0; const s = timed ? 1 - (1 - now.mix * (1 - (theme.view ? now.own : back))) * OWN_SKY : k;
    for (const name of SKY_PARTS) this.sky[name].lerpColors(own.sky[name], hour[name], s);
    // Its own sun has set where the true one has.
    if (timed) this.sky.sun.copy(hour.sun);
    this.sky.stars = mix(own.stars, hour.stars, s); this.sky.clouds = mix(own.clouds, hour.clouds, s);
    if (!timed) { this.backdrop.copy(this.sky.low); return this; }
    this.windows = hour.lamps;
    if (theme.view) this._inside(); else this._outside(k, t);
    return this;
  }

  _outside(k, t) {
    const { theme, hour, now, _own: own } = this; const { key, ambient } = theme;
    // Out at the moments the lamp changes sides, so that nobody sees the shadows jump.
    const near = Math.min(1, Math.abs(t - MOON.from) / MOON.fade, Math.abs(t - MOON.to) / MOON.fade, (t + 1 - MOON.to) / MOON.fade); const fade = near * near * (3 - 2 * near);
    this.backdrop.copy(this.sky.low);
    this.ground.lerpColors(own.ground, now.ground, k); this.fog.lerpColors(own.fog, now.fog, k);
    this.key.color.lerpColors(own.key, now.key[0], k); this.key.intensity = mix(key.intensity, now.key[1], k) * fade;
    this.ambient.sky.lerpColors(own.up, now.ambient[0], k); this.ambient.ground.lerpColors(own.down, now.ambient[1], k); this.ambient.intensity = mix(ambient.intensity, now.ambient[2], k);
    this.lamps = theme.lamps * mix(1, now.lamps, k / now.mix); this.glow = hour.neon; this.shine = theme.reflections * mix(1, now.shine, k / now.mix); this.bloom = hour.bloom; this.shade = hour.lamps;
  }

  /** Behind a window: `view` 0..1 is how much of the hour gets in, from a bar with its back to the glass to a white hall full of arches. */
  _inside() {
    const { theme, hour, now, _own: own } = this; const { view, key, ambient } = theme; const away = 1 - now.own;
    const tint = view * 0.5 * away;
    this.key.color.lerpColors(own.key, now.key[0], tint); this.key.intensity = key.intensity * mix(1, now.key[1] / DUSK.key[1], view);
    this.ambient.sky.lerpColors(own.up, now.ambient[0], tint); this.ambient.ground.lerpColors(own.down, now.ambient[1], tint);
    this.ambient.intensity = ambient.intensity * mix(1, now.ambient[2] / DUSK.ambient[2], view);
    this.shade = theme.windows * mix(1, mix(1, hour.lamps, away), view); this.bloom = mix(BLOOM, Math.min(hour.bloom, 1.4), view);
  }
}

/** How a room is lit at one of the four named hours: 0 dawn, 1 midday, 2 neon dusk, 3 late night. */
export function lightAt(theme, phase) {
  const { sky, windows, outside, shaft, key, ambient, backdrop, ground, fog, lamps, glow, shine, bloom, shade } = new RoomLight(theme).at(PHASE_CLOCK[phase] ?? PHASE_CLOCK[2]);
  return { sky, windows, outside, shaft, key, ambient, backdrop, ground, fog, lamps, glow, shine, bloom, shade };
}
