/** What the blackjack and hold'em tables share: pacing that can be skipped, cards and chips in flight, guests and keys. */
import { fmtChips } from "../core.js";
import { pace, reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { takeWords } from "../while-away.js";
import { modalOpen } from "./dialogs.js";
import { createPlayingCardEl } from "./playing-cards.js";
import { el } from "./shell.js";
import { chipEl, chipPile, chipsFor } from "./table-kit.js";
import { elsewhere, saveQuietly } from "./wheel-dice-kit.js";

/** Runs a table's animations at the player's speed, and lets the player skip to the end of them. */
export function createPacer() {
  let hurry = false;
  let release = () => {};
  let skipped = null;
  const arm = () => { skipped = new Promise((resolve) => { release = resolve; }); };
  arm();
  const running = new Set();
  return {
    get hurrying() { return hurry; },
    /** A pause, or nothing at all once the player has skipped. */
    wait(ms) {
      if (hurry) return Promise.resolve();
      let id;
      return Promise.race([new Promise((resolve) => { id = setTimeout(resolve, pace(ms)); }), skipped]).then(() => clearTimeout(id));
    },
    /** Play keyframes on a node and resolve when they end. */
    async animate(node, frames, { ms, easing = "cubic-bezier(.2,.75,.25,1)", delay = 0, fill = "backwards" }) {
      if (hurry || reducedMotion() || !node.isConnected) return;
      const animation = node.animate(frames, { duration: pace(ms), delay: pace(delay), easing, fill });
      running.add(animation);
      await animation.finished.catch(() => {});
      running.delete(animation);
    },
    skip() {
      hurry = true;
      release();
      for (const animation of running) animation.finish();
    },
    /** Back to normal speed for what comes next. */
    reset() {
      if (!hurry) return;
      hurry = false;
      arm();
    },
  };
}

const centre = (node) => {
  const r = node.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};

/** Slide a card already in its place there from `from`, turning face up on the way unless it stays down. */
export function dealCard(pacer, node, from, { ms = 380, spin = 24, turn = true } = {}) {
  sfx("deal");
  if (!from?.isConnected || !node.isConnected) return Promise.resolve();
  const [ax, ay] = centre(from);
  const [bx, by] = centre(node);
  const inner = node.querySelector(".playing-card__inner");
  if (turn && inner?.querySelector(".playing-card__face")) {
    pacer.animate(inner, [{ transform: "rotateY(180deg)" }, { transform: "rotateY(180deg)", offset: 0.35 }, { transform: "none" }], { ms, easing: "ease-out" });
  }
  return pacer.animate(node, [
    { transform: `translate(${ax - bx}px, ${ay - by}px) rotate(${spin}deg) scale(.8)` },
    { transform: "none" },
  ], { ms });
}

/** Turn a face-down card over in place. Returns the node that replaced it. */
export function turnCard(pacer, node, card, { ms = 440 } = {}) {
  const face = createPlayingCardEl(card, { deal: false });
  node.replaceWith(face);
  sfx("flip");
  const done = pacer.animate(face.firstElementChild, [
    { transform: "rotateY(180deg)" },
    { transform: "rotateY(90deg) scale(1.07)", offset: 0.5 },
    { transform: "none" },
  ], { ms, easing: "ease-in-out" });
  return { node: face, done };
}

/** A few chips worth `amount`, sent across the table. */
export function sendChips(pacer, layer, from, to, amount, { ms = 460, size = 28, delay = 0 } = {}) {
  if (!amount || !from?.isConnected || !to?.isConnected || pacer.hurrying || reducedMotion()) return Promise.resolve();
  const frame = layer.getBoundingClientRect();
  const [ax, ay] = centre(from);
  const [bx, by] = centre(to);
  const values = chipsFor(amount, 4);
  const flights = values.map((value, i) => {
    const chip = chipEl(value, { size });
    chip.classList.add("flying-chip");
    chip.style.left = `${ax - frame.left - size / 2}px`;
    chip.style.top = `${ay - frame.top - size / 2 - i * 4}px`;
    layer.appendChild(chip);
    const dx = bx - ax;
    const dy = by - ay;
    return pacer.animate(chip, [
      { transform: "none" },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 26}px) rotate(130deg)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) rotate(260deg)` },
    ], { ms, delay: delay + i * 45, easing: "cubic-bezier(.35,.1,.3,1)", fill: "both" }).then(() => chip.remove());
  });
  return Promise.all(flights).then(() => { sfx("chip"); });
}

/** Chips resting on the felt with their total, or an empty spot. */
export const restingChips = (amount, size = 34) => (amount ? chipPile(amount, { size }) : null);

/** A round portrait of somebody at the table. */
export function guestPortrait(look, { size = 96, turn = 0 } = {}) {
  const canvas = el("canvas", { className: "guest-face", width: String(size), height: String(size), "aria-hidden": "true" });
  import("../gfx/portrait.js")
    .then(({ paintPortrait }) => paintPortrait(canvas, look, { frame: "face", turn }))
    .catch(() => canvas.classList.add("is-blank"));
  return canvas;
}

/** Save the wallet and show it as it stands. The walk's own bar waits until the engine has finished its move. */
export function showChips(ctx) {
  ctx.persist();
  if (!ctx.hasHud) queueMicrotask(() => ctx.render());
}

/**
 * Single-key shortcuts for a card table or a slot machine. They run before the page's own keys and
 * stand down for dialogs, the phone and text fields. An action returning false
 * leaves the key to everyone else, and one marked `repeats` runs while the key is held.
 */
export function gameKeys(ctx, root, actions) {
  // A button last used with the mouse keeps the focus, but Space then means the
  // table's own action. Someone walking the buttons with Tab presses them instead.
  let walking = false;
  const actionFor = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !root.isConnected || modalOpen() || ctx.rewardsPhone?.isOpen?.()) return null;
    const { target } = e;
    const pressing = e.key === " " || e.key === "Enter";
    if (target instanceof Element) {
      if (elsewhere(root, target, walking)) return null;
      if (target.closest("input:not([type=range]), textarea, select, [contenteditable]")) return null;
      if (pressing && walking && target.closest("button, a") && !target.closest(".wd-go")) return null;
    }
    return actions[e.key === " " ? "space" : e.key.toLowerCase()] ?? null;
  };
  const onKey = (e) => {
    if (e.key === "Tab") walking = true;
    const action = actionFor(e);
    if (!action) return;
    if ((!e.repeat || action.repeats) && action() === false) return;
    e.preventDefault();
    e.stopPropagation();
  };
  // Firefox presses a focused button as Space comes up.
  const onKeyUp = (e) => { if (e.key === " " && actionFor(e)) e.preventDefault(); };
  const onPointer = () => { walking = false; };
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", onKeyUp, true);
  document.addEventListener("pointerdown", onPointer, true);
  return () => {
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("keyup", onKeyUp, true);
    document.removeEventListener("pointerdown", onPointer, true);
  };
}

/** Tell the page how tall the dock is, so the phone button can stay clear of it. Returns a function that stops. */
export function watchDock(dock) {
  const page = document.documentElement.style;
  const watcher = new ResizeObserver(() => page.setProperty("--dock-h", `${dock.offsetHeight}px`));
  watcher.observe(dock);
  return () => { watcher.disconnect(); page.removeProperty("--dock-h"); };
}

/** Start the keyboard on the table's main button, once the host has placed its own focus. */
export function focusFirst(root, button) {
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (!root.isConnected || modalOpen() || (!root.contains(active) && !active.contains(root))) return;
    button.focus({ preventScroll: true });
  });
}

/** Settle the hand in play if the tab closes. Returns a function that stops listening. */
export function settleOnExit(ctx, settle) {
  const leave = () => { settle(); saveQuietly(ctx); };
  // A page brought back by the browser's Back button may show a hand that has been settled.
  const back = (e) => {
    if (!e.persisted) return;
    for (const line of takeWords(ctx.session)) ctx.addStatusNote(line);
    ctx.render();
  };
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", back);
  return () => {
    window.removeEventListener("pagehide", leave);
    window.removeEventListener("pageshow", back);
  };
}

/** Button with its shortcut shown, named "Stand (S)" for anyone who cannot see it. */
export function keyButton(label, key, onclick, className = "btn") {
  return el("button", { type: "button", className, "aria-label": `${label} (${key})`, onclick }, [
    el("span", { textContent: label }), el("kbd", { "aria-hidden": "true", textContent: key }),
  ]);
}

/** Give a key button a new label. */
export function relabel(button, label, key) {
  if (button.firstElementChild.textContent === label) return;
  button.firstElementChild.textContent = label;
  button.setAttribute("aria-label", `${label} (${key})`);
}

/** "$150 ahead", "$40 behind" or "even". */
export const standing = (net) => (net > 0 ? `${fmtChips(net)} ahead` : net < 0 ? `${fmtChips(-net)} behind` : "even");

/** A list as people say it: "a, b and c". */
export const listText = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0] ?? "");
