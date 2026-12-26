/**
 * Guests, dealers and staff: people of solid cubes (docs/assets/people/vox, who there is stands in cast.json beside it), one mesh and one draw each. A look is plain data;
 * casting.js finds who comes nearest to it, so that the character creator, the walk and the portraits all show the same person.
 *
 *   const who = new Person(look, { fine, size });   who.root is there at once and empty, 1 unit = 1 metre, feet on 0, facing +z;   await who.ready
 *   who.pose = "talk"; who.face("left"); who.watch(x, y, z); who.update(dt, t, speed);   who.dispose()
 *
 * `size` makes somebody smaller or larger than life: the rooms that were furnished for the small figures of before use OLD_ROOMS until they are rebuilt.
 *
 * Look: who (a name of cast.json, else somebody who fits), skin, hair, color, accent (hex), hairstyle, outfit, height (1 = 1.78 m for a man), femme, old, child,
 * beard, and optionally hat (see HATS) + hatColor, glasses ("clear" | "shades"), wheelchair, worn (lanyard, wristband or badge, tinted wornColor) and
 * carry (see CARRIES). `color` dyes the first garment that takes a dye, `accent` the second; `plain` leaves everything as it is.
 *
 * folk.js fetches people, motion.js moves them, figure-rig.js hangs their cubes on the bones, figure-vox.js and figure-face.js paint them, figure-things.js has
 * the hats and what is carried, figure-stuff.js is the material.
 */
import { BufferGeometry, DetachedBindMode, Group, MathUtils, Matrix4, SkinnedMesh, Sphere, Vector3 } from "../../vendor/three.bundle.js";
import { castLook } from "./casting.js";
import { faceState } from "./figure-face.js";
import { Frame } from "./figure-frame.js";
import { Handles, JOINT_NAMES, joints } from "./figure-handles.js";
import { Rig } from "./figure-rig.js";
import { handOver, wornThings } from "./figure-things.js";
import { Skin } from "./figure-vox.js";
import { folk } from "./folk.js";
import { hashString } from "./hash.js";
import { ONLY_MIRROR } from "./post.js";
import { loadHeld } from "./voxel/held.js";

export { CARRIES, HAIRSTYLES, HATS, OUTFITS, POSES } from "./looks.js";
export { lookFromPalette, randomGuest } from "./looks.js";

/** People in rooms whose tables and chairs were made for the figures of before, who were a head shorter. */
export const OLD_ROOMS = 0.84;

const DEFAULT = { skin: 0xe0ac84, hair: 0x2a1c18, hairstyle: "short", outfit: "suit", height: 1, glasses: false, hat: null, beard: false };

// ─── What all of them share ────────────────────────────────────────────────

/** Pixels of height on the screen above which somebody is made of cubes of 1.25 cm, of 2.5 cm, and above which the fine file is worth its bytes. */
const NEAR = 215; const FAR = 115; const CLOSE = 190;
const quality = { plain: false, bias: 1 };
/** How well people are drawn on this machine: a graphics tier's name. Before the first of them stands, or it holds from the next page on. */
export function peopleQuality(tier) { quality.plain = tier === "low"; folk.small = tier === "low"; folk.most = tier === "low" ? 12 : 20; quality.bias = { low: 0.8, medium: 0.9, high: 1, ultra: 1.5 }[tier] ?? 1; }

/** Checks in Node have neither files nor anybody to tell. */
const inPage = typeof document !== "undefined";
const tell = !inPage ? () => {} : (...words) => console.warn(...words);

let mover = null; let shop = null;
/** The files that everybody needs, once. */
function open() {
  shop ??= (async () => {
    const motion = import("./motion.js").then(async (m) => { await m.loadMotion(); return m; }).catch((error) => { tell("People stand still.", error); return null; });
    const [m] = await Promise.all([motion, folk.open(), loadHeld().catch((error) => tell("Hands are empty.", error))]); mover = m;
    // More ways to stand and to talk, once everybody is there.
    if (m && !quality.plain && typeof document !== "undefined") setTimeout(() => m.loadPart("chat").catch(() => {}), 4000); return true;
  })();
  shop.catch((error) => { tell("Nobody is here.", error); shop = null; });
  return shop;
}
/** Whether people can be made at once, without waiting for files. */
export const peopleReady = () => folk.book !== null;

// ─── Person ────────────────────────────────────────────────────────────────

