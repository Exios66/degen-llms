/**
 * Turns one map record plus its room dressing into a lit three.js scene.
 *
 * The map still owns the plan (floors, walls, doors, signs). `rooms/*.js` owns
 * the furniture. Nothing here decides gameplay: collision comes from MapLoader,
 * which reads the same dressing.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, Fog,
  HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight,
  Scene, ShaderMaterial, SphereGeometry, Vector3,
} from "../../../vendor/three.bundle.js";
import {
  OVERHEAD, PAL, SHARED, SKY, SKY_GLSL, canvasTexture, finishMaterial, getProp, hasProp, haloCloud, instanceProp, signMesh,
} from "../../../js/gfx/kit.js";
import {
  TILE_FLOORS, floorMaterial, floorPeriod, floorShines, upperMaterial, wallCap, wallMaterial, washMaterial, waterMaterial,
} from "../../../js/gfx/surfaces.js";
import { airCloud } from "../../../js/gfx/air.js";
import { Sea, Splashes, SurfPool, seaMaths } from "../../../js/gfx/surf.js";
import { NO_MIRROR } from "../../../js/gfx/post.js";
import { TILE } from "../systems/MapTiles.js";
import { outlook } from "./Outlook.js";
import { PLACES } from "../../../js/gfx/vegas/data.js";
import { PHASE_CLOCK, applyHour, compass } from "../../../js/gfx/vegas/hours.js";
import { cityGlass } from "../../../js/gfx/vegas/window.js";
import { RoomLight, resolveTheme } from "./themes.js";
import "../../../js/gfx/props/index.js";

const N = 30;
const TILE_NAME = Object.fromEntries(Object.entries(TILE).map(([name, id]) => [id, name]));
const SOUTH_WALL = 0.36;
/** How far north of a wall must be solid before it can rise past the cove without hiding a room. */
const TALL_CLEARANCE = 8;
const WATER_Y = -0.1;
const BASIN_Y = -0.42;
/** How far the corners darken; far less in full sun. */
const VIGNETTE = 0.3;

/** The resort day moves on in steps of a quarter of a second: shorter than anyone can see, longer than a frame. */
const TICK = 0.25 / 7200;
/** How much further the shorter way round leads from one time of day to another, -0.5 to 0.5. From dawn to dusk is just half a day, and goes over noon, not back through the night. */
export const ahead = (from, to) => 0.5 - ((from - to + 1.5) % 1);
/**
 * How high the lamp hangs for a sun or moon at `height` degrees. A December sun would throw shadows across the whole room,
 * so it stands higher here, at noon as at sunset; its side of the sky is the true one.
 */
const lampHeight = (height) => 24 + 46 * (1 - Math.exp(-Math.max(0, height) / 28));
const UP = new Vector3(0, 1, 0);
/** The box round the guest that the sun's shadow map covers, in tiles. */
const SHADOW = [30, 26];
const seat = new Vector3(); const right = new Vector3(); const above = new Vector3();

/** Put a colour and an amount in a shader's vector: the amount brightens the colour if `w` is given, or goes there itself. */
function paint4(out, [color, amount], w = null) {
  return w === null ? out.set(color.r, color.g, color.b, amount) : out.set(color.r * amount, color.g * amount, color.b * amount, w);
}

/** Growable triangle soup with colour, for floors, walls and trims. */
class Soup {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.extra = []; }

  /** Corners anticlockwise seen from the front. `shade` is one value or four. */
  quad(a, b, c, d, normal, uvs, shade = 1, tint = null, extra = null) {
    const base = this.p.length / 3;
    [a, b, c, d].forEach((v, k) => {
      this.p.push(...v); this.n.push(...normal); this.uv.push(...(uvs?.[k] ?? [0, 0]));
      const s = Array.isArray(shade) ? shade[k] : shade;
      this.c.push((tint?.r ?? 1) * s, (tint?.g ?? 1) * s, (tint?.b ?? 1) * s);
      if (extra) this.extra.push(extra[k]);
    });
    // Split along the brighter diagonal so baked corners do not crease.
    const s = Array.isArray(shade) ? shade : [1, 1, 1, 1];
    if (s[0] + s[2] >= s[1] + s[3]) this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else this.i.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
  }

  mesh(material, { cast = false, receive = true, extraName = null } = {}) {
    if (!this.i.length) return null;
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.c), 3));
    if (extraName) g.setAttribute(extraName, new BufferAttribute(new Float32Array(this.extra), 1));
    g.setIndex(this.i);
    const m = new Mesh(g, material);
    m.castShadow = cast; m.receiveShadow = receive;
    m.userData.owned = true;
    return m;
  }
}

/** Add constant finish data so a plain mesh can use the kit's solid material. */
function withSurf(mesh, rough, metal, glow = 0) {
  if (!mesh) return null;
  const n = mesh.geometry.attributes.position.count;
  const surf = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) surf.set([rough, metal, glow], i * 3);
  mesh.geometry.setAttribute("surf", new BufferAttribute(surf, 3));
  return mesh;
}

/** Radius of the smallest thing that casts a shadow on the middle graphics level. */
const SMALL = 0.4;

/**
 * The last material of each shader stays alive after its room, so the next room
 * with water, sky, dust or lamps finds the program compiled.
 */
const retired = new Map();
function retire(material) {
  const last = retired.get(material.fragmentShader);
  if (last !== material) last?.dispose();
  retired.set(material.fragmentShader, material);
}

