/**
 * The real Las Vegas as it is seen from one place: buildings, mountains, valley floor, street lamps, traffic and aircraft, in their true directions.
 *
 * ── A view for a 3D room ──
 *   import { cityView, settle } from ".../vegas/view.js";
 *   const view = cityView("mandalay_beach", { quality: "medium", camera: 7.4 });
 *   view.group.position.set(15, 7.4, 31);   // the camera's resting place: the point the town is looked at from
 *   scene.add(view.group);
 *   settle(view, { dome, ground });         // sky dome and the room's own plane go behind it, with the same horizon
 *   ...  view.dispose();                    // with the room
 *
 *   place    a key of PLACES (data.js) or any { x, y, ground, eye, bearing }; onBoulevard(y) makes one anywhere along the Strip
 *   options  fov      degrees from side to side that must be covered, 150 by default (photo mode can turn that far); full detail in the middle `core` (80)
 *            quality  "low", "medium", "high", "ultra": about 9,000, 14,000, 26,000 or 42,000 triangles at most (`triangles` sets another number)
 *            camera   height of the room's camera above the room's floor. The floor then lies where it really is, and the valley floor meets it
 *            eye      or metres above the street straight away, instead of the place's own
 *            lens     how large the town is drawn: 1 as the eye sees it, 0.5 half as large each way, as through a wide lens. Proportions stay true
 *            rise     extra height for everything, mountains too (1 = none)
 *            dip      degrees the horizon is lowered, for cameras that look down on their room
 *                     lens, rise and dip have one number each per place, in FRAMES; an option here wins
 *            bearing  another direction for the room's -Z than the place's own
 *            omit     keys (or beginnings that end in *) of buildings and EXTRAS the room models itself, e.g. ["mandalay_porte_cochere", "tram"]
 *            nearest  buildings with a wall nearer than so many metres are left out (default 12), as is the one the place stands in
 *            from     how near the valley floor begins, metres (default 26); `floor: false` leaves it out, `ridges`, `lamps`, `cars`, `planes`, `blocks`, `palms` likewise
 *            roam     [x, y, z] units the camera may stray from its place without finding a gap (default [9, 4, 7]); walls out of sight are not built
 *            scale    units per metre of the caller's world, 1 in the walk
 *   returns  { group, prop, triangles, seen, frame, place, bearing, level(amount), dispose() }
 *            group: three meshes, vegas-ground, vegas-wall, vegas-light, one draw call each; prop: the same for instanceProp; seen: keys of the buildings drawn
 *
 *            level(1) lifts a lowered horizon back to where it belongs, level(0) lowers it again: for photo mode, where the camera looks up and around
 *
 * The group already looks along the room's -Z: only its position is the caller's. Do not turn it, or sun and mirrors go wrong. Its depth is its own (kit.js,
 * DEPTH_VERTEX): everything of the room within 60 units of the camera stands before the town, the sky dome behind it. Materials are shared by all views
 * and live for the session; geometry belongs to the view. No per-frame work: all that moves does so in the shaders on SHARED.uTime, held by uCalm.
 *
 * ── The hour ──  (hours.js, exported here too)
 *   const hour = newHour();  hourAt(clock, hour);  applyHour(hour, view.bearing);     // each frame, or whenever the clock has moved
 *   clock is 0..1 over the resort day (PHASE_CLOCK holds the heart of each named hour). applyHour sets sky, sun, moon, town light, haze and SHARED.uWindows.
 *   In the walk RoomBuilder writes SKY and SHARED.uWindows too, from the four hours of themes.js: applyHour has to come after it, or take its place.
 *   hour.lightAt { azimuth, height } with hour.light and hour.power is the sun (or moon) for the room's own lamp: compass(azimuth, height, bearing) of kit.js.
 *
 * ── A window of an indoor room ──
 *   The walk looks down into its rooms, so a horizon out of doors would stand far above the picture. Windows carry the view as a flat texture instead:
 *   const out = cityWindow("guest_room", { width: 1024, height: 512, fov: 30 });
 *   pane.material.map = out.texture;        // a MeshBasicMaterial; several panes in a row share the texture through their uvs. Linear colour, as other maps
 *   out.draw(renderer, clock);              // whenever you like: it draws anew only once the clock has moved by `every` (0.004, half a minute), else returns
 *                                           // false at once. draw(renderer, clock, time, true) draws in any case, for traffic that moves (a few a second)
 *   out.dispose();
 *   `pane: [left, right, bottom, top]`, tangents from the glass's axis, frames it as upright glass does; pane.js and window.js show the walk's rooms that way.
 *
 * ── A picture for a page without 3D ──
 *   const canvas = cityPicture("guest_room", { width: 960, height: 540, clock: PHASE_CLOCK[2] });
 *   options as above, and fov up and down in degrees (default 34), `up` degrees the camera looks above the level, `bearing`. Always at lens 1 unless told.
 *   It never disturbs what a live room shows. Without WebGL a plainer picture in flat colours comes back, so there is always a canvas.
 */
