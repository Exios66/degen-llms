/**
 * How light falls in a traced room: on what stands still from its lightmap, on people and on small loose things from the light volume,
 * and on both the shadows of the people, reflections of the room itself and, out of doors, the sharp light of the sun.
 *
 *   worldMaterial(material, { mirror, cut, glass, relief })     for a MeshStandard or MeshPhysicalMaterial of the room (materials.js makes them)
 *   figureMaterial(material, { kind })                          for people: "skin" | "hair" | "eye" | "cloth" | "leather" | "metal"
 *   ROOM                                                        the uniforms all of them share; TracedLight (room-light.js) writes them
 *
 * All light is linear and exposed as in the city's pictures: 1 is a white wall in full light. three.js counts irradiance, which is pi times that.
 * In a room of the old kind (`ROOM.uTraced` 0) a figure's material is an ordinary one, lit by the lamps of the scene.
 */
import { Color, Data3DTexture, HalfFloatType, LinearFilter, RGBAFormat, ShaderChunk, Vector2, Vector3, Vector4 } from "../../../vendor/three.bundle.js";
import { SHARED } from "../kit.js";
import { BRIGHTEST } from "./tone.js";

/** An empty volume, so that the sampler always has something to read. */
function still() {
  const map = new Data3DTexture(new Uint16Array(16), 1, 1, 4); map.format = RGBAFormat; map.type = HalfFloatType; map.minFilter = map.magFilter = LinearFilter; map.needsUpdate = true; return map;
}
export const NO_VOLUME = still();

export const ROOM = {
  uTraced: { value: 0 },
  /** Depth of the light: how much farther apart bright and dark places stand than they were traced (0 as traced), and how many times brighter than the middle of the room a place must be to stay as it is; `deep` in room.json. */
  uDeep: { value: new Vector2(0, 1) },
  /** Light volume: one block of points for red, green, blue (level and slope) and one for the share of the sun that is seen. */
  tVolume: { value: NO_VOLUME }, uVolMin: { value: new Vector3() }, uVolCell: { value: new Vector3(1, 1, 1) }, uVolSize: { value: new Vector3(1, 1, 1) }, uVolHeights: { value: new Vector4(0, 1, 2, 3) },
  /** The sun of the two daylights that are due, as they were traced: where it stands and what it sends to a white wall that faces it, times the share of that daylight. */
  uSunA: { value: new Vector3(0, 1, 0) }, uSunB: { value: new Vector3(0, 1, 0) }, uSunALight: { value: new Color(0) }, uSunBLight: { value: new Color(0) },
  /** The walls the reflections are thrown on, the point they were taken from, and how bright it is there. */
  uBoxMin: { value: new Vector3() }, uBoxMax: { value: new Vector3() }, uEye: { value: new Vector3() }, uMean: { value: 0.3 },
  /** From where to where light on a sheet counts as sun, as a share of what the sun alone would send there; `sunFrom` in room.json. Under a low sun the sky lights the ground half as much as the sun does, and is not to be taken for it.
   *  A third number, if a room gives one, is the light of open shade as the same share: a figure's shadow then takes away whatever lies above it, so that half lit spots neither turn dark nor keep a bright rim. */
  uSunFrom: { value: new Vector3(0.35, 0.85, 0) },
  /** How dark a figure's shadow is where no sun makes it. */
  uShade: { value: 0.4 },
  /** Walls the camera may stand behind (west, east, south) and how much of what hangs on their inner side is then left out; a wall itself has no back. */
  uWalls: { value: new Vector4(0, 0, 0, 0) },
  /** Three groups of lights that blink or run. */
  uLive: { value: [new Color(0), new Color(0), new Color(0)] },
  /** The most a surface sends out: less in the pictures that the room mirrors, where the sun's glint in a rail would light everything (tone.js, BRIGHTEST). */
  uMost: { value: BRIGHTEST },
  /** Under water (voxel/sea.js, `sea` in room.json; 0 everywhere else): how strongly the net of light from the waves plays over what is lit, how fine it is and its time; the colour the water takes on behind the pane at uPaneAt (z), and how fast. */
  uNet: { value: new Vector4(0, 0.4, 0, 0) }, uDepths: { value: new Vector4(0, 0, 0, 0) }, uPaneAt: { value: 0 },
};

