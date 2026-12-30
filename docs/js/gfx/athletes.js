/**
 * Players for the televised games: the resort's figures in team kit, on a rig
 * with knees and elbows so that they can run, skate, crouch, throw and swing.
 * A whole squad shares a few bodies and one material, one draw call a player.
 */
import {
  Bone, BufferAttribute, Color, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Skeleton, SkinnedMesh, Sphere, Vector3, mergeGeometries,
} from "../../vendor/three.bundle.js";
import { canvasTexture, FONT_UI, finishMaterial, PropBuilder } from "./kit.js";

const HIP = 0.78;
const THIGH = 0.37;
const UPPER = 0.23;
const FORE = 0.25;
const SHOULDER = [0.2, 0.42];
/** Standing height of the model, before it is scaled to the game it plays in. */
export const STATURE = 1.68;

/** Bone name, parent index and its place in the parent. */
const RIG = [
  ["torso", -1, 0, HIP, 0], ["head", 0, 0, 0.54, 0.01],
  ["upperL", 0, SHOULDER[0], SHOULDER[1], 0], ["upperR", 0, -SHOULDER[0], SHOULDER[1], 0],
  ["foreL", 2, 0, -UPPER, 0], ["foreR", 3, 0, -UPPER, 0],
  ["thighL", -1, 0.092, HIP, 0], ["thighR", -1, -0.092, HIP, 0],
  ["shinL", 6, 0, -THIGH, 0], ["shinR", 7, 0, -THIGH, 0],
  ["gear", 5, 0, -FORE, 0],
];

