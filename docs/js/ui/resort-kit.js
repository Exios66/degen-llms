/** Parts the hotel, shops, spa and cashier share. */
import { fmtChips } from "../core.js";
import { circle, group, path, svg, times } from "./draw.js";
import { el } from "./shell.js";
import { liveScreen } from "./table-kit.js";
import { toast } from "./dialogs.js";

const buttonLabel = (node) => node?.querySelector?.("[data-label]")?.dataset.label ?? node?.textContent?.trim();

/** Redraw part of a screen and put keyboard focus back on the same control. */
function redraw(node, draw) {
  const active = node.contains(document.activeElement) ? document.activeElement : null;
  const label = active ? buttonLabel(active) : null;
  node.replaceChildren(...[draw()].flat(2).filter(Boolean));
  if (label) [...node.querySelectorAll("button")].find((b) => buttonLabel(b) === label)?.focus({ preventScroll: true });
}

/**
 * A screen that stays put while its panes redraw.
 * @param {(pane: (draw: () => unknown, attrs?: object) => HTMLElement) => HTMLElement} build
 */
export function paneScreen(runtime, key, build) {
  return liveScreen(runtime, key, () => {
    const panes = [];
    const root = build((draw, attrs = {}) => {
      const node = el("div", attrs);
      panes.push(() => redraw(node, draw));
      return node;
    });
    root.update = () => panes.forEach((run) => run());
    return root;
  });
}

/**
 * Numbered choices. The last one, `back`, answers to 0 and Escape.
 * @param {{ label: string, note?: string, price?: string, run: () => void, disabled?: boolean }[]} items
 */
export function choices(items, back = null, { start = 1 } = {}) {
  const entry = (item, number, className = "") => el("li", {}, [el("button", {
    type: "button", className: `menu-btn ${className}`.trim(), disabled: Boolean(item.disabled), onclick: item.run,
  }, [
    number === null ? null : el("span", { className: "num", textContent: `${number})` }),
    el("span", { className: "choice__label", "data-label": item.label, textContent: item.label }),
    item.price ? el("span", { className: "choice__price", textContent: item.price }) : null,
    item.note ? el("span", { className: "choice__note", textContent: item.note }) : null,
  ])]);
  return el("ul", { className: "menu-list choices" }, [
    ...items.filter(Boolean).map((item, i) => entry(item, i + start <= 9 ? i + start : null)),
    back ? entry(back, 0, "back") : null,
  ]);
}

/** Someone who works here, with what they last said. `node.say(text)` changes it. */
export function speaker(castId, name, text) {
  const canvas = el("canvas", { width: "160", height: "160", "aria-hidden": "true" });
  const words = el("p", { className: "speaker__words", role: "status", textContent: text });
  const node = el("div", { className: "speaker" }, [canvas, el("div", {}, [el("p", { className: "speaker__name", textContent: name }), words])]);
  paintCast(canvas, castId, { frame: "face" });
  node.say = (line, ok = true) => {
    words.textContent = line;
    words.classList.toggle("is-no", !ok);
  };
  return node;
}

/** @param {string | { id: string }} who a cast id, or a dealer */
export function paintCast(canvas, who, options = {}) {
  Promise.all([import("../gfx/portrait.js"), import("../gfx/cast.js")])
    .then(([{ paintPortrait }, { CAST, castDealer }]) => paintPortrait(canvas, typeof who === "string" ? CAST[who] : castDealer(who), options))
    .catch(() => canvas.remove());
}

/** The outcome of the last thing you did, kept on screen until you do another. */
export function outcomeNote(result, idle = "") {
  if (!result) return idle ? el("p", { className: "outcome is-idle", textContent: idle }) : null;
  return el("div", { className: `outcome${result.ok ? "" : " is-no"}`, role: "status" }, [
    result.title ? el("strong", { textContent: result.title }) : null,
    el("p", { textContent: result.message }),
  ]);
}

export function stars(count, total = 5) {
  const star = "M0-11 3.2-3.6 11-3 5 2.2 7 10 0 5.8-7 10-5 2.2-11-3-3.2-3.6Z";
  return el("span", {
    className: "stars", role: "img", "aria-label": `${count} of ${total} stars`,
    innerHTML: svg(total * 26, 26, "", times(total, (i) => group(path(star, i < count ? "#e2ac4a" : "#cdbda6"), `transform="translate(${13 + i * 26} 13)"`))),
  });
}

/** A printed bill. Rows are `{ label, value, kind? }`. */
export function paper({ title, lines = [], rows = [], totals = [], foot = null, extra = null }) {
  const row = (entry) => el("tr", { className: entry.kind ? `is-${entry.kind}` : "" }, [
    el("th", { scope: "row", textContent: entry.label }), el("td", { textContent: entry.value }),
  ]);
  return el("section", { className: "paper", "aria-label": title }, [
    el("div", { className: "paper__crest", innerHTML: svg(60, 34, "", path("M30 2 42 30H18Z", "#a06e23") + path("M14 12 24 30H4ZM46 12 56 30H36Z", "#c9963f") + circle(30, 33, 1, "#a06e23")) }),
    el("h2", { textContent: title }),
    ...lines.map((text) => el("p", { className: "paper__line", textContent: text })),
    el("table", {}, [el("tbody", {}, rows.map(row)), totals.length ? el("tfoot", {}, totals.map(row)) : null]),
    extra,
    foot ? el("p", { className: "paper__foot", textContent: foot }) : null,
  ]);
}

export const priceTag = (now, list = now) => el("span", { className: "price" }, [
  now < list ? el("s", { textContent: fmtChips(list) }) : null,
  el("strong", { textContent: now > 0 ? fmtChips(now) : "On the house" }),
]);

/** Tell the player about each room story they just completed. */
export function announceStories(result) {
  for (const story of result.unlocked ?? []) toast({ title: `Story found: ${story.label}`, text: story.narrative, icon: "star", ms: 7000, sound: "unlock" });
}