const VERT_HEAD = `#include <common>
  varying vec3 vRoomAt;
  #ifdef ROOM_DETAIL
    varying vec2 vMetres;
  #endif
  #ifdef ROOM_SPREAD
    attribute vec4 _LMST;
  #endif
  #ifdef ROOM_HOLLOW
    attribute float _ao; varying float vHollow;
  #endif
  #ifdef ROOM_MIXED
    attribute vec4 _pbr; attribute vec3 tint; varying vec4 vMixed; attribute float away; varying float vAway;
  #endif`;
const VERT_BODY = `#include <fog_vertex>
  { vec4 roomAt = vec4(transformed, 1.0);
    #ifdef USE_BATCHING
      roomAt = batchingMatrix * roomAt;
    #endif
    #ifdef USE_INSTANCING
      roomAt = instanceMatrix * roomAt;
    #endif
    vRoomAt = (modelMatrix * roomAt).xyz; }
  #ifdef ROOM_DETAIL
    vMetres = uv;
  #endif
  #if defined(ROOM_SPREAD) && defined(USE_LIGHTMAP)
    vLightMapUv = vLightMapUv * _LMST.xy + _LMST.zw;
  #endif
  #ifdef ROOM_HOLLOW
    vHollow = _ao;
  #endif
  #ifdef ROOM_MIXED
    vMixed = _pbr; vAway = away; vColor.rgb *= mix(vec3(1.0), tint, step(0.75, _pbr.w));
  #endif`;

const HEAD = `#include <common>
  varying vec3 vRoomAt;
  uniform mediump sampler3D tVolume; uniform vec3 uVolMin, uVolCell, uVolSize, uSunA, uSunB, uSunALight, uSunBLight, uBoxMin, uBoxMax, uEye; uniform vec4 uVolHeights; uniform vec3 uSunFrom;
  uniform float uTraced, uMean, uShade, uCut, uMost;
  #ifdef ROOM_GIVES
    uniform float uGone;
  #endif
  uniform vec2 uDeep; uniform vec3 uFocus; uniform vec4 uWalls, uNet, uDepths; uniform float uPaneAt;
  /** How open a place is that has no lightmap: 1 but in the hollows of things made of cubes (js/gfx/voxel). */
  float roomHollow = 1.0;
  struct RoomLight { vec4 r, g, b, v; };
  /** The light that passes through a place in the room. */
  RoomLight roomLight(vec3 p) {
    vec4 h = uVolHeights; float y = p.y <= h.x ? 0.0 : p.y <= h.y ? (p.y - h.x) / (h.y - h.x) : p.y <= h.z ? 1.0 + (p.y - h.y) / (h.z - h.y) : 2.0 + (p.y - h.z) / (h.w - h.z);
    y = clamp(y, 0.0, uVolSize.y - 1.0) + 0.5; vec2 q = ((p.xz - uVolMin.xz) * uVolCell.xz + 0.5) / uVolSize.xz; float d = uVolSize.y * 4.0;
    return RoomLight(texture(tVolume, vec3(q, y / d)), texture(tVolume, vec3(q, (y + uVolSize.y) / d)), texture(tVolume, vec3(q, (y + uVolSize.y * 2.0) / d)), texture(tVolume, vec3(q, (y + uVolSize.y * 3.0) / d)));
  }
  /** What a white surface that faces n shows of it. Level and slope are enough: where one lamp rules, the curve is that of one lamp, and nothing goes below black. */
  float facing(vec4 c, vec3 n) {
    float l = length(c.yzw), r = clamp(l / (2.0 * max(c.x, 1e-5)), 0.0, 1.0), q = 0.5 + 0.5 * dot(n, c.yzw / max(l, 1e-5)), p = 1.0 + 2.0 * r, a = (1.0 - r) / (1.0 + r);
    return max(c.x, 0.0) * (a + (1.0 - a) * (p + 1.0) * pow(max(q, 0.0), p));
  }
  vec3 roomFacing(RoomLight l, vec3 n) { return vec3(facing(l.r, n), facing(l.g, n), facing(l.b, n)); }
  /** A reflection hits a wall of the room, not something endlessly far away. */
  vec3 roomReflect(vec3 d) {
    vec3 a = (uBoxMin - vRoomAt) / d, b = (uBoxMax - vRoomAt) / d, far = max(a, b); float k = max(min(min(far.x, far.y), far.z), 0.0);
    return vRoomAt + d * k - uEye;
  }
  float roomLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  /** Pools of light under the lamps, dark in the corners; see ROOM.uDeep. */
  vec3 roomDeep(vec3 c) { return c * clamp(pow(max(roomLum(c) / max(uMean * uDeep.y, 1e-4), 1e-3), uDeep.x), 0.35, 1.08); }
  /** Light that waves gather into a net, 0.7 to about 2 times what falls; it comes from above and slides a little down the walls. */
  float roomNet(vec3 p, vec3 n) {
    vec2 at = mod((p.xz + p.y * vec2(0.31, 0.22)) * uNet.y * 6.2831853, 6.2831853) - 250.0, i = at; float c = 1.0;
    for (int k = 0; k < 4; k++) { float s = uNet.z * (1.0 - 3.5 / float(k + 1)); i = at + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(at.x / (sin(i.x + s) / 0.005), at.y / (cos(i.y + s) / 0.005))); }
    return 1.0 + uNet.x * (0.35 + 0.65 * max(n.y, 0.0)) * (clamp(pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0), 0.0, 1.5) * 1.5 - 0.3);
  }`;

