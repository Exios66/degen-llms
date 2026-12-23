/** The Trading Floor: one live market, an order ticket, and what you are holding. */
import { openOddsCard } from "./odds-card.js";
import { ACTIVITIES, fmtChips, signedChips } from "../core.js";
import { track } from "../achievements.js";
import { formatPerf, formatSpot } from "../marketSymbols.js";
import { mountMarketTicker } from "../marketTicker.js";
import { refundTradingPositions } from "../pendingRefunds.js";
import { pace, reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { effectiveTableStakes } from "../stakes.js";
import { getActivityBranding } from "../strip-destinations.js";
import {
  ASSET_CLASSES, TradingDeskState, chanceBeyond, contractLabel, contractsFor, entryCostChips, entryPriceOf, futureContract,
  liquidationPrice, optionChain, quoteContract,
} from "../tradingDesk.js";
import { openModal, toast } from "./dialogs.js";
import { screenKeys } from "./screen-keys.js";
import { celebrate, chipTray, gameTop, iconButton, liveScreen, oddsButton, winSize } from "./table-kit.js";
import { RANGES, breakEvenOf, payoffDiagram, priceChart } from "./trading-chart.js";

const ID = "trading_desk";

const KINDS = [
  { id: "call", label: "Call", hint: "Pays if the price rises past the strike. You can lose what you pay, never more." },
  { id: "put", label: "Put", hint: "Pays if the price falls below the strike. You can lose what you pay, never more." },
  { id: "long", label: "Long", hint: "A future that gains as the price rises. You put up part of its value as margin." },
  { id: "short", label: "Short", hint: "A future that gains as the price falls. You put up part of its value as margin." },
];
const SPEEDS = [{ value: 0, label: "Pause" }, { value: 1, label: "1x" }, { value: 5, label: "5x" }];
const money = (n) => `$${formatSpot(n)}`;
const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
const single = (unit) => unit.replace(/s$/, "");
/** An amount of the underlying: "51 shares", "1 barrel", "0.4 BTC". */
function holds(n, unit) {
  const word = n !== 1 && /^[a-z]+$/.test(unit) ? `${single(unit)}s` : single(unit);
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${word}`;
}
const share = (p) => `${p > 0 && p < 0.01 ? "under 1" : Math.round(p * 100)}%`;

export function buildTradingDeskRenderers(ctx) {
  const { el, goBack, render, persist, recordActivityVisitOnce, clearActivityVisit, recordActivityResult } = ctx;
  const { runtime } = ctx;

  function save() {
    ctx.session.tradingDeskData = runtime.tradingDesk.toJSON();
    persist();
  }

  function leave() {
    const { net, trades } = runtime.tradingDesk.endSitting();
    if (trades) recordActivityResult(ID, net, trades);
    clearActivityVisit(ID);
    save();
    goBack();
  }

  const backButton = () => el("button", { type: "button", className: "menu-btn back", innerHTML: '<span class="num">0</span> Leave the trading floor', onclick: leave });
  const title = () => getActivityBranding(ctx.session, ID, ACTIVITIES[ID].name).name;

  function renderTradingDesk() {
    runtime.tradingDesk ??= TradingDeskState.fromJSON(ctx.session.tradingDeskData);
    const desk = runtime.tradingDesk;
    if (!desk.market) {
      desk.load().then(() => render(), () => toast({ title: "The market data did not load", text: "Leave the floor and come back to try again.", icon: "chart", sound: "error" }));
      return el("div", { className: "game" }, [gameTop(title()), el("p", { className: "dim", textContent: "Opening the market" }), backButton()]);
    }
    if (ctx.session.wallet.balance < ACTIVITIES[ID].minBet && !desk.positions.length) {
      return el("div", { className: "game" }, [
        gameTop(title()),
        el("p", { textContent: `The smallest trade is ${fmtChips(ACTIVITIES[ID].minBet)}. Pick up some chips at the cashier and come back.` }),
        backButton(),
      ]);
    }
    return liveScreen(runtime, "trading", buildFloor);
  }

  function buildFloor() {
    const desk = runtime.tradingDesk;
    const { market } = desk;
    recordActivityVisitOnce(ID);
    const outdated = desk.takeUnpriceable();
    if (outdated.length) {
      const back = refundTradingPositions(ctx.session, ID, outdated, "Trading: contracts no longer listed, stake returned");
      toast({ title: `${fmtChips(back)} returned`, text: "Your old contracts are no longer listed.", icon: "chart" });
    }
    save();

    const limits = () => effectiveTableStakes(runtime.stakeTier ?? { minBet: 0 }, ctx.session.wallet.balance, ACTIVITIES[ID].minBet);
    const view = { kind: "call", days: 5, strike: 2, range: "day", style: "candles", tab: "positions", stake: 0, touched: false, held: null, speed: 1, running: false };

    const contractNow = () => {
      if (view.kind === "long" || view.kind === "short") return futureContract(market, desk.symbol, view.kind === "long" ? 1 : -1);
      const chain = optionChain(market, desk.symbol, view.kind, view.days);
      return chain[Math.min(view.strike, chain.length - 1)];
    };
    /** The order as it stands: what the stake buys at this moment's price. */
    const order = () => {
      const contract = contractNow();
      const quote = quoteContract(market, contract);
      const entryPrice = entryPriceOf(contract, quote);
      const qty = contractsFor(contract, entryPrice, view.stake);
      const shown = Math.max(1, qty);
      return { contract, quote, entryPrice, qty, sample: entryPrice ? { contract, qty: shown, entryPrice, cost: entryCostChips(contract, entryPrice, shown) } : null };
    };

    /* Header: the clock, how fast it runs, and the tape. */
    const clock = el("p", { className: "trading__clock", role: "timer" });
    const speeds = el("div", { className: "tabs trading__speed", role: "group", "aria-label": "Clock speed" }, SPEEDS.map(({ value, label }) =>
      el("button", { type: "button", textContent: label, "data-speed": String(value), onclick: () => setSpeed(value) })));
    const tapeHost = el("div", { className: "market-ticker-host" });
    const marketsButton = el("button", { type: "button", className: "btn small trading__markets", textContent: "All markets", onclick: openMarkets });

    /* The symbol on screen. */
    const nameLine = el("p", { className: "trading__name" });
    const symbolLine = el("h2");
    const priceLine = el("p", { className: "trading__price" });
    const changeLine = el("p", { className: "trading__change" });
    const chart = priceChart(market, { symbol: () => desk.symbol, range: () => view.range, style: () => view.style, lines: chartLevels });
    const ranges = tabs("Chart range", Object.entries(RANGES).map(([id, { label }]) => [id, label]), () => view.range, (id) => { view.range = id; chart.draw(); });
    const styles = tabs("Chart style", [["candles", "Candles"], ["line", "Line"]], () => view.style, (id) => { view.style = id; chart.draw(); });

    /* The order ticket. */
    const kindTabs = tabs("Contract type", KINDS.map(({ id, label }) => [id, label]), () => view.kind, (id) => { view.kind = id; view.held = null; paintTicket(); });
    const kindHint = el("p", { className: "trading__hint" });
    const dayTabs = tabs("Expires", [], () => view.days, (id) => { view.days = id; view.held = null; paintTicket(); });
    const strikes = el("div", { className: "strikes", role: "radiogroup", "aria-label": "Strike price" });
    const summary = el("dl", { className: "trading__summary" });
    const payoff = el("div", { className: "trading__payoff" });
    const words = el("ul", { className: "trading__words" });
    const status = el("p", { className: "game__result trading__status", role: "status" });
    let tray = null;
    let quiet = null;
    const trayHost = el("div", { className: "trading__tray" });
    const stakeLine = el("strong");
    const costLine = el("span", { className: "dim" });
    const clearButton = iconButton("undo", "Start the order again", () => { view.touched = false; sfx("chips"); paintTray(); });
    const buyLabel = el("span");
    const buyButton = el("button", { type: "button", className: "btn primary big trading__buy", onclick: buy }, [buyLabel, el("kbd", { textContent: "B" })]);
    const runButton = (words, key, onclick) => el("button", { type: "button", className: "btn big", onclick }, [
      el("span", {}, [el("span", { className: "trading__run", textContent: "Run " }), el("span", { textContent: words })]), el("kbd", { textContent: key }),
    ]);
    const bellButton = runButton("to the bell", "N", () => runTime());
    const expiryButton = runButton("to expiry", "E", () => runTime(nextToExpire()));
    const stopButton = el("button", { type: "button", className: "btn big", hidden: true, onclick: () => { view.running = false; } }, [el("span", { textContent: "Stop the clock" }), el("kbd", { textContent: "N" })]);

    /* What you hold, and what you did. */
    const positionsHost = el("div", { className: "holdings" });
    const logHost = el("div", { className: "blotter" });
    const bookTabs = tabs("Your book", [["positions", "Positions"], ["blotter", "Trades"]], () => view.tab, (id) => { view.tab = id; paintBook(); });
    const sittingLine = el("p", { className: "dim trading__sitting" });
    const watch = watchlist((symbol) => focusSymbol(symbol));

    const root = el("div", { className: "game trading" }, [
      gameTop(title(), { extras: [clock, speeds, oddsHere()] }),
      el("div", { className: "trading__floor" }, [
        tapeHost,
        el("div", { className: "trading__watch" }, [watch.node]),
        el("section", { className: "trading__stage", "aria-label": "Price" }, [
          el("div", { className: "trading__quote" }, [
            el("div", {}, [symbolLine, nameLine]),
            el("div", { className: "trading__figures" }, [priceLine, changeLine]),
            marketsButton,
          ]),
          chart.node,
          el("div", { className: "trading__views" }, [ranges.node, styles.node]),
        ]),
        el("section", { className: "trading__ticket", "aria-label": "Order ticket" }, [
          kindTabs.node, kindHint, dayTabs.node, strikes, summary, payoff,
        ]),
        el("section", { className: "trading__book", "aria-label": "Your book" }, [
          el("div", { className: "trading__book-head" }, [bookTabs.node, sittingLine]), positionsHost, logHost,
        ]),
        el("section", { className: "trading__means", "aria-label": "What this contract does" }, [el("h3", { textContent: "In plain words" }), words]),
      ]),
      el("div", { className: "game__dock trading__dock" }, [
        status,
        trayHost,
        el("div", { className: "trading__order" }, [el("p", {}, ["Order ", stakeLine, clearButton]), costLine]),
        el("div", { className: "action-bar" }, [buyButton, bellButton, expiryButton, stopButton]),
      ]),
      el("div", { className: "menu-list" }, [backButton()]),
    ]);

    const ticker = mountMarketTicker(tapeHost, market, {
      el,
      step: advance,
      onTick: () => { if (root.isConnected) paint(); },
      onPick: focusSymbol,
    });
    const stopKeys = screenKeys(ctx, root, { b: buyButton, n: () => (view.running ? stopButton : bellButton), e: expiryButton, c: () => positionsHost.querySelector(".holding .btn") });

    function oddsHere() {
      const button = oddsButton(ID);
      if (button) button.onclick = () => openOddsCard(ID, { market, symbol: desk.symbol });
      return button;
    }

    function tabs(label, entries, current, pick) {
      const node = el("div", { className: "tabs", role: "group", "aria-label": label });
      const paintTabs = () => { for (const b of node.children) b.setAttribute("aria-selected", String(b.dataset.id === String(current()))); };
      const fill = (next) => {
        node.replaceChildren(...next.map(([id, text]) => el("button", { type: "button", "data-id": String(id), textContent: text, onclick: () => { sfx("click"); pick(id); paintTabs(); } })));
        paintTabs();
      };
      fill(entries);
      return { node, fill, paint: paintTabs };
    }

    function watchlist(pick) {
      let filter = "all";
      const list = el("div", { className: "watchlist__list" });
      const order = ASSET_CLASSES.map(({ id }) => id);
      const rows = [...market.symbols].sort((a, b) => order.indexOf(a.assetClass) - order.indexOf(b.assetClass)).map(({ symbol, name, assetClass }) => {
        const price = el("span", { className: "watchlist__price" });
        const change = el("span", { className: "watchlist__change" });
        const node = el("button", { type: "button", className: "watchlist__row", onclick: () => { sfx("click"); pick(symbol); } }, [
          el("strong", { textContent: symbol }), price, el("span", { className: "watchlist__name", textContent: name }), change,
        ]);
        list.appendChild(node);
        return { symbol, assetClass, price, change, node };
      });
      const filters = tabs("Markets", ASSET_CLASSES.map(({ id, label }) => [id, label]), () => filter, (id) => {
        filter = filter === id ? "all" : id;
        for (const row of rows) row.node.hidden = filter !== "all" && row.assetClass !== filter;
      });
      const paintRows = () => {
        for (const { symbol, price, change, node } of rows) {
          const pct = market.dayChange(symbol);
          price.textContent = formatSpot(market.quote(symbol).spot);
          change.textContent = formatPerf(pct);
          change.classList.toggle("is-down", pct < 0);
          node.setAttribute("aria-pressed", String(symbol === desk.symbol));
        }
      };
      return { node: el("div", { className: "watchlist" }, [filters.node, list]), paint: paintRows };
    }

    function openMarkets() {
      const list = watchlist((symbol) => { dialog.close(); focusSymbol(symbol); });
      list.paint();
      const dialog = openModal({ title: "All markets", body: list.node, className: "trading-markets" });
    }

    function focusSymbol(symbol) {
      if (symbol === desk.symbol) return;
      desk.symbol = symbol;
      view.held = null;
      view.strike = 2;
      paint();
      paintTicket();
    }

    /** Put a position's market on the chart, with its own price levels marked. */
    function lookAt(position) {
      view.held = position;
      if (desk.symbol !== position.contract.symbol) {
        desk.symbol = position.contract.symbol;
        paintTicket();
      }
      paint();
    }

    function setSpeed(value) {
      if (view.running) return;
      view.speed = value;
      ticker.setSpeed(value);
      paintSpeed();
    }

    function paintSpeed() {
      for (const b of speeds.children) {
        b.setAttribute("aria-selected", String(Number(b.dataset.speed) === view.speed));
        b.disabled = view.running;
      }
      const next = view.running ? null : nextToExpire();
      bellButton.hidden = view.running;
      stopButton.hidden = !view.running;
      expiryButton.hidden = !next;
      if (next) expiryButton.title = `Ends when ${contractLabel(next.contract)} does`;
    }

    /** The position to wait for: the one being looked at, or else the first to end after today. */
    function nextToExpire() {
      const left = (position) => desk.mark(position).ticksLeft;
      const later = desk.positions.filter((position) => left(position) > market.ticksToClose);
      return later.includes(view.held) ? view.held : later.sort((a, b) => left(a) - left(b))[0] ?? null;
    }

    /** One tick. It is saved while money rides on it, so a reload cannot take a price back. */
    function advance() {
      settle(desk.step());
      if (desk.positions.length) save();
    }

    /** Let the market run fast to the bell, or until a position ends. Pressing Stop leaves the clock where it is. */
    async function runTime(position = null) {
      if (view.running) return;
      const pressed = [bellButton, expiryButton].includes(document.activeElement);
      view.running = true;
      ticker.stop();
      if (position) lookAt(position);
      paintSpeed();
      if (pressed) stopButton.focus();
      sfx("click");
      say("");
      const ticks = position ? desk.mark(position).ticksLeft : market.ticksToClose;
      const days = Math.ceil(ticks / market.rules.ticksPerDay);
      const frames = reducedMotion() ? 1 : Math.min(26 + 2 * days, 64);
      const open = () => view.running && !root.closed && (!position || desk.positions.includes(position));
      for (let done = 0; done < ticks && open();) {
        const upTo = Math.min(ticks, done + Math.ceil(ticks / frames));
        for (; done < upTo && open(); done += 1) settle(desk.step());
        if (desk.positions.length) save();
        ticker.paint();
        if (frames > 1) await new Promise((resolve) => setTimeout(resolve, pace(70)));
      }
      if (root.closed) return;
      sfx("gate");
      save();
      if (!status.textContent) say(view.running ? `The bell. Day ${market.day + 1} is about to open.` : "The clock is back to normal.");
      const stopped = document.activeElement === stopButton;
      view.running = false;
      ticker.setSpeed(view.speed);
      paintSpeed();
      if (stopped) bellButton.focus();
    }

    function say(text, tone = "") {
      status.textContent = text;
      status.className = `game__result trading__status ${tone}`.trim();
      clearTimeout(quiet);
      quiet = setTimeout(() => { status.textContent = ""; }, 9000);
    }

    /** Have the host show the new balance. It hands this same screen back. */
    function refresh() {
      if (root.isConnected) render();
    }

    function buy() {
      const { contract, entryPrice, qty } = order();
      if (!qty) return;
      const cost = entryCostChips(contract, entryPrice, qty);
      if (!ctx.session.wallet.debit(cost, ID, `Open ${contractLabel(contract)}`)) { sfx("error"); say("You do not have enough chips for that order."); return; }
      const position = desk.openPosition(contract, qty);
      save();
      refresh();
      sfx("register");
      view.held = position;
      view.tab = "positions";
      say(`Filled: ${contractLabel(contract)}, ${plural(qty, "contract")} for ${fmtChips(cost)}.`);
      paintBook();
      paint();
    }

    function closePosition(position) {
      settle([desk.close(position)]);
      paint();
    }

    /** The one place a finished position is paid: credited and saved before anything is shown. */
    function settle(results) {
      if (!results.length) return;
      for (const { position, payout, pnl, reason } of results) {
        if (payout > 0) ctx.session.wallet.credit(payout, ID, `${contractLabel(position.contract)} ${reason.toLowerCase()}`);
        if (pnl > 0) track("trade_win", 1);
        if (view.held === position) view.held = null;
      }
      save();
      refresh();
      const total = results.reduce((sum, r) => sum + r.pnl, 0);
      const outcome = total > 0 ? `you win ${fmtChips(total)}` : total < 0 ? `you lose ${fmtChips(-total)}` : "you get your stake back";
      const subject = results.length > 1 ? `${results.length} positions ended` : `${contractLabel(results[0].position.contract)} ${results[0].reason.toLowerCase()}`;
      say(`${subject}: ${outcome}${results.length > 1 && total ? " in all" : ""}.`, total > 0 ? "is-win" : total < 0 ? "is-loss" : "");
      const size = winSize(total, results.reduce((sum, r) => sum + r.position.cost, 0));
      if (size) celebrate(size); else sfx(total < 0 ? "lose" : "chips");
      paintBook();
      paintTray();
    }

    /** Price levels worth marking: the position you are looking at, or the order on the ticket. */
    function chartLevels() {
      const held = view.held;
      const subject = held ?? order().sample;
      if (!subject || subject.contract.symbol !== desk.symbol) return [];
      const { contract, entryPrice } = subject;
      const levels = [];
      if (contract.instrument === "future") {
        if (held) levels.push({ price: entryPrice, label: "You got in here", tone: "#ffd98a" });
        levels.push({ price: liquidationPrice(subject, market.rules), label: "Liquidated", tone: "#ff8a7d" });
      } else {
        levels.push({ price: contract.strike, label: "Strike", tone: "#ffd98a" });
        levels.push({ price: breakEvenOf(contract, entryPrice), label: "Break-even", tone: "#8ee9df" });
      }
      return levels;
    }

    function paintTicket() {
      kindTabs.paint();
      kindHint.textContent = KINDS.find((k) => k.id === view.kind).hint;
      const option = view.kind === "call" || view.kind === "put";
      dayTabs.node.hidden = strikes.hidden = !option;
      if (option) {
        dayTabs.fill(market.rules.options.days.map((days) => [days, days === 1 ? (market.ticksToClose < market.rules.options.minTicks ? "Tomorrow" : "Today") : `${days} days`]));
        paintStrikes(true);
      }
      paintOrder();
      chart.draw();
    }

    function paintStrikes(rebuild = false) {
      if (strikes.hidden) return;
      const chain = optionChain(market, desk.symbol, view.kind, view.days);
      const key = chain.map((c) => c.contractId).join();
      if (rebuild || strikes.dataset.key !== key) {
        strikes.dataset.key = key;
        strikes.replaceChildren(
          el("div", { className: "strikes__head", "aria-hidden": "true" }, ["Strike", "Price", "Win chance"].map((t) => el("span", { textContent: t }))),
          ...chain.map((c, i) => el("button", { type: "button", role: "radio", className: "strikes__row", onclick: () => { sfx("click"); view.strike = i; view.held = null; paintTicket(); } }, [
            el("strong", { textContent: money(c.strike) }), el("span", { className: "strikes__ask" }), el("span", { className: "strikes__chance" }),
          ])),
        );
      }
      const { spot, annualVol } = market.quote(desk.symbol);
      chain.forEach((c, i) => {
        const row = strikes.children[i + 1];
        const { ask, ticksLeft } = quoteContract(market, c);
        const chance = ask ? chanceBeyond({ spot, level: breakEvenOf(c, ask), vol: annualVol, rate: market.rules.annualRate, years: market.years(ticksLeft), above: view.kind === "call" }) : 0;
        row.children[1].textContent = ask ? money(ask) : "No offer";
        row.children[2].textContent = ask ? share(chance) : "";
        row.style.setProperty("--v", `${Math.round(chance * 100)}%`);
        row.disabled = !ask;
        row.setAttribute("aria-checked", String(i === Math.min(view.strike, chain.length - 1)));
      });
    }

    /** Chips add up; the first one you pick sets the order. */
    function paintTray() {
      const { minBet } = limits();
      const { balance } = ctx.session.wallet;
      tray = chipTray({ min: minBet, balance, value: tray?.value ?? null, onPick: (v) => {
        view.stake = Math.min(ctx.session.wallet.balance, (view.touched ? view.stake : 0) + v);
        view.touched = true;
        view.held = null;
        paintOrder();
      } });
      if (!view.touched) view.stake = Math.max(minBet, tray.value ?? minBet);
      view.stake = Math.max(minBet, Math.min(view.stake, balance));
      trayHost.replaceChildren(tray);
      paintOrder();
    }

    function paintOrder() {
      const { contract, quote, entryPrice, qty, sample } = order();
      const { balance } = ctx.session.wallet;
      const kind = KINDS.find((k) => k.id === view.kind);
      const future = contract.instrument === "future";
      stakeLine.textContent = fmtChips(view.stake);
      buyLabel.textContent = future ? `Open ${kind.label.toLowerCase()}` : `Buy ${kind.label.toLowerCase()}`;
      buyButton.disabled = !qty || sample.cost > balance;
      costLine.textContent = !entryPrice ? "Nobody is selling this strike."
        : !qty ? `One contract costs ${fmtChips(sample.cost)}. Add chips.`
          : `${plural(qty, "contract")}, ${fmtChips(sample.cost)}`;
      if (!sample) { summary.replaceChildren(); payoff.replaceChildren(); words.replaceChildren(); return; }
      const { cost } = sample;
      const size = contract.multiplier * sample.qty;
      const days = quote.ticksLeft / market.rules.ticksPerDay;
      const rows = future ? [
        [contract.side > 0 ? "You buy at" : "You sell at", money(entryPrice)],
        ["Contracts control", `${holds(size, contract.unit)}, worth ${fmtChips(Math.round(size * entryPrice))}`],
        ["Liquidated at", money(liquidationPrice(sample, market.rules))],
        ["Most you can lose", fmtChips(cost)],
      ] : [
        ["You pay", `${money(entryPrice)} for each ${single(contract.unit)}`],
        ["Contracts cover", holds(size, contract.unit)],
        ["Break-even at expiry", money(breakEvenOf(contract, entryPrice))],
        ["Most you can lose", fmtChips(cost)],
      ];
      summary.replaceChildren(...rows.map(([dt, dd]) => el("div", {}, [el("dt", { textContent: dt }), el("dd", { textContent: dd })])));
      payoff.replaceChildren(payoffDiagram(market, sample));
      words.replaceChildren(...plainWords(sample, quote, days).map((text) => el("li", { textContent: text })));
    }

    /** The greeks and the leverage, in chips. */
    function plainWords({ contract, qty, cost }, quote, days) {
      const size = contract.multiplier * qty;
      const { symbol } = contract;
      const move = quote.spot * 0.01;
      const chips = (n) => (Math.abs(n) >= 10 ? fmtChips(Math.round(n)) : `$${n.toFixed(2)}`);
      if (contract.instrument === "future") {
        const swing = move * size;
        return [
          `A 1% move in ${symbol} is worth ${chips(swing)} to you, about ${Math.round((100 * swing) / cost)}% of your margin.`,
          `If ${Math.round((1 - market.rules.futures.maintenance) * 100)}% of the margin is lost, the desk closes you out before you can owe anything.`,
          `Left alone, it settles at the closing price in ${plural(Math.ceil(days), "day")}.`,
        ];
      }
      const lean = Math.abs(quote.delta) * size;
      return [
        `Delta: if ${symbol} ${quote.delta >= 0 ? "rises" : "falls"} by ${money(move)}, you gain about ${chips(lean * move)}. This contract follows ${share(Math.abs(quote.delta))} of the move.`,
        `Gamma: after that move it follows ${share(Math.min(1, Math.abs(quote.delta) + quote.gamma * move))}, so gains speed up as you turn out right.`,
        `Theta: a quiet day costs you about ${chips(Math.min(cost, Math.abs(quote.theta) * size))} as time runs out.`,
        `Volatility: ${symbol} swings about ${(100 * market.quote(symbol).annualVol / Math.sqrt(market.rules.daysPerYear)).toFixed(1)}% on an ordinary day. ${share(quote.chanceItm)} chance it ends past the strike.`,
      ];
    }

    const holdings = new Map();
    function paintBook() {
      bookTabs.fill([["positions", `Positions${desk.positions.length ? ` (${desk.positions.length})` : ""}`], ["blotter", "Trades"]]);
      positionsHost.hidden = view.tab !== "positions";
      logHost.hidden = view.tab !== "blotter";
      holdings.clear();
      positionsHost.replaceChildren(...desk.positions.map((position, i) => {
        const { contract, qty, cost } = position;
        const worth = el("span", { className: "holding__worth" });
        const left = el("span", { className: "dim" });
        holdings.set(position, { worth, left });
        return el("div", { className: "holding" }, [
          el("button", { type: "button", className: "holding__name", onclick: () => lookAt(position) }, [
            el("strong", { textContent: contractLabel(contract) }),
            el("span", { className: "dim", textContent: `${plural(qty, "contract")} for ${fmtChips(cost)}` }),
          ]),
          el("div", { className: "holding__now" }, [worth, left]),
          el("button", { type: "button", className: "btn", onclick: () => closePosition(position) }, ["Close", i === 0 ? el("kbd", { textContent: "C" }) : null]),
        ]);
      }));
      if (!desk.positions.length) positionsHost.replaceChildren(el("p", { className: "dim", textContent: "Nothing open. Positions you open stay yours if you leave the floor, and the market waits for you." }));
      logHost.replaceChildren(...(desk.blotter.length ? desk.blotter.map(({ at, kind, label, qty, price, chips, pnl }) => el("div", { className: "blotter__row" }, [
        el("span", { className: "dim", textContent: `Day ${at.day}, ${at.time}` }),
        el("span", { textContent: `${kind === "open" ? "Opened" : kind} ${qty.toLocaleString("en-US")} x ${label} at ${money(price)}` }),
        el("strong", { className: pnl == null ? "" : pnl > 0 ? "success" : pnl < 0 ? "error" : "", textContent: pnl == null ? fmtChips(-chips) : signedChips(pnl) }),
      ])) : [el("p", { className: "dim", textContent: "Your trades are listed here." })]));
      sittingLine.textContent = desk.sitting.trades ? `This visit ${signedChips(desk.sitting.net)}` : "";
    }

    function paint() {
      const { time, day } = market.clock();
      clock.textContent = `Day ${day}, ${time}`;
      const quote = market.quote(desk.symbol);
      const pct = market.dayChange(desk.symbol);
      symbolLine.textContent = desk.symbol;
      nameLine.textContent = quote.name;
      priceLine.textContent = money(quote.spot);
      priceLine.classList.toggle("is-up", quote.spot > quote.prevSpot);
      priceLine.classList.toggle("is-down", quote.spot < quote.prevSpot);
      changeLine.textContent = `${formatPerf(pct)} today`;
      changeLine.classList.toggle("is-down", pct < 0);
      watch.paint();
      paintStrikes();
      paintOrder();
      paintSpeed();
      chart.draw();
      for (const [position, { worth, left }] of holdings) {
        const { payout, pnl, ticksLeft } = desk.mark(position);
        worth.textContent = `${fmtChips(payout)} (${signedChips(pnl)})`;
        worth.className = `holding__worth ${pnl > 0 ? "success" : pnl < 0 ? "error" : ""}`;
        const days = ticksLeft / market.rules.ticksPerDay;
        left.textContent = days < 1 ? `Ends in ${Math.ceil((ticksLeft * 5) / 60)} h` : `${days.toFixed(1)} days left`;
      }
    }

    paintTray();
    paintTicket();
    paintBook();
    paintSpeed();
    paint();
    root.update = () => { if (limits().minBet > view.stake || ctx.session.wallet.balance < view.stake) paintTray(); };
    root.dispose = () => { ticker.stop(); clearTimeout(quiet); stopKeys(); chart.dispose(); };
    return root;
  }

  return { "trading-desk": renderTradingDesk };
}
