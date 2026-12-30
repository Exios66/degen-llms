/**
 * Everything written over the world in real text: name plates, door names, the
 * "E · Talk" prompt and the tap reticle. HTML, so it stays sharp at any zoom.
 */
const NAME_RANGE = 5.2;
const DOOR_RANGE = 6.5;
/** Height of a door's name by the side the door is on: over its frame, or on the low south wall. */
const LABEL_AT = { n: 2.75, s: 0.5, w: 2.95, e: 2.95 };
/** Height of the prompt in pixels. */
const PILL = 34;
/** Pixels kept between a label and the edge of the picture. */
const MARGIN = 8;
const CALM = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") ?? { matches: false };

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
    this._tap = null; this._taken = [];
  }

  /** Keep the names down for `ms` while a new room introduces itself. */
  hush(ms) {
    clearTimeout(this._hush);
    this.root.classList.add("is-hushed");
    this._hush = setTimeout(() => this.root.classList.remove("is-hushed"), ms);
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

  /** Give a label its text; how wide that makes it is measured when it is next placed. */
  _write(el, text) {
    if (el.textContent === text) return;
    el.textContent = text;
    el._half = null;
  }

  _place(el, at, alpha = 1) {
    if (el._half == null) { el._half = el.offsetWidth / 2; el._tall = el.offsetHeight; if (el.dataset.marker) { el._half = Math.max(el._half, 9); el._tall += 24; } }
    const edge = el._half + MARGIN;
    const x = edge * 2 < this.width ? Math.min(this.width - edge, Math.max(edge, at.x)) : at.x;
    // Two that would lie on each other: the later one moves up, gently, so that it does not hop while people walk.
    let y = at.y;
    for (const o of this._taken) if (Math.abs(o.x - x) < o.half + el._half + 4 && y > o.y - o.tall - 3 && y - el._tall < o.y + 3) y = o.y - o.tall - 4;
    const lift = at.y - y; el._lift = el._lift == null || CALM.matches ? lift : el._lift + (lift - el._lift) * 0.18; y = at.y - el._lift;
    this._taken.push({ x, y, half: el._half, tall: el._tall });
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    el.style.opacity = alpha.toFixed(2);
  }

  /** @param {import("../scenes/GameScenes.js").OverworldScene} scene */
  update(scene) {
    const { view } = scene;
    const px = scene.player.x / scene.tileSize;
    const pz = scene.player.y / scene.tileSize;
    const used = new Set();
    const quiet = !scene.nearbyShown;
    this.width = view.width ?? view.stage.width;
    this._taken = [];
    this._updatePrompt(scene, quiet);
    // One name at a time: that of whoever stands nearest. The others keep only the mark of an errand.
    let near = null; let least = NAME_RANGE;
    for (const { id } of scene.currentNpcs) { const a = scene.actors.get(id); if (!a) continue; const d = Math.hypot(a.x - px, a.z - pz) - (id === this._near ? 0.4 : 0); if (d < least) { least = d; near = id; } }
    this._near = near;

    for (const npc of [...scene.currentNpcs].sort((a, b) => (b.id === near) - (a.id === near))) {
      const a = scene.actors.get(npc.id);
      if (!a || (a.object && view.room?.things?.gone?.(a.x, a.z))) continue;
      const dist = Math.hypot(a.x - px, a.z - pz);
      const alerting = a.alert > scene._time;
      // The prompt hangs where the marker would.
      const marker = npc === scene.nearbyNpc && !quiet ? null : scene.questManager?.markerFor?.(npc.id) ?? null;
      const alpha = npc.id === near ? Math.min(1, (NAME_RANGE - dist) / 1.2) : 0;
      if (alpha <= 0 && !alerting && !marker) continue;
      // Over the head of a person, over the top of a statue; beside the head of a tall one, for the wall behind it may have something to say.
      const top = a.object ? view.room?.things?.top?.(a.x, a.z) ?? 0 : 0; const beside = top > 2.2 ? 0.95 : 0;
      const high = a.object ? Math.max(1.55, top + (beside ? -0.5 : 0.12)) : 1.98 * view.tall * (a.look?.height ?? 1); const at = view.project(a.x + beside, high, a.z);
      if (!at) continue;
      // A mark in the crown of a palm would seem to be the palm's: it is faint while whoever it belongs to stands behind something.
      const hidden = !alerting && !a.object && marker && dist > 3 && view.room?.hides?.(view.stage.camera.position, a.x, high - 0.4, a.z);
      const el = this._label(`npc:${npc.id}`, "world-label--name");
      const text = alerting ? "!" : (alpha > 0 ? a.name : "");
      const key = `${text}|${marker ?? ""}`;
      if (el.dataset.key !== key) {
        el.dataset.key = key;
        this._write(el, text);
        el._half = null;
        el.classList.toggle("is-alert", alerting);
        el.classList.toggle("is-pit", Boolean(npc.zone));
        el.classList.toggle("is-bare", !text);
        if (marker) el.dataset.marker = marker; else delete el.dataset.marker;
      }
      this._place(el, at, hidden ? 0.3 : alerting || marker ? 1 : alpha);
      used.add(`npc:${npc.id}`);
    }

    for (const d of view.room?.doorViews ?? []) {
      const dist = Math.hypot(d.x + 0.5 - px, d.y + 0.5 - pz);
      const guide = d.door.targetMap === scene.guideRoom;
      const alpha = guide ? 1 : Math.min(1, (DOOR_RANGE - dist) / 1.5);
      if (alpha <= 0 || !d.label || (d.signed && !guide)) continue;
      const at = view.project(d.x + 0.5, d.hang ?? (d.signed ? 1.1 : d.high ?? LABEL_AT[d.side] ?? LABEL_AT.w), d.side === "n" ? d.y : d.y + 0.5);
      if (!at) continue;
      const id = `door:${d.door.targetMap}`;
      if (used.has(id)) continue;
      const el = this._label(id, "world-label--door");
      this._write(el, d.label);
      el.classList.toggle("is-route", guide);
      this._place(el, at, alpha);
      used.add(id);
    }

    for (const [id, el] of this.pool) {
      if (used.has(id)) continue;
      el.remove();
      this.pool.delete(id);
    }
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
      ? scene.view.project(a.x, a.object ? 2 : 2.45 * scene.view.tall * (a.look?.height ?? 1), a.z)
      : scene.view.project(use.x, use.height + 0.45, use.z);
    if (!at) { this.prompt.hidden = true; return; }
    const verb = npc ? (a.object ? "Look" : "Talk") : (use.prompt ?? "Use");
    const pad = document.documentElement.dataset.input === "gamepad";
    const html = `<kbd>${pad ? "A" : "E"}</kbd><span></span>`;
    if (this.prompt.dataset.key !== `${pad}${verb}`) {
      this.prompt.dataset.key = `${pad}${verb}`;
      this.prompt.innerHTML = html;
      this.prompt.lastChild.textContent = verb;
      this.prompt._half = null;
    }
    const whom = npc ? a.name : use.name;
    const say = whom ? `${verb}: ${whom}` : verb;
    if (this.prompt.getAttribute("aria-label") !== say) this.prompt.setAttribute("aria-label", say);
    this.prompt.hidden = false;
    if (this.prompt._half == null) { this.prompt._half = this.prompt.offsetWidth / 2; this.prompt._tall = this.prompt.offsetHeight; }
    this._overHeads(scene, at);
    this._place(this.prompt, at);
  }

  /** Behind a low table the prompt would hang in front of somebody's face, so lift it over them. */
  _overHeads(scene, at) {
    const reach = this.prompt._half + 10;
    for (let pass = 0; pass < 3; pass += 1) {
      let clear = true;
      for (const a of scene.actors.values()) {
        if (a.object || !a.look || (a.speed && a.id !== "player") || Math.abs(a.x - scene.player.x / scene.tileSize) > 4) continue;
        const y = (a.y ?? 0) - (a.pose === "sit" ? 0.15 : 0);
        const crown = scene.view.project(a.x, y + 1.5 * scene.view.tall * (a.look.height ?? 1), a.z);
        const chin = scene.view.project(a.x, y + 1.08 * scene.view.tall * (a.look.height ?? 1), a.z);
        if (!crown || !chin || Math.abs(crown.x - at.x) > reach || at.y < crown.y + 1 || at.y - PILL > chin.y) continue;
        at.y = crown.y;
        clear = false;
      }
      if (clear) return;
    }
  }

  destroy() { clearTimeout(this._hush); this.root.remove(); }
}
