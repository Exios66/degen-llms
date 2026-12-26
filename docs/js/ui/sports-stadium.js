/**
 * A televised game in 3D: the ground, a full house, two teams in their colours
 * and a broadcast camera. It draws the same PlayWorld that sports-plays.js
 * directs, so what happens and who wins is never decided here. Scores get what
 * television gives them: a close shot of the scorer, then the move again from
 * behind the goal.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Color, DirectionalLight, DoubleSide, DynamicDrawUsage, Fog, Group, HemisphereLight, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, RepeatWrapping, SRGBColorSpace, Scene, SphereGeometry, Vector2, Vector3, Euler,
} from "../../vendor/three.bundle.js";
import { act, Athlete, kitOf, Numbers, P, Shadows } from "../gfx/athletes.js";
import { masts, PLACES } from "../gfx/grounds.js";
import { eveningScene, palms, shadeAround } from "../gfx/horse-grounds.js";
import { seeded } from "../gfx/hash.js";
import { canvasTexture, FONT_DISPLAY, FONT_UI, loadKitFonts, makeCanvas, SHARED } from "../gfx/kit.js";
import { Stage } from "../gfx/stage.js";
import { buildBowl, Crowd, ribbon } from "../gfx/stands.js";
import { badgeSvg } from "./sports-art.js";
import { clamp, PlayWorld } from "./sports-world.js";

const SPONSORS = ["Mandalay Bay", "Events Center", "Shark Reef", "Foundation Room", "House of Blues", "Mandalay Beach"];
const TALL = Object.fromEntries(Object.entries(PLACES).map(([kind, place]) => [kind, place.tall]));
/** How long a move is kept for the replay, in seconds of play, and how many of its frames. */
const REPLAY = 1.5;
const KEPT = 120;
const SLOTS = 26;
const STRIDE = P.size + 1;

const flatPlace = (x, y) => [x - 50, y - 22.5];

/** A team's crest as a picture that a canvas can draw. */
const crestImage = (sport, name) => new Promise((resolve) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = `data:image/svg+xml,${encodeURIComponent(badgeSvg(sport, name).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="360" '))}`;
});

/* ── Balls ──────────────────────────────────────────────────────────────── */

const seams = (key, base, draw) => canvasTexture(`ball-${key}`, 256, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); draw(c, w, h); });
const lines = (c, color, width, paths) => { c.strokeStyle = color; c.lineWidth = width; for (const d of paths) c.stroke(new Path2D(d)); };

const BALLS = {
  gridiron: { r: 0.42, make: () => {
    const profile = Array.from({ length: 15 }, (_, i) => { const t = (i / 14) * 2 - 1; return new Vector2(Math.max(0.001, 0.36 * (1 - Math.abs(t) ** 2.3) ** 0.8), t * 0.66); });
    const mesh = new Mesh(new LatheGeometry(profile, 16), new MeshStandardMaterial({ roughness: 0.6, map: seams("foot", "#8a4a22", (c, w, h) => { c.fillStyle = "#f6f1e6"; c.fillRect(0, h * 0.2, w, 7); c.fillRect(0, h * 0.76, w, 7); for (let i = 0; i < 7; i += 1) c.fillRect(8, h * 0.36 + i * 5, 22, 2.4); c.fillRect(17, h * 0.34, 3, 38); }) }));
    return mesh;
  } },
  court: { r: 0.92, make: () => new Mesh(new SphereGeometry(0.92, 22, 16), new MeshStandardMaterial({ roughness: 0.7, map: seams("basket", "#e8732a", (c) => lines(c, "#2a1610", 3.4, ["M0 64H256", "M64 0V128", "M192 0V128", "M0 0C40 40 40 88 0 128", "M128 0C88 40 88 88 128 128", "M128 0C168 40 168 88 128 128", "M256 0C216 40 216 88 256 128"])) })) },
  rink: { r: 0.42, flat: true, make: () => new Mesh(new CylinderGeometry(0.46, 0.46, 0.3, 18), new MeshStandardMaterial({ color: 0x0d0a12, roughness: 0.5 })) },
  pitch: { r: 0.55, make: () => new Mesh(new SphereGeometry(0.55, 20, 14), new MeshStandardMaterial({ roughness: 0.45, map: seams("soccer", "#fbf9f2", (c) => { c.fillStyle = "#231a2c"; for (const [x, y] of [[20, 24], [84, 24], [148, 24], [212, 24], [52, 66], [116, 66], [180, 66], [244, 66], [20, 106], [84, 106], [148, 106], [212, 106]]) { c.beginPath(); for (let i = 0; i < 5; i += 1) c.lineTo(x + Math.sin(i * 1.257) * 13, y - Math.cos(i * 1.257) * 11); c.fill(); } }) })) },
  tennis: { r: 0.46, make: () => new Mesh(new SphereGeometry(0.46, 16, 12), new MeshStandardMaterial({ color: 0xe4f55e, emissive: 0x6a7a10, roughness: 0.9 })) },
  diamond: { r: 0.36, make: () => new Mesh(new SphereGeometry(0.36, 16, 12), new MeshStandardMaterial({ color: 0xfffdf6, emissive: 0x3a3830, roughness: 0.6 })) },
};

