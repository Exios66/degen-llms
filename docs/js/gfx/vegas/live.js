/** One view of the town on a page of its own: a canvas over a still, drawn as the resort's clock goes on. */
import { ACESFilmicToneMapping, EffectComposer, HalfFloatType, OutputPass, RenderPass, UnrealBloomPass, Vector2, WebGLRenderTarget, WebGLRenderer } from "../../../vendor/three.bundle.js";
import { reducedMotion } from "../../settings.js";
import { resortClock } from "../../world-cycle.js";
import { HALO_SCALE, SHARED } from "../kit.js";
import { graphicsSetting } from "../look.js";
import { hourAt, newHour } from "./hours.js";
import { skyDome, still } from "./view.js";
import { PLACES } from "./data.js";

/** Dots per CSS dot at most, corner samples, and whether bright lights spill. */
const TIERS = { low: [0.75, 0, false], medium: [1, 4, true], high: [1.5, 4, true], ultra: [2, 4, true] };
/** Thirty pictures a second are plenty for lamps and traffic. Holding still, one for every half minute of the resort's clock. */
const [BEAT, PAUSE] = [31, 14000];

export class CityLive {
  /** @param {HTMLElement} parent @param {string | object} place @param {object} options as cityPicture takes them */
  constructor(parent, place, options) {
    const asked = graphicsSetting(); const phone = window.matchMedia?.("(pointer: coarse)").matches;
    this.quality = asked === "auto" ? (phone ? "medium" : "high") : asked;
    [this.ratio, this.samples, this.spill] = TIERS[this.quality];
    this.parent = parent; this.hour = newHour(); this.time = 40; this.drawn = -Infinity; this.late = 0; this.away = 0; this.seen = true;
    this.renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.toneMapping = ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.canvas = this.renderer.domElement; this.canvas.className = "city-live"; this.canvas.setAttribute("aria-hidden", "true");
    // The still underneath takes over again if the browser takes the context away.
    this.canvas.addEventListener("webglcontextlost", () => { if (!this.over) this.dispose(); });
    this.dome = skyDome();
    this._draw = () => { HALO_SCALE.value = this.h / 2; SHARED.uCalm.value = this.calm ? 1 : 0; if (this.chain) this.chain.render(); else { this.renderer.setRenderTarget(null); this.renderer.render(this.set.scene, this.set.camera); } };
    this._loop = (now) => { this.raf = requestAnimationFrame(this._loop); this.tick(now); };
    this.turn(place, options);
    parent.append(this.canvas);
    this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(parent);
    this.look = new IntersectionObserver(([entry]) => { this.seen = entry.isIntersecting; }); this.look.observe(parent);
    this.resize();
    this.raf = requestAnimationFrame(this._loop);
  }

  turn(place, options) {
    this._drop();
    this.set = still(place, typeof place === "string" ? PLACES[place] : place, { quality: this.quality, ...options }, this.dome);
    this.shape = options.width / options.height; this.lens = this.set.camera.fov;
    this.drawn = -Infinity; this.w = 0;
    this.resize();
  }

  _drop() {
    if (!this.set) return;
    this.set.scene.remove(this.dome); this.set.view.dispose(); this.set = null;
    this.bloom?.dispose(); this.chain?.dispose(); this.bloom = this.chain = null;
  }

  resize() {
    const [cw, ch] = [this.parent.clientWidth, this.parent.clientHeight]; if (!cw || !ch || !this.set) return;
    const ratio = Math.min(this.ratio, Math.max(1, window.devicePixelRatio || 1) * Math.min(1, this.ratio)); const w = Math.round(cw * ratio); const h = Math.round(ch * ratio);
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    const { camera, scene } = this.set; camera.aspect = w / h;
    // Cropped like the still under it (object-fit: cover): a wider frame loses at the top and the bottom.
    camera.fov = 2 * Math.atan(Math.tan((this.lens * Math.PI) / 360) * Math.min(1, this.shape / camera.aspect)) * (180 / Math.PI); camera.updateProjectionMatrix();
    this.bloom?.dispose(); this.chain?.dispose(); this.bloom = this.chain = null;
    if (this.spill || this.samples) {
      this.chain = new EffectComposer(this.renderer, new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: this.samples }));
      this.bloom = new UnrealBloomPass(new Vector2(w, h), 0.42, 0.55, 1);
      this.chain.addPass(new RenderPass(scene, camera)); this.chain.addPass(this.bloom); this.chain.addPass(new OutputPass());
    }
    this.drawn = -Infinity;
  }

  tick(now) {
    // A page that is drawn again takes its picture off and puts it back at once.
    if (!this.parent.isConnected) { this.away ||= now; if (now - this.away > 1500) this.dispose(); return; }
    this.away = 0;
    const since = now - this.drawn;
    if (document.hidden || !this.seen || since < (this.calm || this.late > 5 ? PAUSE : BEAT)) return;
    if (since < 1000) this._judge(since);
    this.calm = reducedMotion(); this.time += this.calm ? 0 : Math.min(0.1, since / 1000);
    hourAt(resortClock(), this.hour); if (this.bloom) this.bloom.threshold = this.hour.bloom;
    const first = this.drawn === -Infinity; this.drawn = now;
    this.set.shoot(this.hour, this.time, this._draw);
    if (first) this.canvas.classList.add("is-on");
  }

  /** Too slow by far: fewer dots first, then a picture only now and then. */
  _judge(since) {
    this.late = since > 70 ? this.late + 1 : Math.max(0, this.late - 0.25);
    if (this.late > 5 && this.ratio > 0.8) { this.ratio = this.ratio > 1 ? 1 : 0.75; this.late = 0; this.resize(); }
  }

  dispose() {
    if (this.over) return;
    this.over = true; cancelAnimationFrame(this.raf); this.watch?.disconnect(); this.look?.disconnect(); this._drop();
    this.dome.geometry.dispose(); this.dome.material.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.canvas.remove();
  }
}
