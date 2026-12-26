/**
 * The 3D horse and rider. A horse is one smooth skin grown around its skeleton:
 * muscles and bones are soft shapes, the skin is the surface where they blend,
 * and each point follows the bones it grew from. Built once, in code, then shared
 * by every horse; a coat is only a different set of vertex colours.
 */
import {
  Bone, BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh,
  MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Uint16BufferAttribute, Vector3, mergeGeometries,
} from "../../vendor/three.bundle.js";
import { seeded } from "./hash.js";
import { COATS, poseHorse, REST, SEATS } from "./horse-rig.js";
import { canvasTexture } from "./kit.js";

// ─── Growing a surface around soft shapes ──────────────────────────────────

/**
 * A soft shape: a rounded cone from `a` to `b`, radius `ra` to `rb`, squashed in
 * z by `flat`. `bone` is what it is attached to.
 */
const soft = (bone, a, b, ra, rb = ra, flat = 1) => ({ bone, a, b, ra, rb, flat });

function distance(s, x, y, z) {
  const [ax, ay, az] = s.a;
  const dx = s.b[0] - ax; const dy = s.b[1] - ay; const dz = (s.b[2] - az) / s.flat;
  const px = x - ax; const py = y - ay; const pz = (z - az) / s.flat;
  const len = dx * dx + dy * dy + dz * dz;
  const t = len ? Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / len)) : 0;
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (s.ra + (s.rb - s.ra) * t);
}

const field = (shapes, k, x, y, z) => {
  let sum = 0;
  for (const s of shapes) sum += Math.exp(-distance(s, x, y, z) / k);
  return -k * Math.log(sum + 1e-30);
};

/**
 * Skin a set of soft shapes: sample the blended distance on a grid, drop one
 * vertex in every cell the surface crosses, join neighbours into quads, then
 * slide each vertex onto the true surface and read its normal there.
 */
function growSkin(shapes, { cell, k }) {
  const margin = k * 5;
  const lo = [Infinity, Infinity, Infinity]; const hi = [-Infinity, -Infinity, -Infinity];
  for (const s of shapes) {
    const r = Math.max(s.ra, s.rb) + margin;
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], s.a[i] - r, s.b[i] - r);
      hi[i] = Math.max(hi[i], s.a[i] + r, s.b[i] + r);
    }
  }
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell[i]) + 1);
  const [nx, ny, nz] = n;
  const sum = new Float32Array(nx * ny * nz);
  const id = (i, j, l) => i + nx * (j + ny * l);
  for (const s of shapes) {
    const r = Math.max(s.ra, s.rb) + margin;
    const from = [0, 1, 2].map((i) => Math.max(0, Math.floor((Math.min(s.a[i], s.b[i]) - r - lo[i]) / cell[i])));
    const to = [0, 1, 2].map((i) => Math.min(n[i] - 1, Math.ceil((Math.max(s.a[i], s.b[i]) + r - lo[i]) / cell[i])));
    for (let l = from[2]; l <= to[2]; l++) for (let j = from[1]; j <= to[1]; j++) for (let i = from[0]; i <= to[0]; i++) {
      sum[id(i, j, l)] += Math.exp(-distance(s, lo[0] + i * cell[0], lo[1] + j * cell[1], lo[2] + l * cell[2]) / k);
    }
  }
  const inside = (i, j, l) => sum[id(i, j, l)] > 1;
  const vertexAt = new Int32Array(nx * ny * nz).fill(-1);
  const verts = [];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let count = 0; let x = 0; let y = 0; let z = 0; let corners = 0;
    for (let c = 0; c < 8; c++) corners += inside(i + (c & 1), j + ((c >> 1) & 1), l + (c >> 2)) ? 1 : 0;
    if (corners === 0 || corners === 8) continue;
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      if (c & bit) continue;
      const a = sum[id(i + (c & 1), j + ((c >> 1) & 1), l + (c >> 2))];
      const d = c | bit;
      const b = sum[id(i + (d & 1), j + ((d >> 1) & 1), l + (d >> 2))];
      if ((a > 1) === (b > 1)) continue;
      const da = -Math.log(a + 1e-30); const db = -Math.log(b + 1e-30);
      const t = da / (da - db);
      x += (c & 1) + (bit === 1 ? t : 0); y += ((c >> 1) & 1) + (bit === 2 ? t : 0); z += (c >> 2) + (bit === 4 ? t : 0);
      count += 1;
    }
    vertexAt[id(i, j, l)] = verts.length;
    verts.push([lo[0] + (i + x / count) * cell[0], lo[1] + (j + y / count) * cell[1], lo[2] + (l + z / count) * cell[2]]);
  }
  const index = [];
  const quad = (flip, a, b, c, d) => (flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d));
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = inside(i, j, l);
    const v = (di, dj, dl) => vertexAt[id(i - di, j - dj, l - dl)];
    if (here !== inside(i + 1, j, l)) quad(!here, v(0, 1, 1), v(0, 0, 1), v(0, 0, 0), v(0, 1, 0));
    if (here !== inside(i, j + 1, l)) quad(here, v(1, 0, 1), v(0, 0, 1), v(0, 0, 0), v(1, 0, 0));
    if (here !== inside(i, j, l + 1)) quad(!here, v(1, 1, 0), v(0, 1, 0), v(0, 0, 0), v(1, 0, 0));
  }
  const position = new Float32Array(verts.length * 3);
  const normal = new Float32Array(verts.length * 3);
  const e = 0.004;
  verts.forEach((p, i) => {
    const near = shapes.filter((s) => distance(s, ...p) < k * 7);
    let g = [0, 1, 0];
    for (let step = 0; step < 4; step++) {
      const [x, y, z] = p;
      const d = field(near, k, x, y, z);
      g = [field(near, k, x + e, y, z) - field(near, k, x - e, y, z), field(near, k, x, y + e, z) - field(near, k, x, y - e, z), field(near, k, x, y, z + e) - field(near, k, x, y, z - e)];
      const len = Math.hypot(...g) || 1;
      const slope = len / (2 * e);
      g = g.map((v) => v / len);
      if (step < 3) {
        const move = Math.max(-0.03, Math.min(0.03, d / Math.max(0.4, slope)));
        for (let c = 0; c < 3; c++) p[c] -= g[c] * move;
      }
    }
    position.set(p, i * 3);
    normal.set(g, i * 3);
  });
  return { position, normal, index, verts };
}

