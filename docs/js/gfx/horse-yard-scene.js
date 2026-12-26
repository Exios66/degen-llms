/** The stables in 3D: a barn of eight loose boxes, the yard in front of it and the pasture beyond the rail. */
import { MeshStandardMaterial, Plane, Raycaster, Vector2, Vector3 } from "../../vendor/three.bundle.js";
import { clearScene, Dust, eveningScene, palms, paving, plate, railing, shadeAround, turf } from "./horse-grounds.js";
import { HorseModel } from "./horse-mesh.js";
import { haloCloud, instanceProp, loadKitFonts, PAL, PropBuilder, signMesh } from "./kit.js";
import { seeded } from "./hash.js";
import { Stage } from "./stage.js";

const PITCH = 3.1;
const BARN_Z = -7;
const LONG = PITCH * 8;
const stallX = (i) => (i - 3.5) * PITCH;
/** Where the horse being looked after stands. */
const POST = { x: 0, z: -1.2, heading: 0.22 };
const CREAM = 0xf0e2cb;

export async function createYardStage(parent) {
  await loadKitFonts();
  return new YardStage(parent);
}

class YardStage {
  constructor(parent) {
    this.stage = new Stage(parent, { fov: 30 });
    this.stage.canvas.tabIndex = -1;
    this.stage.canvas.setAttribute("aria-hidden", "true");
    const { scene, sun } = eveningScene();
    this.scene = scene;
    this.sun = sun;
    this.time = 0;
    this.horses = [];
    this.mode = "yard";
    this.eye = new Vector3(3, 2, 9);
    this.aim = new Vector3(0, 1.3, 0);
    this.snap = true;
    this.dust = new Dust(0xd8c4a4, 120);
    this.ray = new Raycaster();
    scene.add(this.dust.mesh);
    this.build();
    this.stage.setScene(scene, "outdoor");
    this.stage.onFrame((dt) => this.frame(dt));
    this.stage.start();
  }

  build() {
    const { scene } = this;
    scene.add(plate(turf(), 0, 0, 1100, 1100, -0.05, 26));
    scene.add(plate(paving(), 0, -2.6, LONG + 14, 17, 0, 3));
    scene.add(railing([[-36, 6.4], [36, 6.4], [36, 34], [-36, 34]], { closed: true, height: 1.25, every: 3, bars: [1, 0.55] }));
    scene.add(palms([[-LONG / 2 - 5, -9, 2.2], [LONG / 2 + 5, -10, 2.4], [-LONG / 2 - 11, 1, 1.9], [LONG / 2 + 11, 0, 2], [-9, -20, 2.7], [13, -22, 2.8]]));
    const { group, halos } = instanceProp(this.barn(), [{ x: 0, z: 0 }]);
    scene.add(group, haloCloud(halos));
    const sign = signMesh("The Stables", { height: 0.62, color: 0x5d3a12, boost: 1 });
    sign.position.set(0, 3.22, BARN_Z + 0.26);
    scene.add(sign);
  }

