/**
 * Renderer, post-processing, quality tiers and the frame loop, shared by the RPG
 * and the casino title scene.
 */
import {
  ACESFilmicToneMapping, Color, CustomToneMapping, EffectComposer, HalfFloatType, MathUtils, PCFShadowMap, PMREMGenerator,
  PerspectiveCamera, SRGBColorSpace, Scene, ShaderPass, UnrealBloomPass, Vector2,
  WebGLRenderTarget, WebGLRenderer, Mesh, SphereGeometry, ShaderMaterial, BackSide, BoxGeometry,
  MeshBasicMaterial, OutputPass,
} from "../../vendor/three.bundle.js";
import { HALO_SCALE, OVERHEAD, SHARED } from "./kit.js";
import { graphicsSetting, lookSetting, QUALITY_TIERS } from "./look.js";
import { FloorMirror, NO_MIRROR, ScenePass } from "./post.js";
import "./traced/tone.js";

export { webglAvailable } from "./webgl.js";

/**
 * `ao` samples of ambient occlusion, `mirror` size of the floor reflection as a
 * share of the picture, `figures` the same for traced rooms, where only the figures are
 * drawn twice and the rest of the floor's reflection is taken from a picture, `lens` blur radius as a share of its height, `air`
 * share of the drifting dust and petals, `every` how many frames a shadow lasts,
 * `surf` how finely the wave pool is cut.
 */
const TIERS = {
  low: { ratio: 0.75, shadows: 0, bloom: false, lights: 3, samples: 0, crowd: 0.35, ao: 0, mirror: 0, lens: 0, air: 0.3, surf: "low" },
  medium: { ratio: 1, shadows: 1024, every: 2, bloom: true, lights: 5, samples: 0, crowd: 0.7, ao: 7, mirror: 0, figures: 0.5, lens: 0, air: 0.6, surf: "medium" },
  high: { ratio: 1.5, shadows: 2048, bloom: true, lights: 8, samples: 4, crowd: 1, ao: 10, mirror: 0.5, lens: 0.006, air: 1, surf: "high" },
  ultra: { ratio: 2, shadows: 4096, bloom: true, lights: 10, samples: 4, crowd: 1, ao: 16, mirror: 0.75, lens: 0.006, air: 1, surf: "ultra" },
};

/** Exposure of the rooms that are lit here; traced ones come exposed. */
const EXPOSURE = 1.05;

/** Rows of pixels in the pixel look. */
const PIXEL_ROWS = 270;

export function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    || document.documentElement.dataset.motion === "reduced";
}

/** @param {boolean} walk a whole furnished room, which asks far more of a phone than one table does */
function detectTier(renderer, walk) {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(name)) return "low";
  if (window.matchMedia?.("(pointer: coarse)").matches) return walk ? "low" : "medium";
  if (/intel|mali|adreno|powervr/.test(name)) return "medium";
  return "high";
}

/**
 * The finish, in display space: contrast, a tint for the shadows and another for
 * the lights, vignette and a breath of grain. The pixel look also snaps colours
 * to a short ramp with an ordered dither.
 */