// ─── Anatomy ───────────────────────────────────────────────────────────────

const BONES = ["trunk", "neck1", "neck2", "head", ...["LF", "RF", "LH", "RH"].flatMap((leg) => ["upper", "middle", "cannon", "pastern"].map((part) => `${leg}.${part}`)), "tail1", "tail2", "tail3"];
const at = ([x, y], z = 0) => [x, y, z];

function trunkShapes() {
  return [
    soft("trunk", [-0.36, 1.3, 0], [0.05, 1.23, 0], 0.225, 0.27, 0.92),
    soft("trunk", [0.05, 1.23, 0], [0.4, 1.23, 0], 0.27, 0.3, 0.84),
    soft("trunk", [0.4, 1.25, 0], [0.6, 1.25, 0], 0.28, 0.2, 0.74),
    soft("trunk", [0.18, 1.45, 0], [0.44, 1.52, 0], 0.075, 0.08, 0.7),
    soft("trunk", [-0.42, 1.44, 0], [-0.2, 1.42, 0], 0.13, 0.09, 0.85),
    soft("trunk", [-0.44, 1.43, 0], [-0.7, 1.33, 0], 0.13, 0.085, 0.8),
    soft("neck1", [0.52, 1.34, 0], REST_MID, 0.235, 0.165, 0.5),
    soft("neck2", REST_MID, [1.02, 1.855, 0], 0.165, 0.1, 0.55),
    soft("neck1", [0.52, 1.56, 0], [0.76, 1.76, 0], 0.045, 0.04, 0.8),
    soft("neck2", [0.8, 1.79, 0], [1.02, 1.95, 0], 0.038, 0.03, 0.8),
  ];
}
const REST_MID = at(REST.neck2);

function headShapes() {
  const angle = Math.atan2(REST.muzzle[1] - REST.head[1], REST.muzzle[0] - REST.head[0]);
  const c = Math.cos(angle); const s = Math.sin(angle);
  const on = (along, out, z = 0) => [REST.head[0] + along * c - out * s, REST.head[1] + along * s + out * c, z];
  const shapes = [
    soft("head", on(0.03, 0.005), on(0.17, 0.015), 0.078, 0.07, 0.82),
    soft("head", on(0.15, 0.015), on(0.44, 0.004), 0.062, 0.042, 0.72),
    soft("head", on(0.46, 0.004), on(0.53, -0.004), 0.043, 0.037, 0.95),
    soft("head", on(0.44, -0.035), on(0.5, -0.04), 0.022, 0.02, 1),
  ];
  for (const side of [-1, 1]) {
    shapes.push(soft("head", on(0.13, -0.045, side * 0.03), on(0.2, -0.035, side * 0.026), 0.068, 0.055, 0.5));
    shapes.push(soft("head", on(0.155, 0.05, side * 0.05), on(0.175, 0.048, side * 0.05), 0.019));
    shapes.push(soft("head", on(0.51, 0.012, side * 0.026), on(0.525, 0.008, side * 0.026), 0.018));
  }
  return { shapes, on, angle };
}

