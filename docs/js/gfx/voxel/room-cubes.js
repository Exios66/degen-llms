/**
 * The room itself, where it is made of cubes: docs/assets/world/<map id>/room.vox (room.small.vox for low graphics), written by scripts/realism/voxel/room.py.
 * Its light lies on a sheet as that of other rooms does (traced/lightmaps.js, atlas 0). What a part may say beside its name, as in room.glb:
 *   cut 0/1        gives way when it stands between the eye and the guest (else: whatever is tall)          mirror 1 on a floor: polished; 0 elsewhere: not to be seen in it
 *   gives 1        gives way as a whole, the floor under it is there (piers; give-way.js); a part neon_NAME goes with the part NAME; a whole wall between two halls is called wall_NAME
 *   tile [x0, z0, x1, z1]   the piece of the plan it belongs to          dear 5   keeps its fine cubes as if it stood five times nearer
 *   near 2.4       gives way as soon as the lens is so many metres near, not only right before it
 *   dry 1          drawn simpler from afar as all others, but no floor mirrors it (mirror 0 has no simpler twin and stays fine)
 *   hide "y>6.4"   not drawn when the camera stands there          lamp   burns with that group of lamps          fine 1   not for low graphics
 */
import { Box3, MeshPhysicalMaterial, MeshStandardMaterial, Mesh, Vector3 } from "../../../vendor/three.bundle.js";
import { SHARED } from "../kit.js";
import { NO_MIRROR, ONLY_MIRROR } from "../post.js";
import { worldMaterial } from "../traced/light.js";
import { cubed } from "./cubes.js";
import { blocks, inTheWay, pace } from "./give-way.js";
import { Atlas, readVox } from "./vox-file.js";

/** How much of the true reflection is to be seen in a floor of polished stone. */
const POLISH = 0.95;
/** Stone under wax mirrors more than stone. */
const SHINE = 2.1;
/** Dark wood and black stone that mirror only a little (`mirror` below .3): under wax they would lie in a grey haze. */
const OILED = 1.4;
const middle = new Vector3(); const box = new Box3(); const size_ = new Vector3();
/** Every part has two levels where the simpler room is at hand: triangles that the fine ones may add in all, how many dots of the screen a cube of 5 cm must be large, and how long a level stays. */
const MOST = { high: 45000, ultra: 260000 }; const COARSE = { high: 2.8, ultra: 1.8 }; const STAY = 0.88;

/** The picture of the room that a place mirrors: the one whose box it lies in, else the nearest. */
export function probeFor(probes, at) {
  let best = 0; let least = Infinity; probes.forEach((p, i) => { const { x: x0, z: z0 } = p.uniforms.uBoxMin.value; const { x: x1, z: z1 } = p.uniforms.uBoxMax.value; const d = p.at.distanceToSquared(at) + (at.x >= x0 && at.x <= x1 && at.z >= z0 && at.z <= z1 ? 0 : 1e6); if (d < least) { least = d; best = i; } }); return best;
}

/** Puts the faces that lie within their piece of the plan before those that reach into the next one, which stay when the piece is drawn in larger cubes: else a hole would open beside it. How many corners the first are. */
function sorted(geometry, [x0, z0, x1, z1]) {
  const { array } = geometry.index; const { array: at } = geometry.attributes.position; const within = []; const beyond = [];
  for (let i = 0; i < array.length; i += 6) {
    let out = false; for (let c = 0; c < 4; c += 1) { const o = (array[i] + c) * 3; if (at[o] < x0 - 1e-3 || at[o] > x1 + 1e-3 || at[o + 2] < z0 - 1e-3 || at[o + 2] > z1 + 1e-3) out = true; }
    (out ? beyond : within).push(...array.subarray(i, i + 6));
  }
  array.set(within); array.set(beyond, within.length); geometry.index.needsUpdate = true; return within.length; // the probes may have drawn it already
}

