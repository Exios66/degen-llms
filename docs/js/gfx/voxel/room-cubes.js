/**
 * The room itself, where it is made of cubes: docs/assets/world/<map id>/room.vox (room.small.vox for low graphics), written by scripts/realism/voxel/room.py.
 * Its light lies on a sheet as that of other rooms does (traced/lightmaps.js, atlas 0). What a part may say beside its name, as in room.glb:
 *   cut 0/1        gives way when it stands between the eye and the guest (else: whatever is tall)          mirror 1 on a floor: polished; 0 elsewhere: not to be seen in it
 *   hide "y>6.4"   not drawn when the camera stands there          lamp   burns with that group of lamps          fine 1   not for low graphics
 */
import { MeshPhysicalMaterial, MeshStandardMaterial, Mesh, Vector3 } from "../../../vendor/three.bundle.js";
import { worldMaterial } from "../traced/light.js";
import { cubed } from "./cubes.js";
import { Atlas, readVox } from "./vox-file.js";

/** How much of the true reflection is to be seen in a floor of polished stone. */
const POLISH = 0.85;
/** Stone under wax mirrors more than stone. */
const SHINE = 1.9;
const middle = new Vector3();

/** The picture of the room that a place mirrors: the one whose box it lies in, else the nearest. */
export function probeFor(probes, at) {
  let best = 0; let least = Infinity; probes.forEach((p, i) => { const { x: x0, z: z0 } = p.uniforms.uBoxMin.value; const { x: x1, z: z1 } = p.uniforms.uBoxMax.value; const d = p.at.distanceToSquared(at) + (at.x >= x0 && at.x <= x1 && at.z >= z0 && at.z <= z1 ? 0 : 1e6); if (d < least) { least = d; best = i; } }); return best;
}

export class RoomCubes {
  /** With `light`, the lightmaps of the small sheets, it is the simpler room that a floor mirrors: no floor, no joints, nothing gives way. */
  /** @param {ArrayBuffer} file @param {{ quality: string, lighting: import("../traced/room-light.js").TracedLight }} room */
  constructor(file, { quality, lighting, light = null }) {
    const low = quality === "low" || Boolean(light); const rich = !light && (quality === "high" || quality === "ultra"); this.atlas = new Atlas(low ? 1024 : 2048, 256); this.meshes = []; this.materials = new Map(); this.mirrors = false;
    const { parts, rects } = readVox(file, { atlas: this.atlas, take: (part) => !(low && part.fine) && !(light && (part.mirror === 0 || (part.mirror && part.name.startsWith("floor")))) }); this.rects = rects;
    for (const part of parts) {
      if (!part.geometry) continue; const { boundingBox: box } = part.geometry; const probeAt = probeFor(lighting.probes, box.getCenter(middle)); const floor = Boolean(part.mirror) && box.min.y < 0.05 && box.max.y < 0.1; const cut = light ? false : part.cut != null ? Boolean(part.cut) : box.max.y > 1 && box.min.y < 2.4;
      const key = [cut, floor, Boolean(part.light), part.lamp ?? "", probeAt].join("|");
      if (!this.materials.has(key)) {
        const probe = lighting.probes[probeAt]; const Kind = rich && (!part.light || floor) ? MeshPhysicalMaterial : MeshStandardMaterial; const base = new Kind({ name: "cubes" }); if (floor) base.ior = SHINE; else if (base.isMeshPhysicalMaterial) { base.clearcoat = 1; base.clearcoatRoughness = 0.08; }
        if (part.light) base.lightMap = (light ?? lighting.maps).texture(0); base.envMap = probe?.texture ?? null;
        this.materials.set(key, cubed(worldMaterial(base, { cut, box: probe?.uniforms, mirror: floor ? POLISH : 0, glow: part.lamp ? lighting.share(part.lamp) : null }), { atlas: this.atlas, fine: !low, hollow: !part.light }));
      }
      const mesh = new Mesh(part.geometry, this.materials.get(key)); mesh.name = `cubes-${part.name}`; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.userData = { lm: part.light ? 0 : null, probe: probeAt, floor, unseen: floor || part.mirror === 0, hide: part.hide ?? "", when: part.when ?? null }; this.mirrors ||= floor; this.meshes.push(mesh);
    }
  }

  dispose() { for (const mesh of this.meshes) mesh.geometry.dispose(); for (const material of this.materials.values()) material.dispose(); this.atlas.dispose(); this.meshes.length = 0; }
}