function legShapes(leg) {
  const z = leg.startsWith("L") ? -1 : 1;
  const bone = (part) => `${leg}.${part}`;
  if (leg.endsWith("F")) return [
    soft("trunk", [0.36, 1.42, 0.09 * z], [0.56, 1.2, 0.12 * z], 0.105, 0.115, 0.7),
    soft(bone("upper"), [0.56, 1.14, 0.12 * z], [0.44, 1.02, 0.13 * z], 0.1, 0.088, 0.85),
    soft(bone("middle"), at(REST.elbow, 0.125 * z), [0.435, 0.72, 0.115 * z], 0.082, 0.056),
    soft(bone("middle"), [0.435, 0.72, 0.115 * z], at(REST.knee, 0.11 * z), 0.05, 0.036),
    soft(bone("cannon"), [0.45, 0.55, 0.11 * z], [0.445, 0.5, 0.11 * z], 0.043, 0.035),
    soft(bone("cannon"), [0.442, 0.48, 0.11 * z], [0.432, 0.23, 0.11 * z], 0.028, 0.026),
    soft(bone("cannon"), [0.415, 0.46, 0.11 * z], [0.405, 0.23, 0.11 * z], 0.014, 0.014),
    soft(bone("pastern"), [0.427, 0.205, 0.11 * z], [0.43, 0.195, 0.11 * z], 0.037),
    soft(bone("pastern"), [0.44, 0.18, 0.11 * z], [0.482, 0.09, 0.11 * z], 0.028, 0.034),
  ];
  return [
    soft("trunk", [-0.36, 1.32, 0.12 * z], [-0.6, 1.28, 0.11 * z], 0.155, 0.13),
    soft(bone("upper"), [-0.5, 1.24, 0.12 * z], [-0.38, 1.04, 0.14 * z], 0.165, 0.11, 0.8),
    soft(bone("upper"), [-0.62, 1.24, 0.1 * z], [-0.53, 0.98, 0.115 * z], 0.135, 0.07, 0.75),
    soft(bone("middle"), [-0.4, 0.99, 0.13 * z], [-0.56, 0.77, 0.12 * z], 0.095, 0.052, 0.85),
    soft(bone("middle"), [-0.56, 0.77, 0.12 * z], [-0.655, 0.62, 0.115 * z], 0.046, 0.034),
    soft(bone("cannon"), [-0.67, 0.6, 0.115 * z], [-0.665, 0.53, 0.115 * z], 0.044, 0.034),
    soft(bone("cannon"), [-0.72, 0.655, 0.115 * z], [-0.7, 0.56, 0.115 * z], 0.02, 0.02),
    soft(bone("cannon"), [-0.662, 0.5, 0.115 * z], [-0.638, 0.23, 0.115 * z], 0.03, 0.028),
    soft(bone("cannon"), [-0.69, 0.5, 0.115 * z], [-0.664, 0.24, 0.115 * z], 0.014, 0.014),
    soft(bone("pastern"), [-0.637, 0.205, 0.115 * z], [-0.633, 0.195, 0.115 * z], 0.038),
    soft(bone("pastern"), [-0.625, 0.18, 0.115 * z], [-0.583, 0.09, 0.115 * z], 0.029, 0.035),
  ];
}

/** Which bones a point follows: the ones whose shapes it lies nearest. */
function skinWeights(verts, shapes) {
  const joints = new Uint16Array(verts.length * 4);
  const weights = new Float32Array(verts.length * 4);
  verts.forEach(([x, y, z], i) => {
    const pull = new Map();
    for (const s of shapes) {
      const w = Math.exp(-Math.max(-0.06, distance(s, x, y, z)) / 0.026);
      pull.set(s.bone, (pull.get(s.bone) ?? 0) + w);
    }
    const best = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = best.reduce((sum, [, w]) => sum + w, 0);
    best.forEach(([bone, w], c) => { joints[i * 4 + c] = BONES.indexOf(bone); weights[i * 4 + c] = w / total; });
  });
  return { joints, weights };
}

/** Rigid or lightly weighted extra geometry: `bind(x, y, z)` returns [[bone, weight], ...]. */
function attach(geo, bind, flow = () => 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const joints = new Uint16Array(pos.count * 4);
  const weights = new Float32Array(pos.count * 4);
  const flows = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    bind(...p).forEach(([bone, w], c) => { joints[i * 4 + c] = BONES.indexOf(bone); weights[i * 4 + c] = w; });
    flows[i] = flow(...p);
  }
  g.setAttribute("skinIndex", new Uint16BufferAttribute(joints, 4));
  g.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
  g.setAttribute("flow", new Float32BufferAttribute(flows, 1));
  g.deleteAttribute("uv");
  return g;
}

/** A flat lock of hair from root to tip, tapering, with a slight curl. */
function lock(root, tip, width, bow = [0, 0, 0], across = [0.7, 0.7, 0]) {
  const steps = 5;
  const quads = [];
  const pointAt = (t) => root.map((v, i) => v + (tip[i] - v) * t + bow[i] * Math.sin(t * Math.PI));
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i / steps, (i + 1) / steps].map((t) => {
      const w = width * (1 - t ** 1.8) * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.7) * Math.PI));
      const p = pointAt(t);
      return [p.map((v, c) => v - across[c] * w), p.map((v, c) => v + across[c] * w)];
    });
    quads.push(...a[0], ...b[0], ...a[1], ...a[1], ...b[0], ...b[1]);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(quads, 3));
  geo.computeVertexNormals();
  return geo;
}

