/**
 * Guests, dealers and staff: one skinned mesh and one draw call a person, with
 * a jointed rig that walks, deals, dances, sits, gossips and falls asleep. A look
 * is plain data, so the character creator, the overworld and the portraits all
 * use the same person. figure-head.js and figure-body.js do the modelling.
 *
 * Look: skin, hair, color, accent (hex), hairstyle, outfit, height, build, and
 * optionally hat (see HATS) + hatColor, glasses ("clear" | "shades"), beard (true or
 * "full" | "short" | "goatee" | "moustache" | "handlebar" | "stubble"), old,
 * femme, belly, streak (hex), wheelchair, worn (lanyard, wristband or badge, tinted
 * wornColor) and carry (see CARRIES).
 */
import { Bone, BufferGeometry, Group, MathUtils, Matrix4, Quaternion, Skeleton, SkinnedMesh, Sphere, Vector3 } from "../../vendor/three.bundle.js";
import { PAL, finishMaterial, hash2, hashString } from "./kit.js";
import { B, Sculptor } from "./figure-mesh.js";
import { ANKLE, ELBOW, HIP, KNEE, POSE_PROPS, SHOULDER, frameOf, propRest, sculptBody, sculptCarry, sculptChair } from "./figure-body.js";
import { EYE, sculptHead } from "./figure-head.js";

export const OUTFITS = [
  "tux", "suit", "dealer", "gown", "cocktail", "polo", "aloha", "swim", "security", "valet",
  "chef", "hoodie", "showgirl", "concierge", "biker", "robe",
  "tourist", "tee", "jersey", "bachelor", "bride", "bridesmaid", "sundress", "cowboy", "jumpsuit", "business", "server", "housekeeper", "lifeguard", "knight", "boxer",
];
export const HATS = ["cap", "pillbox", "fedora", "chef", "plume", "sunhat", "headset", "cowboy", "bucket", "beanie", "tophat", "visor", "tiara", "veil", "flower", "helm", "nemes", "jester"];
export const HAIRSTYLES = [
  "short", "side", "long", "bun", "curly", "ponytail", "buzz", "bald", "swept", "afro",
  "bob", "wavy", "pixie", "locs", "braid", "updo", "pomp", "balding",
];
export const CARRIES = ["suitcase", "bag", "shopping", "drink", "tray", "phone", "camera", "balloon", "towel", "cane", "broom"];
export const POSES = [
  "idle", "deal", "play", "sit", "cheer", "dance", "drink", "wave", "serve", "guard",
  "phone", "photo", "lean", "clap", "talk", "point", "look_up", "sleep", "tray", "sweep", "kneel", "recline", "swim",
  "paddle", "surf", "astride", "tumble",
];

const DEFAULT = {
  skin: 0xe0ac84, hair: 0x2a1c18, hairstyle: "short", outfit: "suit", color: 0x24222e, accent: PAL.gold,
  height: 1, build: 1, glasses: false, hat: null, beard: false,
};

// ─── Bodies ────────────────────────────────────────────────────────────────

const HEAD = 1.09;
/** The skull is modelled clear of the collar, then sat down into it. */
const SETTLE = 0.05;
const PARENT = { torso: null, head: "torso", armL: "torso", armR: "torso", legL: null, legR: null, foreL: "armL", foreR: "armR", shinL: "legL", shinR: "legR", footL: "shinL", footR: "shinR", lids: "head", eyeL: "head", eyeR: "head", mouth: "head", tail: "head", prop: null, base: null };
const NAMES = Object.keys(B);
const rests = (f, carry) => ({
  torso: [0, HIP, 0], head: [0, HEAD, 0], armL: [f.sx, SHOULDER, 0], armR: [-f.sx, SHOULDER, 0], foreL: [f.sx, ELBOW, 0], foreR: [-f.sx, ELBOW, 0],
  legL: [f.lx, HIP, 0], legR: [-f.lx, HIP, 0], shinL: [f.lx, KNEE, 0], shinR: [-f.lx, KNEE, 0], footL: [f.lx, ANKLE, 0], footR: [-f.lx, ANKLE, 0],
  lids: [0, EYE.y, EYE.z], eyeL: [EYE.x, EYE.y, EYE.z], eyeR: [-EYE.x, EYE.y, EYE.z], mouth: [0, 1.197, 0.15], tail: [0, 1.4, -0.17],
  prop: carry === "chair" ? [0, 0.27, -0.03] : propRest(carry, f).at, base: [0, 0, 0],
});

const KEPT = 180;
const bodies = new Map();
/** Share of its columns a figure keeps where every triangle counts. */
const COARSE = 0.6;
/** The finished person for a look, kept for the last couple of rooms. */
function bodyOf(look, fine) {
  const key = `${fine}${JSON.stringify(look)}`;
  let body = bodies.get(key);
  bodies.delete(key);
  if (!body) {
    const f = frameOf(look);
    const s = new Sculptor(fine ? 1 : COARSE);
    sculptBody(s, look, f);
    sculptHead(s, look, f);
    if (look.wheelchair) sculptChair(s, look, f); else if (look.carry) sculptCarry(s, look, f);
    body = { geometry: s.finish(), f };
    if (bodies.size >= KEPT) { const [oldest, old] = bodies.entries().next().value; old.geometry.dispose(); bodies.delete(oldest); }
  }
  bodies.set(key, body);
  return body;
}

// ─── Joint sheet ───────────────────────────────────────────────────────────

/** Where each joint's angles live in a pose: three numbers each, then the loose ones. */
const TORSO = 0; const NECK = 3; const ARM_L = 6; const FORE_L = 9; const ARM_R = 12; const FORE_R = 15;
const LEG_L = 18; const SHIN_L = 21; const LEG_R = 24; const SHIN_R = 27; const FOOT_L = 30; const FOOT_R = 33;
const LIFT = 36; const SHIFT = 37; const MOUTH = 38; const LIDS = 39; const TIP = 40; const SIZE = 41;
const SHEET = [["torso", TORSO], ["head", NECK], ["armL", ARM_L], ["foreL", FORE_L], ["armR", ARM_R], ["foreR", FORE_R], ["legL", LEG_L], ["shinL", SHIN_L], ["legR", LEG_R], ["shinR", SHIN_R], ["footL", FOOT_L], ["footR", FOOT_R]];
const P = new Float32Array(SIZE);
const W = new Float32Array(SIZE);
const put = (at, x, y = 0, z = 0, J = P) => { J[at] = x; J[at + 1] = y; J[at + 2] = z; };

const UPPER = SHOULDER - ELBOW; const FORE = 0.205;
const v = new Vector3(); const pole = new Vector3(); const upper = new Vector3(); const fore = new Vector3(); const q = new Quaternion();
/** How far a full figure pushes the hands out in front of it. */
let girth = 0;
/**
 * Put a hand somewhere: `d` 1 left, -1 right, target measured from the middle of
 * the hips, x counted outward from the body's centre on that hand's side. The
 * elbow points along (ex outward, ey, ez).
 */