const hex = (color) => (typeof color === "number" ? color : new Color(color).getHex());
const shade = (color, k) => {
  const c = (s) => Math.min(255, Math.round(((color >> s) & 255) * k));
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

/* ── The body ───────────────────────────────────────────────────────────── */

const PARTS = {
  torso(p, k) {
    const wide = k.pads ? 1.12 : 1;
    p.lathe([[0.001, -0.05], [0.142, -0.05], [0.15, 0.06], [0.162 * wide, 0.22], [0.178 * wide, 0.36], [0.15 * wide, 0.44], [0.078, 0.5], [0.001, 0.505]], { color: k.shirt, mat: "fabric", scale: [1.12, 1, 0.8], seg: k.seg });
    p.lathe([[0.001, -0.15], [0.1, -0.14], [0.148, -0.05], [0.152, 0.005]], { color: k.shorts, mat: "fabric", scale: [1.1, 1, 0.84], seg: k.seg });
    // The waist, the hoop on the chest and the collar carry the second colour.
    p.lathe([[0.155, -0.012], [0.157, 0.022]], { color: k.trim, scale: [1.1, 1, 0.83], seg: k.seg });
    if (k.hoop) p.lathe([[0.156 * wide, 0.1], [0.163 * wide, 0.16]], { color: k.trim, mat: "fabric", scale: [1.13, 1, 0.82], seg: k.seg });
    p.torus(0.078, 0.016, { at: [0, 0.482, 0.004], rot: [Math.PI / 2 - 0.12, 0, 0], color: k.trim, scale: [1.1, 0.92, 1], seg: k.seg, tubeSeg: 5 });
    p.cyl(0.055, 0.062, 0.1, { at: [0, 0.53, 0], color: shade(k.skin, 0.9), mat: "satin", seg: 9 });
    if (k.pads) p.mirror((s) => p.sphere(0.112, { at: [s * 0.19, 0.4, 0], scale: [1.1, 0.8, 1], rot: [0, 0, s * -0.3], color: k.shirt, mat: "fabric", seg: k.seg }));
    if (k.glove === "keeper" && k.pads) p.box(0.34, 0.34, 0.1, { at: [0, 0.24, 0.13], color: k.shirt, bevel: 0.04 });
  },
  head(p, k) {
    p.sphere(0.158, { at: [0, 0.15, 0], scale: [0.95, 1.05, 0.96], color: k.skin, seg: k.seg + 2 });
    p.sphere(0.11, { at: [0, 0.066, 0.028], scale: [1.02, 0.8, 0.98], color: k.skin, seg: k.seg });
    p.sphere(0.02, { at: [0, 0.122, 0.156], color: shade(k.skin, 0.93), seg: 6 });
    p.mirror((s) => {
      p.sphere(0.024, { at: [s * 0.057, 0.166, 0.138], scale: [0.82, 1.18, 0.45], color: 0x17121a, mat: "gloss", seg: 8 });
      p.box(0.052, 0.012, 0.014, { at: [s * 0.058, 0.212, 0.142], rot: [-0.25, s * 0.25, s * -0.1], color: shade(k.hair, 0.85), bevel: 0 });
      if (!k.helmet) p.sphere(0.033, { at: [s * 0.15, 0.13, -0.004], scale: [0.5, 1, 0.8], color: shade(k.skin, 0.94), seg: 7 });
    });
    p.torus(0.036, 0.007, { at: [0, 0.096, 0.134], rot: [0.12, 0, Math.PI + 0.6], arc: Math.PI - 1.2, color: 0x7e3630, seg: 7, tubeSeg: 4 });
    if (k.helmet) { helmet(p, k); return; }
    const hair = { color: k.hair, mat: "satin", seg: k.seg };
    p.sphere(0.17, { at: [0, 0.168, -0.012], rot: [-0.32, 0, 0], to: k.hairstyle === "buzz" ? 1.45 : 1.66, ...hair });
    if (k.brim) {
      p.sphere(0.177, { at: [0, 0.19, -0.008], to: 1.5, color: k.hat, mat: "fabric", seg: k.seg + 2 });
      p.cyl(0.115, 0.12, 0.014, { at: [0, 0.202, 0.135], scale: [1.05, 1, 0.95], rot: [0.1, 0, 0], color: shade(k.hat, 0.85), seg: 12 });
      p.sphere(0.018, { at: [0, 0.365, -0.008], color: k.trim, seg: 6 });
      return;
    }
    if (k.hairstyle === "ponytail" || k.hairstyle === "bun") {
      p.capsule(0.048, 0.2, { at: [0, 0.12, -0.2], rot: [0.32, 0, 0], ...hair });
      p.torus(0.168, 0.014, { at: [0, 0.235, 0], rot: [Math.PI / 2 - 0.25, 0, 0], color: k.trim, seg: 18, tubeSeg: 5 });
    } else if (k.hairstyle === "curly") {
      for (let i = 0; i < 15; i += 1) { const a = i * 2.4; const e = 0.35 + (i % 5) * 0.24; p.sphere(0.055, { at: [Math.cos(a) * Math.cos(e) * 0.14, 0.18 + Math.sin(e) * 0.14, Math.sin(a) * Math.cos(e) * 0.13 - 0.03], ...hair, seg: 6 }); }
    } else if (k.hairstyle !== "buzz") {
      p.sphere(0.1, { at: [k.hairstyle === "side" ? 0.045 : 0.02, 0.285, 0.05], scale: [1.25, 0.5, 1], ...hair });
    }
  },
  upper(p, k) {
    p.sphere(0.064, { color: k.sleeve === "none" ? k.skin : k.shirt, mat: "fabric", seg: 8 });
    p.capsule(0.046, 0.13, { at: [0, -0.12, 0], color: k.sleeve === "long" ? k.shirt : k.skin, mat: k.sleeve === "long" ? "fabric" : "satin", seg: 8 });
    if (k.sleeve === "short") {
      p.cyl(0.06, 0.074, 0.14, { at: [0, -0.07, 0], color: k.shirt, mat: "fabric", seg: 10 });
      p.cyl(0.075, 0.076, 0.02, { at: [0, -0.137, 0], color: k.trim, mat: "fabric", seg: 10 });
    }
  },
  fore(p, k, left) {
    const long = k.sleeve === "long";
    p.capsule(0.04, 0.14, { at: [0, -0.1, 0], color: long ? k.shirt : k.skin, mat: long ? "fabric" : "satin", seg: 8 });
    p.cyl(0.044, 0.044, 0.03, { at: [0, -0.18, 0], color: k.trim, seg: 9 });
    if (k.glove === "hockey") p.box(0.105, 0.15, 0.11, { at: [0, -0.23, 0.005], color: k.gloves ?? k.trim, bevel: 0.035 });
    else if (k.glove === "keeper") p.box(0.1, 0.13, 0.07, { at: [0, -0.25, 0], color: 0xf2efe6, bevel: 0.03 });
    else if (k.glove === "mitt" && left) {
      p.sphere(0.092, { at: [0, -0.28, 0.02], scale: [1, 1.15, 0.6], color: 0x8a4a22, seg: 9 });
      p.sphere(0.055, { at: [0, -0.285, 0.055], scale: [1, 1.1, 0.4], color: 0x5c2e14, seg: 7 });
    } else p.sphere(0.047, { at: [0, -0.24, 0.004], scale: [0.85, 1.15, 0.95], color: k.skin, mat: "satin", seg: 8 });
  },
  thigh(p, k) {
    if (k.legs === "long") { p.capsule(k.pads ? 0.088 : 0.076, 0.24, { at: [0, -0.17, 0], color: k.shorts, mat: "fabric", seg: 9 }); return; }
    p.capsule(0.066, 0.2, { at: [0, -0.2, 0], color: k.skin, mat: "satin", seg: 9 });
    p.cyl(0.084, k.baggy ? 0.118 : 0.1, k.baggy ? 0.3 : 0.23, { at: [0, k.baggy ? -0.13 : -0.1, 0], color: k.shorts, mat: "fabric", seg: 11 });
    p.cyl(k.baggy ? 0.119 : 0.101, k.baggy ? 0.121 : 0.102, 0.024, { at: [0, k.baggy ? -0.27 : -0.205, 0], color: k.trim, mat: "fabric", seg: 11 });
  },
  shin(p, k) {
    const long = k.legs === "long";
    p.sphere(0.06, { color: long ? k.shorts : k.skin, mat: long ? "fabric" : "satin", seg: 8 });
    if (k.sockHigh) {
      p.capsule(0.056, 0.2, { at: [0, -0.18, 0], color: k.sock, mat: "fabric", seg: 9 });
      p.cyl(0.061, 0.06, 0.03, { at: [0, -0.075, 0], color: k.trim, mat: "fabric", seg: 9 });
    } else {
      p.capsule(0.052, 0.2, { at: [0, -0.16, 0], color: long ? k.shorts : k.skin, mat: long ? "fabric" : "satin", seg: 9 });
      p.cyl(0.054, 0.05, 0.09, { at: [0, -0.29, 0], color: k.sock, mat: "fabric", seg: 9 });
    }
    if (k.glove === "keeper" && k.pads) p.box(0.17, 0.44, 0.12, { at: [0, -0.16, 0.06], color: 0xf2efe6, bevel: 0.03 });
    p.sphere(0.062, { at: [0, -0.352, 0.036], scale: [0.88, 0.76, 1.75], color: k.boot, mat: "gloss", seg: 9 });
    if (k.skates) p.box(0.014, 0.04, 0.24, { at: [0, -0.402, 0.03], color: 0xdfe6ee, mat: "metal", bevel: 0 });
    else p.box(0.092, 0.02, 0.2, { at: [0, -0.394, 0.04], color: k.sole ?? 0xe9e4da, bevel: 0.006 });
  },
  gear(p, k) {
    if (k.gear === "stick") {
      p.box(0.026, 1.2, 0.034, { at: [0, 0.22, 0], color: 0x2b2230, bevel: 0 });
      p.box(0.022, 0.09, 0.34, { at: [0, 0.8, 0.14], color: 0x17131c, bevel: 0.008 });
    } else if (k.gear === "racket") {
      p.cyl(0.018, 0.02, 0.24, { at: [0, 0.08, 0], color: 0x1d1a24, seg: 8 });
      p.torus(0.128, 0.013, { at: [0, 0.36, 0], scale: [0.85, 1.12, 1], color: k.trim, mat: "gloss", seg: 22, tubeSeg: 6 });
      p.mirror((s) => p.box(0.012, 0.09, 0.012, { at: [s * 0.03, 0.2, 0], rot: [0, 0, s * -0.4], color: k.trim, bevel: 0 }));
      for (let i = -3; i <= 3; i += 1) {
        const h = Math.sqrt(1 - (i / 4) ** 2);
        p.box(0.004, 0.28 * h, 0.004, { at: [i * 0.027, 0.36, 0], color: 0xf6f1e6, bevel: 0 });
        p.box(0.21 * h, 0.004, 0.004, { at: [0, 0.36 + i * 0.035, 0], color: 0xf6f1e6, bevel: 0 });
      }
    } else if (k.gear === "bat") {
      p.cyl(0.044, 0.018, 0.84, { at: [0, 0.34, 0], color: 0xc99a5b, mat: "gloss", seg: 10 });
      p.sphere(0.044, { at: [0, 0.76, 0], scale: [1, 0.4, 1], color: 0xc99a5b, mat: "gloss", seg: 8 });
      p.sphere(0.026, { at: [0, -0.09, 0], scale: [1, 0.6, 1], color: 0xa87a40, seg: 6 });
    } else if (k.gear === "club") {
      p.cyl(0.011, 0.014, 0.92, { at: [0, 0.4, 0], color: 0xcfd6de, mat: "metal", seg: 6 });
      p.cyl(0.02, 0.018, 0.22, { at: [0, 0, 0], color: 0x17131c, seg: 7 });
      p.box(0.03, 0.045, 0.13, { at: [0, 0.86, 0.045], color: 0xbfc6cf, mat: "metal", bevel: 0.01 });
    } else p.box(0.001, 0.001, 0.001, { color: 0, bevel: 0 });
  },
};

function helmet(p, k) {
  p.sphere(0.192, { at: [0, 0.165, -0.012], rot: [-0.5, 0, 0], to: 1.92, color: k.hat, mat: "gloss", seg: k.seg + 4 });
  if (k.sport === "rink") {
    p.box(0.27, 0.075, 0.02, { at: [0, 0.2, 0.158], rot: [-0.1, 0, 0], color: 0xbfd8e6, mat: "lacquer", bevel: 0.01 });
    if (k.glove === "keeper") for (let i = 0; i < 4; i += 1) p.torus(0.135, 0.007, { at: [0, 0.05 + i * 0.045, 0.03], rot: [Math.PI / 2, 0, 0], arc: Math.PI, color: 0xe6ebf0, mat: "metal", seg: 10, tubeSeg: 4 });
    return;
  }
  // A stripe over the crown and a cage across the face.
  p.torus(0.194, 0.02, { at: [0, 0.165, -0.012], rot: [0, Math.PI / 2, 0], arc: 2.5, scale: [1, 1, 0.8], color: k.trim, mat: "gloss", seg: 16, tubeSeg: 5 });
  for (const y of [0.045, 0.092, 0.135]) p.torus(0.158, 0.0085, { at: [0, y, 0.045], rot: [Math.PI / 2, 0, 0], scale: [1, 0.98, 1], arc: Math.PI, color: 0xd9dee4, mat: "satin", seg: 12, tubeSeg: 4 });
  p.box(0.014, 0.12, 0.014, { at: [0, 0.09, 0.2], color: 0xd9dee4, bevel: 0 });
}

const BUILD_OF = { upperL: "upper", upperR: "upper", foreL: "fore", foreR: "fore", thighL: "thigh", thighR: "thigh", shinL: "shin", shinR: "shin" };
const bodies = new Map();

function bindPosition(index) {
  const [, parent, x, y, z] = RIG[index];
  if (parent < 0) return [x, y, z];
  const [px, py, pz] = bindPosition(parent);
  return [px + x, py + y, pz + z];
}

/** One skinned body for a kit: eleven rigid parts merged into one mesh. */
function bodyGeometry(kit) {
  const key = JSON.stringify(kit);
  const hit = bodies.get(key);
  if (hit) return hit;
  if (bodies.size > 48) bodies.clear();
  const parts = RIG.map(([name], index) => {
    const p = new PropBuilder(`athlete:${name}`);
    p.grounding = 0;
    PARTS[BUILD_OF[name] ?? name](p, kit, name === "foreL");
    const { geometry } = p.finish().buckets[0];
    geometry.translate(...bindPosition(index));
    const n = geometry.attributes.position.count;
    const skin = new Uint16Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i += 1) { skin[i * 4] = index; weight[i * 4] = 1; }
    geometry.setAttribute("skinIndex", new BufferAttribute(skin, 4));
    geometry.setAttribute("skinWeight", new BufferAttribute(weight, 4));
    return geometry;
  });
  const merged = mergeGeometries(parts, false);
  bodies.set(key, merged);
  return merged;
}