function paint(geo, color) {
  const n = geo.attributes.position.count;
  const out = new Float32Array(n * 3);
  const c = new Color(color);
  for (let i = 0; i < n; i++) c.toArray(out, i * 3);
  geo.setAttribute("color", new BufferAttribute(out, 3));
  return geo;
}

let anatomy = null;
/** Everything about the horse that does not depend on its coat. */
function buildAnatomy() {
  if (anatomy) return anatomy;
  const { shapes: skull, on, angle } = headShapes();
  const shapes = [...trunkShapes(), ...skull, ...["LF", "RF", "LH", "RH"].flatMap(legShapes)];
  const skin = growSkin(shapes, { cell: [0.03, 0.036, 0.022], k: 0.018 });
  const { joints, weights } = skinWeights(skin.verts, shapes);
  const body = new BufferGeometry();
  body.setAttribute("position", new BufferAttribute(skin.position, 3));
  body.setAttribute("normal", new BufferAttribute(skin.normal, 3));
  body.setAttribute("skinIndex", new Uint16BufferAttribute(joints, 4));
  body.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
  body.setAttribute("flow", new Float32BufferAttribute(new Float32Array(skin.verts.length), 1));
  body.setIndex(skin.index);

  const parts = { hoof: [], hair: [], dark: [], coat: [] };
  for (const leg of ["LF", "RF", "LH", "RH"]) {
    const z = leg.startsWith("L") ? -0.11 : 0.11;
    const [x, y] = leg.endsWith("F") ? REST.foreToe : REST.hindToe;
    parts.hoof.push(attach(hoofGeometry(x - 0.012, y, z), () => [[`${leg}.pastern`, 1]]));
  }
  const matrix = new Matrix4();
  for (const side of [-1, 1]) {
    const eye = new SphereGeometry(0.02, 12, 8).applyMatrix4(matrix.makeTranslation(...on(0.165, 0.045, side * 0.053)));
    const nostril = new SphereGeometry(0.012, 8, 6).applyMatrix4(matrix.compose(new Vector3(...on(0.545, 0.006, side * 0.036)), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle + 0.8), new Vector3(1.4, 0.8, 0.6)));
    parts.dark.push(attach(eye, () => [["head", 1]]), attach(nostril, () => [["head", 1]]));
    parts.coat.push(attach(earGeometry(on, side), () => [["head", 1]]));
  }
  const rand = seeded("mane");
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const upper = fade(0.25, 0.65, t);
    const crest = t > 0.94 ? [["head", 1]] : [["neck1", 1 - upper], ["neck2", upper]];
    const root = t < 0.45 ? [0.5 + (0.3 * t) / 0.45, 1.585 + (0.225 * t) / 0.45] : [0.8 + (0.27 * (t - 0.45)) / 0.55, 1.81 + (0.175 * (t - 0.45)) / 0.55];
    const long = 0.2 + rand() * 0.07;
    const tip = [root[0] - 0.05 - rand() * 0.05, root[1] - long, 0.13 + rand() * 0.02];
    parts.hair.push(attach(lock([...root, 0.008], tip, 0.04, [0, 0.05, 0.05], [0.75, 0.6, 0]), () => crest, (x, y) => Math.min(1, Math.max(0, (root[1] - y) / long)) * 0.75));
  }
  parts.hair.push(attach(lock([...on(0.02, 0.08)], on(0.2, 0.1, 0.02), 0.028, [0.02, 0.02, 0], [0, 0.2, 1]), () => [["head", 1]], (x, y) => Math.max(0, 1.9 - y)));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const spread = 0.02 + rand() * 0.035;
    const root = [REST.dock[0] + 0.02 + Math.cos(a) * 0.012, REST.dock[1] - 0.01, Math.sin(a) * 0.02];
    const tip = [REST.dock[0] - 0.05 + Math.cos(a) * spread, REST.dock[1] - 0.72 - rand() * 0.14, Math.sin(a) * spread * 1.6];
    parts.hair.push(attach(lock(root, tip, 0.042, [-0.07, 0.02, Math.sin(a) * 0.05], [Math.sin(a), 0, -Math.cos(a)]), (x, y) => {
      const down = Math.max(0, Math.min(2, (REST.dock[1] - y) / 0.34));
      const low = Math.floor(down);
      const w = down - low;
      return low >= 2 ? [["tail3", 1]] : [[`tail${low + 1}`, 1 - w], [`tail${low + 2}`, w]];
    }, (x, y) => Math.min(1, Math.max(0, (REST.dock[1] - y) / 0.8))));
  }
  anatomy = { body, verts: skin.verts, on, angle, parts: Object.fromEntries(Object.entries(parts).map(([k, list]) => [k, mergeGeometries(list, false)])) };
  return anatomy;
}

