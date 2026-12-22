/** The roulette layout and racetrack as elements: where every bet sits, and nothing about money. */
import { CALL_BETS, SPOTS, WHEEL_ORDER, wheelColor, wheelNeighbours } from "../roulette.js";
import { el } from "./shell.js";

/** The layout in cells: zero, twelve columns of numbers, then the column bets. */
const COLS = 14;
const ROWS = 4.7;
const OUTSIDE = { dozen: { y: 3, h: 0.85 }, even: { y: 3.85, h: 0.85 } };

const OUTSIDE_PLACES = {
  dozen1: [1, 4, "1st 12"], dozen2: [5, 4, "2nd 12"], dozen3: [9, 4, "3rd 12"],
  low: [1, 2, "1 to 18"], even: [3, 2, "Even"], red: [5, 2, ""], black: [7, 2, ""], odd: [9, 2, "Odd"], high: [11, 2, "19 to 36"],
};

/** Middle of a number's cell; zero spans all three rows. */
const cell = (n) => (n === 0 ? [0.5, 1.5] : [1.5 + Math.floor((n - 1) / 3), 0.5 + ((3 - (n % 3)) % 3)]);

/** @returns {{ x: number, y: number, w: number, h: number }} centre and size, in cells */
function place(spot) {
  const { id, kind, group, numbers } = spot;
  if (kind === "straight") {
    const [x, y] = cell([...numbers][0]);
    return { x, y, w: 1, h: id === "straight:0" ? 3 : 1 };
  }
  if (group === "column") return { x: 13.5, y: 3 - Number(kind.at(-1)) + 0.5, w: 1, h: 1 };
  if (OUTSIDE_PLACES[kind]) {
    const [x, w] = OUTSIDE_PLACES[kind];
    return { x: x + w / 2, y: OUTSIDE[group].y + OUTSIDE[group].h / 2, w, h: OUTSIDE[group].h };
  }
  const nums = [...numbers];
  const cells = nums.filter(Boolean).map(cell);
  const mean = (axis) => cells.reduce((sum, c) => sum + c[axis], 0) / cells.length;
  if (nums.includes(0)) return { x: 1, y: { four: 3, trio: Math.round(mean(1)), split: mean(1) }[kind], w: 0.4, h: kind === "split" ? 0.56 : 0.4 };
  if (kind === "street") return { x: mean(0), y: 3, w: 0.58, h: 0.36 };
  if (kind === "line") return { x: mean(0), y: 3, w: 0.38, h: 0.36 };
  if (kind === "corner") return { x: mean(0), y: mean(1), w: 0.38, h: 0.38 };
  const sideways = cells[0][1] === cells[1][1];
  return { x: mean(0), y: mean(1), w: sideways ? 0.38 : 0.6, h: sideways ? 0.6 : 0.38 };
}

const at = ({ x, y, w, h }) => `--x:${x - w / 2};--y:${y - h / 2};--w:${w};--h:${h}`;

function face(spot) {
  if (spot.kind === "straight") return [...spot.numbers][0];
  if (spot.group === "column") return "2 to 1";
  return OUTSIDE_PLACES[spot.kind]?.[2] ?? "";
}

/** Where a bet's chips sit: on the spot, but beside the wording of the wide outside boxes. */
function seat(spot) {
  const { x, y, w } = place(spot);
  return { x: ["even", "dozen"].includes(spot.group) ? x + w / 2 - 0.34 : x, y };
}

export function createFelt() {
  const layer = el("div", { className: "rl-chips", "aria-hidden": "true" });
  const buttons = new Map();
  for (const spot of SPOTS.values()) {
    const number = spot.kind === "straight" ? [...spot.numbers][0] : null;
    const kind = number != null ? `number rl-spot--${wheelColor(number)}` : spot.inside ? "between" : `outside rl-spot--${spot.kind}`;
    buttons.set(spot.id, el("button", {
      type: "button", tabindex: "-1", "data-spot": spot.id, className: `rl-spot rl-spot--${kind}`, style: at(place(spot)),
      "aria-label": `${spot.label}, pays ${spot.payout} to 1`,
    }, [el("span", { textContent: String(face(spot)) })]));
  }
  const grid = el("div", { className: "rl-grid", style: `--cols:${COLS};--rows:${ROWS}`, role: "group", "aria-label": "Betting layout" }, [...buttons.values(), layer]);
  let lit = [];

  return {
    node: grid,
    button: (id) => buttons.get(id),
    /** Light every number a set covers, or none. */
    cover(numbers) {
      for (const node of lit) node.classList.remove("is-covered");
      lit = [...(numbers ?? [])].map((n) => buttons.get(`straight:${n}`));
      for (const node of lit) node.classList.add("is-covered");
    },
    /** Put the marker on the winning number, or lift it with null. */
    mark(number) {
      grid.querySelector(".is-hit")?.classList.remove("is-hit");
      if (number != null) buttons.get(`straight:${number}`).classList.add("is-hit");
    },
    /** @param {{ id: string, node: Node }[]} chips */
    setChips(chips) {
      layer.replaceChildren(...chips.map(({ id, node }) => {
        const { x, y } = seat(SPOTS.get(id));
        return el("span", { className: "rl-chip", "data-on": id, style: `--x:${x};--y:${y}` }, [node]);
      }));
    },
  };
}

