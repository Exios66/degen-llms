/**
 * The things of a room, made of cubes: furniture, plants, lamps, machines. Each stands once in docs/assets/world/things/<name>.vox, a coarser one for far away beside it in
 * <name>_lo.vox (scripts/realism/voxel/things/); a room says in its room.json what stands where:
 *   "things": [{ is: "sofa_2", at: [[x, y, z, turn in degrees, scale], …], tint: [r, g, b], cut: 0/1, mirror: 0, lamp: "lamp_x", hide: "y>6.4", fine: 1 }, …]
 * All cubes of a room are drawn in one go (BatchedMesh), near or far level by how large a cube is seen; so is what stays sharp, one draw for each material: glass, screens, reels, letters.
 */
import { BatchedMesh, BufferAttribute, BufferGeometry, Color, Euler, Group, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Sphere, Vector3 } from "../../../vendor/three.bundle.js";
import { NO_MIRROR } from "../post.js";
import { ROOM, worldMaterial } from "../traced/light.js";
import { WORLD } from "../world-files.js";
import { cubed } from "./cubes.js";
import { Atlas, readVox, unzip } from "./vox-file.js";

/** Files stay in memory, unpacked: the next room wants many of them again. */
const files = new Map();
/** @param {string} name @returns {Promise<ArrayBuffer>} */
export function thingFile(name) {
  if (!files.has(name)) { const file = fetch(new URL(`things/${name}.vox`, WORLD)).then((r) => { if (!r.ok) throw new Error(`things: ${name} ${r.status}`); return r.arrayBuffer(); }).then(unzip); files.set(name, file); file.catch(() => files.delete(name)); }
  return files.get(name);
}

const bytesOf = (text) => { const s = atob(text); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i); return out; };
const light = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** What stays sharp, by material: `keen` in the file's header. */
export function sharpParts({ keen = {} }) {
  return Object.entries(keen).map(([material, part]) => {
    const place = new Int16Array(bytesOf(part.p).buffer); const normal = new Int8Array(bytesOf(part.q).buffer); const colour = bytesOf(part.c); const index = new Uint16Array(bytesOf(part.i).buffer); const uv = part.t ? new Uint16Array(bytesOf(part.t).buffer) : new Uint16Array(part.n * 2);
    const position = new Float32Array(part.n * 3); const normals = new Int8Array(part.n * 4); const color = new Float32Array(part.n * 4); for (let i = 0; i < part.n; i += 1) { for (let c = 0; c < 3; c += 1) { position[i * 3 + c] = place[i * 3 + c] * part.unit; normals[i * 4 + c] = normal[i * 3 + c]; color[i * 4 + c] = light(colour[i * 4 + c]); } color[i * 4 + 3] = colour[i * 4 + 3] / 255; }
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(position, 3)); geometry.setAttribute("normal", new BufferAttribute(normals, 4, true)); geometry.setAttribute("uv", new BufferAttribute(uv, 2, true)); geometry.setAttribute("color", new BufferAttribute(color, 4)); geometry.setIndex(new BufferAttribute(index, 1)); geometry.computeBoundingBox(); geometry.computeBoundingSphere(); return { material, geometry };
  });
}

/** One material for all cubes that take their light from the air of the room. */
export function thingMaterial(atlas, { quality = "high", cut = false, box = null, glow = null } = {}) {
  const fine = quality !== "low"; const Kind = quality === "high" || quality === "ultra" ? MeshPhysicalMaterial : MeshStandardMaterial; const material = new Kind({ name: "cubes" }); if (material.isMeshPhysicalMaterial) { material.clearcoat = 1; material.clearcoatRoughness = 0.08; }
  return cubed(worldMaterial(material, { cut, box, glow }), { atlas, fine, hollow: true });
}

/** How many dots of the screen a cube of the far level may be large before the near one is taken. */
const COARSE = { low: Infinity, medium: 4.5, high: 2.8, ultra: 1.8 };
/** Triangles that near levels may add in all: what is seen largest comes first. */
const MOST = { low: 0, medium: 1e5, high: 2e5, ultra: 7e5 };
/** Once chosen, a level stays until the thing has moved a good deal nearer or farther. */
const STAY = 0.88;
const m = new Matrix4(); const q = new Quaternion(); const e = new Euler(); const at = new Vector3(); const size = new Vector3(); const dye = new Color();

