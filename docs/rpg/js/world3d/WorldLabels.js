/**
 * Everything written over the world in real text: name plates, door names, the
 * "E · Talk" prompt and the tap reticle. HTML, so it stays sharp at any zoom.
 */
const NAME_RANGE = 5.2;
const DOOR_RANGE = 6.5;

export class WorldLabels {
  constructor(root) {
    this.root = document.createElement("div");
    this.root.className = "world-labels";
    root.appendChild(this.root);
    this.pool = new Map();
    this.prompt = document.createElement("button");
    this.prompt.type = "button";
    this.prompt.className = "world-prompt";
    this.prompt.tabIndex = -1;
    this.prompt.hidden = true;
    this.prompt.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onPrompt?.();
    });
    this.reticle = document.createElement("div");
    this.reticle.className = "world-reticle";
    this.root.append(this.prompt, this.reticle);
    this._tap = null;
  }

  tap(x, z, ok) {
    this._tap = { x, z, until: performance.now() + 420 };
    this.reticle.className = `world-reticle world-reticle--${ok ? "ok" : "no"}`;
    void this.reticle.offsetWidth;
    this.reticle.classList.add("is-on");
  }

  _label(id, cls) {
    let el = this.pool.get(id);
    if (!el) {
      el = document.createElement("div");
      el.className = `world-label ${cls}`;
      this.pool.set(id, el);
      this.root.appendChild(el);
    }
    return el;
  }

  _place(el, at, alpha = 1) {
    el.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    el.style.opacity = alpha.toFixed(2);
  }

  /** @param {import("../scenes/GameScenes.js").OverworldScene} scene */
  update(scene) {
    const { view } = scene;
    const px = scene.player.x / scene.tileSize;
    const pz = scene.player.y / scene.tileSize;
    const used = new Set();
    const quiet = !scene.nearbyShown;

    for (const npc of scene.currentNpcs) {
      const a = scene.actors.get(npc.id);
      if (!a) continue;
      const dist = Math.hypot(a.x - px, a.z - pz);
      const alerting = a.alert > scene._time;
      const marker = scene.questManager?.markerFor?.(npc.id) ?? null;
      const alpha = Math.min(1, (NAME_RANGE - dist) / 1.2);
      if (alpha <= 0 && !alerting && !marker) continue;
      const at = view.project(a.x, a.object ? 1.55 : 1.98 * (a.look?.height ?? 1), a.z);
      if (!at) continue;
      const el = this._label(`npc:${npc.id}`, "world-label--name");
      const text = alerting ? "!" : (alpha > 0 ? a.name : "");
      const key = `${text}|${marker ?? ""}`;
      if (el.dataset.key !== key) {
        el.dataset.key = key;
        el.textContent = text;
        el.classList.toggle("is-alert", alerting);
        el.classList.toggle("is-pit", Boolean(npc.zone));
        el.classList.toggle("is-bare", !text);
        if (marker) el.dataset.marker = marker; else delete el.dataset.marker;
      }
      this._place(el, at, alerting || marker ? 1 : alpha);
      used.add(`npc:${npc.id}`);
    }

    for (const d of view.room?.doorViews ?? []) {
      const dist = Math.hypot(d.x + 0.5 - px, d.y + 0.5 - pz);
      const guide = d.door.targetMap === scene.guideRoom;
      const alpha = guide ? 1 : Math.min(1, (DOOR_RANGE - dist) / 1.5);
      if (alpha <= 0 || !d.label) continue;
      const at = view.project(d.x + 0.5, d.side === "n" ? 2.75 : (d.side === "s" ? 0.5 : 2.4), d.side === "n" ? d.y : d.y + 0.5);
      if (!at) continue;
      const id = `door:${d.door.targetMap}`;
      if (used.has(id)) continue;
      const el = this._label(id, "world-label--door");
      if (el.textContent !== d.label) el.textContent = d.label;
      el.classList.toggle("is-route", guide);
      this._place(el, at, alpha);
      used.add(id);
    }

    for (const [id, el] of this.pool) {
      if (used.has(id)) continue;
      el.remove();
      this.pool.delete(id);
    }
    this._updatePrompt(scene, quiet);
    if (this._tap) {
      const at = view.project(this._tap.x, 0.02, this._tap.z);
      if (at) this.reticle.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) translate(-50%, -50%)`;
      if (performance.now() > this._tap.until) { this._tap = null; this.reticle.classList.remove("is-on"); }
    }
  }

  _updatePrompt(scene, quiet) {
    const npc = scene.nearbyNpc;
    const use = scene.nearbyUse;
    if (quiet || (!npc && !use)) { this.prompt.hidden = true; return; }
    const a = npc ? scene.actors.get(npc.id) : null;
    const at = npc
      ? scene.view.project(a.x, a.object ? 2 : 2.45 * (a.look?.height ?? 1), a.z)
      : scene.view.project(use.x, use.height + 0.45, use.z);
    if (!at) { this.prompt.hidden = true; return; }
    const verb = npc ? (a.object ? "Look" : "Talk") : (use.prompt ?? "Use");
    const pad = document.documentElement.dataset.input === "gamepad";
    const html = `<kbd>${pad ? "A" : "E"}</kbd><span></span>`;
    if (this.prompt.dataset.key !== `${pad}${verb}`) {
      this.prompt.dataset.key = `${pad}${verb}`;
      this.prompt.innerHTML = html;
      this.prompt.lastChild.textContent = verb;
    }
    this.prompt.hidden = false;
    this._place(this.prompt, at);
  }

  destroy() { this.root.remove(); }
}
