/**
 * Screen-space work that needs the depth of the scene: ambient occlusion, haze,
 * the miniature-lens blur and the outlines of the pixel look. Also the floor
 * mirror, which draws the room once more from under the floor.
 */
import {
  Color, DepthTexture, FullScreenQuad, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix4,
  NearestFilter, NoToneMapping, Pass, PerspectiveCamera, ShaderMaterial, UnsignedIntType, Vector2, Vector3,
  WebGLRenderTarget,
} from "../../vendor/three.bundle.js";
import { HALO_SCALE, OVERHEAD, SHARED } from "./kit.js";

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const DEPTH = `uniform sampler2D tDepth; uniform vec2 uClip;
  float eyeZ(vec2 uv) { float d = texture2D(tDepth, uv).x; return uClip.x * uClip.y / (uClip.y - d * (uClip.y - uClip.x)); }`;

/** Darkening where surfaces meet, from depth alone, at half size. */
const AO_FRAG = `${DEPTH}
  uniform vec2 uTexel, uView; uniform float uRadius; varying vec2 vUv;
  vec3 at(vec2 uv) { float z = eyeZ(uv); return vec3((uv * 2.0 - 1.0) * uView * z, -z); }
  void main() {
    vec3 p = at(vUv);
    if (-p.z > 120.0) { gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); return; }
    vec3 l = p - at(vUv - vec2(uTexel.x, 0.0)), r = at(vUv + vec2(uTexel.x, 0.0)) - p;
    vec3 b = p - at(vUv - vec2(0.0, uTexel.y)), t = at(vUv + vec2(0.0, uTexel.y)) - p;
    vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
    float turn = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float reach = uRadius / (uView.y * -p.z * 2.0);
    float sum = 0.0;
    for (int i = 0; i < TAPS; i++) {
      float k = (float(i) + 0.5) / float(TAPS);
      float a = turn + k * 6.2831 * 3.0;
      vec2 o = vec2(cos(a), sin(a)) * k * reach; o.x *= uView.y / uView.x;
      vec3 v = at(vUv + o) - p;
      float vv = dot(v, v);
      float near = max(uRadius * uRadius - vv, 0.0) / (uRadius * uRadius);
      sum += near * near * max((dot(v, n) - 0.02) / (sqrt(vv) + 0.01), 0.0);
    }
    gl_FragColor = vec4(clamp(1.0 - sum * 2.6 / float(TAPS), 0.0, 1.0), -p.z / 200.0, 0.0, 1.0);
  }`;

const BLUR_FRAG = `uniform sampler2D tAO; uniform vec2 uTexel; varying vec2 vUv;
  void main() {
    vec2 c = texture2D(tAO, vUv).xy; float sum = 0.0, w = 0.0;
    for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
      vec2 s = texture2D(tAO, vUv + (vec2(float(x), float(y)) + 0.5) * uTexel).xy;
      float k = 1.0 / (0.0008 + abs(s.y - c.y)); sum += s.x * k; w += k;
    }
    gl_FragColor = vec4(sum / w, c.y, 0.0, 1.0);
  }`;

