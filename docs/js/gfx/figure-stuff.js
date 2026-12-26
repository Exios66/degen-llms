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

/** Skin, hair and clothes of somebody made of cubes; `map` and `size` are the picture of their colours (figure-vox.js). @param {{ map: { value: object }, size: { value: Vector2 } }} colours @param {{ plain?: boolean }} [options] */
export function cubeStuff({ map, size }, { plain = false } = {}) {
  const material = new MeshStandardMaterial(); Object.assign(material, { name: "folk", roughness: 1, metalness: 1, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <common>", CUBE_HEAD).replace("#include <lights_physical_fragment>", CUBE_STUFF); };
  material.customProgramCacheKey = () => `folk:${plain}`; return cubed(figureMaterial(material, { kind: "mixed" }), { atlas: { map, size }, fine: !plain, hollow: true });
}
