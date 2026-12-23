/**
 * The fight in 3D: a ring (or a cage) under the lights, a dark crowd and two
 * fighters on the resort's character rig. It acts out whatever frame it is
 * handed; it decides nothing.
 */
import {
  BoxGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, Quaternion, Scene, SphereGeometry, SpotLight, TorusGeometry, Vector3,
} from "../../vendor/three.bundle.js";
import { canvasTexture, FONT_DISPLAY } from "../gfx/kit.js";
import { seeded } from "../gfx/hash.js";
import { Person } from "../gfx/people.js";
import { Stage } from "../gfx/stage.js";
import { reducedMotion } from "../settings.js";
import { lookOf } from "./sports-art.js";

const HALF = 2.5;
const REACH = 0.5;
const CORNER = 1.75;
const FALL = 0.5;

const matte = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.85, ...extra });
const toHex = (css) => new Color(css);

function matTexture(cage) {
  return canvasTexture(`fight-mat-${cage}`, 1024, 1024, (g, w) => {
    g.fillStyle = cage ? "#cfc6b8" : "#c9d3dc";
    g.fillRect(0, 0, w, w);
    const rng = seeded(41);
    for (let i = 0; i < 900; i += 1) {
      g.fillStyle = `rgba(60,40,50,${rng() * 0.045})`;
      g.beginPath();
      g.ellipse(rng() * w, rng() * w, 6 + rng() * 34, 4 + rng() * 16, rng() * 3, 0, 7);
      g.fill();
    }
    g.strokeStyle = cage ? "#23202a" : "#27508f";
    g.lineWidth = 12;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.2, 0, 7);
    g.stroke();
    g.fillStyle = g.strokeStyle;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `92px ${FONT_DISPLAY}`;
    g.fillText("Events", w / 2, w / 2 - 52);
    g.fillText("Center", w / 2, w / 2 + 52);
  });
}

function buildRopes(ring) {
  const colors = [0xc02a3c, 0xf0ece4, 0x2f5ea8];
  const posts = [[-1, -1, 0xc02a3c], [1, 1, 0x2f5ea8], [-1, 1, 0xf0ece4], [1, -1, 0xf0ece4]];
  for (const [x, z, color] of posts) {
    const post = new Mesh(new CylinderGeometry(0.06, 0.06, 1.35, 14), matte(0x8f96a3, { metalness: 0.8, roughness: 0.35 }));
    post.position.set(x * (HALF + 0.1), 0.65, z * (HALF + 0.1));
    const pad = new Mesh(new BoxGeometry(0.16, 0.95, 0.16), matte(color));
    pad.position.set(x * (HALF - 0.02), 0.72, z * (HALF - 0.02));
    pad.rotation.y = Math.PI / 4;
    ring.add(post, pad);
  }
  colors.forEach((color, i) => {
    const material = matte(color, { roughness: 0.5 });
    for (let side = 0; side < 4; side += 1) {
      const rope = new Mesh(new CylinderGeometry(0.022, 0.022, HALF * 2, 8), material);
      rope.rotation.z = Math.PI / 2;
      const holder = new Group();
      holder.add(rope);
      rope.position.set(0, 0.42 + i * 0.34, HALF);
      holder.rotation.y = (side * Math.PI) / 2;
      ring.add(holder);
    }
  });
}

function buildFence(ring) {
  const net = canvasTexture("fight-fence", 256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = "#17151c";
    g.lineWidth = 7;
    for (let i = -4; i <= 8; i += 1) {
      g.beginPath();
      g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256);
      g.moveTo(i * 64 + 256, 0); g.lineTo(i * 64, 256);
      g.stroke();
    }
  }, { repeat: true });
  net.repeat.set(3, 2);
  const radius = HALF * 1.12;
  const width = 2 * radius * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i += 1) {
    const panel = new Group();
    const mesh = new Mesh(new PlaneGeometry(width, 1.05), new MeshBasicMaterial({ map: net, transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false }));
    mesh.position.set(0, 0.55, radius);
    const rail = new Mesh(new CylinderGeometry(0.05, 0.05, width, 10), matte(0x17151c));
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 1.1, radius);
    const post = new Mesh(new CylinderGeometry(0.07, 0.07, 1.25, 12), matte(i % 4 === 0 ? 0xc02a3c : i % 4 === 2 ? 0x2f5ea8 : 0x2a2730));
    post.position.set(width / 2, 0.6, radius);
    panel.add(mesh, rail, post);
    panel.rotation.y = (i * Math.PI) / 4;
    ring.add(panel);
  }
}