const EMPTY = new BufferGeometry(); const EASE = { blink: 0, mouth: 0, smile: 0.3, brow: 0, eyeX: 0, eyeY: 0 };
/** Hats that go over the hair, not into it. */
const covers = (hat) => !["headset", "flower", "visor", "plume", "veil", "tiara"].includes(hat);
/** Half width and depth of the trunk where arms hang: motion.js keeps the hands out of it. */
const widths = (m) => { const o = {}; for (const part of ["hips", "waist", "chest"]) if (m?.[part]) o[part] = [m[part][0], (m[part][2] - m[part][1]) / 2]; if (m?.thigh) o.thigh = m.thigh; return o.hips && o.waist && o.chest ? o : null; };
const FACE_ANGLE = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
const v = new Vector3(); const still = new Matrix4();
const { clamp } = MathUtils; const NONE = [];
const IN_WATER = new Set(["swim", "paddle", "astride", "tumble"]);
/** Poses in which nobody stands or sits with the feet on the floor. */
const LYING = new Set([...IN_WATER, "sleep", "recline", "kneel", "roll"]);
/** What a pose cannot do without. */
const NEEDS = { drink: "drink", serve: "tray", tray: "tray", phone: "phone", photo: "phone", sweep: "broom" };
/** Milliseconds somebody may be missing before one who is here already steps in for them. */
const PATIENCE = 700;

/** How tall somebody appears in pixels decides how finely they are drawn. */
function pick(renderer, scene, camera) {
  const { who } = this.userData; const { ranges } = who._body.shape;
  // The polished floor shows them dimly: the largest cubes will do.
  if (camera.layers.mask & (1 << ONLY_MIRROR)) { this.geometry.setDrawRange(...ranges[2]); who._shown = who._t; return; }
  v.setFromMatrixPosition(this.matrixWorld).sub(camera.getWorldPosition(who._eye)); const target = renderer.getRenderTarget(); const tall = target ? target.height : renderer.domElement.height;
  const high = camera.isPerspectiveCamera ? (tall * 1.75) / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * Math.max(0.3, v.length())) : tall; const px = high * quality.bias * (who.fine ? 1 : 0.6);
  const level = who.best || px > NEAR ? 0 : px > FAR ? 1 : 2; const [at, n] = ranges[level]; this.geometry.setDrawRange(at, n); who._shown = who._t; who._level = level; if (px > CLOSE) who._close = true;
  who.mesh.material === who.skin.material && who._look();
}
/** The shadow is thrown by the same cubes that are seen: larger ones would stand out of the small ones and dot them with shade. */
function shade() { const { who } = this.userData; const [at, n] = who._body.shape.ranges[who._level ?? 1]; this.geometry.setDrawRange(at, n); }

/** Who stands in the scenes right now, so that twins are rare. */
const worn = new Map();
/** Colour of the first garment -> how many wear it. */
const tones = new Map();
const count = (map, key, by) => { const n = (map.get(key) ?? 0) + by; if (n > 0) map.set(key, n); else map.delete(key); };

export class Person {
  /** `fine: false` is for a crowd on weak hardware: the same person with fewer triangles. `best`: everything at its finest from the start, for a portrait. */
  constructor(look = {}, { fine = true, size = 1, best = false } = {}) {
    this.fine = fine; this.size = size; this.best = best; this.root = new Group(); this.body = new Group(); this.root.add(this.body); this.root.scale.setScalar(size);
    /** How high the seat (or the lounger) is, and what their feet rest on if it is not the floor: metres in their own size. Without one: a chair, or a lounger. */
    this.seat = null; this.rail = null;
    this.angle = 0; this.targetAngle = 0; this.pose = "idle"; this.speed = 0; this._owed = 0; this._pause = 0; this._shown = Infinity; this._level = 0; this._t = 0; this._eye = new Vector3();
    /** Where they look, in the space `root` stands in, or null: see `watch`. */
    this.gaze = null; this.foot = [0.17, 0.17]; this.lids = { rotation: { x: 0 } }; this.mouth = { position: new Vector3() };
    this._joints = joints(); this._bent = false; this._handles = null; this._body = null; this.held = null; this.worn = NONE;
    for (const name of JOINT_NAMES) Object.defineProperty(this, name, { get() { this._bend(); return this._joints[name]; } });
    this.frame = new Frame(); this.frame.before = () => { this._handles?.write(); this._ready(); };
    this.skeleton = this.frame; this.setLook(look);
  }

  setLook(look) {
    this.look = { ...DEFAULT, ...look }; this.seed = hashString(JSON.stringify(look)); this.phase = (this.seed % 628) / 100;
    const turn = this._turn = (this._turn ?? 0) + 1; this._leave(); this.ready = this._dress(turn);
  }

