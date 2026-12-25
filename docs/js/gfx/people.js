/**
 * Guests, dealers and staff: grown bodies in real clothes, one skinned mesh and one draw a person. A look is plain data, so the character creator, the walk
 * and the portraits all show the same person.
 *
 *   const who = new Person(look, { fine, size });   who.root is there at once and empty, 1 unit = 1 metre, feet on 0, facing +z;   await who.ready
 *   who.pose = "talk"; who.face("left"); who.watch(x, y, z); who.update(dt, t, speed);   who.dispose()
 *
 * `size` makes somebody smaller or larger than life: the rooms that were furnished for the old, small figures use OLD_ROOMS until they are rebuilt.
 *
 * Look: skin, hair, color, accent (hex), hairstyle, outfit, height (1 = 1.78 m for a man), build, and
 * optionally hat (see HATS) + hatColor, glasses ("clear" | "shades"), beard (true or
 * "full" | "short" | "goatee" | "moustache" | "handlebar" | "stubble"), old,
 * femme, belly, streak (hex), wheelchair, worn (lanyard, wristband or badge, tinted
 * wornColor) and carry (see CARRIES).
 *
 * figures.js cuts body, clothes and hair to a look, motion.js moves it, figure-things.js has the hats and what is carried, figure-stuff.js is the material.
 */
import { BufferAttribute, BufferGeometry, DetachedBindMode, Group, MathUtils, Matrix4, Mesh, SkinnedMesh, Sphere, Vector3 } from "../../vendor/three.bundle.js";
import { Frame } from "./figure-frame.js";
import { Handles, JOINT_NAMES, joints } from "./figure-handles.js";
import { figureStuff, sheets } from "./figure-stuff.js";
import { PLAIN, glassOf, handOver, loadThings, wornThings } from "./figure-things.js";
import { hashString } from "./hash.js";
import { Person as Toy } from "./people-toy.js";

export { CARRIES, HAIRSTYLES, HATS, OUTFITS, POSES } from "./people-toy.js";
export { lookFromPalette, randomGuest } from "./looks.js";

/** The new figures stand in once their wardrobe is complete; until then the old ones do, as tall as the new. */
const REAL = false;
/** People in rooms whose tables and chairs were made for the figures of before, who were a head shorter. */
export const OLD_ROOMS = 0.84;

const DEFAULT = { skin: 0xe0ac84, hair: 0x2a1c18, hairstyle: "short", outfit: "suit", color: 0x24222e, accent: 0xe2ac4a, height: 1, build: 1, glasses: false, hat: null, beard: false };

// ─── What all of them share ────────────────────────────────────────────────

/** Bodies in memory, and pixels of height on the screen above which a figure is drawn near, and far. */
const KEPT = 120; const NEAR = 300; const FAR = 95;
const quality = { small: false, plain: false, bias: 1 };
/** How well people are drawn on this machine: a graphics tier's name. Before the first of them stands, or it holds from the next page on. */
export function peopleQuality(tier) { quality.small = tier === "low"; quality.plain = tier === "low"; quality.bias = { low: 0.5, medium: 0.8, high: 1, ultra: 1.5 }[tier] ?? 1; }

let tailor = null; let mover = null; let shop = null; let refused = false; let names = []; let parents = [];
/** Names of pictures to their numbers. */
const numbers = new Map();
/** The files that everybody needs, once. */
function open() {
  shop ??= (async () => {
    if (!REAL) { refused = true; throw new Error("not yet"); }
    const [figures, motion] = await Promise.all([import("./figures.js"), import("./motion.js").catch(() => null)]);
    const [list] = await Promise.all([figures.loadFigures(), motion?.loadMotion(), loadThings()]);
    const layers = Object.keys(list.layers); layers.forEach((name, i) => numbers.set(name, i));
    sheets.open(layers.map((name) => ({ name, big: list.layers[name].big > 512 })), figures.pictureUrl, { small: quality.small }); sheets.measure(PLAIN, 1);
    names = list.bones; parents = list.parent; tailor = figures; mover = motion; return true;
  })();
  shop.catch((error) => { if (!refused) console.warn("People are drawn the old way.", error); refused = true; });
  return shop;
}
/** Whether people can be made at once, without waiting for files. */
export const peopleReady = () => tailor !== null;

let stuff = null;
const materials = () => (stuff ??= { skin: figureStuff({ skinned: true, plain: quality.plain }), thing: figureStuff({ skinned: false, plain: quality.plain }) });

// ─── Bodies ────────────────────────────────────────────────────────────────

