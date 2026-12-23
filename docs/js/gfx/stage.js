/**
 * Renderer, post-processing, quality tiers and the frame loop, shared by the RPG
 * and the casino title scene.
 */
import {
  ACESFilmicToneMapping, Color, EffectComposer, HalfFloatType, MathUtils, PCFShadowMap, PMREMGenerator,
  PerspectiveCamera, RenderPass, SRGBColorSpace, Scene, ShaderPass, UnrealBloomPass, Vector2,
  WebGLRenderTarget, WebGLRenderer, Mesh, SphereGeometry, ShaderMaterial, BackSide, BoxGeometry,
  MeshBasicMaterial, OutputPass,
} from "../../vendor/three.bundle.js";
import { HALO_SCALE, SHARED } from "./kit.js";

export { webglAvailable } from "./webgl.js";

const SETTINGS_KEY = "mandalay-graphics";
export const QUALITY_TIERS = ["low", "medium", "high", "ultra"];

const TIERS = {
  low: { ratio: 0.75, shadows: 0, bloom: false, lights: 3, samples: 0, grade: false, crowd: 0.35 },
  medium: { ratio: 1, shadows: 1024, bloom: true, lights: 5, samples: 0, grade: true, crowd: 0.7 },
  high: { ratio: 1.5, shadows: 2048, bloom: true, lights: 8, samples: 4, grade: true, crowd: 1 },
  ultra: { ratio: 2, shadows: 4096, bloom: true, lights: 10, samples: 4, grade: true, crowd: 1 },
};

/** "auto" or a tier name. `?quality=` wins, for tests and captures. */
export function graphicsSetting() {
  const fromUrl = new URLSearchParams(window.location.search).get("quality");
  if (QUALITY_TIERS.includes(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (QUALITY_TIERS.includes(saved)) return saved;
  } catch { /* storage blocked */ }
  return "auto";
}

export function setGraphicsSetting(value) {
  try {
    if (value === "auto") localStorage.removeItem(SETTINGS_KEY);
    else localStorage.setItem(SETTINGS_KEY, value);
  } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent("mandalay:graphics", { detail: value }));
}

export function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    || document.documentElement.dataset.motion === "reduced";
}

function detectTier(renderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(name)) return "low";
  if (window.matchMedia?.("(pointer: coarse)").matches) return "medium";
  if (/intel|mali|adreno|powervr/.test(name)) return "medium";
  return "high";
}