/** The streak a ball leaves when it is hit or thrown hard. */
class Trail {
  constructor(width, color, n = 14) {
    this.n = n;
    this.width = width;
    this.points = Array.from({ length: n }, () => new Vector3());
    this.pos = new BufferAttribute(new Float32Array(n * 6), 3).setUsage(DynamicDrawUsage);
    const fade = new Float32Array(n * 6);
    const index = [];
    const tone = new Color(color);
    for (let i = 0; i < n; i += 1) {
      for (const k of [0, 3]) tone.toArray(fade, i * 6 + k);
      for (let k = 0; k < 6; k += 1) fade[i * 6 + k] *= (1 - i / (n - 1)) ** 1.6 * 0.34;
      if (i) { const a = i * 2 - 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.pos);
    geometry.setAttribute("color", new BufferAttribute(fade, 3));
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
    this.mesh.frustumCulled = false;
    this.side = new Vector3();
    this.look = new Vector3();
  }

  restart(at) { for (const p of this.points) p.copy(at); }

  update(at, eye, live) {
    // The tail follows the head at a steady rate, so its length shows the speed.
    this.points[0].copy(at);
    for (let i = 1; i < this.n; i += 1) this.points[i].lerp(this.points[i - 1], live ? 0.42 : 0.8);
    for (let i = 0; i < this.n; i += 1) {
      const p = this.points[i];
      const next = this.points[Math.min(this.n - 1, i + 1)];
      this.side.subVectors(p, next).cross(this.look.subVectors(eye, p));
      if (this.side.lengthSq() < 1e-8) this.side.set(0, 0, 0); else this.side.setLength(this.width * (1 - i / this.n));
      this.pos.setXYZ(i * 2, p.x + this.side.x, p.y + this.side.y, p.z + this.side.z);
      this.pos.setXYZ(i * 2 + 1, p.x - this.side.x, p.y - this.side.y, p.z - this.side.z);
    }
    this.pos.needsUpdate = true;
  }
}

/** Paper from the roof when somebody scores. */
class Confetti {
  constructor(n = 260) {
    this.rng = seeded(77);
    this.bits = [];
    this.mesh = new InstancedMesh(new PlaneGeometry(0.55, 0.3), new MeshBasicMaterial({ side: DoubleSide }), n);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.max = n;
    this.matrix = new Matrix4();
    this.at = new Vector3();
    this.turn = new Quaternion();
    this.euler = new Euler();
    this.one = new Vector3(1, 1, 1);
    this.color = new Color();
  }

  burst(x, y, z, spread, colors, share = 1) {
    const { rng } = this;
    this.bits = this.bits.slice(-Math.floor(this.max * 0.3));
    const count = Math.min(this.max - this.bits.length, Math.floor(this.max * share));
    for (let i = 0; i < count; i += 1) {
      const a = rng() * 7;
      const v = 6 + rng() * 13;
      this.bits.push({ x: x + (rng() - 0.5) * spread, y: y * (0.3 + rng()), z: z + (rng() - 0.5) * spread * 0.6, vx: Math.cos(a) * v * 0.5, vy: 4 + rng() * 12, vz: Math.sin(a) * v * 0.4, spin: rng() * 7, rate: 3 + rng() * 6, tint: colors[i % colors.length] });
    }
    this.bits.forEach((b, i) => this.mesh.setColorAt(i, this.color.set(b.tint)));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    if (!this.bits.length && !this.mesh.count) return;
    this.bits.forEach((b, i) => {
      b.vy = Math.max(-5.5, b.vy - dt * 15);
      b.vx *= 1 - dt * 0.9; b.vz *= 1 - dt * 0.9;
      b.x += (b.vx + Math.sin(b.spin) * 1.6) * dt; b.y = Math.max(0.05, b.y + b.vy * dt); b.z += b.vz * dt;
      if (b.y > 0.06) b.spin += b.rate * dt; else b.life = (b.life ?? 2.4) - dt;
      const size = b.life == null ? 1 : Math.max(0, Math.min(1, b.life));
      this.mesh.setMatrixAt(i, this.matrix.compose(this.at.set(b.x, b.y, b.z), this.turn.setFromEuler(b.y > 0.06 ? this.euler.set(b.spin, b.spin * 0.7, b.spin * 0.4) : this.euler.set(-Math.PI / 2, 0, b.spin)), this.one.setScalar(size)));
    });
    this.mesh.count = this.bits.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.bits.length && this.bits.every((b) => b.life <= 0)) this.bits = [];
  }
}

/* ── Boards ─────────────────────────────────────────────────────────────── */

/** The lit boards round the ground: sponsors, until there is something to shout about. */
class Boards {
  constructor(colors, { white = false, deep = false } = {}) {
    this.canvas = makeCanvas(2048, 96);
    this.map = new CanvasTexture(this.canvas);
    this.map.colorSpace = SRGBColorSpace;
    this.map.wrapS = RepeatWrapping;
    this.map.anisotropy = 8;
    this.material = new MeshBasicMaterial({ map: this.map });
    this.material.color.setScalar(white ? 0.92 : 1.15);
    this.colors = colors;
    this.white = white;
    this.deep = deep;
    this.left = 0;
    this.sponsors();
  }

  sponsors() {
    const c = this.canvas.getContext("2d");
    const each = 2048 / SPONSORS.length;
    SPONSORS.forEach((name, i) => {
      c.fillStyle = this.white ? (i % 2 ? "#eef2f5" : "#f7f8f8") : this.deep ? "#123f39" : ["#2a1636", "#40204e", "#173a4a"][i % 3];
      c.fillRect(i * each, 0, each + 1, 96);
      c.fillStyle = this.white ? ["#5b3c69", "#1f5a74", "#a8362f"][i % 3] : ["#ffd98a", "#ffe9c8", "#8fe6e0"][i % 3];
      c.font = `50px ${FONT_DISPLAY}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(name, (i + 0.5) * each, 51, each - 30);
    });
    this.map.needsUpdate = true;
  }

  shout(words, color, trim, seconds) {
    const c = this.canvas.getContext("2d");
    c.fillStyle = color;
    c.fillRect(0, 0, 2048, 96);
    c.fillStyle = trim;
    c.fillRect(0, 0, 2048, 7); c.fillRect(0, 89, 2048, 7);
    c.fillStyle = "#fffaf0";
    c.font = `800 62px ${FONT_UI}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < 4; i += 1) c.fillText(words, 256 + i * 512, 52, 470);
    this.map.needsUpdate = true;
    this.left = seconds;
  }

  update(dt, still) {
    if (!still) this.map.offset.x = (this.map.offset.x + dt * (this.left > 0 ? 0.055 : 0.006)) % 1;
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) this.sponsors(); }
  }
}

