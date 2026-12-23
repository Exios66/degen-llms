/** Small charts for money: a balance over time and results around zero. */
import { fmtChips } from "../core.js";
import { VEGAS_TIMEZONE } from "../vegas-time.js";
import { el } from "./shell.js";

const MAX_POINTS = 240;
/** A shorter record than this is drawn as a line just setting off, with room left for the rest. */
const FULL_LINE = 8;
const NS = "http://www.w3.org/2000/svg";

export const signed = (n) => `${n < 0 ? "-" : n > 0 ? "+" : ""}${fmtChips(Math.abs(n))}`;
export const compact = (n) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 })}`;

const when = (options) => new Intl.DateTimeFormat("en-US", { timeZone: VEGAS_TIMEZONE, ...options });
const DAY = when({ weekday: "long", month: "long", day: "numeric" });
const CLOCK = when({ hour: "numeric", minute: "2-digit" });
const stamp = (format, iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : format.format(d); };
export const dayText = (iso) => stamp(DAY, iso);
export const clockText = (iso) => stamp(CLOCK, iso);

/** A round number at or above `value` that divides cleanly into two gridlines. */
export function niceTop(value) {
  if (value <= 0) return 100;
  const unit = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 3, 4, 5, 6, 8, 10].map((m) => m * unit).find((top) => top >= value);
}

/** Keep the shape of a long run of points: the extremes of each stretch, in order. */
export function thin(points, max = MAX_POINTS) {
  if (points.length <= max) return points;
  const size = Math.ceil(points.length / (max / 2));
  const kept = [];
  for (let i = 0; i < points.length; i += size) {
    const part = points.slice(i, i + size);
    const low = part.reduce((a, b) => (b.value < a.value ? b : a));
    const high = part.reduce((a, b) => (b.value > a.value ? b : a));
    kept.push(...new Set(part.indexOf(low) < part.indexOf(high) ? [low, high] : [high, low]));
  }
  if (kept.at(-1) !== points.at(-1)) kept.push(points.at(-1));
  return kept;
}

function shape(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

/** Marks for a short record: a bead at each balance, its start and end in figures, and a dotted way ahead. */
function earlyMarks(points, x, y) {
  const values = points.map((p) => p.value);
  const last = points.length - 1;
  // Each label sits on the side the line leaves free.
  const dips = values.slice(1, 3).every((value) => value <= values[0]);
  const lifts = last > 0 && values[last] > values[last - 1];
  const flag = (i, text, above) => el("span", { className: `chart__flag${above ? "" : " is-below"}${i ? "" : " is-first"}`, style: `left:${x(i)}%;top:${y(values[i])}%`, textContent: text });
  return [
    el("i", { className: "chart__ahead", style: `left:${x(last)}%;top:${y(values[last])}%` }),
    ...points.map((p, i) => el("i", { className: `chart__bead${i === last ? " is-now" : ""}`, style: `left:${x(i)}%;top:${y(p.value)}%` })),
    last ? flag(0, `${fmtChips(values[0])} to start`, dips) : null,
    flag(last, `${fmtChips(values[last])} now`, lifts),
  ];
}

/**
 * The balance before the first entry, then after each one, oldest to newest.
 * @param {{ value: number, amount: number, at: string, text: string }[]} entries
 * @param {{ title: string, now: number, adds: string }} options the balance today, and what puts a new point on the line
 */
export function balanceChart(entries, { title, now, adds }) {
  const early = entries.length < FULL_LINE;
  const [first] = entries;
  const points = thin([{ value: first ? first.value - first.amount : now, at: first?.at, text: first ? "Opening balance" : "Your balance today" }, ...entries]);
  const most = Math.max(...points.map((p) => p.value));
  const least = Math.min(...points.map((p) => p.value));
  const top = niceTop(most);
  const x = (i) => (i / (early ? FULL_LINE : points.length - 1)) * 100;
  // A few entries barely move a line drawn from zero, so an early one is drawn close up.
  const y = early
    ? (value) => (most === least ? 50 : 76 - ((value - least) / (most - least)) * 52)
    : (value) => 100 - (value / top) * 100;
  // Balances hold steady between entries, so the line moves in steps.
  const steps = points.map((p, i) => (i ? `H${x(i).toFixed(2)}V${y(p.value).toFixed(2)}` : `M0 ${y(p.value).toFixed(2)}`)).join("");
  const plot = document.createElementNS(NS, "svg");
  for (const [key, value] of [["viewBox", "0 0 100 100"], ["preserveAspectRatio", "none"], ["aria-hidden", "true"]]) plot.setAttribute(key, value);
  if (!early) plot.append(shape("path", { d: `${steps}V100H0Z`, class: "chart__area" }));
  plot.append(shape("path", { d: steps, class: "chart__line", "vector-effect": "non-scaling-stroke" }));

  const cross = el("i", { className: "chart__cross", hidden: true });
  const dot = el("i", { className: "chart__dot", hidden: true });
  const tip = el("div", { className: "chart__tip", hidden: true });
  const frame = el("div", { className: "chart__plot" }, [
    ...early ? [] : [1, 0.5, 0].map((share) => el("span", { className: "chart__grid", style: `top:${(1 - share) * 100}%` }, [el("b", { textContent: compact(top * share) })])),
    plot, ...early ? earlyMarks(points, x, y) : [], cross, dot, tip,
  ]);
  let at = null;
  const point = (i) => {
    at = i;
    for (const node of [cross, dot, tip]) node.hidden = i === null;
    if (i === null) return;
    const p = points[i];
    cross.style.left = dot.style.left = `${x(i)}%`;
    dot.style.top = `${y(p.value)}%`;
    tip.style.left = `${Math.min(84, Math.max(16, x(i)))}%`;
    tip.replaceChildren(el("strong", { textContent: fmtChips(p.value) }), el("span", { textContent: p.text }), p.at ? el("span", { textContent: `${dayText(p.at)}, ${clockText(p.at)}` }) : "");
  };
  frame.addEventListener("pointermove", (e) => {
    const box = frame.getBoundingClientRect();
    const along = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    point(Math.min(points.length - 1, Math.round(along * (early ? FULL_LINE : points.length - 1))));
  });
  frame.addEventListener("pointerleave", () => point(null));
  const values = points.map((p) => p.value);
  const left = FULL_LINE - entries.length;
  const summary = early
    ? `${adds} The whole chart opens after ${left} more ${left === 1 ? "entry" : "entries"}.`
    : `From ${fmtChips(values[0])} to ${fmtChips(values.at(-1))}. High ${fmtChips(most)}, low ${fmtChips(least)}.`;
  const figure = el("figure", { className: early ? "chart chart--early" : "chart", tabindex: "0", "aria-label": `${title}. ${summary} Use the left and right arrows to read each entry.` }, [
    el("figcaption", {}, [el("strong", { textContent: title }), el("span", { textContent: summary })]), frame,
  ]);
  figure.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    point(Math.min(points.length - 1, Math.max(0, (at ?? (move > 0 ? -1 : points.length)) + move)));
  });
  figure.addEventListener("blur", () => point(null));
  return figure;
}

/**
 * One row per game: the result as a bar from zero, and a mark where the odds
 * would have put it.
 * @param {{ name: string, note: string, net: number, expected?: number | null }[]} rows
 */
export function resultBars(rows, { title }) {
  const reach = Math.max(1, ...rows.flatMap((row) => [Math.abs(row.net), Math.abs(row.expected ?? 0)]));
  const lowest = Math.min(0, ...rows.flatMap((row) => [row.net, row.expected ?? 0]));
  const highest = Math.max(0, ...rows.flatMap((row) => [row.net, row.expected ?? 0]));
  const span = Math.max(reach * 0.1, highest - lowest);
  const at = (value) => ((value - lowest) / span) * 100;
  const zero = at(0);
  return el("figure", { className: "results" }, [
    el("figcaption", {}, [
      el("strong", { textContent: title }),
      el("span", { className: "results__key" }, [["is-up", "Ahead"], ["is-down", "Behind"], ["is-mark", "What the odds predict"]].map(([className, label]) => el("span", {}, [el("i", { className }), label]))),
    ]),
    el("ul", {}, rows.map((row) => el("li", { title: row.expected == null ? "" : `The odds predict ${signed(Math.round(row.expected))}` }, [
      el("span", { className: "results__name" }, [el("strong", { textContent: row.name }), el("small", { textContent: row.note })]),
      el("span", { className: "results__bar", "aria-hidden": "true" }, [
        el("i", { className: "results__zero", style: `left:${zero}%` }),
        el("i", { className: `results__fill ${row.net < 0 ? "is-down" : "is-up"}`, style: `left:${Math.min(zero, at(row.net))}%;width:${Math.abs(at(row.net) - zero)}%` }),
        row.expected == null ? null : el("i", { className: "results__mark", style: `left:${at(row.expected)}%` }),
      ]),
      el("span", { className: "results__value", textContent: row.net === 0 ? "Even" : signed(row.net) }),
    ]))),
  ]);
}

/**
 * Entries by day, newest first.
 * @param {{ at: string, text: string, place: string, amount: number, after: number }[]} entries oldest first
 */
export function statement(entries, empty) {
  if (!entries.length) return el("p", { className: "dim", textContent: empty });
  const days = new Map();
  for (const entry of [...entries].reverse()) {
    const day = dayText(entry.at);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  return el("div", { className: "statement" }, [...days].map(([day, rows]) => el("section", {}, [
    el("h3", { textContent: day }),
    el("table", {}, [
      el("thead", { className: "sr-only" }, [el("tr", {}, ["Entry", "Amount", "Balance after"].map((text) => el("th", { scope: "col", textContent: text })))]),
      el("tbody", {}, rows.map((row) => el("tr", {}, [
        el("th", { scope: "row" }, [el("span", { textContent: row.text }), el("small", { textContent: [row.place, clockText(row.at)].filter(Boolean).join(", ") })]),
        el("td", { className: row.amount < 0 ? "" : "is-in", textContent: signed(row.amount) }),
        el("td", { textContent: fmtChips(row.after) }),
      ]))),
    ]),
  ])));
}
