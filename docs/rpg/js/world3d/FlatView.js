/**
 * Floor-plan view for browsers without WebGL. Same interface as View3D, drawn
 * on a 2D canvas: every room, door and guest is still there and playable.
 */
import { TILE } from "../systems/MapTiles.js";

const N = 30;
const COLORS = {
  [TILE.LOBBY]: "#d9c6a4", [TILE.CARPET]: "#4a142c", [TILE.FELT]: "#0f4a48", [TILE.WATER]: "#1b8a9c", [TILE.WALL]: "#1a0e18",
  [TILE.VIP]: "#1c1624", [TILE.AQUA]: "#a8c4b8", [TILE.ROAD]: "#2c2a32", [TILE.SAND]: "#e0c48c", [TILE.STAGE]: "#2a1c20",
  [TILE.SPA]: "#8e9a8e", [TILE.PATH]: "#c48a44", [TILE.TRIM]: "#5a2e26", [TILE.ICE]: "#a9d8ec", [TILE.GLASS]: "#3a5a6a",
};
const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, "0").slice(-6)}`;

export class FlatView {
  static async create(root, options) { return new FlatView(root, options); }

  constructor(root, { tileSize }) {
    this.root = root;
    this.tileSize = tileSize;
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("tabindex", "0");
    this.canvas.style.cssText = "width:100%;height:100%;outline:none;display:block";
    root.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this.userZoom = 1;
    this.focus = { x: 15, z: 15 };
    this._callbacks = new Set();
    this._fade = 0;
    this._observer = new ResizeObserver(() => this._resize());
    this._observer.observe(root);
    this._resize();
  }

  get crowd() { return 0.35; }
  get zoom() { return this.px / this.tileSize; }

  _resize() {
    this.width = Math.max(1, this.root.clientWidth);
    this.height = Math.max(1, this.root.clientHeight);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = this.width * ratio;
    this.canvas.height = this.height * ratio;
    this.ratio = ratio;
    this.px = Math.max(28, Math.min(this.width / 9.5, this.height / 12)) / this.userZoom;
  }

  load(spec) { this.spec = spec; this._snap = true; }
  sync(actors) { this.actors = [...actors]; }
  zoomBy(factor) { this.userZoom = Math.min(1.7, Math.max(0.55, this.userZoom * factor)); this._resize(); }
  shake() {}
  flash() {}
  fade(to) { this._fade = to; }

  frame(target) {
    const { ctx, px, spec } = this;
    if (!spec) return;
    this.focus = { x: target.x, z: target.z };
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.fillStyle = "#0b0710";
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.translate(this.width / 2 - target.x * px, this.height / 2 - target.z * px);
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        const tile = spec.layers.ground[y][x];
        ctx.fillStyle = COLORS[tile] ?? "#0b0710";
        ctx.fillRect(x * px, y * px, px + 0.5, px + 0.5);
        if (spec.layers.collision[y][x] && tile !== TILE.WALL && tile !== TILE.WATER && tile !== TILE.VOID) {
          ctx.fillStyle = "rgba(226,172,74,0.5)";
          ctx.beginPath(); ctx.roundRect(x * px + 2, y * px + 2, px - 4, px - 4, px * 0.2); ctx.fill();
        }
      }
    }
    ctx.strokeStyle = "#ffc866"; ctx.lineWidth = 3;
    for (const d of spec.doors) ctx.strokeRect(d.x * px + 3, d.y * px + 3, px - 6, px - 6);
    for (const a of this.actors ?? []) {
      if (a.visible === false) continue;
      ctx.fillStyle = a.look ? hex(a.look.color ?? 0xe2ac4a) : "#e2ac4a";
      ctx.beginPath(); ctx.arc(a.x * px, a.z * px, px * 0.34, 0, 7); ctx.fill();
      ctx.lineWidth = a.id === "player" ? 4 : 1.5;
      ctx.strokeStyle = a.id === "player" ? "#ffffff" : "#0b0710"; ctx.stroke();
      if (a.look) { ctx.fillStyle = hex(a.look.skin ?? 0xd8a47c); ctx.beginPath(); ctx.arc(a.x * px, a.z * px - px * 0.12, px * 0.18, 0, 7); ctx.fill(); }
    }
    if (this._fade > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(11,7,16,${this._fade})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  pick(px, py) {
    return { x: this.focus.x + (px - this.width / 2) / this.px, z: this.focus.z + (py - this.height / 2) / this.px };
  }

  project(x, y, z) {
    const at = { x: this.width / 2 + (x - this.focus.x) * this.px, y: this.height / 2 + (z - this.focus.z) * this.px - y * this.px * 0.45 };
    return at.x < -40 || at.y < -40 || at.x > this.width + 40 || at.y > this.height + 40 ? null : at;
  }

  onFrame(fn) { this._callbacks.add(fn); return () => this._callbacks.delete(fn); }

  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    this._t = 0;
    const loop = (now) => {
      if (!this._running) return;
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this._last) / 1000);
      this._last = now;
      this._t += dt;
      for (const fn of this._callbacks) fn(dt, this._t);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() { this._running = false; cancelAnimationFrame(this._raf); }
  destroy() { this.stop(); this._observer.disconnect(); this.canvas.remove(); }
}
