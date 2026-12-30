/**
 * The things of a room, made of cubes: furniture, plants, lamps, machines. Each stands once in docs/assets/world/things/<name>.vox, a coarser one for far away beside it in
 * <name>_lo.vox (scripts/realism/voxel/things/); a room says in its room.json what stands where:
 *   "things": [{ is: "sofa_2", at: [[x, y, z, turn in degrees, scale], …], tint: [r, g, b], cut: 0/1, mirror: 0, lamp: "lamp_x", hide: "y>6.4", fine: 1 }, …]
 *   dear: 1                          keeps its fine cubes as far as they can be told apart, on low graphics too: the landmark of a room
 *   near: 4                          gives way as soon as the lens is so many metres near, not only right before it
 *   clear: 0.3                       gives way too when it stands so many metres beside the line from the eye to the guest: what is tall and would cover half of them
 *   spin: 48                         turns about itself, once in so many seconds
 *   roll: 14                         a wheel of fortune: turns about its own axis, slows down and settles a wedge farther, once in so many seconds
 *   lap: [x, z, a, b, 58, 0.14]      goes round an ellipse about x, z in so many seconds from where it stands, its face forwards, rising and sinking by so much
 * All cubes of a room are drawn in one go (BatchedMesh), near or far level by how large a cube is seen; so is what stays sharp, one draw for each material: glass, screens, reels, letters.
 */
import { BatchedMesh, Box3, BufferAttribute, BufferGeometry, Color, Euler, Group, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Sphere, Vector3, Vector4 } from "../../../vendor/three.bundle.js";
import { SHARED } from "../kit.js";
import { NO_MIRROR } from "../post.js";
import { ROOM, worldMaterial } from "../traced/light.js";
import { WORLD } from "../world-files.js";
import { cubed } from "./cubes.js";
import { blocks, inTheWay, pace } from "./give-way.js";
import { Atlas, numbers, readVox, unzip, way } from "./vox-file.js";

/** Files stay in memory, unpacked: the next room wants many of them again. */
const files = new Map();
/** @param {string} name @returns {Promise<ArrayBuffer>} */
export function thingFile(name) {
  if (!files.has(name)) { const file = fetch(new URL(`things/${name}.vox`, WORLD)).then((r) => { if (!r.ok) throw new Error(`things: ${name} ${r.status}`); return r.arrayBuffer(); }).then(unzip); files.set(name, file); file.catch(() => files.delete(name)); }
  return files.get(name);
}

const light = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** The numbers of a sharp part (`keen` in things/pack.py), corner by corner: place, normal, colour, place in the picture, and its triangles. */
function sharpNumbers({ n, at }, more) {
  const [back, steps, normals, shades, spots] = more.slice(at, at + 5); const mesh = { place: new Int32Array(n * 3), normal: new Int8Array(n * 3), colour: new Uint8Array(n * 4), index: new Uint16Array(numbers(back)), uv: new Uint16Array(n * 2) };
  // Column after column, each number as the difference to the corner before.
  const sums = (from, to, wide) => { for (let k = 0; k < wide; k += 1) for (let j = 0, sum = 0; j < n; j += 1) { sum += from[k * n + j]; to[j * wide + k] = sum; } };
  sums(Array.from(numbers(steps), way), mesh.place, 3); sums(shades, mesh.colour, 4); sums(Array.from(numbers(spots), way), mesh.uv, spots.length ? 2 : 0); for (let k = 0; k < 3; k += 1) for (let j = 0; j < n; j += 1) mesh.normal[j * 3 + k] = normals[k * n + j];
  // A corner is named by how many lie between it and the next new one: 0 is the new one itself.
  let next = 0; mesh.index = mesh.index.map((b) => { const j = next - b; if (!b) next += 1; return j; }); return mesh;
}
/** What stays sharp, by material: `keen` in the header of NAME_lo.vox. */
export function sharpParts({ keen = {}, more = [] }) {
  return Object.entries(keen).map(([material, part]) => {
    const { place, normal, colour, index, uv } = sharpNumbers(part, more);
    const position = new Float32Array(part.n * 3); const normals = new Int8Array(part.n * 4); const color = new Float32Array(part.n * 4); for (let i = 0; i < part.n; i += 1) { for (let c = 0; c < 3; c += 1) { position[i * 3 + c] = place[i * 3 + c] * part.unit; normals[i * 4 + c] = normal[i * 3 + c]; color[i * 4 + c] = light(colour[i * 4 + c]); } color[i * 4 + 3] = colour[i * 4 + 3] / 255; }
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(position, 3)); geometry.setAttribute("normal", new BufferAttribute(normals, 4, true)); geometry.setAttribute("uv", new BufferAttribute(uv, 2, true)); geometry.setAttribute("color", new BufferAttribute(color, 4)); geometry.setIndex(new BufferAttribute(index, 1)); geometry.computeBoundingBox(); geometry.computeBoundingSphere(); return { material, geometry };
  });
}

