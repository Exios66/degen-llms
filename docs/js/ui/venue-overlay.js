/**
 * The full-screen frame around every place you visit without leaving the page:
 * the pool deck, the bars, the dining rooms and the balcony. It owns opening,
 * closing, focus, keys and the chip readout; each place draws its own screens.
 */
import { fmtChips } from "../core.js";
import { coverScene, sfx } from "../sound.js";
import { reducedMotion } from "../settings.js";
import { modalOpen } from "./dialogs.js";
import { iconSvg } from "./icons.js";
import { menuButtonForKey } from "./menu-keys.js";
import { coverPage } from "./page-cover.js";
import { el } from "./shell.js";
import { countTo } from "./table-kit.js";
import { venueArt } from "./venue-art.js";

const BASE_Z = 1000;
const FOCUSABLE = "button:not([disabled]), a[href], input:not([disabled]), select, [tabindex='0']";

/** Open places, the one on top last. */
const open = [];

const labelOf = (node) => node?.querySelector?.("[data-label]")?.dataset.label ?? node?.getAttribute?.("aria-label") ?? node?.textContent?.trim();

export class VenueOverlay {
  /**
   * @param {HTMLElement} root
   * @param {{ onPersist?: () => void, onStatus?: (msg: string, kind?: string) => void,
   *           onClosed?: (result?: { net: number }) => void, onChipDelta?: (delta: number) => void }} hooks
   * @param {{ name: string, openClass: string, bodyClass: string, label: string, sound: [string, { air: string }] }} frame
   */
  constructor(root, hooks, frame) {
    this.root = root;
    this.hooks = hooks ?? {};
    this.frame = frame;
    this.session = null;
    this.active = false;
    this._onClosedOnce = null;
    this._cleanups = [];
    this._onKey = (e) => this._handleKey(e);
  }

  setSession(session) {
    this.session = session;
  }

  /** Called once, with the net change in chips, when this visit ends. */
  onceClosed(callback) {
    this._onClosedOnce = callback;
  }

  /* For the places themselves */

  _enter() {
    if (this.active) return;
    this.active = true;
    this._startChips = this.session.wallet.balance;
    this._returnFocus = document.activeElement ?? null;
    open.push(this);
    this.root.style.zIndex = String(BASE_Z + open.length);
    this.root.classList.add(this.frame.openClass);
    this.root.setAttribute("aria-hidden", "false");
    this.root.setAttribute("aria-live", "off");
    document.body.classList.add(this.frame.bodyClass);
    document.body.classList.add("venue-open");
    window.addEventListener("keydown", this._onKey);
    this._cover = coverScene(...this.frame.sound);
    coverPage(true);
    sfx("door");
  }

  /** Leave without asking. Every place's own `close()` ends here. */
  _leave() {
    if (!this.active) return;
    this.active = false;
    this._stopActivity();
    this._cover.lift();
    coverPage(false);
    const index = open.indexOf(this);
    if (index >= 0) open.splice(index, 1);
    window.removeEventListener("keydown", this._onKey);
    this.root.classList.remove(this.frame.openClass);
    this.root.setAttribute("aria-hidden", "true");
    this.root.replaceChildren();
    this._panel = null;
    document.body.classList.remove(this.frame.bodyClass);
    if (!open.length) document.body.classList.remove("venue-open");
    const net = this.session.wallet.balance - this._startChips;
    this._returnFocus?.focus?.({ preventScroll: true });
    this._returnFocus = null;
    if (net !== 0) this.hooks.onChipDelta?.(net);
    const once = this._onClosedOnce;
    this._onClosedOnce = null;
    once?.({ net });
    this.hooks.onClosed?.({ net });
    open.at(-1)?._refresh();
  }

  /** Move to another part of the place, which sounds different: a zone of the pool, one of the bars. */
  _playScene([band, place]) {
    this._cover.change(band, place);
  }

  /** Redraw when another place on top has closed. */
  _refresh() {}

  /** Run when the current screen is replaced: timers, listeners, animation loops. */
  _onStop(cleanup) {
    this._cleanups.push(cleanup);
  }

  _stopActivity() {
    for (const cleanup of this._cleanups.splice(0)) cleanup();
  }

  /** Call `step(seconds, elapsed)` every frame until the screen changes or `step` returns false. */
  _loop(step) {
    let id = 0;
    let last = null;
    let elapsed = 0;
    const tick = (now) => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      if (step(dt, elapsed) === false) return;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    const stop = () => cancelAnimationFrame(id);
    this._onStop(stop);
    return stop;
  }