function hoofGeometry(x, y, z) {
  const ring = (cx, cy, r, squash = 1) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + (Math.cos(a) < 0 ? 0.012 : 0), z + Math.sin(a) * r * squash]; });
  const top = ring(x - 0.025, y + 0.075, 0.041);
  const low = ring(x, y - 0.02, 0.058);
  const out = [];
  top.forEach((p, i) => {
    const q = top[(i + 1) % 12]; const a = low[i]; const b = low[(i + 1) % 12];
    out.push(...p, ...q, ...a, ...q, ...b, ...a, ...a, ...b, x, y - 0.02, z, ...p, x - 0.025, y + 0.08, z, ...q);
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  return geo;
}

function earGeometry(on, side) {
  const tip = on(-0.115, 0.17, side * 0.062);
  const base = [on(0.015, 0.082, side * 0.022), on(0.055, 0.082, side * 0.04), on(0.03, 0.06, side * 0.066), on(-0.015, 0.06, side * 0.046)];
  const belly = [on(-0.045, 0.125, side * 0.026), on(-0.012, 0.135, side * 0.05), on(-0.03, 0.115, side * 0.08), on(-0.06, 0.105, side * 0.052)];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const quad = side > 0 ? [base[i], belly[i], base[j], base[j], belly[i], belly[j], belly[i], tip, belly[j]] : [base[i], base[j], belly[i], base[j], belly[j], belly[i], belly[i], belly[j], tip];
    out.push(...quad.flat());
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  return geo;
}

const fade = (from, to, v) => { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };

const count = (geo) => Array.from({ length: geo.attributes.position.count }, (_, i) => i);
const coatCache = new Map();
/** The shared horse in one coat: skin, hooves, mane and tail as a single geometry. */
function coatGeometry(id) {
  if (coatCache.has(id)) return coatCache.get(id);
  const { body, verts, on, parts } = buildAnatomy();
  const coat = COATS[id] ?? COATS.bay;
  const tone = Object.fromEntries(["body", "light", "points", "muzzle", "hair", "hoof"].map((k) => [k, new Color(coat[k])]));
  const white = new Color(0xe9e1d6);
  const rand = seeded(id);
  const spots = coat.dapple ? Array.from({ length: 150 }, () => [-0.8 + rand() * 1.5, 0.95 + rand() * 0.65, 0.016 + rand() * 0.016]) : [];
  const [hx, hy] = REST.head;
  const [ux, uy] = on(1, 0).map((v, i) => v - [hx, hy, 0][i]);
  const colors = new Float32Array(verts.length * 3);
  const c = new Color();
  verts.forEach(([x, y, z], i) => {
    const normalY = body.attributes.normal.getY(i);
    c.copy(tone.body).lerp(tone.light, 0.5 * fade(0.35, 1, normalY) + 0.35 * fade(-0.2, -0.9, normalY) * fade(0.9, 1.1, y));
    for (const [sx, sy, r] of spots) {
      const d = Math.hypot(x - sx, y - sy);
      if (d < r && x < 0.75) c.lerp(tone.light, 0.65 * (1 - fade(r * 0.45, r, d)));
    }
    const isLeg = y < 1;
    if (isLeg) c.lerp(tone.points, 1 - fade(0.46, 0.84, y));
    if (coat.socks && y < 0.4 && (z < 0 || x < 0 || coat.socks > 0.8)) c.lerp(white, 1 - fade(0.26 * coat.socks + 0.02, 0.26 * coat.socks + 0.06, y));
    const run = (x - hx) * ux + (y - hy) * uy;
    const out = -(x - hx) * uy + (y - hy) * ux;
    if (x > 0.98 && run > 0) {
      c.lerp(tone.muzzle, fade(0.3, 0.5, run));
      const half = { blaze: 0.026, stripe: 0.012, star: 0.02, none: 0 }[coat.blaze];
      const [from, to] = coat.blaze === "star" ? [0.12, 0.2] : [0.1, 0.5];
      if (half && out > 0.02 && run > from && run < to) c.lerp(white, 1 - fade(half, half + 0.012, Math.abs(z)));
    }
    c.toArray(colors, i * 3);
  });
  body.setAttribute("color", new BufferAttribute(colors, 3));
  const geometry = mergeGeometries([body, ...[[parts.hoof, tone.hoof], [parts.coat, tone.body], [parts.dark, 0x0b0708]].map(([geo, color]) => paint(geo, color).setIndex(count(geo)))], false);
  geometry.computeBoundingSphere();
  const hair = paint(parts.hair.clone(), tone.hair);
  hair.computeBoundingSphere();
  const made = { geometry, hair };
  coatCache.set(id, made);
  return made;
}

// ─── Materials ─────────────────────────────────────────────────────────────

/** Hair drifts back and ripples with `uFlow`, the pace of the horse. */
function hairMaterial(uniforms) {
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float flow; uniform float uFlow; uniform float uBeat;")
      .replace("#include <skinning_vertex>", `#include <skinning_vertex>
        float ripple = sin(uBeat * 6.283 + position.x * 9.0 + position.y * 6.0) * (0.25 + uFlow);
        transformed.x -= flow * flow * uFlow * 0.2;
        transformed.y += flow * uFlow * (0.07 + ripple * 0.05);
        transformed.z += flow * ripple * 0.03;`);
  };
  mat.customProgramCacheKey = () => "horse-hair";
  return mat;
}