function buildCrowd() {
  const rng = seeded(7);
  const seats = [];
  for (let row = 0; row < 7; row += 1) {
    const radius = 4.9 + row * 0.85;
    const count = Math.floor(radius * 7);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + rng() * 0.05;
      seats.push([Math.sin(a) * radius * 1.12, -1 + row * 0.42, Math.cos(a) * radius]);
    }
  }
  const bodies = new InstancedMesh(new CapsuleGeometry(0.2, 0.34, 3, 8), matte(0xffffff), seats.length);
  const heads = new InstancedMesh(new SphereGeometry(0.13, 10, 8), matte(0xffffff), seats.length);
  const matrix = new Matrix4();
  const cloth = [0x5a3f7a, 0x8a3248, 0x2f5f86, 0x9a6a34, 0x3a3550, 0x6a5a78];
  const skin = [0xe0ac84, 0xb97c50, 0x8a5a3a, 0x5f3a26];
  seats.forEach(([x, y, z], i) => {
    bodies.setMatrixAt(i, matrix.makeTranslation(x, y + 0.3, z));
    bodies.setColorAt(i, new Color(cloth[Math.floor(rng() * cloth.length)]));
    heads.setMatrixAt(i, matrix.makeTranslation(x, y + 0.76, z));
    heads.setColorAt(i, new Color(skin[Math.floor(rng() * skin.length)]));
  });
  return { group: new Group().add(bodies, heads), bodies, heads, seats, matrix };
}

function buildRing(cage) {
  const ring = new Group();
  const size = cage ? HALF * 2.42 : HALF * 2 + 0.7;
  const floor = cage ? new CylinderGeometry(size / 2 + 0.05, size / 2 + 0.05, 0.16, 8) : new BoxGeometry(size, 0.16, size);
  const top = new Mesh(floor, matte(0xffffff, { map: matTexture(cage) }));
  if (cage) top.rotation.y = Math.PI / 8;
  top.position.y = -0.08;
  top.receiveShadow = true;
  const skirt = new Mesh(cage ? new CylinderGeometry(size / 2, size / 2, 0.95, 8) : new BoxGeometry(size - 0.05, 0.95, size - 0.05), matte(0x331a4a));
  if (cage) skirt.rotation.y = Math.PI / 8;
  skirt.position.y = -0.63;
  ring.add(top, skirt);
  (cage ? buildFence : buildRopes)(ring);
  const ground = new Mesh(new PlaneGeometry(40, 40), matte(0x120a1a));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.1;
  ring.add(ground);
  return ring;
}

/** One fighter: the rig in trunks, with gloves, and the moves they know. */
class Fighter {
  constructor(person, side) {
    const { skin, hair, style, kit, trim, top } = lookOf(person);
    const look = { outfit: "swim", skin: toHex(skin).getHex(), color: toHex(kit).getHex(), hair: toHex(hair).getHex(), hairstyle: style, accent: toHex(trim).getHex() };
    this.side = side;
    this.person = new Person(look);
    this.x = side * CORNER;
    this.goal = side * REACH;
    this.fall = 0;
    this.down = false;
    this.action = null;
    this.hurt = 0;
    const leather = matte(side < 0 ? 0xc02a3c : 0x2f5ea8, { roughness: 0.35 });
    for (const arm of [this.person.armL, this.person.armR]) {
      const glove = new Mesh(new SphereGeometry(0.092, 18, 14), leather);
      glove.scale.set(0.95, 1.2, 1.05);
      glove.position.set(0, -0.41, 0.036);
      glove.castShadow = true;
      arm.add(glove);
    }
    const band = new Mesh(new TorusGeometry(0.158, 0.022, 10, 26), matte(toHex(trim)));
    band.rotation.x = Math.PI / 2;
    band.scale.set(1.08, 0.88, 1.4);
    band.position.y = 0.05;
    this.person.torso.add(band);
    if (top) {
      const vest = new Mesh(new CylinderGeometry(0.176, 0.158, 0.15, 24), matte(toHex(top)));
      vest.scale.set(1.08, 1, 0.87);
      vest.position.y = 0.3;
      this.person.torso.add(vest);
    }
  }