/** A piece of the simpler room that is only there for the floor's mirror, or (`dry`) not even for that. */
const rest = (mesh) => (mesh.userData.dry ? mesh.layers.disableAll() : mesh.layers.set(ONLY_MIRROR));

export class RoomCubes {
  /** With `light`, the lightmaps of the small sheets, it is the simpler room that a floor mirrors: without the floor, without rims and gloss. */
  /** @param {ArrayBuffer} file @param {{ quality: string, lighting: import("../traced/room-light.js").TracedLight }} room */
  constructor(file, { quality, lighting, light = null, clear = 0 }) {
    const low = quality === "low" || Boolean(light); const rich = !light && (quality === "high" || quality === "ultra"); this.atlas = new Atlas(low ? 1024 : 2048, 256); this.meshes = []; this.materials = new Map(); this.mirrors = false; this.quality = quality; this.pairs = null; this.giving = []; this.clear = clear; // so many metres beside the guest a sign gives way too
    const { parts, rects } = readVox(file, { atlas: this.atlas, take: (part) => !(low && part.fine) && !(light && (part.mirror === 0 || (part.mirror && part.name.startsWith("floor")))) }); this.rects = rects;
    for (const part of parts) {
      if (!part.geometry) continue; const { boundingBox: size } = part.geometry; const probeAt = probeFor(lighting.probes, size.getCenter(middle)); const floor = Boolean(part.mirror) && size.min.y < 0.05 && size.max.y < 0.1; const reach = floor && size.min.y < -0.06 ? 0.2 : 0.05; const cut = size.max.y > 1.15 && (part.cut != null ? Boolean(part.cut) : size.min.y < 2.4); // over what is low one looks anyway
      const gives = part.gives ? { value: 0 } : null; const key = [gives ? part.name : cut, floor && part.mirror, reach, Boolean(part.light), part.lamp ?? "", probeAt].join("|");
      if (!this.materials.has(key)) {
        const probe = lighting.probes[probeAt]; const Kind = rich && (!part.light || floor) ? MeshPhysicalMaterial : MeshStandardMaterial; const base = new Kind({ name: "cubes" }); if (floor && part.mirror < 0.3) Object.assign(base, { ior: OILED, envMapIntensity: 0.4 }); else if (floor) base.ior = SHINE; else if (base.isMeshPhysicalMaterial) { base.clearcoat = 1; base.clearcoatRoughness = 0.08; }
        if (part.light) base.lightMap = (light ?? lighting.maps).texture(0); base.envMap = probe?.texture ?? null;
        this.materials.set(key, cubed(worldMaterial(base, { cut, box: probe?.uniforms, mirror: floor ? POLISH * part.mirror : 0, reach, gives, glow: part.lamp ? lighting.share(part.lamp) : null }), { atlas: this.atlas, fine: !low, hollow: !part.light }));
        // What opens for the guest says so, as the walls of painted rooms do.
        if (cut || gives) { const made = this.materials.get(key); const program = made.customProgramCacheKey(); made.customProgramCacheKey = () => `${program}:close:`; }
      }
      const mesh = new Mesh(part.geometry, this.materials.get(key)); mesh.name = `cubes-${part.name}`; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.userData = { tile: part.tile ?? null, dear: part.dear ?? 1, lm: part.light ? 0 : null, probe: probeAt, floor, unseen: floor || part.mirror === 0, dry: Boolean(part.dry), hide: part.hide ?? "", when: part.when ?? null }; this.mirrors ||= floor; this.meshes.push(mesh);
      if (gives) { const name = part.name.replace(/^neon_/, ""); const around = size.clone(); around.getSize(size_); around.expandByVector(size_.set(-0.1 * size_.x, 0, -0.1 * size_.z)); const one = this.giving.find((o) => o.name === name); if (one) { one.box.union(around); one.meshes.push(mesh); one.away.push(gives); } else this.giving.push({ name, box: around, meshes: [mesh], away: [gives], gone: 0, near: part.near, wall: /^wall_/.test(name) }); }
    }
  }