const bodies = new Map();
const EMPTY = new BufferGeometry();
const keyOf = ({ carry, wheelchair, pose, source, ...look }) => JSON.stringify(look, Object.keys(look).sort());

/** Metres a unit of each picture covers on this body, measured on its triangles. */
function measure({ position: p, uv, index, stuff: s }) {
  const sums = new Map();
  for (let i = 0; i + 2 < index.length; i += 21) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]]; const ax = p[b * 3] - p[a * 3]; const ay = p[b * 3 + 1] - p[a * 3 + 1]; const az = p[b * 3 + 2] - p[a * 3 + 2]; const bx = p[c * 3] - p[a * 3]; const by = p[c * 3 + 1] - p[a * 3 + 1]; const bz = p[c * 3 + 2] - p[a * 3 + 2];
    const own = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); const flat = Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]));
    const sum = sums.get(s[a * 4]) ?? [0, 0]; sum[0] += own; sum[1] += flat; sums.set(s[a * 4], sum);
  }
  for (const [layer, [own, flat]] of sums) if (flat > 1e-9) sheets.measure(layer, Math.sqrt(own / flat));
}

const FX = ["blink", "open", "smile", "brow"];
/** The finished figure and what it wears on top, near, further and far, in one mesh: the level is only which stretch of the index list is drawn. */
function sew(figure, extras) {
  const own = figure.position.length / 3; const points = extras.reduce((n, e) => n + e.position.length / 3, own); const parts = { position: 3, normal: 4, uv: 2, tint: 4, tint2: 4, stuff: 4, skinIndex: 4, skinWeight: 4 };
  const list = []; const ranges = []; let base = own; const bases = extras.map((e) => { const at = base; base += e.position.length / 3; return at; });
  figure.levels.forEach(([start, n], level) => { const from = list.length; for (let i = start; i < start + n; i += 1) list.push(figure.index[i]); extras.forEach((e, k) => { for (const i of e.levels[level ? 1 : 0]) list.push(i + bases[k]); }); ranges.push([from, list.length - from]); });
  const g = new BufferGeometry(); g.setIndex(new BufferAttribute(points > 65535 ? new Uint32Array(list) : new Uint16Array(list), 1));
  for (const [name, wide] of Object.entries(parts)) {
    let data = figure[name]; if (extras.length) { data = new figure[name].constructor(points * wide); data.set(figure[name]); extras.forEach((e, k) => { if (e[name]) data.set(e[name], bases[k] * wide); }); }
    g.setAttribute(name, new BufferAttribute(data, wide, name !== "position" && name !== "uv" && name !== "skinIndex"));
  }
  FX.forEach((name) => { let data = figure.fx[name]; if (extras.length) { data = new Int8Array(points * 4); data.set(figure.fx[name]); } g.setAttribute(`fx${name[0].toUpperCase()}${name.slice(1)}`, new BufferAttribute(data, 4, true)); });
  g.boundingSphere = new Sphere(new Vector3(0, 0.95, 0), 1.6); return { geometry: g, ranges };
}

/** The finished body of a look, cut now if nobody wears it yet. Its files must be here. */
function bodyOf(look, key) {
  let body = bodies.get(key); bodies.delete(key);
  if (!body) {
    const figure = tailor.buildFigure(look); const { stuff: s } = figure; const own = figure.layers.map((name) => numbers.get(name)); const used = new Set(); for (let i = 0; i < s.length; i += 4) { s[i] = own[s[i]]; used.add(s[i]); }
    measure(figure); const { add, glass } = wornThings(figure, look); const { joints, sex, height, foot, girth, fxScale, anchors } = figure;
    body = { ...sew(figure, add), glass, figure: { joints, sex, height, foot, girth, fxScale, anchors }, layers: [...used] };
    if (bodies.size >= KEPT) for (const [old, b] of bodies) if (!b.worn) { b.geometry.dispose(); bodies.delete(old); break; }
  }
  bodies.set(key, body); return body;
}

/** One body after another, so that a crowd that arrives does not hold up the picture. */
const queue = []; let sewing = false;
async function stitch() {
  if (sewing) return; sewing = true;
  while (queue.length) { const start = performance.now(); while (queue.length && performance.now() - start < 7) queue.shift()(); await new Promise((go) => { setTimeout(go, 0); }); }
  sewing = false;
}

// ─── Person ────────────────────────────────────────────────────────────────

const FACE_ANGLE = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
const v = new Vector3(); const still = new Matrix4();
const { clamp } = MathUtils; const NONE = [];
const IN_WATER = new Set(["swim", "paddle", "astride", "tumble"]);
/** What a pose cannot do without. */
const NEEDS = { drink: "drink", serve: "tray", tray: "tray", phone: "phone", photo: "phone", sweep: "broom" };

