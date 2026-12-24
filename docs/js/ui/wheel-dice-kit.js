/** What the roulette and craps tables share: limits, saving, the dock, keys and chips on the felt. */
import { ACTIVITIES, fmtChips, keepGuestVisit, saveSlot, signedChips } from "../core.js";
import { graphicsSetting } from "../gfx/look.js";
import { getActivityTiming, rewardsTierId } from "../rewards-perks.js";
import { resolveActivityMin } from "../salon-exclusives.js";
import { pace } from "../settings.js";
import { effectiveTableStakes } from "../stakes.js";
import { modalOpen } from "./dialogs.js";
import { iconSvg } from "./icons.js";
import { el } from "./shell.js";
import { CHIP_VALUES, chipEl, chipTray, denominations } from "./table-kit.js";

const TOOL_ICONS = {
  double: '<circle cx="9" cy="14" r="5.6"/><path d="M12.3 5a5.6 5.6 0 1 1 4.6 9.6"/>',
  clear: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.2 10.5v5.5M13.8 10.5v5.5"/>',
  lift: '<ellipse cx="12" cy="17" rx="7.5" ry="3"/><path d="M12 13V4M8.5 7.5 12 4l3.5 3.5"/>',
};
const toolIcon = (name) => (TOOL_ICONS[name]
  ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOOL_ICONS[name]}</svg>`
  : iconSvg(name));

/** The quality the player asked for in Options or the address bar, or null for automatic. */
export function graphicsQuality() {
  const asked = graphicsSetting();
  return asked === "auto" ? null : asked;
}

/** True when 3D will run on real graphics hardware, or the player insists on it. */
export function wantsSolid() {
  const chosen = graphicsQuality();
  if (!chosen && navigator.webdriver) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(chosen) || !/swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch { return false; }
}

/** The least this table takes, from the stake tier or the salon it was entered through. */
export function tableMinimum(ctx, activityId, tier) {
  const floor = resolveActivityMin(ctx.runtime, ACTIVITIES[activityId].minBet);
  return tier ? effectiveTableStakes(tier, ctx.session.wallet.balance, floor).minBet : floor;
}

export const limitsText = (min) => `Minimum ${fmtChips(min)}, no table maximum`;

/** Length of a table animation at the player's game speed and club tier. */
export const clubPace = (ctx, ms) => pace(ms * getActivityTiming(rewardsTierId(ctx.session)).speedMultiplier);

/** Show the wallet as it stands, in the casino's top bar or the walk's panel. */
export function showChips(ctx) {
  ctx.persist();
  if (!ctx.hasHud) ctx.render();
}

/** Save a settled result without the top bar giving it away before the reveal. */
export function saveQuietly(ctx) {
  if (!ctx.hasHud) ctx.persist();
  else if (ctx.session.slotId != null) saveSlot(ctx.session);
  else keepGuestVisit(ctx.session);
}

const short = (n) => {
  const [size, unit] = n >= 1e6 ? [1e6, "M"] : n >= 1e4 ? [1e3, "K"] : [1, ""];
  return `${Number((n / size).toFixed(size > 1 ? 1 : 0))}${unit}`;
};

/** A bet on the felt: a short stack in the right colours with its total on top. */
export function betChip(amount, className = "") {
  const colours = [];
  let left = amount;
  for (const value of CHIP_VALUES) while (left >= value && colours.length < 4) { colours.push(value); left -= value; }
  const stack = colours.reverse().map((value, i) => {
    const chip = chipEl(value, { size: 30 });
    chip.style.setProperty("--i", String(i));
    chip.firstElementChild.textContent = i === colours.length - 1 ? short(amount) : "";
    return chip;
  });
  return el("span", { className: `bet-chip ${className}`.trim(), "data-long": String(short(amount).length > 3), "aria-hidden": "true" }, stack);
}

/** Chip tray that follows the balance and keeps the player's choice. */
export function createTray(min) {
  const node = el("div", { className: "wd-tray" });
  let shown = "";
  return {
    node,
    get value() { return node.firstElementChild?.value ?? 0; },
    refresh(balance) {
      const spec = { min, max: Math.max(min * 200, balance / 50), balance };
      const offer = denominations(spec).join();
      if (offer === shown) return;
      shown = offer;
      node.replaceChildren(chipTray({ ...spec, value: node.firstElementChild?.value }));
    },
  };
}

export function toolButton(name, label, key, onclick, attrs = {}) {
  return el("button", { type: "button", className: "btn small wd-tool", "aria-label": label, title: label, onclick, ...attrs }, [
    el("span", { className: "wd-tool__icon", innerHTML: toolIcon(name) }),
    el("kbd", { textContent: key.toUpperCase() }),
    el("span", { className: "wd-tool__label", textContent: label }),
  ]);
}

/** The main button of the table, answering to the space bar. The keyboard starts on it. */
export function primaryButton(label, onclick) {
  const text = el("span", { textContent: label });
  let pressed = -Infinity;
  const press = (e) => {
    // The second half of a double click must not stake another round.
    if (e.detail > 1 && e.timeStamp - pressed < 350) return;
    pressed = e.timeStamp;
    onclick(e);
  };
  const node = el("button", { type: "button", className: "btn primary big wd-go", "data-first-focus": "", onclick: press }, [text, el("kbd", { textContent: "Space" })]);
  node.setLabel = (next) => { if (text.textContent !== next) text.textContent = next; };
  return node;
}

/** Sticky bar with the chips, the tools and the main button. */
export function tableDock({ tray, readout, tools, primary }) {
  return el("div", { className: "game__dock wd-dock" }, [
    readout.node, tray.node, el("div", { className: "wd-tools", role: "group", "aria-label": "Bets" }, tools), primary,
  ]);
}

/** What is on the felt now, and how the sitting has gone. `unit` is "spin" or "roll". */
export function createReadout(unit) {
  const bets = el("strong");
  const sitting = el("span", { className: "wd-readout__sitting" });
  return {
    node: el("p", { className: "wd-readout" }, [el("span", {}, ["On the felt ", bets]), sitting]),
    show(onFelt, net, plays) {
      bets.textContent = fmtChips(onFelt);
      sitting.textContent = plays ? `${signedChips(net)} over ${plays} ${unit}${plays === 1 ? "" : "s"}` : "";
    },
  };
}

/**
 * True when the player is busy outside the table. A button of the top bar that
 * was last used with the mouse keeps the focus too, but nobody is busy there.
 */
export const elsewhere = (root, target, walking) => !root.contains(target) && !target.contains(root) && (walking || !target.closest("button"));

/**
 * Single-key shortcuts for one table. Keys stand down for dialogs, the phone and
 * text fields. A button last used with the mouse keeps the focus, but the space
 * bar then means the table's main button; someone walking the buttons with Tab
 * presses the one they are on.
 * They listen first, since the walk around the table keeps the space bar for itself.
 */
export function tableKeys(ctx, root, actions) {
  let walking = false;
  const ours = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !root.isConnected || modalOpen() || ctx.rewardsPhone?.isOpen?.()) return null;
    const { target } = e;
    if (target instanceof Element && elsewhere(root, target, walking)) return null;
    if (target instanceof Element && target.closest("input, textarea, select")) return null;
    if (e.key === " " && walking && target instanceof Element && target.closest("button, a, [role=button]") && !target.closest("[data-spot], .wd-go")) return null;
    return actions[e.key.toLowerCase()] ?? null;
  };
  const down = (e) => {
    if (e.key === "Tab") walking = true;
    const action = ours(e);
    if (!action) return;
    e.preventDefault();
    if (!e.repeat) action();
  };
  // Without this Firefox would also click the focused spot when space comes up.
  const up = (e) => { if (e.key === " " && ours(e)) e.preventDefault(); };
  const point = () => { walking = false; };
  document.addEventListener("keydown", down, true);
  document.addEventListener("keyup", up, true);
  document.addEventListener("pointerdown", point, true);
  return () => {
    document.removeEventListener("keydown", down, true);
    document.removeEventListener("keyup", up, true);
    document.removeEventListener("pointerdown", point, true);
  };
}

/**
 * Wire a felt of `[data-spot]` elements: click to bet, right click or Delete to
 * take chips back, arrow keys to walk between spots, hover to describe them.
 */
export function wireFelt(felt, { onBet, onTakeOff, onPoint }) {
  const spotOf = (e) => (e.target instanceof Element ? e.target.closest("[data-spot]") : null);
  const spots = () => [...felt.querySelectorAll("[data-spot]")].filter((s) => s.getClientRects().length);
  const focusable = (spot) => {
    for (const s of felt.querySelectorAll('[data-spot][tabindex="0"]')) s.setAttribute("tabindex", "-1");
    spot.setAttribute("tabindex", "0");
  };
  const centre = (node) => { const r = node.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  felt.addEventListener("click", (e) => { const spot = spotOf(e); if (spot) onBet(spot.dataset.spot, spot); });
  felt.addEventListener("contextmenu", (e) => {
    const spot = spotOf(e);
    if (!spot) return;
    e.preventDefault();
    onTakeOff(spot.dataset.spot);
  });
  felt.addEventListener("pointerover", (e) => onPoint(spotOf(e)?.dataset.spot ?? null));
  felt.addEventListener("pointerleave", () => onPoint(null));
  felt.addEventListener("focusin", (e) => { const spot = spotOf(e); if (spot) { focusable(spot); onPoint(spot.dataset.spot); } });
  felt.addEventListener("focusout", () => onPoint(null));
  felt.addEventListener("keydown", (e) => {
    const spot = spotOf(e);
    if (!spot) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); onTakeOff(spot.dataset.spot); return; }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    const [x, y] = centre(spot);
    let best = null;
    for (const other of spots()) {
      if (other === spot) continue;
      const [ox, oy] = centre(other);
      const ahead = (ox - x) * way[0] + (oy - y) * way[1];
      if (ahead < 3) continue;
      const score = ahead + Math.abs((ox - x) * way[1] + (oy - y) * way[0]) * 2.5;
      if (!best || score < best.score) best = { other, score };
    }
    best?.other.focus();
  });
  if (!felt.querySelector('[data-spot][tabindex="0"]')) focusable(felt.querySelector("[data-spot]"));
}

/** Shown when a player can no longer meet the minimum. */
export function brokeNote(ctx, min) {
  const cashier = !ctx.hasView || ctx.hasView("cashier");
  return el("div", { className: "wd-broke" }, [
    el("span", { textContent: `It takes ${fmtChips(min)} to bet here, and you have ${fmtChips(ctx.session.wallet.balance)}.` }),
    cashier ? el("button", { type: "button", className: "btn small", textContent: "Go to the cashier", onclick: () => ctx.pushView("cashier") }) : null,
  ]);
}