  _leave() { if (!this.id) return; count(worn, this.id, -1); if (this._tone != null) count(tones, this._tone, -1); this.id = this._tone = null; }
  _play(id, tone) { this._leave(); this.id = id; this._tone = tone; count(worn, id, 1); if (tone != null) count(tones, tone, 1); }

  /** Find who fits, fetch them, put them on. Whoever cannot be had is played by the next best. */
  async _dress(turn) {
    const gone = () => this._turn !== turn || this.gone;
    try { await open(); } catch { this._again(turn); return; }
    let standIn = 0; const helpOut = () => { if (gone() || this._body) return; const other = castLook({ ...this.look, who: null }, folk.book, { seed: this.seed, only: folk.here }); const body = other.id && folk.body(other.id); if (body?.figure) this._wear(body, other.dyes); };
    for (let tries = 0; tries < 4 && !gone(); tries += 1) {
      const { id, dyes } = castLook(this.look, folk.book, { seed: this.seed, worn: worn.size >= folk.most ? null : worn, without: folk.missing, only: worn.size >= folk.most ? worn : null, tones }); if (!id) break;
      this._play(id, dyes.tone); clearTimeout(standIn);
      // Nobody waits long before an empty place: somebody of the same kind who is here already stands there meanwhile.
      standIn = setTimeout(helpOut, PATIENCE);
      try { const [body] = await Promise.all([folk.fetch(id, { large: this.best && !folk.small }), mover?.loadFor(this.pose).catch(() => {})]); clearTimeout(standIn); if (!gone()) this._wear(body, dyes); return; } catch (error) { tell(`${id} is played by somebody else.`, error); }
    }
    clearTimeout(standIn); if (gone()) return;
    // Whoever comes first fills the place.
    const look = () => { helpOut(); if (inPage && !gone() && !this._body) setTimeout(look, 600); }; look(); this._again(turn);
  }

  /** Files that did not come are asked for again after a while: the line may have been down. */
  _again(turn) {
    if (!inPage) return; this._waits = Math.min(60000, (this._waits ?? 3000) * 2);
    setTimeout(() => { if (this._turn !== turn || this.gone) return; folk.missing.clear(); this._leave(); this._dress(turn); }, this._waits * (0.8 + 0.4 * ((this.seed % 97) / 97)));
  }

  _wear(body, dyes) {
    this._shed(); this._body = body; body.worn += 1; const { figure, shape } = body; this.skin = new Skin(shape, { look: this.look, dyes, who: body.who, seed: this.seed }, { plain: quality.plain });
    if (!this.mesh) {
      this.mesh = new SkinnedMesh(EMPTY, this.skin.material); this.mesh.bindMode = DetachedBindMode; this.mesh.bind(this.frame, still); this.mesh.userData.who = this; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false;
      this.mesh.onBeforeRender = pick; this.mesh.onBeforeShadow = shade; this.mesh.raycast = () => {}; this.body.add(this.mesh);
    }
    this.mesh.material = this.skin.material; this.mesh.geometry = shape.geometry; this._close = false; this._asked = false;
    // As tall as the look says, within what a body can be stretched without looking stretched.
    this.stretch = clamp((1.78 * (this.look.height ?? 1)) / figure.tall, 0.95, 1.06); if (this.look.child) this.stretch = 1; this.body.scale.setScalar(this.stretch);
    this.tall = figure.tall * this.stretch; this.sight = figure.anchors.eyes[1] * this.stretch; this.mesh.boundingSphere = new Sphere(new Vector3(0, figure.tall * 0.52, 0), figure.tall * 0.82);
    this.foot = figure.foot; this.names = figure.bones; this.frame.fit(figure.joints, figure.parents); const { measures } = shape; const rig = this.frame.rig = new Rig(shape.slots, figure, measures, mover?.MOTION.hands); rig.hat = Boolean(this.look.hat) && !figure.hatted && covers(this.look.hat);
    this.move = mover ? new mover.Mover({ joints: figure.joints, sex: figure.sex === "c" ? "m" : figure.sex, seed: this.seed, old: Boolean(this.look.old), girth: figure.girth, width: widths(measures) }) : null; if (this.move && measures.sit) this.move.sits = measures.sit;
    this.worn = wornThings(figure, this.look, quality.plain); for (const g of this.worn) this.body.add(g.object); this._has = undefined; this.held?.object.removeFromParent(); this.held = null;
    this._handles = null; if (this._bent) this._bend(); this.update(0.0001, this._t ?? 0, this.speed);
  }