let skinMaterial = null;
const horseMaterial = () => (skinMaterial ??= new MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.02, envMapIntensity: 0.75 }));
const cloth = new Map();
const clothMaterial = (color, roughness = 0.7) => {
  const key = `${color}:${roughness}`;
  if (!cloth.has(key)) cloth.set(key, new MeshStandardMaterial({ color, roughness, side: DoubleSide }));
  return cloth.get(key);
};

// ─── Tack and rider ────────────────────────────────────────────────────────

/** A strap following the horse: ribbon through points, each tied to a bone. */
function strap(points, width) {
  const out = [];
  const bones = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const quad = [[a, -1], [b, -1], [a, 1], [a, 1], [b, -1], [b, 1]];
    for (const [p, side] of quad) {
      out.push(p.at[0] + side * width * (p.across?.[0] ?? 0), p.at[1] + side * width * (p.across?.[1] ?? 1), p.at[2] + side * width * (p.across?.[2] ?? 0));
      bones.push(p.bone);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  let i = 0;
  return attach(geo, () => [[bones[i++], 1]]);
}

function tackGeometry(seat) {
  const { on } = buildAnatomy();
  const hand = SEATS[seat].hand;
  const list = [];
  for (const side of [-1, 1]) {
    const face = (a, o, z) => ({ at: on(a, o, side * z), bone: "head", across: [0.7, 0.7, 0] });
    list.push(strap([{ at: [...hand, side * 0.06], bone: "trunk" }, { at: on(0.48, -0.03, side * 0.056), bone: "head" }], 0.009));
    list.push(strap([face(0.02, 0.085, 0.03), face(0.08, 0.03, 0.078), face(0.24, -0.02, 0.066), face(0.47, -0.03, 0.05)], 0.009));
    list.push(strap([{ at: on(0.35, 0.062, 0), bone: "head", across: [0.6, -0.75, 0] }, { at: on(0.35, 0.02, side * 0.052), bone: "head", across: [0.6, -0.75, 0] }, { at: on(0.35, -0.05, side * 0.036), bone: "head", across: [0.6, -0.75, 0] }], 0.01));
    list.push(strap([{ at: on(0.1, 0.09, 0), bone: "head", across: [0.6, -0.75, 0] }, { at: on(0.1, 0.05, side * 0.066), bone: "head", across: [0.6, -0.75, 0] }], 0.01));
  }
  return mergeGeometries(list, false);
}

/** Saddlecloth draped over the back, numbered on both sides. */
function clothGeometry() {
  const { verts } = buildAnatomy();
  const across = 18;
  const along = 6;
  const pos = []; const uv = [];
  const surface = (x, a) => {
    // March out from the spine to the skin at this angle, then stand a little proud of it.
    let r = 0.12;
    const cy = 1.26; const dx = Math.sin(a); const dy = Math.cos(a);
    let best = 0;
    for (const [vx, vy, vz] of verts) {
      if (Math.abs(vx - x) > 0.05) continue;
      const u = vz * dx + (vy - cy) * dy;
      const off = Math.abs(vz * dy - (vy - cy) * dx);
      if (u > 0 && off < 0.045 && u > best && vy > 0.95) best = u;
    }
    r = Math.max(r, best) + 0.014;
    return [x, cy + dy * r, dx * r];
  };
  const grid = Array.from({ length: along + 1 }, (_, i) => Array.from({ length: across + 1 }, (_, j) => {
    const a = ((j / across) * 2 - 1) * 1.72;
    return surface(-0.24 + (i / along) * 0.52, a);
  }));
  for (let i = 0; i < along; i++) for (let j = 0; j < across; j++) {
    const corner = (di, dj) => { pos.push(...grid[i + di][j + dj]); const v = Math.abs(((j + dj) / across) * 2 - 1); const right = j >= across / 2; uv.push(right ? (i + di) / along : 1 - (i + di) / along, 1 - v); };
    corner(0, 0); corner(0, 1); corner(1, 0); corner(1, 0); corner(0, 1); corner(1, 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

let clothCache = null;
function numberCloth(number, silks) {
  clothCache ??= clothGeometry();
  const map = canvasTexture(`cloth:${number}:${silks.cloth}`, 256, 256, (g, w, h) => {
    g.fillStyle = silks.cloth; g.fillRect(0, 0, w, h);
    g.strokeStyle = silks.trim; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h * 2);
    if (number == null) return;
    g.fillStyle = silks.ink; g.font = '800 104px "Figtree Variable", Figtree, system-ui, sans-serif';
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(number), w * 0.42, h * 0.72);
  });
  const mesh = new Mesh(clothCache, new MeshStandardMaterial({ map, roughness: 0.75, side: DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

const riderCache = new Map();
/** Rider parts for a seat, each piece of clothing its own smooth skin. */
function riderParts(seat) {
  if (riderCache.has(seat)) return riderCache.get(seat);
  const j = SEATS[seat];
  const lean = Math.atan2(j.shoulder[1] - j.hip[1], j.shoulder[0] - j.hip[0]);
  const back = [Math.cos(lean + Math.PI / 2) * 0.03, Math.sin(lean + Math.PI / 2) * 0.03];
  const mid = [(j.hip[0] + j.shoulder[0]) / 2 + back[0], (j.hip[1] + j.shoulder[1]) / 2 + back[1]];
  const make = (shapes, fine = 0.02) => {
    const skin = growSkin(shapes, { cell: [fine, fine, fine], k: 0.012 });
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(skin.position, 3));
    geo.setAttribute("normal", new BufferAttribute(skin.normal, 3));
    geo.setIndex(skin.index);
    return geo;
  };
  const both = (fn) => [-1, 1].flatMap(fn);
  const [hx, hy] = j.head;
  const tip = Math.min(0.16, Math.max(0, j.shoulder[0] - j.hip[0]) * 0.36);
  const parts = {
    shirt: make([soft("", at(j.hip), at(mid), 0.1, 0.112, 1.15), soft("", at(mid), at(j.shoulder), 0.108, 0.088, 1.45), ...both((s) => [soft("", at(j.shoulder, s * 0.1), at(j.shoulder, s * 0.16), 0.068)])], 0.024),
    sleeves: make(both((s) => [soft("", at(j.shoulder, s * 0.175), at(j.elbow, s * 0.2), 0.062, 0.05), soft("", at(j.elbow, s * 0.2), [j.hand[0] - 0.05, j.hand[1] + 0.02, s * 0.075], 0.05, 0.034)])),
    pants: make(both((s) => [soft("", at(j.hip, s * 0.05), [j.hip[0] - 0.03, j.hip[1] - 0.02, s * 0.07], 0.115), soft("", at(j.hip, s * 0.08), at(j.knee, s * 0.27), 0.1, 0.064)])),
    boots: make(both((s) => [soft("", at(j.knee, s * 0.275), at(j.foot, s * 0.29), 0.058, 0.04), soft("", [j.foot[0] - 0.02, j.foot[1] - 0.04, s * 0.29], [j.foot[0] + 0.14, j.foot[1] - 0.045, s * 0.295], 0.034, 0.027)])),
    skin: make([soft("", [hx - 0.01, hy - 0.02, 0], [hx + 0.035, hy - 0.035, 0], 0.078, 0.066, 0.9), soft("", [hx + 0.09, hy - 0.03, 0], [hx + 0.095, hy - 0.035, 0], 0.012), soft("", at(j.shoulder), [hx - 0.02, hy - 0.08, 0], 0.045, 0.045), ...both((s) => [soft("", at(j.hand, s * 0.062), [j.hand[0] - 0.03, j.hand[1] + 0.01, s * 0.068], 0.032)])]),
    cap: make([soft("", [hx - 0.02, hy + 0.035, 0], [hx + 0.01, hy + 0.04 , 0], 0.098, 0.094), soft("", [hx + 0.08, hy + 0.02 - tip * 0.1, 0], [hx + 0.135, hy + 0.008 - tip * 0.1, 0], 0.016, 0.01, 4)]),
  };
  riderCache.set(seat, parts);
  return parts;
}

export function buildRider(seat, silks) {
  const parts = riderParts(seat);
  const group = new Group();
  const wear = { shirt: silks.shirt, sleeves: silks.sleeves, pants: silks.pants, boots: "#17110f", skin: "#d9a57e", cap: silks.cap };
  for (const [name, geo] of Object.entries(parts)) {
    const mesh = new Mesh(geo, clothMaterial(wear[name], name === "boots" ? 0.3 : name === "cap" ? 0.38 : 0.62));
    mesh.castShadow = true;
    group.add(mesh);
  }
  return group;
}

// ─── A living horse ────────────────────────────────────────────────────────

const PARENTS = { neck1: "trunk", neck2: "neck1", head: "neck2", middle: "upper", cannon: "middle", pastern: "cannon", tail2: "tail1", tail3: "tail2" };
const restOf = (name) => {
  if (name === "trunk") return REST.trunk;
  if (name.startsWith("tail")) return [REST.dock[0], REST.dock[1] - 0.34 * (Number(name[4]) - 1)];
  if (!name.includes(".")) return REST[name];
  const [leg, part] = name.split(".");
  return REST[(leg.endsWith("F") ? { upper: "scapula", middle: "elbow", cannon: "knee", pastern: "foreFetlock" } : { upper: "hip", middle: "stifle", cannon: "hock", pastern: "hindFetlock" })[part]];
};
const parentOf = (name) => {
  if (name === "trunk") return null;
  if (name === "tail1" || name.endsWith(".upper")) return "trunk";
  if (!name.includes(".")) return PARENTS[name];
  const [leg, part] = name.split(".");
  return `${leg}.${PARENTS[part]}`;
};

/**
 * One horse, with or without a rider. The group stands on its origin facing +X.
 * Call `move(gait, phase, options)` each frame; see poseHorse for the options.
 */
export class HorseModel {
  /** @param {{ coat: string, seat?: string|null, silks?: object, number?: number|null }} spec */
  constructor({ coat, seat = null, silks = null, number = null }) {
    this.group = new Group();
    this.melt = 0;
    this.uniforms = { uFlow: { value: 0 }, uBeat: { value: 0 } };
    this.bones = {};
    const bones = BONES.map((name) => {
      const bone = new Bone();
      const [x, y] = restOf(name);
      const parent = parentOf(name);
      const [px, py] = parent ? restOf(parent) : [0, 0];
      bone.position.set(x - px, y - py, 0);
      (parent ? this.bones[parent] : this.group).add(bone);
      this.bones[name] = bone;
      return bone;
    });
    this.group.updateMatrixWorld(true);
    this.skeleton = new Skeleton(bones);
    const { geometry, hair } = coatGeometry(coat);
    this.hairMaterial = hairMaterial(this.uniforms);
    this.addSkin(geometry, horseMaterial());
    this.addSkin(hair, this.hairMaterial);
    if (seat) {
      if (!riderCache.has(`tack:${seat}`)) riderCache.set(`tack:${seat}`, tackGeometry(seat));
      this.addSkin(riderCache.get(`tack:${seat}`), clothMaterial("#2a1710", 0.5));
      const saddle = new Group();
      saddle.position.set(-REST.trunk[0], -REST.trunk[1], 0);
      this.rider = buildRider(seat, silks);
      this.rider.children[0].name = "shirt";
      saddle.add(numberCloth(number, silks), this.rider);
      this.bones.trunk.add(saddle);
    }
    this.seat = seat;
    this.move("stand", 0);
  }

  addSkin(geometry, material) {
    const mesh = new SkinnedMesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    mesh.bind(this.skeleton, new Matrix4());
    return mesh;
  }

  /** `dt` lets a change of gait melt into the next one instead of snapping. */
  move(gait, phase, options = {}, dt = 0) {
    const pose = poseHorse(gait, phase, options);
    const b = this.bones;
    const key = `${gait}:${options.lead ?? "R"}:${options.jump != null}`;
    if (key !== this.gaitKey) {
      if (dt) { this.from = this.skeleton.bones.map((bone) => bone.rotation.z); this.fromY = b.trunk.position.y; this.melt = 1; }
      this.gaitKey = key;
    }
    b.trunk.position.y = REST.trunk[1] + pose.height;
    b.trunk.rotation.z = pose.trunk;
    b.neck1.rotation.z = pose.neck1 - pose.trunk;
    b.neck2.rotation.z = pose.neck2 - pose.neck1;
    b.head.rotation.z = pose.head - pose.neck2;
    for (const [leg, angles] of Object.entries(pose.legs)) {
      b[`${leg}.upper`].rotation.z = angles.upper - pose.trunk;
      b[`${leg}.middle`].rotation.z = angles.middle - angles.upper;
      b[`${leg}.cannon`].rotation.z = angles.cannon - angles.middle;
      b[`${leg}.pastern`].rotation.z = angles.pastern - angles.cannon;
    }
    const swing = Math.sin(phase * 6.283) * 0.08;
    b.tail1.rotation.z = -pose.tail * 0.75 - pose.trunk;
    b.tail2.rotation.z = -pose.tail * 0.3 + swing;
    b.tail3.rotation.z = pose.tail * 0.12 + swing;
    b.tail1.rotation.x = Math.sin(phase * 3.1) * 0.06;
    if (this.melt > 0) {
      this.melt = Math.max(0, this.melt - dt / 0.2);
      const k = this.melt * this.melt;
      this.skeleton.bones.forEach((bone, i) => { bone.rotation.z += (this.from[i] - bone.rotation.z) * k; });
      b.trunk.position.y += (this.fromY - b.trunk.position.y) * k;
    }
    this.uniforms.uFlow.value = Math.min(1, Math.max(0, pose.tail / 1.08));
    this.uniforms.uBeat.value = phase;
    if (this.rider) {
      // The rider's body stays quiet while the horse moves underneath.
      this.rider.position.y = -pose.height * 0.45;
      this.rider.rotation.z = -pose.trunk * (this.seat === "race" ? 0.5 : 0.35);
      this.rider.position.x = Math.sin(this.rider.rotation.z) * 1.6;
    }
    return pose;
  }

  dispose() {
    this.hairMaterial.dispose();
    this.skeleton.dispose();
    this.group.removeFromParent();
  }
}