function reach(sx, d, x, y, z, ex = 0.5, ey = -1, ez = -0.3, J = P) {
  if (z > 0.12 && y < 0.42) z += girth;
  v.set((x - sx) * d, y - (SHOULDER - HIP), z);
  const dist = MathUtils.clamp(v.length(), 0.06, UPPER + FORE - 0.004);
  v.normalize();
  pole.set(ex * d, ey, ez).addScaledVector(v, -(ex * d * v.x + ey * v.y + ez * v.z)).normalize();
  const a = Math.acos(MathUtils.clamp((UPPER * UPPER + dist * dist - FORE * FORE) / (2 * UPPER * dist), -1, 1));
  upper.copy(v).multiplyScalar(Math.cos(a)).addScaledVector(pole, Math.sin(a));
  fore.copy(v).multiplyScalar(dist).addScaledVector(upper, -UPPER).divideScalar(FORE);
  const rz = Math.asin(MathUtils.clamp(upper.x, -1, 1)); const rx = Math.atan2(-upper.z, -upper.y);
  const bend = Math.acos(MathUtils.clamp(fore.dot(upper), -1, 1));
  fore.addScaledVector(upper, -fore.dot(upper));
  const side = fore.x * Math.cos(rz) + fore.y * Math.sin(rz) * Math.cos(rx) + fore.z * Math.sin(rz) * Math.sin(rx);
  const ahead = -fore.y * Math.sin(rx) + fore.z * Math.cos(rx);
  const at = d > 0 ? ARM_L : ARM_R;
  put(at, rx, bend > 0.02 ? Math.atan2(side, ahead) : 0, rz, J);
  put(at + 3, -bend, 0, 0, J);
}

const { clamp, lerp } = MathUtils;
const wave = (x) => Math.sin(x);
/** A pulse: 0 most of the time, easing to 1 for a moment each cycle. */
const pulse = (x, sharp = 8) => Math.max(0, Math.sin(x)) ** sharp;
const plateau = (x) => clamp(Math.sin(x) * 2.4, -1, 1);

// ─── Person ────────────────────────────────────────────────────────────────

const FACE_ANGLE = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
const EMPTY = new BufferGeometry();
/** Two hands' worth of poses that a carried thing must not interrupt. */
const HANDS_FULL = new Set(["deal", "play", "cheer", "clap", "photo", "phone", "sweep", "serve", "tray", "drink", "recline", "swim", "paddle", "surf", "astride", "tumble"]);
const SEATED = new Set(["sit", "sleep"]);
const LONG = new Set(["gown", "bride", "robe"]);