const swap = (text, from, to) => { if (!text.includes(from)) console.error("traced/light.js: three.js has changed its shaders:", from); return text.replace(from, to); };
/** Reflections thrown on the walls. `envMapRotation` turns three.js' left-handed cube round, so it goes on last. */
const INTO_WORLD = "reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );";
const ENV = swap(ShaderChunk.envmap_physical_pars_fragment, INTO_WORLD, `${INTO_WORLD} if (uTraced > 0.5) reflectVec = normalize(roomReflect(reflectVec + 1e-5));`);

/** The scene's one lamp of a traced room is the sun: its shadow is kept aside, since it darkens more than its own light. `then` is what becomes of the lamp's light. */
const CALL = "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );";
const sunning = (then) => {
  const all = ShaderChunk.lights_fragment_begin; const at = all.indexOf("#if ( NUM_DIR_LIGHTS > 0 )"); const seen = "directLight.color *= ( directLight.visible && receiveShadow ) ?";
  let block = swap(all.slice(at), seen, "if (receiveShadow) figureShade ="); block = block.replace(/(if \(receiveShadow\) figureShade = getShadow\([^;]*?) : 1\.0;/, "$1; directLight.color *= figureShade;"); return all.slice(0, at) + swap(block, CALL, then);
};
/** On lightmapped things the sun's light is in the map already; only its glint is added, where it is not in the shade of something. */
const GLINT = sunning(`directLight.color *= sunlit; { vec3 had = reflectedLight.directDiffuse; ${CALL} reflectedLight.directDiffuse = had; }`);
const SUNNED = sunning(`directLight.color *= sunlit; ${CALL}`);
const FIGURED = sunning(`directLight.color *= mix(1.0, sunlit, uTraced); ${CALL}`);

/** Lacquer seen edge-on, or a little past it at a silhouette: three.js takes all light from below it and gives none back, which leaves black dots. */
const COAT = `
  #ifdef USE_CLEARCOAT
    { vec3 toEye = normalize(vViewPosition); float slope = dot(clearcoatNormal, toEye); if (slope < 0.06) clearcoatNormal = normalize(clearcoatNormal + toEye * (0.06 - slope)); }
  #endif`;

/** Fine structure closer than a texture reaches: a tile of small bumps, its slope in r and g, its height in b. */
const DETAIL_HEAD = `
  #ifdef ROOM_DETAIL
    varying vec2 vMetres; uniform sampler2D tDetail; uniform vec3 uDetail; float detailHeight = 0.5;
  #endif
  #ifdef ROOM_MIRROR
    uniform sampler2D tMirror; uniform mat4 uMirrorMatrix; uniform float uMirror, uMirrorOwn, uMirrorReach;
  #endif
  #ifdef ROOM_GLASS
    uniform float uPane;
  #endif
  #ifdef ROOM_HOLLOW
    varying float vHollow;
  #endif
  #ifdef ROOM_MIXED
    varying vec4 vMixed; varying float vAway;
  #endif
  #ifdef ROOM_LIVE
    uniform sampler2D tLive; uniform vec2 uLiveCode; uniform vec3 uLive[3];
  #endif`;
const DETAIL_NORMAL = `#include <normal_fragment_maps>
  vec3 smoothNormal = normal;
  #ifdef ROOM_DETAIL
    { // Slopes of the tile, laid along the surface by the way its metres run on the screen; none on what is polished, and gone where the tile would be finer than the dots.
      vec2 at = vMetres * uDetail.x; vec3 t = texture2D(tDetail, at).rgb, t2 = texture2D(tDetail, at * 0.173 + 0.37).rgb; vec2 s = ((t.xy - 0.5) + (t2.xy - 0.5) * 0.25) * 2.0 * uDetail.y * smoothstep(0.08, 0.5, roughnessFactor); detailHeight = t.z;
      vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 dx = dFdx(vMetres), dy = dFdy(vMetres);
      vec3 across = cross(py, normal), up = cross(normal, px); vec3 T = across * dx.x + up * dy.x, B = across * dx.y + up * dy.y; float big = max(dot(T, T), dot(B, B)); float inv = big > 0.0 ? inversesqrt(big) : 0.0;
      normal = normalize(normal - (T * s.x + B * s.y) * inv); roughnessFactor = clamp(roughnessFactor + (detailHeight - 0.5) * uDetail.z, 0.03, 1.0);
    }
  #endif`;

const WORLD_MAPS = `
  vec3 bareNormal = transformNormalByInverseViewMatrix(smoothNormal, viewMatrix), finalNormal = transformNormalByInverseViewMatrix(normal, viewMatrix); vec3 fallen;
  #if defined( RE_IndirectDiffuse )
    #ifdef USE_LIGHTMAP
      fallen = baked;
      #ifdef ROOM_RELIEF
        { RoomLight l = roomLight(vRoomAt + bareNormal * 0.4); fallen *= clamp(roomLum(roomFacing(l, finalNormal)) / max(roomLum(roomFacing(l, bareNormal)), 1e-4), 0.45, 1.7); }
      #endif
    #else
      fallen = roomFacing(near_, finalNormal);
      #ifdef ROOM_HOLLOW
        fallen *= vHollow;
      #endif
      fallen *= roomHollow;
    #endif
    #ifdef USE_LIGHTMAP
      // Where the sun lies, a figure takes the sun away; elsewhere it stands in the way of the lamps over it.
      vec3 taken = sunFallen * sunlit; vec3 rest = max(fallen - taken * (1.0 - figureShade), fallen * 0.1);
      // Half shade holds less sun than is taken there, and would be left deep blue: what remains is never much bluer than what fell.
      rest.rg = max(rest.rg, rest.b * min(vec2(0.80, 0.90), fallen.rg / max(fallen.b, 1e-4))); fallen = rest; fallen *= 1.0 - uShade * (1.0 - figureShade) * (1.0 - sunlit) * max(bareNormal.y, 0.0);
    #else
      fallen *= 1.0 - uShade * 0.6 * (1.0 - figureShade) * (1.0 - sunlit);
    #endif
    fallen = roomDeep(fallen); if (uNet.x > 0.0) fallen *= roomNet(vRoomAt, finalNormal); irradiance = fallen * PI;
  #endif
  #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
    // A dark corner does not mirror the bright hall: reflections fall off with the light that reaches the place, less so the more polished it is.
    float reached = clamp(roomLum(fallen) / max(uMean, 1e-4), 0.0, 1.15); reached = mix(1.0, reached, 0.35 + 0.5 * material.roughness);
    vec3 iblRadiance = getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * reached;
    #ifdef USE_ALPHATEST
      iblRadiance *= 0.08;     // leaves stand among leaves: they mirror each other, not the hall
      material.specularF90 = 0.06;     // and a card seen along its edge, or a little past it, is no mirror either: that made leaves grey
    #endif
    // Metal lives on the dark next to the bright; the picture of the hall round it is too soft for that, so what differs from the mean is brought out.
    { float metal = metalnessFactor * smoothstep(0.6, 0.3, material.roughness); if (metal > 0.01) { float lit = roomLum(iblRadiance) / max(uMean, 1e-4); iblRadiance *= mix(1.0, clamp(pow(max(lit, 1e-3), 0.9) * 0.92, 0.12, 2.2), metal);
      #ifdef ROOM_HOLLOW
        iblRadiance *= mix(1.0, vHollow * vHollow, metal);
      #endif
      iblRadiance *= mix(1.0, roomHollow * roomHollow, metal);
    } }
    #if defined(ROOM_MIRROR) && defined(CUBES)
      // three.js lets the sky lamp shine in polish as well (getIndirectLightRadiance): one even grey over the whole floor, in which nothing mirrored and no dark stone could be seen.
      if (bareNormal.y > 0.9 && vRoomAt.y > -0.06 && vRoomAt.y < uMirrorReach) radiance *= 1.0 - clamp(uMirrorOwn, 0.0, 1.0);
    #endif
    #ifdef ROOM_MIRROR
      if (uMirror > 0.5) {
        vec4 at = uMirrorMatrix * vec4(vRoomAt, 1.0); vec4 seen;
        #ifdef CUBES
          // How flat one looks, 0 from above to 1. What is mirrored steeply hangs high over the stone and is seen soft, or a lamp lies on the floor like a sheet of paper; the cubes' own lean would only tear it.
          float flatly = 1.0 - clamp(normalize(cameraPosition - vRoomAt).y, 0.0, 1.0), soft = 1.0 - smoothstep(0.4, 0.72, flatly); vec2 there = at.xy / at.w, by = vec2(0.6, 1.0) * mix(0.0012, 0.022, soft); float blur = material.roughness * 9.0 + 2.0 * soft;
          seen = 0.28 * textureLod(tMirror, there, blur) + 0.18 * (textureLod(tMirror, there + by * vec2(1.0, 0.35), blur) + textureLod(tMirror, there + by * vec2(-0.35, 1.0), blur) + textureLod(tMirror, there + by * vec2(-1.0, -0.35), blur) + textureLod(tMirror, there + by * vec2(0.35, -1.0), blur));
          { float l = roomLum(seen.rgb), most = mix(1.1, 0.45, soft); seen.rgb *= l > most ? (most + 0.5 * (1.0 - exp((most - l) / 0.5))) / l : 1.0; }     // lamps glow in it, they do not burn, least of all seen from above; gold and the tank keep their shine
        #else
          vec2 bump = (finalNormal - bareNormal).xz * 0.12; seen = textureLod(tMirror, at.xy / at.w + bump, material.roughness * 9.0);
        #endif
        float own = clamp(uMirrorOwn, 0.0, 1.0) * clamp(seen.a, 0.0, 1.0) * step(0.9, bareNormal.y) * step(abs(vRoomAt.y), uMirrorReach);
        #ifdef CUBES
          // Light marble under wax: its own colour gives way to the picture, or nothing dark would ever be seen in it; hardly from above, where its pattern is to be read, more the flatter one looks.
          float wax = own * smoothstep(0.45, 0.2, material.roughness) * (vRoomAt.y < -0.06 ? 0.03 + 0.72 * pow(flatly, 1.5) : 0.05 + 0.66 * pow(flatly, 1.8));     // a sunk road is wet and mirrors from farther up
          irradiance *= 1.0 - wax; totalEmissiveRadiance += seen.rgb * wax; iblRadiance *= 1.0 - own;
        #else
          iblRadiance = mix(iblRadiance, seen.rgb, own);
        #endif
      }
      // Polished stone shows lamps, columns and people, not a haze over everything: what differs from the light all round is brought out, on average it stays as bright.
      if (bareNormal.y > 0.9 && abs(vRoomAt.y) < uMirrorReach) iblRadiance *= mix(1.0, max(2.1 - 1.35 * uMean / max(roomLum(iblRadiance), 1e-4), 0.0), smoothstep(0.4, 0.15, material.roughness));
    #endif
    radiance += iblRadiance;
    #ifdef USE_CLEARCOAT
      clearcoatRadiance += getIBLRadiance(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness) * reached;
    #endif
  #endif`;

/** The way ahead stays in sight: what stands between the camera and the guest is thinned out round them. */
const CUTAWAY = `#include <clipping_planes_fragment>
  #ifndef ROOM_WHOLE
  if (uWalls.w > 0.0 && vRoomAt.y > 0.015 && ((cameraPosition.x < uWalls.x && vRoomAt.x < uWalls.x + uWalls.w) || (cameraPosition.x > uWalls.y && vRoomAt.x > uWalls.y - uWalls.w) || (cameraPosition.z > uWalls.z && vRoomAt.z > uWalls.z - uWalls.w))) discard;
  #endif
  #ifdef ROOM_CUT
  #if defined(ROOM_MIXED) || defined(ROOM_GIVES)
  if (uCut > 0.5) {
  #else
  if (uCut > 0.5 && vRoomAt.y > 0.35) {
  #endif
  #ifdef ROOM_YIELDS
    // A thing gives way as a whole (voxel/things.js says when), never with a hole in it.
    #ifdef ROOM_GLASS
      float hole = 0.0;
    #else
      float hole = 1.0 - vColor.a;
    #endif
  #elif defined(ROOM_GIVES)
    float hole = uGone;      // so does a pier (voxel/room-cubes.js)
  #else
    vec3 ray = uFocus + vec3(0.0, 0.95, 0.0) - cameraPosition; float reach = length(ray); vec3 dir = ray / reach, rel = vRoomAt - cameraPosition; float along = dot(rel, dir);
    // Measured as seen past it, along the guest's whole figure.
    vec3 past = rel * (reach / max(along, 0.05)) - ray; vec3 up = vec3(0.0, 1.0, 0.0) - dir * dir.y; past -= up * clamp(dot(past, up) / dot(up, up), -0.9, 0.9);
    float hole = (1.0 - smoothstep(0.55, 1.15, length(past))) * smoothstep(0.45, 1.2, reach - along); hole = max(hole, 1.0 - smoothstep(0.9, 1.7, along));
    #ifdef ROOM_MIXED
      hole = max(hole, vAway); if (hole > 0.97) discard;
    #endif
  #endif
    #ifdef CUBES
      // What is built of cubes goes cube by cube.
      if (hole > dice(vec3(floor(vCube.xy), floor(vCube.z + 0.5)) + 0.5).x * 0.94 + 0.03) discard;
    #else
      vec2 g = floor(mod(gl_FragCoord.xy, 4.0)); if (hole * 0.94 > fract((g.x * 2.0 + g.y * 3.0 + mod(g.x * g.y, 2.0) * 5.0) / 16.0 + 0.03125)) discard;
    #endif
  }
  #endif`;

const patch = (shader, uniforms) => {
  Object.assign(shader.uniforms, ROOM, { uFocus: SHARED.uFocus, uCut: SHARED.uCut }, uniforms);
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = min(outgoingLight, vec3(uMost));\nif (uDepths.w > 0.0) outgoingLight = mix(uDepths.rgb, outgoingLight, exp(-uDepths.w * max(0.0, uPaneAt - vRoomAt.z)));\n#include <opaque_fragment>");
  shader.vertexShader = shader.vertexShader.replace("#include <common>", VERT_HEAD).replace("#include <fog_vertex>", VERT_BODY);
};

/**
 * @param {import("../../../vendor/three.bundle.js").MeshStandardMaterial} material
 * @param {{ mirror?: number, reach?: number, cut?: boolean, relief?: boolean, spread?: boolean, hollow?: boolean, glass?: number, shines?: boolean, detail?: { map: object, scale: number, bump: number, rough: number }, live?: { map: object, code: Vector2 }, box?: object, emitShare?: object }} options
 *   `spread`: instances with a place of their own in the lightmap (_LMST); `hollow`: darkness between their own parts (_AO); `glow`: the share of a group of lamps;
 *   `shines`: its light has the colours of the model's corners
 *   `reach`: how far above or below y = 0 a mirroring floor may lie (a wet road lies a kerb lower than the pavement)
 *   `mixed`: gloss, metal, own light and lacquer stand at the corners (_PBR) and the lacquer's colour comes with each instance (`tint`), so that a whole car is one draw
 *   `gives`: uniform with how much of it has given way, 0 to 1: the whole part comes and goes together
 *   `box`: uniforms uBoxMin, uBoxMax, uEye and uMean of the reflection this mesh shows, if it is not the one that lies nearest to the guest
 */
export function worldMaterial(material, { mirror = 0, reach = 0.05, cut = false, relief = false, detail = null, live = null, box = null, glow = null, spread = false, hollow = false, glass = 0, shines = false, mixed = false, gives = null } = {}) {
  material.defines = { ...material.defines, ...(mirror ? { ROOM_MIRROR: 1 } : {}), ...(cut ? { ROOM_CUT: 1 } : {}), ...(relief ? { ROOM_RELIEF: 1 } : {}), ...(detail ? { ROOM_DETAIL: 1 } : {}), ...(live ? { ROOM_LIVE: 1 } : {}), ...(spread ? { ROOM_SPREAD: 1 } : {}), ...(hollow ? { ROOM_HOLLOW: 1 } : {}), ...(glass ? { ROOM_GLASS: 1 } : {}), ...(shines ? { ROOM_SHINES: 1 } : {}), ...(mixed ? { ROOM_MIXED: 1 } : {}), ...(gives ? { ROOM_GIVES: 1 } : {}) };
  const own = {
    ...(mirror ? { tMirror: SHARED.tMirror, uMirrorMatrix: SHARED.uMirrorMatrix, uMirror: SHARED.uMirror, uMirrorOwn: { value: mirror }, uMirrorReach: { value: reach } } : {}),
    ...(detail ? { tDetail: { value: detail.map }, uDetail: { value: new Vector3(detail.scale, detail.bump, detail.rough) } } : {}),
    ...(live ? { tLive: { value: live.map }, uLiveCode: { value: live.code ?? new Vector2(1, 1) } } : {}),
    ...(glow ? { uGlowShare: glow } : {}), ...(gives ? { uGone: gives } : {}), ...(glass ? { uPane: { value: glass } } : {}), ...box,
  };
  material.onBeforeCompile = (shader) => {
    patch(shader, own);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `${HEAD}\n${DETAIL_HEAD}\n${glow ? "uniform float uGlowShare;" : ""}`)
      .replace("#include <envmap_physical_pars_fragment>", ENV)
      .replace("#include <clipping_planes_fragment>", CUTAWAY)
      .replace("#include <normal_fragment_maps>", DETAIL_NORMAL)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        #if defined(ROOM_SHINES) && (defined(USE_COLOR) || defined(USE_COLOR_ALPHA))
          totalEmissiveRadiance *= vColor.rgb;
        #endif
        #ifdef ROOM_MIXED
          totalEmissiveRadiance = vColor.rgb * vMixed.z * 8.0;
          #ifdef USE_MAP
            totalEmissiveRadiance *= sampledDiffuseColor.rgb;
          #endif
        #endif
        ${glow ? "totalEmissiveRadiance *= uGlowShare;" : ""}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        #ifdef ROOM_MIXED
          roughnessFactor = vMixed.x; metalnessFactor = vMixed.y;
        #endif`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        #if defined(ROOM_MIXED) && defined(USE_CLEARCOAT)
          material.clearcoat *= step(0.25, vMixed.w);
        #endif`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        #if defined(ROOM_GLASS) && defined(USE_COLOR_ALPHA)
          diffuseColor.rgb *= vColor.a;
        #endif`)
      .replace("#include <lights_fragment_begin>", `${COAT}
        float figureShade = 1.0, sunlit = 0.0; vec3 facingWorld = transformNormalByInverseViewMatrix(smoothNormal, viewMatrix);
        vec3 sunFallen = uSunALight * max(dot(facingWorld, uSunA), 0.0) + uSunBLight * max(dot(facingWorld, uSunB), 0.0);
        #ifdef USE_LIGHTMAP
          vec3 baked = texture2D(lightMap, vLightMapUv).rgb;
          #ifdef ROOM_LIVE
            { vec3 l = (exp2(texture2D(tLive, vLightMapUv).rgb * uLiveCode.y) - 1.0) / uLiveCode.x; baked += uLive[0] * l.r + uLive[1] * l.g + uLive[2] * l.b; }
          #endif
          float sunIs = roomLum(sunFallen); if (sunIs > 0.004) { float share = roomLum(baked) / sunIs; sunlit = uSunFrom.z > 0.0 ? clamp(share - uSunFrom.z, 0.0, 1.0) : smoothstep(uSunFrom.x, uSunFrom.y, share); }
        #else
          RoomLight near_ = roomLight(vRoomAt + facingWorld * 0.15); sunlit = smoothstep(0.35, 0.75, near_.v.x);
        #endif
        #ifdef USE_LIGHTMAP
          ${GLINT}
        #else
          ${SUNNED}
        #endif`)
      .replace("#include <lights_fragment_maps>", WORLD_MAPS)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        #ifdef ROOM_GLASS
          { float slant = 1.0 - abs(dot(normalize(vViewPosition), normal)); float pane = uPane;
            #ifdef USE_COLOR_ALPHA
              pane = vColor.a;
            #endif
            gl_FragColor.a = clamp(pane + 0.5 * pow(slant, 5.0), 0.0, 1.0); }
        #endif`);
  };
  material.customProgramCacheKey = () => `traced:${Boolean(glow)}`;
  return material;
}

