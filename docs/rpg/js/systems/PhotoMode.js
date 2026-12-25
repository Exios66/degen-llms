/**
 * Photo mode: the guest holds still, the room carries on, and the camera is
 * yours. The view owns the lens (View3D.beginPhoto); this owns the controls,
 * the caption and the picture file.
 */
import { touchOnly } from "../../../js/settings.js";
import { sfx } from "../../../js/sound.js";
import { iconSvg } from "../../../js/ui/icons.js";
import { el } from "../../../js/ui/shell.js";
import { WORLD_PHASES, timeText } from "../../../js/world-cycle.js";
import { FINISHES, PHOTO_LIMITS as LIMITS, PLAYER_POSES } from "../data/photo.js";
import { getMapDefinition } from "./MapData.js";

/** Short enough for four in a row; the full name is read out. */
const HOUR_NAMES = ["Dawn", "Midday", "Dusk", "Night"];
const DEGREES = 180 / Math.PI;
const clamp = (value, [lo, hi]) => Math.min(hi, Math.max(lo, value));
/** Zoom reads from far (0) to near (100), in even steps to the eye. */
const zoomOf = (dist) => 100 * (1 - Math.log(dist / LIMITS.dist[0]) / Math.log(LIMITS.dist[1] / LIMITS.dist[0]));
const distOf = (zoom) => LIMITS.dist[0] * (LIMITS.dist[1] / LIMITS.dist[0]) ** (1 - zoom / 100);

/** One row per slider: the field of the shot, its range on screen, and how to read it out. */
const SLIDERS = [
  { key: "yaw", label: "Turn", min: -69, max: 69, from: (v) => v * DEGREES, to: (v) => v / DEGREES, say: (v) => `${Math.abs(Math.round(v))}° ${v < -0.5 ? "left" : v > 0.5 ? "right" : ""}`.trim() },
  { key: "pitch", label: "Tilt", min: 8, max: 78, from: (v) => v * DEGREES, to: (v) => v / DEGREES, say: (v) => `${Math.round(v)}°` },
  { key: "dist", label: "Zoom", min: 0, max: 100, from: zoomOf, to: distOf, say: (v) => `${Math.round(v)}%` },
  { key: "y", label: "Height", min: 0, max: 100, from: (v) => ((v - LIMITS.y[0]) / (LIMITS.y[1] - LIMITS.y[0])) * 100, to: (v) => LIMITS.y[0] + (v / 100) * (LIMITS.y[1] - LIMITS.y[0]), say: (v) => `${Math.round(v)}%` },
  { key: "wide", label: "Wide angle", min: 0, max: 100, from: (v) => ((v - 1) / (LIMITS.wide[1] - 1)) * 100, to: (v) => 1 + (v / 100) * (LIMITS.wide[1] - 1), say: (v) => `${Math.round(v)}%` },
  { key: "lens", label: "Lens blur", min: 0, max: 100, from: (v) => (v / LIMITS.lens[1]) * 100, to: (v) => (v / 100) * LIMITS.lens[1], say: (v) => `${Math.round(v)}%` },
  { key: "exposure", label: "Exposure", min: -20, max: 20, from: (v) => v * 10, to: (v) => v / 10, say: (v) => `${v > 0 ? "+" : ""}${(v / 10).toFixed(1)}` },
];
/** The time of day has a slider of its own under the four hours, in steps of ten minutes. */
const TIME = { key: "clock", label: "Time", min: 0, max: 143, from: (v) => v * 144, to: (v) => v / 144, say: (v) => timeText(v / 144) };
const FIELDS = ["yaw", "pitch", "dist", "x", "y", "z", "wide", "lens", "exposure"];

