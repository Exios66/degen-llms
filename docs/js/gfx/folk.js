/**
 * The people themselves: who there is (docs/assets/people/cast.json), their bodies and their pictures, fetched when somebody is to stand somewhere and shared
 * by all who look the same. A body holds a near and a far version in one mesh; pictures come small first and large for whoever comes close.
 *
 *   await folk.open();   folk.book            cast.json
 *   await folk.fetch(id, { large })           a Body: geometry, ranges, material(plain), figure (joints, bones, anchors...)
 *   folk.body(id), folk.here, folk.missing    what is here already, who is, and whose files could not be had
 */
import { BufferAttribute, BufferGeometry, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace, Sphere, Texture, Vector2, Vector3 } from "../../vendor/three.bundle.js";
import { readPerson } from "./cast-files.js";
import { folkStuff } from "./figure-stuff.js";

const HOME = new URL("../../assets/people/", import.meta.url);
/** Bodies kept in memory though nobody wears them, and large pictures likewise. */
const KEPT = 40; const KEPT_LARGE = 8;
/** Large files (a third of a megabyte each) in one room at a time, portraits aside. */
const AT_ONCE = 6;

async function fetched(path) { const answer = await fetch(new URL(path, HOME)); if (!answer.ok) throw new Error(`${path}: ${answer.status}`); return answer; }
let read = async (path) => (await fetched(path)).arrayBuffer();
/** Where the files come from, for tests without a browser. */
export const readFrom = (source) => { read = source; };

/** The mesh of somebody; `ranges`: start and length in the index list of the near, middle and far version, hair last. */
export async function readBody(raw) { const mesh = await readPerson(raw); mesh.ranges = mesh.levels.map(([at, solid, , cards]) => [at, solid + cards]); return mesh; }

// ─── Where things sit on them ──────────────────────────────────────────────

/** Measured on the mesh in its rest stance. */
function measured({ position: v, part, joints: j, bones: b, weights: w }, names) {
  const J = (name) => { const i = names.indexOf(name) * 3; return [j[i], j[i + 1], j[i + 2]]; }; const count = v.length / 3; const head = names.indexOf("head"); const [, eyeY, eyeZ] = J("eyeL");
  let top = -Infinity; let tall = 0; let crownZ = 0;
  for (let i = 0; i < count; i += 1) { const y = v[i * 3 + 1]; tall = Math.max(tall, y); if (part[i] === 1 && y > top) { top = y; crownZ = v[i * 3 + 2]; } }
  // The skull at the height of a hat's brim, with half of the hair on it.
  const ring = (y, half, ok) => { let wide = 0; let front = -Infinity; let back = Infinity; for (let i = 0; i < count; i += 1) if (Math.abs(v[i * 3 + 1] - y) < half && ok(i)) { wide = Math.max(wide, Math.abs(v[i * 3])); front = Math.max(front, v[i * 3 + 2]); back = Math.min(back, v[i * 3 + 2]); } return [wide, front, back]; };
  const onHead = (i) => b[i * 4] === head && part[i] === 1; const [wide, front, back] = ring(top - 0.06, 0.016, onHead); const [face] = ring(eyeY + 0.02, 0.012, (i) => onHead(i) && v[i * 3 + 2] > eyeZ - 0.055 && v[i * 3 + 2] < eyeZ - 0.02);
  const bridge = (() => { let z = -Infinity; for (let i = 0; i < count; i += 1) if (part[i] === 1 && Math.abs(v[i * 3]) < 0.008 && Math.abs(v[i * 3 + 1] - eyeY) < 0.01) z = Math.max(z, v[i * 3 + 2]); return Number.isFinite(z) ? z : eyeZ + 0.03; })();
  const front_ = (x, y) => { let z = -Infinity; for (let i = 0; i < count; i += 1) if (part[i] < 2 && Math.abs(v[i * 3] - x) < 0.03 && Math.abs(v[i * 3 + 1] - y) < 0.03 && w[i * 4] > 60) z = Math.max(z, v[i * 3 + 2]); return Number.isFinite(z) ? z : 0.12; };
  const chest = J("top"); const y = chest[1] + 0.03; const z = front_(0.085, y); const side = front_(0.12, y); const up = front_(0.085, y + 0.05); const slope = [clamp((z - side) / 0.035, 0, 0.8), clamp((z - up) / 0.05, -0.3, 0.8), 1]; const l = Math.hypot(...slope);
  const neck = J("neck"); const low = neck[1] - 0.235; const hand = J("handL"); const fore = J("foreL"); const way = [0, 1, 2].map((k) => fore[k] - hand[k]); const long = Math.hypot(...way);
  const band = [1, -1].map((d) => Array.from({ length: 14 }, (_, i) => { const t = i / 13; const x = d * 0.066 * (1 - t) ** 0.8; const h = neck[1] + 0.03 - (neck[1] + 0.03 - low) * t; return [x, h, front_(x, h) + 0.005]; }));
  return {
    tall, crown: [0, top, crownZ * 0.3 + (front + back) * 0.35], skull: [Math.max(0.07, wide), Math.max(0.085, (front - back) / 2)],
    anchors: { eyes: J("eyeL"), crown: [0, top, (front + back) / 2 - 0.012], nose: [0, eyeY - 0.004, bridge + 0.004], face: clamp(face, 0.062, 0.082), breast: { at: [0.085, y, z + 0.003], normal: slope.map((k) => k / l) }, sternum: { at: [0, low + 0.232 - 0.0, front_(0, low - 0.05) + 0.005] }, wrist: { at: hand.map((k, i) => k + way[i] * 0.12), way: way.map((k) => k / long), r: 0.033 }, band },
  };
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Metres of cloth the whole picture covers, across and down: the weave goes by it. */
function grainOf({ position: p, uv, index, part }) {
  let own = 0; let flat = 0; const k = uv instanceof Uint16Array ? 1 / 65535 : 1;
  for (let i = 0; i + 2 < index.length; i += 21) {
    const a = index[i]; const b = index[i + 1]; const c = index[i + 2]; if (part[a]) continue; const [ax, ay, az] = [0, 1, 2].map((e) => p[b * 3 + e] - p[a * 3 + e]); const [bx, by, bz] = [0, 1, 2].map((e) => p[c * 3 + e] - p[a * 3 + e]);
    own += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); flat += k * k * Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]));
  }
  // The picture is half as high again as it is wide.
  const metres = Math.sqrt(own / Math.max(flat, 1e-9) / 1.5); return new Vector2(metres, metres * 1.5);
}