import {
  ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, EffectComposer, Group, HalfFloatType, Mesh, OutputPass, PerspectiveCamera, RenderPass, Scene,
  ShaderMaterial, Sphere, SphereGeometry, UnrealBloomPass, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer,
} from "../../../vendor/three.bundle.js";
import { HALO_SCALE, SHARED, SKY, SKY_GLSL, hash2 } from "../kit.js";
import { BUILDINGS, PLACES, RIDGES, ridgeAt, ridgesFor } from "./data.js";
import { applyHour, hourAt, newHour, PHASE_CLOCK } from "./hours.js";
import { CITY, CityBuilder, compass, insideOutline, outlineOf } from "./kit.js";
import { EXTRAS_SOUTH, TINTS, drawBuilding } from "./landmarks-south.js";
import { LANDMARKS_NORTH } from "./landmarks-north.js";
import { carpet, drawBlock, groundAt, groundMaterial, hazeAt, lowBlocks, mountains, palms, traffic, valley } from "./ground.js";

export { applyHour, hourAt, newHour, PHASE_CLOCK } from "./hours.js";
export { compass, lightCity, CITY_HOURS } from "./kit.js";

const DEG = 180 / Math.PI;

/**
 * How each room frames the town, against what the bare eye sees there: `lens` size (both ways alike), `rise` extra height, `dip` degrees the horizon is
 * lowered, `from` how near the valley floor begins. One set for the whole view, so directions keep their order and heights their proportions. Places that are not listed are drawn as they are.
 */
export const FRAMES = {
  // The pool's camera has 5 degrees of picture over its horizon, the street's 9: a gold tower 25 degrees high has to be drawn smaller and stand lower.
  mandalay_beach: { lens: 0.42, dip: 8 }, beach_club: { lens: 0.3, dip: 8 }, cabana_row: { lens: 0.42, dip: 8 }, lazy_river: { lens: 0.42, dip: 8 }, rave_stage: { lens: 0.42, dip: 8 },
  strip_sidewalk: { lens: 0.36, dip: 7 }, front_drive: { lens: 0.7, dip: 7 }, strip_luxor: { lens: 0.5, dip: 7 }, strip_excalibur: { lens: 0.55, dip: 7 },
  // The court lies right under the towers.
  excalibur_courtyard: { lens: 0.3, dip: 9 },
  // The road runs right under the bridge's glass deck; the garage looks out over its own parapet.
  sky_bridge: { lens: 0.4, dip: 6, from: 4 }, valet_garage: { lens: 0.45, dip: 7 },
};

/** Most triangles for a view at each quality. The old painted skyline had 13,000. */
const TARGET = { low: 9000, medium: 14000, high: 26000, ultra: 42000 };
/** Lamps in the carpet of the city seen from high up, and how far low blocks reach (metres) and how many there are. */
const RICH = { low: [350, 3000, 60, 0.6], medium: [900, 4500, 140, 1], high: [2200, 6500, 320, 1.6], ultra: [4200, 8000, 560, 2.2] };
/** How far up the Boulevard its palms are drawn, metres. */
const PALMS = { low: 160, medium: 320, high: 520, ultra: 700 };
/** How far off the things that are no buildings are still drawn. */
const EXTRA_REACH = { liberty: 2600, coaster: 4000, mgm_lion: 1500, skyvue: 3500, tram: 2400, welcome_sign: 1700, runways: 8000, aircraft: Infinity };
/** Shapes one can see past or through. */
const THIN = new Set(["spire", "sphinx", "turret", "ballpark", "deco", "eiffel", "balloon", "cupola", "wheel", "campanile", "sphere", "guitar", "dome", "strat", "control"]);

const earth = (d) => (d * d * 0.87) / 12742000;

// ─── What hides what ───────────────────────────────────────────────────────

const BINS = 1440; const DEEP = 5; const BIN = (Math.PI * 2) / BINS;
/** For each direction from one eye, a stair of walls: how far, and how high they reach there. Filled from near to far. */
class Skyline {
  constructor(eye) { this.eye = eye; this.far = new Float32Array(BINS * DEEP); this.top = new Float32Array(BINS * DEEP); this.count = new Uint8Array(BINS); }

  /** A solid thing over `outline` ([x, z] in the picture's axes) with its top at `y`. */
  add(outline, y) {
    const [ex, ey, ez] = this.eye; const n = outline.length; let low = 0; let high = 0; let a0 = 0; const turn = [];
    for (let i = 0; i < n; i += 1) {
      const a = Math.atan2(outline[i][0] - ex, -(outline[i][1] - ez)); if (!i) { a0 = a; turn.push(0); continue; }
      let d = a - a0 - turn[i - 1]; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; turn.push(turn[i - 1] + d); low = Math.min(low, turn[i]); high = Math.max(high, turn[i]);
    }
    if (high - low > Math.PI) return;
    for (let k = Math.ceil((a0 + low) / BIN) + 1; (k + 1) * BIN < a0 + high - BIN; k += 1) {
      const dx = Math.sin((k + 0.5) * BIN); const dz = -Math.cos((k + 0.5) * BIN); let t = Infinity;
      for (let i = 0; i < n; i += 1) {
        const [ax, az] = outline[i]; const [bx, bz] = outline[(i + 1) % n]; const ux = bx - ax; const uz = bz - az; const c = dx * uz - dz * ux; if (Math.abs(c) < 1e-9) continue;
        const s = ((ax - ex) * uz - (az - ez) * ux) / c; const q = ((ax - ex) * dz - (az - ez) * dx) / c; if (q >= -0.001 && q <= 1.001 && s > 0) t = Math.min(t, s);
      }
      if (t === Infinity) continue;
      const b = ((k % BINS) + BINS) % BINS; const at = b * DEEP; const c = this.count[b]; const tan = (y - ey) / t - 0.0015;
      if (c && this.top[at + c - 1] >= tan) continue;
      const slot = Math.min(c, DEEP - 1); this.far[at + slot] = t; this.top[at + slot] = tan; this.count[b] = slot + 1;
    }
  }

