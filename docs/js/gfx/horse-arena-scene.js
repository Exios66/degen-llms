/** The show ring in 3D: a dressage arena or a jumping course under the lights. */
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from "../../vendor/three.bundle.js";
import { COURSE, fencePoint } from "../arena-plan.js";
import { ARENA_DRESS } from "../horse-sprites.js";
import { clearScene, crowd, Dust, eveningScene, floodlights, footing, palms, paving, plate, railing, shadeAround, turf } from "./horse-grounds.js";
import { HorseModel } from "./horse-mesh.js";
import { feetDown, GAITS } from "./horse-rig.js";
import { FONT_DISPLAY, haloCloud, instanceProp, loadKitFonts, PAL, PropBuilder, signMesh } from "./kit.js";
import { Stage } from "./stage.js";

const ease = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const RAIL_COLORS = [0xb3263e, 0x2458a8, 0x1f7a6c, 0xe2ac4a, 0x6b3a8f, 0xe8722c];
const SPEED = { extended: 4.6, halfpass: 2.8, passage: 1.5, canter: 4.4, walk: 1.7, trot: 3 };

export async function createArenaStage(parent, kind) {
  await loadKitFonts();
  return new ArenaStage(parent, kind);
}

class ArenaStage {
  constructor(parent, kind) {
    this.kind = kind;
    this.stage = new Stage(parent, { fov: 30 });
    this.stage.canvas.tabIndex = -1;
    this.stage.canvas.setAttribute("aria-hidden", "true");
    const { scene, sun } = eveningScene();
    this.scene = scene;
    this.sun = sun;
    this.cheer = { value: 0.1 };
    this.time = 0;
    this.riders = [];
    this.dust = new Dust(0xcdb492, 120);
    scene.add(this.dust.mesh);
    this.half = kind === "dressage" ? [30, 10] : [36, 21];
    this.build();
    this.stage.setScene(scene, "outdoor");
    this.eye = new Vector3(0, 3, 24);
    this.aim = new Vector3();
    this.mode = "idle";
    this.stage.onFrame((dt) => this.frame(dt));
    this.stage.start();
  }

