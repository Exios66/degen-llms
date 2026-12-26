/**
 * Parts every game table shares: chips and the tray you pick them from, chips in
 * flight, counting numbers, celebrations, the dealer's place and the odds card.
 */
import { openOddsCard } from "./odds-card.js";
import { fmtChips } from "../core.js";
import { getSessionDealer, pickQuip } from "../dealers.js";
import { pace, reducedMotion, getSetting, onSettingChange } from "../settings.js";
import { isSalonVenue } from "../salon-exclusives.js";
import { sfx } from "../sound.js";
import { seeded } from "../gfx/hash.js";
import { el } from "./shell.js";
import { iconSvg } from "./icons.js";

/** The colour of the felt. The salon lays navy cloth unless the guest picked a colour of their own. */
export function tableFelt(runtime) {
  const chosen = getSetting("felt");
  return chosen === "green" && isSalonVenue(runtime) ? "navy" : chosen;
}

export const CHIP_VALUES = [100_000, 25_000, 5_000, 1_000, 500, 100, 25, 5, 1];

const short = (n) => (n >= 1000 ? `${Number((n / 1000).toFixed(n % 1000 ? 1 : 0))}K` : String(n));

export function chipEl(value, { size = 54, tag = "span", attrs = {} } = {}) {
  const denom = CHIP_VALUES.find((v) => value >= v) ?? 1;
  return el(tag, { className: "chip", "data-v": String(denom), style: `--size:${size}px`, ...attrs }, [el("span", { textContent: short(value) })]);
}

/** Break an amount into the fewest chips, largest first. */
export function chipsFor(amount, max = 8) {
  const out = [];
  let left = Math.floor(amount);
  for (const value of CHIP_VALUES) {
    while (left >= value && out.length < max) { out.push(value); left -= value; }
  }
  return out;
}

/** A stack of chips with its total underneath. */
export function chipPile(amount, { size = 38, label = true } = {}) {
  const chips = chipsFor(amount).map((value, i) => {
    const chip = chipEl(value, { size });
    chip.style.setProperty("--i", String(i));
    return chip;
  });
  if (chips.length) chips.at(-1).querySelector("span").textContent = short(chipsFor(amount).at(-1));
  return el("span", { className: "chip-pile", style: `--size:${size}px`, role: "img", "aria-label": `${fmtChips(amount)} bet` }, [
    ...chips,
    label ? el("span", { className: "chip-pile__sum", textContent: fmtChips(amount) }) : null,
  ]);
}

/** The chips worth offering for a table's limits and the player's balance. */
export function denominations({ min = 1, max = Infinity, balance = Infinity }) {
  const ceiling = Math.min(max, balance);
  const usable = CHIP_VALUES.filter((v) => v <= Math.max(ceiling, 1) && v >= Math.min(min, 100) / 5);
  return usable.slice(0, 5).reverse();
}

/**
 * Pick-a-chip row. Redraws itself; read the choice from `tray.value`.
 * @param {{ min?: number, max?: number, balance: number, value?: number, onPick?: (v: number) => void }} spec
 */
export function chipTray({ min = 1, max = Infinity, balance, value = null, onPick = () => {} }) {
  const values = denominations({ min, max, balance });
  const node = el("div", { className: "chip-tray", role: "group", "aria-label": "Chip value" });
  const pick = (v, quiet) => {
    node.value = v;
    for (const chip of node.children) chip.setAttribute("aria-pressed", String(Number(chip.dataset.value) === v));
    if (!quiet) { sfx("chip"); onPick(v); }
  };
  for (const v of values) {
    node.appendChild(chipEl(v, { tag: "button", attrs: { type: "button", "data-value": String(v), "aria-label": `${fmtChips(v)} chip`, onclick: () => pick(v) } }));
  }
  if (values.length) pick(values.includes(value) ? value : values.find((v) => v >= min) ?? values.at(-1), true);
  return node;
}

/** Slide a chip (or any node) from one element to another, then resolve. */
export function fly(from, to, node, { ms = 420, sound = "chip", arc = 60 } = {}) {
  if (!from?.isConnected || !to?.isConnected || reducedMotion()) { sfx(sound); return Promise.resolve(); }
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  Object.assign(node.style, { position: "fixed", zIndex: "1000", margin: "0", pointerEvents: "none", left: `${a.left + a.width / 2}px`, top: `${a.top + a.height / 2}px`, translate: "-50% -50%" });
  document.body.appendChild(node);
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 2 - a.top - a.height / 2;
  const flight = node.animate([
    { transform: "translate(0,0)" },
    { transform: `translate(${dx / 2}px,${dy / 2 - arc}px) rotate(120deg)`, offset: 0.5 },
    { transform: `translate(${dx}px,${dy}px) rotate(240deg)` },
  ], { duration: pace(ms), easing: "cubic-bezier(.3,.1,.3,1)" });
  return flight.finished.catch(() => {}).then(() => { node.remove(); sfx(sound); });
}

