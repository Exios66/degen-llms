/** The roulette wheel in 3D: lacquered bowl, brass frets and turret, a ball with weight. */
import {
  BoxGeometry, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, OctahedronGeometry, PlaneGeometry, PointLight, Scene, SphereGeometry, SpotLight, Vector2, Vector3,
} from "../../vendor/three.bundle.js";
import { canvasTexture, fbm } from "../gfx/kit.js";
import { Stage } from "../gfx/stage.js";
import { drawPockets } from "./wheel-2d.js";
import { BOWL, POCKET } from "./wheel-motion.js";

/** World units for the bowl's radius. */
const R = 4;
const FELT = { green: 0x0a4a4a, wine: 0x5a1428, navy: 0x182f55, black: 0x1f1a26 };

function woodTexture() {
  return canvasTexture("wheel-wood", 1024, 256, (g, w, h) => {
    const image = g.createImageData(w, h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        // Grain runs round the bowl, as it does on a turned blank.
        const flow = fbm((x / w) * 6, (y / h) * 9, { octaves: 3, period: 6, seed: 5 });
        const grain = fbm((x / w) * 12, (y / h) * 70 + flow * 14, { octaves: 3, period: 12, seed: 11 });
        const k = 0.45 + grain * 0.75;
        const i = (y * w + x) * 4;
        image.data[i] = Math.min(255, 150 * k);
        image.data[i + 1] = Math.min(255, 72 * k * (0.86 + flow * 0.25));
        image.data[i + 2] = Math.min(255, 34 * k * (0.8 + flow * 0.3));
        image.data[i + 3] = 255;
      }
    }
    g.putImageData(image, 0, 0);
  }, { repeat: true });
}

const pocketTexture = () => canvasTexture("wheel-pockets", 2048, 2048, (g, w) => { g.translate(w / 2, w / 2); drawPockets(g, w * 0.4995); }, { aniso: 16 });

const turned = (profile, segments = 148) => new LatheGeometry(profile.map(([r, y]) => new Vector2(r * R, y * R)), segments);

/** Seen from above: clockwise angles, as in wheel-motion.js. */
const place = (angle, r, y) => new Vector3(Math.sin(angle) * r * R, y * R, -Math.cos(angle) * r * R);

function buildWheel() {
  const wood = new MeshPhysicalMaterial({ map: woodTexture(), roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.1 });
  const brass = new MeshStandardMaterial({ color: 0xd9a043, metalness: 1, roughness: 0.2, envMapIntensity: 1.5 });
  const bright = new MeshStandardMaterial({ color: 0xffd27a, metalness: 1, roughness: 0.12, envMapIntensity: 1.6 });
  const shadowed = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; return mesh; };

  const bowl = new Group();
  bowl.add(shadowed(new Mesh(turned([
    [1.05, -0.3], [1.075, -0.12], [1.085, 0.02], [1.075, 0.1], [1.045, 0.145], [1, 0.155], [0.955, 0.145], [0.925, 0.115],
    [0.91, 0.07], [0.895, 0.047], [0.865, 0.045], [0.83, 0.03], [0.74, -0.012], [0.68, -0.042], [0.672, -0.09],
  ]), wood)));
  bowl.add(shadowed(new Mesh(turned([[0.99, 0.154], [0.995, 0.166], [1.012, 0.166], [1.018, 0.152]]), brass)));
  bowl.add(shadowed(new Mesh(turned([[0.92, 0.1], [0.913, 0.104], [0.906, 0.092], [0.908, 0.072]]), brass)));
  for (let i = 0; i < 8; i += 1) {
    const stop = shadowed(new Mesh(new OctahedronGeometry(1), bright));
    const angle = (i / 8) * Math.PI * 2 + 0.2;
    stop.scale.set(...(i % 2 ? [0.2, 0.06, 0.055] : [0.055, 0.06, 0.2]));
    stop.position.copy(place(angle, BOWL.stops, 0.004));
    stop.rotation.set(0, -angle, 0);
    bowl.add(stop);
  }

  const rotor = new Group();
  const face = turned([[BOWL.rotor, -0.044], [BOWL.numbers + 0.002, -0.07], [BOWL.numbers, -0.112], [BOWL.cone, -0.112]], 222);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / (2 * BOWL.rotor * R) + 0.5, 0.5 - position.getZ(i) / (2 * BOWL.rotor * R));
  const pockets = new Mesh(face, new MeshPhysicalMaterial({ map: pocketTexture(), roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.7 }));
  pockets.receiveShadow = true;
  rotor.add(pockets);
  rotor.add(new Mesh(turned([[BOWL.rotor + 0.004, -0.06], [BOWL.rotor + 0.004, -0.04], [BOWL.rotor - 0.004, -0.04]]), brass));
  rotor.add(new Mesh(turned([[BOWL.numbers + 0.004, -0.069], [BOWL.numbers, -0.063], [BOWL.numbers - 0.005, -0.069], [BOWL.numbers - 0.005, -0.11]]), brass));

  const frets = new InstancedMesh(new BoxGeometry(0.03, 0.05 * R, (BOWL.numbers - BOWL.cone) * R), bright, 37);
  const matrix = new Matrix4();
  for (let i = 0; i < 37; i += 1) {
    const angle = (i + 0.5) * POCKET;
    matrix.makeRotationY(-angle).setPosition(place(angle, (BOWL.numbers + BOWL.cone) / 2, -0.09));
    frets.setMatrixAt(i, matrix);
  }
  frets.castShadow = true;
  rotor.add(frets);

  rotor.add(shadowed(new Mesh(turned([[BOWL.cone, -0.115], [BOWL.cone, -0.06], [BOWL.cone - 0.008, -0.054], [0.3, -0.008], [0.14, 0.034], [0.1, 0.04]]), wood)));
  rotor.add(new Mesh(turned([[BOWL.cone + 0.002, -0.06], [BOWL.cone - 0.004, -0.05], [BOWL.cone - 0.014, -0.05]]), brass));
  rotor.add(shadowed(new Mesh(turned([
    [0.13, 0.036], [0.128, 0.05], [0.1, 0.058], [0.06, 0.075], [0.044, 0.1], [0.05, 0.128], [0.066, 0.142], [0.066, 0.156],
    [0.046, 0.17], [0.03, 0.19], [0.026, 0.215], [0.04, 0.236], [0.044, 0.256], [0.032, 0.276], [0.012, 0.288], [0, 0.29],
  ], 64), bright)));
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const arm = shadowed(new Mesh(new CylinderGeometry(0.045, 0.06, 0.2 * R, 14), brass));
    arm.position.copy(place(angle, 0.14, 0.142));
    arm.rotation.set(Math.PI / 2, 0, angle);
    const knob = shadowed(new Mesh(new SphereGeometry(0.115, 20, 14), bright));
    knob.position.copy(place(angle, 0.25, 0.142));
    rotor.add(arm, knob);
  }
  return { bowl, rotor };
}