/** Keys that work while held: [field, direction]. */
const HELD = {
  arrowleft: ["yaw", -1], arrowright: ["yaw", 1], arrowup: ["pitch", 1], arrowdown: ["pitch", -1],
  a: ["side", -1], d: ["side", 1], w: ["ahead", 1], s: ["ahead", -1], q: ["y", -1], e: ["y", 1],
  "+": ["dist", -1], "=": ["dist", -1], "-": ["dist", 1], _: ["dist", 1],
};
const PAD_DEADZONE = 0.22;
/** Up to this many CSS pixels wide the caption stacks on the left (rpg.css has the same number). */
const NARROW = 560;

export class PhotoMode {
  /**
   * @param {import("../scenes/GameScenes.js").OverworldScene} scene
   * @param {HTMLElement} host where the controls go: over the picture
   */
  constructor(scene, host) {
    this.scene = scene;
    this.host = host;
    this.active = false;
    this.caption = true;
    this.held = new Set();
    this.pointers = new Map();
  }

  /** What the player is doing in the picture, read by the scene each frame. */
  get playerPose() { return this.active && this.pose && this.pose !== "hidden" ? this.pose : "idle"; }
  get playerHidden() { return this.active && this.pose === "hidden"; }

  open() {
    if (this.active) return;
    this.active = true;
    this.pose = "";
    this.facing = null;
    this.shot = this.scene.view.beginPhoto();
    this.limits = { ...LIMITS, pitch: this.scene.view.photoTilt };
    this.first = { ...this.shot };
    this._build();
    document.body.classList.add("is-photo");
    this.parts = [this.strip, this.panel, this.bar, this.status, this.blink];
    this.host.append(...this.parts);
    this.panel.show();
    this.save.focus({ preventScroll: true });
    this._listen();
    this._sync();
    sfx("lens");
  }

  close() {
    if (!this.active) return;
    this.active = false;
    this._unlisten();
    this.held.clear();
    this.pointers.clear();
    document.body.classList.remove("is-photo");
    for (const node of this.parts) node.remove();
    this.scene.view.endPhoto();
    this.scene.canvas.focus({ preventScroll: true });
    sfx("back");
  }

  // ─── The controls ──────────────────────────────────────────────────────

