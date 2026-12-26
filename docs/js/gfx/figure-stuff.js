/**
 * What people are made of: cubes (voxel/cubes.js), lit through figureMaterial (traced/light.js), so a traced room lights them, and an old room's lamps do too.
 *
 *   cubeStuff({ map, size }, { plain })      somebody's skin, hair and clothes, or what they wear and carry: one material and one draw, the colours in a small picture
 */
import { MeshStandardMaterial } from "../../vendor/three.bundle.js";
import { figureMaterial } from "./traced/light.js";
import { cubed } from "./voxel/cubes.js";

/** Skin and hair are told by how rough they are (STUFFS in scripts/realism/voxel/people.py). */
const CUBE_HEAD = `#include <common>
  float fgSkin = 0.0, fgCloth = 0.0, fgHair = 0.0, fgEye = 0.0; vec3 fgFibre = vec3(0.0, 1.0, 0.0);`;
const CUBE_STUFF = `
  fgSkin = step(abs(vLook.x - 0.62), 0.003); fgHair = step(abs(vLook.x - 0.5), 0.003); fgCloth = 1.0 - max(fgSkin, fgHair); fgFibre = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  // The light a traced room keeps for its people comes from all round; faces want a side it comes from. The coves are above and in front.
  if (uTraced > 0.5) { vec3 key = normalize((viewMatrix * vec4(-0.45, 0.6, 0.66, 0.0)).xyz); float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); diffuseColor.rgb *= mix(0.62, 1.08, smoothstep(-0.95, 0.5, up)) * mix(0.8, 1.1, smoothstep(-0.6, 0.8, dot(normal, key))); }
  #include <lights_physical_fragment>
  if (fgSkin > 0.0) material.specularColor *= 0.75; if (fgHair > 0.0) { material.specularColor *= 0.45; material.specularF90 *= 0.4; }`;

/** The light on skin, in means of the room. */
const SKIN_LIGHT = "1.4";
/** Beside a fire or a floodlight skin stays below this (1 is a white wall in full light), so that eyes, brows and mouth can always be read. */
const SKIN_MOST = "1.1";

/** Skin, hair and clothes of somebody made of cubes; `map` and `size` are the picture of their colours (figure-vox.js). @param {{ map: { value: object }, size: { value: Vector2 } }} colours @param {{ plain?: boolean }} [options] */
export function cubeStuff({ map, size, normals }, { plain = false } = {}) {
  const material = new MeshStandardMaterial(); Object.assign(material, { name: "folk", roughness: 1, metalness: 1, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <common>", CUBE_HEAD).replace("#include <lights_physical_fragment>", CUBE_STUFF); };
  material.customProgramCacheKey = () => `folk:${plain}`; const done = cubed(figureMaterial(material, { kind: "mixed" }), { atlas: { map, size }, fine: !plain, hollow: true }); if (!normals) return done;
  // Each cube is lit as the smooth form it lies on, and its joints are quiet: a fine net on cloth, hardly to be seen on skin.
  const cubes = done.onBeforeCompile; const name = done.customProgramCacheKey(); done.customProgramCacheKey = () => `${name}:form`; done.onBeforeCompile = (shader, renderer) => {
    cubes.call(done, shader, renderer); shader.uniforms.tForm = normals;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  varying vec3 vFormX, vFormY, vFormZ;").replace("#include <project_vertex>", `#include <project_vertex>
  { mat3 part = mat3(modelViewMatrix);
    #ifdef USE_SKINNING
      part = part * mat3(skinMatrix);
    #endif
    vFormX = cross(part[1], part[2]); vFormY = cross(part[2], part[0]); vFormZ = cross(part[0], part[1]); }`);
    const swap = (from, to) => { if (!shader.fragmentShader.includes(from)) console.error("figure-stuff.js: cubes.js has changed:", from); shader.fragmentShader = shader.fragmentShader.replace(from, to); };
    swap("#include <common>", "#include <common>\n  varying vec3 vFormX, vFormY, vFormZ; uniform sampler2D tForm; vec3 formNormal; float formQuiet = 1.0, formHollow = 1.0;");
    swap("cubeTone = tone.rgb;", "cubeTone = tone.rgb; { vec4 form = textureGrad(tForm, vTexel / uCubes, dx * most / uCubes, dy * most / uCubes); vec3 f = form.xyz * 2.0 - 1.0; formHollow = form.a; formNormal = normalize(f.x * vFormX + f.y * vFormY + f.z * vFormZ); formQuiet = mix(0.5, 0.14, step(abs(vLook.x - 0.62), 0.003)); }");
    swap("roomHollow = tone.a;", "roomHollow = formHollow;");
    // A face keeps its colour wherever somebody stands and however near one is: half of the light on skin is the room's own mean, and it is hardly tinted.
    swap("outgoingLight = min(outgoingLight, vec3(uMost));", "if (uTraced > 0.5 && fgSkin > 0.5) { vec3 own = max(cubeTone, vec3(0.012)); vec3 fell = outgoingLight / own; float much = max(roomLum(fell), 1e-4); float even = min(mix(much, uMean * SKIN_LIGHT, 0.45), uMean * SKIN_LIGHT * 1.35); outgoingLight = own * mix(fell / much, vec3(0.96, 1.0, 1.06), 0.7) * even / pow(1.0 + pow(even / SKIN_MOST, 4.0), 0.25); }\n outgoingLight = min(outgoingLight, vec3(uMost));".replaceAll("SKIN_LIGHT", SKIN_LIGHT).replaceAll("SKIN_MOST", SKIN_MOST));
    swap("(1.0 - uEdge.y * ", "(1.0 - uEdge.y * formQuiet * "); swap("#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\n  normal = formNormal;"); swap("* uEdge.w * near", "* uEdge.w * formQuiet * near");
  };
  return done;
}
