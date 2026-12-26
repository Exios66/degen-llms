/** The prediction desk: questions at live prices, an order ticket, and the contracts you hold. */
import { fmtChips } from "../core.js";
import { MARKET_CATEGORIES, categoryLabel, contractPays, filterMarkets, predictionPayout, sellValue } from "../predictionMarkets.js";
import { sfx } from "../sound.js";
import { el } from "./shell.js";
import { chanceChart, pillTabs, plural } from "./sports-parts.js";
import { sheet, stakePicker } from "./sports-slip.js";
import { chipPile, fly } from "./table-kit.js";

/** How often the open questions move. */
export const TICK_MS = 2600;

const SIDES = { yes: "Yes", no: "No" };
const cents = (n) => `${n}¢`;

function timeLeft(market) {
  const seconds = Math.round((market.ticksLeft * TICK_MS) / 1000);
  return `Closes in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The last prices as a small line that shares one scale with every other card. */
function sparkline(trail) {
  const points = trail.map((chance, i) => `${((i / (trail.length - 1)) * 120).toFixed(1)} ${(32 - chance * 0.32).toFixed(1)}`);
  return `<svg viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true"><path d="M${points.join("L")}"/></svg>`;
}

/**
 * Contracts the player holds, each with what it would fetch right now.
 * @param {{ desk: object, onSold: () => void }} deps
 */
export function createHoldings({ desk, onSold }) {
  const list = el("ul", { className: "contracts" });
  const none = el("p", { className: "dim", textContent: "No contracts yet." });
  const node = el("section", { className: "contracts-box" }, [el("h3", { textContent: "Your contracts" }), none, list]);
  let rows = [];

  function row(position) {
    const worth = el("span", { className: "contracts__worth" });
    const button = el("button", { type: "button", className: "btn small", onclick: () => {
      const { payout } = desk.sellContract(position);
      sfx(payout >= position.stake ? "register" : "chips");
      onSold();
    } });
    const node = el("li", {}, [
      el("span", { className: "contracts__what" }, [
        el("strong", { textContent: `${SIDES[position.side]}: ${position.question}` }),
        el("span", { className: "dim", textContent: `Bought at ${cents(position.priceCents)} for ${fmtChips(position.stake ?? position.amount)}. Pays ${fmtChips(contractPays(position))}.` }),
      ]),
      worth, button,
    ]);
    return { node, position, worth, button };
  }

  node.paint = () => {
    const { predictions } = desk.book;
    const { positions } = predictions;
    if (positions.length !== rows.length || positions.some((position, i) => rows[i].position !== position)) {
      rows = positions.map(row);
      list.replaceChildren(...rows.map((r) => r.node));
    }
    none.hidden = positions.length > 0;
    for (const { node: item, position, worth, button } of rows) {
      const market = predictions.marketFor(position);
      const value = market ? sellValue(position, market) : 0;
      const gain = value - (position.stake ?? position.amount);
      button.hidden = !market;
      button.textContent = `Sell for ${fmtChips(value)}`;
      worth.textContent = gain === 0 ? "Even" : `${gain > 0 ? "Up" : "Down"} ${fmtChips(Math.abs(gain))}`;
      item.classList.toggle("is-up", gain > 0);
      item.classList.toggle("is-down", gain < 0);
    }
  };
  return node;
}

/**
 * @param {object} deps
 * @param {object} deps.desk
 * @param {(event: object) => void} deps.onWatch play the game a contract is written on
 */