/** Where skin is thin enough for light to come through: 1 at the rims of the ears, less at the wings of the nose. */
function thin({ position: v, part, joints: j }, names) {
  const at = names.indexOf("eyeL") * 3; const eyeY = j[at + 1]; const eyeZ = j[at + 2]; const out = new Uint8Array(part.length);
  for (let i = 0; i < part.length; i += 1) { if (part[i] !== 1) continue; const x = Math.abs(v[i * 3]); const y = v[i * 3 + 1] - eyeY; const z = v[i * 3 + 2] - eyeZ; const ear = z < -0.05 && y < 0.03 && y > -0.07 ? clamp((x - 0.07) / 0.012, 0, 1) : 0; const nose = z > 0.028 && y < -0.02 && y > -0.06 && x < 0.022 ? clamp((x - 0.006) / 0.01, 0, 1) * 0.5 : 0; out[i] = Math.max(ear, nose) * 255; }
  return out;
}

/**
 * What the paint cannot tell apart. Of the cards, 1 is an eyelash and 0 a lock of hair. Of the head, how much a point is hair: fair hair, which is painted
 * in its own colour (`natural`), lies in the picture like skin.
 */
function tufts({ position: v, part, index, joints: j }, names, natural) {
  const at = names.indexOf("eyeL") * 3; const [eyeX, eyeY, eyeZ] = [Math.abs(j[at]), j[at + 1], j[at + 2]]; const out = new Uint8Array(part.length); const { abs } = Math;
  const next = new Int32Array(part.length).map((_, i) => i); const end = (i) => { while (next[i] !== i) i = next[i] = next[next[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) if (part[index[t]] === 2) { const a = end(index[t]); next[end(index[t + 1])] = a; next[end(index[t + 2])] = a; }
  const lock = new Set(); const byEye = (i) => abs(abs(v[i * 3]) - eyeX) < 0.03 && abs(v[i * 3 + 1] - eyeY) < 0.024 && v[i * 3 + 2] > eyeZ - 0.015;
  for (let i = 0; i < part.length; i += 1) if (part[i] === 2 && !byEye(i)) lock.add(end(i));
  for (let i = 0; i < part.length; i += 1) {
    if (part[i] === 2) out[i] = lock.has(end(i)) ? 0 : 255;
    else if (part[i] === 1 && natural) { const y = v[i * 3 + 1] - eyeY; const z = v[i * 3 + 2] - eyeZ; out[i] = 255 * Math.max(clamp((y - 0.06) / 0.015, 0, 1), clamp((-0.085 - z) / 0.015, 0, 1) * clamp((y + 0.045) / 0.02, 0, 1)); }
  }
  return out;
}

/**
 * How open to the light every point is, 0 to 1: eye sockets, the throat, the inside of a sleeve and between the legs are not. The body is drawn into two boxes
 * of dots, a coarse one and a fine one round the head, and from every point some feelers go out through them.
 */
export function openness({ position: v, normal: m, part, index, joints: j }, names) {
  const n = part.length; const out = new Float32Array(n).fill(1); const wide = m.length / n; const eye = names.indexOf("eyeL") * 3; const way = [0, 0, 0]; const TAU = Math.PI * 2;
  for (const [cell, low, high, reach] of [[0.03, [-0.96, 0, -0.45], [0.96, 2.1, 0.45], [2, 3.2, 4.8, 7]], [0.0085, [-0.13, j[eye + 1] - 0.16, j[eye + 2] - 0.22], [0.13, j[eye + 1] + 0.16, j[eye + 2] + 0.09], [2, 3, 4.4]]]) {
    const size = low.map((a, c) => Math.ceil((high[c] - a) / cell) + 1); const full = new Uint8Array(size[0] * size[1] * size[2]); const spot = (x, y, z) => { const a = Math.floor((x - low[0]) / cell); const b = Math.floor((y - low[1]) / cell); const c = Math.floor((z - low[2]) / cell); return a < 0 || b < 0 || c < 0 || a >= size[0] || b >= size[1] || c >= size[2] ? -1 : a + size[0] * (b + size[1] * c); };
    for (let i = 0; i < n; i += 1) { if (part[i] > 1) continue; const s = spot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); if (s >= 0) full[s] = 1; }
    for (let i = 0; i < n; i += 1) {
      const x = v[i * 3]; const y = v[i * 3 + 1]; const z = v[i * 3 + 2]; if (part[i] > 1 || spot(x, y, z) < 0) continue; const nx = m[i * wide]; const ny = m[i * wide + 1]; const nz = m[i * wide + 2]; const l = Math.hypot(nx, ny, nz) || 1; let met = 0; let all = 0;
      for (let k = 0; k < 9; k += 1) {
        // One straight out, eight around it; light comes from above, so what is above counts most.
        const a = (k / 8) * TAU; const lean = k === 8 ? 0 : 0.95; way[0] = nx / l + Math.cos(a) * lean; way[1] = ny / l + (k === 8 ? 0 : 0.25); way[2] = nz / l + Math.sin(a) * lean; if (k < 8 && Math.abs(ny / l) < 0.6) { way[1] = ny / l + Math.sin(a) * lean + 0.2; way[0] = nx / l + Math.cos(a) * lean * Math.abs(nz / l); way[2] = nz / l - Math.cos(a) * lean * (nx / l); }
        const d = Math.hypot(...way) || 1; const share = 1 + Math.max(0, way[1] / d); all += share;
        for (let e = 0; e < reach.length; e += 1) { const r = (reach[e] * cell) / d; const s = spot(x + way[0] * r, y + way[1] * r, z + way[2] * r); if (s >= 0 && full[s]) { met += share * (1 - e / (reach.length + 1)); break; } }
      }
      out[i] *= 1 - (cell < 0.02 ? 0.42 : 0.8) * Math.min(1, met / all);
    }
  }
  // Points lie far apart on a cheek: what they found is shared with their neighbours, or it looks like dirt.
  for (let turn = 0; turn < 3; turn += 1) {
    const sum = out.slice(); const many = new Uint8Array(n).fill(1); for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k += 1) { const a = index[i + k]; const b = index[i + ((k + 1) % 3)]; if (many[a] < 250) { sum[a] += out[b]; many[a] += 1; } }
    for (let i = 0; i < n; i += 1) out[i] = sum[i] / many[i];
  }
  return out;
}

