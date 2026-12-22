/**
 * Head-and-shoulders and full-length portraits of the character rig, drawn into
 * ordinary 2D canvases by one small shared renderer.
 */
import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight, PerspectiveCamera, SRGBColorSpace, Scene, WebGLRenderer,
} from "../../vendor/three.bundle.js";
import { SHARED } from "./kit.js";
import { webglAvailable } from "./webgl.js";
import { Person } from "./people.js";

let studio = null;

function getStudio() {
  if (studio) return studio;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new Scene();
  const key = new DirectionalLight(0xffe0b8, 3);
  key.position.set(-2.4, 3.2, 3.4);
  const rim = new DirectionalLight(0xff7ab0, 2.2);
  rim.position.set(3, 2.2, -2.6);
  scene.add(key, rim, new HemisphereLight(0xc4d0ff, 0x6a3a30, 1.5));
  studio = { renderer, scene, camera: new PerspectiveCamera(24, 1, 0.1, 30) };
  return studio;
}

const FRAMES = {
  bust: { y: 1.22, dist: 2.7 },
  face: { y: 1.33, dist: 1.75 },
  full: { y: 0.86, dist: 5.1 },
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} look see people.js
 * @param {{ frame?: "bust"|"face"|"full", turn?: number, pose?: string, time?: number }} [options]
 */
export function paintPortrait(canvas, look, options = {}) {
  if (!webglAvailable()) { paintFlat(canvas, look); return; }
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
