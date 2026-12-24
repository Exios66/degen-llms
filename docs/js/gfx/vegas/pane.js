/**
 * Window panes that show Las Vegas (props side). A pane is flat geometry with one shared material for each side of the building; the picture behind it
 * is drawn by the room (window.js), so a prop costs nothing until somebody lives there, and pages without rooms never load the town.
 *
 *   cityPane(p, w, h, { at, rot, horizon });              // in a prop: the horizon lies `horizon` above the prop's own floor
 *   cityPane(p, 0, 0, { round: 1.5, at, horizon, side: "west" });
 *
 * The town is as good as endlessly far off, so a pane looks it up by direction alone, from the camera through that point of the glass. Seen from a walking
 * guest the frame slides over a view that stays where it is, and close to the glass there is more of it. The walk's camera hangs high over the room and
 * looks down: a true horizon would lie above every window. It is laid at `horizon` instead, unless the camera (in photo mode) is lower than that itself.
 */
import { CircleGeometry, DataTexture, Float32BufferAttribute, HalfFloatType, PlaneGeometry, ShaderMaterial, Vector3, Vector4 } from "../../../vendor/three.bundle.js";

/** Which way one looks out of each side of the walk's plan; north is up the screen. */
const INTO = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

/** Dusk without a town, for a prop shown outside its room. */
let blank = null;
export function nobodyHome() {
  if (!blank) { blank = new DataTexture(new Uint16Array([0x3266, 0x2e66, 0x3666, 0x3c00]), 1, 1, undefined, HalfFloatType); blank.needsUpdate = true; }
  return blank;
}

const sides = new Map();
/** The glass on one side of the building: its material and the uniforms a room's window.js fills. */
export function glassOn(side = "north") {
  if (sides.has(side)) return sides.get(side);
  const [x, z] = INTO[side];
  const uniforms = {
    tCity: { value: nobodyHome() },
    /** The part of the view in the picture, as tangents: left, right, bottom, top. */
    uRange: { value: new Vector4(-1, 1, -0.4, 0.3) },
    /** How large the town is drawn (1 as the eye would see it), and how near the camera may come before the view stops growing. */
    uLens: { value: 1 }, uNearest: { value: 6 },
    /** The tint of the glass and how bright it lets the town be: indoors by day a sunlit wall must not flare like a lamp, by night the lamps should. */
    uTint: { value: 1 }, uKnee: { value: 0.8 },
    uInto: { value: new Vector3(x, 0, z) },
  };
  const material = new ShaderMaterial({
    uniforms, fog: false,
    vertexShader: `attribute float level; varying vec3 vAt; varying float vLevel;
      void main() {
        vec4 p = vec4(position, 1.0), l = vec4(position.x, level, position.z, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; l = instanceMatrix * l;
        #endif
        p = modelMatrix * p; vAt = p.xyz; vLevel = (modelMatrix * l).y; gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `uniform sampler2D tCity; uniform vec4 uRange; uniform float uLens, uNearest, uTint, uKnee; uniform vec3 uInto; varying vec3 vAt; varying float vLevel;
      void main() {
        vec3 d = vAt - cameraPosition; float real = max(dot(d, uInto), 0.1), away = max(real, uNearest);
        // Below the floor is the camera of the polished floor's reflection.
        float high = abs(cameraPosition.y), eye = min(vLevel, high);
        // A window seen from above is foreshortened; the town stretches to match, so that its proportions stay true on the screen.
        float slant = real / length(vec2(real, high - eye));
        vec2 at = vec2(dot(d, vec3(-uInto.z, 0.0, uInto.x)), (vAt.y - eye) * slant) / (away * uLens);
        vec3 town = texture2D(tCity, (at - uRange.xz) / (uRange.yw - uRange.xz)).rgb * uTint;
        float most = max(town.r, max(town.g, town.b)), over = max(most - uKnee, 0.0);
        if (over > 0.0) town *= (uKnee + over / (1.0 + over * 4.0 / uKnee)) / most;
        gl_FragColor = vec4(town, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  material.name = `vegas-pane-${side}`;
  const glass = { material, uniforms };
  sides.set(side, glass);
  return glass;
}

/** Glass `w` by `h`, or the upper half of a disc of radius `round`, in a prop being built. */
export function cityPane(p, w, h, { side = "north", horizon = h / 2, round = 0, ...opts } = {}) {
  const geometry = round ? new CircleGeometry(round, 36, 0, Math.PI) : new PlaneGeometry(w, h);
  geometry.setAttribute("level", new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(horizon), 1));
  return p.own(geometry, glassOn(side).material, opts);
}