  strike(kind) { this.action = { kind, t: 0 }; }

  update(dt, clock, foe, brisk) {
    const { person } = this;
    const gap = this.goal - this.x;
    const step = Math.sign(gap) * Math.min(Math.abs(gap), dt * 2.4 * brisk);
    this.x += step;
    const walking = Math.abs(gap) > 0.12;
    person.face(walking && Math.abs(this.goal) > 1 ? this.side * Math.PI / 2 : -this.side * Math.PI / 2, false);
    person.update(dt, clock, walking && !this.down ? 2.2 : 0);
    this.fall += ((this.down ? 1 : 0) - this.fall) * Math.min(1, (dt * brisk) / (this.down ? 0.12 : FALL));
    this.hurt = Math.max(0, this.hurt - dt * 3.4 * brisk);

    const bob = walking || this.down ? 0 : Math.sin(clock * 5 + this.side) * 0.018;
    let lunge = 0;
    const { armL, armR, torso, head, body, legL, legR } = person;
    if (!this.celebrating) {
      armL.rotation.set(-2.05 + bob * 3, 0.12, -0.3); armR.rotation.set(-2.25 - bob * 3, -0.12, 0.34);
      armL.scale.y = 0.74; armR.scale.y = 0.62;
      if (!walking) { legL.rotation.x = -0.24; legR.rotation.x = 0.26; }
      torso.rotation.set(0.1 + bob * 2, 0.16, 0);
      head.rotation.set(0.08, 0, 0);
    }
    if (this.action) {
      this.action.t += dt * brisk;
      const t = this.action.t / 0.34;
      const out = t >= 1 ? 0 : Math.sin(Math.min(1, t) * Math.PI);
      const { kind } = this.action;
      const arm = kind === "jab" || kind === "hook" ? armL : armR;
      const body_ = kind === "body";
      arm.rotation.set(-2.1 + out * (body_ ? 0.85 : 0.42), kind === "hook" ? out * 0.7 : 0, (arm === armL ? -0.2 : 0.2) * (1 - out));
      arm.scale.y = 0.68 + out * 0.62;
      torso.rotation.y += (arm === armL ? -0.45 : 0.5) * out;
      torso.rotation.x += (body_ ? 0.4 : 0.14) * out;
      lunge = out * 0.2;
      if (t >= 1) this.action = null;
    }
    if (this.hurt > 0) {
      torso.rotation.x -= this.hurt * 0.34;
      head.rotation.x -= this.hurt * 0.5;
      lunge -= this.hurt * 0.1;
    }
    if (this.fall > 0.01) {
      body.rotation.x = -this.fall * Math.PI * 0.49;
      body.position.y = this.fall * 0.17;
      armL.rotation.set(-0.5 - (1 - this.fall), 0, 0.9 * this.fall); armR.rotation.set(-0.4 - (1 - this.fall), 0, -0.9 * this.fall);
      armL.scale.y = armR.scale.y = 1;
    } else { body.rotation.x = 0; body.position.y += Math.abs(bob); }
    if (foe.pinned && !this.down) { torso.rotation.x = 0.9; body.position.y = -0.3; legL.rotation.x = -1.5; legR.rotation.x = 1.1; }
    person.root.position.set(this.x - this.side * lunge, 0, 0);
  }
}

const COMBOS = ["jab", "cross", "body", "hook", "jab"];

/**
 * @param {HTMLElement} host
 * @param {{ home: object, away: object, cage: boolean }} bout the two people in it
 * @returns {{ play: (frame: object) => void, dispose: () => void }}
 */