  barn() {
    const p = new PropBuilder("horse-barn");
    p.grounding = 0;
    const wall = LONG + 1.2;
    p.box(wall, 0.06, 5.2, { at: [0, 0.03, BARN_Z - 2.6], color: 0xb8975a, mat: "matte", bevel: 0 });
    p.box(wall, 3.6, 0.2, { at: [0, 1.8, BARN_Z - 5.2], color: 0x5a4034, mat: "matte", bevel: 0 });
    p.box(wall, 0.1, 5.2, { at: [0, 2.95, BARN_Z - 2.6], color: 0x4a3229, mat: "matte", bevel: 0 });
    p.box(wall, 1, 0.34, { at: [0, 3.1, BARN_Z], color: CREAM, mat: "matte", bevel: 0.02 });
    p.box(wall + 0.1, 0.12, 0.42, { at: [0, 2.6, BARN_Z], color: 0x6b4027, bevel: 0.02 });
    for (let i = 0; i <= 8; i++) {
      const x = (i - 4) * PITCH;
      p.box(1.16, 2.62, 0.34, { at: [x, 1.31, BARN_Z], color: CREAM, mat: "matte", bevel: 0.02 });
      p.box(1.2, 0.5, 0.42, { at: [x, 0.25, BARN_Z], color: 0x9a6a4e, mat: "matte", bevel: 0.02 });
      p.box(0.12, 2.9, 5, { at: [x, 1.45, BARN_Z - 2.6], color: 0x6b4a38, mat: "matte", bevel: 0 });
      p.box(0.08, 0.3, 0.2, { at: [x, 2.2, BARN_Z + 0.26], color: 0x2a2028, bevel: 0.02 });
      p.sphere(0.13, { at: [x, 2.02, BARN_Z + 0.34], color: 0xffdca0, mat: "glow", boost: 2.6, seg: 12 });
      p.cone(0.2, 0.13, { at: [x, 2.2, BARN_Z + 0.34], color: 0x2a2028, seg: 12 });
      p.halo({ at: [x, 2.02, BARN_Z + 0.4], color: 0xffc67a, size: 1.7, alpha: 0.36 });
    }
    for (let i = 0; i < 8; i++) this.stallDoor(p, stallX(i));
    // Front and back slopes meet at the ridge.
    for (const side of [1, -1]) p.box(LONG + 3, 0.16, 4.1, { at: [0, 4.32, BARN_Z - 2.6 + side * 1.8], rot: [side * 0.44, 0, 0], color: 0xa8553a, mat: "matte", bevel: 0.02 });
    for (let i = 0; i < 26; i++) p.box(0.07, 0.09, 4.1, { at: [-LONG / 2 - 1.2 + i * ((LONG + 2.4) / 25), 4.42, BARN_Z - 0.8], rot: [0.44, 0, 0], color: 0x8f4630, mat: "matte", bevel: 0 });
    for (const side of [1, -1]) p.box(0.2, 1.6, 4.4, { at: [side * (wall / 2 - 0.1), 4, BARN_Z - 2.6], color: CREAM, mat: "matte", bevel: 0 });
    p.box(1.7, 1.5, 1.7, { at: [0, 5.6, BARN_Z - 2.6], color: CREAM, mat: "matte", bevel: 0.03 });
    p.cone(1.55, 1.1, { at: [0, 6.9, BARN_Z - 2.6], color: 0xa8553a, mat: "matte", seg: 4, rot: [0, Math.PI / 4, 0] });
    p.sphere(0.12, { at: [0, 7.55, BARN_Z - 2.6], color: PAL.goldLight, seg: 10 });
    p.disc(0.55, { at: [0, 5.65, BARN_Z - 1.73], rot: [0, 0, 0], color: 0xfff0cd, mat: "glow", boost: 1.4 });
    p.halo({ at: [0, 5.65, BARN_Z - 1.6], color: 0xffd9a0, size: 2.6, alpha: 0.3 });
    this.clutter(p);
    return p.finish();
  }

  /** A half door with a cross brace; the horse looks out over the top. */
  stallDoor(p, x) {
    const z = BARN_Z + 0.2;
    p.box(1.98, 1.12, 0.08, { at: [x, 0.62, z], color: 0x1f5c50, bevel: 0.02 });
    for (const y of [0.12, 1.12]) p.box(1.98, 0.12, 0.05, { at: [x, y, z + 0.06], color: CREAM, bevel: 0.01 });
    for (const side of [-1, 1]) {
      p.box(0.12, 1.12, 0.05, { at: [x + side * 0.93, 0.62, z + 0.06], color: CREAM, bevel: 0.01 });
      p.box(0.1, 1.98, 0.04, { at: [x, 0.62, z + 0.055], rot: [0, 0, side * 1.09], color: CREAM, bevel: 0 });
    }
    p.sphere(0.05, { at: [x + 0.8, 0.9, z + 0.11], color: PAL.goldLight, seg: 8 });
    p.sphere(0.1, { at: [x, 2.35, BARN_Z - 2.4], color: 0xffd9a0, mat: "glow", boost: 1.6, seg: 8 });
    p.halo({ at: [x, 2.35, BARN_Z - 2.4], color: 0xffb86a, size: 2.6, alpha: 0.28 });
  }

  clutter(p) {
    const bale = (x, y, z, ry) => p.box(1.05, 0.44, 0.52, { at: [x, y + 0.22, z], rot: [0, ry, 0], color: 0xcfa95c, mat: "matte", bevel: 0.05 });
    bale(-LONG / 2 - 1.9, 0, -5.4, 0.1); bale(-LONG / 2 - 3, 0, -5.3, -0.15); bale(-LONG / 2 - 2.4, 0.44, -5.35, 0.3);
    bale(LONG / 2 + 1.8, 0, -5.6, 0.2); bale(LONG / 2 + 2.2, 0.44, -5.6, -0.1);
    for (let i = 0; i < 9; i += 2) {
      const x = (i - 4) * PITCH;
      p.cyl(0.2, 0.15, 0.32, { at: [x - 0.2, 0.16, BARN_Z + 0.5], color: i % 4 ? 0x9c3a48 : 0x2f6f86, seg: 16 });
      p.blobby(0.34, { at: [x + 0.3, 0.55, BARN_Z + 0.48], color: PAL.leaf, mat: "matte" });
      p.cyl(0.24, 0.18, 0.4, { at: [x + 0.3, 0.2, BARN_Z + 0.48], color: 0xa8623f, seg: 14 });
      for (let k = 0; k < 5; k++) p.sphere(0.06, { at: [x + 0.3 + Math.cos(k * 1.3) * 0.26, 0.68 + (k % 2) * 0.12, BARN_Z + 0.5 + Math.sin(k * 1.3) * 0.2], color: [PAL.rose, PAL.coral][k % 2], mat: "matte", seg: 6 });
    }
    // The trough in the pasture.
    p.box(2.4, 0.5, 0.8, { at: [14, 0.25, 9], color: 0x7d7078, mat: "matte", bevel: 0.05 });
    p.box(2.15, 0.02, 0.56, { at: [14, 0.49, 9], color: 0x3f8ea4, mat: "gloss", bevel: 0 });
  }