// ─── Bodies ────────────────────────────────────────────────────────────────

/** What motion.js and figure-things.js need to know of somebody. */
export const figureOf = (raw, who, book) => ({ ...measured(raw, book.bones), joints: raw.joints, bones: book.bones, parents: book.parent, sex: who.sex, foot: [0.24, 0.17], girth: who.girth ?? 0, hatted: Boolean(who.hat) });

/** Somebody at one size of files: "small" is fetched first and always, "large" for whoever is seen from near. */
class Edition {
  constructor(raw, pictures, names, natural) {
    const g = this.geometry = new BufferGeometry(); const { position, normal, uv, part, index } = raw; const skin = thin(raw, names); const open = openness(raw, names); const tuft = tufts(raw, names, natural); const mark = new Uint8Array(part.length * 4); part.forEach((p, i) => { mark[i * 4] = p; mark[i * 4 + 1] = skin[i]; mark[i * 4 + 2] = open[i] * 255; mark[i * 4 + 3] = tuft[i]; });
    g.setIndex(new BufferAttribute(index, 1)); g.setAttribute("position", new BufferAttribute(position, 3)); g.setAttribute("normal", new BufferAttribute(normal, 4, true)); g.setAttribute("uv", new BufferAttribute(uv, 2, true)); g.setAttribute("part", new BufferAttribute(mark, 4));
    g.setAttribute("skinIndex", new BufferAttribute(raw.bones, 4)); g.setAttribute("skinWeight", new BufferAttribute(raw.weights, 4, true)); g.boundingSphere = new Sphere(new Vector3(0, 0.95, 0), 1.6);
    this.ranges = raw.ranges; this.pictures = pictures; this.grain = grainOf(raw).multiplyScalar(1 / 0.016); this.made = [null, null];
  }

