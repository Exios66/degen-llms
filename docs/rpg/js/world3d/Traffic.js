/**
 * The traffic of a traced street: docs/assets/world/traffic.glb (scripts/realism/traffic.mjs), in the lanes of the old dressing and by its rules.
 * All cars of a kind are one draw for the body, one for the glass and one for plates and boards.
 */
import { Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from "../../../vendor/three.bundle.js";
import { SHARED, canvasTexture } from "../../../js/gfx/kit.js";
import { worldMaterial } from "../../../js/gfx/traced/light.js";
import { loadModel } from "../../../js/gfx/traced/room-files.js";
import { NO_MIRROR } from "../../../js/gfx/post.js";

/** What drives here for what drove in the old dressing, and half its length. */
const KINDS = { sedan: ["car_saloon", 2.49], coupe: ["car_sport", 2.49], cabrio: ["car_sport", 2.49], sport: ["car_sport", 2.49], suv: ["car_suv", 2.46], taxi: ["car_taxi", 2.49], limo: ["car_limo", 4.29], bus: ["bus", 6.1], poster: ["billboard_truck", 3.7] };
const at = new Matrix4(); const v = new Vector3(); const HALF = Math.PI / 2;

export class Traffic {
  /** @param {{ at: number[], v: { dir?: number, speed?: number, reach?: number, cars: Array } }[]} lanes the old dressing's `stripTraffic` */
  constructor(lanes, { materials, probe, lamps, height = 0.02 }) {
    this.group = new Group(); this.group.name = "traffic"; this.lamps = lamps; this.height = height; this.made = []; this.glow = { value: 1 };
    this.lanes = lanes.map(({ at: [x, z], v: { dir = 1, speed = 4.2, reach = 44, cars } }) => {
      // Longer than the old ones, so they go farther out before they come back.
      const far = Math.max(reach, 52); const gap = (far * 2) / cars.length; return { x, z, dir, speed, reach: far, cars: cars.map(([kind, colour], i) => ({ kind: KINDS[kind]?.[0] ?? "car_saloon", half: KINDS[kind]?.[1] ?? 2.5, colour, s: -far + i * gap + 4, v: speed })) };
    });
    this.ready = loadModel("traffic.glb").then((model) => { if (!this.over) this._park(model.scene, materials, probe); });
  }

  _park(model, materials, probe) {
    const all = this.lanes.flatMap((lane) => lane.cars.map((car) => Object.assign(car, { lane }))); const use = { probe, box: probe.uniforms };
    const make = (part) => {
      const rich = part !== "art" && materials.fine.coat; const m = rich ? new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.03 }) : new MeshStandardMaterial(); m.name = `traffic_${part}`; m.vertexColors = true; m.envMap = probe.texture; this.made.push(m);
      if (part === "glass") { m.transparent = true; m.depthWrite = false; } if (part === "art") m.map = materials.library.p_art?.map ? materials._picture(materials.library.p_art.map, true, 0) : null;
      return worldMaterial(m, { mixed: true, cut: true, box: use.box, glow: this.glow, glass: part === "glass" ? 0.35 : 0 });
    };
    const made = {}; this.sets = [];
    for (const kind of new Set(all.map((c) => c.kind))) {
      const holder = model.getObjectByName(kind); if (!holder) continue; const cars = all.filter((c) => c.kind === kind); const paint = holder.userData.paint ?? [0.5, 0.5, 0.5];
      const tint = new Float32Array(cars.length * 3); cars.forEach((c, i) => { const k = new Color(); if (c.colour != null) k.setHex(c.colour).multiplyScalar(0.9); else k.setRGB(...paint); k.toArray(tint, i * 3); });
      const away = new InstancedBufferAttribute(new Float32Array(cars.length), 1); away.setUsage(DynamicDrawUsage);
      const pieces = holder.children.filter((o) => o.isMesh).map((o) => {
        const part = o.material.name.replace("traffic_", ""); const geometry = o.geometry.clone(); geometry.setAttribute("tint", new InstancedBufferAttribute(tint, 3)); geometry.setAttribute("away", away); this.made.push(geometry);
        const mesh = new InstancedMesh(geometry, (made[part] ??= make(part)), cars.length); mesh.frustumCulled = false; mesh.castShadow = part === "body"; mesh.receiveShadow = part === "body"; mesh.instanceMatrix.setUsage(DynamicDrawUsage); if (part === "glass") mesh.renderOrder = 3;
        o.updateMatrix(); this.group.add(mesh); return { mesh, own: o.matrix.clone() };
      });
      this.sets.push({ cars, pieces, away });
    }
    // The dark under a car, which no sky reaches.
    const plane = new PlaneGeometry(1, 1).rotateX(-HALF); const dark = new MeshBasicMaterial({ map: canvasTexture("traffic-shade", 64, 64, (ctx) => { const g = ctx.getImageData(0, 0, 64, 64); for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) { const e = (t) => Math.min(1, Math.max(0, (1 - Math.abs(t / 31.5 - 1)) * 3.2)); const k = e(x) * e(y); g.data.set([0, 0, 0, 215 * k * k * (3 - 2 * k)], (y * 64 + x) * 4); } ctx.putImageData(g, 0, 0); }), transparent: true, depthWrite: false, toneMapped: false });
    this.shade = new InstancedMesh(plane, dark, all.length); this.shade.frustumCulled = false; this.shade.layers.set(NO_MIRROR); this.shade.renderOrder = 1; this.made.push(plane, dark); this.group.add(this.shade); this.all = all; this._place();
  }

  /** Vehicles keep their distance and stop short of the guest. */
  tick(dt) {
    if (!this.all) return; const you = SHARED.uFocus.value; this.glow.value = 0.12 + 0.88 * (this.lamps?.value ?? 1);
    for (const { x, z, dir, speed, reach, cars } of this.lanes) for (const me of cars) {
      let room = 99; for (const other of cars) if (other !== me) { let d = other.s - me.s; if (d < 0) d += reach * 2; room = Math.min(room, d - me.half - other.half - 1.4); }
      if (Math.abs(you.z - z) < 1.8) { const d = (you.x - x) * dir - me.s; if (d > 1) room = Math.min(room, d - me.half - 1.3); }
      const want = room > 3 ? speed : Math.max(0, room) * (speed / 3); me.v += (want - me.v) * Math.min(1, dt * 4); me.s += me.v * Math.min(dt, 0.1); if (me.s > reach) me.s -= reach * 2;
    }
    // A bus can fill the whole picture: the lanes between the eye and the guest fade out while they walk; a photograph still has them.
    for (const lane of this.lanes) lane.away = Math.min(1, Math.max(0, (lane.away ?? 0) + (SHARED.uCut.value > 0.5 && lane.z - you.z > 2 ? dt : -dt) * 4));
    this._place();
  }

  _place() {
    for (const { cars, away } of this.sets) { cars.forEach(({ lane }, i) => { away.array[i] = lane.away ?? 0; }); away.needsUpdate = true; }
    for (const { cars, pieces } of this.sets) for (const { mesh, own } of pieces) { cars.forEach(({ s, lane: { x, z, dir } }, i) => { at.makeRotationY(dir * HALF).setPosition(x + dir * s, this.height, z).multiply(own); mesh.setMatrixAt(i, at); }); mesh.instanceMatrix.needsUpdate = true; }
    this.all.forEach(({ s, half, lane: { x, z, dir, away = 0 } }, i) => { const gone = 1 - away; at.makeScale(half * 2.12 * gone, 1, 2.3 * gone).setPosition(v.set(x + dir * s, this.height + 0.006, z)); this.shade.setMatrixAt(i, at); }); this.shade.instanceMatrix.needsUpdate = true;
  }

  reflect(texture) { for (const m of this.made) if (m.isMaterial && !m.isMeshBasicMaterial) m.envMap = texture; }

  dispose() { this.over = true; for (const thing of this.made) thing.dispose(); for (const o of this.group.children) o.dispose?.(); this.group.removeFromParent(); }
}
