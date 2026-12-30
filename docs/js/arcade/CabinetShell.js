/**
 * The frame every cabinet, stage and driving game plays in: the bar with score
 * and lives, the screen, side panels, on-screen pads and the cards shown before,
 * during and after a run. It owns the keyboard while it is open, so nothing
 * behind it reacts to a key meant for the game.
 */
import { el } from "../ui/shell.js";
import { iconSvg } from "../ui/icons.js";
import { coverPage } from "../ui/page-cover.js";
import { modalOpen } from "../ui/dialogs.js";
import { reducedMotion, touchOnly } from "../settings.js";
import { sfx } from "../sound.js";
import { HEIGHT, WIDTH } from "./engine/runner.js";

const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled), [tabindex='0']";

export class CabinetShell {
  /**
   * @param {HTMLElement} root empty overlay element to fill
   * @param {{
   *   title: string, accent?: string, width?: number, height?: number,
   *   left?: Node, right?: Node,
   *   pads?: { name: string, label: string, icon?: string, hold?: boolean, big?: boolean }[],
   *   onLeave: () => void, quit: string, pauseText?: string, onHush?: (quiet: boolean) => void,
   * }} spec
   */
  constructor(root, spec) {
    this.root = root;
    this.spec = spec;
    this.runner = null;
    this.state = "closed";
    this.values = {};
    this.onKeyDown = (e) => this.keyDown(e);
    this.onKeyUp = (e) => this.runner?.keyUp(e);
    this.onHide = () => { if (document.hidden) this.pause(); };
  }