  material(plain) { return (this.made[plain ? 1 : 0] ??= folkStuff(this.pictures, { plain, grain: this.grain })); }

  dispose() { this.geometry.dispose(); for (const map of Object.values(this.pictures)) { map.image?.close?.(); map.dispose(); } for (const m of this.made) m?.dispose(); }
}

const BARE_HEADS = new Set(["bald", "balding", "scarf", "cap"]);

class Body {
  constructor(id, who) { this.id = id; this.who = who; this.worn = 0; this.left = 0; this.small = null; this.large = null; this.figure = null; }

  /** The best there is. */
  get now() { return this.large ?? this.small; }

  add(which, raw, pictures, book) {
    if (this[which]) return; this[which] = new Edition(raw, pictures, book.bones, !this.who.hair && !BARE_HEADS.has(this.who.style));
    this.figure ??= figureOf(raw, this.who, book);
  }

  dispose() { this.small?.dispose(); this.large?.dispose(); }
}

/** A picture as a texture; unpacked beside the page, so that nothing stutters. */
async function picture(path, color) {
  const image = await createImageBitmap(new Blob([await read(path)], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); const map = new Texture(image); map.flipY = false; map.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  map.minFilter = LinearMipmapLinearFilter; map.magFilter = LinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true; return map;
}

class Folk {
  constructor() { this.book = null; this.small = false; this.most = 20; this.here = new Map(); this.missing = new Set(); this._due = new Map(); this._opening = null; }

  open() { this._opening ??= (async () => { this.book = JSON.parse(new TextDecoder().decode(await read("cast.json"))); return this.book; })(); this._opening.catch(() => { this._opening = null; }); return this._opening; }

  body(id) { return this.here.get(id) ?? null; }

  /** Whether as many large files are worn or under way as a room may cost. */
  get crowded() { let n = 0; for (const b of this.here.values()) if (b.large && b.worn) n += 1; for (const key of this._due.keys()) if (key.endsWith(":large")) n += 1; return n >= AT_ONCE; }

  /** @param {string} id @param {{ large?: boolean }} [options] @returns {Promise<Body>} with at least the size asked for */
  async fetch(id, { large = false } = {}) {
    const which = large ? "large" : "small"; const there = this.here.get(id); if (there?.[which]) { this.here.delete(id); this.here.set(id, there); return there; }
    const key = `${id}:${which}`; let due = this._due.get(key); if (!due) { due = this._load(id, which).finally(() => this._due.delete(key)); this._due.set(key, due); } return due;
  }

  async _load(id, which) {
    const who = this.book.people[id]; const s = which === "small" ? ".s" : "";
    try {
      const [raw, color, relief, mask] = await Promise.all([read(`${who.file}${s}.bin`).then(readBody), picture(`${who.file}_c${s}.webp`, true), picture(`${who.file}_n${s}.webp`, false), picture(`${who.file}_m${s}.webp`, false)]);
      const body = this.here.get(id) ?? new Body(id, who); body.add(which, raw, { color, relief, mask }, this.book); this.here.set(id, body); this._tidy(body); return body;
    } catch (error) { if (!this.here.has(id)) this.missing.add(id); throw error; }
  }

  /** Who left longest ago goes first. */
  _tidy(keep) {
    const idle = [...this.here.values()].filter((b) => !b.worn && b !== keep).sort((a, b) => a.left - b.left); let many = this.here.size; for (const b of idle) { if (many <= KEPT) break; b.dispose(); this.here.delete(b.id); many -= 1; }
    let big = [...this.here.values()].filter((b) => b.large).length; for (const b of idle) { if (big <= KEPT_LARGE) break; if (b.large && b.small && this.here.has(b.id)) { b.large.dispose(); b.large = null; big -= 1; } }
  }
}
export const folk = new Folk();