/** One material for all cubes that take their light from the air of the room. */
export function thingMaterial(atlas, { quality = "high", cut = false, box = null, glow = null } = {}) {
  const fine = quality !== "low"; const Kind = quality === "high" || quality === "ultra" ? MeshPhysicalMaterial : MeshStandardMaterial; const material = new Kind({ name: "cubes" }); if (material.isMeshPhysicalMaterial) { material.clearcoat = 1; material.clearcoatRoughness = 0.08; }
  return cubed(worldMaterial(material, { cut, box, glow }), { atlas, fine, hollow: true });
}

/** How many dots of the screen a cube of a level may be large before the next finer one is taken. */
const COARSE = { low: 7, medium: 4.5, high: 2.8, ultra: 1.8 };
/** Triangles that near levels, and far ones instead of the leanest, may add in all: what is seen largest comes first. */
const MOST = { low: [0, 1e4], medium: [6e4, 5e4], high: [5e4, 3e4], ultra: [5e5, 4e5] };
/** Once chosen, a level stays until the thing has moved a good deal nearer or farther. */
const STAY = 0.88;
const m = new Matrix4(); const q = new Quaternion(); const e = new Euler(); const at = new Vector3(); const size = new Vector3(); const dye = new Color(); const room = new Box3();

/** An ellipse walked at an even pace. @param {number[]} lap @returns {(share: number) => number[]} share of the way round -> x, z, angle on it, turn */
function ellipse([x, z, a, b]) {
  const n = 360; const way = [0]; for (let i = 1; i <= n; i += 1) { const u = ((i - 0.5) / n) * 2 * Math.PI; way.push(way[i - 1] + Math.hypot(a * Math.cos(u), b * Math.sin(u))); } const all = way[n];
  return Object.assign((share) => { const s = (share - Math.floor(share)) * all; let lo = 0; let hi = n; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (way[k] <= s) lo = k; else hi = k; } const u = ((lo + (s - way[lo]) / (way[hi] - way[lo])) / n) * 2 * Math.PI; return [x + a * Math.sin(u), z + b * Math.cos(u), u, Math.atan2(a * Math.cos(u), -b * Math.sin(u))]; },
    { from: (px, pz) => { const u = Math.atan2((px - x) / a, (pz - z) / b); const k = ((u / (2 * Math.PI) + 1) % 1) * n; const i = Math.min(n - 1, Math.floor(k)); return (way[i] + (way[i + 1] - way[i]) * (k - i)) / all; } });
}

/** Many things in one draw. Only the guest's own camera sees the finer levels: floors and probes mirror the leanest. */
class Heap extends BatchedMesh {
  finer = new Map();
  /** What is too small for anybody to look for it in the floor, or said to stay out of it (`mirror: 0`). */
  small = [];
  /** @param {number} id @param {number[]} levels geometries, fine to lean @param {number} level */
  bring(id, levels, level) { if (level < levels.length - 1) this.finer.set(id, [levels[level], levels.at(-1)]); else this.finer.delete(id); this.setGeometryIdAt(id, levels[level]); }
  onBeforeRender(renderer, scene, camera, ...rest) {
    const own = (camera.layers.mask & (1 << NO_MIRROR)) !== 0; if (own) return super.onBeforeRender(renderer, scene, camera, ...rest);
    const hid = this.small.filter((id) => this.getVisibleAt(id)); for (const id of hid) this.setVisibleAt(id, false); for (const [id, [, lean]] of this.finer) this.setGeometryIdAt(id, lean);
    super.onBeforeRender(renderer, scene, camera, ...rest); for (const [id, [now]] of this.finer) this.setGeometryIdAt(id, now); for (const id of hid) this.setVisibleAt(id, true);
  }
}