/** Many things in one draw. Only the guest's own camera sees near levels: floors and probes mirror the far ones. */
class Heap extends BatchedMesh {
  close = new Map();
  /** @param {number} id @param {number} near @param {number} far @param {boolean} close */
  bring(id, near, far, close) { if (close) this.close.set(id, [near, far]); else this.close.delete(id); this.setGeometryIdAt(id, close ? near : far); }
  onBeforeRender(renderer, scene, camera, ...rest) {
    const own = (camera.layers.mask & (1 << NO_MIRROR)) !== 0; if (own || !this.close.size) return super.onBeforeRender(renderer, scene, camera, ...rest);
    for (const [id, [, far]] of this.close) this.setGeometryIdAt(id, far); super.onBeforeRender(renderer, scene, camera, ...rest); for (const [id, [near]] of this.close) this.setGeometryIdAt(id, near);
  }
}

export class Things {
  /**
   * @param {object[]} list the room's things
   * @param {{ quality: string, probes: object[], materials: import("../traced/materials.js").Materials, share?: (lamp: string) => object }} room
   */
  constructor(list, { quality, probes = [], materials = null, share = () => null }) {
    Object.assign(this, { list: list.filter((item) => quality !== "low" || !item.fine), quality, probes, materials, share, atlas: new Atlas(quality === "low" ? 1024 : 2048, 256), group: new Group(), meshes: [], items: [], placed: [], own: [] }); this.group.name = "things"; this.ready = this._arrive();
  }