/** How tall somebody appears in pixels decides how finely they are drawn. */
function pick(renderer, scene, camera) {
  const { who } = this.userData; const { ranges } = who._body; v.setFromMatrixPosition(this.matrixWorld).sub(camera.getWorldPosition(who._eye)); const target = renderer.getRenderTarget(); const tall = target ? target.height : renderer.domElement.height;
  const high = camera.isPerspectiveCamera ? (tall * 1.75) / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * Math.max(0.3, v.length())) : tall; const px = high * quality.bias * (who.fine ? 1 : 0.6);
  const level = who.best || px > NEAR ? 0 : px > FAR ? 1 : 2; const [at, n] = ranges[Math.min(ranges.length - 1, level)]; this.geometry.setDrawRange(at, n); sheets.sync(renderer); who._shown = who._t; who._level = level;
}
/** A shadow is never seen from close by. */
function shade() { const { ranges } = this.userData.who._body; const [at, n] = ranges[Math.min(1, ranges.length - 1)]; this.geometry.setDrawRange(at, n); }

export class Person {
  /** `fine: false` is for a crowd on weak hardware: the same figure with fewer triangles. */
  constructor(look = {}, { fine = true, size = 1 } = {}) {
    this.fine = fine; this.size = size; this.root = new Group(); this.body = new Group(); this.root.add(this.body); this.root.scale.setScalar(size);
    /** How high the seat (or the lounger) is, and what their feet rest on if it is not the floor: metres in their own size. Without one: a chair, or a lounger. */
    this.seat = null; this.rail = null;
    this.angle = 0; this.targetAngle = 0; this.pose = "idle"; this.speed = 0; this._owed = 0; this._pause = 0; this._shown = Infinity; this._level = 0; this._t = 0; this._eye = new Vector3();
    /** Where they look, in the space `root` stands in, or null: see `watch`. */
    this.gaze = null; this.foot = [0.17, 0.17]; this.lids = { rotation: { x: 0 } }; this.mouth = { position: new Vector3() };
    this._joints = joints(); this._bent = false; this._handles = null; this._body = null; this.held = null; this.glass = NONE;
    for (const name of JOINT_NAMES) Object.defineProperty(this, name, { get() { if (this.toy) return this.toy[name]; this._bend(); return this._joints[name]; } });
    this.frame = new Frame(); this.frame.before = () => { this._handles?.write(); const open = this.mouth.position.y / -0.03; if (open > 0.02) this.frame.say(Math.min(1, open)); };
    this.skeleton = this.frame; this.setLook(look);
  }

  setLook(look) {
    this.look = { ...DEFAULT, ...look }; this.seed = hashString(JSON.stringify(look)); this.phase = (this.seed % 628) / 100; this._age = 0;
    const turn = this._turn = (this._turn ?? 0) + 1; this.ready = this._dress(turn);
  }

  /** Everything this look needs, then the body; the old figure if the files cannot be had. */
  async _dress(turn) {
    const { look } = this;
    try {
      if (!tailor) await open();
      await tailor.fetchFigure(look); if (this._turn !== turn || this.gone) return;
      const key = keyOf(look); if (!bodies.has(key)) await new Promise((done) => { queue.push(done); stitch(); }); if (this._turn !== turn || this.gone) return;
      const body = bodyOf(look, key); await sheets.need(body.layers).catch((error) => console.warn("A picture is missing.", error)); if (this._turn !== turn || this.gone) return;
      this._wear(body);
    } catch (error) {
      if (!refused) console.warn("Somebody is drawn the old way.", look.outfit, error);
      if (this._turn === turn && !this.gone) { this._shed(); if (this.mesh) this.mesh.geometry = EMPTY; this._old(); }
    }
  }