  /** `plain`, the simpler room, takes this one's place in the floor, and also in view wherever something stands far off. */
  pair(plain) {
    for (const one of this.giving) { const same = plain.giving.find((o) => o.meshes[0].name === one.meshes[0].name); if (same) { one.meshes.push(...same.meshes); one.away.push(...same.away); this._show(one); } } // it may have given way before they came
    const other = new Map(plain.meshes.map((o) => [o.name, o])); this.pairs = [];
    for (const o of plain.meshes) rest(o); for (const o of this.meshes) o.layers.set(NO_MIRROR);
    for (const near of this.meshes) {
      const far = other.get(near.name); const { tile, dear } = near.userData; if (!far || near.userData.floor) continue; const all = near.geometry.index.count; const inside = tile ? sorted(near.geometry, tile) : all;
      this.pairs.push({ near, far, dear, inside, all, close: true, seen: 0, more: (inside - far.geometry.index.count) / 3 });
    }
  }

  /** Tells all meshes of a pier how much of it is there. Of a whole wall the cubes stay (seen from its other side), what hangs on it goes. */
  _show({ gone, meshes, away, wall }) { for (const share of away) share.value = gone; for (const mesh of meshes) { const stays = wall && mesh.name.startsWith("cubes-"); mesh.visible = gone < 1 || stays; mesh.userData.gone = gone === 1 && !stays; } }

  /** Letters, panes and screens on a part (`gives` of room.glb names it) go with it. The meshes are kept from visit to visit: what was away when the guest left stands again. */
  attach(name, mesh) { const one = this.giving.find((o) => o.name === name); if (!one) return; one.meshes.push(mesh); mesh.visible = true; mesh.userData.gone = false; }

  /** Whether a pier that is still there hides a place from the eye. */
  hides(eye, x, y, z) { return this.giving.some((one) => one.gone < 1 && blocks(one.box, eye, x, y, z)); }

  /** Piers before the lens or the guest. */
  _yield(eye, now = performance.now()) {
    const open = SHARED.uCut.value > 0.5; const quick = pace(now, this._then); this._then = now;
    for (const one of this.giving) { const away = open && inTheWay(one.box, eye, SHARED.uFocus.value, 1 - one.gone, this.clear, one.near); const next = away ? Math.min(1, one.gone + quick) : Math.max(0, one.gone - quick); if (next === one.gone) continue; one.gone = next; this._show(one); }
  }

  /** @param {Vector3} eye @param {number} dots how many dots of the screen a metre is large, seen from one metre away */
  look(eye, dots) {
    this._yield(eye);
    if (!this.pairs) return; let left = MOST[this.quality] ?? 0; const least = COARSE[this.quality] ?? Infinity;
    const { x, z } = middle.copy(SHARED.uFocus.value).sub(eye);      // nothing is spent on what lies wholly behind the eye
    for (const p of this.pairs) { const { min, max } = box.copy(p.near.geometry.boundingBox); const behind = ((x > 0 ? max.x : min.x) - eye.x) * x + ((z > 0 ? max.z : min.z) - eye.z) * z < 0; p.seen = behind ? 0 : (0.05 * dots * p.dear) / Math.max(0.3, box.distanceToPoint(eye)) / (p.close ? STAY : 1); }
    this.pairs.sort((a, b) => b.seen - a.seen);
    for (const p of this.pairs) { const close = p.seen > least && p.more <= left; if (close) left -= p.more; if (close !== p.close) { p.close = close; rest(p.far); p.near.geometry.setDrawRange(close ? 0 : p.inside, Infinity); if (close || p.inside < p.all) p.near.layers.set(NO_MIRROR); else p.near.layers.disableAll(); if (!close) p.far.layers.enable(NO_MIRROR); } }
  }

  dispose() { for (const mesh of this.meshes) mesh.geometry.dispose(); for (const material of this.materials.values()) material.dispose(); this.atlas.dispose(); this.meshes.length = 0; }
}