  _build() {
    const { shot, scene } = this;
    const def = getMapDefinition(scene.currentMapId);
    this.room = { id: scene.currentMapId, name: def.label ?? scene.currentMapId, wing: def.wing ?? "" };
    const choices = (label, options, pick) => {
      const buttons = options.map(([value, text, extra = {}]) => el("button", { type: "button", className: "photo__choice", "data-value": String(value), ...extra, onclick: () => { pick(value); sfx("click"); } }, [text]));
      return [el("fieldset", { className: "photo__group" }, [el("legend", { textContent: label }), el("div", { className: "photo__choices" }, buttons)]), buttons];
    };
    const [finish, finishes] = choices("Finish", Object.entries(FINISHES).map(([id, { label }]) => [id, label, { "data-finish": id }]), (id) => this.setFinish(id));
    this.finishes = finishes;
    const slider = (spec, turn) => {
      const id = `photo-${spec.key}`;
      const input = el("input", { type: "range", id, min: String(spec.min), max: String(spec.max), step: "1" });
      const output = el("output", { for: id });
      input.oninput = () => { turn(spec.to(Number(input.value))); this._sync(); };
      return { spec, input, output, row: el("div", { className: "photo__row" }, [el("label", { for: id, textContent: spec.label }), input, output]) };
    };
    const [hour, hours] = scene.view.hasHours ? choices("Hour", WORLD_PHASES.map((p) => [p.id, HOUR_NAMES[p.id], { "aria-label": p.label }]), (id) => this.setPhase(id)) : [null, []];
    this.hours = hours;

    const camera = SLIDERS.map((spec) => slider(spec.key === "pitch" ? { ...spec, min: Math.round(this.limits.pitch[0] * DEGREES) } : spec, (value) => { shot[spec.key] = clamp(value, this.limits[spec.key]); }));
    const time = hour ? [slider(TIME, (value) => scene.view.setPhotoClock(value))] : [];
    hour?.append(...time.map((s) => s.row));
    this.sliders = [...camera, ...time];
    const step = (label, icon, side, ahead) => el("button", {
      type: "button", className: `icon-btn photo__step photo__step--${icon}`, "aria-label": label, innerHTML: iconSvg("back"), onclick: () => { this._move(side, ahead); sfx("hover"); },
    });
    const poses = el("select", { id: "photo-pose", onchange: (e) => this.setPose(e.target.value) }, PLAYER_POSES.map(([value, text]) => el("option", { value, textContent: text })));
    const caption = el("input", { type: "checkbox", role: "switch", className: "switch", id: "photo-caption", checked: this.caption, onchange: (e) => { this.caption = e.target.checked; this._sync(); sfx("click"); } });

    this.save = el("button", { type: "button", className: "btn primary photo__save", onclick: () => this.take(), innerHTML: `${iconSvg("camera")}<span>Save picture</span>` });
    this.status = el("p", { className: "photo-status", role: "status" });
    this.panel = el("dialog", { className: "photo", id: "photo-mode", "aria-labelledby": "photo-title", "aria-describedby": "photo-help" }, [
      el("div", { className: "photo__head" }, [
        el("h2", { id: "photo-title", textContent: "Photo mode" }),
        el("button", { type: "button", className: "btn ghost small", textContent: "Hide", title: "Hide controls (H)", "aria-label": "Hide the controls", onclick: () => this.toggleControls() }),
        el("button", { type: "button", className: "icon-btn", "aria-label": "Leave photo mode", title: "Leave (Esc)", innerHTML: iconSvg("close"), onclick: () => this.close() }),
      ]),
      el("div", { className: "photo__body" }, [
        finish, hour,
        el("fieldset", { className: "photo__group" }, [el("legend", { textContent: "Camera" }), ...camera.map((s) => s.row),
          el("div", { className: "photo__row photo__row--move" }, [el("span", { id: "photo-move", textContent: "Move" }), el("div", { role: "group", "aria-labelledby": "photo-move", className: "photo__steps" }, [
            step("Move left", "left", -1, 0), step("Move right", "right", 1, 0), step("Move further", "far", 0, 1), step("Move nearer", "near", 0, -1),
            el("button", { type: "button", className: "btn small photo__centre", textContent: "You", title: "Centre on you (F)", "aria-label": "Centre the picture on you", onclick: () => { this.centre(); sfx("click"); } }),
          ])]),
        ]),
        el("fieldset", { className: "photo__group" }, [el("legend", { textContent: "In the picture" }),
          el("div", { className: "photo__row photo__row--wide" }, [el("label", { for: "photo-pose", textContent: "You" }), poses]),
          el("div", { className: "photo__row photo__row--wide" }, [el("label", { for: "photo-caption", textContent: "Caption with the room's name" }), caption]),
        ]),
        el("p", { className: "photo__help", id: "photo-help", textContent: touchOnly()
          ? "Drag to turn and tilt. Two fingers move and zoom."
          : "Drag to turn, right-drag to move, scroll to zoom. Arrows turn, WASD moves, Q and E change the height, F finds you. C saves, H hides this panel, Esc leaves." }),
      ]),
      el("div", { className: "photo__foot" }, [this.save, el("button", { type: "button", className: "btn", textContent: "Reset", onclick: () => this.reset() })]),
    ]);
    // The pad's B button closes a dialog directly.
    this.panel.addEventListener("close", () => this.close());

    // With the controls away there is still a shutter and a way back.
    this.bar = el("div", { className: "photo-bar", hidden: "" }, [
      el("button", { type: "button", className: "icon-btn", "aria-label": "Show the controls", title: "Show controls (H)", innerHTML: iconSvg("gear"), onclick: () => this.toggleControls() }),
      el("button", { type: "button", className: "icon-btn photo-bar__shutter", "aria-label": "Save picture", title: "Save picture (C)", innerHTML: iconSvg("camera"), onclick: () => this.take() }),
      el("button", { type: "button", className: "icon-btn", "aria-label": "Leave photo mode", title: "Leave (Esc)", innerHTML: iconSvg("close"), onclick: () => this.close() }),
    ]);
    this.strip = el("div", { className: "photo-caption", "aria-hidden": "true" }, [
      el("strong"), el("p", {}, [el("span", { textContent: "The Mandalay Bay" }), el("small")]),
    ]);
    this.blink = el("div", { className: "photo-blink", "aria-hidden": "true" });
  }

