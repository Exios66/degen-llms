/** Blackjack: choosing a table, setting one up, and sitting down at it. */
import { teardownHostedView } from "../activity-teardown.js";
import { ACTIVITIES, fmtChips } from "../core.js";
import { BlackjackGame, MAX_BOTS, defaultConfig, normalizeConfig } from "../blackjack/game.js";
import { isSalonVenue, resolveActivityMin } from "../salon-exclusives.js";
import { buildBlackjackTable } from "./blackjack-table.js";
import { dealerSpot, liveScreen, oddsButton } from "./table-kit.js";
import { brokeNote, limitsText } from "./wheel-dice-kit.js";

const SALON_DECKS = 8;

export function buildBlackjackRenderers(ctx) {
  const { el, runtime, pushView, goBack, popToView, render, persist, showStatus } = ctx;

  /** The house table for this room, this stake tier and the chips in hand. */
  function houseRules() {
    const { balance } = ctx.session.wallet;
    const config = defaultConfig(balance, runtime.stakeTier, resolveActivityMin(runtime, ACTIVITIES.blackjack.minBet));
    return isSalonVenue(runtime) ? { ...config, numDecks: SALON_DECKS } : config;
  }

  function startBlackjack(config) {
    runtime.blackjackGame = new BlackjackGame(config);
    pushView("blackjack-play");
  }

  /** Settle whatever is on the table and record the sitting. */
  const abandon = () => teardownHostedView(ctx, "blackjack-play");

  function finishBlackjack() {
    const game = runtime.blackjackGame;
    const live = game && !["idle", "betting", "complete"].includes(game.phase);
    abandon();
    popToView("floor");
    persist();
    if (!live) { render(); return; }
    const net = game.humanNet;
    showStatus(`You stood on your hand. ${net > 0 ? `You win ${fmtChips(net)}.` : net < 0 ? `You lose ${fmtChips(-net)}.` : "Your bet comes back."}`, net < 0 ? "error" : "success");
  }

  const backRow = () => el("li", {}, [el("button", { type: "button", className: "menu-btn back", onclick: () => goBack() }, [el("span", { className: "num", textContent: "0)" }), "Back"])]);

  function renderMenu() {
    const rules = houseRules();
    const broke = ctx.session.wallet.balance < rules.minBet;
    if (!broke) {
      ctx.recordActivityVisitOnce("blackjack");
      persist();
    }
    const choice = (n, title, text, onclick) => el("li", {}, [
      el("button", { type: "button", className: "menu-btn card-menu__choice", disabled: broke, onclick }, [
        el("span", { className: "num", textContent: `${n})` }), el("strong", { textContent: title }), el("span", { className: "dim", textContent: text }),
      ]),
    ]);
    return el("div", { className: "panel card-menu" }, [
      el("h1", { textContent: "Blackjack" }),
      ctx.statusBanner(), ctx.chipLine(), dealerSpot(ctx, "blackjack"),
      el("p", { className: "card-menu__limits", textContent: `${limitsText(rules.minBet)}. Blackjack pays 3 to 2.` }),
      el("ul", { className: "menu-list" }, [
        choice(1, "Quick hand", `Just you and the dealer, ${rules.numDecks} decks`, () => startBlackjack(rules)),
        choice(2, "Set up a table", "Choose the decks, the rules, who else plays and where you sit", () => pushView("blackjack-custom")),
        backRow(),
      ]),
      broke ? brokeNote(ctx, rules.minBet) : null,
      oddsButton("blackjack", { decks: rules.numDecks }),
    ]);
  }

  function renderCustom() {
    const rules = houseRules();
    const chosen = (runtime.blackjackSetup ??= { numDecks: rules.numDecks, dealerHitsSoft17: true, numBots: 2, humanSeat: 2 });
    const picker = el("div", { className: "seat-picker" });
    const note = el("p", { className: "dim" });

    /** One row of choices, a radio group in all but looks. */
    const pick = (label, key, options) => {
      const row = el("div", { className: "segments", role: "radiogroup", "aria-label": label });
      const draw = () => row.replaceChildren(...options.map(([value, text]) => el("button", {
        type: "button", role: "radio", "aria-checked": String(chosen[key] === value), textContent: text,
        onclick: () => { chosen[key] = value; draw(); drawSeats(); row.querySelector('[aria-checked="true"]').focus(); },
      })));
      draw();
      return el("div", { className: "setup-row" }, [el("span", { textContent: label }), row]);
    };

    function drawSeats() {
      chosen.humanSeat = Math.min(chosen.humanSeat, chosen.numBots + 1);
      const seats = chosen.numBots + 1;
      picker.replaceChildren(...Array.from({ length: seats }, (_, i) => {
        const seat = i + 1;
        const lift = ((seat - (seats + 1) / 2) / Math.max(1, (seats + 1) / 2)) ** 2;
        return el("button", {
          type: "button", role: "radio", "aria-checked": String(seat === chosen.humanSeat), "aria-label": `Seat ${seat}`, style: `--lift:${lift}`,
          textContent: seat === chosen.humanSeat ? "You" : String(seat), onclick: () => { chosen.humanSeat = seat; drawSeats(); picker.children[i].focus(); },
        });
      }));
      note.textContent = seats === 1 ? "You have the table to yourself."
        : chosen.humanSeat === 1 ? "First seat acts first." : chosen.humanSeat === seats ? "Last seat acts last, just before the dealer." : "Seats act from left to right.";
    }
    picker.setAttribute("role", "radiogroup");
    picker.setAttribute("aria-label", "Your seat");
    drawSeats();

    return el("div", { className: "panel card-menu" }, [
      el("h1", { textContent: "Set up a table" }),
      ctx.statusBanner(), ctx.chipLine(),
      el("p", { className: "card-menu__limits", textContent: `${limitsText(rules.minBet)}. Blackjack pays 3 to 2.` }),
      pick("Decks in the shoe", "numDecks", [1, 2, 4, 6, 8].map((n) => [n, String(n)])),
      pick("Dealer on soft 17", "dealerHitsSoft17", [[true, "Hits"], [false, "Stands"]]),
      pick("Other players", "numBots", Array.from({ length: MAX_BOTS + 1 }, (_, n) => [n, n ? String(n) : "None"])),
      el("div", { className: "setup-row" }, [el("span", { textContent: "Your seat" }), picker]),
      note,
      el("div", { className: "action-bar" }, [
        el("button", { type: "button", className: "menu-btn back card-menu__back", onclick: () => goBack() }, [el("span", { className: "num", textContent: "0)" }), "Back"]),
        el("button", { type: "button", className: "btn primary big", textContent: "Take your seat", disabled: ctx.session.wallet.balance < rules.minBet, onclick: () => startBlackjack(normalizeConfig({ ...rules, ...chosen })) }),
      ]),
    ]);
  }

  return {
    "blackjack-menu": renderMenu,
    "blackjack-custom": renderCustom,
    // Someone who lands here without a table, by a link or the Back button, picks one first.
    "blackjack-play": () => (runtime.blackjackGame
      ? liveScreen(runtime, "blackjack", () => buildBlackjackTable(ctx, { leave: finishBlackjack, abandon }))
      : renderMenu()),
    startBlackjack,
    finishBlackjack,
  };
}