/** The big screen: crests, the score and the clock. */
class Screen {
  constructor(crests, colors, names) {
    this.canvas = makeCanvas(1024, 448);
    this.map = new CanvasTexture(this.canvas);
    this.map.colorSpace = SRGBColorSpace;
    this.map.anisotropy = 8;
    this.material = new MeshBasicMaterial({ map: this.map });
    this.material.color.setScalar(1.2);
    Object.assign(this, { crests, colors, names });
    this.show({ home: 0, away: 0, clock: "" });
  }

  show({ home, away, clock }) {
    const c = this.canvas.getContext("2d");
    c.fillStyle = "#0a0612";
    c.fillRect(0, 0, 1024, 448);
    [[1, 0, away], [0, 512, home]].forEach(([side, x, score]) => {
      const g = c.createLinearGradient(x, 0, x, 350);
      g.addColorStop(0, this.colors[side][0]);
      g.addColorStop(1, "#140b1e");
      c.fillStyle = g;
      c.fillRect(x + 8, 8, 496, 338);
      if (this.crests[side]) c.drawImage(this.crests[side], x + 36, 46, 168, 189);
      c.fillStyle = "#fff8ea";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `800 210px ${FONT_UI}`;
      c.fillText(String(score), x + 350, 150, 270);
      c.font = `46px ${FONT_DISPLAY}`;
      c.fillText(this.names[side], x + 256, 300, 460);
    });
    c.fillStyle = "#ffd98a";
    c.font = `700 58px ${FONT_UI}`;
    c.fillText(clock ?? "", 512, 402, 960);
    this.map.needsUpdate = true;
  }
}

/* ── The game ───────────────────────────────────────────────────────────── */

const SHOUTS = { gridiron: "Touchdown", rink: "Goal", pitch: "Goal", diamond: "Runs in", court: "And good", tennis: "Game" };

export class StadiumStage extends PlayWorld {
  /**
   * @param {HTMLElement} host
   * @param {object} event
   * @param {string[]} names short names, home first
   */
  static async create(host, event, names) {
    const [crests] = await Promise.all([Promise.all([event.home, event.away].map((name) => crestImage(event.sport, name))), loadKitFonts()]);
    return new StadiumStage(host, event, names, crests);
  }

  constructor(host, event, names, crests) {
    super(event, TALL);
    this.host = host;
    this.names = names;
    this.plan = PLACES[this.kind];
    this.toScene = this.plan.place ?? flatPlace;
    this.stage = new Stage(host, { fov: this.plan.fov });
    this.stage.canvas.removeAttribute("tabindex");
    this.stage.canvas.setAttribute("aria-hidden", "true");
    this.stage.canvas.classList.add("pitch__canvas");
    // The banner lies over the picture.
    host.prepend(this.stage.canvas);
    this.wipe = Object.assign(document.createElement("div"), { className: "pitch__wipe", hidden: true });
    this.tag = Object.assign(document.createElement("p"), { className: "pitch__tag", hidden: true, textContent: "Replay" });
    this.tag.setAttribute("aria-hidden", "true");
    this.wipe.setAttribute("aria-hidden", "true");
    host.append(this.wipe, this.tag);

    this.buildScene(crests);
    this.actors = new Map();
    this.spare = new Map();
    this.slots = Array.from({ length: SLOTS }, () => null);
    this.history = Array.from({ length: KEPT }, () => ({ at: -1, ball: new Float32Array(5), poses: new Float32Array(SLOTS * STRIDE) }));
    this.written = 0;
    this.highlight = null;
    this.shot = "opening";
    this.sinceStart = 0;
    this.held = 0;
    this.eye = new Vector3(...this.plan.opening.eye);
    this.look = new Vector3(...this.plan.opening.look);
    this.focus = { x: 0, z: 0 };
    this.drift = new Vector3();
    this.lastHolder = null;
    this.ballAt = new Vector3(0, 0.5, 0);
    this.ballError = new Vector3();
    this.spin = 0;
    this.quiet = 0;
    this.last = performance.now();
    const loop = (now) => {
      this.frameId = requestAnimationFrame(loop);
      const real = Math.min(0.4, (now - this.last) / 1000);
      this.last = now;
      // Long gaps are walked through in short steps, so a slow machine sees the same play.
      for (let left = real; left > 0; left -= 0.04) this.step(Math.min(left, 0.04));
      this.draw(real, now);
    };
    this.frameId = requestAnimationFrame(loop);
  }

  /* ── Building ── */