  /** Bring every control and the caption in line with the shot. */
  _sync() {
    const { shot } = this;
    const pixel = shot.finish === "pixel";
    for (const { spec, input, output } of this.sliders) {
      const value = spec.from(shot[spec.key]);
      const text = spec.say(value);
      if (output.textContent === text) continue;
      input.value = String(Math.round(value));
      input.style.setProperty("--fill", `${((value - spec.min) / (spec.max - spec.min)) * 100}%`);
      input.setAttribute("aria-valuetext", text);
      output.textContent = text;
    }
    // Big pixels are sharp from edge to edge.
    this.sliders.find((s) => s.spec.key === "lens").input.disabled = pixel;
    for (const b of this.finishes) b.setAttribute("aria-pressed", String(b.dataset.value === shot.finish));
    for (const b of this.hours) b.setAttribute("aria-pressed", String(Number(b.dataset.value) === shot.phase));
    const words = this._words();
    this.strip.hidden = !this.caption;
    this.strip.querySelector("strong").textContent = words.name;
    this.strip.querySelector("small").textContent = words.where;
  }

  /** The hour in the picture, by name. */
  get _hour() { return WORLD_PHASES[this.shot.phase].label; }

  _words() {
    return { name: this.room.name, where: [this.room.wing, this._hour].filter(Boolean).join(" · ") };
  }

  setFinish(id) { this.scene.view.setPhotoFinish(id); this._sync(); }
  setPhase(id) { this.scene.view.setPhotoPhase(id); this._sync(); }

  setPose(pose) {
    this.pose = pose;
    // Anyone who strikes a pose strikes it for the camera.
    const posing = pose && pose !== "hidden";
    this.facing = posing ? this.shot.yaw : null;
    if (posing) this.centre();
  }

  /** Point the camera at the player, chest high, from no further than makes them out. */
  centre() {
    const { shot, scene } = this;
    shot.x = clamp(scene.player.x / scene.tileSize, LIMITS.area);
    shot.z = clamp(scene.player.y / scene.tileSize, LIMITS.area);
    shot.y = 1.15;
    shot.dist = Math.min(shot.dist, 9);
    this._sync();
  }

  reset() {
    const { first, shot } = this;
    if (first.clock !== shot.clock) this.scene.view.setPhotoClock(first.clock);
    if (first.finish !== shot.finish) this.scene.view.setPhotoFinish(first.finish);
    for (const key of FIELDS) shot[key] = first[key];
    this._sync();
    sfx("back");
  }

  toggleControls() {
    const hide = this.bar.hidden;
    this.bar.hidden = !hide;
    this.panel.classList.toggle("is-away", hide);
    (hide ? this.bar.children[1] : this.save).focus({ preventScroll: true });
  }

  // ─── Moving the camera ─────────────────────────────────────────────────

  /** Shift the subject as seen on screen: `side` to the right, `ahead` into the picture. */
  _move(side, ahead) {
    const { shot } = this;
    const sin = Math.sin(shot.yaw);
    const cos = Math.cos(shot.yaw);
    shot.x = clamp(shot.x + side * cos - ahead * sin, LIMITS.area);
    shot.z = clamp(shot.z - side * sin - ahead * cos, LIMITS.area);
  }

  _nudge(field, amount) {
    const { shot } = this;
    if (field === "side") this._move(amount * 5, 0);
    else if (field === "ahead") this._move(0, amount * 5);
    else if (field === "dist") shot.dist = clamp(shot.dist * Math.exp(amount * 1.2), LIMITS.dist);
    else shot[field] = clamp(shot[field] + amount * { yaw: 1.1, pitch: 0.75, y: 2 }[field], this.limits[field]);
  }

