/**
 * The golf telecast in 3D: the golfer being followed on the green, a gallery on
 * the bank and the Strip behind. Every hole on their card is one putt, holed or
 * missed as the card says.
 */
import { HemisphereLight, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "../../vendor/three.bundle.js";
import { act, Athlete, kitOf, P, Shadows } from "../gfx/athletes.js";
import { links } from "../gfx/grounds.js";
import { eveningScene, palms, shadeAround } from "../gfx/horse-grounds.js";
import { SHARED } from "../gfx/kit.js";
import { Stage } from "../gfx/stage.js";
import { Crowd } from "../gfx/stands.js";
import { reducedMotion } from "../settings.js";
import { lookOf } from "./sports-art.js";

const TALL = 1.86;
const TROUSERS = ["#2c3350", "#d8cbb0", "#3a3a44", "#7d6a50"];
/** Where each putt is hit from, and where the camera watches it. */
const SPOTS = [
  { ball: [-3.6, 2.6], eye: [-6.9, 1.75, 7.6], look: [-1.3, 1.25, 0] },
  { ball: [3.4, 3.2], eye: [6.4, 1.6, 8.2], look: [1.2, 1.3, 0.4] },
  { ball: [-4.4, -0.6], eye: [-2.2, 2.3, 9.2], look: [-1.9, 1.3, -0.5] },
  { ball: [2.2, 4.6], eye: [-2.4, 1.45, 8.9], look: [0.9, 1.25, 1] },
];
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v) => Math.min(1, Math.max(0, v));