export function createQuestions({ desk, onWatch }) {
  let market = null;
  let side = "yes";
  let cards = [];

  /* ── The board of questions ─────────────────────────────────────────── */

  const { book } = desk;
  const filters = pillTabs("Kind of question", [["all", "All"], ...MARKET_CATEGORIES.map(({ id, label }) => [id, label])], () => book.predictions.categoryFilter, (id) => { book.predictions.categoryFilter = id; paint(); });
  const fresh = el("button", { type: "button", className: "btn small", textContent: "New questions", onclick: () => { sfx("flip"); deal(); } });
  const grid = el("div", { className: "questions" });
  const node = el("section", { "aria-label": "Prediction markets" }, [
    el("header", { className: "book__row" }, [
      el("div", {}, [el("h2", { textContent: "Prediction markets" }), el("p", { className: "dim", textContent: "A contract pays $1 if you are right. Sell it back any time before it closes." })]),
      fresh,
    ]),
    filters, grid,
  ]);

  function deal() {
    book.predictions.nextSlate(book.events);
    if (market && !book.predictions.markets.includes(market)) market = null;
    desk.saveOnly();
    paint();
  }

  function choose(next, nextSide) {
    sfx("click");
    market = next;
    side = nextSide;
    paintPrices();
    ticket.open(true);
    buyButton.focus({ preventScroll: true });
  }

  function card(entry) {
    const price = (which) => el("button", { type: "button", className: `odds odds--${which}`, onclick: () => choose(entry, which) }, [el("span", { className: "odds__line", textContent: SIDES[which] }), el("strong")]);
    const parts = { chance: el("strong", { className: "question__chance" }), spark: el("span", { className: "question__spark" }), foot: el("span", { className: "dim" }), yes: price("yes"), no: price("no") };
    const game = entry.linkedEvent;
    const node = el("article", { className: "question" }, [
      el("p", { className: "question__kind", textContent: categoryLabel(entry.category) }),
      el("h3", { textContent: entry.question }),
      el("div", { className: "question__now" }, [parts.chance, parts.spark]),
      el("div", { className: "question__sides" }, [parts.yes, parts.no]),
      el("p", { className: "question__foot" }, [
        parts.foot, game ? el("button", { type: "button", className: "btn small", textContent: "Watch the game", "aria-label": `Watch ${game.label}`, onclick: () => onWatch(eventOf(entry)) }) : null,
      ]),
    ]);
    return { node, entry, parts };
  }

  /** The board's own copy of the game, which a save keeps apart from the contract's. */
  const eventOf = (entry) => book.events.find((event) => event.eventId === entry.linkedEventId) ?? entry.linkedEvent;
  const isShut = (entry) => Boolean(entry.resolution || (entry.linkedEvent && eventOf(entry).settled));

  function paintCard({ node: item, entry, parts }) {
    const shut = isShut(entry);
    item.classList.toggle("is-shut", shut);
    item.classList.toggle("is-picked", entry === market);
    parts.chance.textContent = shut ? (entry.resolution ? `Settled: ${SIDES[entry.resolution] ?? "push"}` : "Closed") : `${entry.chance}%`;
    parts.spark.innerHTML = entry.trail && !shut ? sparkline(entry.trail) : "";
    parts.foot.textContent = shut ? entry.blurb ?? "Closed" : entry.linkedEvent ? "Settles on the result" : `${timeLeft(entry)}, ${entry.volume.toLocaleString("en-US")} traded`;
    for (const which of ["yes", "no"]) {
      parts[which].disabled = shut;
      parts[which].lastElementChild.textContent = cents(entry[`${which}Price`]);
      parts[which].setAttribute("aria-pressed", String(entry === market && side === which));
      parts[which].setAttribute("aria-label", `${SIDES[which]} at ${cents(entry[`${which}Price`])}: ${entry.question}`);
    }
  }

  /* ── The order ticket ───────────────────────────────────────────────── */

  const question = el("h3");
  const chart = chanceChart({ label: "Chance of yes" });
  const sides = pillTabs("Side", [["yes", "Yes"], ["no", "No"]], () => side, (id) => { side = id; paintPrices(); });
  const stake = stakePicker({ desk, onChange: () => paintTicket() });
  const pays = el("strong");
  const problem = el("p", { className: "slip__problem", role: "status" });
  const buyLabel = el("span");
  const buyButton = el("button", { type: "button", className: "btn primary big slip__place", onclick: buy }, [buyLabel, el("kbd", { textContent: "B" })]);
  const empty = el("p", { className: "slip__empty dim", textContent: "Tap Yes or No on any question to write a ticket." });
  const holdings = createHoldings({ desk, onSold: () => paint() });
  const form = el("div", { className: "slip__form" }, [question, chart, sides, stake, el("div", { className: "slip__foot" }, [el("p", { className: "slip__win" }, [el("span", { textContent: "Pays if right" }), pays]), problem, buyButton])]);
  const ticket = sheet({ label: "Order ticket", body: [el("h2", { textContent: "Order ticket" }), empty, form, holdings] });

  function paintTicket() {
    const held = book.predictions.positions.length;
    empty.hidden = Boolean(market);
    form.hidden = !market;
    holdings.paint();
    if (!market) { ticket.say(held ? `You hold ${plural(held, "contract")}` : "Tap Yes or No to write a ticket"); return; }
    const price = market[`${side}Price`];
    question.textContent = market.question;
    // A question tied to a game keeps its price until the game is played, so there is no line to show.
    chart.querySelector(".chance__plot").hidden = !market.trail;
    chart.draw((market.trail ?? [market.chance, market.chance]).map((chance) => chance / 100));
    sides.paint();
    stake.fit();
    const payout = predictionPayout(stake.value, price);
    pays.textContent = fmtChips(payout);
    const { minBet } = desk.limits();
    const stopped = isShut(market) ? "This question has closed." : stake.value < minBet ? `The smallest ticket is ${fmtChips(minBet)}.` : stake.value > desk.balance ? "You do not have enough chips for that." : "";
    problem.textContent = stopped;
    buyButton.disabled = Boolean(stopped);
    buyLabel.textContent = `Buy ${SIDES[side]} at ${cents(price)}`;
    ticket.say(`${SIDES[side]} at ${cents(price)}, ${fmtChips(stake.value)} pays ${fmtChips(payout)}`);
  }

  function buy() {
    if (!market) return;
    const from = stake.querySelector(".chip[aria-pressed='true']") ?? buyButton;
    const position = isShut(market) ? null : desk.buyContract(market, side, stake.value);
    if (!position) { sfx("error"); paint(); return; }
    fly(from, holdings, chipPile(position.stake, { size: 34, label: false }), { ms: 320, sound: "register" });
    stake.reset();
    paint();
  }

  function paintPrices() {
    cards.forEach(paintCard);
    paintTicket();
  }

  function paint() {
    const shown = filterMarkets(book.predictions.markets, book.predictions.categoryFilter);
    const order = [...shown.filter((entry) => !isShut(entry)), ...shown.filter(isShut)];
    if (order.length !== cards.length || order.some((entry, i) => cards[i].entry !== entry)) {
      cards = order.map(card);
      grid.replaceChildren(...cards.map((c) => c.node), ...(cards.length ? [] : [el("p", { className: "dim", textContent: "Nothing open under this heading. Ask for new questions." })]));
    }
    filters.paint();
    paintPrices();
  }

  return {
    node,
    rail: ticket,
    buyButton,
    paint,
    /** Prices have moved. Deals a new page once every question has closed. */
    tick() {
      if (book.predictions.markets.every(isShut)) deal(); else paint();
    },
  };
}
