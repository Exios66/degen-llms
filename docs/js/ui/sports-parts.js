/** Small parts shared by the sports book, the prediction markets and fight night. */
import { fmtChips } from "../core.js";
import { sfx } from "../sound.js";
import { fmtOdds } from "../sports-bets.js";
import { el } from "./shell.js";

export const art = (className, html) => el("span", { className, innerHTML: html });
export const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
export const percent = (p) => `${p > 0 && p < 0.01 ? "under 1" : p < 1 && p > 0.99 ? "over 99" : Math.round(p * 100)}%`;

/** A row of pill tabs. `node.paint()` marks the current one again. */
export function pillTabs(label, entries, current, pick) {
  const node = el("div", { className: "tabs", role: "group", "aria-label": label });
  node.paint = () => { for (const b of node.children) b.setAttribute("aria-selected", String(b.dataset.id === String(current()))); };
  node.fill = (next) => {
    node.replaceChildren(...next.map(([id, text, title]) => el("button", {
      type: "button", "data-id": String(id), textContent: text, ...(title ? { title, "aria-label": title } : {}),
      onclick: () => { sfx("click"); pick(id); node.paint(); },
    })));
    node.paint();
  };
  node.fill(entries);
  return node;
}

/** One price on the board. Pressing it puts the pick on the slip. */
export function oddsTile(option, { caption = "", format, picked = false, closed = false, onPick }) {
  const price = fmtOdds(option.odds, format);
  return el("button", {
    type: "button", className: "odds", "aria-pressed": String(picked), "aria-label": `${option.label}, ${price}`, disabled: closed, onclick: () => onPick(option),
  }, [caption ? el("span", { className: "odds__line", textContent: caption }) : null, el("strong", { textContent: price })]);
}

/** "You win $90", "You lose $100", "Your $100 comes back". */
export function moneyWords(net) {
  if (net > 0) return `You win ${fmtChips(net)}`;
  return net < 0 ? `You lose ${fmtChips(-net)}` : "You break even";
}

const RESULT_WORDS = { win: "Won", lose: "Lost", push: "Push", cashed: "Cashed out" };

/** One settled ticket or contract, as a line. */
export function resultRow({ title, detail, stake, payout, result }) {
  const net = payout - stake;
  const word = result === "push" ? "Push, stake back" : result === "cashed" ? `Cashed out for ${fmtChips(payout)}` : `${RESULT_WORDS[result]} ${fmtChips(Math.abs(net))}`;
  return el("li", { className: `result result--${net > 0 ? "up" : net < 0 ? "down" : "level"}` }, [
    el("span", { className: "result__what" }, [el("strong", { textContent: title }), detail ? el("span", { className: "dim", textContent: detail }) : null]),
    el("span", { className: "result__sum", textContent: word }),
  ]);
}

const NS = "http://www.w3.org/2000/svg";

/**
 * A chance over time, from 0 to 100, on a fixed run of points.
 * @param {{ label: string, colors?: [string, string] }} spec
 */
export function chanceChart({ label, colors = ["var(--brass-300)", "var(--lagoon-300)"] }) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 300 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("role", "img");
  const now = el("strong");
  const node = el("figure", { className: "chance" }, [
    el("figcaption", {}, [el("span", { textContent: label }), now]),
    el("div", { className: "chance__plot" }, [svg, el("span", { className: "chance__half", textContent: "50%" })]),
  ]);
  node.style.setProperty("--up", colors[0]);
  node.style.setProperty("--down", colors[1]);
  /** @param {number[]} points chances from 0 to 1 @param {number} total how many points fill the chart */
  node.draw = (points, total = points.length) => {
    const x = (i) => (total > 1 ? (i / (total - 1)) * 300 : 0).toFixed(1);
    const y = (p) => (100 - p * 100).toFixed(1);
    const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p)}`).join("");
    const end = x(points.length - 1);
    svg.innerHTML = `<clipPath id="above"><rect width="300" height="50"/></clipPath><clipPath id="below"><rect y="50" width="300" height="50"/></clipPath>
      <path class="chance__fill" clip-path="url(#above)" d="${line}L${end} 50L0 50z"/><path class="chance__fill is-down" clip-path="url(#below)" d="${line}L${end} 50L0 50z"/>
      <path class="chance__mid" d="M0 50h300"/><path class="chance__line" d="${line}"/>`;
    now.textContent = percent(points.at(-1));
    svg.setAttribute("aria-label", `${label}: ${percent(points.at(-1))}`);
  };
  return node;
}
