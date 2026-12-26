/**
 * The traffic of a traced street: the cars, buses and lorries of the library of things (docs/assets/world/things), in the lanes of the old dressing and by its rules.
 * They are things like any other (js/gfx/voxel/things.js): made of cubes, near or far level, and one that comes between the eye and the guest gives way as a whole.
 */
import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from "../../../vendor/three.bundle.js";
import { SHARED, canvasTexture } from "../../../js/gfx/kit.js";
import { Things } from "../../../js/gfx/voxel/things.js";
import { NO_MIRROR } from "../../../js/gfx/post.js";

/** What drives here for what drove in the old dressing, half its length, and the colour its model has. */
const KINDS = { sedan: ["car_saloon", 2.49], coupe: ["car_sport", 2.49], cabrio: ["car_sport", 2.49], sport: ["car_sport", 2.49], suv: ["car_suv", 2.46], taxi: ["car_taxi", 2.49], limo: ["car_limo", 4.29], bus: ["bus", 6.1], poster: ["billboard_truck", 3.7] };
const at = new Matrix4(); const back = new Matrix4(); const v = new Vector3(); const one = new Vector3(1, 1, 1); const HALF = Math.PI / 2;

export class Traffic {
  /** @param {{ at: number[], v: { dir?: number, speed?: number, reach?: number, cars: Array } }[]} lanes the old dressing's `stripTraffic` */
  constructor(lanes, { materials, probes, quality, lamps, height = 0 }) {
    this.group = new Group(); this.group.name = "traffic"; this.lamps = lamps; this.height = height; this.glow = { value: 1 };
    this.lanes = lanes.map(({ at: [x, z], v: { dir = 1, speed = 4.2, reach = 44, cars } }) => {
      // Longer than the old ones, so they go farther out before they come back.
      const far = Math.max(reach, 52); const gap = (far * 2) / cars.length; return { x, z, dir, speed, reach: far, turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), dir * HALF), cars: cars.map(([kind, colour], i) => ({ kind: KINDS[kind]?.[0] ?? "car_saloon", half: KINDS[kind]?.[1] ?? 2.5, colour, s: -far + i * gap + 4, v: speed })) };
    });
    this.all = this.lanes.flatMap((lane) => lane.cars.map((car) => Object.assign(car, { lane, parts: [], levels: [], was: new Vector3() })));
    // Each stands far off in a place of its own until it is told apart.
    this.things = new Things(this.all.map((car, i) => ({ is: car.kind, at: [[1000 + i * 100, 0, 0, car.lane.dir * 90, 1]], cut: 1, lamp: "traffic", ...(car.colour != null ? { tint: new Color(car.colour).multiplyScalar(0.9).toArray() } : {}) })), { quality, probes, materials, share: () => this.glow, ...(quality === "high" ? { most: [2.4e4, 1.4e4] } : {}) });
    this.ready = this.things.ready.then(() => { if (!this.over) this._park(); });
  }

  _park() {
    const whose = (x) => this.all[Math.round((x - 1000) / 100)]; const { things } = this;
    for (const item of things.placed) whose(item.at.x).parts.push(item); for (const item of things.items) whose(item.middle.x).levels.push(item);
    this.all.forEach((car, i) => car.was.set(1000 + i * 100, 0, 0)); for (const mesh of things.meshes) { mesh.frustumCulled = false; mesh.castShadow = mesh.name === "things-cubes"; } this.group.add(things.group);
    // The dark under a car, which no sky reaches.
    const plane = new PlaneGeometry(1, 1).rotateX(-HALF); const dark = new MeshBasicMaterial({ map: canvasTexture("traffic-shade", 64, 64, (ctx) => { const g = ctx.getImageData(0, 0, 64, 64); for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) { const e = (t) => Math.min(1, Math.max(0, (1 - Math.abs(t / 31.5 - 1)) * 3.2)); const k = e(x) * e(y); g.data.set([0, 0, 0, 215 * k * k * (3 - 2 * k)], (y * 64 + x) * 4); } ctx.putImageData(g, 0, 0); }), transparent: true, depthWrite: false, toneMapped: false });
    this.shade = new InstancedMesh(plane, dark, this.all.length); this.shade.instanceMatrix.setUsage(DynamicDrawUsage); this.shade.frustumCulled = false; this.shade.layers.set(NO_MIRROR); this.shade.renderOrder = 1; this.group.add(this.shade); this._place();
  }

  /** Vehicles keep their distance and stop short of the guest. */
  tick(dt) {
    if (!this.shade) return; const you = SHARED.uFocus.value; this.glow.value = 0.12 + 0.88 * (this.lamps?.value ?? 1);
    for (const { x, z, dir, speed, reach, cars } of this.lanes) for (const me of cars) {
      let room = 99; for (const other of cars) if (other !== me) { let d = other.s - me.s; if (d < 0) d += reach * 2; room = Math.min(room, d - me.half - other.half - 1.4); }
      if (Math.abs(you.z - z) < 1.8) { const d = (you.x - x) * dir - me.s; if (d > 1) room = Math.min(room, d - me.half - 1.3); }
      const want = room > 3 ? speed : Math.max(0, room) * (speed / 3); me.v += (want - me.v) * Math.min(1, dt * 4); me.s += me.v * Math.min(dt, 0.1); if (me.s > reach) me.s -= reach * 2;
    }
    this._place();
  }

  /** Which level each is drawn in, and which give way: the view calls this before every picture. */
  look(eye, dots) { if (this.shade) this.things.look(eye, dots); }

  _place() {
    this.all.forEach((car, i) => {
      const { s, half, lane: { x, z, dir, turn }, parts, levels, was } = car; v.set(x + dir * s, this.height, z); at.compose(v, turn, one); back.makeTranslation(v.x - was.x, v.y - was.y, v.z - was.z);
      for (const item of parts) { item.mesh.setMatrixAt(item.id, at); item.at.copy(v); item.box?.applyMatrix4(back); } for (const item of levels) item.middle.applyMatrix4(back); was.copy(v);
      const there = parts[0]?.dye?.w ?? 1; at.makeScale(half * 2.12 * there, 1, 2.3 * there).setPosition(v.x, this.height + 0.008, v.z); this.shade.setMatrixAt(i, at);
    }); this.shade.instanceMatrix.needsUpdate = true;
  }

  reflect(texture, probe = 0) { for (const { material, userData } of this.things.meshes) if (userData.probe === probe && material.envMap !== texture) { material.envMap = texture; material.needsUpdate = true; } }

  dispose() { this.over = true; this.things.dispose(); if (this.shade) { this.shade.geometry.dispose(); this.shade.material.dispose(); this.shade.dispose(); } this.group.removeFromParent(); }
}