  /** Whether everything between bearings a and b (radians), no nearer than `near` and no higher than `tan`, is behind walls. */
  hides(a, b, near, tan) {
    const from = Math.floor(a / BIN); const to = Math.floor(b / BIN);
    for (let k = from; k <= to; k += 1) {
      const bin = ((k % BINS) + BINS) % BINS; const at = bin * DEEP; let hit = false;
      for (let i = this.count[bin] - 1; i >= 0; i -= 1) if (this.top[at + i] >= tan && this.far[at + i] < near) { hit = true; break; }
      if (!hit) return false;
    }
    return true;
  }
}

/** Distance from the origin to the segment a-b on the plan. */
function segment(ax, az, bx, bz) {
  const dx = bx - ax; const dz = bz - az; const l2 = dx * dx + dz * dz; const t = l2 ? Math.min(1, Math.max(0, -(ax * dx + az * dz) / l2)) : 0;
  return Math.hypot(ax + dx * t, az + dz * t);
}

/** Whether a triangle or quad of picture points lies hidden from every eye. */
function hidden(skylines, points) {
  for (const s of skylines) {
    const [ex, ey, ez] = s.eye; let y = -Infinity; let near = Infinity; let far = 0; let a0 = 0; let low = 0; let high = 0;
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i]; const q = points[(i + 1) % points.length]; const x = p[0] - ex; const z = p[2] - ez; const a = Math.atan2(x, -z);
      y = Math.max(y, p[1] - ey); near = Math.min(near, segment(x, z, q[0] - ex, q[2] - ez)); far = Math.max(far, Math.hypot(x, z));
      if (!i) a0 = a; else { let d = a - a0; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; low = Math.min(low, d); high = Math.max(high, d); }
    }
    if (high - low > 2.8 || !s.hides(a0 + low, a0 + high, near - 1, y > 0 ? y / Math.max(near, 0.1) : y / far)) return false;
  }
  return true;
}

// ─── The view ──────────────────────────────────────────────────────────────

const matches = (key, omit) => omit.some((o) => (o.endsWith("*") ? key.startsWith(o.slice(0, -1)) : key === o));

/** How strict a view had to be to keep within its triangles, so that coming back to a room builds it only once. */
const STRICT = new Map();
/** The town from `place`. See the head of this file. */
export function cityView(place, options = {}) {
  const name = typeof place === "string" ? place : options.name ?? ""; const spot = typeof place === "string" ? PLACES[place] : place;
  if (!spot) throw new Error(`vegas: no place called "${place}"`);
  const frame = { lens: 1, rise: 1, dip: 0, ...FRAMES[name], ...Object.fromEntries(["lens", "rise", "dip"].filter((k) => options[k] != null).map((k) => [k, options[k]])) };
  const quality = options.quality ?? "medium"; const goal = options.triangles ?? TARGET[quality] ?? TARGET.medium;
  const spec = { fov: 150, core: 80, omit: [], nearest: 12, from: frame.from ?? 26, roam: [9, 4, 7], scale: 1, floor: true, ridges: true, lamps: true, cars: true, planes: true, blocks: true, palms: true, ...options, quality, goal, ...frame, bearing: options.bearing ?? spot.bearing, eye: options.eye ?? (options.camera == null ? spot.eye : Math.max(0, spot.eye - 2) + options.camera) };
  // Detail first by angular size; if that comes out too dear, everything steps down together.
  const known = [spot.x, spot.y, spec.bearing, spec.eye, spec.fov, spec.lens, goal, quality].join(); let strict = STRICT.get(known) ?? 1; let made = compose(spot, spec, strict);
  for (let i = 0; i < 7 && made.p.triangles + made.floorCost > goal; i += 1) { strict *= Math.min(2.2, 1.1 * Math.sqrt((made.p.triangles + made.floorCost) / goal)); made = compose(spot, spec, strict); }
  STRICT.set(known, strict); const { p, floor, seen } = made; const prop = p.finish();
  for (const b of prop.buckets) b.geometry.boundingSphere = new Sphere(new Vector3(), 1e6);
  if (floor) prop.buckets.unshift(floor);
  const group = new Group(); group.name = `vegas:${name || "view"}`;
  for (const { geometry, material } of prop.buckets) {
    const m = new Mesh(geometry, material); m.name = material.name; m.frustumCulled = false; m.userData.owned = false; if (material.transparent) m.renderOrder = 4; group.add(m);
  }
  const triangles = prop.buckets.reduce((s, b) => s + b.geometry.index.count / 3, 0);
  return {
    group, prop, triangles, seen, frame, place: spot, bearing: spec.bearing,
    level(amount) { const { dome } = group.userData; group.rotation.x = (amount * frame.dip) / DEG; if (dome) dome.rotation.x = (-(1 - amount) * frame.dip) / DEG; },
    dispose() { group.removeFromParent(); for (const { geometry } of prop.buckets) geometry.dispose(); },
  };
}