  /** `list` is [{ id, coat, groomed }], in stall order. */
  setHorses(list) {
    this.horses.forEach((h) => h.model.dispose());
    const rand = seeded("pasture");
    this.horses = list.map(({ id, coat, groomed }, i) => {
      const model = new HorseModel({ coat });
      this.scene.add(model.group);
      const home = { x: -10.5 + (i % 4) * 6.4 + rand() * 1.8, z: 13 + Math.floor(i / 4) * 8.5 + rand() * 2 };
      const horse = { id, model, i, rand, home, x: home.x, z: home.z, heading: rand() * 6.28, state: "graze", left: 2 + rand() * 8, phase: rand(), nod: 0 };
      this.setShine(horse, groomed);
      return horse;
    });
    this.chosen = this.horses[0];
  }

  setShine(horse, groomed) {
    const coat = horse.model.group.children.find((c) => c.isSkinnedMesh);
    horse.dull ??= coat.material;
    horse.shine?.dispose();
    horse.shine = null;
    if (!groomed) { coat.material = horse.dull; return; }
    horse.shine = new MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.1, envMapIntensity: 1.6 });
    coat.material = horse.shine;
  }

  groomed(id, value) { const horse = this.horses.find((h) => h.id === id); if (horse) this.setShine(horse, value); }

  /** Which part of the stables to show, and who is being looked at. */
  show(mode, id) {
    if (mode !== this.mode) this.snap = true;
    this.mode = mode;
    this.chosen = this.horses.find((h) => h.id === id) ?? this.horses[0];
    this.close = false;
  }

  /** Step in close on the chosen horse, wherever it is. */
  lookCloser(on) { this.close = on; }

  nod() { this.chosen.nod = 1; }

  /** Where a brush at this point of the picture lands on the horse, if it does. */
  brush(x, y) {
    const { width, height, camera } = this.stage;
    this.ray.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
    const side = new Plane().setFromNormalAndCoplanarPoint(new Vector3(-Math.sin(POST.heading), 0, Math.cos(POST.heading)), new Vector3(POST.x, 0, POST.z));
    const hit = this.ray.ray.intersectPlane(side, new Vector3());
    if (!hit) return false;
    const along = (hit.x - POST.x) * Math.cos(POST.heading) + (hit.z - POST.z) * Math.sin(POST.heading);
    const body = Math.abs(along) < 0.95 && hit.y > 0.85 && hit.y < 1.8;
    const neck = along > 0.4 && along < 1.5 && hit.y > 1.2 && hit.y < 2.3;
    if (!body && !neck) return false;
    this.dust.puff(hit.x, hit.y - 0.12, hit.z + 0.45, 0.5);
    return true;
  }

  /** Middle of the picture's horse, for a brush worked from the keyboard. */
  brushAnywhere() {
    const x = POST.x + Math.sin(this.time * 7) * 0.7;
    this.dust.puff(x, 1.3, POST.z + 0.5, 0.6);
  }

  /** Where each name tag goes, in pixels of the picture. */
  tags() {
    const v = new Vector3();
    return this.horses.map((h) => {
      const { x, y, z } = h.model.group.position;
      if (this.mode === "stalls") v.set(x, 2.42, BARN_Z + 0.3); else v.set(x, y + (h.state === "graze" ? 1.95 : 2.4), z);
      v.project(this.stage.camera);
      return { id: h.id, x: (v.x * 0.5 + 0.5) * this.stage.width, y: (0.5 - v.y * 0.5) * this.stage.height, seen: v.z < 1 && Math.abs(v.x) < 1.05 };
    });
  }

  put(h, x, z, heading) { h.model.group.position.set(x, 0.02, z); h.model.group.rotation.y = -heading; }

  frame(dt) {
    this.time += dt;
    this.dust.tick(dt);
    for (const h of this.horses) {
      if (this.mode === "pasture") this.roam(h, dt);
      else {
        h.nod = Math.max(0, h.nod - dt / 1.5);
        h.phase += dt / 5;
        const out = this.mode === "yard" && h === this.chosen;
        const reach = -24 * Math.sin(h.nod * Math.PI);
        if (out) this.put(h, POST.x, POST.z, POST.heading);
        else this.put(h, stallX(h.i), BARN_Z - 0.34, Math.PI / 2);
        h.model.move("stand", h.phase + h.i * 0.21, { look: reach + Math.sin(this.time * 0.45 + h.i * 1.7) * 5 + (out ? 0 : -14) }, dt);
      }
    }
    if (this.horses.length) this[{ yard: "framePost", pasture: "framePasture", stalls: "frameStalls" }[this.mode]](dt);
    this.stage.camera.position.copy(this.eye);
    this.stage.camera.lookAt(this.aim);
    this.onframe?.();
  }

  /** Graze, amble to fresh grass near home, now and then a trot for the joy of it. */
  roam(h, dt) {
    h.left -= dt;
    if (h.state === "graze" || h.state === "stand") {
      h.phase += dt / 6;
      if (h.left <= 0) {
        if (h.state === "graze" && h.rand() < 0.35) { h.state = "stand"; h.left = 3 + h.rand() * 4; } else {
          h.goal = { x: h.home.x + (h.rand() - 0.5) * 3.6, z: h.home.z + (h.rand() - 0.5) * 4 };
          h.state = h.rand() < 0.25 ? "trot" : "walk";
          h.left = 14;
        }
      }
    } else {
      const want = Math.atan2(h.goal.z - h.z, h.goal.x - h.x);
      const turn = Math.atan2(Math.sin(want - h.heading), Math.cos(want - h.heading));
      const speed = h.state === "trot" ? 3 : 1.45;
      h.heading += Math.max(-dt * 1.1, Math.min(dt * 1.1, turn));
      const go = speed * (Math.abs(turn) > 1 ? 0.45 : 1) * dt;
      h.x += Math.cos(h.heading) * go;
      h.z += Math.sin(h.heading) * go;
      h.phase += go / (h.state === "trot" ? 2.8 : 1.75);
      if (Math.hypot(h.goal.x - h.x, h.goal.z - h.z) < 0.6 || h.left <= 0) { h.state = "graze"; h.left = 7 + h.rand() * 10; }
    }
    this.put(h, h.x, h.z, h.heading);
    h.model.move(h.state, h.phase, {}, dt);
  }

  framePost(dt) {
    const wide = this.stage.width > 640;
    const a = Math.sin(this.time * 0.12) * 0.16 + 0.1;
    const far = this.close ? 6.4 : 7.6;
    this.glide([POST.x + Math.sin(a) * far, 1.75, POST.z + Math.cos(a) * far], [POST.x + 0.25, 1.34, POST.z], dt, 2.6, wide ? 29 : 36);
    shadeAround(this.sun, POST.x, POST.z - 2, 11, this.stage.tier.shadows);
  }

  framePasture(dt) {
    const wide = this.stage.width > 640;
    const h = this.chosen;
    if (this.close) this.glide([h.x + 1.6, 1.9, h.z + 8.4], [h.x, 1.1, h.z], dt, 2, wide ? 30 : 40);
    else this.glide([Math.sin(this.time * 0.05) * 5, wide ? 4.2 : 5, wide ? 40 : 37], [Math.sin(this.time * 0.05) * 3, 1.4, 14], dt, 1.4, wide ? 33 : 46);
    shadeAround(this.sun, this.close ? h.x : 0, this.close ? h.z : 17, this.close ? 12 : 24, this.stage.tier.shadows);
  }

  frameStalls(dt) {
    const wide = this.stage.width > 640;
    const x = this.close ? stallX(this.chosen.i) : Math.sin(this.time * 0.09) * (wide ? 5 : 9.5);
    const far = this.close ? 5.6 : wide ? 11.5 : 9;
    this.glide([x + (this.close ? 0.9 : 0), 1.85, BARN_Z + far], [x, 1.72, BARN_Z], dt, 1.8, wide ? 28 : 40);
    shadeAround(this.sun, x, BARN_Z + 1, 14, this.stage.tier.shadows);
  }

  glide(eye, aim, dt, rate, fov) {
    const k = this.snap ? 1 : 1 - Math.exp(-dt * rate);
    this.snap = false;
    this.eye.lerp(new Vector3(...eye), k);
    this.aim.lerp(new Vector3(...aim), k);
    const { camera } = this.stage;
    const next = camera.fov + (fov - camera.fov) * k;
    if (Math.abs(next - camera.fov) > 0.02) { camera.fov = next; camera.updateProjectionMatrix(); }
  }

  dispose() {
    this.onframe = null;
    this.horses.forEach((h) => { h.shine?.dispose(); h.model.dispose(); });
    clearScene(this.scene);
    this.stage.destroy();
  }
}