/** Colour grade, vignette and a breath of grain, in display space. */
const GRADE = {
  uniforms: {
    tDiffuse: { value: null }, uTime: SHARED.uTime, uVignette: { value: 0.3 },
    uGrain: { value: 0.018 }, uSat: { value: 1.08 }, uLift: { value: new Color(0x0a0614) },
    uFade: { value: 0 }, uFlash: { value: new Color(0, 0, 0) },
  },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain, uSat, uFade;
    uniform vec3 uLift, uFlash; varying vec2 vUv;
    float n(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      c = c + uLift * (1.0 - l) * 0.35;
      vec2 q = vUv - 0.5;
      c *= 1.0 - uVignette * smoothstep(0.18, 0.72, dot(q, q) * 1.9);
      c += (n(gl_FragCoord.xy) - 0.5) * uGrain;
      c = mix(c, vec3(0.03, 0.02, 0.05), uFade) + uFlash;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/**
 * A lit studio for reflections: warm ceiling panels, a cool window and dark
 * walls, prefiltered once. Gives gold and marble something to reflect.
 */
function buildEnvironment(renderer, mood) {
  const scene = new Scene();
  const sky = new Mesh(new SphereGeometry(30, 24, 12), new ShaderMaterial({
    side: BackSide,
    uniforms: { top: { value: new Color(mood.top) }, mid: { value: new Color(mood.mid) }, low: { value: new Color(mood.low) } },
    vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 top, mid, low; varying vec3 vP;
      void main() { float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, low, pow(-h, 0.4)); gl_FragColor = vec4(c, 1.0); }`,
  }));
  scene.add(sky);
  for (const [x, y, z, w, h, d, color, power] of mood.panels) {
    const mat = new MeshBasicMaterial({ color });
    mat.color.multiplyScalar(power);
    const panel = new Mesh(new BoxGeometry(w, h, d), mat);
    panel.position.set(x, y, z);
    scene.add(panel);
  }
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();
  return target.texture;
}

const MOODS = {
  indoor: {
    top: 0x6a4c34, mid: 0x3a2630, low: 0x140c12,
    panels: [
      [-6, 9, -4, 5, 0.4, 2, 0xffd9a0, 9], [6, 9, 2, 5, 0.4, 2, 0xffc98a, 9], [0, 10, 8, 8, 0.4, 1.5, 0xffe8c8, 8],
      [-14, 3, 0, 0.4, 3, 8, 0xff8a6a, 2.4], [14, 4, -3, 0.4, 4, 5, 0x7fd8e0, 2.2], [0, 3, -15, 8, 2, 0.4, 0xffb060, 3],
    ],
  },
  outdoor: {
    top: 0x3e5da8, mid: 0xf0a37c, low: 0x2a2030,
    panels: [
      [18, 5, -14, 6, 3, 0.4, 0xffc070, 10], [-15, 4, -12, 3, 7, 0.4, 0xffd27a, 4], [10, 2, 16, 10, 1, 0.4, 0xe0409a, 2],
    ],
  },
  water: {
    top: 0x1b6f8e, mid: 0x0d3a5c, low: 0x04101e,
    panels: [
      [0, 10, 0, 10, 0.4, 5, 0x9ff2ff, 6], [-13, 2, 3, 0.4, 5, 8, 0x2fd6d0, 3], [12, 5, -6, 0.4, 3, 6, 0xffb074, 2.5],
    ],
  },
};

export class Stage {
  /**
   * @param {HTMLElement} parent
   * @param {{ mood?: string, fov?: number, preserve?: boolean }} [options]
   */
  constructor(parent, options = {}) {
    this.parent = parent;
    this.renderer = new WebGLRenderer({
      antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: options.preserve ?? false,
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute("tabindex", "0");
    this.canvas.style.outline = "none";
    parent.appendChild(this.canvas);

    this.camera = new PerspectiveCamera(options.fov ?? 34, 1, 0.1, 600);
    this.scene = new Scene();
    this.moods = new Map();
    this.fade = 0;
    this._fadeTween = null;
    this._flash = 0;
    this._frameCallbacks = new Set();
    this._slowFrames = 0;
    this._lastTime = performance.now();
    this._elapsed = 0;

    const requested = graphicsSetting();
    this.auto = requested === "auto";
    this.applyTier(this.auto ? detectTier(this.renderer) : requested);

    this._onSetting = () => {
      const next = graphicsSetting();
      this.auto = next === "auto";
      this.applyTier(this.auto ? detectTier(this.renderer) : next);
    };
    window.addEventListener("mandalay:graphics", this._onSetting);
    this._resizer = new ResizeObserver(() => this.resize());
    this._resizer.observe(parent);
    this.resize();
  }

  applyTier(name) {
    this.tierName = name;
    this.tier = TIERS[name];
    this.renderer.shadowMap.enabled = this.tier.shadows > 0;
    this._buildComposer();
    this.resize();
    this.onTier?.(this.tier, name);
  }

  _buildComposer() {
    this.composer?.dispose();
    this.composer = null;
    if (!this.tier.bloom) return;
    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: this.tier.samples });
    this.composer = new EffectComposer(this.renderer, target);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.42, 0.55, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE);
    this.composer.addPass(this.grade);
  }

  /** Point the stage at a scene; the room builder calls this on every load. */
  setScene(scene, mood = "indoor") {
    this.scene = scene;
    if (!this.moods.has(mood)) this.moods.set(mood, buildEnvironment(this.renderer, MOODS[mood] ?? MOODS.indoor));
    scene.environment = this.moods.get(mood);
    if (this.renderPass) {
      this.renderPass.scene = scene;
      this.renderPass.camera = this.camera;
    }
  }

  resize() {
    const w = Math.max(1, this.parent.clientWidth);
    const h = Math.max(1, this.parent.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * (this.tier.ratio >= 1 ? 1 : this.tier.ratio);
    const capped = Math.min(ratio, this.tier.ratio * 1.35);
    this.renderer.setPixelRatio(capped);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.composer?.setPixelRatio(capped);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    HALO_SCALE.value = (h * capped) / 2;
    this.width = w;
    this.height = h;
    this.onResize?.(w, h);
    // Resizing clears the canvas, and a stage at rest has no next frame to refill it.
    if (!this._running && this._elapsed) this.render();
  }

  onFrame(fn) {
    this._frameCallbacks.add(fn);
    return () => this._frameCallbacks.delete(fn);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    const loop = (now) => {
      if (!this._running) return;
      this._raf = requestAnimationFrame(loop);
      this.frame(now);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    this._running = false;
    cancelAnimationFrame(this._raf);
  }

  frame(now) {
    const raw = now - this._lastTime;
    this._lastTime = now;
    const dt = MathUtils.clamp(raw, 0, 100) / 1000;
    this._elapsed += dt;
    SHARED.uTime.value = this._elapsed;
    for (const fn of this._frameCallbacks) fn(dt, this._elapsed);
    this._tickFade(dt);
    this.render();
    this._watchSpeed(raw);
  }

  render() {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  /** Step a tier down if an automatic choice proves too heavy. */
  _watchSpeed(ms) {
    if (!this.auto || document.hidden || ms > 500) return;
    this._slowFrames = MathUtils.clamp(this._slowFrames + (ms > 30 ? 1 : -0.5), 0, 200);
    if (this._slowFrames > 90 && this.tierName !== "low") {
      this._slowFrames = 0;
      this.applyTier(QUALITY_TIERS[QUALITY_TIERS.indexOf(this.tierName) - 1]);
    }
  }

  _tickFade(dt) {
    if (this._fadeTween) {
      const f = this._fadeTween;
      f.t = Math.min(1, f.t + dt / f.duration);
      this.fade = f.from + (f.to - f.from) * f.t;
      if (f.t >= 1) this._fadeTween = null;
    }
    this._flash = Math.max(0, this._flash - dt * 2.4);
    if (this.grade) {
      this.grade.uniforms.uFade.value = this.fade;
      this.grade.uniforms.uFlash.value.setRGB(0.9, 0.62, 0.24).multiplyScalar(this._flash * 0.35);
      this.canvas.style.opacity = "";
    } else {
      this.canvas.style.opacity = String(1 - this.fade);
    }
  }

  fadeTo(value, seconds = 0.25) {
    this._fadeTween = { from: this.fade, to: value, t: 0, duration: Math.max(0.01, seconds) };
  }

  flash(amount = 1) { if (!prefersReducedMotion()) this._flash = amount; }

  destroy() {
    this.stop();
    this._resizer.disconnect();
    window.removeEventListener("mandalay:graphics", this._onSetting);
    this.composer?.dispose();
    this.renderer.dispose();
    // Browsers keep about sixteen contexts alive and drop the oldest, which is the walk's own.
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

/** Free the GPU memory a room owned, leaving shared kit resources alone. */
export function disposeRoom(root) {
  root.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.userData.owned) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) if (m?.userData?.owned) m.dispose();
    }
  });
}