const FIGURE_MAPS = `
  if (uTraced > 0.5) {
    vec3 n = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix); vec3 fallen = roomFacing(near_, n);
    // Red light wanders farthest under the skin, so it goes round a cheek where blue has long gone.
    if (figSkin > 0.0) fallen = mix(fallen, vec3(facing(vec4(near_.r.x, near_.r.yzw * 0.72), n), facing(vec4(near_.g.x, near_.g.yzw * 0.92), n), fallen.b), figSkin);
    if (figHair > 0.0) {
      vec3 upward = viewMatrix[1].xyz, strand = normalize(FIGURE_FIBRE), lamp = near_.g.yzw; float sharp = length(lamp);
      vec3 half_ = normalize(normalize((viewMatrix * vec4(lamp + 1e-5, 0.0)).xyz) + geometryViewDir); float th = dot(strand + geometryNormal * 0.12, half_), th2 = dot(strand - geometryNormal * 0.18, half_);
      vec3 comb = vec3(near_.r.x, near_.g.x, near_.b.x) * (sharp / max(near_.g.x, 1e-4)) * 0.5;
      reflectedLight.indirectSpecular += figHair * comb * (0.05 * pow(max(1.0 - th * th, 0.0), 60.0) + 0.55 * material.diffuseColor * pow(max(1.0 - th2 * th2, 0.0), 14.0));
    }
    // The figure's own shadow under a lamp overhead, and the dark between its feet and the floor.
    fallen *= (1.0 - uShade * 0.7 * (1.0 - figureShade) * (1.0 - sunlit)) * roomHollow;
    fallen = roomDeep(fallen); if (uNet.x > 0.0) fallen *= roomNet(vRoomAt, n); irradiance = fallen * PI;
    #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
      float reached = clamp(roomLum(fallen) / max(uMean, 1e-4), 0.0, 1.1); reached = mix(1.0, reached, 0.3 + 0.6 * material.roughness);
      radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * reached;
      #ifdef USE_CLEARCOAT
        clearcoatRadiance += getIBLRadiance(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness) * reached;
      #endif
    #endif
  } else {
    ${ShaderChunk.lights_fragment_maps}
  }`;

