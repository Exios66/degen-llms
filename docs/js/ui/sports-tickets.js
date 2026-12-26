/** The tickets you hold, the ones that have been graded, and a way to settle the lot. */
import { fmtChips } from "../core.js";
import { sfx } from "../sound.js";
import { fmtOdds, gradeBet, pickLabel } from "../sports-bets.js";
import { ticketPays, ticketTitle } from "../sportsbook.js";
import { el } from "./shell.js";
import { badgeSvg } from "./sports-art.js";
import { finalWords } from "./sports-board.js";
import { art, moneyWords, resultRow } from "./sports-parts.js";
import { createHoldings } from "./sports-predictions.js";
import { celebrate, winSize } from "./table-kit.js";

/** The badge that stands for a pick: the side backed, or the home side for a total or a prop. */
function crestFor(event, pick) {
  const side = pick === event.away ? "away" : "home";
  return art("crest", badgeSvg(event.sport, event.field ? pick : event.corner?.[side] ?? event[side]));
}

/**
 * @param {object} deps
 * @param {object} deps.desk
 * @param {(event: object) => void} deps.onWatch
 */
export function createTickets({ desk, onWatch }) {
  const { book } = desk;
  const headline = el("p", { className: "game__result", role: "status" });
  const fresh = el("ul", { className: "payouts" });
  const outcome = el("section", { className: "tickets__outcome", hidden: true }, [headline, fresh]);
  const open = el("div", { className: "tickets__open" });
  const none = el("p", { className: "tickets__none", textContent: "No open tickets. Tap a price on the board to write one." });
  const settleButton = el("button", { type: "button", className: "btn primary", onclick: settle }, [el("span", { textContent: "Settle everything now" }), el("kbd", { textContent: "E" })]);
  const holdings = createHoldings({ desk, onSold: () => paint() });
  const past = el("ul", { className: "payouts" });
  const pastBox = el("section", {}, [el("h3", { textContent: "Already settled" }), past]);
  const node = el("section", { className: "tickets", "aria-label": "Your tickets" }, [
    el("header", { className: "book__row" }, [
      el("div", {}, [el("h2", { textContent: "Your tickets" }), el("p", { className: "dim", textContent: "Watch an event to see its tickets settle, or have the desk play them all at once." })]),
      settleButton,
    ]),
    outcome, none, open, holdings, pastBox,
  ]);

  function leg(bet) {
    const { event } = bet;
    const grade = event.settled ? gradeBet(event, bet.betType, bet.pick, bet.propId) : null;
    return el("li", { className: grade ? `is-${grade}` : "" }, [
      crestFor(event, bet.pick),
      el("span", {}, [el("strong", { textContent: pickLabel(bet) }), el("span", { textContent: grade ? finalWords(book.catalog, event) : event.label })]),
      el("span", { className: "betslip__odds", textContent: grade ? { win: "In", lose: "Missed", push: "Push" }[grade] : fmtOdds(bet.odds, book.oddsFormat) }),
    ]);
  }

  /** A printed betting slip. */
  function paper(ticket) {
    const legs = ticket.betType === "parlay" ? ticket.legs : [ticket];
    const next = legs.find((bet) => !bet.event.settled)?.event;
    return el("article", { className: "betslip", "aria-label": ticketTitle(ticket) }, [
      el("header", {}, [el("strong", { textContent: ticket.betType === "parlay" ? `${legs.length}-leg parlay` : "Single" }), el("span", { textContent: fmtOdds(ticket.odds, book.oddsFormat) })]),
      el("ul", {}, legs.map(leg)),
      el("dl", {}, [el("div", {}, [el("dt", { textContent: "Stake" }), el("dd", { textContent: fmtChips(ticket.amount) })]), el("div", {}, [el("dt", { textContent: "Pays back" }), el("dd", { textContent: fmtChips(ticketPays(ticket)) })])]),
      next ? el("button", { type: "button", className: "betslip__watch", textContent: legs.length > 1 ? `Watch ${next.label}` : "Watch it", "aria-label": `Watch ${next.label}`, onclick: () => onWatch(next) }) : null,
    ]);
  }

  function settle() {
    if (settleButton.disabled) return;
    const results = desk.settleEverything();
    const net = results.reduce((sum, r) => sum + r.payout - r.stake, 0);
    const staked = results.reduce((sum, r) => sum + r.stake, 0);
    outcome.hidden = false;
    headline.textContent = moneyWords(net);
    headline.classList.toggle("is-win", net > 0);
    headline.classList.toggle("is-loss", net < 0);
    fresh.replaceChildren(...results.map(resultRow));
    if (net > 0) celebrate(winSize(net, staked)); else sfx(net ? "lose" : "push");
    paint(results.length);
  }

  function paint(justSettled = 0) {
    const { pending, history, predictions } = book;
    open.replaceChildren(...pending.map(paper));
    none.hidden = pending.length > 0 || !outcome.hidden;
    holdings.paint();
    holdings.hidden = !predictions.positions.length;
    settleButton.disabled = !book.getOpenPositionCount();
    const older = history.slice(justSettled);
    past.replaceChildren(...older.map(resultRow));
    pastBox.hidden = !older.length;
  }

  return {
    node,
    settleButton,
    paint: () => paint(outcome.hidden ? 0 : fresh.children.length),
    tick: () => holdings.paint(),
    /** Last time's verdict should not greet the next visit to this tab. */
    reset() { outcome.hidden = true; fresh.replaceChildren(); },
  };
}