  _shed() { const { _body: body } = this; if (!body) return; body.worn -= 1; body.left = performance.now(); this._body = null; this.skin?.dispose(); this.skin = null; this.frame.rig = null; for (const g of this.worn) g.object.removeFromParent(); this.worn = NONE; }

  dispose() { this.gone = true; this._leave(); this.root.removeFromParent(); this._shed(); this.frame.dispose(); }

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

  /** How high their eyes are over the floor they stand on. */
  get eyes() { return (this.sight ?? 1.66 * (this.look.height ?? 1)) * this.size; }

  /** Half way between two bones, in the space `root` stands in; null before anybody is there. */
  between(a, b, out) {
    if (!this._body) return null; this.frame.update(); const { at } = this.frame; const i = this.names.indexOf(a) * 3; const j = this.names.indexOf(b) * 3; if (i < 0 || j < 0) return null;
    const k = this.stretch * this.size; const c = Math.cos(this.angle) * k; const s = Math.sin(this.angle) * k; const x = (at[i] + at[j]) / 2; const z = (at[i + 2] + at[j + 2]) / 2; const { position } = this.root;
    return out.set(position.x + x * c + z * s, position.y + ((at[i + 1] + at[j + 1]) / 2) * k, position.z - x * s + z * c);
  }

  /** Where both feet are, for the dark under them: x, height over the floor, z and which way they point, in the space `root` stands in; null before anybody is there. */
  get soles() {
    const { frame, root, _body: body } = this; if (!body || !frame.way) return null; const out = this._soles ??= [[0, 0, 0, 0], [0, 0, 0, 0]]; const k = this.stretch * this.size; const c = Math.cos(this.angle) * k; const s = Math.sin(this.angle) * k; const { at } = frame;
    [["footL", "toeL"], ["footR", "toeR"]].forEach(([foot, toe], i) => {
      const a = this.names.indexOf(foot) * 3; const b = this.names.indexOf(toe) * 3; const x = at[a] * 0.35 + at[b] * 0.65; const z = at[a + 2] * 0.35 + at[b + 2] * 0.65; const o = out[i];
      o[0] = root.position.x + x * c + z * s; o[1] = Math.max(0, Math.min(at[a + 1] - frame.joints[a + 1], at[b + 1] - frame.joints[b + 1]) * k); o[2] = root.position.z - x * s + z * c; o[3] = this.angle + Math.atan2(at[b] - at[a], at[b + 2] - at[a + 2]);
    });
    return out;
  }