/** Roll a number up or down to its new value. */
export function countTo(node, from, to, { ms = 650, format = fmtChips } = {}) {
  const span = pace(ms);
  const id = (node._count = {});
  if (reducedMotion() || from === to || span < 80) { node.textContent = format(to); return; }
  const start = performance.now();
  const step = (now) => {
    if (node._count !== id) return;
    const t = Math.min(1, (now - start) / span);
    node.textContent = format(Math.round(from + (to - from) * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, pace(ms)));

/**
 * Celebrate a win over the whole screen. `size`: "small" | "big" | "jackpot".
 * Pick the size from what was won against what was staked, never on a net loss.
 */
export function celebrate(size = "small") {
  sfx({ small: "win", big: "bigWin", jackpot: "jackpot" }[size] ?? "win");
  if (size === "small" || reducedMotion()) return;
  const canvas = el("canvas", { "aria-hidden": "true", style: "position:fixed;inset:0;width:100%;height:100%;z-index:1100;pointer-events:none" });
  document.body.appendChild(canvas);
  const g = canvas.getContext("2d");
  const ratio = Math.min(2, devicePixelRatio || 1);
  const w = (canvas.width = innerWidth * ratio);
  const h = (canvas.height = innerHeight * ratio);
  const rng = seeded(Math.floor(performance.now()));
  const colors = ["#ffd98a", "#e2ac4a", "#fff0cd", "#ff7a5c", "#34c3bf"];
  const bits = Array.from({ length: size === "jackpot" ? 260 : 110 }, () => ({
    x: w * (0.5 + (rng() - 0.5) * 0.25), y: h * 0.62, vx: (rng() - 0.5) * w * 0.9, vy: -h * (0.55 + rng() * 0.75),
    r: (4 + rng() * 8) * ratio, spin: rng() * 9, phase: rng() * 6, color: colors[Math.floor(rng() * colors.length)], coin: rng() < 0.55,
  }));
  const life = size === "jackpot" ? 3.6 : 2.2;
  const start = performance.now();
  let last = start;
  const frame = (now) => {
    const t = (now - start) / 1000;
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, w, h);
    g.globalAlpha = Math.min(1, (life - t) * 2);
    for (const b of bits) {
      b.vy += h * 1.35 * dt;
      b.vx *= 0.992;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const turn = Math.cos(b.phase + t * b.spin);
      g.fillStyle = b.color;
      g.beginPath();
      if (b.coin) g.ellipse(b.x, b.y, Math.max(1, b.r * Math.abs(turn)), b.r, 0, 0, 7);
      else g.rect(b.x, b.y, b.r * 1.1 * turn, b.r * 0.55);
      g.fill();
    }
    if (t < life) requestAnimationFrame(frame); else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/** Which celebration a result deserves, or null for none. */
export function winSize(net, stake) {
  if (net <= 0) return null;
  const multiple = net / Math.max(1, stake);
  return multiple >= 50 ? "jackpot" : multiple >= 8 ? "big" : "small";
}

/**
 * The dealer: a live portrait, a name and what they are saying.
 * `node.say(kind)` picks a line for "deal" | "win" | "lose" | "push" | "idle".
 */
export function dealerSpot(ctx, gameId) {
  const dealer = ctx.runtime.dealerOverride ?? getSessionDealer(ctx.session, gameId);
  ctx.runtime.activeTableDealer = dealer;
  const canvas = el("canvas", { width: "128", height: "128", "aria-hidden": "true" });
  const line = el("p", { className: "dealer-spot__line", textContent: dealer.quips ? pickQuip(dealer, "greeting") : dealer.tagline ?? "" });
  const node = el("div", { className: "dealer-spot" }, [canvas, el("div", {}, [el("p", { className: "dealer-spot__name", textContent: dealer.name }), line])]);
  Promise.all([import("../gfx/portrait.js"), import("../gfx/cast.js")])
    .then(([{ paintPortrait }, { castDealer }]) => paintPortrait(canvas, castDealer(dealer), { frame: "face" }))
    .catch(() => canvas.remove());
  node.say = (kind) => { if (dealer.quips) line.textContent = pickQuip(dealer, kind); };
  return node;
}

/** Opens the odds card for a game. The stylesheet hides it for as long as the player has odds switched off. */
export function oddsButton(gameId, params = {}) {
  return el("button", {
    type: "button", className: "odds-note odds-note--card",
    onclick: () => openOddsCard(gameId, params),
  }, ["Odds and house edge"]);
}

/** Title row of a game: name, limits, and the controls that belong up there. */
export function gameTop(title, { limits = null, extras = [] } = {}) {
  return el("div", { className: "game__top" }, [
    el("div", {}, [el("h1", { textContent: title }), limits ? el("p", { className: "dim", style: "margin:0", textContent: limits }) : null]),
    el("div", { className: "action-bar", style: "margin:0" }, extras.filter(Boolean)),
  ]);
}

/** The way out, last in every title row. */
export const leaveButton = (onclick, words = "Leave") => el("button", { type: "button", className: "menu-btn back wd-leave", onclick }, [
  el("span", { className: "num", textContent: "0" }), el("span", { className: "wd-leave__words", textContent: words }),
]);

export function iconButton(icon, label, onclick, attrs = {}) {
  return el("button", { type: "button", className: "icon-btn", "aria-label": label, title: label, innerHTML: iconSvg(icon), onclick, ...attrs });
}

/**
 * Keep one live screen across renders. The host leaves a returned root in place
 * when it is the same node, so animations and focus survive; `build` runs once
 * per sitting and `root.update()` refreshes it afterwards. Options changed in the
 * meantime apply at once: the felt here, the rest in the screen's `root.follow(key)`.
 */
export function liveScreen(runtime, key, build) {
  runtime.live ??= {};
  const kept = runtime.live[key];
  if (kept && !kept.closed) {
    kept.update?.();
    return kept;
  }
  const root = build();
  const stop = onSettingChange((changed) => {
    if (changed === "felt") for (const cloth of root.querySelectorAll("[data-felt]")) cloth.dataset.felt = tableFelt(runtime);
    root.follow?.(changed);
  });
  root.dispose = ((inner) => () => { root.closed = true; stop(); delete runtime.live[key]; inner?.(); })(root.dispose);
  runtime.live[key] = root;
  root.update?.();
  return root;
}
