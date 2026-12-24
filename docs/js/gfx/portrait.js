/**
 * Head-and-shoulders and full-length portraits of the character rig, drawn into
 * ordinary 2D canvases by one small shared renderer.
 */
import {
  ACESFilmicToneMapping, BoxGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, PMREMGenerator,
  SRGBColorSpace, Scene, WebGLRenderer,
} from "../../vendor/three.bundle.js";
import { SHARED } from "./kit.js";
import { webglAvailable } from "./webgl.js";
import { Person } from "./people.js";

let studio = null;

/** Softboxes for eyes, satin and jewellery to reflect: [x, y, z, w, h, d, colour, strength]. */
const SOFTBOXES = [[-5, 5, 6, 3, 4, 0.3, 0xffe2bc, 7], [5, 3, 4, 0.6, 5, 0.3, 0xffb0c8, 4], [0, 8, 0, 6, 0.3, 4, 0xffe8cc, 5], [6, 2, -5, 0.4, 5, 4, 0xff8ab0, 3], [-7, 1, -4, 0.4, 5, 4, 0x8ab8e8, 2]];

function reflections(renderer) {
  const room = new Scene();
  room.background = new Color(0x2c2028);
  const box = new BoxGeometry(1, 1, 1);
  for (const [x, y, z, w, h, d, color, strength] of SOFTBOXES) {
    const lamp = new Mesh(box, new MeshBasicMaterial({ color }));
    lamp.material.color.multiplyScalar(strength);
    lamp.position.set(x, y, z);
    lamp.scale.set(w, h, d);
    room.add(lamp);
  }
  const baker = new PMREMGenerator(renderer);
  const { texture } = baker.fromScene(room, 0.03);
  baker.dispose();
  box.dispose();
  room.children.forEach((lamp) => lamp.material.dispose());
  return texture;
}

function getStudio() {
  if (studio && !studio.renderer.getContext().isContextLost()) return studio;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new Scene();
  const key = new DirectionalLight(0xffe0b8, 2.6);
  key.position.set(-2.4, 3.2, 3.4);
  const rim = new DirectionalLight(0xff7ab0, 2.2);
  rim.position.set(3, 2.2, -2.6);
  scene.add(key, rim, new HemisphereLight(0xd8d8ff, 0x8a5444, 1.35));
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.6;
  studio = { renderer, scene, camera: new PerspectiveCamera(24, 1, 0.1, 30) };
  return studio;
}

const FRAMES = {
  bust: { y: 1.2, dist: 2.5 },
  face: { y: 1.31, dist: 1.62 },
  full: { y: 0.87, dist: 4.1 },
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} look see people.js
 * @param {{ frame?: "bust"|"face"|"full", turn?: number, pose?: string, time?: number }} [options]
 */
export function paintPortrait(canvas, look, options = {}) {
  // Each check opens a context of its own and browsers keep only a few, so ask once.
  if (!studio && !webglAvailable()) { paintFlat(canvas, look); return; }
  paintStudio(canvas, look, options);
}

function paintStudio(canvas, look, { frame = "bust", turn = -0.28, pose = "idle", time = 1 } = {}) {
  const { renderer, scene, camera } = getStudio();
  const person = new Person(look);
  person.pose = pose;
  person.face(turn, true);
  person.update(0.016, time, 0);
  scene.add(person.root);
  const { y, dist } = FRAMES[frame];
  const h = look.height ?? 1;
  camera.aspect = canvas.width / canvas.height;
  camera.position.set(0, y * h + 0.1, dist * Math.max(1, 0.78 / camera.aspect));
  camera.lookAt(0, y * h, 0);
  camera.updateProjectionMatrix();
  renderer.setSize(canvas.width, canvas.height, false);
  const cut = SHARED.uCut.value;
  SHARED.uCut.value = 0;
  renderer.render(scene, camera);
  SHARED.uCut.value = cut;
  person.root.removeFromParent();
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(renderer.domElement, 0, 0);
}

const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, "0").slice(-6)}`;

/** A plain drawn bust for browsers without WebGL. */
function paintFlat(canvas, look) {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  const s = Math.min(w, h * 0.8);
  ctx.clearRect(0, 0, w, h);
  const oval = (x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
  oval(w / 2, h, s * 0.42, s * 0.34, hex(look.color ?? 0x24222e));
  oval(w / 2, h * 0.4, s * 0.31, s * 0.33, hex(look.hair ?? 0x2a1c18));
  oval(w / 2, h * 0.46, s * 0.26, s * 0.27, hex(look.skin ?? 0xe0ac84));
  for (const side of [-1, 1]) oval(w / 2 + side * s * 0.1, h * 0.47, s * 0.028, s * 0.045, "#17121a");
}