  buildScene(crests) {
    const { plan, stage, colors, names } = this;
    let scene;
    if (plan.indoor) {
      scene = new Scene();
      scene.background = new Color(0x0a0612);
      scene.fog = new Fog(0x0a0612, 120, 330);
      const key = new DirectionalLight(0xfff0dc, this.kind === "rink" ? 1.9 : 2.4);
      key.position.set(-14, 60, 26);
      scene.add(key, key.target, new HemisphereLight(0xdcd8f4, 0x5a4038, 1.15));
      const rim = new DirectionalLight(0xc9d6ff, this.kind === "rink" ? 0.2 : 0.35);
      rim.position.set(20, 30, -50);
      scene.add(rim);
      this.sun = key;
    } else {
      ({ scene, sun: this.sun } = eveningScene());
      this.sun.intensity = 2.5;
      scene.add(new HemisphereLight(0xf2f0ff, 0x6a6a50, 0.75));
      scene.fog = new Fog(0x6a4c62, 170, 760);
    }
    // The walk cuts walls away round its player; nothing is cut here.
    this.cut = SHARED.uCut.value;
    SHARED.uCut.value = 0;
    this.scene = scene;
    const { group } = plan.build({ names, colors, crests });
    this.ground = group;
    scene.add(group);

    const share = { low: 0.75, medium: 0.88 }[stage.tierName] ?? 1;
    const { mesh, seats } = buildBowl({ ...plan, full: plan.full * share, lit: plan.light ?? 1 });
    this.crowd = new Crowd(stage.renderer, seats, { size: plan.tall * 0.86, colors });
    const bowl = new Group().add(mesh, this.crowd.mesh);
    if (plan.shift) { bowl.position.z = plan.shift; for (const a of [this.crowd.mesh.geometry.attributes.at]) for (let i = 0; i < a.count; i += 1) a.setZ(i, a.getZ(i) + plan.shift); }
    scene.add(bowl);

    this.boards = new Boards(colors, plan.boards ?? {});
    const edge = this.kind === "rink" ? { hx: 50.3, hz: 22.8, corner: 13.8 } : plan.edge;
    if (plan.boards) scene.add(ribbon({ edge, out: this.kind === "rink" ? 0 : plan.boards.out, y: plan.boards.y, height: plan.boards.height, span: this.kind === "rink" ? [0, 1] : plan.span, material: this.boards.material, repeat: this.kind === "rink" ? 3 : 4 }));
    if (plan.glass) {
      const glass = new MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.08, roughness: 0.06, metalness: 0.1, depthWrite: false, envMapIntensity: 1.6 });
      scene.add(ribbon({ edge, out: 0.1, y: 2.9, height: 3.7, span: [0.1, 0.9], material: glass, repeat: 1 }));
      scene.add(ribbon({ edge, out: 0.1, y: 6.55, height: 0.12, span: [0.1, 0.9], material: new MeshBasicMaterial({ color: 0x9fb0c0 }), repeat: 1 }));
    }
    if (plan.ribbon) scene.add(ribbon({ edge: plan.edge, ...plan.ribbon, span: plan.span, material: this.boards.material, repeat: 6 }));

    this.screen = new Screen(crests, colors, names);
    const back = new MeshStandardMaterial({ color: 0x1c1626, roughness: 0.7 });
    const hang = (w, x, y, z, turn) => {
      const pane = new Mesh(new PlaneGeometry(w, w * 0.4375), this.screen.material);
      const frame = new Mesh(new PlaneGeometry(w * 1.05, w * 0.49), back);
      frame.position.z = -0.12;
      const holder = new Group().add(pane, frame);
      holder.position.set(x, y, z);
      holder.rotation.y = turn;
      scene.add(holder);
    };
    if (plan.cube) for (let i = 0; i < 4; i += 1) { const a = (i * Math.PI) / 2; hang(plan.cube.w, Math.sin(a) * plan.cube.w * 0.53, plan.cube.y, Math.cos(a) * plan.cube.w * 0.53, a); }
    if (plan.board) hang(plan.board.w, plan.board.x, plan.board.y, plan.board.z, plan.board.turn ?? 0);
    if (plan.masts) scene.add(masts(plan.masts, plan.mastHeight));
    if (plan.palms?.length) scene.add(palms(plan.palms));

    this.shadows = new Shadows(SLOTS + 1, { strength: this.kind === "rink" ? 0.42 : 0.66 });
    this.numbers = new Numbers(SLOTS);
    this.confetti = new Confetti();
    this.ballMesh = BALLS[this.kind].make();
    this.ballMesh.castShadow = true;
    this.trail = new Trail(BALLS[this.kind].r * 0.6, this.kind === "rink" ? 0x6a86c8 : 0xffe6b0);
    this.beacon = new PointLight(0xff2438, 0, 60, 1.4);
    scene.add(this.shadows.mesh, this.numbers.mesh, this.confetti.mesh, this.ballMesh, this.trail.mesh, this.beacon);
    if (this.kind === "gridiron") {
      this.marks = [0x4fa8ff, 0xffd23a].map((color) => {
        const mesh = new Mesh(new PlaneGeometry(0.4, 45).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
        mesh.position.y = 0.03;
        scene.add(mesh);
        return mesh;
      });
    }
    stage.onTier = () => this.shade();
    stage.setScene(scene, plan.indoor ? "indoor" : "outdoor");
    this.shade();
  }

  shade() {
    const size = this.stage.tier.shadows;
    this.sun.castShadow = size > 0;
    this.sun.shadow.intensity = 0.72;
  }

  /* ── Cast ── */

  /** The body for a player, made or taken from the bench. */
  actorFor(player) {
    const hit = this.actors.get(player);
    if (hit) return hit;
    const key = `${player.side}|${player.look.skin}|${player.look.hair}|${player.gear ?? ""}|${player.glove ?? ""}|${player.keeper ? 1 : 0}`;
    const bench = this.spare.get(key) ?? [];
    let actor = bench.pop();
    if (!actor) {
      actor = new Athlete(kitOf(this.kind, player.look, { gear: player.gear, glove: player.glove, keeper: player.keeper }), this.tall * (0.96 + ((player.index * 37) % 9) / 100));
      actor.key = key;
      actor.slot = this.slots.indexOf(null);
      if (actor.slot < 0) actor.slot = SLOTS - 1;
      this.slots[actor.slot] = actor;
      this.scene.add(actor.root);
    }
    actor.fresh = true;
    actor.root.visible = true;
    actor.moving = 0;
    actor.at = null;
    if (this.kind !== "tennis") this.numbers.set(actor.slot, (player.index * 17 + 7 + player.side * 5) % 99 + 1, this.kits[player.side].trim);
    this.actors.set(player, actor);
    return actor;
  }

  retire() {
    for (const [player, actor] of this.actors) {
      if (this.players.includes(player)) continue;
      actor.root.visible = false;
      this.numbers.hide(actor.slot);
      this.shadows.set(actor.slot, 0, 0, 0);
      if (!this.spare.has(actor.key)) this.spare.set(actor.key, []);
      this.spare.get(actor.key).push(actor);
      this.actors.delete(player);
    }
  }

  /** Start a one-off move, as if it had begun a little earlier when the ball leaves in the middle of it. */
  move(player, name, seconds, from = 0, power = 1) { player.move = { name, at: this.clock - seconds * from, seconds, power }; }

  send(to, seconds, height = 0, then = null) {
    const from = this.ball.holder;
    if (from?.look) {
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      if (this.kind === "pitch") this.move(from, "kick", 0.55, 0.3);
      else if (this.kind === "rink" && (!to.look || far > 26)) this.move(from, "shot", 0.6, 0.3);
      else if (this.kind === "diamond") this.move(from, "throw", 0.6, 0.35);
      else if (this.kind === "gridiron" && (to.z ?? 0) > 8) this.move(from, "kick", 0.7, 0.32);
      else if (this.kind === "gridiron" && height > 3) this.move(from, "throw", 0.7, 0.4);
      else if (this.kind === "court" && (to.z ?? 0) > 9) this.move(from, "jumper", 0.72, 0.42);
    }
    super.send(to, seconds, height, then);
  }

  /** What a player is doing, for the rig. */
  brief(p, actor, dt) {
    const [x, z] = this.toScene(p.x, p.y);
    const before = actor.at ?? { x, z };
    const [vx, vz] = [x - before.x, z - before.z];
    actor.at = { x, z };
    const speed = dt > 0 ? Math.hypot(vx, vz) / dt / this.brisk : 0;
    actor.moving += (speed - actor.moving) * Math.min(1, dt * 10);
    const pace = actor.moving / (this.tall * 4.4);
    const running = pace > 0.09;
    if (running && dt > 0) actor.heading = Math.atan2(vx, vz);
    const [bx, bz] = this.toScene(this.ball.x, this.ball.y);
    const toBall = Math.atan2(bx - x, bz - z);
    const holds = this.ball.holder === p;
    const { kind } = this;
    let turn = running ? actor.heading ?? toBall : toBall;
    let ready = null;
    let { pose } = p;
    let holding = null;
    if (kind === "gridiron") {
      const upfield = p.side === 0 ? -Math.PI / 2 : Math.PI / 2;
      if (!running || p.index % 11 < 4) turn = upfield;
      if (pose === "ready") ready = p.index % 11 < 4 || p.index % 11 === (p.low ?? 4) ? "line" : "back";
      else if (!pose && !running && this.ball.holder && p.index % 11 < 5) { pose = "ready"; ready = "guard"; }
      if (holds) { holding = p.index % 11 === 5 && !p.keeps ? "chest" : "tuck"; if (!running) turn = upfield; }
      if (pose === "down" || pose === "dive") turn = actor.heading ?? upfield;
    } else if (kind === "court") {
      if (p.move?.name === "jumper" && this.clock < p.move.at + p.move.seconds) turn = Math.atan2((x < 0 ? -44.4 : 44.4) - x, -z);
      else if (!running && !holds && !pose) { pose = "ready"; ready = p.side === this.attack ? "back" : "guard"; }
    } else if (kind === "pitch") {
      if (p.keeper && !pose) { pose = "ready"; ready = "guard"; turn = toBall; }
    } else if (kind === "tennis") {
      if (!pose) { pose = "ready"; ready = "back"; }
      const net = p.side === 0 ? -Math.PI / 2 : Math.PI / 2;
      turn = running && pace > 0.5 ? net + clamp(Math.atan2(Math.sin(actor.heading - net), Math.cos(actor.heading - net)), -1.1, 1.1) : net;
      if (pose === "cheer") turn = Math.PI / 2;
    } else if (kind === "diamond") {
      if (p.gear === "bat") turn = Math.PI / 2;
      else if (p.glove && !pose && !running && !holds) { pose = "ready"; ready = "back"; }
      if (!running && p.gear !== "bat" && !p.glove) turn = Math.atan2(-x, 20 - z);
    } else if (kind === "rink" && p.keeper) turn = toBall;
    if (pose === "cheer" && !running) turn = Math.atan2(this.eye.x - x, this.eye.z - z) + (p.index % 5 - 2) * 0.2;
    let move = p.move?.name ?? null;
    let u = p.move ? (this.clock - p.move.at) / p.move.seconds : 1;
    if (u >= 1) { move = null; u = 1; }
    if (p.gear === "bat" && !move) { move = "swing"; u = 0; }
    return { x, z, y: p.z * (this.tall / 5.6), turn, spec: { kind, t: this.clock, phase: p.index * 1.7 + p.side, stride: p.stride, pace: running ? pace : 0, pose, move, u, ready, power: p.move?.power, holding }, holds };
  }

  cast(dt) {
    this.retire();
    this.attack = this.ball.holder?.side ?? this.attack;
    for (const p of this.players) {
      const actor = this.actorFor(p);
      const brief = this.brief(p, actor, dt);
      actor.player = p;
      actor.update(dt * Math.max(1, this.brisk * 0.8), brief, (g) => {
        act(g, brief.spec);
        if (p.gear !== actor.gear0 && !p.gear) g[P.armed] = 0;
        if (brief.holds && this.kind === "court" && !brief.spec.move && !this.still) {
          g[P.handR] = -0.3; g[P.handR + 1] = clamp((this.ball.z / this.tall) * 1.68 - 0.66, -0.12, 0.3); g[P.handR + 2] = 0.3;
        }
      });
      actor.gear0 ??= p.gear;
    }
  }

  /** The ball where it is held, not only where the play says it is. */
  followBall(dt) {
    const { ball, kind } = this;
    const [x, z] = this.toScene(ball.x, ball.y);
    const { r, flat } = BALLS[kind];
    const at = this.work ??= new Vector3();
    at.set(x, ball.z * (kind === "court" ? 1 : this.tall / 5.4) + r * (flat ? 0.4 : 1), z);
    if (ball.flight) at.y = (ball.z ?? 0) + r;
    const holder = ball.holder && this.actors.get(ball.holder);
    if (holder) {
      const { pose } = holder;
      const turn = pose[P.turn];
      const [f, s] = [Math.sin(turn), Math.cos(turn)];
      const ahead = (forward, right, y) => at.set(pose[P.x] + f * forward - s * right, y, pose[P.z] + s * forward + f * right);
      if (kind === "rink") ahead(this.tall * 0.62, this.tall * 0.1, 0.2);
      else if (kind === "pitch") ahead(this.tall * (0.27 + Math.max(0, Math.sin(ball.holder.stride)) * 0.12), 0.1, r);
      else if (kind === "court") ahead(this.tall * 0.24, this.tall * 0.17, Math.max(r, ball.z));
      else { holder.hand(at); if (kind === "gridiron") at.y += 0.1; }
    }
    const state = ball.holder ?? (ball.flight ? "air" : "loose");
    if (state !== this.lastHolder) {
      this.ballError.subVectors(this.ballAt, at);
      if (this.ballError.length() > this.tall * 1.6) this.ballError.set(0, 0, 0);
      this.lastHolder = state;
    }
    this.ballError.multiplyScalar(Math.exp(-dt * 13));
    const [px, py, pz] = [this.ballAt.x, this.ballAt.y, this.ballAt.z];
    this.ballAt.addVectors(at, this.ballError);
    this.spin += Math.hypot(this.ballAt.x - px, this.ballAt.y - py, this.ballAt.z - pz) / Math.max(0.3, r);
    this.heading2 = Math.atan2(this.ballAt.x - px, this.ballAt.z - pz) || this.heading2 || 0;
  }

  /* ── Replays ── */

  record() {
    // The run-up is kept while the celebration goes on, and fast screens do not fill the reel early.
    const before = this.history[(this.written + KEPT - 1) % KEPT];
    if (this.highlight?.t > 0.25 || (this.written && this.clock - before.at < 1 / 70)) return;
    const slot = this.history[this.written % KEPT];
    this.written += 1;
    slot.at = this.clock;
    slot.ball.set([this.ballAt.x, this.ballAt.y, this.ballAt.z, this.ball.hidden ? 0 : 1, this.spin]);
    this.slots.forEach((actor, i) => {
      const from = i * STRIDE;
      const seen = actor?.root.visible ? 1 : 0;
      slot.poses[from + P.size] = seen;
      if (seen) slot.poses.set(actor.pose, from);
    });
  }

  /** Put everybody back where they were at `time`. */
  playback(time) {
    let [a, b] = [null, null];
    for (let i = Math.max(0, this.written - KEPT); i < this.written; i += 1) {
      const slot = this.history[i % KEPT];
      if (slot.at <= time) a = slot;
      else { b = slot; break; }
    }
    a ??= b; b ??= a;
    if (!a) return;
    const k = b.at > a.at ? clamp((time - a.at) / (b.at - a.at), 0, 1) : 0;
    const pose = this.between ??= new Float32Array(P.size);
    this.slots.forEach((actor, i) => {
      if (!actor) return;
      const from = i * STRIDE;
      const seen = a.poses[from + P.size] && b.poses[from + P.size];
      actor.root.visible = Boolean(seen);
      if (!seen) { this.numbers.hide(i); this.shadows.set(i, 0, 0, 0); return; }
      for (let n = 0; n < P.size; n += 1) {
        let gap = b.poses[from + n] - a.poses[from + n];
        if (n === P.turn) gap = Math.atan2(Math.sin(gap), Math.cos(gap));
        pose[n] = a.poses[from + n] + gap * k;
      }
      pose[P.holds] = a.poses[from + P.holds]; pose[P.armed] = a.poses[from + P.armed];
      actor.apply(pose);
      this.dress(actor, pose);
    });
    const mix = (n) => a.ball[n] + (b.ball[n] - a.ball[n]) * k;
    this.shownBall.set(mix(0), mix(1), mix(2));
    this.ballSeen = a.ball[3] > 0;
    this.shownSpin = mix(4);
  }

  dress(actor, pose) {
    if (this.kind !== "tennis") this.numbers.place(actor.slot, actor);
    const lift = Math.max(0, pose[P.y]);
    this.shadows.set(actor.slot, pose[P.x], pose[P.z], this.tall * (1.18 - Math.min(0.4, lift * 0.1)));
  }

  /* ── Scores ── */

  /**
   * The time a big moment is given before play goes on, in real seconds.
   * Set just before the plays hear about the score.
   */
  hold(seconds) { this.held = seconds; }

  burst(side) {
    super.burst(side);
    const [color, trim] = this.colors[side];
    const long = this.held > 1.7 && !this.still;
    this.boards.shout(`${SHOUTS[this.kind]} ${this.names[side]}`, color, trim, Math.max(2.4, this.held));
    this.shoutSide = side;
    if (this.still) return;
    this.pending = { side, long, total: this.held, at: this.clock };
  }

  /** Who the close shot is of: whoever has the ball, or is nearest to it. */
  scorer(side) {
    const own = this.players.filter((p) => p.side === side && !p.keeper);
    if (!own.length) return null;
    if (this.ball.holder?.side === side) return this.ball.holder;
    const spot = this.kind === "diamond" ? { x: 50, y: 42 } : this.ball;
    return own.reduce((best, p) => (Math.hypot(p.x - spot.x, p.y - spot.y) < Math.hypot(best.x - spot.x, best.y - spot.y) ? p : best));
  }

  startHighlight({ side, long, total, at }) {
    const hero = this.scorer(side);
    const [x, z] = hero ? this.toScene(hero.x, hero.y) : [0, 0];
    this.confetti.burst(x, this.tall * 2.4, z, 26, [...this.colors[side], "#ffd98a", "#fff6e2"], this.kind === "tennis" || this.kind === "court" ? 0.45 : 1);
    if (total < 0.8 || !hero) return;
    const from = Math.min(0.4, total * 0.16);
    const again = long ? total * 0.47 : Infinity;
    this.highlight = { side, hero, t: 0, from, again, end: total * 0.97, at, turn: (this.rng() < 0.5 ? -1 : 1), wiped: 0 };
  }

  swipe(side) {
    const { wipe } = this;
    wipe.hidden = false;
    wipe.style.setProperty("--team", this.colors[side][0]);
    wipe.style.setProperty("--trim", this.colors[side][1]);
    wipe.getAnimations().forEach((a) => a.cancel());
    const slide = wipe.animate([{ transform: "translateX(-130%) skewX(-18deg)" }, { transform: "translateX(130%) skewX(-18deg)" }], { duration: 620, easing: "cubic-bezier(.45,.1,.4,.95)" });
    slide.onfinish = () => { wipe.hidden = true; };
  }

  /* ── Camera ── */

  direct(dt) {
    const { plan, highlight: h } = this;
    const [bx, bz] = this.toScene(this.follow.x ?? this.ball.x, this.follow.x == null ? this.ball.y : 22.5);
    const shape = Math.max(0.6, this.stage.width / this.stage.height);
    const half = plan.reach * Math.min(1.1, shape / 1.77);
    const room = Math.max(0, 53 - half);
    const goal = clamp(bx, -room, room);
    const k = this.still ? 1 : 1 - Math.exp(-dt * 2.6);
    this.focus.x += (goal - this.focus.x) * k;
    this.focus.z += (bz - this.focus.z) * k * 0.8;
    this.sinceStart += dt;
    const { eye, look } = plan.camera(this.focus);
    const pull = Math.max(1, 1.5 / shape) / this.follow.zoom;
    const wideEye = this.wideEye ??= new Vector3();
    const wideLook = this.wideLook ??= new Vector3();
    wideLook.set(...look);
    wideEye.set(...eye).sub(wideLook).multiplyScalar(pull).add(wideLook);
    if (!this.still) wideEye.x += Math.sin(this.clock * 0.23) * 0.5;

    let cut = false;
    let fov = plan.fov;
    if (h) {
      h.t += dt;
      if (h.t >= h.end) { this.highlight = null; this.tag.hidden = true; cut = true; }
    }
    const live = this.highlight;
    if (live && live.t >= live.again) {
      // The same move once more from behind the goal, slower.
      const share = (live.t - live.again) / (live.end - live.again);
      this.replayAt = live.at - REPLAY + 0.12 + share * (REPLAY + 0.1);
      if (this.shot !== "replay") { cut = true; this.shot = "replay"; this.tag.hidden = false; }
      this.replayCamera(live, share);
      fov = 36;
    } else if (live && live.t >= live.from) {
      this.replayAt = null;
      if (this.shot !== "hero") { cut = true; this.shot = "hero"; }
      this.heroCamera(live, live.t - live.from);
      fov = 32;
    } else {
      this.replayAt = null;
      if (this.shot === "replay" || this.shot === "hero") { this.shot = "wide"; cut = true; }
      const open = this.still ? 1 : clamp(this.sinceStart / 2.6, 0, 1);
      if (open >= 1) this.shot = "wide";
      const e = open * open * (3 - 2 * open);
      this.eye.set(...plan.opening.eye).lerp(wideEye, e);
      this.look.set(...plan.opening.look).lerp(wideLook, e);
      fov = plan.fov + (1 - e) * 16;
    }
    // The wipe covers each cut to and from a replay.
    if (live && live.again < Infinity) {
      if (live.wiped === 0 && live.t > live.again - 0.3) { live.wiped = 1; this.swipe(live.side); }
      if (live.wiped === 1 && live.t > live.end - 0.3) { live.wiped = 2; this.swipe(live.side); }
    }
    const { camera } = this.stage;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(this.eye);
    camera.lookAt(this.look);
    if (cut) this.trail.restart(this.ballAt);
  }

  /** Whether somebody stands between the camera and the player it is close to. */
  blocks(actor) {
    if (this.shot !== "hero" || actor.player === this.highlight?.hero) return false;
    const [dx, dz] = [this.look.x - this.eye.x, this.look.z - this.eye.z];
    const far = Math.hypot(dx, dz);
    const [x, z] = [actor.pose[P.x] - this.eye.x, actor.pose[P.z] - this.eye.z];
    const along = (x * dx + z * dz) / far;
    return along < far - this.tall * 0.15 && along > -this.tall && Math.abs(x * dz - z * dx) / far < this.tall * (0.35 + 0.5 * Math.max(0, along / far));
  }

  heroCamera(live, t) {
    const actor = this.actors.get(live.hero);
    const [x, z] = actor ? [actor.pose[P.x], actor.pose[P.z]] : this.toScene(live.hero.x, live.hero.y);
    live.hx = live.hx == null ? x : live.hx + (x - live.hx) * 0.2;
    live.hz = live.hz == null ? z : live.hz + (z - live.hz) * 0.2;
    const far = this.tall * (2.7 - Math.min(0.5, t * 0.28));
    const a = (this.kind === "tennis" ? Math.PI / 2 : 0) + live.turn * (0.5 - t * 0.16) - (live.hx / 50) * (this.kind === "tennis" ? 0 : 0.35);
    this.eye.set(live.hx + Math.sin(a) * far, this.tall * 0.72, live.hz + Math.cos(a) * far);
    this.look.set(live.hx, this.tall * 0.74, live.hz);
  }

  replayCamera(live, share) {
    const s = Math.sign(this.shownBall.x) || 1;
    if (this.kind === "diamond") {
      this.eye.set(live.turn * (17 - share * 3), 6.5, 33);
      this.look.set(live.turn * -1.5, 2.4, 12);
    } else if (this.kind === "gridiron") {
      this.eye.set(s * (60 - share * 3), 8.5, 17);
      this.look.lerpVectors(this.look.set(s * 36, 1.6, 0), this.shownBall, 0.55);
      this.look.y = 1.8;
    } else {
      this.eye.set(s * (this.kind === "rink" ? 57 : 58), this.kind === "rink" ? 9.4 : 8.4, 11 - share * 2);
      this.look.lerpVectors(this.look.set(s * 30, 1.2, -1), this.shownBall, 0.5);
      this.look.y = 1.4;
    }
  }

  /* ── Every frame ── */

  draw(dt, now) {
    this.shownBall ??= new Vector3();
    this.cast(dt);
    this.followBall(dt);
    this.record();
    if (this.pending) { this.startHighlight(this.pending); this.pending = null; }
    this.direct(dt);
    if (this.replayAt != null) this.playback(this.replayAt);
    else {
      for (const actor of this.actors.values()) {
        actor.root.visible = !this.blocks(actor);
        if (actor.root.visible) this.dress(actor, actor.pose);
        else { this.numbers.hide(actor.slot); this.shadows.set(actor.slot, 0, 0, 0); }
      }
      // Anyone the replay brought back leaves again.
      this.slots.forEach((actor, i) => { if (actor && !this.players.includes(actor.player)) { actor.root.visible = false; this.numbers.hide(i); this.shadows.set(i, 0, 0, 0); } });
      this.shownBall.copy(this.ballAt);
      this.ballSeen = !this.ball.hidden;
      this.shownSpin = this.spin;
    }
    this.numbers.flush();

    const { r, flat } = BALLS[this.kind];
    this.ballMesh.visible = this.ballSeen;
    this.ballMesh.position.copy(this.shownBall);
    if (this.kind === "gridiron") {
      const inAir = this.ball.flight || this.replayAt != null;
      this.ballMesh.rotation.set(0, this.heading2 ?? 0, 0);
      this.ballMesh.rotateX(Math.PI / 2 - (inAir ? 0.15 : 0.1));
      if (inAir) this.ballMesh.rotateY(this.shownSpin * 0.5);
    } else if (!flat) this.ballMesh.rotation.set(this.shownSpin * 0.7, this.shownSpin * 0.13, 0);
    this.shadows.set(SLOTS, this.shownBall.x, this.shownBall.z, this.ballSeen ? r * 3.6 / (1 + this.shownBall.y * 0.06) : 0);
    this.shadows.flush();
    const flying = Boolean(this.ball.flight) || this.replayAt != null;
    this.trail.mesh.visible = this.ballSeen && flying && !this.still && this.kind !== "court";
    this.trail.update(this.shownBall, this.stage.camera.position, flying);

    if (this.marks) {
      this.marks.forEach((mesh, i) => {
        mesh.visible = this.marker != null && this.replayAt == null;
        if (mesh.visible) mesh.position.x = this.marker - 50 + (i ? this.toGo ?? 8.2 : 0);
        if (i && Math.abs(mesh.position.x) > 41) mesh.visible = false;
      });
    }
    this.confetti.update(dt * Math.min(2, this.brisk));
    this.boards.update(dt, this.still);
    this.quiet += dt;
    if (this.cheer > 0) this.quiet = 0;
    if (this.quiet > 9 && !this.still && ["diamond", "pitch", "gridiron"].includes(this.kind)) { this.crowd.startWave(); this.quiet = 0; }
    this.crowd.update(dt, this.still ? 0 : Math.min(1, this.cheer * 1.5), this.cheerFor);
    this.beacon.intensity = this.lamp > 0 ? 900 * this.lamp * (0.55 + 0.45 * Math.sin(now / 55)) : 0;
    this.beacon.position.set(Math.sign(this.shownBall.x) * 49, 8, 0);
    if (this.stage.tier.shadows) {
      const wide = this.shot === "hero" || this.shot === "replay";
      const [sx, sz] = wide ? [this.look.x, this.look.z] : [this.focus.x, 0];
      if (this.plan.indoor) {
        this.sun.position.set(sx - 14, 60, sz + 26); this.sun.target.position.set(sx, 0, sz);
        this.fitShadow(44);
      } else shadeAround(this.sun, sx, sz, 46, this.stage.tier.shadows);
      this.sun.target.updateMatrixWorld();
    }
    this.stage.frame(now);
  }

  fitShadow(reach) {
    const { shadow } = this.sun;
    if (shadow.camera.right === reach) return;
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 140 });
    shadow.camera.updateProjectionMatrix();
    shadow.mapSize.setScalar(this.stage.tier.shadows);
    shadow.normalBias = 0.04;
  }

  /** The score and clock for the big screen. */
  report(frame) { this.screen.show(frame); }

  dispose() {
    super.dispose();
    cancelAnimationFrame(this.frameId);
    SHARED.uCut.value = this.cut;
    this.crowd.dispose();
    this.scene.traverse((node) => {
      if (node.isInstancedMesh) node.dispose();
      node.geometry?.dispose();
      const { material } = node;
      if (material && !material.name?.startsWith("kit-")) { if (material.map && !material.map.userData?.kept) material.map.dispose(); material.dispose(); }
    });
    this.stage.destroy();
    this.wipe.remove();
    this.tag.remove();
  }
}