const WEAR = {
  gridiron: { pads: true, sleeve: "short", legs: "long", sockHigh: true, sole: 0xe9e4da },
  court: { sleeve: "none", legs: "short", baggy: true },
  rink: { pads: true, sleeve: "long", legs: "long", sockHigh: true, skates: true, glove: "hockey", hoop: true },
  pitch: { sleeve: "short", legs: "short", sockHigh: true, sole: 0xe07a3c },
  tennis: { sleeve: "short", legs: "short", seg: 16 },
  diamond: { sleeve: "short", legs: "long", sockHigh: true },
  green: { sleeve: "short", legs: "long", seg: 16 },
};

/** The kit data of a body, from what a player wears in sports-world.js. */
export function kitOf(kind, look, { gear = null, glove = null, keeper = false } = {}) {
  const wear = WEAR[kind];
  const kit = {
    sport: kind, seg: 12, hairstyle: look.hairstyle ?? "short", helmet: Boolean(look.helmet), brim: Boolean(look.brim), ...wear, gear, glove: glove ?? wear.glove ?? null,
  };
  for (const name of ["shirt", "trim", "shorts", "sock", "boot", "skin", "hair", "hat"]) kit[name] = hex(look[name]);
  if (keeper) Object.assign(kit, kind === "rink" ? { glove: "keeper" } : { shirt: look.keeperShirt ?? 0xe6d43a, sleeve: "long", glove: "keeper" });
  return kit;
}

