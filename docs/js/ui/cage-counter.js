/** Counting out an amount: chips in stacks, a tray to add from, a slider and an exact figure. */
import { fmtChips } from "../core.js";
import { sfx } from "../sound.js";
import { fade, oval, rect, svg, times } from "./draw.js";
import { el } from "./shell.js";
import { CHIP_VALUES, chipEl } from "./table-kit.js";

const CHIP_COLORS = {
  100000: "#1c1a28", 25000: "#c23a7a", 5000: "#1f6f9a", 1000: "#d08a1e", 500: "#6b3a8c", 100: "#33303f", 25: "#1f7a4c", 5: "#b3263e", 1: "#8a8f9c",
};
const STACK_MAX = 20;
const COLUMN = 82;
const FLOOR = 214;
const short = (n) => (n >= 1000 ? `${n / 1000}K` : String(n));

/** Whole chips that make an amount, largest first: [[value, count], ...]. */
export function countOut(amount) {
  let left = Math.floor(amount);
  return CHIP_VALUES.map((value) => {
    const count = Math.floor(left / value);
    left -= count * value;
    return [value, count];
  }).filter(([, count]) => count > 0);
}

/** The amount as stacks seen from across the counter. */
export function chipStacks(amount, { roomy = true } = {}) {
  const columns = countOut(amount);
  const width = Math.max(roomy ? 4 : 1, columns.length) * COLUMN;
  const indent = (width - columns.length * COLUMN) / 2;
  const tallest = Math.max(roomy ? 7 : 3, ...columns.map(([, count]) => Math.min(count, STACK_MAX)));
  const sky = FLOOR - tallest * 9.4 - 16;
  const chip = (color, x, y) => rect(x, y, 62, 9.4, color, 3) + times(3, (i) => rect(x + 7 + i * 19.5, y, 9, 9.4, "#fff4dc", 0, 'opacity=".92"')) + rect(x, y + 7.6, 62, 1.8, "#000", 1, 'opacity=".28"');
  const drawn = columns.map(([value, count], i) => {
    const x = indent + i * COLUMN + 10;
    const shown = Math.min(count, STACK_MAX);
    const top = FLOOR - shown * 9.4;
    const color = CHIP_COLORS[value];
    return oval(x + 31, FLOOR + 1, 40, 7, "#000", 'opacity=".35"') + times(shown, (n) => chip(color, x + ((n * 7) % 3) - 1, FLOOR - (n + 1) * 9.4))
      + oval(x + 31, top, 31, 8.4, color) + oval(x + 31, top, 21, 5.2, "none", 'stroke="#fff4dc" stroke-width="1.6" opacity=".7"')
      + `<text x="${x + 31}" y="${FLOOR + 24}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff0cd">${count.toLocaleString("en-US")} × ${short(value)}</text>`;
  }).join("");
  const label = columns.length ? columns.map(([value, count]) => `${count.toLocaleString("en-US")} of ${fmtChips(value)}`).join(", ") : "No chips counted yet";
  return el("div", { className: "stacks", role: "img", "aria-label": label, innerHTML: svg(width, 246 - sky, fade("rail", "#a06e23", "#5d3a12"), `<g transform="translate(0 ${-sky})">${rect(0, FLOOR + 5, width, 3, "url(#rail)")}${drawn}</g>`).replace("xMidYMid slice", "xMidYMax meet") });
}

/** Slider position 0..100 for a value, and back. Wide ranges move in ratios. */
export function sliderScale(min, max) {
  if (max <= min) return { at: () => 100, value: () => max };
  if (max / min < 50) return { at: (v) => ((v - min) / (max - min)) * 100, value: (t) => Math.round(min + ((max - min) * t) / 100) };
  const span = Math.log(max / min);
  return {
    at: (v) => (Math.log(Math.max(min, v) / min) / span) * 100,
    value: (t) => {
      if (t >= 100) return max;
      const raw = min * Math.exp((span * t) / 100);
      const step = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1) * (raw >= 100 ? 5 : 1);
      return Math.min(max, Math.max(min, Math.round(raw / step) * step));
    },
  };
}

/**
 * Pick an amount between `min` and `max`. `onChange(amount)` gets null while the
 * figure typed in is not one the counter can use.
 */
export function counter({ min, max, amount, label, onChange, chips = true }) {
  const open = max >= min;
  const scale = sliderScale(min, Math.max(min, max));
  const id = `count-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  const field = el("input", { id, type: "number", inputmode: "numeric", min: String(min), max: String(max), step: "1", disabled: !open, "aria-describedby": `${id}-help` });
  const slider = el("input", { type: "range", min: "0", max: "100", step: "0.5", disabled: !open, "aria-label": `${label}, slider` });
  const help = el("p", { id: `${id}-help`, className: "counter__help", role: "status" });
  const pile = el("div", { className: "counter__pile" });
  let current = 0;

  function show(value, from = null) {
    const whole = Number.isInteger(value);
    const fits = whole && value >= min && value <= max;
    current = whole ? Math.max(0, value) : 0;
    if (from !== field) field.value = whole ? String(value) : "";
    if (from !== slider) slider.value = String(whole ? scale.at(Math.max(min, value)) : 0);
    slider.style.setProperty("--fill", `${slider.value}%`);
    slider.setAttribute("aria-valuetext", fmtChips(current));
    if (chips) pile.replaceChildren(chipStacks(Math.min(current, max)));
    help.textContent = !open ? "There is nothing to count." : fits ? "" : `Enter a whole amount from ${fmtChips(min)} to ${fmtChips(max)}.`;
    onChange(fits ? value : null);
  }

  field.addEventListener("input", () => show(field.value.trim() === "" ? NaN : Number(field.value), field));
  slider.addEventListener("input", () => show(scale.value(Number(slider.value)), slider));
  const add = (value) => { sfx("chip"); show(Math.min(max, current + value)); };
  const usable = CHIP_VALUES.filter((v) => v <= max && v >= Math.min(min, 5)).slice(0, 7).reverse();
  const quick = (text, value) => el("button", { type: "button", className: "btn small", textContent: text, disabled: !open, onclick: () => { sfx("chips"); show(value()); } });

  const node = el("div", { className: "counter" }, [
    chips ? pile : null,
    chips ? el("div", { className: "chip-tray", role: "group", "aria-label": "Add a chip" }, usable.map((v) => chipEl(v, { tag: "button", size: 50, attrs: { type: "button", "aria-label": `Add ${fmtChips(v)}`, onclick: () => add(v) } }))) : null,
    slider,
    el("div", { className: "counter__exact" }, [
      el("label", { for: id, textContent: label }),
      el("span", { className: "counter__field" }, [el("span", { "aria-hidden": "true", textContent: "$" }), field]),
      quick("Clear", () => 0), quick("Half", () => Math.max(min, Math.floor(current / 2))), quick("All", () => max),
    ]),
    help,
  ]);
  show(Math.min(amount, Math.max(min, max)));
  return node;
}