  _wear(body) {
    this._shed(); this._body = body; body.worn = (body.worn ?? 0) + 1; sheets.keep(body.layers); const { figure } = body;
    if (!this.mesh) {
      this.mesh = new SkinnedMesh(EMPTY, materials().skin); this.mesh.bindMode = DetachedBindMode; this.mesh.bind(this.frame, still); this.mesh.userData.who = this; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
      this.mesh.onBeforeRender = pick; this.mesh.onBeforeShadow = shade; this.mesh.raycast = () => {}; this.body.add(this.mesh);
    }
    if (this.toy) { this.toy.root.removeFromParent(); this.toy.dispose(); this.toy = null; }
    this.mesh.geometry = body.geometry; this.tall = figure.anchors.crown.at[1]; this.sight = figure.anchors.eyeL.at[1]; this.mesh.boundingSphere = new Sphere(new Vector3(0, this.tall * 0.52, 0), this.tall * 0.82);
    this.foot = figure.foot ?? this.foot; this.names = names; this.frame.fit(figure.joints, parents);
    this.move = mover ? new mover.Mover({ joints: figure.joints, sex: figure.sex, seed: this.seed, old: Boolean(this.look.old), girth: figure.girth ?? 0 }) : null;
    this.glass = glassOf(body.glass, quality.plain); for (const g of this.glass) this.body.add(g.object); this._has = undefined; this.held?.object.removeFromParent(); this.held = null;
    this._handles = null; if (this._bent) this._bend(); this._fx = figure.fxScale ?? 0; this._age = 0; this.update(0.0001, this._t ?? 0, this.speed);
  }

  _shed() { const { _body: body } = this; if (!body) return; body.worn -= 1; sheets.drop(body.layers); this._body = null; for (const g of this.glass) g.object.removeFromParent(); this.glass = NONE; }

  _old() {
    this.toy?.dispose(); const { pose, seed } = this; this.toy = new Toy(this.look, { fine: this.fine }); this.toy.root.scale.multiplyScalar(1 / OLD_ROOMS); this.mouth = this.toy.mouth ?? this.mouth; this.toy.seed = seed; this.toy.pose = pose; this.body.add(this.toy.root);
  }

  dispose() { this.gone = true; this.root.removeFromParent(); this._shed(); this.toy?.dispose(); this.frame.dispose(); }

  /** Somebody wants to bend a joint by hand: from now on the joints follow the figure. */
  _bend() { this._bent = true; if (this._body && !this._handles) { this._handles = new Handles({ ...this._joints }, this.frame, this.names); for (const name of JOINT_NAMES) this.body.add(this._joints[name]); this._handles.read(); } }

  /** What is in hand right now: the look's own, or what the pose cannot do without. */
  get carry() {
    if (this.look.wheelchair) return "chair"; const own = this.look.carry ?? null; const need = NEEDS[this.pose];
    if (this.pose === "photo") return own === "camera" ? own : "phone";
    return need && (own === null || own === "drink" || own === "phone" || need === "broom") ? need : own;
  }

  face(direction, instant = false) { this.targetAngle = typeof direction === "number" ? direction : (FACE_ANGLE[direction] ?? 0); if (instant) this.angle = this.targetAngle; }

  faceToward(dx, dz) { if (dx || dz) this.face(Math.atan2(dx, dz)); }

  /** Look at a place: eyes, head and a little of the shoulders. `watch()` lets go. */
  watch(x, y, z) { if (x === undefined) this.gaze = null; else (this.gaze ??= new Vector3()).set(x, y, z); }

  /** Numbers of the pictures they wear, for sheets.settle. */
  get layers() { return this._body?.layers ?? NONE; }

  /** How high their eyes are over the floor they stand on. */
  get eyes() { return (this.sight ?? (this.toy ? 1.47 : 1.66) * (this.look.height ?? 1)) * this.size; }

