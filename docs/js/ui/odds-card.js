/** The odds card for one game: what each bet pays, how often, and what it costs. */
import { track } from "../achievements.js";
import { chanceText, edgeText, oddsReport } from "../odds/index.js";
import { openModal } from "./dialogs.js";
import { el } from "./shell.js";

/** Table of a game's bets with a bar for the house edge. */
export function oddsTable(report) {
  const worst = Math.max(0.02, ...report.rows.map((r) => r.edge ?? 0));
  return el("div", { className: "ledger-table-wrap" }, [
    el("table", { className: "ledger-table odds-table" }, [
      el("thead", {}, [el("tr", {}, ["Bet", "Pays", "Chance", "House edge"].map((h) => el("th", { scope: "col", textContent: h })))]),
      el("tbody", {}, report.rows.map((r) => el("tr", {}, [
        el("th", { scope: "row" }, [r.bet, r.note ? el("span", { className: "dim", textContent: r.note }) : null]),
        el("td", { "data-label": "Pays", textContent: r.pays ?? "" }),
        el("td", { "data-label": "Chance", textContent: chanceText(r.chance) }),
        el("td", r.edge == null ? {} : { "data-label": "House edge" }, r.edge == null ? [] : [
          el("span", { className: "odds-table__edge", textContent: edgeText(r.edge) }),
          el("span", { className: "odds-table__bar", style: `--v:${Math.max(0, Math.min(1, r.edge / worst)) * 100}%`, "aria-hidden": "true" }),
        ]),
      ]))),
    ]),
  ]);
}

export async function openOddsCard(gameId, params = {}) {
  const report = await oddsReport(gameId, params);
  track("odds", { game: gameId });
  return openModal({
    title: report.title,
    wide: true,
    body: [
      el("p", { textContent: report.lead }),
      oddsTable(report),
      el("p", { className: "dim", textContent: report.method }),
      el("p", { className: "dim", textContent: "House edge is the share of each bet the casino keeps over the long run." }),
    ],
  });
}