const COMBINE_FRAG = `${DEPTH}
  uniform sampler2D tColor, tAO; uniform vec2 uTexel, uView; uniform float uAO, uLens, uFocusZ, uSharp, uHaze, uHazeNear, uHazeFar, uPixel;
  uniform vec3 uAOTint, uHazeColor; uniform mat4 uCameraWorld; varying vec2 vUv;
  vec3 tap(vec2 uv) { return min(texture2D(tColor, uv).rgb, vec3(12.0)); }
  void main() {
    float z = eyeZ(vUv);
    vec3 c = tap(vUv);
    #ifdef LENS
      // A miniature lens: sharp round the player, softer toward the far and near edges.
      // The real city behind the set (skyline.js), and its ground, keep every window: only what is built is a miniature.
      float coc = smoothstep(0.16, 0.95, abs(z - uFocusZ) / uFocusZ) * uLens * (1.0 - smoothstep(uSharp - 6.0, uSharp, z));
      if (coc > 0.06) {
        float w = 1.0; float turn = 6.2831 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        for (int i = 0; i < 14; i++) {
          float a = turn + float(i) * 2.39996; float r = sqrt((float(i) + 0.5) / 14.0);
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * coc * uTexel;
          // Sharp things in front keep their own edges.
          float k = eyeZ(uv) > z - 1.2 ? 1.0 : smoothstep(0.16, 0.95, abs(eyeZ(uv) - uFocusZ) / uFocusZ);
          vec3 s = tap(uv); k *= 1.0 + dot(s, vec3(0.25)); c += s * k; w += k;
        }
        c /= w;
      }
    #endif
    #ifdef USE_AO
      float ao = texture2D(tAO, vUv).x;
      // Lamps and neon are light, not surface: they keep their brightness.
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      ao = mix(1.0, ao, uAO * (1.0 - smoothstep(0.7, 1.5, lum)));
      c *= mix(uAOTint, vec3(1.0), ao);
    #endif
    if (uHaze > 0.0 && z < 180.0) {
      vec3 dir = (uCameraWorld * vec4((vUv * 2.0 - 1.0) * uView, -1.0, 0.0)).xyz;
      float y = (uCameraWorld[3] + vec4(dir * z, 0.0)).y;
      float k = smoothstep(uHazeNear, uHazeFar, z) * exp(-max(y, 0.0) * 0.28);
      c = mix(c, uHazeColor, k * uHaze);
    }
    if (uPixel > 0.5) {
      // One dark pixel round every silhouette, one light pixel along the crease above it.
      float zu = eyeZ(vUv + vec2(0.0, uTexel.y)), zd = eyeZ(vUv - vec2(0.0, uTexel.y));
      float zl = eyeZ(vUv - vec2(uTexel.x, 0.0)), zr = eyeZ(vUv + vec2(uTexel.x, 0.0));
      float behind = max(max(zu, zd), max(zl, zr)) - z;
      float edge = smoothstep(0.35, 0.6, behind) * (1.0 - smoothstep(60.0, 90.0, z));
      float bend = zu + zd + zl + zr - 4.0 * z;
      float ridge = smoothstep(0.03, 0.12, bend) * (1.0 - edge) * (1.0 - smoothstep(25.0, 40.0, z));
      c *= mix(1.0, 0.24, edge); c *= 1.0 + 0.45 * ridge;
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

/** Draws the scene, then everything that needs its depth, into the composer. */
export class ScenePass extends Pass {
  constructor(stage) {
    super();
    this.needsSwap = false;
    this.stage = stage;
    const { ao, lens, samples } = stage.tier;
    const pixel = stage.look === "pixel";
    this.target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: pixel ? 0 : samples });
    this.target.depthTexture = new DepthTexture(4, 4, UnsignedIntType);
    this.target.depthTexture.minFilter = NearestFilter;
    this.target.depthTexture.magFilter = NearestFilter;
    if (pixel) { this.target.texture.magFilter = NearestFilter; this.target.texture.minFilter = NearestFilter; }
    const depth = { tDepth: { value: this.target.depthTexture }, uClip: { value: new Vector2(0.1, 600) }, uTexel: { value: new Vector2() }, uView: { value: new Vector2() } };
    this.quad = new FullScreenQuad();
    const shader = (fragmentShader, uniforms, defines = {}) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
    if (ao) {
      const half = { type: HalfFloatType, depthBuffer: false };
      this.aoA = new WebGLRenderTarget(4, 4, half);
      this.aoB = new WebGLRenderTarget(4, 4, half);
      this.aoMat = shader(AO_FRAG, { ...depth, uTexel: { value: new Vector2() }, uRadius: { value: 0.75 } }, { TAPS: ao });
      this.blurMat = shader(BLUR_FRAG, { tAO: { value: this.aoA.texture }, uTexel: { value: new Vector2() } });
    }
    this.mix = shader(COMBINE_FRAG, {
      ...depth, tColor: { value: this.target.texture }, tAO: { value: this.aoB?.texture ?? null },
      uAO: { value: 0.9 }, uAOTint: { value: new Color(0x120816) }, uLens: { value: 0 }, uFocusZ: { value: 16 }, uSharp: { value: 180 },
      uHaze: { value: 0 }, uHazeNear: { value: 14 }, uHazeFar: { value: 34 }, uHazeColor: { value: new Color(0) },
      uCameraWorld: { value: new Matrix4() }, uPixel: { value: pixel ? 1 : 0 },
    }, { ...(ao ? { USE_AO: 1 } : {}), ...(lens && !pixel ? { LENS: 1 } : {}) });
    this.lensSize = lens ?? 0;
  }

  setSize(w, h) {
    this.target.setSize(w, h);
    this.mix.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.height = h;
    if (!this.aoMat) return;
    const hw = Math.max(1, Math.round(w / 2)); const hh = Math.max(1, Math.round(h / 2));
    this.aoA.setSize(hw, hh); this.aoB.setSize(hw, hh);
    this.aoMat.uniforms.uTexel.value.set(1 / hw, 1 / hh);
    this.blurMat.uniforms.uTexel.value.set(1 / hw, 1 / hh);
  }

  render(renderer, writeBuffer, readBuffer) {
    const { scene, camera, air } = this.stage;
    const u = this.mix.uniforms;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, camera);
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    u.uClip.value.set(camera.near, camera.far);
    u.uView.value.set(tan * camera.aspect, tan);
    if (this.aoMat) {
      this._draw(renderer, this.aoMat, this.aoA);
      this._draw(renderer, this.blurMat, this.aoB);
    }
    u.uCameraWorld.value.copy(camera.matrixWorld);
    // Blur is a share of the picture, so it looks the same at any resolution.
    u.uLens.value = air.lens * this.lensSize * this.height;
    u.uFocusZ.value = air.focus; u.uSharp.value = air.sharp;
    u.uAO.value = air.ao;
    u.uHaze.value = air.haze; u.uHazeNear.value = air.hazeNear; u.uHazeFar.value = air.hazeFar;
    u.uHazeColor.value.copy(air.hazeColor);
    this._draw(renderer, this.mix, readBuffer);
  }

  _draw(renderer, material, target) {
    renderer.setRenderTarget(target);
    this.quad.material = material;
    this.quad.render(renderer);
  }

  dispose() {
    this.target.depthTexture.dispose(); this.target.dispose(); this.aoA?.dispose(); this.aoB?.dispose();
    this.aoMat?.dispose(); this.blurMat?.dispose(); this.mix.dispose(); this.quad.dispose();
  }
}

/** Things on this layer are in the picture but never in the floor. */
export const NO_MIRROR = 1;
/** And on this one only in the floor: a simpler stand-in for what NO_MIRROR keeps out of it. */
export const ONLY_MIRROR = 3;

/** What the polished floors reflect: the room, drawn from under y = 0. */
export class FloorMirror {
  constructor(share) {
    this.share = share;
    this.camera = new PerspectiveCamera();
    this.camera.layers.enable(OVERHEAD); this.camera.layers.enable(ONLY_MIRROR);
    this.target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  }

  setSize(w, h) { this.target.setSize(Math.max(1, Math.round(w * this.share)), Math.max(1, Math.round(h * this.share))); }

  /** @param {object[] | null} [still] what to leave out, where a floor mirrors only those who move; there the picture is see-through */
  render(renderer, scene, camera, still = null) {
    const eye = this.camera;
    camera.updateMatrixWorld();
    const look = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    eye.fov = camera.fov; eye.aspect = camera.aspect; eye.near = camera.near; eye.far = camera.far;
    eye.updateProjectionMatrix();
    eye.position.set(camera.position.x, -camera.position.y, camera.position.z);
    eye.up.set(0, 1, 0);
    eye.lookAt(eye.position.x + look.x, eye.position.y - look.y, eye.position.z + look.z);
    eye.updateMatrixWorld();
    SHARED.uMirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);

    const cut = SHARED.uCut.value; const halo = HALO_SCALE.value;
    const { autoUpdate } = renderer.shadowMap; const tone = renderer.toneMapping;
    const before = renderer.getRenderTarget();
    SHARED.uCut.value = 0; SHARED.uMirror.value = 0; SHARED.tMirror.value = null;
    HALO_SCALE.value = this.target.height / 2;
    renderer.shadowMap.autoUpdate = false; renderer.toneMapping = NoToneMapping;
    const shown = still?.map((o) => o.visible); still?.forEach((o) => { o.visible = false; });
    const alpha = renderer.getClearAlpha(); renderer.setClearAlpha(0); const { background } = scene; if (still) scene.background = null;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, eye); scene.background = background;
    renderer.setRenderTarget(before); renderer.setClearAlpha(alpha);
    still?.forEach((o, i) => { o.visible = shown[i]; });
    renderer.shadowMap.autoUpdate = autoUpdate; renderer.toneMapping = tone;
    HALO_SCALE.value = halo; SHARED.uCut.value = cut;
    SHARED.tMirror.value = this.target.texture; SHARED.uMirror.value = 1;
  }

  dispose() {
    this.target.dispose();
    SHARED.uMirror.value = 0; SHARED.tMirror.value = null;
  }
}
