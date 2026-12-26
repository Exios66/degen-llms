/** Texas Hold'em: choosing a game and a buy-in, and sitting down at the table. */
import { teardownHostedView } from "../activity-teardown.js";
import { fmtChips } from "../core.js";
import { takeToTable } from "../holdem/bankroll.js";
import { HoldemTable } from "../holdem/game.js";
import { holdemGames, leastToSit, suggestedGame } from "../holdem/stakes.js";
import { sfx } from "../sound.js";
import { standing } from "./card-table.js";
import { buyInPicker, openRankings } from "./holdem-parts.js";
import { buildHoldemTable } from "./holdem-table.js";
import { blinds } from "./stakes-ui.js";
import { dealerSpot, liveScreen, oddsButton } from "./table-kit.js";
import { brokeNote, tableMinimum } from "./wheel-dice-kit.js";

export function buildHoldemRenderers(ctx) {
  const { el, runtime, pushView, goBack, popToView, persist, showStatus } = ctx;

  function sitDown(game, buyIn, { others, seconds }) {
    const row = takeToTable(ctx.session, buyIn, `Hold'em buy-in, ${fmtChips(buyIn)}`);
    if (!row) { showStatus("You do not have the chips for that buy-in.", "error"); return; }
    const table = HoldemTable.quickTable(buyIn, others, [game.smallBlind, game.bigBlind]);
    runtime.holdem = { table, buyIn, rows: [row], sessionNet: 0, hands: 1, history: [], seconds };
    table.startHand();
    ctx.session.holdemEscrow = table.human.stack;
    sfx("chips");
    persist();
    pushView("holdem-play");
  }

  /** Settle whatever is on the table and record the sitting. */
  const abandon = () => teardownHostedView(ctx, "holdem-play");

  function finishHoldem() {
    const sitting = runtime.holdem;
    if (!sitting) { popToView("floor"); return; }
    abandon();
    popToView("floor");
    persist();
    const { stack } = sitting.table.human;
    const net = stack - sitting.buyIn;
    showStatus(`You leave the table with ${fmtChips(stack)}, ${standing(net)}.`, net < 0 ? "error" : "success");
  }

  const backRow = (extra = "") => el("button", { type: "button", className: `menu-btn back ${extra}`.trim(), onclick: () => goBack() }, [el("span", { className: "num", textContent: "0" }), "Back"]);

  function renderMenu() {
    const { balance } = ctx.session.wallet;
    const least = tableMinimum(ctx, "holdem", runtime.stakeTier);
    const games = holdemGames(runtime.stakeTier?.id ?? null, balance, least);
    const open = games.filter((game) => game.min != null);
    const shut = games.find((game) => game.min == null);
    const head = [el("h1", { textContent: "Texas Hold'em" }), ctx.statusBanner(), ctx.chipLine(), dealerSpot(ctx, "holdem")];
    if (!open.length) {
      return el("div", { className: "panel card-menu" }, [...head, brokeNote(ctx, leastToSit(games[0].bigBlind, least)), el("div", { className: "action-bar" }, [backRow("card-menu__back")])]);
    }
    ctx.recordActivityVisitOnce("holdem");
    persist();
    const setup = (runtime.holdemSetup ??= { others: 4, seconds: 0 });
    let game = open.find((g) => g.bigBlind === setup.bigBlind) ?? suggestedGame(games, balance);
    let picker = null;
    const seat = el("div");

    const pick = (label, options, chosen, choose) => {
      const row = el("div", { className: `segments${options.length > 5 ? " segments--grid" : ""}`, role: "radiogroup", "aria-label": label });
      const draw = () => row.replaceChildren(...options.map(({ value, text, needs = null }) => el("button", {
        type: "button", role: "radio", "aria-checked": String(value === chosen()), textContent: text, disabled: needs != null,
        ...(needs == null ? {} : { title: `Needs ${fmtChips(needs)}`, "aria-label": `${text}, needs ${fmtChips(needs)}` }),
        onclick: () => { choose(value); draw(); row.querySelector('[aria-checked="true"]').focus(); },
      })));
      draw();
      return el("div", { className: "setup-row" }, [el("span", { textContent: label }), row]);
    };
    const showPicker = () => {
      picker = buyInPicker({ min: game.min, max: game.max, value: game.usual, bigBlind: game.bigBlind });
      seat.replaceChildren(picker.node);
    };
    showPicker();

    return el("div", { className: "panel card-menu" }, [
      ...head,
      el("p", { className: "card-menu__limits", textContent: "No limit, against the other guests. The house takes nothing from the pot." }),
      el("div", { className: "card-menu__more" }, [
        oddsButton("holdem"), el("button", { type: "button", className: "odds-note", textContent: "Hand rankings", onclick: openRankings }),
      ]),
      pick("Blinds", games.map((g) => ({ value: g.bigBlind, text: blinds(g), needs: g.min == null ? leastToSit(g.bigBlind, least) : null })), () => game.bigBlind, (value) => {
        game = games.find((g) => g.bigBlind === value);
        setup.bigBlind = value;
        showPicker();
      }),
      shut ? el("p", { className: "dim card-menu__shut", textContent: `${blinds(shut)} opens at ${fmtChips(leastToSit(shut.bigBlind, least))}. You have ${fmtChips(balance)}.` }) : null,
      el("div", { className: "setup-row" }, [el("span", { textContent: "Chips to bring" }), seat]),
      pick("Other players", [1, 2, 3, 4].map((n) => ({ value: n, text: String(n) })), () => setup.others, (n) => { setup.others = n; }),
      pick("Time to act", [{ value: 0, text: "No limit" }, { value: 30, text: "30 sec" }, { value: 15, text: "15 sec" }], () => setup.seconds, (n) => { setup.seconds = n; }),
      el("div", { className: "action-bar" }, [
        backRow("card-menu__back"),
        el("button", { type: "button", className: "btn primary big", "data-first-focus": "", textContent: "Sit down", onclick: () => sitDown(game, picker.value, setup) }),
      ]),
    ]);
  }

  return {
    "holdem-menu": renderMenu,
    // Someone who lands here without a table, by a link or the Back button, picks one first.
    "holdem-play": () => (runtime.holdem
      ? liveScreen(runtime, "holdem", () => buildHoldemTable(ctx, { leave: finishHoldem, abandon }))
      : renderMenu()),
    finishHoldem,
  };
}