export function createRing(host, { home, away, cage }) {
  const stage = new Stage(host, { fov: 30 });
  stage.canvas.removeAttribute("tabindex");
  const scene = new Scene();
  scene.background = new Color(0x0c0714);
  const ring = buildRing(cage);
  const crowd = buildCrowd();
  const pair = new Group();
  const fighters = [new Fighter(home, -1), new Fighter(away, 1)];
  pair.add(...fighters.map((f) => f.person.root));
  const key = new SpotLight(0xfff0d8, 260, 22, 0.72, 0.55);
  key.position.set(1.2, 8.4, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.03;
  const rose = new PointLight(0xff5c7a, 26, 16);
  rose.position.set(-5, 3.4, -3.4);
  const teal = new PointLight(0x4fd6d8, 26, 16);
  teal.position.set(5, 3.4, -3.4);
  scene.add(ring, crowd.group, pair, key, key.target, rose, teal);
  stage.setScene(scene, "indoor");

  const rng = seeded(19);
  const still = reducedMotion();
  let turns = 0;
  let clock = 0;
  let last = performance.now();
  let cheer = 0;
  let close = 0;
  let zoom = 0;
  let brisk = 1;
  let frameId = 0;
  const flash = new Quaternion();
  const up = new Vector3(1, 1, 1);
  const eye = new Vector3();

  const draw = (now) => {
    frameId = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    pair.rotation.y = still ? 0.25 : Math.sin(clock * 0.21) * 0.75;
    fighters.forEach((f, i) => f.update(dt, clock, fighters[1 - i], brisk));
    cheer = Math.max(0, cheer - dt * 0.6);
    if (cheer > 0 && !still) {
      for (let i = turns; i < crowd.seats.length; i += 4) {
        const [x, y, z] = crowd.seats[i];
        const hop = Math.abs(Math.sin(clock * 9 + i)) * 0.16 * cheer;
        crowd.bodies.setMatrixAt(i, crowd.matrix.compose(eye.set(x, y + 0.3 + hop, z), flash, up));
        crowd.heads.setMatrixAt(i, crowd.matrix.compose(eye.set(x, y + 0.76 + hop, z), flash, up));
      }
      turns = (turns + 1) % 4;
      crowd.bodies.instanceMatrix.needsUpdate = crowd.heads.instanceMatrix.needsUpdate = true;
    }
    zoom += (close - zoom) * Math.min(1, dt * 1.6);
    const shape = stage.width / stage.height;
    const far = (5.6 - zoom * 1.5) * Math.max(1, 1.5 / shape);
    const sway = still ? 0 : Math.sin(clock * 0.13) * 0.4;
    stage.camera.position.set(sway * far, 1.55 + far * 0.2, far);
    stage.camera.lookAt(0, 0.78 - zoom * 0.2, 0);
    stage.frame(now);
  };
  frameId = requestAnimationFrame(draw);

  const setGoals = (distance) => fighters.forEach((f) => { f.goal = f.side * distance; });

  return {
    play(frame, speed = 1) {
      brisk = Math.min(3, Math.max(1, speed));
      const attacker = fighters[frame.side ?? 0];
      const target = fighters[1 - (frame.side ?? 0)];
      if (!frame.stop && !frame.done) { fighters.forEach((f) => { f.down = false; f.pinned = false; }); close = 0; }
      if (frame.bell) { setGoals(CORNER); return; }
      if (!frame.done) setGoals(REACH);
      if (frame.what === "land") { attacker.strike(COMBOS[Math.floor(rng() * COMBOS.length)]); target.hurt = 0.75; }
      if (frame.what === "quiet" && rng() < 0.35) fighters[rng() < 0.5 ? 0 : 1].strike("jab");
      if (frame.what === "drop") {
        attacker.strike("cross");
        target.down = true;
        attacker.goal = attacker.side * CORNER;
        cheer = 1;
        close = 1;
      }
      if (frame.what === "sub") { target.down = true; target.pinned = true; cheer = 1; close = 1; }
      if (frame.done && frame.winner != null) {
        const won = fighters[frame.winner];
        won.celebrating = true;
        won.person.pose = "cheer";
        won.person.armL.scale.y = won.person.armR.scale.y = 1;
        fighters.forEach((f) => { f.pinned = false; });
        // Skipping ahead misses the last punch, but the loser still has to be on the floor.
        if (frame.stopped) fighters[1 - frame.winner].down = true;
        cheer = 1.6;
        close = 0.5;
      }
    },
    dispose() {
      cancelAnimationFrame(frameId);
      scene.traverse((node) => { node.geometry?.dispose(); node.material?.dispose?.(); });
      stage.destroy();
    },
  };
}