/* ── The rig ────────────────────────────────────────────────────────────── */

const X = new Vector3();
const Y = new Vector3();
const Z = new Vector3();
const reach = new Vector3();
const pole = new Vector3();
const elbow = new Vector3();
const basis = new Matrix4();
const euler = new Euler();
const qa = new Quaternion();
const qb = new Quaternion();
const qc = new Quaternion();

/** Where each number of a pose is kept: angles in radians, hands in the torso's own space. */
export const P = {
  torso: 0, head: 3, handL: 6, handR: 9, gear: 12, thighL: 15, thighR: 18, kneeL: 21, kneeR: 22, lift: 23, pitch: 24, roll: 25, x: 26, y: 27, z: 28, turn: 29, holds: 30, armed: 31, size: 32,
};

/** Turn the shoulder and bend the elbow so that the hand meets `at`. */
function bend(upper, fore, side, pose, at) {
  reach.set(pose[at] - side * SHOULDER[0], pose[at + 1] - SHOULDER[1], pose[at + 2]);
  const far = Math.min(reach.length(), UPPER + FORE - 0.004);
  const d = Math.max(0.1, far);
  Y.copy(reach).normalize();
  // Elbows point back, down and a little out.
  pole.set(side * 0.55, -0.5, -0.85);
  pole.addScaledVector(Y, -pole.dot(Y)).normalize();
  const cos = (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d);
  const along = Math.min(1, Math.max(-1, cos));
  elbow.copy(Y).multiplyScalar(along).addScaledVector(pole, Math.sqrt(1 - along * along));
  Y.copy(elbow).negate();
  X.crossVectors(elbow, pole).normalize();
  Z.crossVectors(X, Y);
  upper.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
  const inner = (UPPER * UPPER + FORE * FORE - d * d) / (2 * UPPER * FORE);
  fore.rotation.set(-(Math.PI - Math.acos(Math.min(1, Math.max(-1, inner)))), 0, 0);
}