const GRADE = {
  uniforms: {
    tDiffuse: { value: null }, uTime: SHARED.uTime, uVignette: { value: 0.3 },
    uGrain: { value: 0.016 }, uSat: { value: 1.1 }, uContrast: { value: 1.06 },
    uShadow: { value: new Color(0x0a0614) }, uLight: { value: new Color(0xffffff) },
    uFade: { value: 0 }, uFlash: { value: new Color(0, 0, 0) }, uPixel: { value: 0 },
    uTexel: { value: new Vector2(1, 1) }, uEdges: { value: 0 }, uSharp: { value: 0 },
  },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain, uSat, uContrast, uFade, uPixel, uEdges, uSharp;
    uniform vec3 uShadow, uLight, uFlash; uniform vec2 uTexel; varying vec2 vUv;
    float bright(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    vec3 look(float x, float y) { return textureLod(tDiffuse, vUv + vec2(x, y) * uTexel, 0.0).rgb; }
    /** Steps along an edge are blended the way the edge runs (after FXAA); everything else gets a touch of definition back. */
    vec3 clean() {
      vec3 c = look(0.0, 0.0), n = look(0.0, 1.0), s = look(0.0, -1.0), e = look(1.0, 0.0), w = look(-1.0, 0.0);
      float lc = bright(c), ln = bright(n), ls = bright(s), le = bright(e), lw = bright(w), lo = min(lc, min(min(ln, ls), min(le, lw))), hi = max(lc, max(max(ln, ls), max(le, lw)));
      if (uEdges > 0.5 && hi - lo > max(0.04, hi * 0.14)) {
        float a = bright(look(-0.5, -0.5)), b = bright(look(0.5, -0.5)), p = bright(look(-0.5, 0.5)), q = bright(look(0.5, 0.5));
        vec2 dir = vec2(-((a + b) - (p + q)), (a + p) - (b + q)); float small = 1.0 / (min(abs(dir.x), abs(dir.y)) + max((a + b + p + q) * 0.03125, 0.0078)); dir = clamp(dir * small, -8.0, 8.0);
        vec3 near = 0.5 * (look(dir.x * -0.1667, dir.y * -0.1667) + look(dir.x * 0.1667, dir.y * 0.1667)), far = near * 0.5 + 0.25 * (look(-0.5 * dir.x, -0.5 * dir.y) + look(0.5 * dir.x, 0.5 * dir.y));
        float lf = bright(far); lo = min(lo, min(min(a, b), min(p, q))); hi = max(hi, max(max(a, b), max(p, q))); return lf < lo || lf > hi ? near : far;
      }
      vec3 low = min(c, min(min(n, s), min(e, w))), high = max(c, max(max(n, s), max(e, w)));
      return clamp(c + (c - 0.25 * (n + s + e + w)) * uSharp, low - (high - low) * 0.15, high + (high - low) * 0.15);
    }
    float n(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    float bayer(vec2 p) { vec2 a = floor(mod(p, 2.0)); vec2 b = floor(mod(p * 0.5, 2.0));
      return (4.0 * mod(a.x * 2.0 + a.y * 3.0, 4.0) + mod(b.x * 2.0 + b.y * 3.0, 4.0) + 0.5) / 16.0; }
    void main() {
      vec3 c = uEdges + uSharp > 0.0 ? clean() : texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      c = mix(c, c * c * (3.0 - 2.0 * c), clamp((uContrast - 1.0) * 2.0, 0.0, 1.0));
      c *= mix(vec3(1.0), uLight, smoothstep(0.25, 0.9, l));
      c += uShadow * (1.0 - l) * (1.0 - l) * 0.4;
      vec2 q = vUv - 0.5;
      c *= 1.0 - uVignette * smoothstep(0.18, 0.72, dot(q, q) * 1.9);
      if (uPixel > 0.5) {
        c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.14);
        c = floor(clamp(c, 0.0, 1.0) * 11.0 + 0.5 + (bayer(gl_FragCoord.xy) - 0.5) * 0.42) / 11.0;
      } else c += (n(gl_FragCoord.xy) - 0.5) * uGrain;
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
   * @param {{ mood?: string, fov?: number, preserve?: boolean, looks?: boolean }} [options]
   */
  constructor(parent, options = {}) {
    this.parent = parent;
    const requested = graphicsSetting();
    this.renderer = new WebGLRenderer({
      // Without the passes that smooth edges, on phones and low graphics, the browser does it.
      antialias: requested === "low" || (requested === "auto" && Boolean(window.matchMedia?.("(pointer: coarse)").matches)), powerPreference: "high-performance", preserveDrawingBuffer: options.preserve ?? false,
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = EXPOSURE;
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
    /** Haze, lens and occlusion for the scene on show; a view sets these per frame. `sharp`: metres from the camera beyond which nothing is ever blurred. */
    this.air = { haze: 0, hazeNear: 14, hazeFar: 34, hazeColor: new Color(0), lens: 0, focus: 16, ao: 0.9, sharp: 180 };
    // Only the resort walk has a pixel look; dice and wheels stay sharp enough to read.
    this.look = options.looks ? lookSetting() : "modern"; this.walk = Boolean(options.looks);
    // Floors, water and the ground are drawn here but never in the floor's own reflection.
    this.camera.layers.enable(NO_MIRROR);
    this._frameCallbacks = new Set();
    this._slowFrames = 0;
    this._shadowAge = 0;
    this._lastTime = performance.now();
    this._elapsed = 0;

    this.auto = requested === "auto";
    this.applyTier(this.auto ? detectTier(this.renderer, options.looks) : requested);

    this._onSetting = () => {
      const next = graphicsSetting();
      this.auto = next === "auto";
      this.applyTier(this.auto ? detectTier(this.renderer, options.looks) : next);
    };
    this._onLook = () => { this.look = lookSetting(); this.applyTier(this.tierName); };
    window.addEventListener("mandalay:graphics", this._onSetting);
    if (options.looks) window.addEventListener("mandalay:look", this._onLook);
    this._resizer = new ResizeObserver(() => this.resize());
    this._resizer.observe(parent);
    this.resize();
  }

  applyTier(name) {
    this.tierName = name;
    this.tier = TIERS[name];
    this.renderer.shadowMap.enabled = this.tier.shadows > 0;
    this.renderer.shadowMap.autoUpdate = !this.tier.every;
    this._buildComposer();
    this.resize();
    this.onTier?.(this.tier, name);
  }

  _buildComposer() {
    this.composer?.dispose();
    this.scenePass?.dispose();
    this.mirror?.dispose();
    this.bloom?.dispose();
    this.composer = null; this.scenePass = null; this.mirror = null; this.bloom = null; this.grade = null;
    const pixel = this.look === "pixel";
    this.canvas.style.imageRendering = pixel ? "pixelated" : "";
    if (this.tier.mirror || this.tier.figures) this.mirror = new FloorMirror(pixel ? 1 : this.tier.mirror || this.tier.figures);
    if (!this.tier.bloom && !pixel) return;
    this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(4, 4, { type: HalfFloatType }));
    this.scenePass = new ScenePass(this);
    this.composer.addPass(this.scenePass);
    if (this.tier.bloom) {
      this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.42, 0.55, 0.92);
      this.composer.addPass(this.bloom);
    }
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE);
    // The pass copies what it is given, so hand it the real clock again.
    if (!prefersReducedMotion()) this.grade.uniforms.uTime = SHARED.uTime;
    this.grade.uniforms.uPixel.value = pixel ? 1 : 0;
    this.composer.addPass(this.grade);
  }

  /** Point the stage at a scene; the room builder calls this on every load. */
  setScene(scene, mood = "indoor") {
    const before = this.traced; this.scene = scene; this.traced = Boolean(scene.userData.traced);
    // Traced light has its own curve, the city's, and comes exposed; what it mirrors is the room itself.
    this.renderer.toneMapping = this.traced ? CustomToneMapping : ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.traced ? 1 : EXPOSURE;
    this._shadowAge = 0;
    SHARED.uMirror.value = 0;
    if (this.tier.ratio < 1 && Boolean(before) !== this.traced && this.width) this.resize();
    this._finish();
    if (this.traced) return;
    if (!this.moods.has(mood)) this.moods.set(mood, buildEnvironment(this.renderer, MOODS[mood] ?? MOODS.indoor));
    scene.environment = this.moods.get(mood);
  }

  /** Edges and definition of the last pass, for the room on show. */
  _finish() {
    // In traced light 1 is a white wall; only lamps, the sun on metal and signs are bright enough to spill over.
    if (this.bloom) Object.assign(this.bloom, this.traced ? { strength: 0.24, radius: 0.5, threshold: 3.4 } : { strength: 0.42, radius: 0.55, threshold: 0.92 });
    if (!this.grade) return;
    const u = this.grade.uniforms; const fine = this.walk && this.look !== "pixel";
    u.uEdges.value = fine ? 1 : 0; u.uSharp.value = fine ? (this.traced ? 0.22 : 0.14) : 0;
    const d = this.renderer.getPixelRatio(); u.uTexel.value.set(1 / Math.max(1, this.width * d), 1 / Math.max(1, this.height * d));
  }

  resize() {
    const w = Math.max(1, this.parent.clientWidth);
    const h = Math.max(1, this.parent.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * (this.tier.ratio >= 1 ? 1 : this.tier.ratio);
    // Baked light is cheap to draw, so a small screen on low gets the sharpness it has room for: about 740,000 dots, never fewer than before.
    const roomy = this.traced && this.tier.ratio < 1 && !this._plain ? Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(740000 / (w * h))) : 0;
    // The pixel look draws one dot for every whole block of screen pixels.
    const capped = this.look === "pixel" ? 1 / Math.max(1, Math.round(h / PIXEL_ROWS)) : Math.max(roomy, Math.min(ratio, this.tier.ratio * 1.35));
    this.renderer.setPixelRatio(capped);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.composer?.setPixelRatio(capped);
    this.composer?.setSize(w, h);
    this.mirror?.setSize(w * capped, h * capped);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    HALO_SCALE.value = (h * capped) / 2;
    this.width = w;
    this.height = h;
    this._finish();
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
    SHARED.uCalm.value = prefersReducedMotion() ? 1 : 0;
    for (const fn of this._frameCallbacks) fn(dt, this._elapsed);
    this._tickFade(dt);
    this.render();
    this._watchSpeed(raw);
  }

  render() {
    if (this.tier.every) {
      this.renderer.shadowMap.needsUpdate = !this._shadowAge;
      this._shadowAge = (this._shadowAge + 1) % this.tier.every;
    }
    // Under a ceiling the camera sees it; the walk's, high over the room, looks down through it.
    if (this.camera.position.y < (this.scene.userData.ceiling ?? 0)) this.camera.layers.enable(OVERHEAD); else this.camera.layers.disable(OVERHEAD);
    if (this.mirror && this.scene.userData.mirror && !this.held && (this.tier.mirror || this.traced)) this.mirror.render(this.renderer, this.scene, this.camera, this.tier.mirror ? null : this.scene.userData.still);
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
    } else if (this._slowFrames > 90 && this.traced && !this._plain) { this._slowFrames = 0; this._plain = true; this.resize(); }
  }

  /** Keep the curtain down whatever else asks, while a room is on its way; `null` lets it go up. */
  hold(on) { this.held = on; if (!on && this.fade === 1) this.fadeTo(0, 0.45); }

  _tickFade(dt) {
    if (this.held) { this.fade = 1; this._fadeTween = null; }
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
    window.removeEventListener("mandalay:look", this._onLook);
    this.composer?.dispose();
    this.scenePass?.dispose();
    this.mirror?.dispose();
    this.renderer.dispose();
    // Browsers keep about sixteen contexts alive and drop the oldest, which is the walk's own.
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