  /** `run` after `ms`, unless the screen changes first. */
  _later(run, ms) {
    const id = window.setTimeout(run, ms);
    this._onStop(() => window.clearTimeout(id));
  }

  /**
   * Draw a screen. A new `key` slides in from the top; the same key keeps its scroll and focus.
   * @param {{ key: string, title: string, line?: string, still?: string, tone?: string,
   *           back: { label: string, run: () => void }, body: (Node | null)[], className?: string }} screen
   */
  _draw({ key, title, line = "", still = null, tone = "", back, body, className = "" }) {
    this._stopActivity();
    const same = this._panel && this._screenKey === key;
    const active = same && document.activeElement !== this._panel && this.root.contains?.(document.activeElement) ? document.activeElement : null;
    const label = labelOf(active);
    const scroll = same ? this._body?.scrollTop ?? 0 : 0;
    this._screenKey = key;
    this._chips = el("strong", { className: "venue__chips-value", textContent: fmtChips(this.session.wallet.balance) });
    this._shownChips = this.session.wallet.balance;
    this._body = el("div", { className: "venue__body" }, body.flat(2).filter(Boolean));
    this._panel = el("div", {
      className: `venue ${tone ? `venue--${tone}` : ""} ${className}${same || reducedMotion() ? "" : " is-arriving"}`.replace(/\s+/g, " ").trim(),
      role: "dialog", "aria-modal": "true", "aria-label": title, tabindex: "-1",
    }, [
      still ? el("img", { className: "venue__still", src: venueArt(still), alt: "" }) : null,
      el("header", { className: "venue__bar" }, [
        el("button", { type: "button", className: "venue__back", onclick: () => { sfx("back"); back.run(); } }, [
          el("span", { className: "venue__back-icon", innerHTML: iconSvg("back") }), back.label, el("kbd", { textContent: "Esc" }),
        ]),
        el("div", { className: "venue__title" }, [
          el("h1", { textContent: title }),
          line ? el("p", { textContent: line }) : null,
        ]),
        el("p", { className: "venue__chips" }, [el("span", { innerHTML: iconSvg("chip") }), this._chips]),
      ]),
      this._body,
    ]);
    this._back = back;
    this.root.replaceChildren(this._panel);
    this._body.scrollTop = scroll;
    const match = label ? [...this.root.querySelectorAll("button")].find((node) => labelOf(node) === label && !node.disabled) : null;
    (match ?? this._panel).focus({ preventScroll: true });
  }

  /** Bring the chip readout up to date and save. Call after every change of chips. */
  _paid() {
    this.hooks.onPersist?.();
    const now = this.session.wallet.balance;
    if (!this._chips || now === this._shownChips) return;
    const rose = now > this._shownChips;
    countTo(this._chips, this._shownChips, now);
    this._shownChips = now;
    this._chips.classList.remove("is-up", "is-down");
    this._chips.classList.add(rose ? "is-up" : "is-down");
  }

  _handleKey(e) {
    if (open.at(-1) !== this || modalOpen() || e.defaultPrevented) return;
    if (document.querySelector("#rewards-phone .is-open, #rewards-phone.is-open")) return;
    if (e.key === "Tab") { this._keepFocus(e); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (!e.repeat) { sfx("back"); this._back?.run(); }
      return;
    }
    if (this._screenKeyDown?.(e)) { e.preventDefault(); return; }
    if (e.repeat || !/^[1-9]$/.test(e.key)) return;
    const button = menuButtonForKey(this._body, e.key);
    if (!button) return;
    e.preventDefault();
    button.focus({ preventScroll: true });
    button.click();
  }

  _keepFocus(e) {
    const stops = [...this.root.querySelectorAll(FOCUSABLE)].filter((node) => node.offsetParent !== null);
    if (!stops.length) return;
    const first = stops[0];
    const last = stops.at(-1);
    const here = document.activeElement;
    if (e.shiftKey && (here === first || here === this._panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && here === last) { e.preventDefault(); first.focus(); }
    else if (!this.root.contains(here)) { e.preventDefault(); first.focus(); }
  }
}

/** A drawn stage beside its controls; stacked on narrow screens. */
export const stageAndSide = (stage, side, className = "") => el("div", { className: `venue-split ${className}`.trim() }, [
  el("div", { className: "venue-stage" }, [stage].flat().filter(Boolean)),
  el("div", { className: "venue-side" }, side.flat(2).filter(Boolean)),
]);