export class Things {
  /**
   * @param {object[]} list the room's things
   * @param {{ quality: string, probes: object[], materials: import("../traced/materials.js").Materials, share?: (lamp: string) => object, most?: number[], clear?: number }} room `most`: triangles that near and far levels may add, if not what the quality allows (high only); `clear`: so many metres beside the line from the eye to the guest a thing gives way too, `slim`: the same for posts, which are tall and thin; `also`: whether a thing gives way for another reason
   */
  constructor(list, { quality, probes = [], materials = null, share = () => null, most = null, clear = 0, slim = 0, also = null }) {
    Object.assign(this, { most: quality === "high" ? most : null, clear, slim, also, list: list.filter((item) => quality !== "low" || !item.fine), quality, probes, materials, share, atlas: new Atlas(quality === "low" ? 1024 : 2048, 256), group: new Group(), meshes: [], items: [], placed: [], moving: [], stands: [], own: [] }); this.group.name = "things"; this.ready = this._arrive();
  }

  async _arrive() {
    const names = [...new Set(this.list.map((item) => item.is))]; const low = this.quality === "low"; const models = new Map(); const dear = new Set(this.list.filter((item) => item.dear).map((item) => item.is));
    await Promise.all(names.map(async (name) => {
      try { const [near, far] = await Promise.all([low && !dear.has(name) ? null : thingFile(name), thingFile(`${name}_lo`)]); models.set(name, { near, far }); } catch (error) { console.warn(`things: ${name}`, error); }
    }));
    if (this.over) return this;
    const shapes = new Map(); for (const [name, { near, far }] of [...models].sort(([a], [b]) => (a < b ? -1 : 1))) { const lo = readVox(far, { atlas: this.atlas }); const hi = near ? readVox(near, { atlas: this.atlas }) : lo; /* So small a thing that no cube of it is left from afar keeps its fine ones. */ const levels = [...(near ? hi.parts.slice(0, 1) : []), ...lo.parts].filter((part) => part.geometry); shapes.set(name, { near: hi.parts[0].geometry, levels: levels.map((part) => part.geometry), cells: levels.map((part) => part.cell), fine: Boolean(near), keen: sharpParts(lo.header) }); }
    const heaps = new Map(); const into = (key, make) => { if (!heaps.has(key)) heaps.set(key, { ...make(), puts: [] }); return heaps.get(key).puts; };
    for (const item of this.list) {
      const shape = shapes.get(item.is); if (!shape) continue; const box = shape.near?.boundingBox ?? { min: { y: Infinity }, max: { y: -Infinity } }; const top = Math.max(box.max.y, ...shape.keen.map((k) => k.geometry.boundingBox.max.y)); const low_ = Math.min(box.min.y, ...shape.keen.map((k) => k.geometry.boundingBox.min.y));
      for (const [x, y, z, turn = 0, scale = 1] of item.at) {
        // What is tall gives way when it comes between the eye and the guest, as in the model of the room.
        const cut = item.cut != null ? Boolean(item.cut) : top * scale + y > 1 && low_ * scale + y < 2.4; const probe = this._probe(x, z); const use = { cut, probe, lamp: item.lamp ?? "", mirror: item.mirror ?? 1, hide: item.hide ?? "" }; const key = Object.values(use).join("|");
        if (!item.lap && !item.spin) this.stands.push({ shape, at: [x, y, z, turn, scale] });
        const put = { matrix: new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(e.set(0, (turn * Math.PI) / 180, 0)), new Vector3(scale, scale, scale)), scale, is: item.is, tint: item.tint, shape, crisp: Boolean(item.crisp), near: item.near, clear: item.clear ?? 0, dear: Boolean(item.dear), ...(item.spin || item.roll || item.lap ? { goes: { at: [x, y, z, (turn * Math.PI) / 180, scale], spin: item.spin, roll: item.roll, lap: item.lap } } : {}) };
        if (shape.near) { const seen = { ...use, mirror: 1 }; into(`cubes|${Object.values(seen).join("|")}`, () => ({ use: seen })).push({ ...put, plain: use.mirror === 0 }); } for (const { material, geometry } of shape.keen) into(`${material}|${key}`, () => ({ use, material })).push({ ...put, geometry });
      }
    }
    for (const heap of heaps.values()) this._heap(heap);
    return this;
  }

  /** The picture of the room that this place mirrors. */
  _probe(x, z) { let best = 0; let least = Infinity; this.probes.forEach((p, i) => { const { x: x0, z: z0 } = p.uniforms.uBoxMin.value; const { x: x1, z: z1 } = p.uniforms.uBoxMax.value; const d = (p.at.x - x) ** 2 + (p.at.z - z) ** 2 + (x >= x0 && x <= x1 && z >= z0 && z <= z1 ? 0 : 1e6); if (d < least) { least = d; best = i; } }); return best; }

  _heap({ use, material: name, puts }) {
    const probe = this.probes[use.probe]; const shapes = new Set(); for (const put of puts) { if (name) shapes.add(put.geometry); else for (const g of put.shape.levels) shapes.add(g); }
    let corners = 0; let indices = 0; for (const g of shapes) { corners += g.attributes.position.count; indices += g.index.count; }
    let material; if (name) material = this.materials.get(name, null, { cut: use.cut, color: true, probe, probeAt: use.probe, glow: use.lamp ? this.share(use.lamp) : null, lamp: use.lamp, whole: true });
    else { material = thingMaterial(this.atlas, { quality: this.quality, cut: use.cut, box: probe?.uniforms, glow: use.lamp ? this.share(use.lamp) : null }); material.envMap = probe?.texture ?? null; this.own.push(material); }
    material.defines.ROOM_WHOLE = 1; if (use.cut) material.defines.ROOM_YIELDS = 1;
    const mesh = new Heap(puts.length, corners, indices, material); const ids = new Map(); for (const g of shapes) ids.set(g, mesh.addGeometry(g)); mesh.name = `things-${name ?? "cubes"}`; mesh.sortObjects = Boolean(material.transparent); mesh.receiveShadow = !material.transparent; mesh.castShadow = false; mesh.matrixAutoUpdate = false; if (material.transparent) mesh.renderOrder = 3;
    if (!name && puts.some((put) => put.tint)) for (let i = 0; i < puts.length; i += 1) puts[i].dyed = true;
    for (const put of puts) {
      const { near, levels, cells } = put.shape; const id = mesh.addInstance(ids.get(name ? put.geometry : levels.at(-1))); mesh.setMatrixAt(id, put.matrix); const item = { mesh, id, at: new Vector3().setFromMatrixPosition(put.matrix), seen: true }; this.placed.push(item);
      if (use.cut) { item.near = put.near; item.clear = put.clear; item.dye = new Vector4(...(put.tint ?? [1, 1, 1]), 1); item.box = new Box3(); for (const g of [near, ...put.shape.keen.map((k) => k.geometry)]) if (g) item.box.union(room.copy(g.boundingBox).applyMatrix4(put.matrix)); item.box.getSize(size); item.slim = size.y > 2 && size.x < 1.4 && size.z < 1.4; item.box.expandByVector(size.set(-0.1 * size.x, 0, -0.1 * size.z)); mesh.setColorAt(id, item.dye); }
      else if (put.dyed) mesh.setColorAt(id, put.tint ? dye.setRGB(...put.tint) : dye.setRGB(1, 1, 1));
      if (!name && levels.length > 1) { const middle = new Sphere().copy(near.boundingSphere).applyMatrix4(put.matrix); if (middle.radius < 0.45 || put.plain) mesh.small.push(id); this.items.push({ mesh, id, is: put.is, levels: levels.map((g) => ids.get(g)), level: levels.length - 1, fine: put.shape.fine, crisp: put.crisp && levels.length > 2, dear: put.dear && put.shape.fine, cells: cells.map((cell) => cell * put.scale), count: levels.map((g) => g.index.count / 3), middle: middle.center, reach: middle.radius }); }
      if (put.goes) this.moving.push({ ...put.goes, mesh, id, item, level: !name && levels.length > 1 ? this.items.at(-1) : null });
    }
    mesh.userData = { probe: use.probe, mirror: use.mirror, hide: use.hide }; this.meshes.push(mesh); this.group.add(mesh);
  }

  /** What turns or flies goes on, unless the guest asked for less motion. */
  _go() {
    if (!this.moving?.length || SHARED.uCalm.value) return; const now = SHARED.uTime.value;
    for (const go of this.moving) {
      let [x, y, z, turn, scale] = go.at; let round = 0; if (go.spin) turn += (now / go.spin) * 2 * Math.PI;
      if (go.roll) { const n = Math.floor(now / go.roll); round = (n + 1 - (1 - Math.min(1, (now / go.roll - n) / 0.8)) ** 3) * (3 + 1 / 24) * -2 * Math.PI; }
      if (go.lap) { go.way ??= ellipse(go.lap); go.start ??= go.way.from(x, z); let u; [x, z, u, turn] = go.way(go.start + now / go.lap[4]); y += (go.lap[5] ?? 0) * Math.sin(u * 4); }
      go.mesh.setMatrixAt(go.id, m.compose(at.set(x, y, z), q.setFromEuler(e.set(0, turn, round, "YXZ")), size.setScalar(scale))); go.item.at.set(x, y, z); if (go.level && go.lap) go.level.middle.set(x, y, z);
    }
  }

  /** Where things touch the floor, for the dark under them: the middle, size and turn of what lies in their lowest hand's breadth. */
  feet() {
    const known = new Map(); const foot = (shape) => { if (!known.has(shape)) { const { position } = shape.levels.at(-1).attributes; const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < position.count; i += 1) if (position.getY(i) < 0.12) { const [x, z] = [position.getX(i), position.getZ(i)]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } known.set(shape, b); } return known.get(shape); };
    return this.stands.flatMap(({ shape, at: [x, y, z, turn, scale] }) => { if (Math.abs(y) > 0.05 || !shape.near) return []; const [x0, z0, x1, z1] = foot(shape); if (!(x1 > x0)) return []; const a = (turn * Math.PI) / 180; const [u, w] = [((x0 + x1) / 2) * scale, ((z0 + z1) / 2) * scale]; return [{ at: [x, z], x: x + u * Math.cos(a) + w * Math.sin(a), z: z - u * Math.sin(a) + w * Math.cos(a), wide: (x1 - x0) * scale, deep: (z1 - z0) * scale, turn: a }]; });
  }

  /** How high what stands at a place reaches, for the mark over it; null where nothing stands. */
  top(x, z) { let top = null; for (const { box, at: a } of this.placed) if (box && Math.hypot(a.x - x, a.z - z) < 1) top = Math.max(top ?? 0, box.max.y); return top; }

  /** Whether something tall hides a place from the eye: of a plant or an arch, whose box is mostly air, only the middle counts. */
  hides(eye, x, y, z) {
    return this.placed.some((item) => { if (!item.box || item.gone || !item.seen || item.box.max.y < y - 0.6) return false; item.box.getSize(size); room.copy(item.box).expandByVector(size.set(-0.22 * size.x, 0, -0.22 * size.z)); return blocks(room, eye, x, y, z); });
  }

  /** Whether what stands at a place has given way: its name goes with it, and the dark under it. `parted` counts such changes. */
  gone(x, z, near = 1) { return this.placed.some((item) => item.gone && Math.hypot(item.at.x - x, item.at.z - z) < near); }

  /** What stands between the eye and the guest, or right before the lens, goes cube by cube, the whole thing, and comes back when the way is clear. */
  _yield(eye, now = performance.now()) {
    const open = SHARED.uCut.value > 0.5; const guest = at.copy(SHARED.uFocus.value); const quick = pace(now, this._then); this._then = now;
    for (const item of this.placed) {
      if (!item.dye) continue; const away = open && (inTheWay(item.box, eye, guest, item.dye.w, Math.max(this.clear ?? 0, item.clear ?? 0, item.slim ? this.slim : 0), item.near) || Boolean(this.also?.(item, eye, guest)));
      const next = away ? Math.max(0, item.dye.w - quick) : Math.min(1, item.dye.w + quick); if (next === item.dye.w) continue;
      item.dye.w = next; item.mesh.setColorAt(item.id, item.dye); const gone = next === 0; if (gone !== Boolean(item.gone)) { item.gone = gone; this.parted = (this.parted ?? 0) + 1; item.mesh.setVisibleAt(item.id, item.seen && !gone); }
    }
  }

  /** Which level of each thing. @param {Vector3} eye @param {number} dots how many dots of the screen a metre is large at one metre's distance */
  look(eye, dots) {
    this._go(); this._yield(eye);
    // With a wall that is open towards the eye goes what stands or hangs on it: a thing is there or not, never sliced.
    const { x: left_, y: right, z: front, w: deep } = ROOM.uWalls.value;
    for (const item of this.placed) { const { at } = item; const seen = !deep || !((eye.x < left_ && at.x < left_ + deep) || (eye.x > right && at.x > right - deep) || (eye.z > front && at.z > front - deep)); if (seen !== item.seen) { item.seen = seen; item.mesh.setVisibleAt(item.id, seen && !item.gone); } }
    if (!this.items.length) return; const least = COARSE[this.quality] ?? COARSE.high; const most = (this.most ?? MOST[this.quality]) ?? MOST.high; const ahead = size.copy(SHARED.uFocus.value).sub(eye).setY(0).normalize();
    for (const item of this.items) { const away = at.copy(item.middle).sub(eye); const behind = away.x * ahead.x + away.z * ahead.z < -item.reach; item.seen = behind ? 0 : dots / Math.max(0.3, away.length() - item.reach * 0.6); }
    this.items.sort((a, b) => b.seen * b.cells.at(-1) - a.seen * a.cells.at(-1)); let [near, far] = most; const chosen = new Set();
    for (const item of this.items) {
      if (chosen.has(item)) continue; if (item.dear) { chosen.add(item); const level = item.cells[0] * item.seen > (item.level ? 1.2 : 1) ? 0 : 1; if (level !== item.level) { item.level = level; item.mesh.bring(item.id, item.levels, level); } continue; } const { levels, cells, count, fine, crisp } = item; const last = levels.length - 1; let level = crisp ? last - 1 : last;
      // Twins at about the same distance, left and right of a hall, always look the same: they are paid for together.
      const twins = item.seen ? this.items.filter((other) => other.is === item.is && !chosen.has(other) && other.seen > item.seen * 0.75) : [item];
      // From fine to lean: the first that is large enough to matter and still to be had.
      for (let k = 0; k < last; k += 1) { const own = fine && k === 0; const more = (count[k] - count[last]) * twins.length; if (cells[k + 1] * item.seen <= least * (k >= item.level ? STAY : 1) || more > (own ? near : far)) continue; if (own) near -= more; else far -= more; level = k; break; }
      for (const twin of twins) { chosen.add(twin); if (level !== twin.level) { twin.level = level; twin.mesh.bring(twin.id, twin.levels, level); } }
    }
  }

  dispose() { this.over = true; for (const mesh of this.meshes) mesh.dispose(); for (const material of this.own) material.dispose(); this.atlas.dispose(); this.meshes.length = this.items.length = this.placed.length = this.moving.length = 0; this.group.clear(); }
}