/** What each kind of stuff is, as the shader wants it: how much of it is skin and hair. "mixed": the maker's own shader says so for each dot (fgSkin, fgCloth, fgHair, fgEye and the hair's direction fgFibre). */
const KINDS = {
  skin: "float figSkin = 1.0, figHair = 0.0;", hair: "float figSkin = 0.0, figHair = 1.0;", mixed: "float figSkin = fgSkin, figHair = fgHair;",
};
const STRAND = "cross(geometryNormal, cross(upward, geometryNormal)) + 1e-4";

/** @param {object} material a MeshStandard or MeshPhysicalMaterial with its maps set; its own onBeforeCompile runs first @param {{ kind?: string }} [options] */
export function figureMaterial(material, { kind = "cloth" } = {}) {
  if (material.userData.figure) return material;
  material.userData.figure = kind;
  if (material.isMeshPhysicalMaterial) {
    // What a lens or a stiff cloth adds, unless the maker has said so already.
    if (kind === "cloth" && !material.sheen) { material.sheen = 0.35; material.sheenRoughness = 0.6; material.sheenColor.set(0x8a8580); }
    if (kind === "eye" && !material.clearcoat) { material.clearcoat = 1; material.clearcoatRoughness = 0.03; }
  }
  const { onBeforeCompile: first } = material; const key = Object.hasOwn(material, "customProgramCacheKey") ? material.customProgramCacheKey() : "";
  material.onBeforeCompile = (shader, renderer) => {
    first?.call(material, shader, renderer);
    patch(shader, {});
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", HEAD)
      .replace("#include <envmap_physical_pars_fragment>", ENV)
      .replace("#include <lights_fragment_begin>", `${COAT}
        ${KINDS[kind] ?? "float figSkin = 0.0, figHair = 0.0;"}
        float figureShade = 1.0, sunlit = 0.0; RoomLight near_ = RoomLight(vec4(0.0), vec4(0.0), vec4(0.0), vec4(0.0));
        if (uTraced > 0.5) { near_ = roomLight(vRoomAt + transformNormalByInverseViewMatrix(normal, viewMatrix) * 0.12); sunlit = smoothstep(0.3, 0.7, near_.v.x) * step(1e-4, uSunALight.g + uSunBLight.g); }
        ${FIGURED}
        #if ( NUM_DIR_LIGHTS > 0 )
          if (uTraced > 0.5 && figSkin > 0.0) { float into = dot(geometryNormal, directionalLights[0].direction); vec3 wrap = vec3(0.30, 0.10, 0.05); vec3 soft = clamp((vec3(into) + wrap) / (1.0 + wrap), 0.0, 1.0) - max(into, 0.0);
            reflectedLight.directDiffuse += figSkin * max(soft, 0.0) * directionalLights[0].color * sunlit * mix(0.35, 1.0, figureShade) * BRDF_Lambert(material.diffuseColor); }
        #endif`)
      .replace("#include <lights_fragment_maps>", FIGURE_MAPS.replace("FIGURE_FIBRE", kind === "mixed" ? "fgFibre + 1e-4" : STRAND));
  };
  material.customProgramCacheKey = () => `figure:${kind}:${key}`;
  return material;
}
