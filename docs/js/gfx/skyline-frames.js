/**
 * The ray-traced Las Vegas (skyline.js) in a frame: behind the window panes of a 3D room, live on a page, or once as a canvas.
 *
 *   const out = cityWindow("foundation_room", { pane: [-1.3, 1.3, -0.5, 0.3], width, height });   // tangents left, right, bottom, top of an upright pane
 *   out.draw(renderer, clock);  material.map = out.texture;  out.dispose();
 *   const canvas = await cityPicture("foundation_room", { width, height, clock, fov: 34, up: -3 });   // complete, at full size; without WebGL too
 *
 * `place` is a key of PLACES (vegas/data.js) or a spot { x, y, ground, eye, bearing }; `eye` and `bearing` in the options win over the place's own.
 * `fov` counts from top to bottom, `up` is how many degrees the eye looks above the level.
 */
import { ACESFilmicToneMapping, HalfFloatType, PerspectiveCamera, Scene, WebGLRenderTarget, WebGLRenderer } from "../../vendor/three.bundle.js";
import { HALO_SCALE, SHARED } from "./kit.js";
import { pictureFor, drawFlat } from "./skyline-sums.js";
import { Skyline } from "./skyline.js";
import { PLACES } from "./vegas/data.js";
import { PHASE_CLOCK, hourAt, newHour } from "./vegas/hours.js";

export { PHASE_CLOCK };

const RAD = Math.PI / 180;

/** Scene, camera and city for one frame; `shoot` draws it with any renderer into whatever target is set. */
export function still(place, { width, height, fov = 34, up = fov * 0.2, pane = null, ...options }) {
  const city = new Skyline(place, { lens: 1, dip: 0, soft: 1, ...options }); const scene = new Scene(); scene.add(city.group);
  const camera = new PerspectiveCamera(fov, width / height, 0.1, 600);
  if (pane) { const [l, r, b, t] = pane.map((v) => v * 0.1); camera.projectionMatrix.makePerspective(l, r, t, b, 0.1, 600); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
  else camera.rotation.x = up * RAD;
  camera.updateMatrixWorld();
  return {
    city, scene, camera,
    /** Sets the hour, draws, and puts back whatever the page itself is showing. */
    shoot(hour, time, tall, draw, calm = SHARED.uCalm.value) {
      const [at, still_, halo] = [SHARED.uTime.value, SHARED.uCalm.value, HALO_SCALE.value];
      try { SHARED.uTime.value = time; SHARED.uCalm.value = calm; HALO_SCALE.value = tall / 2; city.show(hour); city.tick(time); draw(); } finally { SHARED.uTime.value = at; SHARED.uCalm.value = still_; HALO_SCALE.value = halo; }
    },
  };
}

/** The view as a texture for the window panes of a 3D room. */
export function cityWindow(place, { width = 1024, height = 512, every = 0.004, samples = 0, ...options } = {}) {
  const { city, scene, camera, shoot } = still(place, { width, height, quality: "medium", ...options });
  const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples }); const hour = newHour(); let last = -1;
  return {
    texture: target.texture, city, hour,
    draw(renderer, clock, time = SHARED.uTime.value, force = false) {
      if (!force && last >= 0 && Math.abs(clock - last) < every) return false;
      last = clock; const before = renderer.getRenderTarget(); const auto = renderer.autoClear; const shadows = renderer.shadowMap.autoUpdate;
      shoot(hourAt(clock, hour), time, height, () => { renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(target); renderer.render(scene, camera); });
      renderer.setRenderTarget(before); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shadows;
      return true;
    },
    dispose() { target.dispose(); city.dispose(); },
  };
}

/** A renderer as every page picture uses it: the pictures bring their own tone curve, so there is nothing to put over them. */
export function pageRenderer(options = {}) {
  const renderer = new WebGLRenderer({ antialias: false, ...options }); renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; return renderer;
}

/** A picture of the town as a canvas, once every layer it needs has arrived. `time` is the second of the moving lights it catches. */
export async function cityPicture(place, { width = 960, height = 540, clock = PHASE_CLOCK[2], time = 40, ...options } = {}) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height; const hour = hourAt(clock); let renderer = null;
  try { renderer = pageRenderer({ preserveDrawingBuffer: true }); } catch { /* No WebGL: the sums are done on the processor. */ }
  if (!renderer) { const spot = typeof place === "string" ? PLACES[place] : place; const { fov = 34, up = fov * 0.2, bearing = spot.bearing } = options; return drawFlat(canvas, pictureFor({ ...spot, eye: options.eye ?? spot.eye, bearing }, typeof place === "string" ? place : options.name), hour, { fov, up, bearing }); }
  const { city, scene, camera, shoot } = still(place, { width, height, quality: "high", ...options }); city.show(hour);
  try { await city.whole; shoot(hour, time, height, () => { renderer.setSize(width, height, false); renderer.render(scene, camera); }); canvas.getContext("2d").drawImage(renderer.domElement, 0, 0); } finally { city.dispose(); renderer.dispose(); renderer.forceContextLoss(); }
  return canvas;
}