  /** @param {number} dt seconds @param {number} t clock @param {number} speed metres per second */
  update(dt, t, speed = 0) {
    this._t = t; this.speed = speed; const moving = speed > 0.05;
    // Whoever lays the whole body down or lifts it does so after this, each time.
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0);
    let turn = this.targetAngle - this.angle; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const step = turn * Math.min(1, dt * (moving ? 13 : 6)); this.angle += step; this.root.rotation.y = this.angle;
    if (!this._body || !this.skin) return;
    if (this._close) this._nearer(); if (this.skin.version !== this._body.shape.version) this._edit();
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
      const k = this.stretch; move.seat = (this.look.wheelchair ? 0.48 : (this.seat ?? (this.pose === "recline" ? 0.36 : this.size < 1 ? 0.39 : 0.46))) / k; move.rail = this.rail === null ? null : this.rail / k;
      const want = this._want ??= {}; want.pose = this.pose; want.speed = speed / this.size / k; want.heading = this.angle; want.turn = turn * 6; want.carry = this.carry; want.lookX = lookX; want.lookY = lookY; want.cue = this.cue; want.afloat = this.afloat; want.whoop = this.whoop; want.wheelchair = Boolean(this.look.wheelchair);
      try { move.update(dt, t, want); } catch (error) { tell("Somebody stands still.", this.pose, want.carry, error); this.move = null; this._stand(t); frame.due = true; this._carry(); this._hold(); return; }
      frame.q.set(move.q); frame.root.set(move.root); if (move.at) frame.from.set(move.at); const { root } = frame;
      // In the water: who swims has the hips two thirds of a metre over `root`, who treads water has it up to the shoulders.
      if (IN_WATER.has(this.pose)) root[1] -= move.body.hipsY - 0.667; else if (this.afloat?.tread) root[1] -= 0.31 * this.afloat.tread;
    } else this._stand(t);
    if (this._handles) { this._handles.read(); this.mouth.position.set(0, 0, 0); this.lids.rotation.x = 0; }
    frame.due = true; this._carry(); this._hold();
  }

  /** The body has got finer cubes. */
  _edit() { const { shape } = this._body; this.mesh.geometry = shape.geometry; this.skin.fit(); this.frame.rig = this.frame.rig.for(shape.slots); }

  /** The fine file, as soon as it is here; nobody else needs to wait. */
  _nearer() {
    const body = this._body; if (body.large || this._asked || folk.small || folk.crowded) return; this._asked = true;
    folk.fetch(body.id, { large: true }).catch(() => {});
  }

  /** Paint the face as it is now, or as `expression` (see faceState) has it; only for whoever is seen, and only what changed. */
  _look() { if (this._level > 1) return; if (this.expression) { this.skin.face(this.expression); return; } const open = this.mouth.position.y / -0.03; const own = this.move?.face; const face = own ? { ...own, mouth: Math.max(own.mouth, open) } : { ...EASE, mouth: open }; this.skin.face(faceState(face, { round: this.move?.round ?? 0, still: this._eyesOpen })); }

  /** For a photograph: eyes open, the rest as it is. */
  still() { if (this._body) { this._eyesOpen = true; this.move?.open?.(); if (this.move?.at) this.frame.from.set(this.move.at); this.frame.due = true; } }

  /** Without recordings: arms down and at ease. */
  _stand(t) {
    const { frame } = this; const h = this._ease ??= new Handles(joints(), frame, this.names); frame.q.fill(0); for (let i = 3; i < frame.q.length; i += 4) frame.q[i] = 1;
    const breath = Math.sin(t * 1.5 + this.phase); h.read(); const o = Object.fromEntries(h.list.map((l) => [l.name, l.o]));
    o.torso.rotation.set(0.02 + breath * 0.006, 0, 0.012); o.head.rotation.set(0.02, 0.06 * Math.sin(t * 0.4 + this.phase), -0.012); o.armL.rotation.set(0.03, -0.12, 0.13); o.armR.rotation.set(-0.02, 0.12, -0.13); o.foreL.rotation.set(-0.24, 0, 0); o.foreR.rotation.set(-0.3, 0, 0);
    o.legL.rotation.set(-0.03, 0.1, 0.035); o.legR.rotation.set(0.02, -0.12, -0.045); o.shinL.rotation.set(0.05, 0, 0); o.shinR.rotation.set(0.01, 0, 0); o.footL.rotation.set(-0.02, 0, -0.035); o.footR.rotation.set(-0.03, 0, 0.045); h.write();
    this.names.forEach((name, i) => { const f = /^(index|middle|ring|little)([123])([LR])$/.exec(name); if (!f) return; const bend = (0.16 + { index: 0, middle: 0.06, ring: 0.1, little: 0.12 }[f[1]]) * (f[2] === "1" ? 0.7 : 1.1) * (f[3] === "L" ? -1 : 1); frame.q[i * 4 + 2] = Math.sin(bend / 2); frame.q[i * 4 + 3] = Math.cos(bend / 2); });
  }

  /** The thing in hand for the carry of the moment. */
  _carry() {
    const { carry } = this; if (this._has === carry) return; this._has = carry; if (this.held) { this.held.object.removeFromParent(); this.held = null; }
    this.held = handOver(carry, this.look, quality.plain, this.seed); if (this.held) this.body.add(this.held.object);
  }

  /** Whoever bends the joints after `update` calls this at last, so that hats, glasses, gloves and what is in the hand come along. */
  settle() { if (!this._body) return; this.frame.due = true; this.frame.update(); this._hold(); }

  /** What the cubes must know beyond the bones: which hands, and where the floor is. */
  _ready() {
    const { rig } = this.frame; if (!rig) return; const { move } = this; rig.now = this._t; const fists = this.look.gloves !== undefined && this.look.gloves !== null; const lies = LYING.has(this.pose) || this.afloat || this._handles || this.body.position.y || this.body.rotation.x || this.body.rotation.z; rig.floor = lies ? null : this.rail === null ? 0 : this.rail / (this.stretch || 1);
    for (let s = 0; s < 2; s += 1) rig.hands[s] = fists ? mover.MOTION.hands.fist : (move?.hands[s].want ?? null);
  }

  /** Bring it to where the hand is. */
  _hold() { const { held, worn: on, frame } = this; if (!held && !on.length) return; frame.solve(); for (const g of on) g.follow(frame); held?.follow(frame, this.move?.grip ?? null, this, this._t); }
}
