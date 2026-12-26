/**
 * How a cube looks: a material of the traced rooms (worldMaterial) or of people (figureMaterial) gets the colours of a file of cubes, and each cube its edge.
 *   const material = cubed(worldMaterial(new MeshStandardMaterial(), { cut: true }), { atlas });        geometry from vox-file.js
 * Near the eye a cube has a dark joint and a rounded rim that catches the light, a shade of its own, and gold leans a little from cube to cube, so that it glitters.
 * All of it fades before it would shimmer. Roughness, metal, glow and lacquer come with the geometry: one material draws everything.
 *   `fine: false`   for low graphics: joints and shades, no rims and no glitter
 * A tone marked `dye` takes the colour of the instance (InstancedMesh and BatchedMesh, setColorAt) or of the corners.
 */
import { MeshStandardMaterial, Vector4 } from "../../../vendor/three.bundle.js";
import { BITS } from "./vox-file.js";

/** Width of a joint in cubes, how dark it is, width of the rim, how far it leans. One set for all cubes there are. */
export const EDGE = { value: new Vector4(0.07, 0.5, 0.11, 0.6) };

const VERT_HEAD = `#include <common>
  attribute vec4 _cell, _look; attribute vec2 _texel; varying vec2 vTexel; varying vec3 vCube; varying vec4 vLook; varying vec2 vOwn;`;
const VERT_BODY = `#include <begin_vertex>
  { int bits = int(_cell.w + 0.5); float grain = float(bits & 1) + 1.0; int side = (bits / ${BITS.side}) & 7; vTexel = _texel * 0.5; vLook = _look;
    vCube = vec3(_cell.xy / grain, floor(_cell.z / grain) + float(side) * 37.0); vOwn = vec2(float((bits / ${BITS.vary}) & 15) / 50.0, float((bits / ${BITS.tilt}) & 15) / 15.0);
    // Rectangles overlap by a quarter of a dot of the screen, or light would come through where three of them meet.
    vec4 here = vec4(transformed, 1.0);
    #ifdef USE_BATCHING
      here = batchingMatrix * here;
    #endif
    #ifdef USE_INSTANCING
      here = instanceMatrix * here;
    #endif
    float over = length((modelViewMatrix * here).xyz) * 2.5e-4; vec3 along = side < 2 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), up = side == 2 || side == 3 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    transformed += (along * (float((bits / ${BITS.u}) & 1) * 2.0 - 1.0) + up * (float((bits / ${BITS.v}) & 1) * 2.0 - 1.0)) * over; }`;
const VERT_COLOR = `#include <color_vertex>
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR) || defined(USE_BATCHING_COLOR)
    vColor.rgb = mix(vec3(1.0), vColor.rgb, float((int(_cell.w + 0.5) / ${BITS.dye}) & 1));
  #endif`;

const HEAD = `#include <common>
  varying vec2 vTexel; varying vec3 vCube; varying vec4 vLook; varying vec2 vOwn; uniform sampler2D tCubes; uniform vec2 uCubes; uniform vec4 uEdge;
  /** A highlight up to "most" stays as it is, a brighter one comes to half as much again at the utmost: a cube shines, it does not burn. */
  vec3 cubeCalm(vec3 light, float most) { float l = dot(light, vec3(0.2126, 0.7152, 0.0722)); return l > most ? light * (most * (1.5 - 0.5 * exp(2.0 * (most - l) / most)) / l) : light; }
  float cubeFar = 0.0, cubeJoint = 0.0; vec2 cubeWide; vec3 cubeDice, cubeTone;
  vec3 dice(vec3 p) { vec3 q = fract(p * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
  /** How much of a dot of the screen lies in joints, lines of this width at every whole number: exact, so nothing flickers. */
  float joints(vec2 p, vec2 w, float wide) { vec2 a = p + 0.5 * w + wide * 0.5, b = p - 0.5 * w + wide * 0.5; vec2 c = (floor(a) + min(fract(a) / wide, 1.0) - floor(b) - min(fract(b) / wide, 1.0)) * wide / w; return 1.0 - (1.0 - clamp(c.x, 0.0, 1.0)) * (1.0 - clamp(c.y, 0.0, 1.0)); }`;