export class Athlete {
  /** @param {object} kit from kitOf() @param {number} tall standing height in the scene */
  constructor(kit, tall) {
    this.tall = tall;
    this.root = new Group();
    this.body = new Group();
    this.root.add(this.body);
    this.root.scale.setScalar(tall / STATURE);
    const bones = [];
    for (const [name, parent, x, y, z] of RIG) {
      const bone = new Bone();
      bone.position.set(x, y, z);
      this[name] = bone;
      if (parent >= 0) bones[parent].add(bone);
      bones.push(bone);
    }
    const mesh = new SkinnedMesh(bodyGeometry(kit), finishMaterial("figure"));
    mesh.add(bones[0], bones[6], bones[7]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new Skeleton(bones));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 2);
    this.mesh = mesh;
    this.body.add(mesh);
    this.pose = new Float32Array(P.size);
    this.goal = new Float32Array(P.size);
    this.fresh = true;
  }

  /**
   * Take a step toward the pose for what the player is doing.
   * @param {number} dt
   * @param {{ x: number, y: number, z: number, turn: number }} spot in the scene
   * @param {(goal: Float32Array) => void} act writes the pose into `goal`
   */
  update(dt, spot, act, quick = 16) {
    const { pose, goal } = this;
    goal.fill(0);
    goal[P.armed] = 1;
    act(goal);
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * quick);
    for (let i = 0; i < P.x; i += 1) pose[i] += (goal[i] - pose[i]) * k;
    pose[P.x] = spot.x; pose[P.y] = spot.y; pose[P.z] = spot.z;
    const turn = spot.turn - pose[P.turn];
    pose[P.turn] += Math.atan2(Math.sin(turn), Math.cos(turn)) * (this.fresh ? 1 : 1 - Math.exp(-dt * 11));
    pose[P.holds] = goal[P.holds];
    pose[P.armed] = goal[P.armed];
    this.fresh = false;
    this.apply(pose);
  }

  /** Stand exactly as `pose` says, for a replay or a still. */
  apply(pose) {
    const { torso, head, thighL, thighR, shinL, shinR, gear, body, root } = this;
    torso.rotation.set(pose[P.torso], pose[P.torso + 1], pose[P.torso + 2]);
    head.rotation.set(pose[P.head], pose[P.head + 1], pose[P.head + 2]);
    thighL.rotation.set(pose[P.thighL], pose[P.thighL + 1], pose[P.thighL + 2]);
    thighR.rotation.set(pose[P.thighR], pose[P.thighR + 1], pose[P.thighR + 2]);
    shinL.rotation.x = pose[P.kneeL];
    shinR.rotation.x = pose[P.kneeR];
    torso.position.y = HIP;
    bend(this.upperR, this.foreR, -1, pose, P.handR);
    // What is held is aimed from the chest, whatever the arm is doing.
    qa.setFromEuler(euler.set(pose[P.gear], pose[P.gear + 1], pose[P.gear + 2]));
    gear.quaternion.copy(qb.copy(this.upperR.quaternion).multiply(qc.copy(this.foreR.quaternion)).invert().multiply(qa));
    gear.scale.setScalar(pose[P.armed] ? 1 : 0.001);
    if (pose[P.holds]) {
      reach.set(0, pose[P.holds], 0).applyQuaternion(qa);
      for (let i = 0; i < 3; i += 1) pose[P.handL + i] = pose[P.handR + i] + reach.getComponent(i);
    }
    bend(this.upperL, this.foreL, 1, pose, P.handL);
    body.position.y = pose[P.lift];
    body.rotation.set(pose[P.pitch], 0, pose[P.roll]);
    root.position.set(pose[P.x], pose[P.y], pose[P.z]);
    root.rotation.y = pose[P.turn];
    root.updateMatrixWorld(true);
  }

  /** Where the right hand is, in the scene. */
  hand(out) { return out.set(0, -FORE, 0.02).applyMatrix4(this.foreR.matrixWorld); }
}

/* ── How they move ──────────────────────────────────────────────────────── */