  build() {
    const { scene } = this;
    const [hx, hz] = this.half;
    const share = Math.max(0.6, this.stage.tier.crowd);
    scene.add(plate(turf(), 0, 0, 1100, 1100, -0.05, 26));
    scene.add(plate(paving(), 0, 0, hx * 2 + 26, hz * 2 + 22, -0.01, 4));
    scene.add(plate(footing(), 0, 0, hx * 2, hz * 2, 0.02, 7));
    const corners = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]];
    for (let i = 0; i < 4; i++) scene.add(railing([corners[i], corners[i + 1]], this.kind === "dressage" ? { height: 0.42, every: 4 } : { height: 1.15, every: 3, bars: [1, 0.55] }));
    scene.add(palms([[-hx - 9, -hz - 7, 2], [-hx + 14, -hz - 21, 2.4], [hx - 10, -hz - 22, 2.2], [hx + 10, -hz - 8, 2.1], [hx + 11, hz + 4, 1.9], [-hx - 11, hz + 3, 1.8]]));
    scene.add(floodlights([[-hx - 4, -hz - 5, 0.5], [hx + 4, -hz - 5, -0.5]], 12));
    scene.add(this.buildStand(share));
    if (this.kind === "dressage") scene.add(this.buildLetters());
    else this.buildFences();
  }

  /** Raked seats along the far side under a striped canopy. */
  buildStand(share) {
    const g = new Group();
    const [hx, hz] = this.half;
    const p = new PropBuilder(`arena-stand-${this.kind}`);
    p.grounding = 0;
    const len = hx * 1.7; const rows = 7; const front = -hz - 6.5;
    for (let i = 0; i < rows; i++) p.box(len, 0.5 + i * 0.5, 1, { at: [0, (0.5 + i * 0.5) / 2, front - i], color: i % 2 ? 0x6b5560 : 0x5d4854, mat: "matte", bevel: 0 });
    const bays = Math.round(len / 3);
    for (let i = 0; i < bays; i++) p.box(len / bays, 0.12, 7.4, { at: [-len / 2 + ((i + 0.5) * len) / bays, 7.6, front - 3.4], rot: [0.16, 0, 0], color: i % 2 ? 0xf3e8d6 : 0x9c3a48, mat: "fabric", bevel: 0 });
    p.box(len, 0.12, 0.14, { at: [0, 7, front + 0.3], color: 0xffcf8a, mat: "glow", boost: 1.8, bevel: 0 });
    for (let i = 0; i <= 6; i++) {
      const x = -len / 2 + (i * len) / 6;
      p.post(0.09, 7, { at: [x, 0, front + 0.4], color: 0xf0e6d4 });
      p.sphere(0.18, { at: [x, 6.6, front - 0.4], color: 0xfff0d0, mat: "glow", boost: 2, seg: 8 });
      p.halo({ at: [x, 6.6, front - 0.4], color: 0xffdca8, size: 3, alpha: 0.26 });
    }
    const { group, halos } = instanceProp(p.finish(), [{ x: 0, z: 0 }]);
    g.add(group, haloCloud(halos));
    const spots = [];
    for (let i = 0; i < rows; i++) for (let x = -len / 2 + 0.6; x < len / 2 - 0.4; x += 0.8) {
      const n = Math.sin(x * 12.9 + i * 78.2) * 43758.5;
      const roll = n - Math.floor(n);
      if (roll < 0.94 * share) spots.push({ x: x + roll * 0.2, y: 0.4 + i * 0.5, z: front - i + 0.1 });
    }
    g.add(crowd(spots, this.cheer));
    const sign = signMesh(this.kind === "dressage" ? "Mandalay Grand Arena" : "Mandalay Grand Prix", { height: 1.5, color: PAL.goldLight, boost: 1.3 });
    sign.position.set(0, 8.3, front + 0.4);
    g.add(sign);
    return g;
  }

  /** Letter markers and the five judges in their boxes. */
  buildLetters() {
    const g = new Group();
    const [hx, hz] = this.half;
    const p = new PropBuilder("arena-letters");
    const mark = (letter, x, z, ry) => p.group({ at: [x, 0, z], rot: [0, ry, 0] }, () => {
      p.block(0.55, 0.8, 0.5, { at: [0, 0, 0], color: 0xf6efe4 });
      p.picture(0.42, 0.42, { key: `letter-${letter}`, at: [0, 0.46, 0.26], res: 96, lit: true, draw: (c, w) => { c.fillStyle = "#f6efe4"; c.fillRect(0, 0, w, w); c.fillStyle = "#2d1b3d"; c.font = `72px ${FONT_DISPLAY}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(letter, w / 2, w / 2 + 4); } });
      for (let i = 0; i < 9; i++) p.sphere(0.1, { at: [-0.24 + (i % 3) * 0.24, 0.86 + (i % 2) * 0.05, -0.16 + Math.floor(i / 3) * 0.16], color: [PAL.rose, PAL.goldLight, PAL.coral][i % 3], mat: "matte", seg: 6 });
    });
    [["K", -24], ["E", 0], ["H", 24]].forEach(([l, x]) => mark(l, x, -hz - 0.9, 0));
    [["F", -24], ["B", 0], ["M", 24]].forEach(([l, x]) => mark(l, x, hz + 0.9, Math.PI));
    mark("C", hx + 0.9, 0, -Math.PI / 2);
    const box = (x, z, ry) => p.group({ at: [x, 0, z], rot: [0, ry, 0] }, () => {
      p.block(2.6, 0.5, 2, { at: [0, 0, 0], color: 0x3a2a44 });
      p.block(2.2, 0.76, 0.5, { at: [0, 0.5, 0.7], color: 0xf3e8d6 });
      for (const [px, pz] of [[-1.2, 0.9], [1.2, 0.9], [-1.2, -0.9], [1.2, -0.9]]) p.post(0.05, 2.7, { at: [px, 0.5, pz], color: 0xf0e6d4 });
      p.box(2.9, 0.14, 2.4, { at: [0, 3.2, 0], color: 0x9c3a48, mat: "fabric" });
      p.sphere(0.1, { at: [0, 3, 0], color: 0xfff0d0, mat: "glow", boost: 2, seg: 8 });
      p.halo({ at: [0, 3, 0], color: 0xffdca8, size: 2, alpha: 0.3 });
    });
    const boxes = [[hx + 4.4, 0, -Math.PI / 2], [hx + 4.4, -7, -Math.PI / 2], [hx + 4.4, 7, -Math.PI / 2], [6, -hz - 3.6, 0]];
    boxes.forEach(([x, z, ry]) => box(x, z, ry));
    const { group, halos } = instanceProp(p.finish(), [{ x: 0, z: 0 }]);
    g.add(group, haloCloud(halos), crowd(boxes.flatMap(([x, z, ry]) => [-0.5, 0.5].map((d) => ({ x: x + Math.cos(ry) * d, y: 0.4, z: z - Math.sin(ry) * d, ry }))), { value: 0 }));
    return g;
  }

  buildFences() {
    const wide = 3.6;
    this.fences = COURSE.map(([x, z, turn, kind], i) => {
      const color = RAIL_COLORS[i % RAIL_COLORS.length];
      const p = new PropBuilder(`arena-fence-${i}`);
      for (const side of [-1, 1]) {
        const edge = side * (wide / 2 + 0.15);
        for (const depth of kind === "oxer" || kind === "triple" ? [-0.55, 0.55] : [0]) {
          p.box(0.12, 1.75, 0.12, { at: [depth, 0.88, edge], color: 0xf6efe4, bevel: 0.02 });
          p.box(0.1, 1.4, 0.1, { at: [depth, 0.7, edge + side * 0.85], color: 0xf6efe4, bevel: 0.02 });
          for (let k = 0; k < 4; k++) p.box(0.07, 0.1, 0.9, { at: [depth, 0.25 + k * 0.33, edge + side * 0.42], color: k % 2 ? 0xf6efe4 : color, bevel: 0 });
        }
        p.sphere(0.42, { at: [0, 0.3, edge + side * 0.5], scale: [1, 0.8, 1], color: PAL.leaf, mat: "matte", seg: 8 });
        for (let k = 0; k < 6; k++) p.sphere(0.09, { at: [Math.cos(k) * 0.3, 0.55 + (k % 2) * 0.08, edge + side * 0.5 + Math.sin(k) * 0.3], color: [PAL.rose, PAL.goldLight][k % 2], mat: "matte", seg: 6 });
      }
      const rail = (depth, y) => striped(p, [depth, y, 0], wide, color);
      if (kind === "wall") {
        for (let k = 0; k < 3; k++) for (let c = 0; c < 6; c++) p.box(0.36, 0.34, wide / 6 - 0.03, { at: [0, 0.18 + k * 0.35, -wide / 2 + (c + 0.5) * (wide / 6)], color: (k + c) % 2 ? 0xb0634a : 0x9a5240, bevel: 0.03 });
      } else if (kind === "liverpool") {
        p.box(1.8, 0.06, wide, { at: [0, 0.05, 0], color: 0x2f8fb0, mat: "gloss", bevel: 0 });
        rail(0, 0.6);
      } else if (kind === "planks") {
        for (let k = 0; k < 2; k++) p.box(0.05, 0.26, wide, { at: [0, 0.4 + k * 0.42, 0], color: k ? 0xf6efe4 : color, bevel: 0.01 });
      } else for (let k = 0; k < 2; k++) rail(0, 0.38 + k * 0.4);
      if (kind === "oxer") { rail(-0.55, 1.1); }
      if (kind === "triple") { rail(-0.9, 0.6); }
      const holder = new Group();
      holder.position.set(x, 0.02, z);
      holder.rotation.y = (-turn * Math.PI) / 180;
      holder.add(instanceProp(p.finish(), [{ x: 0, z: 0 }]).group);
      const top = new PropBuilder(`arena-rail-${i}`);
      top.grounding = 0;
      striped(top, [0, 0, 0], wide, color);
      const pole = instanceProp(top.finish(), [{ x: 0, z: 0 }]).group;
      const rest = [kind === "oxer" ? 0.55 : 0, kind === "wall" ? 1.18 : 1.3];
      pole.position.set(rest[0], rest[1], 0);
      holder.add(pole);
      const plaque = new Mesh(new CylinderGeometry(0.32, 0.32, 0.06, 24), new MeshStandardMaterial({ color: 0xf6efe4, roughness: 0.6 }));
      plaque.position.set(-1.2, 0.34, wide / 2 + 0.9);
      plaque.rotation.z = Math.PI / 2;
      holder.add(plaque);
      const number = signMesh(String(i + 1), { height: 0.52, color: 0x2d1b3d, boost: 1, style: "ui" });
      number.position.set(-1.24, 0.34, wide / 2 + 0.9);
      number.rotation.y = -Math.PI / 2;
      const back = number.clone();
      back.position.x = -1.16;
      back.rotation.y = Math.PI / 2;
      holder.add(number, back);
      this.scene.add(holder);
      return { holder, set: (t) => {
        // The rail is clipped off its cups, drops, and rolls to a stop.
        const fall = Math.min(1, t / 0.5);
        const roll = Math.max(0, Math.min(1, (t - 0.5) / 0.8));
        pole.position.set(rest[0] + fall * 0.5 + (1 - (1 - roll) ** 2) * 0.7, rest[1] + (0.07 - rest[1]) * fall * fall + Math.sin(Math.min(1, Math.max(0, (t - 0.5) / 0.25)) * Math.PI) * 0.12, 0);
        pole.rotation.x = Math.sin(fall * Math.PI) * 0.16;
        pole.rotation.y = fall * 0.16;
      } };
    });
  }

  setCard(card) {
    this.riders.forEach((r) => r.model.dispose());
    const seat = this.kind === "dressage" ? "dressage" : "jump";
    this.riders = card.entries.map((entry, i) => {
      const model = new HorseModel({ coat: entry.spriteId, seat, silks: ARENA_DRESS[seat], number: entry.number });
      this.scene.add(model.group);
      return { entry, model, phase: i * 0.3, feet: new Set() };
    });
    this.idle();
  }

  idle() { this.mode = "idle"; this.focused = -1; this.snap = true; this.cheer.value = 0.1; this.fences?.forEach((f) => f.set(0)); }
  focus(index) { this.focused = index; }

  /** Show one clip at `u` from 0 to 1. */
  play(clip, u) {
    if (this.clip !== clip) {
      this.clip = clip;
      this.mode = "clip";
      this.snap = true;
      this.ran = 0;
      this.fences?.forEach((f, i) => f.set(clip.down.includes(i) ? 9 : 0));
    }
    this.u = u;
  }

  showWinner(index) { this.mode = "winner"; this.winner = index; this.snap = true; this.since = this.time; this.cheer.value = 0.8; this.clip = null; }

  frame(dt) {
    this.time += dt;
    this.dust.tick(dt);
    if (this.riders.length) {
      this.riders.forEach((r, i) => { r.model.group.visible = this.mode === "idle" || (this.mode === "winner" ? i === this.winner : r.entry === this.clip.entry); });
      if (this.mode === "idle") this.frameIdle(dt);
      else if (this.mode === "winner") this.frameWinner(dt);
      else if (this.kind === "dressage") this.frameTest(dt);
      else this.frameFence(dt);
    }
    this.stage.camera.position.copy(this.eye);
    this.stage.camera.lookAt(this.aim);
  }

  put(r, x, z, heading, y = 0.02) { r.model.group.position.set(x, y, z); r.model.group.rotation.y = -heading; }

  /** Warming up: the class walks a large circle. */
  frameIdle(dt) {
    const n = this.riders.length;
    const jumping = this.kind === "jumping";
    const [cx, cz] = jumping ? [0, 18.6] : [0, 0];
    this.riders.forEach((r, i) => {
      r.phase += dt / 1.1;
      if (jumping) {
        // Along the front of the ring, clear of the fences, and round again.
        const x = ((this.time * 1.55 + i * 4.6) % 60) - 30;
        this.put(r, x, cz + (i % 2) * 0.5, 0);
      } else {
        const a = this.time * 0.16 + (i / n) * Math.PI * 2;
        this.put(r, Math.cos(a) * 12, Math.sin(a) * 6.5, Math.atan2(Math.cos(a) * 6.5, -Math.sin(a) * 12));
      }
      r.model.move("walk", r.phase, { look: 5 }, dt);
    });
    this.fences?.forEach((f) => { f.holder.visible = true; });
    const wide = this.stage.width > 640;
    const target = this.riders[this.focused]?.model.group.position;
    if (target) this.glide([target.x + 2.4, 1.8, target.z + 6.6], [target.x, 1.4, target.z], dt, 2.4, wide ? 30 : 38);
    else if (jumping) {
      const x = this.riders[Math.floor(n / 2)].model.group.position.x;
      this.glide([x + 7, 2.3, cz + 9], [x + 0.5, 1.5, cz - 1], dt, 1.4, wide ? 36 : 52);
    } else this.glide([Math.sin(this.time * 0.1) * 5, 3.1, 19], [0, 1.6, -1], dt, 1.4, wide ? 34 : 50);
    shadeAround(this.sun, jumping ? this.aim.x : cx, cz, 17, this.stage.tier.shadows);
  }

  frameWinner(dt) {
    const r = this.riders[this.winner];
    r.phase += dt / 4;
    const [x, z] = this.kind === "dressage" ? [0, 2] : [-3, 18.4];
    this.put(r, x, z, 0.35);
    r.model.move("stand", r.phase, { look: Math.sin(this.time * 0.7) * 5 }, dt);
    const a = Math.sin((this.time - this.since) * 0.18) * 0.45 - 0.2;
    this.glide([x + Math.sin(a) * 7.6, 1.9, z + Math.cos(a) * 7.6], [x + 0.1, 1.55, z], dt, 3, this.stage.width > 640 ? 30 : 40);
    shadeAround(this.sun, x, z, 12, this.stage.tier.shadows);
  }

  frameTest(dt) {
    const { clip, u } = this;
    const r = this.riders.find((e) => e.entry === clip.entry);
    const t = u * clip.seconds;
    const spot = {
      extended: [-6, 3, 0.12], halfpass: [-3, -4, 0], passage: [10, 5, Math.PI], piaffe: [4, 0, 0.5], canter: [-7, 4, -0.16],
      pirouette: [8, 1, 0], halt: [14, 0, 0], walk: [-2, 5, 0.1],
    }[clip.gait];
    let gait = clip.gait; let heading = spot[2]; let go = (SPEED[gait] ?? 0) * t; let side = 0; let lead = "R";
    if (gait === "halt") { const moving = Math.min(t, 1.1); go = 3 * (moving - (moving * moving) / 2.2) - 1.6; gait = t < 1.05 ? "trot" : "stand"; }
    if (gait === "halfpass") side = t * 1.7;
    if (gait === "pirouette") heading += t * 2;
    if (gait === "canter") lead = Math.floor(r.phase / 2) % 2 ? "L" : "R";
    const spec = GAITS[gait];
    r.phase += dt / (spec.period || 1);
    const x = spot[0] + Math.cos(heading) * go; const z = spot[1] + Math.sin(heading) * go + side;
    this.put(r, x, z, heading);
    r.model.move(gait, r.phase, { lead }, dt);
    this.kick(r, gait, x, z, heading, lead);
    this.cheer.value = 0.05;
    const wide = this.stage.width > 640;
    const close = gait === "piaffe" || gait === "pirouette" || clip.gait === "halt";
    const angle = { extended: 0.5, halfpass: 0.1, passage: -0.5, piaffe: 0.35, canter: 0.25, pirouette: 0, halt: 0.95, walk: 0.3 }[clip.gait] + (u - 0.5) * 0.18;
    const reach = close ? 7.4 : 9;
    this.glide([x + Math.sin(angle) * reach, 1.9, z + Math.cos(angle) * reach], [x + (wide ? 0.6 : 0.1), 1.5, z], dt, 14, wide ? 29 : 40);
    shadeAround(this.sun, x, z, 12, this.stage.tier.shadows);
  }

  frameFence(dt) {
    const { clip, u } = this;
    const r = this.riders.find((e) => e.entry === clip.entry);
    const t = u * clip.seconds;
    const pace = clip.round === 2 ? 7.2 : 6.2;
    let s = -7.4 + t * pace;
    let gait = "canter"; let y = 0; let jump = null; let look = 0;
    if (clip.outcome === "refusal") {
      const stop = 1.25;
      s = t < stop ? -7.6 + (t - (t * t) / (2 * stop)) * 8.6 : -2.22 - ease((t - stop) / 1.4) * 0.5;
      if (t > stop - 0.25) { gait = "stand"; look = 16 * ease((t - stop + 0.25) / 0.3); }
    } else {
      const span = 2.7;
      if (Math.abs(s) < span) { jump = (s + span) / (span * 2); y = 1.02 * Math.sin(jump * Math.PI) ** 1.25; }
    }
    if (clip.outcome === "down") this.fences[clip.fence].set(Math.max(0, (s - 0.4) / pace));
    const p = fencePoint(clip.fence, s);
    r.phase += dt / (gait === "canter" ? 0.56 : 3);
    this.put(r, p.x, p.z, p.heading, 0.02 + y);
    r.model.move(gait, r.phase, { jump, look }, dt);
    if (jump == null) this.kick(r, gait, p.x, p.z, p.heading, "R");
    this.cheer.value = clip.outcome === "clear" ? 0.25 + 0.5 * ease((s - 2) / 3) : 0.1;
    const wide = this.stage.width > 640;
    // Stand on whichever side of the fence looks back towards the crowd.
    const side = Math.cos(p.heading) >= -0.2 ? 1 : -1;
    const [nx, nz] = [-Math.sin(p.heading) * side, Math.cos(p.heading) * side];
    const f = fencePoint(clip.fence, 1.2 + s * 0.42);
    const lead = fencePoint(clip.fence, 3.4 + s * 0.15);
    this.glide([lead.x + nx * 9.6, 1.75, lead.z + nz * 9.6], [f.x, 1.55, f.z], dt, 16, wide ? 34 : 50);
    // Fences standing between the camera and the horse step out of the shot.
    const [ex, ez] = [this.eye.x, this.eye.z];
    const [dx, dz] = [p.x - ex, p.z - ez];
    this.fences.forEach((fence, i) => {
      const { x, z } = fence.holder.position;
      const along = Math.max(0, Math.min(1, ((x - ex) * dx + (z - ez) * dz) / (dx * dx + dz * dz)));
      fence.holder.visible = i === clip.fence || along > 0.97 || Math.hypot(x - ex - dx * along, z - ez - dz * along) > 3.4;
    });
    shadeAround(this.sun, f.x, f.z, 13, this.stage.tier.shadows);
  }

  kick(r, gait, x, z, heading, lead) {
    if (!GAITS[gait].stride) return;
    const down = feetDown(gait, r.phase, lead);
    for (const foot of down) if (!r.feet.has(foot)) this.dust.puff(x + Math.cos(heading) * (foot.endsWith("H") ? -0.6 : 0.45), 0.03, z + Math.sin(heading) * (foot.endsWith("H") ? -0.6 : 0.45), 0.4);
    r.feet = new Set(down);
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
    this.riders.forEach((r) => r.model.dispose());
    clearScene(this.scene);
    this.stage.destroy();
  }
}

/** A striped pole lying across the way, centred on `at`. */
function striped(p, at, wide, color) {
  const n = 7;
  for (let i = 0; i < n; i++) p.cyl(0.055, 0.055, wide / n + 0.004, { at: [at[0], at[1], -wide / 2 + (i + 0.5) * (wide / n)], rot: [Math.PI / 2, 0, 0], color: i % 2 ? 0xf6efe4 : color, seg: 10 });
}