  mount() {
    const { title, accent = "var(--brass)", width = WIDTH, height = HEIGHT, left, right, pads = [] } = this.spec;
    this.returnTo = document.activeElement;
    this.root.classList.add("encounter-overlay--active");
    this.canvas = el("canvas", { className: "cab__canvas", tabindex: "-1", role: "img", "aria-label": `${title} playfield` });
    this.cards = el("div", { className: "cab__cards" });
    this.live = el("p", { className: "sr-only", role: "status" });
    this.stats = el("div", { className: "cab__stats" });
    this.pauseButton = el("button", { type: "button", className: "icon-btn cab__pause", "aria-label": "Pause", title: "Pause", innerHTML: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>', onclick: () => this.pause() });
    const node = el("div", { className: "cab", role: "dialog", "aria-modal": "true", "aria-label": title, style: `--cab-accent:${accent};--cab-w:${width};--cab-h:${height}` }, [
      el("header", { className: "cab__bar" }, [
        el("h2", { className: "cab__title", textContent: title }),
        this.stats,
        this.pauseButton,
        el("button", { type: "button", className: "icon-btn cab__leave", "aria-label": this.spec.quit, title: this.spec.quit, innerHTML: iconSvg("close"), onclick: () => this.leave() }),
      ]),
      el("div", { className: "cab__body" }, [
        el("aside", { className: "cab__side" }, [left ?? ""]),
        el("div", { className: "cab__stage" }, [el("div", { className: "cab__screen" }, [this.canvas])]),
        el("aside", { className: "cab__side" }, [right ?? ""]),
        this.cards,
      ]),
      pads.length ? el("div", { className: "cab__pads", style: `--pads:${pads.length}` }, pads.map((pad) => this.pad(pad))) : null,
      this.live,
    ]);
    this.node = node;
    this.root.replaceChildren(node);
    this.hidden = [...this.root.parentElement.children].filter((n) => n !== this.root && !n.inert && !n.matches("script, style, link, .toasts, dialog"));
    for (const n of this.hidden) n.inert = true;
    coverPage(true);
    window.addEventListener("keydown", this.onKeyDown, true);
    window.addEventListener("keyup", this.onKeyUp, true);
    document.addEventListener("visibilitychange", this.onHide);
  }

  pad({ name, label, icon, hold = false, big = false }) {
    const node = el("button", { type: "button", tabindex: "-1", className: `cab__pad${big ? " cab__pad--big" : ""}`, "aria-label": label, "data-pad": name, innerHTML: icon ?? "" }, icon ? [] : [label]);
    node.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      node.classList.add("is-down");
      this.runner?.input(name);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      node.addEventListener(type, () => { node.classList.remove("is-down"); if (hold) this.runner?.input(`${name}-up`); });
    }
    node.addEventListener("contextmenu", (e) => e.preventDefault());
    return node;
  }

  /** True from the count-in to the results, paused or not. */
  get runs() { return this.state === "play" || this.state === "paused"; }

  setState(state) {
    this.state = state;
    this.changedAt = performance.now();
    this.node.dataset.state = state;
    this.pauseButton.disabled = state !== "play";
  }

  setRunner(runner) {
    this.runner?.stop();
    this.runner = runner;
  }

  /** Show a card over the screen, or clear it with null. */
  card(node, focus = ".btn.primary") {
    this.cards.replaceChildren(...(node ? [node] : []));
    if (node) (node.querySelector(focus) ?? node.querySelector(FOCUSABLE))?.focus({ preventScroll: true });
  }

  /** Let the cabinet play itself behind a card. `make(canvas, api, options)` builds the runner. */
  attract(make, card, focus) {
    // A run ended in the count-in comes straight back here, so the room comes back too.
    this.spec.onHush?.(false);
    this.demo(make);
    this.setState("attract");
    this.card(card, focus);
  }

  demo(make) {
    this.setRunner(make(this.canvas, { onEnded: () => this.demo(make) }, { auto: true, listen: false, countdown: 0 }));
    if (reducedMotion()) this.runner.still(); else this.runner.start();
  }

  /**
   * Start a run.
   * @param {Function} make as for attract
   * @param {{ onBegin?: Function, onHud: Function, onOver: Function, onEnded: Function }} api
   */
  play(make, api) {
    this.card(null);
    this.setRunner(null);
    this.setState("play");
    this.spec.onHush?.(true);
    this.setRunner(make(this.canvas, {
      ...api,
      onPause: () => { if (!modalOpen()) (this.state === "paused" ? this.resume() : this.pause()); },
    }, {}));
    this.runner.start();
    this.canvas.focus({ preventScroll: true });
  }

  pause() {
    if (this.state !== "play" || this.runner?.phase === "outro") return;
    this.runner.setPaused(true);
    this.setState("paused");
    sfx("click");
    this.card(el("div", { className: "cab__card cab__card--small" }, [
      el("h3", { textContent: "Paused" }),
      el("p", { textContent: this.spec.pauseText ?? "Your run is waiting right where you left it." }),
      el("button", { type: "button", className: "btn primary big", "data-quiet": "", innerHTML: "Resume <kbd>Esc</kbd>", onclick: () => this.resume() }),
      el("button", { type: "button", className: "btn cab__quit", textContent: "End this run", onclick: () => this.quitRun() }),
    ]));
  }

  resume() {
    if (this.state !== "paused") return;
    this.card(null);
    this.setState("play");
    this.runner.setPaused(false);
    this.canvas.focus({ preventScroll: true });
  }

  /** End a run early; the owner settles it with the score so far. */
  quitRun() {
    this.spec.onQuitRun?.(this.runner);
  }

  results(card, focus) {
    this.spec.onHush?.(false);
    this.setState("results");
    this.card(card, focus);
  }

  /** The cross in the corner, and Esc when nothing is being played. */
  leave() {
    if (this.state === "play") { this.pause(); return; }
    this.spec.onLeave();
  }

  say(text) { this.live.textContent = text; }

  /** @param {[string, string | number, string?][]} items label, value and an optional class */
  showStats(items) {
    const line = JSON.stringify(items);
    if (line === this.shownStats) return;
    this.shownStats = line;
    this.stats.replaceChildren(...items.map(([label, value, kind]) => el("span", { className: `cab__stat${kind ? ` cab__stat--${kind}` : ""}` }, [
      el("small", { textContent: label }), el("b", { textContent: typeof value === "number" ? value.toLocaleString() : value }),
    ])));
  }

  keyDown(e) {
    if (modalOpen()) return;
    if (e.key === "Tab") { this.trap(e); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // The casino's own shortcuts (menu numbers, P for the phone) must not see this key.
    e.stopPropagation();
    // The resort's gamepad support sends button presses as keys. The runner reads the pad itself.
    if (!e.isTrusted && (this.state === "play" || performance.now() - this.changedAt < 250)) { e.preventDefault(); return; }
    if (e.key === "Escape") {
      e.preventDefault();
      if (e.repeat) return;
      if (this.state === "paused") this.resume(); else this.leave();
      return;
    }
    if (e.key.toLowerCase() === "p" && !e.repeat && (this.state === "play" || this.state === "paused")) {
      if (this.state === "play") this.pause(); else this.resume();
      return;
    }
    if (this.state === "play") this.runner?.keyDown(e);
  }

  trap(e) {
    const stops = [...this.node.querySelectorAll(FOCUSABLE)].filter((n) => n.tabIndex >= 0 && n.offsetParent !== null);
    if (!stops.length) return;
    const at = stops.indexOf(document.activeElement);
    const next = e.shiftKey ? at - 1 : at + 1;
    if (at >= 0 && next >= 0 && next < stops.length) return;
    e.preventDefault();
    stops[e.shiftKey ? stops.length - 1 : 0].focus();
  }

  close() {
    if (!this.node) return;
    this.setRunner(null);
    window.removeEventListener("keydown", this.onKeyDown, true);
    window.removeEventListener("keyup", this.onKeyUp, true);
    document.removeEventListener("visibilitychange", this.onHide);
    this.spec.onHush?.(false);
    for (const n of this.hidden) n.inert = false;
    coverPage(false);
    this.root.classList.remove("encounter-overlay--active");
    this.root.replaceChildren();
    this.node = null;
    this.state = "closed";
    if (this.returnTo?.isConnected) this.returnTo.focus({ preventScroll: true });
  }
}

export const PAD_ICONS = {
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-8 7 8 7z" fill="currentColor"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l8 7-8 7z" fill="currentColor"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-8 7 8z" fill="currentColor"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 8 7-8z" fill="currentColor"/></svg>',
  fire: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="currentColor"/></svg>',
};

/** The controls for whatever this device has: keys, or what to tap. */
export function controlList({ keys, touch }, className = "") {
  return el("dl", { className }, (touchOnly() ? touch : keys).flatMap(([control, text]) => [el("dt", { textContent: control }), el("dd", { textContent: text })]));
}

/** The how-to-play panel. */
export function howToPanel({ keys, touch, tips }) {
  return el("div", { className: "cab__how" }, [
    el("h3", { textContent: "How to play" }),
    controlList({ keys, touch }),
    el("ul", {}, tips.map((text) => el("li", { textContent: text }))),
  ]);
}

/** A high-score table. `rows` from ArcadeState.board(). */
export function scorePanel(rows, { title = "High scores", at = null } = {}) {
  return el("div", { className: "cab__board" }, [
    el("h3", { textContent: title }),
    el("ol", {}, rows.map((row) => el("li", { className: `${row.mine ? "is-mine" : ""}${at != null && row.at === at ? " is-new" : ""}`.trim() }, [
      el("span", { textContent: row.name }), el("b", { textContent: row.score.toLocaleString() }),
    ]))),
  ]);
}
