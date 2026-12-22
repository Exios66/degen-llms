/** The craps layout as elements: where every bet sits, and nothing about money. */
import { BETS, POINTS } from "../craps.js";
import { paysText } from "../odds/craps.js";
import { PIPS } from "./dice-motion.js";
import { el } from "./shell.js";

const NAMES = { 4: "4", 5: "5", 6: "Six", 8: "8", 9: "Nine", 10: "10" };

/** "Place 6 wins on 6 before a 7. Pays 7 to 6." */
export function explainBet(id) {
  const { label, wins } = BETS[id];
  const verb = wins.startsWith("like") ? "works" : wins.startsWith("with") ? "wins" : "wins on";
  return `${label} ${verb} ${wins}. Pays ${paysText(id)}.`;
}

/** One flat die face. */
export function dieFace(value) {
  const dots = PIPS[value].map(([x, y]) => `<circle cx="${12 + x * 5.4}" cy="${12 + y * 5.4}" r="2.2"/>`).join("");
  return el("span", { className: "cr-die", innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="4"/>${dots}</svg>` });
}

const dicePair = (a, b) => el("span", { className: "cr-pair" }, [dieFace(a), dieFace(b)]);

/** A bet you can press: its name, what it pays and a place for its chips. */
function spot(id, { name = BETS[id].label, pays = paysText(id), art = null, className = "" } = {}) {
  return el("button", {
    type: "button", tabindex: "-1", "data-spot": id, className: `cr-spot ${className}`.trim(),
    "aria-label": explainBet(id),
  }, [
    art,
    el("span", { className: "cr-spot__name", textContent: name }),
    pays ? el("span", { className: "cr-spot__pays", textContent: pays }) : null,
    el("span", { className: "cr-spot__chips", "data-chips": id }),
  ]);
}

/** Bets that have travelled to a number, with room for odds beside them. */
function travelled(prefix, n) {
  const flat = `${prefix}_${n}`;
  const odds = `${prefix}_odds_${n}`;
  return el("button", {
    type: "button", tabindex: "-1", "data-spot": odds, className: `cr-travelled cr-travelled--${prefix}`, hidden: "",
    "aria-label": `${BETS[flat].label}. Press to add odds`,
  }, [el("span", { "data-chips": flat }), el("span", { "data-chips": odds, className: "cr-travelled__odds" })]);
}

function numberBox(n) {
  return el("div", { className: "cr-number", "data-number": String(n) }, [
    spot(`lay_${n}`, { name: "Lay", pays: `${BETS[`lay_${n}`].pays.join(":")}`, className: "cr-spot--small" }),
    el("div", { className: "cr-number__face" }, [
      travelled("dont_come", n),
      el("span", { className: "cr-number__name", textContent: NAMES[n] }),
      travelled("come", n),
      el("span", { className: "cr-puck cr-puck--on", textContent: "ON" }),
    ]),
    spot(`buy_${n}`, { name: "Buy", pays: `${BETS[`buy_${n}`].pays.join(":")}`, className: "cr-spot--small" }),
    spot(`place_${n}`, { name: "Place", pays: `${BETS[`place_${n}`].pays.join(":")}`, className: "cr-spot--place" }),
  ]);
}

export function createCrapsFelt() {
  const field = el("span", { className: "cr-field" }, [
    ...[2, 3, 4, 9, 10, 11, 12].map((n) => el("span", { className: n === 2 || n === 12 ? "cr-field__big" : "", textContent: String(n) })),
  ]);
  const node = el("div", { className: "cr-layout", role: "group", "aria-label": "Craps layout" }, [
    el("div", { className: "cr-numbers" }, POINTS.map(numberBox)),
    el("div", { className: "cr-lines" }, [
      spot("come", { pays: "Pays 1 to 1", className: "cr-spot--come" }),
      spot("dont_come", { pays: "Bar 12", className: "cr-spot--dont" }),
      spot("field", { art: field, pays: "2 pays double, 12 pays triple", className: "cr-spot--field" }),
      spot("pass", { pays: "Pays 1 to 1", className: "cr-spot--pass" }),
      spot("pass_odds", { name: "Odds", pays: "No edge", className: "cr-spot--odds" }),
      spot("dont", { pays: "Bar 12", className: "cr-spot--dont" }),
      spot("dont_odds", { name: "Lay odds", pays: "No edge", className: "cr-spot--odds" }),
    ]),
    el("div", { className: "cr-props" }, [
      ...[4, 6, 8, 10].map((n) => spot(`hard_${n}`, { art: dicePair(n / 2, n / 2), className: "cr-prop" })),
      spot("aces", { art: dicePair(1, 1), className: "cr-prop" }),
      spot("ace_deuce", { art: dicePair(1, 2), className: "cr-prop" }),
      spot("yo", { name: "Yo", art: dicePair(5, 6), className: "cr-prop" }),
      spot("boxcars", { art: dicePair(6, 6), className: "cr-prop" }),
      spot("any_seven", { className: "cr-prop cr-prop--wide" }),
      spot("any_craps", { className: "cr-prop cr-prop--wide" }),
      spot("horn", { pays: "Splits 2, 3, 11, 12", className: "cr-prop cr-prop--wide" }),
      spot("c_and_e", { name: "C and E", pays: "Splits craps, 11", className: "cr-prop cr-prop--wide" }),
    ]),
  ]);
  const anchor = (id) => node.querySelector(`[data-chips="${id}"]`);

  return {
    node, anchor,
    /** @param {Record<string, Node>} chips by bet id */
    setChips(chips) {
      for (const holder of node.querySelectorAll("[data-chips]")) holder.replaceChildren(...(chips[holder.dataset.chips] ? [chips[holder.dataset.chips]] : []));
      for (const button of node.querySelectorAll(".cr-travelled")) {
        const flat = button.firstElementChild.dataset.chips;
        button.hidden = !chips[flat] && !chips[BETS[button.dataset.spot].id];
      }
    },
    setPoint(point) {
      for (const box of node.querySelectorAll(".cr-number")) box.classList.toggle("is-point", Number(box.dataset.number) === point);
    },
    /** Dim bets that cannot be made right now; they still explain themselves when pressed. */
    setClosed(closed) {
      for (const button of node.querySelectorAll("[data-spot]")) button.setAttribute("aria-disabled", String(Boolean(closed(button.dataset.spot))));
    },
    suggest(ids) {
      for (const button of node.querySelectorAll("[data-spot]")) button.classList.toggle("is-suggested", ids.includes(button.dataset.spot));
    },
  };
}
