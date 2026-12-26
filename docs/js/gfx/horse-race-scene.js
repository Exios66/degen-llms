/** Mandalay Downs in 3D: the oval, the field and the broadcast cameras. */
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SRGBColorSpace, Vector3,
} from "../../vendor/three.bundle.js";
import { getJockeySilks } from "../horse-sprites.js";
import { RACE_LENGTH, STRETCH_AT, TRACK, trackPoint, TURN_AT } from "../race-plan.js";
import { seeded } from "./hash.js";
import { clearScene, crowd, dirt, Dust, eveningScene, floodlights, palms, paving, plate, railing, shadeAround, strip, tufts, turf } from "./horse-grounds.js";
import { HorseModel } from "./horse-mesh.js";
import { feetDown } from "./horse-rig.js";
import { canvasTexture, css, FONT_DISPLAY, FONT_UI, haloCloud, instanceProp, PAL, PropBuilder, signMesh, loadKitFonts } from "./kit.js";
import { Stage } from "./stage.js";
import { waterMaterial } from "./surfaces.js";

const STRIDE = 6.4;
/** Metres from the middle of a galloping horse to its nose, which is what the race plan measures. */
const NOSE = 1.6;
const { half: H, radius: R, width: W, finishX: F } = TRACK;
const SOUTH = R + W;
const LOOP = [-15, 4 * H + 2 * Math.PI * R - 15];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

export async function createRaceStage(parent) {
  await loadKitFonts();
  return new RaceStage(parent);
}

class RaceStage {
  constructor(parent) {
    this.stage = new Stage(parent, { fov: 30 });
    this.stage.canvas.tabIndex = -1;
    this.stage.canvas.setAttribute("aria-hidden", "true");
    const { scene, sun } = eveningScene();
    this.scene = scene;
    this.sun = sun;
    this.cheer = { value: 0 };
    this.time = 0;
    this.runners = [];
    this.dust = new Dust();
    this.shade = hoofShade();
    scene.add(this.shade);
    scene.add(this.dust.mesh);
    this.buildCourse();
    this.stage.setScene(scene, "outdoor");
    this.eye = new Vector3(10, 3, 40);
    this.aim = new Vector3(0, 1.2, 60);
    this.shot = "parade";
    this.stage.onFrame((dt) => this.frame(dt));
    this.stage.start();
  }

  buildCourse() {
    const { scene } = this;
    const crowdShare = Math.max(0.6, this.stage.tier.crowd);
    scene.add(plate(turf(), 0, 0, 1200, 1200, -0.03, 26));
    scene.add(strip(turf(), trackPoint, LOOP, [-16, -0.2], { y: 0.01, tile: 9 }));
    scene.add(strip(dirt(), trackPoint, LOOP, [0, W], { y: 0.02, tile: 9 }));
    const loop = (out) => { const pts = []; for (let s = LOOP[0]; s < LOOP[1] - 2; s += 5) { const p = trackPoint(s, out); pts.push([p.x, p.z]); } return pts; };
    scene.add(railing(loop(-0.1), { closed: true }), railing(loop(W + 0.3), { closed: true, bars: [1, 0.55] }));

    // The verge under both rails, thickest where the home straight is filmed from close by.
    const verge = []; const near = seeded("verge");
    for (let s = LOOP[0]; s < LOOP[1]; s += 0.42) for (const out of [-0.5, W + 0.45]) { const p = trackPoint(s, out + (near() - 0.5) * 0.7); verge.push([p.x, p.z]); }
    scene.add(tufts(verge));

    const lake = new Mesh(new CircleGeometry(1, 48), waterMaterial({ shallow: 0xe08a7a, deep: 0x3a2350, glint: 0xffd9a0, opacity: 0.94, glow: 0.3 }));
    lake.rotation.x = -Math.PI / 2;
    lake.scale.set(52, 15, 1);
    lake.position.set(-28, 0.02, -14);
    scene.add(lake);
    const trees = [];
    for (let i = 0; i < 9; i++) trees.push([-88 + i * 21, -SOUTH - 8 - (i % 3) * 5, 2 + (i % 3) * 0.35]);
    for (let i = 0; i < 6; i++) trees.push([-H - R - W - 6 - (i % 2) * 7, -58 + i * 22, 2.2]);
    trees.push([-84, -6, 1.7], [28, -20, 1.9], [36, -9, 1.6], [-62, 8, 1.5], [H + R + W + 6, -20, 2.2], [H + R + W + 9, 20, 2.4]);
    scene.add(palms(trees));
    scene.add(floodlights([[-80, -SOUTH - 5, 0.3], [-20, -SOUTH - 5, 0], [44, -SOUTH - 5, -0.3], [-H - 40, SOUTH + 2, 2.6]]));
    scene.add(flowerBeds());
    scene.add(this.finishLine(), this.buildStand(crowdShare), this.buildGate());
    this.board = toteBoard();
    this.board.mesh.position.set(18, 0, R - 24);
    scene.add(this.board.mesh);
    scene.add(plate(paving(), 0, SOUTH + 5, 190, 9, 0.03, 4));
  }