const TONE = `#include <map_fragment>
  { // Sharp dots near the eye, their edges one dot of the screen wide; far away the mean of many.
    vec2 dx = dFdx(vTexel), dy = dFdy(vTexel), wide = max(abs(dx) + abs(dy), 1e-4), seam = floor(vTexel + 0.5), at = seam + clamp((vTexel - seam) / wide, -0.5, 0.5); float most = 24.0 / max(24.0, max(length(dx), length(dy)));
    vec4 tone = textureGrad(tCubes, at / uCubes, dx * most / uCubes, dy * most / uCubes);
    cubeWide = max(fwidth(vCube.xy), 1e-5); cubeFar = max(cubeWide.x, cubeWide.y); cubeDice = dice(vec3(floor(vCube.xy), floor(vCube.z + 0.5)) + 0.5); cubeJoint = joints(vCube.xy, cubeWide, uEdge.x);
    // Cubes of two or three dots of the screen would beat with it like a net before the eye: there the joints are only a mean shade.
    cubeJoint = mix(cubeJoint, 1.0 - (1.0 - uEdge.x) * (1.0 - uEdge.x), smoothstep(0.2, 0.45, cubeFar));
    tone.rgb *= 1.0 + (cubeDice.x - 0.5) * 2.0 * vOwn.x * (1.0 - smoothstep(0.25, 0.7, cubeFar)); cubeTone = tone.rgb;
    // On pale stone the same line is far more to the eye than on wood: there it is half as dark, or a pillar before the lens looks like squared paper.
    diffuseColor.rgb *= tone.rgb * (1.0 - uEdge.y * mix(1.0, 0.45, smoothstep(0.35, 0.7, dot(tone.rgb, vec3(0.2126, 0.7152, 0.0722)))) * cubeJoint);
    #ifdef CUBE_HOLLOW
      roomHollow = tone.a;
    #endif
  }`;
const LEAN = `#include <clearcoat_normal_fragment_maps>
  #ifdef CUBE_FINE
  { float near = 1.0 - smoothstep(0.06, 0.24, cubeFar), all = 1.0 - smoothstep(0.35, 1.0, cubeFar); 
    if (all > 0.0) {
      vec2 e = fract(vCube.xy) - 0.5, rim = smoothstep(0.5 - uEdge.z - cubeWide, vec2(0.5), abs(e)) * sign(e) * uEdge.w * near; vec2 lean = rim + (cubeDice.yz - 0.5) * vOwn.y * 0.22 * all;
      vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 dx = dFdx(vCube.xy), dy = dFdy(vCube.xy); vec3 across = cross(py, normal), up = cross(normal, px); vec3 T = across * dx.x + up * dy.x, B = across * dx.y + up * dy.y; float big = max(dot(T, T), dot(B, B));
      if (big > 0.0) { normal = normalize(normal + (T * lean.x + B * lean.y) * inversesqrt(big));
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normal;
        #endif
      }
    }
  }
  #endif`;

const CALM = `#include <lights_fragment_end>
  { float most = mix(0.7, 1.5, vLook.y); reflectedLight.directSpecular = cubeCalm(reflectedLight.directSpecular, most); reflectedLight.indirectSpecular = cubeCalm(reflectedLight.indirectSpecular, most * 1.3);
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect = cubeCalm(clearcoatSpecularDirect, 0.9); clearcoatSpecularIndirect = cubeCalm(clearcoatSpecularIndirect, 1.2);
    #endif
  }`;

/** @param {MeshStandardMaterial} material @param {{ atlas: import("./vox-file.js").Atlas, fine?: boolean, hollow?: boolean }} options `hollow`: the file brings the dark in hollows (for what has no lightmap) */
export function cubed(material, { atlas, fine = true, hollow = false }) {
  const first = material.onBeforeCompile; const key = Object.hasOwn(material, "customProgramCacheKey") ? material.customProgramCacheKey() : "";
  material.defines = { ...material.defines, CUBES: 1, ...(fine ? { CUBE_FINE: 1 } : {}), ...(hollow ? { CUBE_HOLLOW: 1 } : {}) }; material.metalness = 1; material.roughness = 1; material.userData.cubes = true;
  material.onBeforeCompile = (shader, renderer) => {
    first?.call(material, shader, renderer); Object.assign(shader.uniforms, { tCubes: atlas.map, uCubes: atlas.size, uEdge: EDGE });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", VERT_HEAD).replace("#include <begin_vertex>", VERT_BODY).replace("#include <color_vertex>", VERT_COLOR);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", HEAD).replace("#include <map_fragment>", TONE)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  roughnessFactor = vLook.x; metalnessFactor = vLook.y;")
      .replace("#include <clearcoat_normal_fragment_maps>", LEAN)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += cubeTone * vLook.z * 16.0;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n  #ifdef USE_CLEARCOAT\n    material.clearcoat *= vLook.w;\n  #endif")
      .replace("#include <lights_fragment_end>", CALM);
  };
  material.customProgramCacheKey = () => `cubes:${key}`; return material;
}