  /** Held keys and the pad's right stick, once a frame. */
  tick(dt) {
    let moved = this.held.size > 0;
    for (const key of this.held) this._nudge(HELD[key][0], HELD[key][1] * dt);
    const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (pad) {
      const [x = 0, y = 0] = pad.axes.slice(2, 4).map((v) => (Math.abs(v) < PAD_DEADZONE ? 0 : v));
      const near = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      // Held shoulder: the stick slides the picture instead of turning it.
      const slide = pad.buttons[4]?.pressed || pad.buttons[5]?.pressed;
      if (x) this._nudge(slide ? "side" : "yaw", x * dt);
      if (y) this._nudge(slide ? "ahead" : "pitch", -y * dt);
      if (Math.abs(near) > 0.1) this._nudge("dist", -near * dt);
      moved ||= Boolean(x || y || Math.abs(near) > 0.1);
    }
    if (moved) this._sync();
  }

  _listen() {
    const { canvas } = this.scene;
    const key = (e) => {
      if (e.key === "Tab") return;
      // Nothing behind the camera may act on a key meant for it.
      e.stopImmediatePropagation();
      if (e.key === "Escape") { e.preventDefault(); this.close(); return; }
      // The pad sends arrows to move between controls, and Enter to press them.
      if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return;
      const name = e.key.toLowerCase();
      const field = e.target.tagName;
      if (field === "SELECT" || (field === "INPUT" && (name.startsWith("arrow") || name === " "))) return;
      if (HELD[name]) { e.preventDefault(); this.held.add(name); return; }
      if (e.repeat) return;
      if (name === "c" || (["enter", " "].includes(name) && e.target === canvas)) { e.preventDefault(); this.take(); }
      else if (name === "h") { e.preventDefault(); this.toggleControls(); }
      else if (name === "r") { e.preventDefault(); this.reset(); }
      else if (name === "f") { e.preventDefault(); this.centre(); }
    };
    const lift = (e) => {
      const name = e.key.toLowerCase();
      // Shift may be let go before the key it changed.
      for (const twin of ({ "=": "=+", "+": "=+", "-": "-_", _: "-_" })[name] ?? [name]) this.held.delete(twin);
    };
    const drop = () => this.held.clear();
    const down = (e) => {
      canvas.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, slide: e.button === 2 || e.button === 1 || e.shiftKey });
      e.preventDefault();
    };
    const move = (e) => {
      const last = this.pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)?.[1];
      const { shot } = this;
      // One screen pixel moves the subject by what that pixel covers at its distance.
      const tiles = (shot.dist * 1.25) / canvas.clientHeight / 2;
      if (other) {
        const before = Math.hypot(last.x - other.x, last.y - other.y);
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (before > 10 && after > 10) shot.dist = clamp(shot.dist * (before / after), LIMITS.dist);
        this._move(-dx * tiles / 2, dy * tiles / 2);
      } else if (last.slide) this._move(-dx * tiles, dy * tiles * 1.4);
      else {
        shot.yaw = clamp(shot.yaw - dx * 0.005, LIMITS.yaw);
        shot.pitch = clamp(shot.pitch + dy * 0.004, this.limits.pitch);
      }
      last.x = e.clientX; last.y = e.clientY;
      this._sync();
    };
    const up = (e) => this.pointers.delete(e.pointerId);
    const wheel = (e) => { e.preventDefault(); this.shot.dist = clamp(this.shot.dist * Math.exp(Math.sign(e.deltaY) * 0.09), LIMITS.dist); this._sync(); };
    const menu = (e) => e.preventDefault();
    const pairs = [
      [window, "keydown", key, true], [window, "keyup", lift, true], [window, "blur", drop],
      [canvas, "pointerdown", down], [canvas, "pointermove", move], [canvas, "pointerup", up], [canvas, "pointercancel", up],
      [canvas, "wheel", wheel, { passive: false }], [canvas, "contextmenu", menu],
    ];
    for (const [target, type, fn, options] of pairs) target.addEventListener(type, fn, options);
    this._unlisten = () => { for (const [target, type, fn, options] of pairs) target.removeEventListener(type, fn, options); };
  }

  // ─── The picture ───────────────────────────────────────────────────────

  async take() {
    if (!this.active || this._busy) return;
    this._busy = true;
    sfx("shutter");
    this.blink.classList.remove("is-on");
    void this.blink.offsetWidth;
    this.blink.classList.add("is-on");
    const name = `mandalay-bay-${this.room.id.replaceAll("_", "-")}-${this._hour?.toLowerCase().replace(" ", "-") ?? "now"}.png`;
    try {
      const picture = this.scene.view.photograph();
      if (this.caption) {
        const { clientWidth, clientHeight } = this.scene.canvas;
        drawCaption(picture, this._words(), this.strip.offsetHeight * (picture.height / clientHeight), clientWidth <= NARROW);
      }
      const blob = await new Promise((resolve) => { picture.toBlob(resolve, "image/png"); });
      if (!blob) throw new Error("empty picture");
      const url = URL.createObjectURL(blob);
      el("a", { href: url, download: name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      this.status.textContent = `Saved ${picture.width} × ${picture.height} picture to your downloads.`;
    } catch (err) {
      console.error(err);
      this.status.textContent = "This browser would not save the picture. Hide the controls and take a screenshot instead.";
    }
    // Said again for a second picture, then out of the next one's way.
    this.status.classList.add("is-on");
    clearTimeout(this._quiet);
    this._quiet = setTimeout(() => { this.status.classList.remove("is-on"); this.status.textContent = ""; }, 4000);
    this._busy = false;
  }
}

/** The caption bar as it looks on screen, `h` pixels tall along the bottom of the picture. */
function drawCaption(canvas, { name, where }, h, stacked) {
  const ctx = canvas.getContext("2d");
  const { width: w } = canvas;
  const top = canvas.height - h;
  const pad = h * 0.42;
  const back = ctx.createLinearGradient(0, top, 0, canvas.height);
  back.addColorStop(0, "#231531");
  back.addColorStop(1, "#130b1b");
  ctx.fillStyle = back;
  ctx.fillRect(0, top, w, h);
  const line = ctx.createLinearGradient(0, 0, w, 0);
  for (const [at, color] of [[0, "#a06e23"], [0.5, "#ffd98a"], [1, "#a06e23"]]) line.addColorStop(at, color);
  ctx.fillStyle = line;
  ctx.fillRect(0, top, w, Math.max(1, h * 0.025));
  ctx.textBaseline = "middle";
  if (stacked) {
    ctx.fillStyle = "#fff0cd";
    ctx.font = `400 ${Math.min(h * 0.36, w * 0.05)}px Marcellus, serif`;
    ctx.fillText(name, pad, top + h * 0.38, w - pad * 2);
    ctx.fillStyle = "#d6c4ab";
    ctx.font = `600 ${h * 0.19}px "Figtree Variable", sans-serif`;
    ctx.fillText(`The Mandalay Bay · ${where}`, pad, top + h * 0.73, w - pad * 2);
    return;
  }
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffd98a";
  ctx.font = `400 ${h * 0.25}px Marcellus, serif`;
  ctx.fillText("The Mandalay Bay", w - pad, top + h * 0.37);
  const house = ctx.measureText("The Mandalay Bay").width;
  ctx.fillStyle = "#d6c4ab";
  ctx.font = `600 ${h * 0.19}px "Figtree Variable", sans-serif`;
  ctx.fillText(where, w - pad, top + h * 0.67);
  const side = Math.max(house, ctx.measureText(where).width);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff0cd";
  ctx.font = `400 ${h * 0.44}px Marcellus, serif`;
  ctx.fillText(name, pad, top + h * 0.53, w - side - pad * 3);
}