export class Room {
  /**
   * @param {{ mapId: string, layers: object, def: object, doors: object[], dressing: object, tier: object,
   *           doorLabel?: (mapId: string) => string, clock?: number, phase?: number }} options
   *   `clock` is the time of the resort day, 0 to 1; `phase` stands for the middle of one of its four hours instead
   */
  constructor(options) {
    Object.assign(this, options);
    this.theme = resolveTheme(this.dressing?.theme, this.def?.wing);
    this.clock = this.clock ?? PHASE_CLOCK[this.phase] ?? PHASE_CLOCK[2];
    this.light = new RoomLight(this.theme).at(this.clock);
    this.sunDir = new Vector3(...this.light.key.dir).normalize();
    this.scene = new Scene();
    // Height under which a camera sees what hangs overhead.
    this.scene.userData.ceiling = this.theme.ceiling ?? 0;
    this.lights = [];
    this.halos = [];
    /** Those of lamps on the ceiling, which the walk looks down through. */
    this.overhead = [];
    this.tickers = [];
    this.pool = [];
    this._build();
  }

  /** Put the room together. TracedRoom.js has its own way. */
  _build() {
    this._floors();
    if (!this.theme.outdoor) this._walls(this.theme.wallHeight);
    else this._walls(this.theme.wallHeight ?? 0.5);
    this._water();
    this._doors();
    this._signs();
    this._props();
    this._backdrop();
    this._lighting();
    this.surf?.lamps?.(this.lights);
    const cloud = haloCloud(this.halos);
    if (cloud) { cloud.userData.owned = true; this.scene.add(cloud); }
    const high = haloCloud(this.overhead);
    if (high) { high.userData.owned = true; high.layers.set(OVERHEAD); this.scene.add(high); }
    this._air();
    // Where shadows are rationed, a glass on a table does not get one.
    if (this.tier.every) this.scene.traverse((o) => { if (o.castShadow && !o.isInstancedMesh && o.geometry?.boundingSphere?.radius < SMALL) o.castShadow = false; });
    this.scene.traverse((o) => { if (o !== this.scene && !o.isLight && !o.userData.live) { o.updateMatrixWorld(); } });
  }

  // ─── Plan queries ──────────────────────────────────────────────────────

  tile(x, y) { return x < 0 || y < 0 || x >= N || y >= N ? TILE.WALL : this.layers.ground[y][x]; }
  isWall(x, y) { const t = this.tile(x, y); return t === TILE.WALL || t === TILE.VOID; }
  isWater(x, y) { return this.tile(x, y) === TILE.WATER; }
  isOpen(x, y) { return !this.isWall(x, y); }
  isSolid(x, y) { return x < 0 || y < 0 || x >= N || y >= N || this.layers.collision[y][x] === 1; }

  /** Low when the only open side is north (it would hide the room from us). */
  wallHeightAt(x, y, full) {
    if (this.isOpen(x, y + 1)) return full;
    if (this.isOpen(x, y - 1)) return Math.min(full, SOUTH_WALL);
    // Corners and the outer ring follow the side they belong to.
    for (let d = 1; d < 4; d += 1) {
      if (this.isOpen(x - d, y) || this.isOpen(x + d, y)) return this.isOpen(x, y) ? full : full;
    }
    for (let d = 2; d < 5; d += 1) if (y - d >= 0 && this.isOpen(x, y - d)) return Math.min(full, SOUTH_WALL);
    return y > N - 4 ? Math.min(full, SOUTH_WALL) : full;
  }

  /**
   * Height of a wall cell in the room as built. The north, east and west sides
   * of an indoor room carry on up past the cove, where they can hide nothing.
   */
  wallTop(x, y, full) {
    const h = this.wallHeightAt(x, y, full);
    const { tall } = this.theme;
    if (!tall || h < full || tall <= full) return h;
    for (let d = 1; d <= TALL_CLEARANCE && y - d >= 0; d += 1) if (this.isOpen(x, y - d)) return h;
    return tall;
  }

  floorName(x, y) {
    for (const patch of this.theme.patches) {
      if (x >= patch.x && y >= patch.y && x < patch.x + patch.w && y < patch.y + patch.h) return patch.floor;
    }
    const name = TILE_NAME[this.tile(x, y)];
    return this.theme.floors[name] ?? TILE_FLOORS[name] ?? "lobbyMarble";
  }

  // ─── Floors ────────────────────────────────────────────────────────────