const NS = "http://www.w3.org/2000/svg";
function svg(tag, attrs, children = []) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

/** A rounded track: point at a share of the way round, clockwise from the right-hand end. */
function track(straight, radius) {
  const arc = Math.PI * radius;
  const length = 2 * (straight + arc);
  return (share, inset) => {
    const r = radius - inset;
    let s = ((((share % 1) + 1) % 1) * length + arc / 2) % length;
    if (s < arc) { const a = s / radius - Math.PI / 2; return [straight / 2 + Math.cos(a) * r, Math.sin(a) * r]; }
    s -= arc;
    if (s < straight) return [straight / 2 - s, r];
    s -= straight;
    if (s < arc) { const a = s / radius + Math.PI / 2; return [-straight / 2 + Math.cos(a) * r, Math.sin(a) * r]; }
    return [s - arc - straight / 2, -r];
  };
}

/**
 * The wheel laid out flat, for bets on neighbouring pockets.
 * `onBet(units)` gets spot id to number of chips; `onPoint(numbers, text)` describes.
 */
export function createRacetrack({ onBet, onPoint }) {
  const point = track(330, 74);
  const share = (i) => i / 37;
  const BAND = 34;
  const press = (node, text, numbers, units) => {
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", text);
    node.addEventListener("click", () => onBet(units));
    node.addEventListener("pointerenter", () => onPoint(numbers, text));
    node.addEventListener("focus", () => onPoint(numbers, text));
    for (const leave of ["pointerleave", "blur"]) node.addEventListener(leave, () => onPoint(null));
    return node;
  };

  const numbers = WHEEL_ORDER.map((n, i) => {
    const edge = [0, 1, 2, 3, 4].map((k) => share(i - 0.5 + k / 4));
    const outline = [...edge.map((s) => point(s, 0)), ...edge.reverse().map((s) => point(s, BAND))];
    const [x, y] = point(share(i), BAND / 2);
    const covered = wheelNeighbours(n);
    return press(
      svg("g", { class: `rl-track__number rl-track__number--${wheelColor(n)}`, tabindex: i ? "-1" : "0" }, [
        svg("polygon", { points: outline.map((p) => p.map((v) => v.toFixed(1)).join()).join(" ") }),
        svg("text", { x: x.toFixed(1), y: y.toFixed(1) }, [String(n)]),
      ]),
      `${n} and its neighbours, five chips on ${covered.join(", ")}`, covered,
      Object.fromEntries(covered.map((c) => [`straight:${c}`, 1])),
    );
  });

  const zones = [["voisins", -9.5, 7.5, 145], ["orphelins", 7.5, 10.5, -36], ["tiers", 10.5, 22.5, -146]].map(([id, from, to, x]) => {
    const { label, text, units } = CALL_BETS[id];
    const covered = Object.keys(units).flatMap((spot) => [...SPOTS.get(spot).numbers]);
    const walk = (a, b) => Array.from({ length: 25 }, (_, k) => point(share(a + ((b - a) * k) / 24), BAND + 3));
    const outline = id === "orphelins" ? [...walk(7.5, 10.5), ...walk(22.5, 27.5)] : walk(from, to);
    return press(
      svg("g", { class: "rl-track__zone", tabindex: "-1" }, [
        svg("polygon", { points: outline.map((p) => p.map((v) => v.toFixed(1)).join()).join(" ") }),
        svg("text", { x, y: 0 }, [label.replace(" du zero", "")]),
      ]),
      `${label}. ${text}`, covered, units,
    );
  });

  const stops = [...numbers, ...zones];
  const node = svg("svg", { class: "rl-track", viewBox: "-242 -77 484 154", role: "group", "aria-label": "Racetrack, for bets on neighbouring pockets" }, [...zones, ...numbers]);
  node.addEventListener("keydown", (e) => {
    const from = stops.indexOf(e.target);
    if (from < 0) return;
    if (e.key === "Enter") { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); return; }
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = stops[(from + by + stops.length) % stops.length];
    e.target.setAttribute("tabindex", "-1");
    next.setAttribute("tabindex", "0");
    next.focus();
  });
  return node;
}