const { sin, cos, abs, max, min, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const put = (g, at, x, y, z) => { g[at] = x; g[at + 1] = y; g[at + 2] = z; };
const smooth = (t) => t * t * (3 - 2 * t);

/** Knees bent by `k`, feet apart, the hips dropping to keep the boots on the ground. */
function crouch(g, k, spread = 0.12, stagger = 0) {
  put(g, P.thighL, -k - stagger, 0, spread);
  put(g, P.thighR, -k + stagger, 0, -spread);
  g[P.kneeL] = k * 1.9 + stagger * 0.4;
  g[P.kneeR] = k * 1.9 - stagger * 0.4 + max(0, stagger) * 0.7;
  g[P.lift] = -(HIP - (THIGH * cos(k) + 0.41 * cos(k * 0.9))) * 0.98;
}

function stand(g, t, phase) {
  const breathe = sin(t * 1.7 + phase);
  put(g, P.torso, 0.05, sin(t * 0.5 + phase) * 0.08, 0);
  put(g, P.head, 0, sin(t * 0.37 + phase) * 0.25, 0);
  put(g, P.handL, 0.26, 0.0 + breathe * 0.006, 0.07);
  put(g, P.handR, -0.26, 0.0 - breathe * 0.006, 0.07);
  put(g, P.gear, 2.6, 0, 0);
  crouch(g, 0.1, 0.08, 0.05 * sin(phase));
}

/** A run at `pace`, from a jog at 0 to flat out at 1. */
function run(g, stride, pace) {
  const s = sin(stride);
  const c = cos(stride);
  const amp = mix(0.5, 0.98, pace);
  put(g, P.torso, mix(0.1, 0.34, pace), -s * 0.18, 0);
  put(g, P.head, -mix(0.04, 0.2, pace), s * 0.12, 0);
  put(g, P.thighL, -s * amp - 0.22 * pace, 0, 0.03);
  put(g, P.thighR, s * amp - 0.22 * pace, 0, -0.03);
  g[P.kneeL] = 0.22 + max(0, c) * mix(0.9, 1.7, pace) + max(0, s) * 0.35;
  g[P.kneeR] = 0.22 + max(0, -c) * mix(0.9, 1.7, pace) + max(0, -s) * 0.35;
  const arm = mix(0.13, 0.25, pace);
  put(g, P.handL, 0.23 - max(0, -s) * 0.08, 0.12 - s * arm * 0.7, 0.13 - s * arm);
  put(g, P.handR, -0.23 + max(0, s) * 0.08, 0.12 + s * arm * 0.7, 0.13 + s * arm);
  put(g, P.gear, 1.2, 0, 0);
  g[P.lift] = -0.045 + abs(c) * 0.055 * (0.6 + pace);
}

/** Long low strides with both hands on the stick. */
function skate(g, stride, pace, t, phase) {
  const s = sin(stride * 0.55);
  const k = mix(0.42, 0.66, pace);
  crouch(g, k, 0.1, 0);
  g[P.thighL] += -max(0, s) * 0.3 * pace + max(0, -s) * 0.75 * pace;
  g[P.thighR] += -max(0, -s) * 0.3 * pace + max(0, s) * 0.75 * pace;
  g[P.thighL + 2] = 0.1 + max(0, -s) * 0.42 * pace;
  g[P.thighR + 2] = -0.1 - max(0, s) * 0.42 * pace;
  g[P.kneeL] -= max(0, -s) * 0.75 * pace;
  g[P.kneeR] -= max(0, s) * 0.75 * pace;
  g[P.roll] = s * 0.09 * pace;
  put(g, P.torso, mix(0.42, 0.74, pace), s * 0.2 * pace, 0);
  put(g, P.head, -mix(0.32, 0.6, pace), -s * 0.12 * pace + sin(t * 0.6 + phase) * 0.12, 0);
  put(g, P.handR, -0.2, 0.06, 0.3);
  put(g, P.gear, 2.1 - g[P.torso] * 0.9, 0.0, 0.1);
  g[P.holds] = -0.34;
}

const CROUCHES = {
  /** Three points on the turf. */
  line(g) {
    crouch(g, 1.02, 0.2, 0.18);
    put(g, P.torso, 1.12, 0, 0);
    put(g, P.head, -0.78, 0, 0);
    put(g, P.handR, -0.1, -0.03, 0.12);
    put(g, P.handL, 0.24, 0.06, 0.2);
  },
  back(g) {
    crouch(g, 0.44, 0.18, 0);
    put(g, P.torso, 0.52, 0, 0);
    put(g, P.head, -0.36, 0, 0);
    put(g, P.handL, 0.17, 0.02, 0.23);
    put(g, P.handR, -0.17, 0.02, 0.23);
  },
  /** Arms wide in front of a man. */
  guard(g, t, phase) {
    crouch(g, 0.5, 0.26, 0);
    put(g, P.torso, 0.3, sin(t * 2.2 + phase) * 0.1, 0);
    put(g, P.head, -0.2, 0, 0);
    put(g, P.handL, 0.5, 0.3 + sin(t * 5 + phase) * 0.05, 0.22);
    put(g, P.handR, -0.5, 0.3 + cos(t * 5 + phase) * 0.05, 0.22);
  },
};

/** One-off moves: `u` runs from 0 to 1 through each. */
const MOVES = {
  throw(g, u) {
    const wind = smooth(min(1, u / 0.35));
    const out = smooth(min(1, max(0, (u - 0.3) / 0.3)));
    crouch(g, 0.2, 0.12, 0.34);
    put(g, P.torso, mix(-0.08, 0.3, out), mix(-0.75 * wind, 0.55, out), 0);
    put(g, P.head, 0, mix(0.6 * wind, -0.35, out), 0);
    put(g, P.handR, mix(-0.3, -0.12, out), mix(0.6, 0.36 + (1 - abs(out * 2 - 1)) * 0.34, out), mix(-0.2, 0.4, out));
    put(g, P.handL, mix(0.3, 0.2, out), mix(0.44, 0.06, out), mix(0.32, 0.05, out));
  },
  kick(g, u) {
    const back = smooth(min(1, u / 0.35));
    const out = smooth(min(1, max(0, (u - 0.3) / 0.35)));
    put(g, P.torso, mix(0.12, -0.12, out), mix(0.4 * back, -0.35, out), 0);
    put(g, P.thighL, -0.14, 0, 0.06);
    g[P.kneeL] = 0.32;
    put(g, P.thighR, mix(0.75 * back, -1.15, out), 0, -0.06);
    g[P.kneeR] = mix(1.35 * back, 0.12, out);
    put(g, P.handL, 0.44, 0.3, mix(-0.1, 0.22, out));
    put(g, P.handR, -0.42, 0.24, mix(0.2, -0.18, out));
    g[P.lift] = -0.02;
  },
  /** Slap shot. */
  shot(g, u) {
    const back = smooth(min(1, u / 0.35));
    const out = smooth(min(1, max(0, (u - 0.3) / 0.3)));
    skate(g, 0, 0, 0, 0);
    put(g, P.torso, 0.5, mix(-0.85 * back, 0.75, out), 0);
    put(g, P.handR, -0.2, mix(0.16, 0.12, out), mix(0.14, 0.38, out));
    put(g, P.gear, mix(mix(1.5, 2.9, back), 1.15, out), 0, mix(0.5 * back, -0.1, out));
  },
  swing(g, u) {
    const out = smooth(min(1, u / 0.55));
    crouch(g, 0.26, 0.24, 0);
    put(g, P.torso, 0.16, mix(-0.55, 1.35, out), 0);
    put(g, P.head, 0, mix(1.35, -0.2, out), 0);
    put(g, P.handR, mix(-0.2, 0.1, out), mix(0.36, 0.3, min(1, out * 2)), mix(0.12, 0.34, sin(min(1, out * 1.2) * PI * 0.5)));
    put(g, P.gear, mix(-0.3, 1.5, min(1, out * 2.2)), 0, mix(0.4, 0.9, max(0, out * 2 - 1)));
    g[P.gear + 1] = mix(0, 1.1, max(0, out * 2 - 1));
    g[P.holds] = -0.07;
  },
  forehand(g, u) {
    const out = smooth(min(1, u / 0.6));
    crouch(g, 0.32, 0.2, 0.22);
    put(g, P.torso, 0.14, mix(-0.85, 0.8, out), 0);
    put(g, P.head, 0, mix(0.7, -0.5, out), 0);
    put(g, P.handR, mix(-0.44, 0.12, out), mix(0.12, 0.5, out), mix(-0.02, 0.34, sin(out * PI * 0.62)));
    put(g, P.gear, mix(1.3, 0.3, out), 0, mix(1.35, -0.7, out));
    put(g, P.handL, mix(0.2, 0.36, out), 0.3, mix(0.34, 0.0, out));
  },
  serve(g, u) {
    const up = smooth(min(1, u / 0.4));
    const out = smooth(min(1, max(0, (u - 0.38) / 0.3)));
    crouch(g, mix(0.3, 0.06, out), 0.1, 0.2);
    put(g, P.torso, mix(-0.18 * up, 0.32, out), mix(-0.6 * up, 0.5, out), 0);
    put(g, P.head, mix(-0.4 * up, 0.05, out), 0, 0);
    put(g, P.handR, mix(-0.3, -0.05, out), mix(mix(0.2, 0.62, up), 0.4 + (1 - abs(out * 2 - 1)) * 0.46, out), mix(-0.14, 0.38, out));
    put(g, P.gear, mix(-0.9 * up, 1.5, out), 0, 0);
    put(g, P.handL, 0.14, mix(mix(0.2, 0.86, up), 0.1, out), mix(0.26, 0.08, out));
  },
  jumper(g, u) {
    const up = smooth(min(1, u / 0.4));
    const hop = sin(min(1, u) * PI);
    crouch(g, 0.5 * (1 - up), 0.1, 0.04);
    g[P.lift] += hop * 0.3;
    put(g, P.torso, 0.04, 0, 0);
    put(g, P.head, -0.22, 0, 0);
    put(g, P.handR, mix(-0.16, -0.1, up), mix(0.24, 0.82, up), mix(0.26, 0.22 + max(0, u - 0.5) * 0.2, up));
    put(g, P.handL, mix(0.12, 0.13, up), mix(0.26, 0.72, up), mix(0.25, 0.16, up));
  },
  /** A golf swing, or a putt when `k` is small. */
  club(g, u, k) {
    const back = smooth(min(1, u / 0.42));
    const through = smooth(min(1, max(0, (u - 0.42) / 0.26)));
    const turn = mix(-back, 1, through) * k;
    crouch(g, 0.24, 0.17, 0);
    put(g, P.torso, mix(0.62, 0.36, max(0, turn)), turn * 1.1, 0);
    put(g, P.head, 0.1, -turn * 0.85, 0);
    put(g, P.handR, -0.02 - turn * -0.24, 0.05 + abs(turn) * 0.42, 0.34 - abs(turn) * 0.1);
    put(g, P.gear, 2.72 - abs(turn) * 1.5, 0, -turn * 2.1);
    g[P.holds] = -0.07;
  },
};

/**
 * Write a player's pose.
 * @param {Float32Array} g
 * @param {object} a what they are doing
 * @param {string} a.kind the kind of place, as in sports-world.js
 * @param {number} a.t clock, `a.phase` a number that tells players apart
 * @param {number} a.pace 0 at a stand, 1 flat out
 */
export function act(g, { kind, t, phase, stride, pace, pose, move, u, ready, power = 1, holding }) {
  const moving = pace > 0.05;
  if (move && u < 1) { stand(g, t, phase); MOVES[move](g, u, power); return; }
  if (pose === "cheer") { cheer(g, t, phase, kind, moving ? stride : null, pace); return; }
  if (pose === "down" || pose === "dive") { fall(g, pose === "dive", phase); return; }
  if (pose === "slump") {
    stand(g, t, phase);
    put(g, P.torso, 0.34, 0, 0);
    put(g, P.head, 0.42, sin(t * 0.8 + phase) * 0.15, 0);
    if (kind === "green" || phase % 2 < 1) { put(g, P.handL, 0.19, 0.0, 0.12); put(g, P.handR, -0.19, 0.0, 0.12); }
    return;
  }
  if (kind === "rink") skate(g, stride, min(1, pace), t, phase);
  else if (moving) run(g, stride, min(1, pace));
  else if (pose === "ready" && ready) CROUCHES[ready](g, t, phase);
  else stand(g, t, phase);
  if (pose === "reach") {
    put(g, P.handL, 0.12, 0.76, 0.26);
    put(g, P.handR, -0.12, 0.78, 0.26);
    g[P.head] = -0.35;
    g[P.holds] = 0;
    g[P.torso] *= 0.4;
  } else if (holding === "tuck") put(g, P.handR, -0.15, 0.16, 0.2);
  else if (holding === "chest") { put(g, P.handR, -0.09, 0.2, 0.27); put(g, P.handL, 0.09, 0.2, 0.27); }
}

function cheer(g, t, phase, kind, stride, pace) {
  if (stride != null) run(g, stride, min(1, pace)); else crouch(g, 0.12 + abs(sin(t * 4 + phase)) * 0.12, 0.12, 0);
  const wave = sin(t * 8 + phase) * 0.06;
  g[P.torso] = -0.06;
  g[P.head] = -0.18;
  const one = phase % 3 < 1 && kind !== "rink";
  put(g, P.handL, one ? 0.24 : 0.3, one ? 0.1 : 0.8 + wave, one ? 0.2 : 0.04);
  put(g, P.handR, -0.26, 0.82 - wave, 0.06);
  put(g, P.gear, kind === "rink" ? -0.2 : 0.1, 0, 0.5);
  g[P.holds] = 0;
}

function fall(g, forward, phase) {
  g[P.pitch] = forward ? 1.42 : -1.4;
  g[P.lift] = forward ? 0.12 : 0.14;
  put(g, P.torso, forward ? -0.2 : 0.12, 0, 0);
  put(g, P.head, forward ? -0.6 : 0.3, 0, 0);
  put(g, P.handL, 0.2, forward ? 0.8 : 0.5, forward ? 0.1 : 0.2);
  put(g, P.handR, -0.2, forward ? 0.82 : 0.3, 0.2);
  put(g, P.thighL, forward ? 0.1 : -0.5, 0, 0.18);
  put(g, P.thighR, forward ? -0.3 : -0.1, 0, -0.14);
  g[P.kneeL] = forward ? 0.3 : 0.9;
  g[P.kneeR] = 0.5 + (phase % 1) * 0.4;
}

/* ── Things shared by a squad ───────────────────────────────────────────── */

const flatten = new Matrix4();
const unit = new Vector3(1, 1, 1);

/** Shirt numbers front and back for everyone in one draw call. */
export class Numbers {
  constructor(count) {
    const map = canvasTexture("athlete-numbers", 1024, 1024, (c, w) => {
      c.clearRect(0, 0, w, w);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `800 82px ${FONT_UI}`;
      for (let i = 0; i < 100; i += 1) c.fillText(String(i), (i % 10) * 102.4 + 51, Math.floor(i / 10) * 102.4 + 55);
    });
    const geometry = new PlaneGeometry(0.2, 0.2);
    this.cell = new InstancedBufferAttribute(new Float32Array(count * 4), 2);
    geometry.setAttribute("cell", this.cell);
    const material = new MeshStandardMaterial({ map, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 cell;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = (cell + vec2(uv.x, uv.y)) / 10.0;");
    };
    this.mesh = new InstancedMesh(geometry, material, count * 2);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.count = count;
    this.back = new Matrix4().compose(new Vector3(0, 0.29, -0.152), new Quaternion().setFromEuler(new Euler(0.06, Math.PI, 0)), unit);
    this.front = new Matrix4().compose(new Vector3(0, 0.27, 0.152), new Quaternion().setFromEuler(new Euler(-0.1, 0, 0)), new Vector3(0.75, 0.75, 1));
    for (let i = 0; i < count * 2; i += 1) this.mesh.setColorAt(i, new Color(0xffffff));
  }

  set(i, number, color) {
    for (const k of [i * 2, i * 2 + 1]) {
      this.cell.setXY(k, number % 10, 9 - Math.floor(number / 10));
      this.mesh.setColorAt(k, qColor.set(color));
    }
    this.cell.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }

  place(i, athlete) {
    this.mesh.setMatrixAt(i * 2, flatten.multiplyMatrices(athlete.torso.matrixWorld, this.back));
    this.mesh.setMatrixAt(i * 2 + 1, flatten.multiplyMatrices(athlete.torso.matrixWorld, this.front));
  }

  hide(i) { for (const k of [i * 2, i * 2 + 1]) this.mesh.setMatrixAt(k, flatten.makeScale(0, 0, 0)); }
  flush() { this.mesh.instanceMatrix.needsUpdate = true; }
}
const qColor = new Color();

/** Soft shadows underfoot: four faint ones, as floodlights throw, and a dark one where the boots meet the ground. */
export class Shadows {
  constructor(count, { strength = 0.62, lobes = 4 } = {}) {
    const map = canvasTexture(`athlete-shadow-${lobes}`, 256, 256, (c, w) => {
      c.clearRect(0, 0, w, w);
      c.translate(w / 2, w / 2);
      for (let i = 0; i < lobes; i += 1) {
        c.save();
        c.rotate((i / lobes) * Math.PI * 2 + 0.5);
        c.scale(1, 0.34);
        const g = c.createRadialGradient(w * 0.2, 0, 0, w * 0.2, 0, w * 0.27);
        g.addColorStop(0, "rgba(6,3,12,.5)");
        g.addColorStop(1, "rgba(6,3,12,0)");
        c.fillStyle = g;
        c.beginPath(); c.arc(w * 0.2, 0, w * 0.27, 0, 7); c.fill();
        c.restore();
      }
      const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.17);
      g.addColorStop(0, "rgba(6,3,12,.9)");
      g.addColorStop(1, "rgba(6,3,12,0)");
      c.fillStyle = g;
      c.fillRect(-w / 2, -w / 2, w, w);
    });
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map, transparent: true, opacity: strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), count);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.count = count;
    this.at = new Vector3();
    this.size = new Vector3();
    this.level = new Quaternion();
    for (let i = 0; i < count; i += 1) this.set(i, 0, 0, 0);
  }

  /** @param {number} size across; 0 hides it. */
  set(i, x, z, size, y = 0.04) { this.mesh.setMatrixAt(i, flatten.compose(this.at.set(x, y, z), this.level, this.size.set(size, 1, size))); }
  flush() { this.mesh.instanceMatrix.needsUpdate = true; }
}