  /** @param {number} dt seconds @param {number} t clock @param {number} speed metres per second */
  update(dt, t, speed = 0) {
    this._t = t; this.speed = speed; this._age += dt; const moving = speed > 0.05;
    // Whoever lays the whole body down or lifts it does so after this, each time.
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0);
    let turn = this.targetAngle - this.angle; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const step = turn * Math.min(1, dt * (moving ? 13 : 6)); this.angle += step; this.root.rotation.y = this.angle;
    if (this.toy) { const { toy } = this; toy.pose = this.pose; toy.angle = toy.targetAngle = 0; toy.afloat = this.afloat; toy.whoop = this.whoop; toy.cue = this.cue; toy.update(dt, t, speed); return; }
    if (!this._body) return;
    // Small in the distance every other step will do, out of sight one in six: the time adds up and nothing is lost.
    this._owed += dt; this._pause -= 1; if (this._pause > 0 && !this._bent && !this.held) return;
    dt = Math.min(this._owed, 0.2); this._owed = 0; this._pause = t - this._shown > 0.7 ? 6 : this._level === 2 ? 2 : 1;
    const { frame, move } = this; let lookX; let lookY;
    if (this.gaze) {
      const { x, y, z } = this.root.position; const low = this.pose === "sit" || this.look.wheelchair ? 0.42 * this.size : 0; const dx = this.gaze.x - x; const dz = this.gaze.z - z; const way = Math.atan2(dx, dz) - this.angle; lookX = Math.atan2(Math.sin(way), Math.cos(way)); lookY = Math.atan2(this.gaze.y - y - this.eyes + low, Math.max(0.3, Math.hypot(dx, dz)));
      // Nobody turns their head like an owl.
      if (Math.abs(lookX) > 1.9) lookX = lookY = undefined; else lookX = clamp(lookX, -1.15, 1.15);
    }
    if (move) {
      move.seat = this.look.wheelchair ? 0.48 : (this.seat ?? (this.pose === "recline" ? 0.36 : this.size < 1 ? 0.39 : 0.46)); move.rail = this.rail;
      const want = this._want ??= {}; want.pose = this.pose; want.speed = speed / this.size; want.heading = this.angle; want.turn = turn * 6; want.carry = this.carry; want.lookX = lookX; want.lookY = lookY; want.cue = this.cue; want.afloat = this.afloat; want.whoop = this.whoop; want.wheelchair = Boolean(this.look.wheelchair);
      try { move.update(dt, t, want); } catch (error) { console.warn("Somebody stands still.", this.pose, want.carry, error); this.move = null; this._stand(t); frame.due = true; this._carry(); this._hold(); return; }
      frame.q.set(move.q); frame.root.set(move.root); const { root } = frame;
      // In the water: who swims has the hips two thirds of a metre over `root`, who treads water has it up to the shoulders.
      if (IN_WATER.has(this.pose)) root[1] -= move.body.hipsY - 0.667; else if (this.afloat?.tread) root[1] -= 0.31 * this.afloat.tread; const { blink = 0, lids = 0, mouth = 0, smile = 0, brow = 0 } = move.face ?? {}; frame.face(Math.max(blink, lids), mouth, smile, brow, this._fx);
    } else this._stand(t);
    if (this._handles) { this._handles.read(); this.mouth.position.set(0, 0, 0); this.lids.rotation.x = 0; }
    frame.due = true; this._carry(); this._hold();
  }

  /** For a photograph: eyes open, the rest as it is. */
  still() { if (this._body) { this.frame.open(); this.frame.due = true; } }

  /** Without recordings: arms down and at ease. */
  _stand(t) {
    const { frame } = this; const h = this._ease ??= new Handles(joints(), frame, this.names); frame.q.fill(0); for (let i = 3; i < frame.q.length; i += 4) frame.q[i] = 1;
    const breath = Math.sin(t * 1.5 + this.phase); h.read(); const o = Object.fromEntries(h.list.map((l) => [l.name, l.o]));
    o.torso.rotation.set(0.02 + breath * 0.006, 0, 0.012); o.head.rotation.set(0.02, 0.06 * Math.sin(t * 0.4 + this.phase), -0.012); o.armL.rotation.set(0.03, -0.12, 0.13); o.armR.rotation.set(-0.02, 0.12, -0.13); o.foreL.rotation.set(-0.24, 0, 0); o.foreR.rotation.set(-0.3, 0, 0);
    o.legL.rotation.set(-0.03, 0.1, 0.035); o.legR.rotation.set(0.02, -0.12, -0.045); o.shinL.rotation.set(0.05, 0, 0); o.shinR.rotation.set(0.01, 0, 0); o.footL.rotation.set(-0.02, 0, -0.035); o.footR.rotation.set(-0.03, 0, 0.045); h.write();
    this.names.forEach((name, i) => { const f = /^(index|middle|ring|little)([123])([LR])$/.exec(name); if (!f) return; const bend = (0.16 + { index: 0, middle: 0.06, ring: 0.1, little: 0.12 }[f[1]]) * (f[2] === "1" ? 0.7 : 1.1) * (f[3] === "L" ? -1 : 1); frame.q[i * 4 + 2] = Math.sin(bend / 2); frame.q[i * 4 + 3] = Math.cos(bend / 2); });
    const every = 2.7 + (this.seed % 23) / 9; const at = ((t + this.phase) % every) / 0.17; frame.face(at < 1 ? Math.sin(at * Math.PI) : 0, 0, 0.12, 0, this._fx);
  }

  /** The thing in hand for the carry of the moment. */
  _carry() {
    const { carry } = this; if (this._has === carry) return; this._has = carry; if (this.held) { this.held.object.removeFromParent(); this.held = null; }
    this.held = handOver(carry, this.look, materials().thing, quality.plain, this.seed); if (this.held) this.body.add(this.held.object);
  }

  /** Bring it to where the hand is. */
  _hold() { const { held, glass, frame } = this; if (!held && !glass.length) return; frame.solve(); for (const g of glass) g.follow(frame); held?.follow(frame, this.move?.grip ?? null, this, this._t); }
}
