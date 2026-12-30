/** The tint of a window: a film over the pane that takes some of each colour from whatever is behind it, and adds none. */
import { MeshBasicMaterial, MultiplyBlending, PlaneGeometry } from "../../../vendor/three.bundle.js";

const films = new Map();
/** Lay a film of `color` (the share of light it lets through) over a pane `w` × `h`, just in front of `at`. */
export function paneTint(p, w, h, color, at, opts = {}) {
  if (!films.has(color)) films.set(color, Object.assign(new MeshBasicMaterial({ color, blending: MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, fog: false, toneMapped: false }), { name: "window-film" }));
  return p.own(new PlaneGeometry(w, h), films.get(color), { at, ...opts });
}
