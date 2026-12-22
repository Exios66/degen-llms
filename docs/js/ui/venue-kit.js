/** Small controls the pool, the bars, the dining rooms and the club share. */
import { track } from "../achievements.js";
import { getIntoxicationLevel } from "../intoxication-effects.js";
import { getSetting } from "../settings.js";
import { sfx } from "../sound.js";
import { openModal } from "./dialogs.js";
import { el } from "./shell.js";

/**
 * A row of pills, one of them picked.
 * @param {string} label
 * @param {{ value: string | number, label: string, note?: string }[]} options
 */
export function choicePills(label, options, value, onPick) {
  const buttons = options.map((option) => el("button", {
    type: "button", className: "pill", "aria-pressed": String(option.value === value),
    onclick: () => {
      sfx("chip");
      buttons.forEach((node, i) => node.setAttribute("aria-pressed", String(options[i] === option)));
      onPick(option.value);
    },
  }, [el("span", { textContent: option.label }), option.note ? el("small", { textContent: option.note }) : null]));
  return el("div", { className: "pills", role: "group", "aria-label": label }, [el("span", { className: "pills__label", textContent: label }), ...buttons]);
}

const REPORTS = {
  pool: () => import("../odds/pool.js"),
  velvet_ledger: () => import("../odds/velvet_ledger.js"),
};

/** The odds note for the games found outside the casino floor. */
export function venueOdds(id) {
  if (!getSetting("odds")) return null;
  return el("button", {
    type: "button", className: "odds-note",
    onclick: async () => {
      const [{ report }, { oddsTable }] = await Promise.all([REPORTS[id](), import("./odds-card.js")]);
      const facts = report();
      track("odds", { game: id });
      openModal({ title: facts.title, wide: true, body: [
        el("p", { textContent: facts.lead }), oddsTable(facts), el("p", { className: "dim", textContent: facts.method }),
      ] });
    },
  }, ["Odds and house edge"]);
}

/** Progress toward something, with the words to go with it. */
export const progressMeter = (share, text) => el("div", { className: "venue-progress" }, [
  el("div", { className: "meter", role: "img", "aria-label": text, style: `--v:${Math.round(Math.max(0, Math.min(1, share)) * 100)}%` }, [el("i")]),
  el("p", { textContent: text }),
]);

const HEADS = [[1, "Clear-headed"], [16, "Warm"], [35, "Merry"], [60, "Swaying"], [90, "Seeing two of everything"], [Infinity, "Cut off for tonight"]];

/** How many drinks in you are, in words and as a bar. */
export function headMeter(session) {
  const level = getIntoxicationLevel(session);
  return progressMeter(level / 100, `${HEADS.find(([below]) => level < below)[1]}. ${level} of 100.`);
}