/** @param {HTMLElement} host @param {string} name the golfer who is followed */
export function createGreen(host, name) {
  const stage = new Stage(host, { fov: 34 });
  stage.canvas.removeAttribute("tabindex");
  stage.canvas.setAttribute("aria-hidden", "true");
  stage.canvas.classList.add("pitch__canvas");
  host.prepend(stage.canvas);
  const cut = SHARED.uCut.value;
  SHARED.uCut.value = 0;
  const still = reducedMotion();

  const { scene, sun } = eveningScene();
  scene.add(new HemisphereLight(0xf2f0ff, 0x6a6a50, 0.55));
  const { group, seats, flag } = links();
  const crowd = new Crowd(stage.renderer, seats, { size: 1.72, colors: [["#5b3c69", "#e2ac4a"], ["#2f6a66", "#f3eee3"]], seed: 9 });
  scene.add(group, crowd.mesh, palms([[-27, -20, 2.1], [-33, -12, 2.4], [27, -21, 2.2], [33, -15, 1.9], [-38, -30, 2.6], [12, -36, 2.4], [-8, -38, 2.2], [44, -26, 2.5]]));

  const { skin, hair, style, kit } = lookOf(name);
  const look = { shirt: kit, trim: "#f3eee3", shorts: TROUSERS[name.length % 4], shade: "#cfc6ba", sock: TROUSERS[name.length % 4], boot: "#f3eee3", hat: name.length % 2 ? "#f3eee3" : kit, brim: true, skin, hair, hairstyle: style };
  const golfer = new Athlete(kitOf("green", look, { gear: "club" }), TALL);
  const shadows = new Shadows(2, { strength: 0.7 });
  const ball = new Mesh(new SphereGeometry(0.055, 14, 10), new MeshStandardMaterial({ color: 0xffffff, emissive: 0x4a4a46, roughness: 0.4 }));
  ball.castShadow = true;
  scene.add(golfer.root, shadows.mesh, ball);
  const shade = () => shadeAround(sun, 0, 0, 13, stage.tier.shadows);
  stage.onTier = shade;
  stage.setScene(scene, "outdoor");
  shade();

  let putt = null;
  let clock = 0;
  let last = performance.now();
  let cheer = 0;
  let frameId = 0;
  const eye = new Vector3();
  const target = new Vector3();

  function aim(spot) {
    const [x, z] = spot.ball;
    const far = Math.hypot(x, z);
    const [dx, dz] = [-x / far, -z / far];
    const turn = Math.atan2(-dz, dx);
    // Beside the ball, with the left shoulder to the hole.
    return { turn, far, dx, dz, x: x - Math.sin(turn) * 0.62, z: z - Math.cos(turn) * 0.62 };
  }

  const draw = (now) => {
    frameId = requestAnimationFrame(draw);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    if (putt) {
      putt.t += dt;
      const { spot, line, strokes, seconds, wait } = putt;
      const t = still ? 1 : putt.over ? 1 : clamp((putt.t - wait) / Math.max(0.1, seconds - wait));
      // Address, stroke, roll: the ball is off the putter at 0.34 and gets there at 0.94.
      const swing = clamp((t - 0.12) / 0.4);
      const roll = clamp((t - 0.34) / 0.6);
      const gone = 1 - (1 - roll) ** 2.1;
      const made = strokes <= 0;
      const reach = made ? line.far : line.far + (strokes > 1 ? 1.5 : 0.7);
      const off = made ? 0 : 0.24 * putt.way * ease(roll);
      const bend = Math.sin(gone * Math.PI) * 0.16 * putt.way;
      const at = reach * gone;
      ball.position.set(spot.ball[0] + line.dx * at - line.dz * (off + bend), 0.055, spot.ball[1] + line.dz * at + line.dx * (off + bend));
      ball.rotation.set(at * 9, 0, 0);
      const sunk = made && roll >= 1;
      ball.position.y -= sunk ? 0.2 : 0;
      ball.visible = !sunk;
      const done = roll >= 1;
      if (done && !putt.told) { putt.told = true; if (made) cheer = Math.max(cheer, strokes < 0 ? 1 : 0.35); }
      const pose = !done ? null : strokes < 0 ? "cheer" : strokes > 0 ? "slump" : null;
      const { x, z, turn } = line;
      golfer.update(dt, { x, z, y: 0, turn: done ? Math.atan2(eye.x - x, eye.z - z) + 0.3 : turn }, (g) => {
        act(g, { kind: "green", t: clock, phase: 0.6, stride: 0, pace: 0, pose, move: swing < 1 && !done ? "club" : null, u: swing, ready: null, power: 0.2 });
        // The head stays down until the ball is well on its way.
        if (!done && swing >= 1) { g[P.head] = 0.2; g[P.head + 1] = 0.75; }
      }, 13);
      shadows.set(0, x, z, TALL * 1.25);
      shadows.set(1, ball.position.x, ball.position.z, ball.visible ? 0.24 : 0);
      shadows.flush();
    }
    cheer = Math.max(0, cheer - dt * 0.5);
    crowd.update(dt, still ? 0 : cheer, null);
    const cloth = flag.geometry.attributes.position;
    for (let i = 0; i < cloth.count; i += 1) { const x = cloth.getX(i); cloth.setZ(i, still ? 0 : Math.sin(clock * 5 - x * 7) * 0.09 * x / 0.72); }
    cloth.needsUpdate = true;
    const spot = putt?.spot ?? SPOTS[0];
    const pull = Math.max(1, 1.45 / (stage.width / stage.height));
    target.set(...spot.look);
    eye.set(...spot.eye).sub(target).multiplyScalar(pull);
    if (!still && putt) eye.multiplyScalar(1.05 - Math.min(0.09, putt.t * 0.03));
    eye.add(target);
    stage.camera.position.copy(eye);
    stage.camera.lookAt(target);
    stage.frame(now);
  };
  frameId = requestAnimationFrame(draw);

  return {
    /**
     * @param {number} hole @param {number} strokes against par for the one being followed
     * @param {number} seconds until the putt has to be over
     */
    play(hole, strokes, seconds) {
      const spot = SPOTS[hole % SPOTS.length];
      putt = { spot, line: aim(spot), strokes, seconds: seconds * 0.8, wait: Math.min(0.25, seconds * 0.1), t: 0, way: hole % 3 ? 1 : -1 };
      golfer.fresh = true;
      cheer *= 0.4;
    },
    /** The round is over; the winner is told apart from everybody else. */
    finish(won) {
      const spot = SPOTS[1];
      putt = { spot, line: aim(spot), strokes: won ? -1 : 1, seconds: 1, wait: 0, t: 0, way: 1, over: true };
      golfer.fresh = true;
      cheer = 1;
    },
    dispose() {
      cancelAnimationFrame(frameId);
      SHARED.uCut.value = cut;
      crowd.dispose();
      scene.traverse((node) => { if (node.isInstancedMesh) node.dispose(); node.geometry?.dispose(); if (node.material?.map && node.receiveShadow) node.material.map.dispose(); });
      stage.destroy();
    },
  };
}