export class Person {
  /** `fine: false` is for a crowd on weak hardware: the same figure with fewer triangles. */
  constructor(look = {}, { fine = true } = {}) {
    this.fine = fine;
    this.root = new Group();
    this.body = new Group();
    this.root.add(this.body);
    this.angle = 0;
    this.targetAngle = 0;
    this.pose = "idle";
    this.speed = 0;
    this._joints = new Float32Array(SIZE);
    const bones = NAMES.map((name) => { const bone = new Bone(); bone.name = name; this[name] = bone; return bone; });
    this.armL.rotation.order = this.armR.rotation.order = "XZY";
    this.mesh = new SkinnedMesh(EMPTY, finishMaterial("figure"));
    this.skeleton = new Skeleton(bones, bones.map(() => new Matrix4()));
    this.mesh.bind(this.skeleton, new Matrix4());
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.7);
    this.body.add(this.mesh);
    this.setLook(look);
  }

  setLook(look) {
    this.look = { ...DEFAULT, ...look };
    this.seed = hashString(JSON.stringify(look));
    this.phase = (this.seed % 628) / 100;
    this._stride = this.phase;
    this._blend = 0; this._age = 0; this._gaze = 0; this._glance = 0; this._roll = 0;
    this._fitted = undefined;
    this.root.scale.setScalar(this.look.height);
    this._fit();
  }

  /** Bodies are shared and stay; the joints' texture is this person's own. */
  dispose() {
    this.root.removeFromParent();
    this.skeleton.dispose();
  }

  /** What is in hand right now: the look's own, or what the pose cannot do without. */
  get carry() {
    if (this.look.wheelchair) return "chair";
    const own = this.look.carry ?? null; const need = POSE_PROPS[this.pose];
    if (this.pose === "photo") return own === "camera" ? own : "phone";
    return need && (own === null || own === "drink" || own === "phone" || need === "broom") ? need : own;
  }

  /** Set the skeleton out for this build and whatever is being carried. */
  _fit() {
    const carry = this.carry;
    if (this._fitted === carry) return;
    this._fitted = carry;
    this._body = null;
    const { wheelchair, ...worn } = this.look;
    this._wear = wheelchair ? { ...worn, wheelchair, carry: undefined } : { ...worn, carry: carry ?? undefined };
    const f = this.frame = frameOf(this._wear);
    const rest = rests(f, carry);
    const on = { ...PARENT, prop: carry === "chair" ? null : propRest(carry, f).on };
    NAMES.forEach((name, i) => {
      const parent = on[name]; const [x, y, z] = rest[name]; const from = parent ? rest[parent] : [0, 0, 0];
      (parent ? this[parent] : this.mesh).add(this[name]);
      this[name].position.set(x - from[0], y - from[1] - (name === "head" ? SETTLE : 0), z - from[2]);
      this[name].rotation.set(0, 0, 0);
      this.skeleton.boneInverses[i].makeTranslation(-x, -y, -z);
    });
  }

  face(direction, instant = false) {
    this.targetAngle = typeof direction === "number" ? direction : (FACE_ANGLE[direction] ?? 0);
    if (instant) this.angle = this.targetAngle;
  }

  faceToward(dx, dz) { if (dx || dz) this.face(Math.atan2(dx, dz)); }

  /** @param {number} dt seconds @param {number} t clock @param {number} speed tiles per second */
  update(dt, t, speed = 0) {
    this._fit();
    if (!this._body) { this._body = bodyOf(this._wear, this.fine); this.mesh.geometry = this._body.geometry; }
    const moving = speed > 0.05;
    const fresh = this._age === 0;
    this._age += dt;

    // The head turns first and the body follows it round.
    let turn = this.targetAngle - this.angle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.angle += turn * Math.min(1, dt * (moving ? 13 : 8));
    this.root.rotation.y = this.angle;

    this._blend += ((moving ? 1 : 0) - this._blend) * Math.min(1, dt * 11);
    const w = this._blend;
    const clock = t + this.phase;
    P.fill(0);
    girth = this.frame.belly * 0.05 + Math.max(0, this.frame.b - 1) * 0.13;
    this._stand(clock);
    if (this.pose !== "idle") this._act(this.pose, clock);
    this._hold(P, clock, 0);
    if (this.afloat) this._afloat(clock, this.afloat);
    if (this.whoop) this._whoop(clock);
    if (w > 0.01) {
      W.fill(0);
      this._walk(speed, dt);
      this._hold(W, clock, 1);
      for (let i = 0; i < SIZE; i += 1) P[i] = lerp(P[i], W[i], w);
    }
    if (this.look.old) { P[TORSO] += 0.12; P[NECK] -= 0.08; }

    const j = this._joints;
    const follow = fresh ? 1 : 1 - Math.exp(-dt * (moving ? 34 : 13));
    for (let i = 0; i < SIZE; i += 1) j[i] += (P[i] - j[i]) * follow;
    for (const [name, at] of SHEET) this[name].rotation.set(j[at], j[at + 1], j[at + 2]);
    // Boxing gloves hang from the shoulder bone at arm's length, so keep that arm straight.
    if (this.armL.children.length > 1) { this.foreL.rotation.set(0, 0, 0); this.foreR.rotation.set(0, 0, 0); }
    this.body.position.set(j[SHIFT], j[LIFT], 0);

    this._look(dt, clock, turn, w, j);
    this._swing(clock, w, speed, dt, j);
  }

  /** Eyes, lids and mouth: a glance about, a blink every few seconds. */
  _look(dt, clock, turn, w, j) {
    const { seed } = this;
    const busy = this.pose !== "idle" && this.pose !== "sit" && this.pose !== "guard" && this.pose !== "lean";
    const about = (hash2(seed, Math.floor(clock / 4.3)) - 0.5) * (busy ? 0.2 : 1.05) * (1 - w);
    const eye = (hash2(seed, Math.floor(clock / 1.7), 3) - 0.5) * 0.62;
    const ease = 1 - Math.exp(-dt * 3.4);
    this._gaze += (about - this._gaze) * ease;
    this._glance += (eye - this._glance) * Math.min(1, dt * 16);
    this.head.rotation.y += this._gaze + clamp(turn, -1.1, 1.1) * 0.55;
    const across = clamp(this._glance + clamp(turn, -1, 1) * 0.3, -0.36, 0.36);
    this.eyeL.rotation.y = this.eyeR.rotation.y = across;
    this.eyeL.rotation.x = this.eyeR.rotation.x = clamp(j[NECK] * 0.35, -0.12, 0.2);
    const every = 2.7 + (seed % 23) / 9; const at = (clock % every) / 0.17;
    const blink = this._age > 0.6 && at < 1 ? Math.sin(at * Math.PI) : 0;
    this.lids.rotation.x = Math.max(blink, j[LIDS]) * 1.0;
    this.mouth.position.set(0, 1.197 - HEAD - j[MOUTH] * 0.03, 0.15 + j[MOUTH] * 0.007);
  }

  /** Things that swing: hair, the case behind you, the balloon above. */
  _swing(clock, w, speed, dt, j) {
    const { prop, tail } = this; const step = this._stride;
    tail.rotation.set(-j[NECK] * 0.8 - j[TORSO] - 0.16 * w - Math.abs(wave(step)) * 0.06 * w, 0, wave(step) * 0.09 * w - this._gaze * 0.1 + wave(clock * 1.1) * 0.015 - j[NECK + 2] * 0.8);
    prop.rotation.set(0, 0, 0);
    switch (this._fitted) {
      case "drink": case "tray": case "phone": case null:
        // Kept level whatever the arm is doing.
        prop.quaternion.copy(this.torso.quaternion).multiply(this.armR.quaternion).multiply(this.foreR.quaternion).invert();
        if (j[TIP]) prop.quaternion.multiply(q.setFromAxisAngle(v.set(1, 0, 0), j[TIP]));
        break;
      case "suitcase":
        prop.rotation.x = 0.62 * w; prop.position.set(-this.frame.sx - 0.06, -j[LIFT], lerp(-0.1, -0.46, w)); break;
      case "balloon": {
        const sway = clock * 0.8;
        prop.position.set(-this.frame.sx - 0.02 + wave(sway) * 0.07 + wave(sway * 2.3) * 0.02, 1.95 + wave(sway * 1.3) * 0.025 - 0.1 * w, 0.02 + Math.cos(sway * 0.9) * 0.05 - 0.4 * w);
        prop.rotation.set(-0.35 * w + Math.cos(sway) * 0.05, 0, -wave(sway) * 0.09); break;
      }
      case "cane": { const swing = w * clamp(wave(step), -1, 1); prop.position.set(-this.frame.sx - 0.05, Math.max(0, -Math.cos(step)) * 0.03 * w - j[LIFT], 0.16 + 0.1 * w); prop.rotation.x = -swing * 0.34; break; }
      case "camera": {
        const up = this.pose === "photo" ? 1 - w : 0; const raise = 0.9 + 0.1 * Math.min(1, pulse(clock * 0.8, 0.5) * 2);
        prop.position.set(0, lerp(0.79, 1.3, up * raise) - HIP, lerp(0.19, 0.31, up)); prop.rotation.x = up ? 0 : 0.14; break;
      }
      case "broom": prop.position.set(0, 0.06, 0.3); prop.rotation.set(this.pose === "sweep" ? wave(clock * 2.6) * 0.2 : 0, 0, this.pose === "sweep" ? Math.cos(clock * 2.6) * 0.13 : 0); break;
      case "bag": prop.rotation.set(wave(step) * 0.13 * w, 0, 0.03 + Math.abs(wave(step)) * 0.05 * w); break;
      case "shopping": prop.quaternion.copy(this.torso.quaternion).multiply(this.armL.quaternion).multiply(this.foreL.quaternion).invert(); prop.quaternion.multiply(q.setFromAxisAngle(v.set(1, 0, 0), wave(step) * 0.18 * w)); break;
      case "chair": this._roll += (dt * speed) / 0.27; prop.rotation.x = this._roll; prop.position.y = 0.27; break;
      default: break;
    }
  }

  /** Walk or run: feet roll heel to toe and the stance foot stays on the floor. */
  _walk(speed, dt) {
    const run = clamp((speed - 4.4) / 2.6, 0, 1);
    const stride = clamp(0.24 + speed * 0.11, 0.3, 0.74) + clamp((speed - 3) / 3, 0, 1) * 0.22;
    // Quick feet, up to a point: past it the rest of the distance goes by in the air.
    const rate = Math.min((speed * Math.PI) / (2 * 0.5 * Math.sin(stride)), 9.4 + speed * 1.35);
    this._stride += dt * rate;
    const a = this._stride;
    if (this.look.wheelchair) {
      this._seat(W);
      const push = wave(a * 0.5); const reachZ = 0.05 + push * 0.13;
      put(TORSO, 0.1 + push * 0.07, 0, 0, W); put(NECK, -0.06 - push * 0.05, 0, 0, W);
      for (const d of [1, -1]) reach(this.frame.sx, d, this.frame.sx + 0.05, 0.0 + Math.cos(a * 0.5) * 0.03, reachZ, 1, 0, -0.8, W);
      return;
    }
    let ground = -1;
    for (const [d, leg, shin, foot] of [[1, LEG_L, SHIN_L, FOOT_L], [-1, LEG_R, SHIN_R, FOOT_R]]) {
      const s = d * wave(a); const lift = Math.max(0, -d * Math.cos(a));
      const hip = s * stride - 0.05 - lift * stride * 0.35; const knee = 0.06 + lift ** 1.3 * stride * (1.5 + run * 0.6) + Math.max(0, s) * stride * 0.34;
      put(leg, hip, 0, 0, W); put(shin, knee, 0, 0, W);
      // Heel first when it lands, up on the toes when it leaves.
      put(foot, -(hip + knee) + Math.max(0, s) ** 2 * 0.85 * stride - Math.max(0, -s) ** 3 * 0.5 * stride + lift * 0.2, 0, 0, W);
      const reachDown = (HIP - KNEE) * Math.cos(hip) + (KNEE - ANKLE) * Math.cos(hip + knee) + 0.05 * Math.max(0, s) ** 2 * stride;
      ground = Math.max(ground, reachDown);
    }
    W[LIFT] = ground - (HIP - ANKLE) + run * Math.abs(Math.cos(a)) * 0.05;
    W[SHIFT] = 0;
    const swing = stride * (0.72 + run * 0.3); const bend = 0.22 + run * 1.15;
    put(ARM_L, -wave(a) * swing + 0.05, 0.1, 0.09 + run * 0.08, W); put(ARM_R, wave(a) * swing + 0.05, -0.1, -0.09 - run * 0.08, W);
    put(FORE_L, -bend - Math.max(0, wave(a)) * 0.42 * stride, 0, 0, W); put(FORE_R, -bend - Math.max(0, -wave(a)) * 0.42 * stride, 0, 0, W);
    put(TORSO, 0.045 + run * 0.16, wave(a) * 0.09, Math.cos(a) * 0.025, W);
    put(NECK, -0.03 - run * 0.1, -wave(a) * 0.07, -Math.cos(a) * 0.02, W);
    W[MOUTH] = run * 0.25;
  }

  /** Standing about: breath, weight moving from hip to hip, and a habit or two. */
  _stand(t) {
    const { sx } = this.frame; const { seed } = this;
    const breath = wave(t * 1.55);
    if (this.look.wheelchair) { this._seat(P); this._rested(t, breath); return; }
    const lean = plateau(t * 0.31) * (1 - 0.4 * ((seed >> 4) % 2));
    put(TORSO, 0.012 + breath * 0.012, lean * -0.05, lean * -0.045); put(NECK, 0.03 - breath * 0.008, 0, lean * 0.05);
    P[SHIFT] = lean * 0.016; P[LIFT] = -0.004 - Math.abs(lean) * 0.002;
    // A long hem hides the knees, so they stay straight under it.
    const knee = LONG.has(this.look.outfit) ? 0.2 : 1;
    const slack = [Math.max(0, -lean) * knee, Math.max(0, lean) * knee];
    put(LEG_L, -slack[0] * 0.2, slack[0] * 0.16, -lean * 0.03 + 0.03); put(LEG_R, -slack[1] * 0.2, -slack[1] * 0.16, -lean * 0.03 - 0.03);
    put(SHIN_L, slack[0] * 0.34); put(SHIN_R, slack[1] * 0.34);
    put(FOOT_L, -slack[0] * 0.14, 0, -0.03); put(FOOT_R, -slack[1] * 0.14, 0, 0.03);
    put(ARM_L, 0.04 + breath * 0.012, -0.14, 0.11 + breath * 0.012); put(ARM_R, 0.04 + breath * 0.012, 0.14, -0.11 - breath * 0.012);
    put(FORE_L, -0.24); put(FORE_R, -0.24);
    if (this.pose !== "idle" || this._fitted) return;
    // How they like to stand.
    const habit = seed % 6;
    if (habit === 1) reach(sx, 1, sx + 0.005, 0.1, 0.045, 1, -0.1, -0.35);
    else if (habit === 2) { reach(sx, 1, 0.03, 0.03, 0.18); reach(sx, -1, 0.02, 0.045, 0.185); }
    else if (habit === 3) { reach(sx, 1, 0.03, 0.235, 0.17, 0.8, -1, 0.3); reach(sx, -1, 0.03, 0.2, 0.2, 0.8, -1, 0.3); }
    else if (habit === 4) reach(sx, -1, sx - 0.012, 0.02, 0.07, 0.6, 0, -1);
    this._fidget(t, sx);
  }

  _fidget(t, sx) {
    const span = 8.5 + (this.seed % 7); const cycle = Math.floor(t / span); const into = (t % span) / 2.9;
    if (into > 1 || this._age < 3) return;
    const k = Math.min(1, Math.sin(into * Math.PI) * 2.2); const kind = Math.floor(hash2(this.seed, cycle, 9) * 8);
    const from = P.slice(ARM_L, FORE_R + 3);
    switch (kind) {
      case 0: reach(sx, 1, 0.05, 0.31, 0.2, 1, -0.5, 0); P[NECK] += 0.32 * k; P[NECK + 1] += 0.16 * k; break; // the watch
      case 1: reach(sx, -1, 0.1, 0.72 + wave(t * 7) * 0.012, 0.1, 1, 0.2, 0); P[NECK + 2] -= 0.1 * k; break; // the hair
      case 2: reach(sx, -1, 0.02, 0.5, 0.2, 0.4, -1, 0); P[NECK] += 0.05 * k; break; // chin in hand
      case 3: reach(sx, 1, sx, 0.1, 0.05, 1, -0.1, -0.4); reach(sx, -1, sx, 0.1, 0.05, 1, -0.1, -0.4); break;
      case 4: reach(sx, 1, 0.09, 0.3, 0.17); reach(sx, -1, 0.07, 0.28, 0.17); P[NECK] += 0.2 * k; break; // straighten the front
      case 5: reach(sx, 1, 0.16, 0.78, 0.0, 1, 0, 0); reach(sx, -1, 0.12, 0.79, 0.02, 1, 0, 0); P[TORSO] -= 0.08 * k; P[NECK] -= 0.12 * k; P[LIDS] = 0.8 * k; P[MOUTH] = 0.7 * k; break; // a yawn
      case 6: P[FOOT_R] -= pulse(t * 9, 1) * 0.35 * k; return; // tapping a foot
      default: P[NECK + 1] += wave(into * 6.28) * 0.7; P[TORSO + 1] += wave(into * 6.28) * 0.16; return;
    }
    for (let i = 0; i < from.length; i += 1) P[ARM_L + i] = lerp(from[i], P[ARM_L + i], k);
  }

  /** Thighs level, shins down. */
  _seat(J, splay = 0.12) {
    put(LEG_L, -1.44, splay, 0.05, J); put(LEG_R, -1.44, -splay, -0.05, J); put(SHIN_L, 1.36, 0, 0, J); put(SHIN_R, 1.36, 0, 0, J); put(FOOT_L, 0.06, 0, 0, J); put(FOOT_R, 0.06, 0, 0, J);
    if (!this.look.wheelchair) J[LIFT] = -0.155;
    else { J[SHIN_L] = J[SHIN_R] = 1.12; J[FOOT_L] = J[FOOT_R] = 0.2; }
  }

  /** The top half of somebody sitting comfortably. */
  _rested(t, breath) {
    const { sx } = this.frame; const way = (this.seed >> 3) % 4;
    put(TORSO, -0.03 + breath * 0.012, wave(t * 0.23) * 0.06, 0); put(NECK, 0.05, 0, wave(t * 0.31) * 0.04);
    reach(sx, 1, 0.1, 0.075, 0.19 + breath * 0.004, 0.8, -0.6, -0.4); reach(sx, -1, 0.09, 0.075, 0.2 + breath * 0.004, 0.8, -0.6, -0.4);
    if (way === 1) { reach(sx, 1, 0.03, 0.09, 0.17); reach(sx, -1, 0.02, 0.11, 0.18); }
    if (way === 2 && !this.look.wheelchair) { P[TORSO] = 0.2; reach(sx, 1, 0.1, 0.06, 0.24, 1, -0.4, 0); P[NECK] = -0.1; }
    if (way === 3) reach(sx, -1, 0.02, 0.47, 0.17, 0.5, -1, 0.2);
  }

  /** Keep hold of whatever is in hand, standing or walking. */
  _hold(J, t, walking) {
    const { sx } = this.frame; const { pose } = this;
    if (!walking && HANDS_FULL.has(pose) && this._fitted !== "suitcase") return;
    const bob = walking ? wave(this._stride * 2) * 0.008 : wave(t * 1.5) * 0.004;
    switch (this._fitted) {
      case "drink": {
        const sip = walking ? 0 : pulse(t * 0.55, 10);
        reach(sx, -1, lerp(0.13, 0.03, sip), lerp(0.25 + bob, 0.585, sip), lerp(0.22, 0.2, sip), 0.7, -1, -0.2, J); J[TIP] = -0.75 * sip; J[NECK] -= 0.14 * sip; break;
      }
      case "tray": reach(sx, -1, sx + 0.1, 0.4 + bob, 0.13, 0.5, -1, -0.3, J); J[ARM_L] *= 0.5; break;
      case "phone": reach(sx, -1, 0.06, 0.32 + bob, 0.23, 0.7, -1, -0.1, J); J[NECK] += walking ? 0.26 : 0.34; J[NECK + 1] = 0; if (pose === "sit") reach(sx, 1, 0.06, 0.26, 0.2, 0.7, -1, 0, J); break;
      case "suitcase": if (walking) { reach(sx, -1, sx + 0.06, -0.06, -0.13, 0.3, -0.2, -1, J); J[TORSO] += 0.05; } else if (!HANDS_FULL.has(pose) && !SEATED.has(pose)) reach(sx, -1, sx + 0.055, 0.04, -0.09, 0.5, 0, -1, J); break;
      case "balloon": reach(sx, -1, sx - 0.01, 0.17 + bob, 0.15, 0.6, -1, -0.3, J); break;
      case "cane": reach(sx, -1, sx + 0.045, 0.0 + bob, walking ? 0.2 : 0.18, 0.6, -0.4, -1, J); break;
      case "bag": if (walking || pose === "idle") { reach(sx, 1, sx + 0.015, 0.25, 0.1, 1, -0.6, -0.5, J); } break;
      case "shopping": J[ARM_L] *= walking ? 0.35 : 1; J[ARM_L + 2] = 0.17; J[FORE_L] = -0.12; break;
      case "camera": if (!walking && pose === "idle") { reach(sx, -1, 0.07, 0.21, 0.2, 0.7, -1, -0.2, J); reach(sx, 1, 0.07, 0.2, 0.2, 0.7, -1, -0.2, J); } break;
      case "broom": reach(sx, -1, 0.05, 0.27, 0.26, 0.9, -0.8, 0, J); reach(sx, 1, 0.02, 0.1, 0.27, 0.9, -0.8, 0, J); break;
      default: break;
    }
  }

  /** One of POSES, written over the standing figure. */
  _act(pose, t) {
    const { sx } = this.frame; const { seed } = this; const b = wave(t * 1.55);
    switch (pose) {
      case "deal": {
        // Deck in the left hand, cards going out round the table with the right.
        const seat = Math.floor(t / 0.95) % 5; const k = clamp(((t / 0.95) % 1) * 1.6, 0, 1); const out = Math.sin(k * Math.PI);
        const aim = (seat - 2) * 0.5;
        put(TORSO, 0.1 + out * 0.04, aim * 0.12 * out, 0); put(NECK, 0.16, aim * 0.45, 0);
        reach(sx, 1, 0.07, 0.2, 0.23, 0.8, -1, -0.2); reach(sx, -1, lerp(0, 0.09 - aim * 0.2, out), lerp(0.215, 0.2, out), lerp(0.24, 0.37, out), 0.9, -0.6, -0.1); break;
      }
      case "play": {
        const k = pulse(t * 1.4, 6); const won = pulse(t * 0.21 + (seed % 5), 40);
        put(TORSO, 0.08 + k * 0.05, 0, 0); put(NECK, 0.02 - won * 0.2, 0, 0); P[MOUTH] = won;
        reach(sx, -1, 0.09, 0.26 - k * 0.035, 0.3 + k * 0.045, 0.7, -1, 0); reach(sx, 1, 0.14, 0.17, 0.22, 0.7, -1, 0); break;
      }
      case "sit": {
        this._seat(P); this._rested(t, b);
        const gown = LONG.has(this.look.outfit);
        const way = (seed >> 6) % 4;
        if (way === 1 && !gown && !this.look.wheelchair) { put(LEG_R, -1.68, 0.05, 0.26); put(SHIN_R, 1.2 + b * 0.02); put(FOOT_R, 0.3 + wave(t * 2.1) * 0.14); }
        else if (way === 2) { P[SHIN_L] = 1.02; P[FOOT_L] = 0.36; P[SHIN_R] = 1.5; }
        else if (way === 3) { P[SHIN_L] = 1.62; P[SHIN_R] = 1.55; P[FOOT_L] = 0.1; }
        break;
      }
      case "sleep": {
        const slow = wave(t * 0.95); this._seat(P); P[SHIN_L] = 1.08; P[FOOT_L] = 0.2; P[LIDS] = 1; P[MOUTH] = 0.18 + 0.16 * Math.max(0, slow);
        const nod = pulse(t * 0.33, 24);
        put(TORSO, -0.07 + slow * 0.022, 0, 0.05); put(NECK, 0.42 + slow * 0.05 - nod * 0.3, 0.1, 0.24);
        reach(sx, 1, 0.02, 0.15 + slow * 0.006, 0.17, 0.9, -1, 0.1); reach(sx, -1, 0.01, 0.12 + slow * 0.006, 0.185, 0.9, -1, 0.1); break;
      }
      case "recline":
        P[LIFT] = -0.18; put(TORSO, -0.95, 0, 0); put(NECK, 0.42, 0, 0.05); put(LEG_L, -1.5, 0.05, 0.06); put(LEG_R, -1.72, -0.05, -0.04); put(SHIN_L, 0.06); put(SHIN_R, 0.62); put(FOOT_L, 0.25); put(FOOT_R, 0.3 + wave(t * 1.8) * 0.1);
        reach(sx, 1, 0.12, 0.62, -0.1, 1, 0.3, -0.2); if (seed % 2) reach(sx, -1, 0.06, 0.18, 0.17); else reach(sx, -1, 0.12, 0.62, -0.1, 1, 0.3, -0.2); break;
      case "cheer": {
        const c = t * 5; const hop = Math.abs(wave(c)); const one = seed % 3 === 0;
        P[LIFT] = hop * 0.09 - 0.02; const tuck = (1 - hop) * 0.2; put(LEG_L, -tuck, 0, 0.06); put(LEG_R, -tuck, 0, -0.06); put(SHIN_L, tuck * 2); put(SHIN_R, tuck * 2); put(FOOT_L, -tuck + hop * 0.3); put(FOOT_R, -tuck + hop * 0.3);
        put(TORSO, -0.05, wave(c * 0.5) * 0.12, 0); put(NECK, -0.14, 0, wave(c) * 0.06); P[MOUTH] = 0.85;
        reach(sx, 1, 0.23 + wave(c * 2) * 0.02, 0.71 + hop * 0.04, 0.05, 1, 0, 0.2); if (one) reach(sx, -1, 0.1, 0.4 + hop * 0.06, 0.2, 1, -0.6, 0); else reach(sx, -1, 0.23 - wave(c * 2) * 0.02, 0.71 + hop * 0.04, 0.05, 1, 0, 0.2); break;
      }
      case "dance": this._dance(t, sx, seed % 4); break;
      case "drink": {
        const sip = pulse(t * 0.7, 7);
        reach(sx, -1, lerp(0.13, 0.025, sip), lerp(0.27, 0.585, sip), lerp(0.22, 0.2, sip), 0.8, -1, -0.1); P[TIP] = -0.8 * sip; P[NECK] -= 0.16 * sip; P[LIDS] = sip * 0.45;
        if (seed % 3 === 0) reach(sx, 1, sx + 0.005, 0.1, 0.045, 1, -0.1, -0.35); else if (seed % 3 === 1) reach(sx, 1, 0.02, 0.2, 0.17); break;
      }
      case "wave": { const k = wave(t * 6.5); put(NECK, -0.04, 0, 0.09); P[TORSO + 2] = 0.04; reach(sx, -1, sx + 0.1 + k * 0.055, 0.66 - Math.abs(k) * 0.012, 0.09, 1, -0.7, 0); P[MOUTH] = 0.4; break; }
      case "serve": case "tray":
        put(TORSO, 0.02 + b * 0.01, wave(t * 0.5) * 0.08, 0.03); reach(sx, -1, sx + 0.09, 0.42 + b * 0.005, 0.14, 0.6, -1, -0.2); reach(sx, 1, 0.05, 0.12, 0.15, 0.8, -1, -0.2); P[NECK + 2] = 0.04; break;
      case "guard":
        put(TORSO, -0.02 + b * 0.012, 0, 0); put(NECK, 0.02, wave(t * 0.42) * 0.55, 0); P[SHIFT] = 0; put(LEG_L, 0, 0, 0.1); put(LEG_R, 0, 0, -0.1); put(SHIN_L, 0); put(SHIN_R, 0); put(FOOT_L, 0, 0, -0.1); put(FOOT_R, 0, 0, 0.1);
        if (seed % 2) { reach(sx, 1, 0.03, 0.02, 0.18); reach(sx, -1, 0.01, 0.035, 0.19); } else { reach(sx, 1, 0.02, 0.235, 0.185, 1, -0.7, 0.2); reach(sx, -1, 0.02, 0.2, 0.205, 1, -0.7, 0.2); } break;
      case "phone": {
        const tap = pulse(t * 5.3, 2) * 0.01; const up = pulse(t * 0.37, 14);
        reach(sx, -1, 0.05, 0.31, 0.22, 0.7, -1, -0.1); if (seed % 3) reach(sx, 1, 0.02, 0.29 - tap, 0.19, 0.7, -1, 0); put(NECK, 0.4 - up * 0.4, 0, 0.04); P[TORSO] += 0.05; break;
      }
      case "photo": {
        const camera = this._fitted === "camera"; const y = camera ? 0.7 : 0.62; const z = camera ? 0.24 : 0.3;
        // They follow whatever it is, and now and then lower the phone to see what they got.
        const pan = wave(t * 0.41) * 0.7 + wave(t * 0.93 + seed) * 0.3; const check = camera ? 0 : pulse(t * 0.23, 14);
        put(TORSO, -0.05 + b * 0.012 + check * 0.05, pan * 0.17 * (1 - check), pan * -0.035); put(NECK, 0.02 + check * 0.3, pan * 0.05, camera ? 0 : 0.1 * (1 - check)); P[SHIFT] = pan * 0.014;
        reach(sx, -1, 0.065, y - check * 0.21, z - check * 0.05, 1, -0.6, 0); reach(sx, 1, camera ? 0.06 : 0.045, y - 0.03 - check * 0.21, z - check * 0.05, 1, -0.7, 0); put(LEG_L, -0.24, 0.1, 0.05); put(SHIN_L, 0.28); put(FOOT_L, -0.04); put(LEG_R, 0.12, 0, -0.05); put(SHIN_R, 0.05); put(FOOT_R, -0.17); break;
      }
      case "lean":
        put(TORSO, 0.38 + b * 0.012, 0, 0); put(NECK, -0.26, 0, 0.05); put(LEG_L, 0.12, 0, 0.02); put(SHIN_L, 0); put(FOOT_L, -0.12); put(LEG_R, 0.1, 0, 0.1); put(SHIN_R, 0.42); put(FOOT_R, 0.34); P[SHIFT] = 0; P[LIFT] = -0.006;
        reach(sx, 1, 0.05, 0.25, 0.25, 1, -0.6, 0.2); reach(sx, -1, 0.04, 0.27, 0.26, 1, -0.6, 0.2); break;
      case "clap": {
        const k = Math.abs(wave(t * 7.5)); put(TORSO, 0.03, wave(t * 1.2) * 0.06, 0); P[MOUTH] = 0.45; put(NECK, -0.02, 0, wave(t * 1.9) * 0.06);
        reach(sx, 1, 0.026 + k * 0.09, 0.35, 0.22, 1, -0.7, 0); reach(sx, -1, 0.026 + k * 0.09, 0.33, 0.22, 1, -0.7, 0); break;
      }
      case "talk": {
        const beat = wave(t * 2.3) * 0.6 + wave(t * 3.7 + 1) * 0.4; const other = wave(t * 1.9 + 2) * 0.6 + wave(t * 3.1) * 0.4; const my = plateau(t * 0.45 + seed) * 0.5 + 0.5; // their turn, my turn
        put(TORSO, 0.04, beat * 0.08 * my, other * 0.03); put(NECK, beat * 0.09 * my + (1 - my) * pulse(t * 2.4, 3) * 0.14, other * 0.12, beat * 0.05);
        reach(sx, -1, lerp(0.06, 0.15 + beat * 0.06, my), lerp(0.1, 0.27 + beat * 0.07, my), lerp(0.17, 0.24, my), 0.8, -1, -0.2); reach(sx, 1, lerp(0.05, 0.14 + other * 0.07, my), lerp(0.08, 0.22 + other * 0.07, my), lerp(0.18, 0.22, my), 0.8, -1, -0.2);
        P[MOUTH] = my * clamp(0.35 + wave(t * 11) * 0.35 + wave(t * 17.3) * 0.3, 0, 1); break;
      }
      case "point": {
        const k = 0.5 + 0.5 * plateau(t * 0.6); const pan = wave(t * 0.77) * 0.6 + wave(t * 1.31 + 1) * 0.4; put(TORSO, b * 0.012, (-0.2 + pan * 0.1) * k, pan * 0.02); put(NECK, -0.08 * k, (-0.25 + pan * 0.08) * k, 0); P[MOUTH] = 0.3 * k;
        reach(sx, -1, sx + 0.12 * k, lerp(0.05, 0.49, k), lerp(0.05, 0.34, k), 0.6, -1, -0.2); reach(sx, 1, sx + 0.005, 0.1, 0.045, 1, -0.1, -0.35); break;
      }
      case "look_up": put(TORSO, -0.1 + b * 0.01, wave(t * 0.4) * 0.12, 0); put(NECK, -0.44 + wave(t * 0.27) * 0.08, wave(t * 0.33) * 0.3, 0); P[MOUTH] = 0.35; if (seed % 3 === 0) reach(sx, -1, 0.07, 0.8, 0.17, 1, 0, 0.1); else if (seed % 3 === 1) { reach(sx, 1, 0.03, 0.02, -0.15, 1, 0, -1); reach(sx, -1, 0.02, 0.04, -0.15, 1, 0, -1); } break;
      case "sweep": { const k = wave(t * 2.6); put(TORSO, 0.2 + k * 0.05, Math.cos(t * 2.6) * 0.14, 0); put(NECK, 0.14, 0, 0); reach(sx, -1, 0.04, 0.27, 0.23 + k * 0.05, 0.9, -0.8, 0); reach(sx, 1, 0.02, 0.09, 0.27 - k * 0.03, 0.9, -0.8, 0); put(LEG_L, -0.26, 0, 0.05); put(SHIN_L, 0.3); put(FOOT_L, -0.04); put(LEG_R, 0.2, 0, -0.05); put(SHIN_R, 0.1); put(FOOT_R, -0.3); P[LIFT] = -0.016; break; }
      case "kneel":
        P[LIFT] = -0.225; P[SHIFT] = 0; put(TORSO, 0.04 + b * 0.012, 0, 0); put(NECK, -0.22, 0, 0.05); put(LEG_L, -1.36, 0, 0.05); put(SHIN_L, 1.42); put(FOOT_L, -0.06); put(LEG_R, 0.16, 0, -0.05); put(SHIN_R, 1.4); put(FOOT_R, 0.5); P[MOUTH] = 0.3;
        reach(sx, -1, 0.04, 0.42, 0.29, 0.6, -1, 0); reach(sx, 1, 0.05, 0.38, 0.27, 0.6, -1, 0); break;
      case "swim": case "surf": case "paddle": case "astride": case "tumble": this._sea(pose, t, sx); break;
      default: break;
    }
  }

  /** Legs of somebody out of their depth: each draws its own circle, never quite in step. */
  _tread(t, much = 1) {
    for (const [d, leg, shin, foot, at] of [[1, LEG_L, SHIN_L, FOOT_L, t * 2.35], [-1, LEG_R, SHIN_R, FOOT_R, t * 2.35 + 2.7 + wave(t * 0.4) * 0.4]]) {
      put(leg, -0.5 + wave(at) * 0.34 * much, 0, d * (0.2 + Math.cos(at) * 0.13 * much)); put(shin, 0.85 + wave(at - 1.1) * 0.5 * much, 0, 0); put(foot, 0.3 + wave(at - 1.9) * 0.3 * much, 0, 0);
    }
  }

  /** In and on the water. `cue` says how the board is behaving: `crouch`, `lean` and `side`, 1 with the nose at the left hand, -1 at the right. */
  _sea(pose, t, sx) {
    const { crouch = 0.35, lean = 0, side = 1, pull = 1, rate = 1 } = this.cue ?? {};
    if (pose === "swim") {
      this._tread(t);
      put(TORSO, 0.16 + wave(t * 1.1) * 0.05, wave(t * 0.7) * 0.12, wave(t * 0.9) * 0.05); put(NECK, -0.2, 0, 0);
      // Hands scull in and out, a little behind each other.
      for (const d of [1, -1]) { const k = t * 1.95 + (d > 0 ? 0 : 0.7); reach(sx, d, 0.23 + 0.11 * wave(k), 0.31 + 0.035 * Math.cos(k * 1.0 + 0.6), 0.2 + 0.09 * Math.cos(k), 1, -0.3, 0); }
    } else if (pose === "astride") {
      put(LEG_L, -1.2, 0.5, 0.2); put(LEG_R, -1.2, -0.5, -0.2); P[LIFT] = 0;
      put(SHIN_L, 1.0 + wave(t * 1.3) * 0.22); put(SHIN_R, 1.0 + wave(t * 1.3 + 2.4) * 0.22); put(FOOT_L, 0.35 + wave(t * 1.3 - 0.8) * 0.2); put(FOOT_R, 0.35 + wave(t * 1.3 + 1.6) * 0.2);
      put(TORSO, 0.12 + wave(t * 0.9) * 0.03, wave(t * 0.33) * 0.25, 0); put(NECK, -0.08, wave(t * 0.33 - 0.5) * 0.4, 0);
      reach(sx, 1, 0.12, 0.09, 0.2, 1, -0.4, -0.2); reach(sx, -1, 0.13, 0.08, 0.18, 1, -0.4, -0.2);
    } else if (pose === "paddle") {
      // Lying down: along the board is up, and the water is in front. Each arm pulls under and comes back wide over it.
      const k = t * 4.1 * rate; const roll = wave(k) * 0.1 * pull;
      put(TORSO, -0.34, roll * 0.6, roll); put(NECK, -0.62, 0, -roll * 0.5);
      for (const [d, arm, fore, at] of [[1, ARM_L, FORE_L, k], [-1, ARM_R, FORE_R, k + Math.PI]]) {
        const back = Math.max(0, wave(at));
        put(arm, lerp(-0.7, -1.55 + Math.cos(at) * -1.15, pull), 0, d * lerp(0.35, 0.16 + back * 0.85, pull)); put(fore, lerp(-1.5, -0.2 - back * 0.75, pull), 0, 0);
      }
      put(LEG_L, 0.1 + wave(t * 2.2) * 0.05, 0, 0.07); put(LEG_R, 0.1 - wave(t * 2.2) * 0.05, 0, -0.07); put(SHIN_L, 0.12 + Math.max(0, wave(t * 1.1)) * 0.3); put(SHIN_R, 0.12 + Math.max(0, -wave(t * 1.1)) * 0.3); put(FOOT_L, 0.9); put(FOOT_R, 0.9);
    } else if (pose === "surf") {
      const splay = 0.4 + crouch * 0.12; const hip = -0.12 - crouch * 0.95; const knee = 0.2 + crouch * 1.55;
      // Weight goes to the foot the turn is on.
      const front = clamp(lean * side, -1, 1) * 0.12;
      put(LEG_L, hip - front, 0.12, splay); put(LEG_R, hip + front, -0.12, -splay); put(SHIN_L, knee + front); put(SHIN_R, knee - front); put(FOOT_L, -hip - knee + 0.04, 0, -splay); put(FOOT_R, -hip - knee + 0.04, 0, splay);
      P[LIFT] = ((HIP - KNEE) * Math.cos(hip) + (KNEE - ANKLE) * Math.cos(hip + knee)) * Math.cos(splay) - (HIP - ANKLE);
      put(TORSO, 0.2 + crouch * 0.45 - lean * 0.12, side * (0.5 - lean * 0.35), side * 0.06); put(NECK, -0.15 - crouch * 0.25, side * 0.75, 0);
      // The leading hand points the way, the trailing one balances against the turn.
      reach(sx, side, sx + 0.24, 0.3 - lean * 0.12 + wave(t * 3.1) * 0.02, 0.16 + lean * 0.05, 1, -0.5, -0.4);
      reach(sx, -side, sx + 0.27, 0.42 + lean * 0.2 + wave(t * 2.7 + 1) * 0.025, -0.02 + lean * 0.1, 1, -0.5, -0.5);
      P[MOUTH] = 0.35;
    } else {
      // Over the falls: everything going its own way.
      put(TORSO, 0.25 + wave(t * 7) * 0.2, wave(t * 5) * 0.4, wave(t * 6 + 1) * 0.2); put(NECK, 0.2, wave(t * 5.3) * 0.3, 0); P[MOUTH] = 0.9;
      reach(sx, 1, 0.34 + wave(t * 8) * 0.08, 0.55 + wave(t * 9) * 0.18, 0.06, 1, -0.3, 0); reach(sx, -1, 0.32 + wave(t * 7 + 2) * 0.1, 0.5 + wave(t * 8 + 1) * 0.2, 0.1, 1, -0.3, 0);
      put(LEG_L, -0.7 + wave(t * 7) * 0.4, 0, 0.25); put(LEG_R, -0.3 + wave(t * 6 + 2) * 0.4, 0, -0.3); put(SHIN_L, 1.0); put(SHIN_R, 0.7);
    }
  }

  /**
   * What the sea adds to whatever a bather was doing: legs that keep them up, hands that go back to sculling once the
   * fun has passed, and an answer to the wave that is about to arrive. All of `sea` runs from 0 to 1.
   */
  _afloat(t, { tread = 1, thrill = 1, chin = 0, jump = 0, duck = 0, step = 0, going = 0 }) {
    const { sx } = this.frame;
    if (step > 0) {
      // Paddling at the edge: up on the toes of one foot, then the other, elbows out of the cold.
      const k = t * 6.4;
      for (const [d, leg, shin, foot] of [[1, LEG_L, SHIN_L, FOOT_L], [-1, LEG_R, SHIN_R, FOOT_R]]) { const up = Math.max(0, d * wave(k)) * step; P[leg] -= up * 0.55 + going * d * Math.cos(k) * 0.3; P[shin] += up * 0.95; P[foot] += up * 0.1 + step * 0.05; }
      P[TORSO] += 0.1 * step; P[TORSO + 2] += wave(k) * 0.05 * step; P[NECK] += 0.22 * step; P[MOUTH] = Math.max(P[MOUTH], 0.6 * step);
      return;
    }
    if (tread) {
      const lift = P[LIFT]; const free = this.pose === "cheer" || this.pose === "wave" || this.pose === "point" || this.pose === "look_up";
      this._tread(t, tread);
      P[LIFT] = lift * 0.4 * thrill; P[SHIFT] = 0; P[TORSO] += 0.08 + wave(t * 1.1) * 0.04; P[TORSO + 2] += wave(t * 0.83) * 0.05;
      if (free) {
        for (const d of [1, -1]) { const k = t * 1.8 + (d > 0 ? 0 : 0.8); reach(sx, d, 0.24 + 0.1 * wave(k), 0.31 + 0.03 * Math.cos(k), 0.18 + 0.09 * Math.cos(k), 1, -0.3, 0, W); }
        for (let i = ARM_L; i < LEG_L; i += 1) P[i] = lerp(W[i], P[i], thrill);
        P[MOUTH] *= thrill;
      }
    }
    P[NECK] -= 0.3 * chin; P[TORSO] -= 0.1 * chin;
    if (jump > 0.01) {
      reach(sx, 1, 0.24, 0.72, 0.06, 1, 0, 0.2, W); reach(sx, -1, 0.26, 0.7, 0.04, 1, 0, 0.2, W);
      for (let i = ARM_L; i < LEG_L; i += 1) P[i] = lerp(P[i], W[i], jump);
      P[MOUTH] = lerp(P[MOUTH], 0.95, jump); P[LEG_L] = lerp(P[LEG_L], 0.12, jump); P[LEG_R] = lerp(P[LEG_R], 0.05, jump); P[SHIN_L] *= 1 - jump * 0.7; P[SHIN_R] *= 1 - jump * 0.7;
    }
    if (duck > 0.01) { P[TORSO] += 0.55 * duck; P[NECK] += 0.35 * duck; P[LIDS] = Math.max(P[LIDS], duck); }
  }

  /** Arms up all the way down the slide, thrown about by the bends. */
  _whoop(t) {
    const { sx } = this.frame; const k = wave(t * 5.3) * 0.6 + wave(t * 8.7 + 1) * 0.4;
    reach(sx, 1, 0.25 + k * 0.05, 0.68 + wave(t * 7.1) * 0.05, 0.02, 1, -0.2, 0); reach(sx, -1, 0.27 - k * 0.04, 0.66 + wave(t * 6.3 + 2) * 0.05, 0.04, 1, -0.2, 0);
    P[TORSO] -= 0.22; P[TORSO + 2] += k * 0.07; P[NECK] += 0.05; P[MOUTH] = 0.9; P[SHIN_L] = P[SHIN_R] = 0.5;
  }

  _dance(t, sx, style) {
    const beat = t * 6.2; const s = wave(beat * 0.5); const down = Math.abs(wave(beat * 0.5 + 0.8));
    const dip = 0.1 + down * 0.26;
    put(LEG_L, -dip, 0.1, 0.08 + s * 0.05); put(LEG_R, -dip, -0.1, -0.08 + s * 0.05); put(SHIN_L, dip * 2 + Math.max(0, s) * 0.3); put(SHIN_R, dip * 2 + Math.max(0, -s) * 0.3); put(FOOT_L, -dip + Math.max(0, s) * 0.2); put(FOOT_R, -dip + Math.max(0, -s) * 0.2);
    P[LIFT] = -(1 - Math.cos(dip)) * 0.5; P[SHIFT] = s * 0.035;
    put(TORSO, 0.04, s * 0.32, s * -0.1); put(NECK, wave(beat) * 0.1, -s * 0.2, s * 0.12); P[MOUTH] = 0.35;
    if (style === 0) { reach(sx, 1, 0.21, 0.66 + s * 0.09, 0.1, 1, -0.4, 0); reach(sx, -1, 0.21, 0.66 - s * 0.09, 0.1, 1, -0.4, 0); }
    else if (style === 1) { reach(sx, 1, 0.2 + s * 0.05, 0.27 + s * 0.08, 0.17, 1, -0.8, -0.3); reach(sx, -1, 0.2 - s * 0.05, 0.27 - s * 0.08, 0.17, 1, -0.8, -0.3); }
    else if (style === 2) { const k = s * 0.5 + 0.5; reach(sx, -1, lerp(0.02, 0.3, k), lerp(0.08, 0.76, k), lerp(0.18, 0.12, k), 1, -0.5, 0); reach(sx, 1, sx + 0.005, 0.1, 0.045, 1, -0.1, -0.35); }
    else { const a = beat * 0.5; reach(sx, 1, 0.13 + Math.cos(a) * 0.06, 0.4 + wave(a) * 0.09, 0.22, 1, -0.7, 0); reach(sx, -1, 0.13 - Math.cos(a) * 0.06, 0.4 - wave(a) * 0.09, 0.22, 1, -0.7, 0); }
  }
}

export { lookFromPalette, randomGuest } from "./looks.js";
