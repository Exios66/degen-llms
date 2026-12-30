/**
 * The 3D picture of the overworld. The scene owns the game state in tile units;
 * this owns the renderer, the room, the figures and the camera.
 */
import { AdditiveBlending, MathUtils, Mesh, MeshBasicMaterial, Plane, PlaneGeometry, Raycaster, Vector2, Vector3 } from "../../../vendor/three.bundle.js";
import { Stage, prefersReducedMotion } from "../../../js/gfx/stage.js";
import { HALO_SCALE, SHARED, canvasTexture, keepTextures, loadKitFonts, setTextureScale } from "../../../js/gfx/kit.js";
import { OLD_ROOMS, Person, peopleQuality } from "../../../js/gfx/people.js";
import { looking } from "./looking.js";
import { afloat, atEdge } from "../../../js/gfx/sea-life.js";
import { NO_MIRROR } from "../../../js/gfx/post.js";
import { FINISHES, PHOTO_LIMITS } from "../data/photo.js";
import { PHASE_CLOCK } from "../../../js/gfx/vegas/hours.js";
import { isTraced, loadRooms, loadRoom } from "../../../js/gfx/traced/room-files.js";
import { ROOM } from "../../../js/gfx/traced/light.js";
import { Room } from "./RoomBuilder.js";
import { TracedRoom } from "./TracedRoom.js";

const GROUND = new Plane(new Vector3(0, 1, 0), 0);
const MIN_TILES_ACROSS = 8.5;
const v = new Vector3();

/** Seconds the camera takes to settle over a room you have just entered. */
const ARRIVE = 1.1;
/** How far the camera leans ahead of a walking guest: seconds of their walk, and at most this many tiles. */
const LEAD = { seconds: 0.27, max: 2.1 };
/** Long side of a saved picture, in pixels. */
const PRINT = 2560;
/** Tiles above the floor under which no photograph is taken. */
const LOWEST = 0.55;
/** Extra camera work that is worth a pause: the lens and glow of the best tiers, whatever tier the walk runs on. */
const PHOTO_TIER = { bloom: true, lens: 0.006 };

/** Milliseconds a room may take to arrive before the old one is built in its place, and people before it is shown without them. */
const PATIENCE = { room: 45000, people: 6000 };
/** In the rooms furnished for the figures of before, seats are this high plus the `y` of whoever sits on them, up to the highest that is a chair and not a stage. */
const OLD_SEAT = 0.33; const CHAIR = 0.3;
/** Metres across a traced room that even a narrow screen shows. */
const TRACED_ACROSS = 6.2;
/** Milliseconds in a room before the rooms behind its doors are fetched. */
const NEIGHBOURS = 4000;

/** A finger points at furniture, not at what hangs over it. */
const TOUCH_TOP = 2.2;

