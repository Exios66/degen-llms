/**
 * Head-and-shoulders and full-length portraits of the resort's people, drawn into ordinary 2D canvases by one small shared renderer: a photographer's
 * studio with a large soft light, a white card for the shadows and a lamp from behind.
 */
import {
  BoxGeometry, Color, CustomToneMapping, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, Scene, Vector3, WebGLRenderer,
} from "../../vendor/three.bundle.js";
import { SHARED } from "./kit.js";
import { Person } from "./people.js";
import { ROOM } from "./traced/light.js";
import "./traced/tone.js";
import { webglAvailable } from "./webgl.js";

let studio = null;

/** What eyes, satin and jewellery mirror: [x, y, z, w, h, d, colour, strength]. */
const SOFTBOXES = [[-5, 5, 6, 3, 4, 0.3, 0xfff0e0, 9], [5, 3, 4, 0.6, 5, 0.3, 0xffffff, 4], [0, 8, 0, 6, 0.3, 4, 0xfff6ea, 6], [6, 2, -5, 0.4, 5, 4, 0xe8f0ff, 4], [-7, 1, -4, 0.4, 5, 4, 0xe8f0ff, 3]];

function reflections(renderer) {
  const room = new Scene();
  room.background = new Color(0x35343a);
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
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const key = new DirectionalLight(0xfff0de, 2.7);
  key.position.set(-1.9, 3.4, 3.2); key.target.position.set(0, 1.2, 0);
  key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.2, bottom: -1.3, near: 0.5, far: 8 });
  const back = new DirectionalLight(0xe6eeff, 1.3);
  back.position.set(2.6, 2.6, -2.8);
  scene.add(key, key.target, back, new HemisphereLight(0xeef0f6, 0x8a7a70, 1.05));
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.7;
  studio = { renderer, scene, camera: new PerspectiveCamera(24, 1, 0.1, 30) };
  return studio;
}

/** Height of the middle against the eyes, distance and lens, in metres and degrees. */
const FRAMES = {
  bust: { low: 0.1, dist: 2.7, fov: 12 },
  face: { low: 0.015, dist: 2.2, fov: 8.6 },
  full: { low: 0.74, dist: 5, fov: 24 },
};

/** Each canvas's last wish; one photograph after another, since there is one studio. */
const wishes = new WeakMap();
let line = Promise.resolve(); let rest = 0;

/**
 * The picture that is on the canvas stays until the new one is done.
 * @param {HTMLCanvasElement} canvas
 * @param {object} look see people.js
 * @param {{ frame?: "bust"|"face"|"full", turn?: number, pose?: string, time?: number, faces?: HTMLCanvasElement[] }} [options] `faces` receives the same picture once for each of FACES
 * @returns {Promise<void>}
 */
export function paintPortrait(canvas, look, options = {}) {
  // Each check opens a context of its own and browsers keep only a few, so ask once.
  if (!studio && !webglAvailable()) { paintFlat(canvas, look); return Promise.resolve(); }
  const wish = {}; wishes.set(canvas, wish); const current = () => wishes.get(canvas) === wish;
  const person = new Person(look, { best: true });
  line = line.then(() => (current() ? paintStudio(canvas, person, options, current) : undefined)).catch((error) => { console.warn("A portrait failed.", error); if (current()) paintFlat(canvas, look); }).finally(() => person.dispose());
  return line;
}

/** Mouth shut, ajar and open, and eyes shut: all that a picture needs to speak. */
const FACES = [{ open: 0, round: 0 }, { open: 1 }, { open: 2 }, { open: 0, round: 0, lids: 2 }];
const SHUT = /[mbpfv.,!?;:\s]/i; const WIDE = /[aoáäöå]/i;

/**
 * A portrait that speaks: its lips follow the letters as they appear, and now and then it blinks. Whoever wants no motion gets the still picture.
 * @param {HTMLCanvasElement} canvas @param {object} look @param {{ still?: boolean }} [options]
 * @returns {{ say(letter: string): void, hush(): void, stop(): void }}
 */
export function speakingPortrait(canvas, look, { still = false } = {}) {
  const faces = []; paintPortrait(canvas, look, still ? {} : { faces }); let shown = 0; let mouth = 0; let last = 0; let timer = 0; let wait = 0;
  const show = (n) => { if (n === shown || !faces[n]) return; shown = n; const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(faces[n], 0, 0); };
  const blink = (shut) => { show(shut ? 3 : mouth); timer = setTimeout(blink, shut ? 130 : 2200 + ((wait += 1733) % 2900), !shut); };
  if (!still) timer = setTimeout(blink, 2600, true);
  return {
    // Lips take their time: a letter that comes sooner than they can follow is passed over.
    say(letter) { const now = performance.now(); if (now - last < 85) return; last = now; mouth = SHUT.test(letter) ? 0 : WIDE.test(letter) ? 2 : 1; if (shown !== 3) show(mouth); },
    hush() { mouth = 0; if (shown !== 3) show(0); },
    stop() { clearTimeout(timer); },
  };
}

const eye = new Vector3();
async function paintStudio(canvas, person, { frame = "bust", turn = -0.28, pose = "idle", time = 1, faces = null }, current) {
  await person.ready; if (!current()) return;
  clearTimeout(rest);
  const { renderer, scene, camera } = getStudio();
  const { low, dist, fov } = FRAMES[frame]; const middle = Math.max(0.5, person.eyes - low * (person.look.height ?? 1));
  camera.aspect = canvas.width / canvas.height;
  camera.fov = fov;
  camera.position.set(0, middle + 0.06, dist * Math.max(1, 0.78 / camera.aspect));
  camera.lookAt(0, middle, 0);
  camera.updateProjectionMatrix();
  person.pose = pose; person.face(turn, true); person.watch(...eye.copy(camera.position).setY(person.eyes).toArray());
  for (let i = 0; i < 24; i += 1) person.update(0.05, time + i * 0.05, 0);
  // Nobody is photographed blinking.
  person.still?.();
  // Whoever leans on one leg still stands in the middle of the picture.
  const head = frame === "full" ? null : person.between("eyeL", "eyeR", eye); if (head) { const drop = head.y - person.eyes; camera.position.x += head.x * 0.85; camera.position.y += drop; camera.lookAt(head.x * 0.85, middle + drop, 0); }
  scene.add(person.root);
  // Taken twice as large where it is small, so that hair ends softly.
  const fine = canvas.width * canvas.height < 1.1e6 ? 2 : 1; renderer.setSize(canvas.width * fine, canvas.height * fine, false);
  const cut = SHARED.uCut.value; const traced = ROOM.uTraced.value;
  SHARED.uCut.value = 0; ROOM.uTraced.value = 0;
  const take = (onto) => { renderer.render(scene, camera); const ctx = onto.getContext("2d"); ctx.clearRect(0, 0, onto.width, onto.height); ctx.imageSmoothingQuality = "high"; ctx.drawImage(renderer.domElement, 0, 0, onto.width, onto.height); };
  try {
    take(canvas); const { state } = person.skin ?? {};
    if (faces && state) for (const face of FACES) { person.expression = { ...state, ...face }; take(faces[faces.push(Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height })) - 1]); }
  } finally { SHARED.uCut.value = cut; ROOM.uTraced.value = traced; person.root.removeFromParent(); }
  // The studio's copy of the pictures is large: nobody needs it while no portraits are taken.
  rest = setTimeout(() => { const old = studio; studio = null; if (!old) return; old.scene.environment?.dispose(); old.renderer.dispose(); old.renderer.forceContextLoss(); }, 25000);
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