function compose(spot, spec, strict) {
  const { lens, rise, dip, scale, bearing, roam, quality } = spec; const eye = [spot.x, spot.y, spot.ground + spec.eye]; const [lampCount, blockReach, blockCount, busy] = RICH[quality] ?? RICH.medium;
  const cb = Math.cos(bearing / DEG); const sb = Math.sin(bearing / DEG); const cd = Math.cos(dip / DEG); const sd = Math.sin(dip / DEG); const half = spec.fov / 2 / DEG;
  // From compass metres about the eye (x east, y up, z south) to the picture: right, up, and back, stretched by the lens.
  const right = (x, z) => x * cb + z * sb; const back = (x, z) => (-x * sb + z * cb) / lens;
  const toPicture = (x, y, z) => [right(x, z), (y - earth(Math.hypot(x, z))) * rise, back(x, z)];
  const inField = (x, y, r) => { const dx = x - eye[0]; const dz = eye[1] - y; const px = right(dx, dz); const pz = back(dx, dz); const d = Math.hypot(px, pz); return d < r * 1.5 || Math.abs(Math.atan2(px, -pz)) < half + 0.05 + Math.atan(r / d); };
  const skylines = (roam.some(Boolean) ? [[0, 0, 0], [-roam[0], 0, 0], [roam[0], 0, 0], [0, roam[1], -roam[2]], [0, -roam[1] * 0.5, -roam[2]], [0, roam[1], roam[2]]] : [[0, 0, 0]]).map((e) => new Skyline(e));
  const stray = Math.hypot(...roam);

  const p = new CityBuilder("vegas"); const seen = []; const out = { solid: fresh(p.solid), lamps: fresh(p.lamps) };
  const final = ([x, y, z]) => [x * scale, (y * cd + z * sd) * scale, (z * cd - y * sd) * scale];

  /**
   * Moves what the builder holds into the finished arrays: turned into the room, without the far sides of things or what stands behind nearer walls.
   * `back` shoves it a little away from the eye, which nobody can see, so that the walls a podium shares with its tower do not flicker.
   */
  const take = (base = null, { all = false, back: shove = 1 } = {}) => {
    const { solid: s, lamps: l } = p; const o = out.solid; const n = s.position.length / 3; const pts = new Array(n); const to = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i += 1) {
      let y = s.position[i * 3 + 1]; if (base != null && Math.abs(y - base) < 0.7) y -= 5;
      pts[i] = toPicture(s.position[i * 3] * shove, y * shove, s.position[i * 3 + 2] * shove);
    }
    for (let i = 0; i < s.index.length; i += 3) {
      const tri = [s.index[i], s.index[i + 1], s.index[i + 2]]; const [a, b, c] = tri.map((k) => pts[k]);
      if (!all) {
        if (s.closed[tri[0]]) {
          // The mean of the three normals, against the way to the eye, both in compass axes.
          let nx = 0; let ny = 0; let nz = 0; let x = 0; let y = 0; let z = 0; for (const k of tri) { nx += s.normal[k * 4]; ny += s.normal[k * 4 + 1]; nz += s.normal[k * 4 + 2]; x += s.position[k * 3]; y += s.position[k * 3 + 1]; z += s.position[k * 3 + 2]; }
          const away = Math.hypot(x, y, z) || 1; if ((nx * x + ny * y + nz * z) / away / (Math.hypot(nx, ny, nz) || 1) > Math.min(0.7, 0.12 + (stray * 3) / away)) continue;
        }
        if (Math.min(a[2], b[2], c[2]) > 0 && half < 1.4) continue;
        if (hidden(skylines, [a, b, c])) continue;
      }
      for (const k of tri) {
        if (to[k] < 0) {
          to[k] = o.position.length / 3; o.position.push(...final(pts[k]));
          const x = s.normal[k * 4]; const z = s.normal[k * 4 + 2]; o.normal.push(Math.round(x * cb + z * sb), s.normal[k * 4 + 1], Math.round(-x * sb + z * cb), 0);
          for (const [part, size] of [["paint", 4], ["lampCol", 4], ["floodCol", 4], ["cell", 3], ["skin", 4]]) for (let q = 0; q < size; q += 1) o[part].push(s[part][k * size + q]);
        }
        o.index.push(to[k]);
      }
    }
    const r = out.lamps;
    for (let i = 0; i < l.position.length / 3; i += 4) {
      const at = toPicture(l.position[i * 3], l.position[i * 3 + 1], l.position[i * 3 + 2]); const end = toPicture(l.to[i * 3], l.to[i * 3 + 1], l.to[i * 3 + 2]); const kind = l.mode[i * 4];
      if (!all && kind < 0.5 && (Math.abs(Math.atan2(at[0], -at[2])) > half + 0.12 || hidden(skylines, [at]))) continue;
      if (!all && kind > 1.5 && hidden(skylines, [at, end])) continue;
      const first = r.position.length / 3; const f = final(at); const e = final(end);
      for (let k = i; k < i + 4; k += 1) { r.position.push(...f); r.to.push(...e); r.tint.push(l.tint[k * 3], l.tint[k * 3 + 1], l.tint[k * 3 + 2]); r.mode.push(l.mode[k * 4], l.mode[k * 4 + 1], l.mode[k * 4 + 2], l.mode[k * 4 + 3]); r.span.push(l.span[k * 4], l.span[k * 4 + 1], l.span[k * 4 + 2] * scale, kind > 0.5 && kind < 1.5 ? l.span[k * 4 + 3] * scale : l.span[k * 4 + 3]); }
      r.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    for (const part of [s, l]) for (const list of Object.values(part)) list.length = 0;
  };

  // Mountains first: nothing hides behind them, and only what is wholly behind walls could be saved.
  if (spec.ridges) { const middle = bearing; const span = Math.min(180, Math.atan2(Math.sin(half), Math.cos(half) * lens) * DEG + 4); mountains(p, ridgesFor(spot), spec.eye, [middle, span], quality === "low" ? 2 : quality === "medium" ? 1 : 0.5); take(null, { all: true }); }

  // Buildings from near to far, so that each is tried against all that stand before it.
  const rows = [];
  for (const b of BUILDINGS) {
    if (matches(b.key, spec.omit)) continue;
    const line = outlineOf(b).map(([x, y]) => [b.x + x - eye[0], b.y + y - eye[1]]); if (insideOutline(line, 0, 0)) continue;
    let near = Infinity; for (let i = 0; i < line.length; i += 1) { const q = line[(i + 1) % line.length]; near = Math.min(near, segment(line[i][0], line[i][1], q[0], q[1])); }
    if (near < spec.nearest) continue;
    rows.push({ b, line, near, far: Math.hypot(b.x - eye[0], b.y - eye[1]) });
  }
  rows.sort((m, n) => m.near - n.near);
  for (const { b, line, near, far } of rows) {
    const flat = line.map(([x, y]) => [right(x, -y), back(x, -y)]); let low = Infinity; let high = -Infinity; let away = Infinity; let ahead = false; let first = null;
    for (const [x, z] of flat) { let a = Math.atan2(x, -z); if (first == null) first = a; if (a - first > Math.PI) a -= Math.PI * 2; else if (first - a > Math.PI) a += Math.PI * 2; low = Math.min(low, a); high = Math.max(high, a); away = Math.min(away, Math.hypot(x, z)); if (Math.abs(a) < half + 0.04) ahead = true; }
    if (!ahead && !(low < -half && high > half) && !(low < 0 && high > 0 && high - low < Math.PI && flat.some(([, z]) => z < 0))) continue;
    const foot = b.ground - eye[2] - earth(far); const top = (foot + Math.max(b.mast ?? 0, b.height)) * rise; const tall = (Math.atan2(top, away) - Math.atan2(foot * rise, away)) * DEG; const wide = (high - low) * DEG;
    // What is out toward the edge of the field, which the walk's own camera hardly sees, counts for less.
    const aside = Math.max(0, Math.min(Math.abs(low), Math.abs(high)) * DEG * (low * high < 0 ? 0 : 1) - spec.core / 2) / 30; const size = Math.max(tall, Math.min(wide, tall * 3) * 0.5) / strict / (1 + aside);
    const named = !b.key.startsWith("o_"); if (tall < (named ? 0.12 : 0.22) * strict) continue;
    const reach = [...flat.map(([x, z]) => [x, top, z])]; if (hidden(skylines, reach)) continue;
    const detail = size > 11 ? 2 : size > 2.1 ? 1 : 0;
    // A letter 0.2 of a degree high is about four dots of a laptop's screen.
    p.readable = (away * 0.0036 * strict); const before = out.solid.index.length;
    p.place({ key: b.key, haze: hazeAt(far), at: [b.x - eye[0], b.ground - eye[2], eye[1] - b.y] }, () => drawBuilding(p, b, detail, LANDMARKS_NORTH));
    take(b.base ? null : b.ground - eye[2], { back: b.height < 40 ? 1.004 : 1 }); if (out.solid.index.length > before) seen.push(b.key);
    if (THIN.has(b.shape)) continue;
    // What a building surely hides: its block, a little smaller than it is; of a pyramid five steps inside it.
    const cx = right(b.x - eye[0], eye[1] - b.y); const cz = back(b.x - eye[0], eye[1] - b.y);
    for (const [share, up] of b.shape === "pyramid" ? [[0.88, 0.1], [0.72, 0.26], [0.55, 0.43], [0.37, 0.61], [0.18, 0.8]] : b.shape === "stadium" ? [[0.85, 0.6]] : [[0.96, b.height > 40 ? 0.9 : 0.8]]) {
      const small = flat.map(([x, z]) => [cx + (x - cx) * share, cz + (z - cz) * share]); for (const s of skylines) s.add(small, (foot + (b.base ? 0 : b.height * up)) * rise);
    }
  }
  p.readable = 0;

  for (const [key, extra] of Object.entries(EXTRAS_SOUTH)) {
    if (matches(key, spec.omit) || (key === "aircraft" && !spec.planes)) continue;
    const far = extra.mapped ? 0 : Math.hypot(extra.x - eye[0], extra.y - eye[1]); if (far > EXTRA_REACH[key] / strict || (far && far < spec.nearest) || (far && !inField(extra.x, extra.y, 40))) continue;
    if (key === "tram" && Math.hypot(40 - eye[0], 550 - eye[1]) > EXTRA_REACH.tram) continue; if (key === "runways" && Math.hypot(2000 - eye[0], -1000 - eye[1]) > EXTRA_REACH.runways) continue;
    const size = far ? Math.atan(extra.height / far) * DEG * lens / strict : 0;
    p.place({ key, haze: hazeAt(far || (key === "tram" ? 400 : 2500)), at: [(extra.mapped ? 0 : extra.x) - eye[0], extra.ground - eye[2], eye[1] - (extra.mapped ? 0 : extra.y)] }, () => extra.build(p, extra.mapped ? (spec.eye > 40 || key === "aircraft" || quality !== "low" ? 1 : 0) : size > 9 ? 2 : size > 1.5 ? 1 : 0)); take(null);
  }

  if (spec.palms) { palms(p, eye, inField, Math.max(48, spec.from), (PALMS[quality] ?? PALMS.medium) / strict); take(); }

  if (spec.blocks) {
    let left = Math.round(blockCount / strict);
    for (const q of lowBlocks(eye, inField, blockReach / strict)) {
      if (!left || (q.h / q.distance) * DEG * lens < 0.16) break;
      const before = out.solid.index.length; const h = groundAt(q.x, q.y); const [x, z] = [q.x - eye[0], eye[1] - q.y];
      const r = Math.max(q.w, q.d) / 2; if (hidden(skylines, [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => toPicture(x + i, h + q.h - eye[2], z + j)))) continue;
      p.place({ haze: hazeAt(q.distance), seed: q.seed, at: [x, h - eye[2], z] }, () => drawBlock(p, q)); take(h - eye[2]); if (out.solid.index.length > before) left -= 1;
    }
  }
  if (spec.lamps) { const high = Math.min(1, Math.max(0.12, (spec.eye - 4) / 70)); carpet(p, eye, inField, Math.round((lampCount * high) / strict), 9000); take(); }
  if (spec.cars) { traffic(p, eye, inField, busy / strict); take(); }

  p.solid = { ...out.solid, closed: [] }; p.lamps = out.lamps;
  let floor = null; let floorCost = 0;
  if (spec.floor) {
    const span = Math.min(178, Math.atan2(Math.sin(half), Math.cos(half) * lens) * DEG + 4); const v = valley(spot, eye, [bearing, span], { from: spec.from, step: quality === "low" ? 14 : 9 }); const n = v.away.length;
    const position = new Float32Array(n * 3); const haze = new Float32Array(n);
    for (let i = 0; i < n; i += 1) { position.set(final(toPicture(v.position[i * 3], v.position[i * 3 + 1], v.position[i * 3 + 2])), i * 3); haze[i] = hazeAt(v.away[i]); }
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(position, 3)); geometry.setAttribute("place", new BufferAttribute(new Float32Array(v.place), 2)); geometry.setAttribute("haze", new BufferAttribute(haze, 1));
    geometry.setIndex(v.index); geometry.boundingSphere = new Sphere(new Vector3(), 1e6);
    floor = { material: groundMaterial(), cast: false, receive: false, geometry }; floorCost = v.index.length / 3;
  }
  return { p, floor, floorCost, seen };
}