/** The pool of light the guest you are playing stands in. */
function spotlight() {
  const map = canvasTexture("player-spot", 128, 128, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [at, a] of [[0, 0.16], [0.6, 0.1], [0.86, 0.12], [0.9, 0.5], [0.935, 0.12], [1, 0]]) g.addColorStop(at, `rgba(255,240,214,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  });
  const spot = new Mesh(new PlaneGeometry(0.92, 0.92), new MeshBasicMaterial({ map, transparent: true, opacity: 0.42, depthWrite: false, blending: AdditiveBlending }));
  spot.rotation.x = -Math.PI / 2;
  spot.layers.set(NO_MIRROR); spot.userData.guest = true;
  return spot;
}

export class View3D {
  static async create(root, options) {
    await Promise.all([loadKitFonts(), loadRooms()]);
    return new View3D(root, options);
  }

  constructor(root, { tileSize }) {
    this.tileSize = tileSize;
    this.stage = new Stage(root, { fov: 34, looks: true });
    this.canvas = this.stage.canvas;
    this.people = new Map();
    this.spot = spotlight();
    this.focus = new Vector3();
    this.userZoom = 1;
    this._shake = 0;
    this._ray = new Raycaster();
    this._dist = 16;
    this._arrive = 0;
    this._lead = { x: 0, z: 0 };
    this._still = 0;
    /** The photographer's camera while photo mode is open; see beginPhoto. */
    this.photo = null;
    /** Id of whoever the player is talking with, or null: the two look at each other. */
    this.talking = null;
    peopleQuality(this.stage.tierName);
    /** Called when the graphics level changes, so the crowd can match it. */
    this.onTier = null;
    this._scaleArt();
    this.stage.onTier = () => {
      this._scaleArt();
      if (!this._spec) return;
      this.load(this._spec);
      for (const person of this.people.values()) person.dispose();
      this.people.clear();
      this.onTier?.();
    };
    this.stage.onResize = () => this._fit();
  }

  get crowd() { return this.stage.tier.crowd; }

  _scaleArt() { setTextureScale(this.stage.tierName === "low" ? 0.5 : 1); }

  /** Build a room and swap it in. A traced one arrives a little later, behind the curtain. */
  load(spec) {
    this._spec = spec;
    clearTimeout(this._ahead);
    const traced = isTraced(spec.mapId) && !this._refused?.has(spec.mapId);
    this._show(new (traced ? TracedRoom : Room)({ ...spec, tier: this.stage.tier, quality: this.stage.tierName }));
    if (traced) this._await(this.room, spec);
    else { this.stage.hold(null); this.shown = Promise.resolve(); }
  }

  _show(room) {
    const old = this.room;
    this.room = room;
    this.stage.setScene(room.scene, room.theme.mood);
    // Paint and send every picture now, behind the fade, rather than as each comes into view.
    for (const tex of keepTextures(room.scene)) this.stage.renderer.initTexture(tex);
    room.glass?.draw(this.stage.renderer, room.clock, 0);
    for (const person of this.people.values()) this._among(person);
    room.scene.add(this.spot); this.spot.material.opacity = room.traced ? 0.26 : 0.42;
    old?.dispose();
    this._snap = true;
    this._fit();
  }

  /** Whether the room is still behind the curtain; `shown` resolves when it can be seen. */
  get arriving() { return Boolean(this.stage.held); }

  /** Where people stand in the scene: a traced room keeps them apart from what never moves. */
  _among(person) { (this.room.figures ?? this.room.scene).add(person.root); }

  /** Hold the curtain until a traced room can be seen, and build the old one if it never can. */
  _await(room, spec) {
    const { stage } = this; let timer;
    // Only time spent waiting for files counts. A slow computer that is busy setting the room up gets there, and would need as long again for the old one.
    const late = (ms, why) => new Promise((_, no) => { let left = ms; let before = performance.now(); timer = setInterval(() => { const now = performance.now(); left -= Math.min(now - before, 500); before = now; if (left <= 0) no(new Error(why)); }, 250); });
    stage.hold(true); this.canvas.parentElement?.classList.add("is-arriving");
    this.shown = (async () => {
      try {
        await Promise.race([room.ready, late(PATIENCE.room, `the room ${spec.mapId} took too long`)]);
        if (this.room !== room) return;
        this._fit();
        // Those who are in sight stand there from the first picture on.
        await Promise.race([Promise.allSettled([...this.people.values()].map((p) => p.ready)), new Promise((done) => { setTimeout(done, PATIENCE.people); })]);
        if (this.room !== room) return;
        room.prepare(stage.renderer); this._snap = true;
        this._ahead = setTimeout(() => this._neighbours(room), NEIGHBOURS);
      } catch (error) {
        if (this.room !== room) return;
        console.warn(`${spec.mapId} is shown the old way.`, error);
        (this._refused ??= new Set()).add(spec.mapId);
        this._show(new Room({ ...this._spec, tier: stage.tier, quality: stage.tierName }));
      } finally {
        clearInterval(timer);
        if (this.room === room || !this.room.traced) { stage.hold(null); this.canvas.parentElement?.classList.remove("is-arriving"); }
      }
    })();
  }

  /** Fetch the rooms behind the doors while the guest looks round, unless they pay for every byte. */
  _neighbours(room) {
    if (this.room !== room || this.stage.tierName === "low" || navigator.connection?.saveData) return;
    const next = [...new Set(room.doors.map((d) => d.targetMap))].filter(isTraced).slice(0, 3);
    next.reduce((before, id) => before.then(() => this.room === room && loadRoom(id)).catch(() => {}), Promise.resolve());
  }

  /** Come in from a little higher and further back. The guest can walk at once. */
  arrive() { this._arrive = prefersReducedMotion() ? 0 : ARRIVE; }

  /** The day moves on while you stand there: `clock` is how far it has got, 0 to 1. Cheap enough for every frame. */
  setClock(clock) {
    if (!this._spec) return;
    this._spec.clock = clock;
    // A photographer chose their own hour; the room catches up afterwards.
    if (!this.photo) this.room.follow(clock);
  }

  /** A new part of the day has begun. The light is there already, unless someone held the room at an hour of their own. */
  setPhase(id) {
    if (this._spec) this._spec.phase = id;
    if (!this.photo) this.room?.release(this._spec.clock);
  }

  /** The time of day on the resort's clock, 0 to 1. */
  get clock() { return this._spec?.clock ?? PHASE_CLOCK[this._spec?.phase ?? 2]; }

  /** How much taller people are here than in the rooms furnished for the figures of before: labels hang by it. */
  get tall() { return this.room?.traced ? 1 / OLD_ROOMS : 1; }

  /** @param {Iterable<object>} actors plain records: id, look, x, z, y, facing, speed, pose, object */
  sync(actors, dt, t) {
    const seen = new Set(); const size = this.room.traced ? 1 : OLD_ROOMS;
    const cast = (this._cast ??= []); cast.length = 0; for (const a of actors) cast.push(a);
    looking(cast, dt, this.talking);
    for (const a of cast) {
      if (a.object || !a.look) continue;
      seen.add(a.id);
      let person = this.people.get(a.id);
      if (!person || person.source !== a.look || person.size !== size) {
        person?.dispose();
        person = new Person(a.look, { fine: a.id === "player" || this.stage.tier.crowd === 1, size });
        person.source = a.look;
        person.face(a.facing ?? "down", true);
        this.people.set(a.id, person);
        this._among(person);
      }
      // A little height given to somebody who sits was the height of their seat: feet belong on the floor.
      const y = a.y ?? 0; const chair = a.pose === "sit" && a.seat == null && y > 0 && y <= CHAIR; person.root.position.set(a.x, chair ? 0 : y, a.z);
      person.root.visible = a.visible !== false;
      person.pose = a.pose ?? "idle"; person.seat = a.seat ?? (chair && size < 1 ? (OLD_SEAT + y) / size : null);
      const at = a.gaze && this.people.get(a.gaze.id); if (at) person.watch(a.gaze.x, (a.gaze.y ?? 0) + at.eyes, a.gaze.z); else person.watch();
      person.face(a.facing ?? "down");
      const { sea } = this.room; const wet = sea && a.y < -0.15 && this.room.isWater(Math.floor(a.x), Math.floor(a.z));
      if (wet) afloat(person, a, sea, dt, false);
      else if (sea?.surf && a.z < sea.shore + 2 && a.z > sea.shore - 0.3 && Math.abs(a.x - sea.x) < 7) atEdge(person, a, sea, dt);
      person.update(dt, t, a.speed ?? 0);
      if (wet) afloat(person, a, sea, dt, true);
    }
    for (const [id, person] of this.people) {
      if (seen.has(id)) continue;
      person.dispose();
      this.people.delete(id);
    }
    this.room.stand?.(this.people.values());
  }

  /** Camera distance that keeps enough of the room in view on any screen shape. */
  _fit() {
    const cam = this.room?.theme.cam ?? { pitch: 50, dist: 15.5, fov: 34 };
    const { camera } = this.stage;
    if (this.room?.traced) { this._fitTraced(cam, camera); return; }
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
    const tan = Math.tan(MathUtils.degToRad(cam.fov / 2));
    const across = 2 * cam.dist * tan * camera.aspect;
    this._base = across < MIN_TILES_ACROSS ? (cam.dist * MIN_TILES_ACROSS) / across : cam.dist;
    this._pitch = MathUtils.degToRad(cam.pitch);
    this._tan = tan;
  }

  /** Upright screens take in more from top to bottom rather than stand far away, which would lift the eye through the ceiling. */
  _fitTraced(cam, camera) {
    const need = Math.atan(TRACED_ACROSS / (2 * cam.dist * camera.aspect)) * 2;
    camera.fov = Math.min(62, Math.max(cam.fov, MathUtils.radToDeg(need))); camera.updateProjectionMatrix();
    this._tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    this._base = Math.max(cam.dist, TRACED_ACROSS / (2 * this._tan * camera.aspect));
    this._pitch = MathUtils.degToRad(cam.pitch);
  }

  /** CSS pixels per tile at the player, over the 32px logical tile. */
  get zoom() {
    return this.stage.height / (2 * this._base * this.userZoom * this._tan) / this.tileSize;
  }

  zoomBy(factor) { this.userZoom = MathUtils.clamp(this.userZoom * factor, 0.55, 1.7); }
  shake(amount = 1) { if (!prefersReducedMotion()) this._shake = amount; }
  flash(amount) { this.stage.flash(amount); }
  fade(to, seconds) { this.stage.fadeTo(to, seconds); }

  /** Lean toward where the guest is heading, and breathe a little while they stand. */
  _carry(target, dt) {
    const from = this._seen ?? target;
    this._seen = { x: target.x, z: target.z };
    const calm = prefersReducedMotion();
    let vx = dt > 0 ? (target.x - from.x) / dt : 0;
    let vz = dt > 0 ? (target.z - from.z) / dt : 0;
    const speed = Math.hypot(vx, vz);
    // Anything quicker than a golf cart is a new room, not a walk.
    if (calm || this._snap || speed > 16) { vx = 0; vz = 0; }
    const reach = speed * LEAD.seconds > LEAD.max ? LEAD.max / speed : LEAD.seconds;
    this._lead.x = calm || this._snap ? 0 : MathUtils.damp(this._lead.x, vx * reach, 2.6, dt);
    this._lead.z = calm || this._snap ? 0 : MathUtils.damp(this._lead.z, vz * reach, 2.6, dt);
    // Big pixels crawl if the camera drifts by less than one of them.
    const rest = calm || speed > 0.2 || this.stage.look === "pixel" ? 0 : 1;
    this._still = calm ? 0 : MathUtils.damp(this._still, rest, rest ? 0.7 : 5, dt);
  }

  /** Move the camera and lights and draw. `target` is the player in tiles. */
  frame(target, dt, t) {
    if (this.photo) { this._photoFrame(dt, t); return; }
    const { camera } = this.stage;
    if (this.room.traced) { this._tracedFrame(target, dt, t); return; }
    const goal = this._base * this.userZoom;
    this._dist = this._snap ? goal : MathUtils.damp(this._dist, goal, 7, dt);
    this._carry(target, dt);
    const halfWidth = this._dist * this._tan * camera.aspect;
    // Hold the camera back from the walls so the room, not the void, fills the frame.
    const lo = Math.min(15, halfWidth * 0.86 + 0.6);
    const fx = MathUtils.clamp(target.x + this._lead.x, lo, 30 - lo);
    const depth = (this._dist * this._tan) / Math.sin(this._pitch);
    const loZ = Math.min(15, depth * 0.62 + (this.room.theme.cam.top ?? 0));
    const hiZ = Math.max(15, 29.1 - depth * 0.84) + (this.room.theme.cam.south ?? 0);
    const fz = MathUtils.clamp(target.z + this._lead.z, loZ, hiZ);
    if (this._snap) this.focus.set(fx, 0, fz);
    else {
      this.focus.x = MathUtils.damp(this.focus.x, fx, 6.5, dt);
      this.focus.z = MathUtils.damp(this.focus.z, fz, 6.5, dt);
    }
    this._snap = false;
    this._shake = Math.max(0, this._shake - dt * 3.2);
    const s = this._shake ** 2 * 0.28;
    this._arrive = Math.max(0, this._arrive - dt);
    const far = (this._arrive / ARRIVE) ** 3;
    const pitch = this._pitch + far * 0.13;
    const dist = this._dist * (1 + far * 0.24);
    camera.position.set(
      this.focus.x + Math.sin(t * 61) * s + Math.sin(t * 0.43) * 0.15 * this._still,
      Math.sin(pitch) * dist + Math.sin(t * 73) * s + Math.sin(t * 0.31 + 1) * 0.09 * this._still,
      this.focus.z + Math.cos(pitch) * dist,
    );
    camera.lookAt(this.focus.x, this.room.theme.cam.look, this.focus.z);
    this._handBack(dt);
    this.spot.visible = true;
    this.spot.position.set(target.x, 0.05, target.z);
    SHARED.uFocus.value.set(target.x, 0, target.z);
    SHARED.uCut.value = 1;
    this.room.update(dt, t, v.set(target.x, 0, target.z));
    this.room.glass?.draw(this.stage.renderer, this.room.clock, dt);
    this._finish(camera.position.distanceTo(this.focus));
    // Labels and taps are measured against this picture, not the one before it.
    camera.updateMatrixWorld();
  }

  /** Who stands between the eye and the guest would hide them: the eye goes round, to the side that asks for the smaller turn. @returns {number} the turn in radians, on top of `turn` */
  _round(target, turn, dt) {
    const out = Math.cos(this._pitch) * this._dist; const stood = (this._stood ??= new WeakMap()); let want = 0;
    for (const { root } of this.people.values()) {
      const { x, z } = root.position; const was = stood.get(root); const still = was && Math.hypot(x - was.x, z - was.z) < 0.02 ? was.still + dt : 0; if (was) { was.x = x; was.z = z; was.still = still; } else stood.set(root, { x, z, still });
      const dx = x - target.x; const dz = z - target.z; if (!root.visible || dz < 0.7 || dz > out + 0.3 || (still < 0.4 && !this._snap)) continue;
      const at = Math.atan2(-dx, dz) - turn; const clear = Math.min(0.42, Math.atan2(0.8, dz)); if (Math.abs(at) >= clear) continue;
      const side = Math.abs(at) < 0.08 ? Math.sign(this._aside || 1) : -Math.sign(at); const go = at + side * clear; if (Math.abs(go) > Math.abs(want)) want = go;
    }
    this._aside = this._snap ? want : MathUtils.damp(this._aside ?? 0, want, 1.8, dt); return this._aside;
  }

  /**
   * The walk through a traced room: a little over the guest's head and behind them, so that the room rises round both. The eye stays under the ceiling
   * and between the side walls; the wall behind it has no back, and what else comes between thins out (js/gfx/traced/light.js).
   */
  _tracedFrame(target, dt, t) {
    const { camera } = this.stage; const cam = this._hall(this.room.theme.cam, target, dt); const calm = prefersReducedMotion();
    const goal = this._base * this.userZoom; this._dist = this._snap ? goal : MathUtils.damp(this._dist, goal, 7, dt);
    this._carry(target, dt);
    const [x0, z0] = cam.min ?? [1, 1]; const [x1, z1] = cam.max ?? [29, 29]; const { margin } = cam;
    const gx = MathUtils.clamp(target.x + this._lead.x * 0.6, x0, x1); const gz = MathUtils.clamp(target.z + this._lead.z * 0.6, z0, z1);
    if (this._snap) this.focus.set(gx, 0, gz); else { this.focus.x = MathUtils.damp(this.focus.x, gx, 6, dt); this.focus.z = MathUtils.damp(this.focus.z, gz, 6, dt); }
    // Beside a wall the eye turns towards the middle of the room, and in the middle it looks straight ahead.
    const middle = (x0 + x1) / 2; const half = Math.max(1, (x1 - x0) / 2); const off = MathUtils.clamp((this.focus.x - middle) / half, -1, 1); const turn = off * Math.abs(off) * MathUtils.degToRad(cam.turn ?? 9);
    const round = cam.round ? this._round(target, turn, dt) : 0; this._turned = (this._snap ? turn : MathUtils.damp((this._turned ?? 0) - (this._rounded ?? 0), turn, 2.2, dt)) + round; this._rounded = round; this._snap = false;
    this._arrive = Math.max(0, this._arrive - dt); const far = (this._arrive / ARRIVE) ** 3; this._shake = Math.max(0, this._shake - dt * 3.2); const s = this._shake ** 2 * 0.16;
    const dist = this._dist * (1 + far * 0.12); let pitch = this._pitch + far * 0.05 + Math.max(0, this.userZoom - 1) * 0.12;
    const roof = (cam.roof ?? Infinity) - 0.45; if (cam.look + Math.sin(pitch) * dist > roof) pitch = Math.asin(MathUtils.clamp((roof - cam.look) / dist, 0.05, 1));
    const out = Math.cos(pitch) * dist; const sway = this._still;
    let ex = this.focus.x - Math.sin(this._turned) * out; const ez = this.focus.z + Math.cos(this._turned) * out; const past = Math.max(0, ez - z1); const side = margin + past * this._tan * camera.aspect;
    // Outside the south wall only the opening it leaves is to be seen, so the eye keeps so far from the corners that nothing beyond them shows.
    if (x1 - x0 > side * 2 && cam.open !== true) ex = MathUtils.clamp(ex, x0 + side, x1 - side);
    camera.position.set(ex + Math.sin(t * 61) * s + Math.sin(t * 0.43) * 0.05 * sway, cam.look + Math.sin(pitch) * dist + Math.sin(t * 73) * s + Math.sin(t * 0.31 + 1) * 0.03 * sway, ez);
    // On an upright screen the floor must reach under the lens as well: the eye comes nearer where the floor would end above the lower edge.
    // `cam.upright`: how much higher it looks there beside the open front of a low hall, where the edge of the ceiling would else fill the upper third; farther in it becomes the usual 1.9.
    const more = cam.upright == null || !cam.end ? 1.9 : MathUtils.lerp(cam.upright, 1.9, MathUtils.clamp((cam.end - this.focus.z) / 8, 0, 1));
    const rise = (cam.rise ?? 0.7) + MathUtils.clamp(1 - camera.aspect, 0, 0.6) * more;
    if (cam.end) { const { position: eye } = camera; const to = this.focus.z - cam.ahead * 1.4; for (let k = 0; k < 3; k += 1) { const low = Math.atan2(eye.y - cam.look - rise, eye.z - to) + MathUtils.degToRad(camera.fov / 2); eye.z = Math.min(eye.z, Math.max(this.focus.z + 3, cam.end + eye.y / Math.tan(Math.max(low, 0.05)))); } }
    // The guest stands in the lower half, so that the room is seen over their head and not the bare floor before their feet; on an upright screen all the more.
    camera.lookAt(this.focus.x + Math.sin(this._turned) * cam.ahead, cam.look + rise, this.focus.z - cam.ahead * 1.4);
    if (cam.front) this._within(camera, cam.look + rise, this.focus.z - cam.ahead * 1.4, cam.parts && cam.walls);
    if (!calm) this._handBack(dt);
    this.spot.visible = true; this.spot.position.set(target.x, 0.015, target.z);
    SHARED.uFocus.value.set(target.x, 0, target.z); SHARED.uCut.value = 1;
    this.room.update(dt, t, v.set(target.x, 0, target.z));
    camera.updateMatrixWorld(); this.room.draw(this.stage.renderer, camera.position, this._dots(camera));
    this._finish(camera.position.distanceTo(this.focus));
  }

  /**
   * A plan of several halls has a front wall and side walls for each: `camera.parts` lists [[x0, z0, x1, z1], { min, max, end, walls }] of those that differ from the rest, where the
   * guest stands. From one to the next the bounds glide.
   */
  _hall(cam, target, dt) {
    if (!cam.parts) { this._bounds = null; return cam; }
    const own = cam.parts.find(([[x0, z0, x1, z1]]) => target.x >= x0 && target.x < x1 && target.z >= z0 && target.z < z1)?.[1]; const is = { ...cam, ...own }; const goal = [...is.min, ...is.max, is.end, ...is.walls];
    this._bounds = this._snap || !this._bounds ? goal : this._bounds.map((v, i) => MathUtils.damp(v, goal[i], 4, dt)); const [a, b, c, d, end, ...walls] = this._bounds; return { ...is, min: [a, b], max: [c, d], end, walls };
  }

  /**
   * Behind the front wall, which has no back, the eye sees past the ends of the side walls when the guest stands in a front corner: it moves towards the middle and
   * turns less, until its outermost rays reach the open front within the walls. The guest then stands to one side of the picture.
   */
  _within(camera, y, z, walls) {
    const { w: deep } = ROOM.uWalls.value; const [west, east, front] = walls || ROOM.uWalls.value.toArray(); const { position: eye } = camera; const out = eye.z - (front - deep); if (!deep || out <= 0) return;
    const down = Math.atan2(eye.y - y, eye.z - z); const half = Math.atan((this._tan * camera.aspect) / Math.max(0.2, Math.cos(down) - Math.sin(down) * this._tan)) + 0.01; const reach = out * Math.tan(half) + 0.12; if (east - west < reach * 2) return;
    camera.getWorldDirection(v); const turn = Math.atan2(-v.x, -v.z); eye.x = MathUtils.clamp(eye.x, west + reach, east - reach);
    const most = [Math.atan((east - 0.12 - eye.x) / out) - half, Math.atan((eye.x - west - 0.12) / out) - half]; const go = MathUtils.clamp(turn, -Math.max(0, most[0]), Math.max(0, most[1])); camera.lookAt(eye.x - Math.tan(go) * (eye.z - z), y, z);
  }

  /** Glide from the last photograph back to the walk. */
  _handBack(dt) {
    const back = this._back;
    if (!back) return;
    const { camera } = this.stage;
    back.left -= dt;
    if (back.left <= 0) { this._back = null; this.room.city?.face(0); return; }
    const k = (back.left / back.time) ** 3;
    camera.position.lerp(back.eye, k);
    camera.quaternion.slerp(back.turn, k);
    if (this.room.city) { camera.getWorldDirection(v); this.room.city.face(Math.atan2(-v.x, -v.z), MathUtils.smoothstep(-v.y, 0.06, 0.38)); }
  }

  /** Hand the room's haze, lens and grade to the post-processing. */
  _finish(focus) {
    const { stage, room } = this;
    const { haze, grade, lens, cove } = room.theme;
    stage.air.haze = haze.amount; stage.air.hazeNear = haze.near; stage.air.hazeFar = haze.far;
    if (haze.color != null) stage.air.hazeColor.set(haze.color);
    else if (room.theme.outdoor && room.scene.fog) stage.air.hazeColor.copy(room.scene.fog.color);
    else stage.air.hazeColor.set(cove ?? 0xffd9a8).multiplyScalar(0.16);
    stage.air.lens = prefersReducedMotion() ? 0 : lens; stage.air.ao = room.cubes ? 0.7 : room.traced ? 0.4 : 0.9;
    // The set is thirty metres deep; what lies behind it is the city.
    stage.air.sharp = room.city ? focus + (room.traced ? 34 : 19) : 180;
    stage.air.focus = focus;
    if (stage.bloom) { stage.bloom.threshold = room.bloom; stage.bloom.strength = grade.bloom; }
    if (!stage.grade) return;
    const u = stage.grade.uniforms;
    u.uVignette.value = room.vignette; u.uSat.value = grade.sat; u.uContrast.value = grade.contrast;
    u.uShadow.value.set(grade.shadow); u.uLight.value.set(grade.light);
  }

  // ─── Photographs ───────────────────────────────────────────────────────

  /**
   * Take the camera off the guest. The shot starts as the view on screen;
   * change its fields, within PHOTO_LIMITS, and the camera follows. `yaw` and `pitch` are radians,
   * `dist` tiles from the subject at x, y, z; `lens` is blur, `exposure` stops.
   */
  beginPhoto() {
    const { stage, focus } = this;
    const { camera } = stage;
    const y = this.room.theme.cam.look;
    const dx = camera.position.x - focus.x;
    const dy = camera.position.y - y;
    const dz = camera.position.z - focus.z;
    const dist = Math.hypot(dx, dy, dz);
    this._walk = { look: stage.look, tier: stage.tier, auto: stage.auto, exposure: stage.renderer.toneMappingExposure };
    this.photo = {
      yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), dist: MathUtils.clamp(dist, ...PHOTO_LIMITS.dist),
      x: focus.x, y, z: focus.z, lens: this.room.traced ? 0.35 : this.room.theme.lens, exposure: 0, wide: 1, phase: Math.floor(this.clock * 4), clock: this.clock,
      finish: stage.look === "pixel" ? "pixel" : "natural",
    };
    // A tall window on the walk stands further back than the camera may: glide in from there.
    this._shot = { ...this.photo, dist };
    this.spot.visible = false;
    // Holding still for a picture is not a slow computer: no stepping down meanwhile.
    stage.auto = false;
    stage.tier = { ...stage.tier, ...PHOTO_TIER, ...(stage.tierName === "low" ? {} : { samples: 4 }) };
    this._develop();
    return this.photo;
  }

  /** How far the camera may tilt here: up at the sky only where there is one. */
  get photoTilt() { return [this.room?.theme.city || this.room?.traced ? PHOTO_LIMITS.up : PHOTO_LIMITS.pitch[0], PHOTO_LIMITS.pitch[1]]; }

  /** Whether this room has hours to choose from. */
  get hasHours() { const { outdoor, view } = this.room?.theme ?? {}; return Boolean(outdoor || view || this.room?.spec?.city); }

  /** Rebuild the picture chain for a change between big pixels and the full picture. */
  _develop() {
    const { stage } = this;
    stage.look = this.photo.finish === "pixel" ? "pixel" : "modern";
    stage._buildComposer();
    stage.resize();
  }

  setPhotoFinish(name) {
    const pixels = (this.photo.finish === "pixel") !== (name === "pixel");
    this.photo.finish = name;
    if (pixels) this._develop();
  }

  setPhotoPhase(id) {
    this.photo.phase = id; this.photo.clock = PHASE_CLOCK[id];
    this.room.setPhase(id, prefersReducedMotion() ? 0 : 0.9);
  }

  /** Any time of the day, 0 to 1, for a picture. */
  setPhotoClock(clock) {
    this.photo.phase = Math.floor(clock * 4); this.photo.clock = clock;
    this.room.held = true;
    this.room.setClock(clock);
  }

  /** Put the walk's camera, light and picture back exactly as they were. */
  endPhoto() {
    if (!this.photo) return;
    const { stage } = this;
    const { photo, _walk: walk } = this;
    this.photo = null;
    stage.tier = walk.tier; stage.auto = walk.auto; stage.look = walk.look;
    stage.renderer.toneMappingExposure = walk.exposure;
    stage._buildComposer();
    stage.resize();
    this._fit();
    this.room.aside?.(false);
    if (prefersReducedMotion()) this.room.city?.face(0);
    this.room.release(this.clock, prefersReducedMotion() ? 0 : 0.9);
    if (!prefersReducedMotion()) this._back = { eye: stage.camera.position.clone(), turn: stage.camera.quaternion.clone(), left: 0.7, time: 0.7 };
  }

  _photoFrame(dt, t) {
    const { photo, stage, _shot: shot } = this;
    const { camera } = stage;
    const { theme } = this.room;
    const quick = prefersReducedMotion() ? 60 : 9;
    for (const key of ["yaw", "pitch", "dist", "x", "y", "z", "lens", "exposure", "wide"]) shot[key] = MathUtils.damp(shot[key], photo[key], quick, dt);
    const out = Math.cos(shot.pitch);
    const dir = v.set(Math.sin(shot.yaw) * out, Math.sin(shot.pitch), Math.cos(shot.yaw) * out);
    // Stay on this side of tall walls: outside them there is nothing but their backs.
    let { dist } = shot;
    if (theme.tall) {
      const { wall } = PHOTO_LIMITS;
      if (dir.x > 0.01) dist = Math.min(dist, (30 - wall - shot.x) / dir.x);
      if (dir.x < -0.01) dist = Math.min(dist, (wall - shot.x) / dir.x);
    }
    dist = Math.max(1.6, dist);
    // Looking up at the town the camera comes down to a child's height, never under the floor.
    const lift = Math.max(0, LOWEST - (shot.y + dir.y * dist));
    camera.position.set(shot.x, shot.y + lift, shot.z).addScaledVector(dir, dist);
    camera.lookAt(shot.x, shot.y + lift, shot.z);
    // Held upright, the lens takes in as much from top to bottom as it does from side to side when held level, like a telephone's.
    const fov = 2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(theme.cam.fov / 2)) * MathUtils.clamp(1 / camera.aspect, 1, 1.5) * shot.wide));
    if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // Down among the guests the horizon is at eye level again.
    this.room.city?.face(shot.yaw, MathUtils.smoothstep(shot.pitch, 0.06, 0.38));
    SHARED.uFocus.value.set(shot.x, 0, shot.z);
    // The whole room stands: nobody needs to be seen through it now.
    SHARED.uCut.value = 0;
    this.room.update(dt, t, v.set(shot.x, 0, shot.z));
    this.room.glass?.draw(this.stage.renderer, this.room.clock, dt);
    this.room.aside?.(Math.abs(shot.yaw) + Math.atan(Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.aspect) > 0.93);
    this.room.draw?.(stage.renderer, camera.position, this._dots(camera));
    this._finish(dist);
    stage.air.lens = shot.lens;
    stage.renderer.toneMappingExposure = this._walk.exposure * 2 ** shot.exposure;
    this._applyFinish(FINISHES[photo.finish]);
    camera.updateMatrixWorld();
  }

  _applyFinish(look) {
    const { bloom, grade } = this.stage;
    if (bloom) bloom.strength *= look.bloom ?? 1;
    if (!grade) return;
    const u = grade.uniforms;
    u.uSat.value *= look.sat ?? 1; u.uContrast.value *= look.contrast ?? 1; u.uVignette.value *= look.vignette ?? 1;
    u.uGrain.value = look.grain ?? 0.016;
    if (look.shadow != null) u.uShadow.value.set(look.shadow);
    if (look.light != null) u.uLight.value.set(look.light);
  }

  /** The picture as a canvas, larger than the screen where the graphics level allows it. */
  photograph() {
    const { stage } = this;
    const { renderer, canvas } = stage;
    const now = renderer.getPixelRatio();
    const fine = this.photo?.finish !== "pixel" && stage.tierName !== "low";
    const ratio = fine ? MathUtils.clamp(PRINT / Math.max(stage.width, stage.height), now, 3) : now;
    if (ratio !== now) this._printAt(ratio);
    // Read the canvas in the same task as the draw, before the browser clears it.
    stage.render();
    const grow = fine ? 1 : Math.max(1, Math.round(PRINT / Math.max(canvas.width, canvas.height)));
    const out = document.createElement("canvas");
    out.width = canvas.width * grow;
    out.height = canvas.height * grow;
    const ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = this.photo?.finish !== "pixel";
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    if (ratio !== now) { stage.resize(); stage.render(); }
    return out;
  }

  _printAt(ratio) {
    const { renderer, composer, mirror, width, height } = this.stage;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(ratio);
    composer?.setSize(width, height);
    mirror?.setSize(width * ratio, height * ratio);
    HALO_SCALE.value = (height * ratio) / 2;
  }

  /** How many dots of the screen a metre is large, seen from one metre away. */
  _dots(camera) { return HALO_SCALE.value / Math.tan((camera.fov * Math.PI) / 360); }

  // ─── Between the picture and the room ──────────────────────────────────

  /** Tile coordinates under a point given in canvas CSS pixels. */
  pick(px, py) {
    this._aim(px, py);
    const hit = this._ray.ray.intersectPlane(GROUND, new Vector3());
    return hit ? { x: hit.x, z: hit.z } : null;
  }

  /** Tile coordinates of the furniture or wall under a point of the canvas, or null over bare floor. */
  touch(px, py) {
    this._aim(px, py);
    this.room.touchables ??= this.room.standing();
    const hit = this._ray.intersectObjects(this.room.touchables, false).find(({ point }) => point.y < TOUCH_TOP);
    return hit && hit.point.y > 0.08 ? { x: hit.point.x, z: hit.point.z } : null;
  }

  _aim(px, py) {
    const ndc = new Vector2((px / this.stage.width) * 2 - 1, -(py / this.stage.height) * 2 + 1);
    this._ray.setFromCamera(ndc, this.stage.camera);
  }

  /** Canvas CSS position of a point in the room, or null when off screen. */
  project(x, y, z) {
    v.set(x, y, z).project(this.stage.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) return null;
    return { x: ((v.x + 1) / 2) * this.stage.width, y: ((1 - v.y) / 2) * this.stage.height };
  }

  onFrame(fn) { return this.stage.onFrame(fn); }
  start() { this.stage.start(); }
  stop() { this.stage.stop(); }

  destroy() {
    this.room?.dispose();
    for (const person of this.people.values()) person.dispose();
    this.people.clear();
    this.stage.destroy();
  }
}