  _floors() {
    const batches = new Map();
    const strips = new Soup();
    const corner = (x, y) => {
      let walls = 0; let solids = 0;
      for (const [cx, cy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
        if (this.isWall(cx, cy)) walls += 1;
        else if (this.isSolid(cx, cy) && !this.isWater(cx, cy)) solids += 1;
      }
      return 1 - Math.min(0.62, walls * 0.2 + solids * 0.09);
    };
    const gold = new Color(this.theme.trim);
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        if (this.isWall(x, y) || this.isWater(x, y)) continue;
        const name = this.floorName(x, y);
        if (!batches.has(name)) batches.set(name, new Soup());
        const per = floorPeriod(name);
        const uv = (u, v) => [u / per, -v / per];
        batches.get(name).quad(
          [x, 0, y + 1], [x + 1, 0, y + 1], [x + 1, 0, y], [x, 0, y], [0, 1, 0],
          [uv(x, y + 1), uv(x + 1, y + 1), uv(x + 1, y), uv(x, y)],
          [corner(x, y + 1), corner(x + 1, y + 1), corner(x + 1, y), corner(x, y)],
        );
        // A thin metal strip wherever two finishes meet, but not where sand simply runs over the edge of a walk.
        if (this.theme.inlay === false) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const nx = x + dx; const ny = y + dy;
          if (this.isWall(nx, ny) || this.isWater(nx, ny) || this.floorName(nx, ny) === name) continue;
          const t = 0.035;
          if (dx) strips.quad([nx - t, 0.012, y + 1], [nx + t, 0.012, y + 1], [nx + t, 0.012, y], [nx - t, 0.012, y], [0, 1, 0], null, 1, gold);
          else strips.quad([x, 0.012, ny + t], [x + 1, 0.012, ny + t], [x + 1, 0.012, ny - t], [x, 0.012, ny - t], [0, 1, 0], null, 1, gold);
        }
      }
    }
    for (const [name, soup] of batches) {
      const floor = soup.mesh(floorMaterial(name));
      floor.layers.set(NO_MIRROR);
      this.scene.add(floor);
      if (floorShines(name)) this.scene.userData.mirror = true;
    }
    const strip = withSurf(strips.mesh(finishMaterial("solid")), 0.3, this.theme.outdoor ? 0 : 1);
    if (strip) { strip.layers.set(NO_MIRROR); this.scene.add(strip); }
  }

  // ─── Walls ─────────────────────────────────────────────────────────────

  _walls(full) {
    const faces = new Soup();
    const upper = new Soup();
    const caps = new Soup();
    const cove = new Soup();
    const wash = new Soup();
    const { outdoor } = this.theme;
    const capColor = new Color(this.theme.cap ?? wallCap(this.theme.wall)).multiplyScalar(outdoor ? 1 : 0.55);
    const trim = new Color(this.theme.trim).multiplyScalar(0.8);
    const light = this.theme.cove == null ? null : new Color(this.theme.cove);
    const coveColor = light?.clone().multiplyScalar(2.1);
    const washColor = light?.clone().multiplyScalar(this.theme.wash ?? 0.34);
    const face = (a, b, normal, h) => {
      const along = normal[2] ? [a[0], b[0]] : [a[1], b[1]];
      const u = (v) => v / 2;
      const v1 = h / Math.max(full, 0.01);
      const rows = [[0, 0.5], [0.14, 0.92], [0.7, 1], [1, 0.72]];
      for (let r = 0; r < 3; r += 1) {
        const [t0, s0] = rows[r]; const [t1, s1] = rows[r + 1];
        faces.quad(
          [a[0], t0 * h, a[1]], [b[0], t0 * h, b[1]], [b[0], t1 * h, b[1]], [a[0], t1 * h, a[1]], normal,
          [[u(along[0]), t0 * v1], [u(along[1]), t0 * v1], [u(along[1]), t1 * v1], [u(along[0]), t1 * v1]], [s0, s0, s1, s1],
        );
      }
    };
    /** A strip standing `o` off the wall between two heights. */
    const band = (soup, a, b, normal, y0, y1, o, tint, extra = null) => {
      const ox = normal[0] * o; const oz = normal[2] * o;
      soup.quad([a[0] + ox, y0, a[1] + oz], [b[0] + ox, y0, b[1] + oz], [b[0] + ox, y1, b[1] + oz], [a[0] + ox, y1, a[1] + oz], normal, null, 1, tint, extra);
    };
    /** Wall above the cove, dim at the foot and dimmer at the crown. */
    const rise = (a, b, normal, y0, y1) => {
      const along = normal[2] ? [a[0], b[0]] : [a[1], b[1]];
      const u = (v) => v / 4; const v = (y) => (y - full) / 3;
      upper.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], normal,
        [[u(along[0]), v(y0)], [u(along[1]), v(y0)], [u(along[1]), v(y1)], [u(along[0]), v(y1)]], [0.95, 0.95, 0.5, 0.5]);
      for (const [lo, hi, out] of [[y1 - 0.16, y1, 0.16], [y1 - 0.3, y1 - 0.2, 0.07]]) band(caps, a, b, normal, lo, hi, out, trim);
    };
    /** Inlaid lines on the top of a thick wall, so a wide one is a panelled roof and not a hole. */
    const coffer = (x, y, h, shade) => {
      const t = 0.03; const m = 0.12;
      for (const [x0, z0, x1, z1] of [[m, m, 1 - m, m + t], [m, 1 - m - t, 1 - m, 1 - m], [m, m, m + t, 1 - m], [1 - m - t, m, 1 - m, 1 - m]]) {
        caps.quad([x + x0, h, y + z1], [x + x1, h, y + z1], [x + x1, h, y + z0], [x + x0, h, y + z0], [0, 1, 0], null, shade, trim);
      }
      caps.quad([x + 0.38, h, y + 0.5], [x + 0.5, h, y + 0.62], [x + 0.62, h, y + 0.5], [x + 0.5, h, y + 0.38], [0, 1, 0], null, shade, trim);
    };
    /** Tiles from a wall cell to the nearest open floor. */
    const depth = (x, y) => {
      for (let d = 1; d < 4; d += 1) {
        for (let k = -d; k <= d; k += 1) if (this._openIn(x + k, y - d) || this._openIn(x + k, y + d) || this._openIn(x - d, y + k) || this._openIn(x + d, y + k)) return d;
      }
      return 4;
    };
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        if (!this.isWall(x, y)) continue;
        const h = this.wallTop(x, y, full);
        // Walls below the floor are the rim of a deck in the air: the open town lies beyond it.
        if (h < 0 && depth(x, y) > 1) continue;
        // The rim of the room is finished; what lies beyond falls away into the dark.
        const away = depth(x, y);
        const shade = outdoor ? 1 : [0, 1, 0.5, 0.3, 0.12][away];
        caps.quad([x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [x, h, y], [0, 1, 0], null, shade, capColor);
        if (!outdoor && away > 1 && away < 4) coffer(x, y, h + 0.006, away === 2 ? 0.34 : 0.2);
        const drop = (nx, ny, a, b, normal) => {
          const other = this.isWall(nx, ny) ? this.wallTop(nx, ny, full) : 0;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N || other >= h) return;
          if (other === 0) face(a, b, normal, Math.min(h, full));
          else if (other < full) caps.quad([a[0], other, a[1]], [b[0], other, b[1]], [b[0], Math.min(h, full), b[1]], [a[0], Math.min(h, full), a[1]], normal, null, 0.7, capColor);
          if (h > full) rise(a, b, normal, Math.max(full, other), h);
          if (!outdoor && other === 0 && h <= SOUTH_WALL) {
            // A brass edge along the wall we look over.
            const o = 0.07;
            caps.quad([a[0], h + 0.004, a[1]], [b[0], h + 0.004, b[1]], [b[0] - normal[0] * o, h + 0.004, b[1] - normal[2] * o], [a[0] - normal[0] * o, h + 0.004, a[1] - normal[2] * o], [0, 1, 0], null, 1, trim);
          }
          if (coveColor && h > 1.5 && other === 0) {
            const at = Math.min(h, full);
            band(cove, a, b, normal, at - 0.1, at - 0.04, 0.04, coveColor);
            band(wash, a, b, normal, Math.max(0, at - 1.9), at - 0.1, 0.02, washColor, [0, 0, 0.8, 0.8]);
            if (h > full) band(wash, a, b, normal, at, Math.min(h - 0.3, at + 2.6), 0.02, washColor, [1.15, 1.15, 0, 0]);
          }
        };
        drop(x, y + 1, [x, y + 1], [x + 1, y + 1], [0, 0, 1]);
        drop(x, y - 1, [x + 1, y], [x, y], [0, 0, -1]);
        drop(x + 1, y, [x + 1, y + 1], [x + 1, y], [1, 0, 0]);
        drop(x - 1, y, [x, y], [x, y + 1], [-1, 0, 0]);
      }
    }
    const add = (mesh) => { if (mesh) this.scene.add(mesh); return mesh; };
    add(faces.mesh(wallMaterial(this.theme.wall), { cast: full > 1 }));
    add(upper.mesh(upperMaterial(this.theme.upper ?? this.theme.wall)));
    add(withSurf(caps.mesh(finishMaterial("wall"), { cast: false }), 0.6, 0));
    add(withSurf(cove.mesh(finishMaterial("wall"), { receive: false }), 1, 0, 1));
    const glow = add(wash.mesh(washMaterial(), { receive: false, extraName: "reach" }));
    if (glow) glow.renderOrder = 1;
  }

  _openIn(x, y) { return x >= 0 && y >= 0 && x < N && y < N && this.isOpen(x, y); }

  // ─── Water ─────────────────────────────────────────────────────────────

  _water() {
    const cells = [];
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (this.isWater(x, y)) cells.push([x, y]);
    if (!cells.length || this.theme.water === null) return;
    const style = this.theme.water;
    const tank = style.tank ?? 0;
    // A pool with a wave machine has a beach instead of a south wall. `surf` stands in the middle of its shore.
    const beach = this.dressing?.props?.find((item) => item.p === "surf");
    this.sea = this.scene.userData.sea = beach ? new Sea({ x: beach.at[0], shore: beach.at[1], surf: true }) : new Sea();
    const top = tank || WATER_Y;
    const surface = new Soup();
    const basin = new Soup();
    const rim = new Soup();
    const glass = new Soup();
    const depth = new Color(style.basin ?? 0x2f9fb0);
    const coping = new Color(style.coping ?? 0xf0e2c4);
    const bank = new Color(0xd9bf8c);
    const shoreAt = (px, py) => {
      let best = 3;
      for (let oy = -2; oy <= 1; oy += 1) {
        for (let ox = -2; ox <= 1; ox += 1) {
          const cx = Math.floor(px) + ox + (Number.isInteger(px) ? 0 : 0); const cy = Math.floor(py) + oy;
          if (this.isWater(cx, cy)) continue;
          const dx = Math.max(cx - px, 0, px - cx - 1); const dy = Math.max(cy - py, 0, py - cy - 1);
          best = Math.min(best, Math.hypot(dx, dy));
        }
      }
      return MathUtils.clamp(1 - best / 1.6, 0, 1);
    };
    for (const [x, y] of cells) {
      for (const [ox, oy] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) {
        const x0 = x + ox; const y0 = y + oy; const x1 = x0 + 0.5; const y1 = y0 + 0.5;
        surface.quad([x0, top, y1], [x1, top, y1], [x1, top, y0], [x0, top, y0], [0, 1, 0], null, 1, null,
          [shoreAt(x0, y1), shoreAt(x1, y1), shoreAt(x1, y0), shoreAt(x0, y0)]);
      }
      const bottom = tank ? 0.02 : BASIN_Y;
      if (!beach) basin.quad([x, bottom, y + 1], [x + 1, bottom, y + 1], [x + 1, bottom, y], [x, bottom, y], [0, 1, 0], null, 0.7, depth);
      const side = (nx, ny, a, b, normal) => {
        if (this.isWater(nx, ny) || (beach && ny === beach.at[1])) return;
        if (tank) {
          const seg = this.isWall(nx, ny) ? null : glass;
          seg?.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], tank + 0.12, b[1]], [a[0], tank + 0.12, a[1]], normal, null, 1, new Color(0x9fe8f0));
          const c = 0.09;
          rim.quad([a[0] - normal[0] * c, tank + 0.14, a[1] - normal[2] * c], [b[0] - normal[0] * c, tank + 0.14, b[1] - normal[2] * c],
            [b[0] + normal[0] * c, tank + 0.14, b[1] + normal[2] * c], [a[0] + normal[0] * c, tank + 0.14, a[1] + normal[2] * c], [0, 1, 0], null, 1, coping);
          return;
        }
        // Basin wall, then a pale coping stone just outside it.
        basin.quad([b[0], BASIN_Y, b[1]], [a[0], BASIN_Y, a[1]], [a[0], 0.03, a[1]], [b[0], 0.03, b[1]],
          normal.map((v) => -v), null, [0.6, 0.6, 1, 1], beach && y >= beach.at[1] - 3 ? bank : depth);
        const w = style.coping === null || this.isWall(nx, ny) ? 0 : 0.2;
        if (w) {
          const o = [a, b].map((v) => [v[0] + normal[0] * w, v[1] + normal[2] * w]);
          rim.quad([a[0], 0.035, a[1]], [o[0][0], 0.035, o[0][1]], [o[1][0], 0.035, o[1][1]], [b[0], 0.035, b[1]], [0, 1, 0], null, 1, coping);
          rim.quad([a[0], 0.035, a[1]], [b[0], 0.035, b[1]], [o[1][0], 0.035, o[1][1]], [o[0][0], 0.035, o[0][1]], [0, 1, 0], null, 1, coping);
        }
      };
      side(x, y + 1, [x, y + 1], [x + 1, y + 1], [0, 0, 1]);
      side(x, y - 1, [x + 1, y], [x, y], [0, 0, -1]);
      side(x + 1, y, [x + 1, y + 1], [x + 1, y], [1, 0, 0]);
      side(x - 1, y, [x, y], [x, y + 1], [-1, 0, 0]);
    }
    if (beach) this._surf(cells, style);
    else {
      const water = surface.mesh(waterMaterial({ ...style, sea: this.sea }), { receive: false, extraName: "shore" });
      water.material.userData.owned = true;
      water.renderOrder = 2;
      water.layers.set(NO_MIRROR);
      this.scene.add(water);
      this.surf = new Splashes(this.sea);
      for (const mesh of this.surf.meshes) { mesh.layers.set(NO_MIRROR); this.scene.add(mesh); }
    }
    this.scene.add(withSurf(basin.mesh(finishMaterial("solid")), 0.5, 0));
    const rimMesh = withSurf(rim.mesh(finishMaterial("solid")), 0.55, tank ? 0.6 : 0);
    if (rimMesh) this.scene.add(rimMesh);
    const glassMesh = glass.mesh(finishMaterial("glass"));
    if (glassMesh) { glassMesh.renderOrder = 3; this.scene.add(glassMesh); }
  }

  /** The wave pool: the sand carried on down under the water, and the moving sea over it. */
  _surf(cells, style) {
    const { sea } = this;
    const bed = new Soup();
    // The same sand as the beach it runs up to.
    const name = this.theme.floors?.SAND ?? "sand"; const per = floorPeriod(name);
    // The ground beyond the room lies half a tile down, so the sand stops short of it; the water is dark by then.
    const at = (x, z) => [x, Math.max(BASIN_Y - 0.06, seaMaths.bedAt(z - sea.shore)), z];
    for (const [x, y] of cells) for (let k = 0; k < 4; k += 1) {
      const z0 = y + k / 4; const z1 = z0 + 0.25;
      const shade = (z) => 0.72 + 0.28 * Math.min(1, Math.exp((z - sea.shore) * 0.9));
      bed.quad(at(x, z1), at(x + 1, z1), at(x + 1, z0), at(x, z0), [0, 1, 0],
        [[x / per, -z1 / per], [(x + 1) / per, -z1 / per], [(x + 1) / per, -z0 / per], [x / per, -z0 / per]], [shade(z1), shade(z1), shade(z0), shade(z0)]);
    }
    const sand = bed.mesh(floorMaterial(name));
    sand.layers.set(NO_MIRROR);
    this.scene.add(sand);
    this.surf = new SurfPool(sea, cells, style, this.tier.surf);
    for (const mesh of this.surf.meshes) { mesh.layers.set(NO_MIRROR); this.scene.add(mesh); }
  }

  // ─── Doors ─────────────────────────────────────────────────────────────

  /** Which way is out: the blocked side of a doorway. */
  doorSide(door) {
    const { x, y } = door;
    for (const [side, dx, dy] of [["n", 0, -1], ["s", 0, 1], ["w", -1, 0], ["e", 1, 0]]) {
      if (this.isWall(x + dx, y + dy)) return side;
    }
    return y < 6 ? "n" : (y > 23 ? "s" : (x < 6 ? "w" : (x > 23 ? "e" : "floor")));
  }

  _doors() {
    this.doorViews = [];
    const seen = new Set();
    for (const door of this.doors) {
      const side = this.doorSide(door);
      const key = `${side}:${door.targetMap}`;
      const color = door.venueGate ? PAL.rose : (door.requiresFlag ? PAL.teal : this.theme.door);
      const cx = door.x + 0.5; const cz = door.y + 0.5;
      const mat = new Mesh(new PlaneGeometry(1.25, 1.25), glowMat(color));
      mat.rotation.x = -Math.PI / 2;
      mat.position.set(cx, 0.03, cz);
      mat.userData.owned = true;
      mat.layers.set(NO_MIRROR);
      this.scene.add(mat);
      this.halos.push({ at: new Vector3(cx, 0.3, cz), color, size: 1.5, alpha: 0.1, flicker: 0 });
      const label = door.label ?? this.doorLabel?.(door.targetMap) ?? "";
      this.doorViews.push({ x: door.x, y: door.y, side, label, door, signed: this.dressing?.signed?.includes(door.targetMap) ?? false, high: this.dressing?.labelAt?.[door.targetMap] ?? null });
      if (seen.has(key) || this.theme.doorFrames === false || door.frame === false) continue;
      seen.add(key);
      const h = this.theme.wallHeight;
      if (side === "n" || side === "w" || side === "e") {
        const rot = { n: 0, w: Math.PI / 2, e: -Math.PI / 2 }[side];
        const at = { n: [cx, door.y], w: [door.x, cz], e: [door.x + 1, cz] }[side];
        if (h >= 2) this._place(getProp(typeof this.theme.doorFrames === "string" ? this.theme.doorFrames : "doorway", { c: color, gate: Boolean(door.venueGate) }), [{ x: at[0], z: at[1], ry: rot }]);
      }
    }
  }

  // ─── Signs ─────────────────────────────────────────────────────────────

  _signs() {
    const signs = this.dressing?.signs ?? [];
    for (const s of signs) {
      const mesh = signMesh(s.text, {
        height: s.h ?? 0.7, style: s.style ?? "caps", color: s.color ?? PAL.goldLight,
        back: s.back ?? null, boost: s.boost ?? 1.5, double: s.double ?? false,
      });
      const [x, y, z] = s.at;
      mesh.position.set(x, y, z);
      mesh.rotation.set(MathUtils.degToRad(s.tilt ?? 0), MathUtils.degToRad(s.r ?? 0), 0);
      if (s.max && mesh.userData.width > s.max) mesh.scale.setScalar(s.max / mesh.userData.width);
      mesh.userData.owned = true;
      this.scene.add(mesh);
      if (s.style === "neon" || s.glow) {
        const w = mesh.userData.width * mesh.scale.x;
        const n = Math.max(1, Math.round(w / 1.2));
        for (let i = 0; i < n; i += 1) {
          const off = ((i + 0.5) / n - 0.5) * w;
          this.halos.push({ at: new Vector3(x + Math.cos(mesh.rotation.y) * off, y, z - Math.sin(mesh.rotation.y) * off + 0.05), color: s.color ?? PAL.goldLight, size: (s.h ?? 0.7) * 2.6, alpha: 0.24, flicker: s.flicker ?? 0 });
        }
        if (s.light !== false) this.lights.push({ at: new Vector3(x + Math.sin(mesh.rotation.y) * 0.8, y, z + Math.cos(mesh.rotation.y) * 0.8), color: s.color ?? PAL.goldLight, intensity: 5, distance: 6 });
      }
    }
  }

  // ─── Furniture ─────────────────────────────────────────────────────────

  _place(prop, places) {
    const built = instanceProp(prop, places);
    this.scene.add(built.group);
    this.lights.push(...built.lights);
    (prop.overhead ? this.overhead : this.halos).push(...built.halos);
    this.tickers.push(...built.tickers);
    return built;
  }

  _props() {
    const batches = new Map();
    const add = (item) => {
      if (!hasProp(item.p)) { console.warn(`room ${this.mapId}: unknown prop "${item.p}"`); return; }
      const key = `${item.p}|${JSON.stringify(item.v ?? null)}|${item.when ?? ""}`;
      if (!batches.has(key)) batches.set(key, { item, places: [] });
      batches.get(key).places.push({
        x: item.at[0], y: item.y ?? 0, z: item.at[1], ry: MathUtils.degToRad(item.r ?? 0), scale: item.s ?? undefined, tint: item.tint,
      });
    };
    for (const item of this.dressing?.props ?? []) add(item);
    for (const item of this._sconces()) add(item);
    /** What only stands here at some hours, with the parts of the day it does. */
    this.passing = [];
    for (const { item, places } of batches.values()) { const { group } = this._place(getProp(item.p, item.v), places); if (item.when) this.passing.push([group, item.when]); }
  }

  /** Wall lights every few tiles along the north wall, clear of doors. */
  _sconces() {
    const { sconce } = this.theme;
    if (!sconce || this.theme.wallHeight < 2) return [];
    const out = [];
    for (let y = 1; y < N - 1; y += 1) {
      let run = 0;
      for (let x = 1; x < N - 1; x += 1) {
        const face = this.isWall(x, y - 1) && this.isOpen(x, y) && !this.isWater(x, y);
        run = face ? run + 1 : 0;
        if (!face || run % 4 !== 2) continue;
        if (this.doors.some((d) => Math.abs(d.x - x) < 2 && Math.abs(d.y - y) < 2)) continue;
        if ((this.dressing?.noSconce ?? []).some((r) => x >= r[0] && x <= r[1] && y >= (r[2] ?? 0) && y <= (r[3] ?? N))) continue;
        out.push({ p: "sconce", v: { c: sconce }, at: [x + 0.5, y], y: this.theme.wallHeight * 0.6 });
      }
    }
    return out;
  }

  // ─── Sky, ground beyond the room, lights ───────────────────────────────

  _backdrop() {
    const { sky, ground, backdrop } = this.light;
    this.scene.background = backdrop.clone();
    // One sky at a time: the dome out of doors and the windows of a room with a view both draw it.
    this.skied = Boolean(this.theme.outdoor || this.theme.view);
    if (this.theme.outdoor) {
      const dome = new Mesh(new SphereGeometry(260, 32, 18), new ShaderMaterial({
        side: BackSide, depthWrite: false, fog: false, uniforms: SKY,
        vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `${SKY_GLSL}
          varying vec3 vP;
          void main() {
            gl_FragColor = vec4(skyAt(normalize(vP)), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }));
      this.dome = dome;
      dome.position.set(15, 0, 15);
      dome.userData.owned = true;
      dome.frustumCulled = false;
      this.scene.add(dome);
    }
    const plane = new Mesh(new CircleGeometry(this.theme.outdoor ? 250 : 60, 40), new MeshBasicMaterial({ color: ground.clone() }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(15, -0.5, 15);
    plane.userData.owned = true;
    plane.layers.set(NO_MIRROR);
    this.scene.add(plane);
    this.ground = plane;
    const { fog } = this.theme;
    this.scene.fog = new Fog(this.light.fog, fog.near, fog.far);
    this.city = outlook(this, this.quality);
    /** The town behind the windows of an indoor room. */
    this.glass = this.theme.glass ? cityGlass(this.theme.glass, this.quality, this.theme.grade) : null;
  }

  /** Dust, petals or embers in the air: `theme.air` is a kind, a record or a list. */
  _air() {
    const share = this.tier.air ?? 1;
    this.air = [this.theme.air ?? []].flat()
      .map((a) => airCloud(typeof a === "string" ? { kind: a } : a, share)).filter(Boolean);
    for (const cloud of this.air) { cloud.layers.set(NO_MIRROR); this.scene.add(cloud); }
  }

  _lighting() {
    const { key } = this.light;
    this.sun = new DirectionalLight();
    if (this.tier.shadows) {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(this.tier.shadows, this.tier.shadows);
      const cam = this.sun.shadow.camera;
      cam.right = SHADOW[0] / 2; cam.left = -cam.right; cam.top = SHADOW[1] / 2; cam.bottom = -cam.top; cam.near = 1; cam.far = 60;
      this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.035;
      this.sun.shadow.radius = 3;
      this.sun.shadow.intensity = key.shadow ?? 0.8;
    }
    this.sun.userData.live = true;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new HemisphereLight();
    this.scene.add(this.hemi);
    this._paint();
    for (let i = 0; i < Math.min(this.tier.lights, Math.max(1, this.lights.length)); i += 1) {
      const lamp = new PointLight(0xffffff, 0, 6, 1.6);
      lamp.userData.live = true;
      this.pool.push({ lamp, source: null, level: 0, tint: new Color() });
      this.scene.add(lamp);
    }
  }

  /** Move the few real lights to the sources nearest the player, fading each. */
  _assignLights(focus, dt) {
    if (!this.lights.length) return;
    this._lightTimer = (this._lightTimer ?? 0) - dt;
    if (this._lightTimer <= 0) {
      this._lightTimer = 0.25;
      this._wanted = this.lights
        .map((l) => ({ l, d: l.at.distanceToSquared(focus) }))
        .sort((a, b) => a.d - b.d).slice(0, this.pool.length).map((e) => e.l);
    }
    const free = this._wanted.filter((l) => !this.pool.some((s) => s.source === l));
    for (const slot of this.pool) {
      const keep = slot.source && this._wanted.includes(slot.source);
      if (!keep && slot.level <= 0.01) {
        const next = free.shift();
        slot.source = next ?? null;
        if (next) { slot.lamp.position.copy(next.at); slot.lamp.color.set(next.color); slot.tint.copy(slot.lamp.color); slot.lamp.distance = next.distance; }
      }
      const goal = slot.source && this._wanted.includes(slot.source) ? 1 : 0;
      slot.level += (goal - slot.level) * Math.min(1, dt * 7);
      if (!goal && slot.level < 0.02) slot.level = 0;
      slot.lamp.intensity = slot.source ? slot.source.intensity * slot.level * this._lamps : 0;
      if (!slot.source?.from) continue;
      // Light through a window: the sky's own, or the city's until the day takes over.
      const { x, y, z, w } = SHARED.uShaft.value; const day = slot.source.from === "sun" ? 1 : 1 - Math.min(1, this._windows);
      slot.lamp.color.setRGB(x, y, z).lerpColors(slot.tint, slot.lamp.color, day);
      slot.lamp.intensity *= 1 + (w - 1) * day;
    }
  }

  // ─── The hour ──────────────────────────────────────────────────────────

  /** The compass bearing this room looks along, from its place on the map. */
  get bearing() { return this.city?.bearing ?? this.theme.bearing ?? PLACES[this.theme.city?.place ?? this.mapId]?.bearing ?? 0; }

  /** Lights everything for the time of day in `this.light`. Runs a few times a second, so it makes nothing new. */
  _paint() {
    const { light, sun, hemi, scene, theme } = this; const { hour, key, ambient, timed } = light;
    sun.color.copy(key.color); sun.intensity = key.intensity;
    hemi.color.copy(ambient.sky); hemi.groundColor.copy(ambient.ground); hemi.intensity = ambient.intensity;
    scene.fog.color.copy(light.fog); scene.background.copy(light.backdrop); this.ground.material.color.copy(light.ground);
    scene.environmentIntensity = light.shine;
    this._lamps = light.lamps; this._glow = light.glow; this._windows = light.windows;
    this.vignette = VIGNETTE * (0.35 + 0.65 * light.shade); this.bloom = light.bloom;
    if (timed && theme.outdoor) {
      const by = light.moonlit ? hour.moonAt : hour.sunAt;
      compass(by.azimuth, lampHeight(by.height), this.bearing, this.sunDir);
    }
    for (const [group, when] of this.passing) group.visible = when.includes(Math.floor(this.clock * 4));
    this.city?.show(hour); this._openAir();
  }

  /** Tells the hour to all that draws the open air (SKY) or lets it in through a window (SHARED.uOutside, uShaft): both are shared, so a room that keeps silent shows the hour of the one before it. */
  _openAir() {
    const { light } = this; const { hour } = light;
    if (this.theme.view) { paint4(SHARED.uOutside.value, light.outside, 1); paint4(SHARED.uShaft.value, light.shaft); }
    else { SHARED.uOutside.value.set(0, 0, 0, 0); SHARED.uShaft.value.set(1, 1, 1, 1); }
    if (!this.skied) return;
    this._sky ??= { lamps: false, lens: this.city?.frame.lens ?? 1 };
    applyHour(hour, this.bearing, this._sky);
  }

  /** Follow the resort's clock (0 to 1), unless someone has chosen the hour; the view calls this every frame. */
  follow(clock) {
    if (this.held || this._turning || Math.abs(ahead(this.clock, clock)) < TICK) return;
    this._show(clock);
  }

  /** Show another time of day, at once or by running the clock there the shorter way round in `seconds`. */
  setClock(clock, seconds = 0) {
    const from = this.clock; const by = ahead(from, clock); let k = 0;
    this._turning = seconds ? (dt) => {
      k = Math.min(1, k + dt / seconds);
      if (k === 1) this._turning = null;
      this._show(k === 1 ? clock : (from + by * k * k * (3 - 2 * k) + 1) % 1);
    } : null;
    if (!seconds) this._show(clock);
  }

  _show(clock) {
    this.clock = clock;
    if (!this.light.timed) return;
    this.light.at(clock); this._paint();
  }

  /** Stay at the heart of one of the four named hours, until `release`. */
  setPhase(phase, seconds) { this.held = true; this.setClock(PHASE_CLOCK[phase] ?? this.clock, seconds); }

  /** Give the hour back to the resort's clock. */
  release(clock = this.clock, seconds = 0) { this.held = false; if (clock !== this.clock) this.setClock(clock, seconds); }

  /**
   * Hang the lamp over the guest. It moves by whole dots of its shadow map, so that the edges of shadows hold still
   * while the guest walks, and the sun itself moves less than a dot at a time.
   */
  _aim(focus) {
    const { sun, sunDir } = this; seat.copy(focus);
    if (sun.castShadow) {
      right.crossVectors(UP, sunDir).normalize(); above.crossVectors(sunDir, right);
      const w = SHADOW[0] / sun.shadow.mapSize.x; const h = SHADOW[1] / sun.shadow.mapSize.y; const x = seat.dot(right); const y = seat.dot(above);
      seat.addScaledVector(right, Math.round(x / w) * w - x).addScaledVector(above, Math.round(y / h) * h - y);
    }
    sun.position.copy(seat).addScaledVector(sunDir, 30);
    sun.target.position.copy(seat);
    sun.target.updateMatrixWorld();
  }

  update(dt, t, focus) {
    this._turning?.(dt);
    SHARED.uGlow.value = this._glow;
    SHARED.uWindows.value = this._windows;
    if (this.skied) SHARED.uSheen.value.copy(SKY.uMid.value);
    const { pools } = this.theme;
    SHARED.uPools.value.set(pools.strength, pools.every, 0.5, 1.5);
    // Edges catch the cove indoors and the sky outside.
    if (this.theme.outdoor) SHARED.uRim.value.copy(this.hemi.color).multiplyScalar(0.3);
    else SHARED.uRim.value.set(this.theme.rim ?? this.theme.cove ?? 0xffd9a8).multiplyScalar(0.42);
    for (const cloud of this.air) cloud.userData.follow.copy(focus);
    this.sea?.update(t, Boolean(SHARED.uCalm.value));
    this.surf?.light(this);
    this.city?.tick(t, dt);
    this._aim(focus);
    for (const tick of this.tickers) tick(t, dt);
    this._assignLights(focus, dt);
  }

  /** Everything solid to look at: not glows, glass, light or people. */
  standing() {
    const list = [];
    this.scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.material.transparent) list.push(o); });
    return list;
  }

  dispose() {
    this.city?.dispose(); this.glass?.dispose();
    this.scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      // Boatmen, riders and boxers: people who belong to the furniture.
      if (o.isSkinnedMesh) o.skeleton.dispose();
      if (!o.userData.owned) return;
      o.geometry?.dispose();
      if (o.material?.isShaderMaterial) retire(o.material);
      else if (o.material?.userData?.owned) o.material.dispose();
    });
    this.sun.shadow?.map?.dispose();
    SHARED.uGlow.value = 1;
    SHARED.uWindows.value = 1;
  }
}

const glowMats = new Map();
/** Soft square glow for doorway mats. */
function glowMat(color) {
  if (glowMats.has(color)) return glowMats.get(color);
  const map = canvasTexture("door-mat", 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, "rgba(255,255,255,0.5)"); g.addColorStop(0.55, "rgba(255,255,255,0.2)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(18, 18, 92, 92, 12); ctx.stroke();
  });
  const mat = new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: AdditiveBlending });
  mat.color.multiplyScalar(0.3);
  glowMats.set(color, mat);
  return mat;
}