const fresh = (part) => Object.fromEntries(Object.keys(part).map((k) => [k, []]));

/** Puts the sky dome and the room's own ground plane behind a view, and the dome's horizon level with the town's. Call it when all of them are in place. */
export function settle(view, { dome = null, ground = null } = {}) {
  view.group.userData.dome = dome;
  if (dome) { dome.position.copy(view.group.position); dome.rotation.x = -view.frame.dip / DEG; dome.renderOrder = -10; }
  // The plane would stand before a lowered horizon, so it only paints, and ends where the valley floor has begun. Far lowered, the valley floor takes its place.
  if (ground) { ground.renderOrder = -9; ground.material.depthWrite = false; ground.scale.setScalar(Math.min(1, 34 / (ground.geometry.parameters?.radius ?? 34))); ground.visible = view.frame.dip < 12; }
}

// ─── Pictures ──────────────────────────────────────────────────────────────

let studio = null;
/** A sky of its own for a picture, after the dome of the walk. */
export function skyDome() {
  const dome = new Mesh(new SphereGeometry(200, 32, 18), new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: false, uniforms: SKY,
    vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `${SKY_GLSL} varying vec3 vP; void main() { gl_FragColor = vec4(skyAt(normalize(vP)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false;
  return dome;
}

/** One renderer for all pictures, let go a moment after the last. */
function openStudio() {
  if (studio) { clearTimeout(studio.timer); return studio; }
  try {
    const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    studio = { renderer, dome: skyDome() };
  } catch { return null; }
  return studio;
}
function closeStudio() {
  if (!studio) return;
  studio.timer = setTimeout(() => { studio.dome.geometry.dispose(); studio.dome.material.dispose(); studio.renderer.dispose(); studio.renderer.forceContextLoss(); studio = null; }, 1500);
}

/** Everything an hour writes, so that a picture can put it back. */
const WRITTEN = [...new Set([...Object.values(SKY), ...Object.values(CITY), SHARED.uGlow, HALO_SCALE])];
const kept = [];
/** Into the same records each time: a live picture does this every frame. */
const keep = () => { WRITTEN.forEach((u, i) => { if (typeof u.value === "number") kept[i] = u.value; else if (kept[i]) kept[i].copy(u.value); else kept[i] = u.value.clone(); }); return kept; };
const restore = (old) => WRITTEN.forEach((u, i) => { if (typeof u.value === "number") u.value = old[i]; else u.value.copy(old[i]); });

/**
 * Scene, camera and view for one flat picture; `shoot` draws it with any renderer into whatever target is set.
 * `pane` [left, right, bottom, top] frames it as an upright pane of glass does, in tangents from its axis, in place of `fov` and `up`.
 */
export function still(place, spot, { width, height, fov, up, pane = null, ...options }, dome) {
  const across = 2 * (pane ? Math.atan(Math.max(-pane[0], pane[1])) : Math.atan(Math.tan(fov / 2 / DEG) * (width / height))) * DEG;
  const view = cityView(place, { quality: "high", lens: 1, rise: 1, dip: 0, from: 3, roam: [0, 0, 0], core: 180, ...options, fov: Math.min(178, across + 6) });
  const scene = new Scene(); const camera = new PerspectiveCamera(fov, width / height, 0.1, 600); scene.add(dome, view.group); settle(view, { dome }); if (!pane) camera.lookAt(compass(0, (up ?? fov * 0.2) - view.frame.dip));
  else { const [l, r, b, t] = pane.map((v) => v * 0.1); camera.projectionMatrix.makePerspective(l, r, t, b, 0.1, 600); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
  camera.updateMatrixWorld();
  return {
    view, scene, camera, across,
    /** Sets the hour, draws, and puts back whatever the page itself is showing. */
    shoot(hour, time, draw) {
      const old = keep(); const [at, calm] = [SHARED.uTime.value, SHARED.uCalm.value];
      try { applyHour(hour, view.bearing, { lens: view.frame.lens }); SHARED.uTime.value = time; HALO_SCALE.value = height / 2; draw(); } finally { restore(old); SHARED.uTime.value = at; SHARED.uCalm.value = calm; }
    },
  };
}

/** A picture of the town as a canvas. See the head of this file. `time` is the second of the moving lights it catches. */
export function cityPicture(place, { width = 960, height = 540, clock = PHASE_CLOCK[2], fov = 34, up = fov * 0.2, time = 40, ...options } = {}) {
  const spot = typeof place === "string" ? PLACES[place] : place; const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height; const hour = hourAt(clock);
  const set = openStudio(); if (!set) return sketch(canvas, spot, hour, { across: 2 * Math.atan(Math.tan(fov / 2 / DEG) * (width / height)) * DEG, fov, up, bearing: options.bearing ?? spot.bearing });
  const { renderer, dome } = set; const { view, scene, camera, shoot } = still(place, spot, { width, height, fov, up, ...options }, dome);
  try {
    shoot(hour, time, () => {
      renderer.setPixelRatio(1); renderer.setSize(width, height, false);
      const chain = new EffectComposer(renderer, new WebGLRenderTarget(width, height, { type: HalfFloatType, samples: 4 })); const bloom = new UnrealBloomPass(new Vector2(width, height), 0.42, 0.55, hour.bloom);
      chain.addPass(new RenderPass(scene, camera)); chain.addPass(bloom); chain.addPass(new OutputPass()); chain.render(); bloom.dispose(); chain.dispose();
    });
    canvas.getContext("2d").drawImage(renderer.domElement, 0, 0);
  } finally { scene.remove(dome); view.dispose(); closeStudio(); }
  return canvas;
}

/** The view as a texture for the window panes of a 3D room. See the head of this file. */
export function cityWindow(place, { width = 1024, height = 512, fov = 34, up = fov * 0.12, every = 0.004, samples = 4, ...options } = {}) {
  const spot = typeof place === "string" ? PLACES[place] : place; const dome = skyDome(); const { view, scene, camera, shoot } = still(place, spot, { width, height, fov, up, quality: "medium", ...options }, dome);
  const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples }); const hour = newHour(); let last = -1;
  return {
    texture: target.texture, view, hour,
    draw(renderer, clock, time = SHARED.uTime.value, force = false) {
      if (!force && last >= 0 && Math.abs(clock - last) < every) return false;
      last = clock; const before = renderer.getRenderTarget(); const auto = renderer.autoClear; const shadows = renderer.shadowMap.autoUpdate;
      shoot(hourAt(clock, hour), time, () => { renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(target); renderer.render(scene, camera); });
      renderer.setRenderTarget(before); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shadows;
      return true;
    },
    dispose() { target.dispose(); view.dispose(); dome.geometry.dispose(); dome.material.dispose(); },
  };
}

/** The same view in flat colours, for a browser without WebGL. */
function sketch(canvas, spot, hour, { across, fov, up, bearing }) {
  const ctx = canvas.getContext("2d"); const { width: w, height: h } = canvas; const f = h / 2 / Math.tan(fov / 2 / DEG); const mid = h / 2 + Math.tan(up / DEG) * f; const tone = hour.haze.clone();
  const css = (c, share = 0) => `#${tone.copy(c).lerp(hour.haze, share).getHexString()}`; const X = (a) => w / 2 + Math.tan(Math.min(1.5, Math.max(-1.5, a))) * f; const off = (a) => (((a - bearing + 540) % 360) - 180) / DEG;
  const sky = ctx.createLinearGradient(0, 0, 0, mid); sky.addColorStop(0, css(hour.top)); sky.addColorStop(0.6, css(hour.mid)); sky.addColorStop(1, css(hour.low)); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const stand = ridgesFor(spot); const eye = [spot.x, spot.y, spot.ground + spot.eye]; const day = hour.power * 0.5 + hour.fill * 0.55; const rock = hour.earth.clone().multiplyScalar(0.5 + day * 0.7);
  for (const layer of RIDGES[stand] ? [2, 1, 0] : []) { ctx.fillStyle = css(rock, 0.4 + layer * 0.18); ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 6) { const a = Math.atan((x - w / 2) / f); ctx.lineTo(x, mid - (Math.tan(ridgeAt(stand, layer, bearing + a * DEG, spot.eye) / DEG) * f) / Math.cos(a)); } ctx.lineTo(w, h); ctx.fill(); }
  ctx.fillStyle = css(hour.earth.clone().multiplyScalar(0.3 + day * 0.8), 0.15); ctx.fillRect(0, mid, w, h);
  const wall = hour.earth.clone();
  for (const b of BUILDINGS.map((q) => ({ q, d: Math.hypot(q.x - spot.x, q.y - spot.y) })).sort((m, n) => n.d - m.d)) {
    const { q, d } = b; const line = outlineOf(q).map(([x, y]) => [q.x + x - eye[0], q.y + y - eye[1]]); if (insideOutline(line, 0, 0)) continue;
    const turns = line.map(([x, y]) => off(Math.atan2(x, y) * DEG)); const [a, z] = [Math.min(...turns), Math.max(...turns)]; if (z - a > 2 || z < -across / 1.8 / DEG || a > across / 1.8 / DEG || Math.min(Math.abs(a), Math.abs(z)) > 1.4) continue;
    const near = d * Math.cos((a + z) / 2); const y0 = mid - ((q.ground - eye[2]) / near) * f; const y1 = mid - ((q.ground + q.height - eye[2]) / near) * f; const [x0, x1] = [X(a), X(z)];
    wall.set(TINTS[q.skin] ?? 0xc8b698).multiplyScalar(0.12 + day * 0.75); ctx.fillStyle = css(wall, hazeAt(d) * 0.8);
    if (q.shape === "pyramid") { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo((x0 + x1) / 2, y1); ctx.lineTo(x1, y0); ctx.fill(); }
    else if (q.shape === "sphere" || q.shape === "wheel") { ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y0 - y1) / 2, 0, 0, 7); if (q.shape === "sphere") ctx.fill(); else { ctx.lineWidth = Math.max(1, (x1 - x0) * 0.05); ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); } }
    else if (q.shape === "strat" || q.shape === "eiffel" || q.shape === "spire") { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo((x0 + x1) / 2, y1); ctx.lineTo(x1, y0); ctx.fill(); }
    else ctx.fillRect(x0, y1, x1 - x0, y0 - y1);
    const step = Math.max(3, (3.6 / near) * f); if (hour.lamps > 0.05 && y0 - y1 > 8) for (let y = y1 + step; y < y0 - step; y += step) for (let x = x0 + step * 0.6; x < x1 - step * 0.8; x += step * 1.2) { const r = hash2(Math.round(x), Math.round(y), 3); if (r < 0.3 * hour.lamps && q.shape !== "pyramid") { ctx.fillStyle = `rgba(255,${200 + Math.round(r * 90)},140,${0.45 + r})`; ctx.fillRect(x, y, step * 0.6, step * 0.5); } }
  }
  return canvas;
}
