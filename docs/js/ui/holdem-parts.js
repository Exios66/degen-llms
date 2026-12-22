/** Pieces shared by the hold'em lobby and the table: choosing a buy-in, and the hand rankings. */
import { fmtChips } from "../core.js";
import { MAX_BUY_IN_BLINDS, MIN_BUY_IN_BLINDS, USUAL_BUY_IN_BLINDS } from "../holdem/stakes.js";
import { sfx } from "../sound.js";
import { openModal } from "./dialogs.js";
import { createPlayingCardEl } from "./playing-cards.js";
import { el } from "./shell.js";

/** A slider from the least to the most, in whole big blinds, with the usual stacks as buttons. `held` is already on the table. */
export function buyInPicker({ min, max, value, bigBlind, held = 0 }) {
  const amount = el("strong", { className: "buy-in__amount" });
  const depth = el("span", { className: "dim" });
  const slider = el("input", { type: "range", min: String(min), max: String(max), step: "1", "aria-label": "Buy-in", oninput: () => set(Number(slider.value)) });
  const stops = [[MIN_BUY_IN_BLINDS * bigBlind, "Short"], [USUAL_BUY_IN_BLINDS * bigBlind, "Usual"], [MAX_BUY_IN_BLINDS * bigBlind, "Deep"]]
    .map(([stack, text]) => [stack - held, text])
    .filter(([stop]) => stop >= min && stop <= max)
    .map(([stop, text]) => el("button", { type: "button", className: "btn small", "data-stop": String(stop), textContent: `${text}, ${fmtChips(stop + held)}`, onclick: () => { set(stop); sfx("chip"); } }));
  const node = el("div", { className: "buy-in" }, [
    el("p", { className: "buy-in__line" }, [amount, depth]), slider,
    el("p", { className: "buy-in__ends dim" }, [el("span", { textContent: fmtChips(min) }), el("span", { textContent: fmtChips(max) })]),
    stops.length ? el("div", { className: "buy-in__stops" }, stops) : null,
  ]);
  let current = value;
  function set(next) {
    const whole = next >= max - bigBlind / 2 ? max : next <= min + bigBlind / 2 ? min : Math.round(next / bigBlind) * bigBlind;
    current = Math.max(min, Math.min(max, whole));
    slider.value = String(current);
    slider.style.setProperty("--fill", `${max > min ? ((current - min) / (max - min)) * 100 : 100}%`);
    amount.textContent = fmtChips(current);
    const deep = Math.round((current + held) / bigBlind);
    depth.textContent = held ? `makes ${fmtChips(current + held)}, ${deep} big blinds` : `${deep} big blinds`;
    for (const stop of stops) stop.setAttribute("aria-pressed", String(Number(stop.dataset.stop) === current));
  }
  set(value);
  return { node, get value() { return current; } };
}

const RANKINGS = [
  ["Royal flush", "Ace to ten of one suit", "AS KS QS JS 10S", 5],
  ["Straight flush", "Five in a row of one suit", "9H 8H 7H 6H 5H", 5],
  ["Four of a kind", "Four cards of one rank", "QS QH QD QC 4S", 4],
  ["Full house", "Three of one rank, two of another", "JS JH JD 8C 8S", 5],
  ["Flush", "Five of one suit", "AD JD 8D 6D 3D", 5],
  ["Straight", "Five in a row, any suits", "10C 9D 8S 7H 6C", 5],
  ["Three of a kind", "Three cards of one rank", "7S 7H 7D KC 2S", 3],
  ["Two pair", "Two ranks twice each", "KS KH 5D 5C 9S", 4],
  ["One pair", "Two cards of one rank", "10S 10H AD 8C 4S", 2],
  ["High card", "None of the above", "AS JH 8D 6C 2S", 1],
];
const SUIT = { S: "spades", H: "hearts", D: "diamonds", C: "clubs" };

export function openRankings() {
  openModal({
    title: "Hand rankings",
    body: [
      el("p", { textContent: "Best hand first. You make the best five cards you can from your two and the five on the table." }),
      el("ol", { className: "rankings" }, RANKINGS.map(([name, text, cards, used]) => el("li", {}, [
        el("div", {}, [el("strong", { textContent: name }), el("span", { className: "dim", textContent: text })]),
        el("span", { className: "rankings__cards" }, cards.split(" ").map((c, i) => {
          const node = createPlayingCardEl({ rank: c.slice(0, -1), suit: SUIT[c.at(-1)] }, { deal: false });
          if (i >= used) node.classList.add("is-spare");
          return node;
        })),
      ]))),
    ],
  });
}