  finishLine() {
    const g = new Group();
    const line = new Mesh(new PlaneGeometry(0.5, W), new MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.9 }));
    line.rotation.x = -Math.PI / 2;
    line.position.set(F, 0.035, R + W / 2);
    line.receiveShadow = true;
    const p = new PropBuilder("horse-finish");
    for (const z of [R - 0.6, SOUTH + 0.9]) {
      for (let i = 0; i < 8; i++) p.post(0.11, 0.62, { at: [F, i * 0.62, z], color: i % 2 ? 0xf6efe4 : 0xb3263e, seg: 14 });
      p.torus(0.62, 0.09, { at: [F, 5.6, z], rot: [0, Math.PI / 2, 0], color: PAL.gold, mat: "metal" });
      p.sphere(0.24, { at: [F, 5.6, z], color: PAL.goldLight, mat: "glow", boost: 1.6 });
      p.halo({ at: [F, 5.6, z], color: PAL.goldLight, size: 2.2, alpha: 0.3 });
    }
    const { group, halos } = instanceProp(p.finish(), [{ x: 0, z: 0 }]);
    this.posts = [group, haloCloud(halos)];
    g.add(line, ...this.posts);
    return g;
  }

  buildStand(share) {
    const g = new Group();
    const front = SOUTH + 11;
    const [x0, x1] = [-62, 78];
    const mid = (x0 + x1) / 2;
    const len = x1 - x0;
    const p = new PropBuilder("horse-stand");
    p.grounding = 0;
    const rows = 13;
    for (let i = 0; i < rows; i++) p.box(len, 0.6 + i * 0.62, 1.05, { at: [mid, (0.6 + i * 0.62) / 2, front + i * 1.05], color: i % 2 ? 0x6b5560 : 0x5d4854, mat: "matte", bevel: 0 });
    const top = rows * 0.62 + 0.4;
    const back = front + rows * 1.05;
    p.box(len, 5.6, 0.5, { at: [mid, top + 2.4, back + 0.2], color: 0x4a2c3c, bevel: 0 });
    for (let i = 0; i < 16; i++) p.box(6.6, 2.4, 0.1, { at: [x0 + 5 + (i * (len - 10)) / 15, top + 2.6, back - 0.1], color: 0xffcf8a, grad: 0xff9a5a, mat: "glow", boost: 0.95, bevel: 0 });
    // A long cantilever roof with a lit edge.
    p.box(len + 6, 0.35, 17, { at: [mid, top + 6.1, back - 6.5], rot: [0.07, 0, 0], color: 0xe8dccb, mat: "satin", bevel: 0.1 });
    p.box(len + 6, 0.16, 0.2, { at: [mid, top + 6.52, back - 15], color: 0xffcf8a, mat: "glow", boost: 1.8, bevel: 0 });
    for (let i = 0; i <= 10; i++) {
      const x = x0 + (i * len) / 10;
      p.box(0.3, 7.2, 0.5, { at: [x, top + 2.6, back - 2.4], rot: [-0.16, 0, 0], color: 0xd9c9b4 });
      p.sphere(0.2, { at: [x, top + 5.6, back - 9], color: 0xfff0d0, mat: "glow", boost: 2, seg: 8 });
      p.halo({ at: [x, top + 5.6, back - 9], color: 0xffdca8, size: 3.4, alpha: 0.24 });
    }
    const { group, halos } = instanceProp(p.finish(), [{ x: 0, z: 0 }]);
    g.add(group, haloCloud(halos));
    const sign = signMesh("Mandalay Downs", { height: 3.2, color: PAL.goldLight, boost: 1.3 });
    sign.position.set(6, top + 8.6, back - 14.4);
    sign.rotation.y = Math.PI;
    g.add(sign);
    const spots = [];
    for (let i = 0; i < rows; i++) for (let x = x0 + 1; x < x1; x += 0.92) {
      const n = Math.sin(x * 12.9 + i * 78.2) * 43758.5;
      const roll = n - Math.floor(n);
      if (roll > 0.9 * share) continue;
      spots.push({ x: x + roll * 0.3, y: 0.6 + i * 0.62 - 0.12, z: front + i * 1.05, ry: Math.PI });
    }
    for (let i = 0; i < 90 * share; i++) spots.push({ x: x0 - 6 + ((i * 37.7) % (len + 14)), z: SOUTH + 1.6 + ((i * 13.3) % 5), ry: Math.PI });
    g.add(crowd(spots, this.cheer));
    return g;
  }

  /** Starting gate: a frame that stays, and doors that spring. */
  buildGate() {
    const gate = new Group();
    const p = new PropBuilder("horse-gate");
    const stalls = 8; const wide = 1.45;
    for (let i = 0; i <= stalls; i++) {
      const z = 0.38 + i * wide;
      p.box(3, 0.16, 0.16, { at: [-1.4, 2.7, z], color: 0x1d5c48 });
      p.box(3, 1.5, 0.12, { at: [-1.4, 1.15, z], color: 0x23705a, bevel: 0.03 });
      for (const x of [0.05, -2.85]) p.post(0.07, 2.75, { at: [x, 0, z], color: 0xf0e6d4 });
    }
    p.box(0.5, 0.75, stalls * wide + 0.6, { at: [-0.05, 3.1, 0.38 + (stalls * wide) / 2], color: 0x1d5c48, bevel: 0.06 });
    gate.add(instanceProp(p.finish(), [{ x: 0, z: 0 }]).group);
    for (let i = 0; i < stalls; i++) {
      const tag = new Mesh(new PlaneGeometry(0.6, 0.6), new MeshBasicMaterial({
        map: canvasTexture(`gate:${i + 1}`, 96, 96, (g, w) => {
          const s = getJockeySilks(i + 1);
          g.fillStyle = s.cloth; g.beginPath(); g.roundRect(4, 4, w - 8, w - 8, 14); g.fill();
          g.fillStyle = s.ink; g.font = `800 62px ${FONT_UI}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(i + 1), w / 2, w / 2 + 3);
        }), transparent: true,
      }));
      tag.position.set(0.22, 3.1, 1.1 + i * wide);
      tag.rotation.y = Math.PI / 2;
      gate.add(tag);
    }
    const doors = new InstancedMesh(new BoxGeometry(0.05, 1.5, wide / 2 - 0.08).translate(0, 0, wide / 4 - 0.04), new MeshStandardMaterial({ color: 0xf0e6d4, roughness: 0.5 }), stalls * 2);
    doors.castShadow = true;
    doors.frustumCulled = false;
    this.setDoors = (open) => {
      const m = new Matrix4(); const flip = new Matrix4();
      for (let i = 0; i < stalls; i++) for (const side of [0, 1]) {
        m.makeRotationY(side ? Math.PI - open * 1.9 : open * 1.9);
        m.setPosition(0.08, 1.35, 0.42 + i * wide + (side ? wide - 0.08 : 0));
        doors.setMatrixAt(i * 2 + side, side ? m.multiply(flip.makeScale(1, 1, 1)) : m);
      }
      doors.instanceMatrix.needsUpdate = true;
    };
    this.setDoors(0);
    gate.add(doors);
    // Built facing +x with stalls towards +z; the race starts up the far side the other way.
    gate.rotation.y = Math.PI;
    gate.position.set(TRACK.startX - 1.75, 0, -R);
    this.gate = gate;
    return gate;
  }

  /** Put a new field on the track. `entries` are horses in card order. */
  setField(entries) {
    this.runners.forEach((r) => r.model.dispose());
    this.runners = entries.map((horse, i) => {
      const model = new HorseModel({ coat: horse.spriteId, seat: "race", silks: getJockeySilks(horse.number), number: horse.number });
      this.scene.add(model.group);
      return { horse, model, phase: i * 0.37, feet: new Set(), lead: "R", s: 0 };
    });
    this.parade();
  }

  parade() {
    this.shot = "parade";
    this.plan = null;
    this.focused = -1;
    this.winner = null;
    this.snap = true;
    this.runners.forEach((r, i) => { r.s = STRETCH_AT + H + 14 - i * 5.2; r.model.group.visible = true; });
  }

  /** Look at one horse during the parade, or -1 for the whole string. */
  focus(index) { this.focused = index; }

  loadGate(plan) {
    this.plan = plan;
    this.shot = "gate";
    this.snap = true;
    this.setDoors(0);
    this.clock = -9;
    this.runners.forEach((r) => { r.phase = r.phase % 1; });
  }

  /** Race time in seconds; negative while the horses wait in the gate. */
  setClock(t) { this.clock = t; }

  showWinner(index) {
    this.shot = "winner";
    this.winner = index;
    this.snap = true;
    this.shotAt = this.time;
    this.runners.forEach((r, i) => { r.model.group.visible = i === index; });
  }

  setBoard(draw) { this.board.draw(draw); }

  frame(dt) {
    this.time += dt;
    this.dust.tick(dt);
    if (this.shot === "parade") this.frameParade(dt);
    else if (this.shot === "winner") this.frameWinner(dt);
    else this.frameRace(dt);
    this.runners.forEach((r, i) => this.shade.lay(i, r.model.group));
    this.stage.camera.position.copy(this.eye);
    this.stage.camera.lookAt(this.aim);
  }

  stand(r, s, out, gait, options, dt) {
    const p = trackPoint(s, out);
    r.model.group.position.set(p.x, 0.02, p.z);
    r.model.group.rotation.y = -p.heading;
    r.model.move(gait, r.phase, options, dt);
    return p;
  }

  frameParade(dt) {
    this.cheer.value = 0.12;
    const n = this.runners.length;
    this.runners.forEach((r, i) => {
      r.s += 1.55 * dt;
      if (r.s > STRETCH_AT + 2 * H - 20) r.s -= Math.max(150, n * 5.2 + 40);
      r.phase += (1.55 * dt) / 1.75;
      this.stand(r, r.s, 6 + (i % 2) * 0.3, "walk", { look: Math.sin(this.time * 0.5 + i) * 4 });
    });
    if (!n) return;
    const wide = this.stage.width > 640;
    const target = this.focused >= 0 ? this.runners[this.focused] : null;
    const p = target?.model.group.position ?? this.runners[Math.floor(n / 2)].model.group.position;
    const sway = Math.sin(this.time * 0.11);
    if (target) this.glide([p.x + 4.6, 1.75, p.z - 5.6], [p.x + 0.25, 1.36, p.z], dt, 2.2, wide ? 30 : 36);
    else if (wide) this.glide([p.x + 10 + sway * 6, 2.2, p.z - 10.5], [p.x + 0.5 + sway * 2, 1.5, p.z + 1.5], dt, 1.2, 34);
    // On a phone the picture is a low strip with the race's name across its top, so one horse fills it.
    else {
      const low = this.stage.width > this.stage.height * 1.9;
      this.glide([p.x + 6.2 + sway * 2, 1.9, p.z - 6.6], [p.x + (low ? 0.3 : -1.4) + sway * 0.5, low ? 1.72 : 1.5, p.z], dt, 1.6, low ? 27 : 40);
    }
    shadeAround(this.sun, p.x, p.z, 16, this.stage.tier.shadows);
  }

  frameWinner(dt) {
    const r = this.runners[this.winner];
    this.cheer.value = 0.7;
    r.phase += dt / 4;
    const spot = { x: 30, z: SOUTH - 2.5 };
    r.model.group.position.set(spot.x, 0.02, spot.z);
    r.model.group.rotation.y = 0.32;
    r.model.move("stand", r.phase, { look: Math.sin(this.time * 0.7) * 5 });
    const a = -0.5 + Math.sin((this.time - this.shotAt) * 0.16) * 0.4;
    this.glide([spot.x + Math.sin(a) * -7.4, 1.8, spot.z - Math.cos(a) * 7.4], [spot.x + 0.1, 1.45, spot.z], dt, 3, this.stage.width > 640 ? 30 : 40);
    shadeAround(this.sun, spot.x, spot.z, 12, this.stage.tier.shadows);
  }

  frameRace(dt) {
    const t = this.clock;
    const state = this.plan.at(Math.max(0, t));
    this.setDoors(ease(t / 0.16 + 0.1));
    this.runners.forEach((r, i) => {
      const { s, lane, speed } = state[i];
      if (t <= 0.02) {
        r.phase += dt / 5;
        const p = trackPoint(0, lane);
        r.model.group.position.set(p.x + 1.7, 0.02, p.z);
        r.model.group.rotation.y = Math.PI;
        r.model.move("stand", r.phase, { look: Math.sin(this.time * 1.3 + i * 2) * 6 });
        r.s = -1.7;
        return;
      }
      const moved = s - lerp(1.7, NOSE, ease(t)) - r.s;
      r.s += moved;
      r.phase += Math.max(0, moved) / lerp(3.6, STRIDE, ease(speed / 15));
      const p = this.stand(r, r.s, lane, "gallop", { lead: s > TURN_AT - 20 && s < STRETCH_AT ? "L" : "R" }, dt);
      const down = feetDown("gallop", r.phase, "R");
      for (const foot of down) if (!r.feet.has(foot) && speed > 4) {
        const back = foot.endsWith("H") ? -0.7 : 0.4;
        this.dust.puff(p.x + Math.cos(p.heading) * back, 0.04, p.z + Math.sin(p.heading) * back, 0.7 + (i % 3) * 0.2);
      }
      r.feet = new Set(down);
    });
    this.direct(t, state, dt);
  }

  /** The broadcast: cut from camera to camera as the race moves round. */
  direct(t, state, dt) {
    const order = state.map((r) => r.s).sort((a, b) => b - a);
    const lead = order[0];
    const pack = order.slice(0, Math.min(4, order.length)).reduce((a, b) => a + b, 0) / Math.min(4, order.length);
    const wide = this.stage.width > 640;
    const toGo = RACE_LENGTH - lead;
    const shot = t < 1.5 ? "gate" : pack < TURN_AT - 14 ? "back" : pack < STRETCH_AT - 34 ? "turn" : toGo > 118 ? "headon" : toGo > 9 ? "drive" : t < this.plan.winTime + 1.1 ? "wire" : "out";
    if (shot !== this.shot) { this.shot = shot; this.snap = true; }
    const lane = state.reduce((sum, r) => sum + r.lane, 0) / state.length;
    const p = trackPoint(pack, lane);
    this.cheer.value = lerp(0.1, 1, ease((lead - STRETCH_AT + 40) / 90));
    if (shot === "gate") {
      const q = ease((t + 2.4) / 4);
      this.glide([TRACK.startX - 12 - q * 5, 1.3 + q * 0.6, -R + 1 + q * 1.5], [TRACK.startX - lead * 0.4, 1.5, -R - 5.4], dt, 20, wide ? 40 : 58);
    } else if (shot === "back") {
      this.glide([p.x - 6.5, 3.9, -R + 11.5], [p.x + 0.2, 1.1, p.z], dt, 9, wide ? 30 : 46);
    } else if (shot === "turn") {
      const a = p.heading - Math.PI;
      const inside = R - 21;
      this.glide([-H - Math.sin(a + 0.22) * inside, 5.4, -Math.cos(a + 0.22) * inside], [p.x, 1.2, p.z], dt, 6, wide ? 25 : 38);
    } else if (shot === "headon") {
      const far = trackPoint(lead - 3, lane);
      const reach = Math.hypot(F + 16 - far.x, R + 3.4 - far.z);
      this.glide([F + 16, 3.4, R + 3.4], [far.x, 1.5, far.z], dt, 9, (360 / Math.PI) * Math.atan((wide ? 3.4 : 5.6) / reach));
    } else if (shot === "drive") {
      this.glide([p.x + 6, 1.7, R + 15], [p.x + 0.8, 1.6, p.z], dt, 9, wide ? 38 : 56);
    } else if (shot === "wire") {
      this.glide([F + 1.4, 1.8, R + 15], [F - 0.6, 1.6, R + 3], dt, 12, wide ? 38 : 54);
    } else {
      const first = trackPoint(lead - 1, lane);
      this.glide([first.x + 9, 2.1, first.z + 8.5], [first.x + 0.4, 1.5, first.z], dt, 6, wide ? 30 : 42);
    }
    shadeAround(this.sun, p.x, p.z, 17, this.stage.tier.shadows);
  }

  /** Move the camera towards a place, or jump there on a cut. */
  glide(eye, aim, dt, rate, fov) {
    const k = this.snap ? 1 : 1 - Math.exp(-dt * rate);
    this.snap = false;
    this.eye.lerp(new Vector3(...eye), k);
    this.aim.lerp(new Vector3(...aim), k);
    const { camera } = this.stage;
    const next = lerp(camera.fov, fov, k);
    if (Math.abs(next - camera.fov) > 0.02) { camera.fov = next; camera.updateProjectionMatrix(); }
  }

  /**
   * The judges' view across the line, everyone where they were as the winner's nose got there.
   * It is taken from whichever side of the track has fewer horses standing in front of the winner.
   */
  photo(plan) {
    const saved = { shot: this.shot, clock: this.clock };
    this.clock = plan.winTime;
    this.frameRace(0);
    const { camera } = this.stage;
    const field = plan.at(plan.winTime);
    const first = field.reduce((best, r) => (r.s > best.s ? r : best));
    const beside = field.filter((r) => r !== first && first.s - r.s < 2.6);
    const inside = beside.filter((r) => r.lane < first.lane).length < beside.filter((r) => r.lane > first.lane).length;
    camera.fov = 13;
    camera.position.set(F - 1.5, 3.6, R + first.lane + (inside ? -19 : 19));
    camera.lookAt(F - 1.5, 1.3, R + first.lane);
    camera.aspect = 2.2;
    camera.updateProjectionMatrix();
    this.posts.forEach((post) => { post.visible = false; });
    this.stage.renderer.render(this.scene, camera);
    this.posts.forEach((post) => { post.visible = true; });
    const canvas = document.createElement("canvas");
    canvas.width = 880; canvas.height = 400;
    const g = canvas.getContext("2d");
    g.drawImage(this.stage.canvas, 0, 0, 880, 400);
    // The wire, where the winner's nose meets it.
    const wire = ((new Vector3(F, 1.4, R + first.lane).project(camera).x + 1) / 2) * 880;
    g.fillStyle = "rgba(255,240,205,0.9)";
    g.fillRect(wire - 1, 0, 2, 400);
    this.clock = saved.clock;
    this.snap = true;
    this.stage.resize();
    return canvas;
  }

  dispose() {
    this.runners.forEach((r) => r.model.dispose());
    clearScene(this.scene);
    this.stage.destroy();
  }
}

/** The soft dark under each horse, which holds it to the ground when the sun's own shadow is faint or switched off. */
function hoofShade() {
  const soft = canvasTexture("horse:shade", 128, 64, (g) => {
    g.scale(2, 1);
    const fade = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    fade.addColorStop(0, "rgba(28,12,18,0.72)"); fade.addColorStop(0.5, "rgba(28,12,18,0.4)"); fade.addColorStop(1, "rgba(28,12,18,0)");
    g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
  });
  const mesh = new InstancedMesh(new PlaneGeometry(3.1, 1.25).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 12);
  mesh.frustumCulled = false;
  const m = new Matrix4();
  for (let i = 0; i < 12; i++) mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
  mesh.lay = (i, horse) => {
    if (horse.visible) m.makeRotationY(horse.rotation.y).setPosition(horse.position.x, 0.04, horse.position.z); else m.makeScale(0, 0, 0);
    mesh.setMatrixAt(i, m);
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

function flowerBeds() {
  const p = new PropBuilder("horse-flowers");
  p.grounding = 0;
  for (let i = 0; i < 26; i++) {
    const x = F - 34 + i * 2.2;
    // Clipped mounds, darker at the foot, with the blooms standing out of the leaves on every side.
    for (let k = 0; k < 7; k++) { const r = 0.42 + p.rand() * 0.24; p.sphere(r, { at: [x - 1 + k * 0.33, 0.12 + p.rand() * 0.16, R - 5 + (p.rand() - 0.5) * 0.8], scale: [1.1, 0.8, 1], color: k % 2 ? PAL.leafDark : 0x3f6a38, mat: "matte", seg: 7 }); }
    for (let k = 0; k < 22; k++) {
      const [a, up] = [p.rand() * Math.PI * 2, p.rand()]; const reach = Math.sqrt(1 - up * up);
      p.sphere(0.06 + p.rand() * 0.06, { at: [x + Math.cos(a) * reach * 1.25, 0.16 + up * 0.52, R - 5 + Math.sin(a) * reach * 0.82], color: [PAL.rose, PAL.goldLight, PAL.coral, 0xf6e6ee][(i + (k % 2)) % 4], mat: "matte", seg: 5 });
    }
  }
  return instanceProp(p.finish(), [{ x: 0, z: 0 }]).group;
}

/** The tote board in the infield, painted from whatever the race is showing. */
function toteBoard() {
  const mesh = new Group();
  const p = new PropBuilder("horse-tote");
  p.box(27, 9.6, 0.8, { at: [0, 7.2, -0.5], color: 0x1c1326, mat: "satin", bevel: 0.2 });
  p.box(27.4, 0.22, 0.9, { at: [0, 12, -0.45], color: PAL.goldLight, mat: "glow", boost: 1.5, bevel: 0 });
  for (const x of [-10, 10]) p.box(0.8, 3, 0.7, { at: [x, 1.5, -0.5], color: 0x3a2a44 });
  mesh.add(instanceProp(p.finish(), [{ x: 0, z: 0 }]).group);
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 352;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const face = new Mesh(new PlaneGeometry(26, 8.94), new MeshBasicMaterial({ map: texture }));
  face.position.set(0, 7.1, -0.08);
  mesh.add(face);
  return {
    mesh,
    draw(paint) {
      const g = canvas.getContext("2d");
      g.fillStyle = "#160e20"; g.fillRect(0, 0, 1024, 352);
      paint(g, 1024, 352, { display: FONT_DISPLAY, ui: FONT_UI, css });
      texture.needsUpdate = true;
    },
  };
}