  async _arrive() {
    const names = [...new Set(this.list.map((item) => item.is))]; const low = this.quality === "low"; const models = new Map();
    await Promise.all(names.map(async (name) => {
      try { const [near, far] = await Promise.all([low ? null : thingFile(name), thingFile(`${name}_lo`)]); models.set(name, { near, far }); } catch (error) { console.warn(`things: ${name}`, error); }
    }));
    if (this.over) return this;
    const shapes = new Map(); for (const [name, { near, far }] of [...models].sort(([a], [b]) => (a < b ? -1 : 1))) { const lo = readVox(far, { atlas: this.atlas }); const hi = near ? readVox(near, { atlas: this.atlas }) : lo; shapes.set(name, { far: lo.parts[0].geometry, near: hi.parts[0].geometry, cube: lo.parts[0].cell, keen: sharpParts(lo.header) }); }
    const heaps = new Map(); const into = (key, make) => { if (!heaps.has(key)) heaps.set(key, { ...make(), puts: [] }); return heaps.get(key).puts; };
    for (const item of this.list) {
      const shape = shapes.get(item.is); if (!shape) continue; const box = shape.near?.boundingBox ?? { min: { y: Infinity }, max: { y: -Infinity } }; const top = Math.max(box.max.y, ...shape.keen.map((k) => k.geometry.boundingBox.max.y)); const low_ = Math.min(box.min.y, ...shape.keen.map((k) => k.geometry.boundingBox.min.y));
      for (const [x, y, z, turn = 0, scale = 1] of item.at) {
        // What is tall gives way when it comes between the eye and the guest, as in the model of the room.
        const cut = item.cut != null ? Boolean(item.cut) : top * scale + y > 1 && low_ * scale + y < 2.4; const probe = this._probe(x, z); const use = { cut, probe, lamp: item.lamp ?? "", mirror: item.mirror ?? 1, hide: item.hide ?? "" }; const key = Object.values(use).join("|");
        const put = { matrix: new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(e.set(0, (turn * Math.PI) / 180, 0)), new Vector3(scale, scale, scale)), scale, tint: item.tint, shape };
        if (shape.near) into(`cubes|${key}`, () => ({ use })).push(put); for (const { material, geometry } of shape.keen) into(`${material}|${key}`, () => ({ use, material })).push({ ...put, geometry });
      }
    }
    for (const heap of heaps.values()) this._heap(heap);
    return this;
  }

  /** The picture of the room that this place mirrors. */
  _probe(x, z) { let best = 0; let least = Infinity; this.probes.forEach((p, i) => { const { x: x0, z: z0 } = p.uniforms.uBoxMin.value; const { x: x1, z: z1 } = p.uniforms.uBoxMax.value; const d = (p.at.x - x) ** 2 + (p.at.z - z) ** 2 + (x >= x0 && x <= x1 && z >= z0 && z <= z1 ? 0 : 1e6); if (d < least) { least = d; best = i; } }); return best; }

  _heap({ use, material: name, puts }) {
    const probe = this.probes[use.probe]; const shapes = new Set(); for (const put of puts) { if (name) shapes.add(put.geometry); else { shapes.add(put.shape.near); shapes.add(put.shape.far); } }
    let corners = 0; let indices = 0; for (const g of shapes) { corners += g.attributes.position.count; indices += g.index.count; }
    let material; if (name) material = this.materials.get(name, null, { cut: use.cut, color: true, probe, probeAt: use.probe, glow: use.lamp ? this.share(use.lamp) : null, lamp: use.lamp, whole: true });
    else { material = thingMaterial(this.atlas, { quality: this.quality, cut: use.cut, box: probe?.uniforms, glow: use.lamp ? this.share(use.lamp) : null }); material.envMap = probe?.texture ?? null; this.own.push(material); }
    material.defines.ROOM_WHOLE = 1;
    const mesh = new Heap(puts.length, corners, indices, material); const ids = new Map(); for (const g of shapes) ids.set(g, mesh.addGeometry(g)); mesh.name = `things-${name ?? "cubes"}`; mesh.sortObjects = Boolean(material.transparent); mesh.receiveShadow = !material.transparent; mesh.castShadow = false; mesh.matrixAutoUpdate = false; if (material.transparent) mesh.renderOrder = 3;
    if (!name && puts.some((put) => put.tint)) for (let i = 0; i < puts.length; i += 1) puts[i].dyed = true;
    for (const put of puts) {
      const { near, far, cube } = put.shape; const id = mesh.addInstance(ids.get(name ? put.geometry : far)); mesh.setMatrixAt(id, put.matrix); this.placed.push({ mesh, id, at: new Vector3().setFromMatrixPosition(put.matrix), seen: true }); if (put.dyed) mesh.setColorAt(id, put.tint ? dye.setRGB(...put.tint) : dye.setRGB(1, 1, 1));
      if (!name && near !== far) { const middle = new Sphere().copy(near.boundingSphere).applyMatrix4(put.matrix); this.items.push({ mesh, id, near: ids.get(near), far: ids.get(far), close: false, cube: cube * put.scale, more: (near.index.count - far.index.count) / 3, middle: middle.center, reach: middle.radius }); }
    }
    mesh.userData = { probe: use.probe, mirror: use.mirror, hide: use.hide }; this.meshes.push(mesh); this.group.add(mesh);
  }

  /** Near or far level. @param {Vector3} eye @param {number} dots how many dots of the screen a metre is large at one metre's distance */
  look(eye, dots) {
    // With a wall that is open towards the eye goes what stands or hangs on it: a thing is there or not, never sliced.
    const { x: left_, y: right, z: front, w: deep } = ROOM.uWalls.value;
    for (const item of this.placed) { const { at } = item; const seen = !deep || !((eye.x < left_ && at.x < left_ + deep) || (eye.x > right && at.x > right - deep) || (eye.z > front && at.z > front - deep)); if (seen !== item.seen) { item.seen = seen; item.mesh.setVisibleAt(item.id, seen); } }
    const least = COARSE[this.quality] ?? COARSE.high; if (least === Infinity || !this.items.length) return;
    for (const item of this.items) item.seen = ((item.cube * dots) / Math.max(0.3, item.middle.distanceTo(eye) - item.reach * 0.6)) / (item.close ? STAY : 1);
    let left = MOST[this.quality] ?? MOST.high; this.items.sort((a, b) => b.seen - a.seen);
    for (const item of this.items) { const close = item.seen > least && item.more <= left; if (close) left -= item.more; if (close !== item.close) { item.close = close; item.mesh.bring(item.id, item.near, item.far, close); } }
  }

  dispose() { this.over = true; for (const mesh of this.meshes) mesh.dispose(); for (const material of this.own) material.dispose(); this.atlas.dispose(); this.meshes.length = this.items.length = this.placed.length = 0; this.group.clear(); }
}