export function createSolidWheel(host, { felt = "green" } = {}) {
  const stage = new Stage(host, { fov: 27 });
  stage.canvas.removeAttribute("tabindex");
  const scene = new Scene();
  const { bowl, rotor } = buildWheel();
  const ball = new Mesh(new SphereGeometry(BOWL.ball * R, 28, 20), new MeshPhysicalMaterial({ color: 0xfffaf0, roughness: 0.16, clearcoat: 1, envMapIntensity: 1.2 }));
  ball.castShadow = true;
  const table = new Mesh(new PlaneGeometry(60, 60), new MeshStandardMaterial({ color: FELT[felt] ?? FELT.green, roughness: 0.95 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.3 * R;
  table.receiveShadow = true;

  const key = new SpotLight(0xffe2b8, 520, 40, 0.5, 0.7);
  key.position.set(-4, 13, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  const cool = new PointLight(0x5fd6d2, 60, 30);
  cool.position.set(9, 5, -6);
  scene.add(table, bowl, rotor, ball, key, key.target, cool);
  stage.setScene(scene, "indoor");

  const eye = new Vector3();
  const look = new Vector3();
  const wide = new Vector3(0, -0.1, 0.1);
  const aim = (close, at) => {
    const { width = 1, height = 1 } = stage;
    // Far enough back that the whole bowl fits a tall frame as well as a wide one.
    const back = 18.6 * Math.max(1, 1.02 / (width / height));
    const tilt = 1.06 + close * 0.06;
    look.copy(wide);
    if (at) look.lerp(at, close * 0.62);
    eye.set(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(back * (1 - close * 0.44)).add(look);
    stage.camera.position.copy(eye);
    stage.camera.lookAt(look);
  };

  let shown = null;
  const painter = {
    /** Weak hardware shows a still wheel between spins. */
    get idles() { return stage.tierName !== "low"; },
    draw(state) {
      shown = state;
      const { rotor: turn, ball: at, close = 0 } = state;
      rotor.rotation.y = -turn;
      ball.visible = Boolean(at);
      if (at) ball.position.copy(place(at.angle, at.r, at.y));
      aim(close, at && ball.position);
      stage.frame(performance.now());
    },
    dispose() {
      scene.traverse((node) => { node.geometry?.dispose(); node.material?.dispose?.(); });
      stage.destroy();
    },
  };
  // Resizing wipes the canvas, and a still wheel would stay wiped.
  stage.onResize = () => { if (shown) painter.draw(shown); };
  return painter;
}
