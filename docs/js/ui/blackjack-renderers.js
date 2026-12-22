import { Action, BlackjackGame, defaultConfig } from "../blackjack/game.js";
import { ACTIVITIES, fmtChips } from "../core.js";
import { pickQuip } from "../dealers.js";

import { effectiveTableStakes, formatStakeRange } from "../stakes.js";
import { resolveActivityMin } from "../salon-exclusives.js";

export function buildBlackjackRenderers(ctx) {
  const { el, statusBanner, showStatus, menu, dealerPanel, videoMachine, cardRow, machineLog, pushView, popView, goBack, popToView, render, persist, recordActivityVisitOnce, recordActivityResult } = ctx;
  const runtime = ctx.runtime;

  function renderTable(snapshot) {
    const container = el("div", { className: "felt-table bj-table-layout" });

    if (snapshot.dealer) {
      const d = snapshot.dealer;
      const dealerRow = el("div", { className: "bj-dealer-row" }, [
        el("span", { className: "bj-role-label", textContent: runtime.activeTableDealer?.name ?? "Dealer" }),
        cardRow(d.cards, { rowId: "bj-dealer" }),
        el("span", { className: "bj-hand-value", textContent: `(${d.value})` }),
      ]);
      container.appendChild(dealerRow);
    }

    const seatsEl = el("div", { className: "bj-seats" });
    for (const row of snapshot.rows) {
      const badges = [];
      if (row.surrendered) badges.push(el("span", { className: "bj-seat-badge bj-seat-badge--surrender", textContent: "SURR" }));
      else if (row.bust) badges.push(el("span", { className: "bj-seat-badge bj-seat-badge--bust", textContent: "BUST" }));
      else if (row.blackjack) badges.push(el("span", { className: "bj-seat-badge bj-seat-badge--bj", textContent: "BJ" }));

      const seatEl = el("div", { className: row.highlight ? "bj-seat bj-seat--active" : "bj-seat" }, [
        el("div", { className: "bj-seat-info" }, [
          el("div", { className: "bj-seat-name", textContent: `Seat ${row.seat} ${row.label}` }),
          el("div", {
            className: "bj-seat-meta",
            textContent: `${fmtChips(row.bankroll)} · bet ${fmtChips(row.bet)}`,
          }),
        ]),
        cardRow(row.cards, { rowId: `bj-seat-${row.seat}-${row.label}` }),
        el("span", { className: "bj-hand-value", textContent: `(${row.value})` }),
        ...badges,
      ]);
      seatsEl.appendChild(seatEl);
    }
    container.appendChild(seatsEl);
    return container;
  }

  function renderBlackjackMenu() {
    const act = ACTIVITIES.blackjack;
    if (ctx.session.wallet.balance < act.minBet) {
      return videoMachine("blackjack", {
        title: "BLACKJACK",
        screenChildren: [
          el("p", { className: "error", textContent: `You need at least ${act.minBet} chips to sit down.` }),
        ],
        controls: el("div", { className: "action-bar" }, [
          el("button", { className: "btn", textContent: "Back", onclick: () => { popView(); render(); } }),
        ]),
      });
    }
    recordActivityVisitOnce("blackjack");
    persist();
    const tier = runtime.stakeTier;
    const activityMin = resolveActivityMin(runtime, act.minBet);
    const tableStakes = tier
      ? effectiveTableStakes(tier, ctx.session.wallet.balance, activityMin)
      : { minBet: activityMin, maxBet: ctx.session.wallet.balance };
    return videoMachine("blackjack", {
      title: "BLACKJACK",
      screenChildren: [
        statusBanner(),
        dealerPanel("blackjack"),
        tier ? el("p", { className: "dim", textContent: `${tier.name}: ${formatStakeRange(tableStakes.minBet, tableStakes.maxBet, { noCap: tier.maxBet == null })}` }) : null,
        el("p", { className: "machine-screen-label", textContent: "Select table" }),
        menu(["Quick hand (solo, table minimums)", "Custom table setup"], null, (choice) => {
          if (choice === 0) { goBack(); return; }
          if (choice === 1) {
            startBlackjack(defaultConfig(ctx.session.wallet.balance));
          } else {
            pushView("blackjack-custom");
          }
        }, { showCasinoBanner: false }),
      ],
    });
  }

  function renderBlackjackCustom() {
    const tier = runtime.stakeTier;
    const tableStakes = tier ? effectiveTableStakes(tier, ctx.session.wallet.balance, 10) : { minBet: 10, maxBet: Math.min(100, ctx.session.wallet.balance) };
    const modeSelect = el("select", {}, [
      el("option", { value: "solo", textContent: "Solo" }),
      el("option", { value: "bots", textContent: "Table with bots" }),
    ]);
    const minBet = el("input", { type: "number", value: String(tableStakes.minBet), min: "1" });
    const maxBet = el("input", { type: "number", value: String(tableStakes.maxBet), min: "1" });
    const decks = el("input", { type: "number", value: "6", min: "1", max: "8" });
    const bots = el("input", { type: "number", value: "2", min: "1", max: "6" });
    const seat = el("input", { type: "number", value: "2", min: "1", max: "7" });
    const dealerRule = el("select", {}, [
      el("option", { value: "h17", textContent: "H17 (dealer hits soft 17)" }),
      el("option", { value: "s17", textContent: "S17 (dealer stands on soft 17)" }),
    ]);

    const botsRow = el("div", { className: "form-row" }, [el("label", { textContent: "Simulated players (1-6)" }), bots]);
    const seatRow = el("div", { className: "form-row" }, [el("label", { textContent: "Your seat" }), seat]);

    function toggleBotFields() {
      const show = modeSelect.value === "bots";
      botsRow.style.display = show ? "" : "none";
      seatRow.style.display = show ? "" : "none";
    }
    modeSelect.onchange = toggleBotFields;
    toggleBotFields();

    return videoMachine("blackjack", {
      title: "TABLE SETUP",
      screenChildren: [
        el("p", { className: "machine-screen-label", textContent: "Custom blackjack table" }),
        el("div", { className: "form-row" }, [el("label", { textContent: "Mode" }), modeSelect]),
        el("div", { className: "form-row" }, [el("label", { textContent: "Minimum bet" }), minBet]),
        el("div", { className: "form-row" }, [el("label", { textContent: "Maximum bet" }), maxBet]),
        el("div", { className: "form-row" }, [el("label", { textContent: "Decks in shoe (1-8)" }), decks]),
        botsRow,
        seatRow,
        el("div", { className: "form-row" }, [el("label", { textContent: "Dealer rule" }), dealerRule]),
      ],
      controls: el("div", { className: "action-bar" }, [
        el("button", {
          className: "btn primary",
          textContent: "Sit down",
          onclick: () => {
            const balance = ctx.session.wallet.balance;
            const cfg = {
              startingBankroll: balance,
              minBet: parseInt(minBet.value, 10),
              maxBet: parseInt(maxBet.value, 10),
              numDecks: parseInt(decks.value, 10),
              dealerHitsSoft17: dealerRule.value === "h17",
              numBots: modeSelect.value === "bots" ? parseInt(bots.value, 10) : 0,
              humanSeat: modeSelect.value === "bots" ? parseInt(seat.value, 10) : 1,
            };
            if (cfg.minBet <= 0 || cfg.maxBet < cfg.minBet) { alert("Invalid bet limits."); return; }
            startBlackjack(cfg);
          },
        }),
        el("button", { className: "btn", textContent: "Back", onclick: () => goBack() }),
      ]),
    });
  }

  function startBlackjack(config) {
    const chipsBefore = ctx.session.wallet.balance;
    config.startingBankroll = chipsBefore;
    config.maxBet = Math.min(config.maxBet, chipsBefore);
    runtime.blackjackSessionNet = 0;

    runtime.blackjackGame = new BlackjackGame(
      {
        startingBankroll: config.startingBankroll,
        minBet: config.minBet ?? 10,
        maxBet: config.maxBet ?? Math.min(100, chipsBefore),
        numDecks: config.numDecks ?? 6,
        dealerHitsSoft17: config.dealerHitsSoft17 ?? true,
        numBots: config.numBots ?? 0,
        humanSeat: config.humanSeat ?? 1,
      },
      (newBalance) => {
        ctx.session.wallet.syncBalance(newBalance, "blackjack", "Table balance sync");
        persist();
      }
    );
    runtime.blackjackGame.beginRound();
    if (runtime.activeTableDealer) {
      runtime.blackjackGame.messages.push({
        type: "dim",
        text: `${runtime.activeTableDealer.name}: "${pickQuip(runtime.activeTableDealer, "deal")}"`,
      });
    }
    pushView("blackjack-play");
  }

  function renderBlackjackPlay() {
    if (!runtime.blackjackGame) return el("div", { className: "panel" }, [
      el("p", { className: "error", textContent: "No active blackjack game." }),
      el("div", { className: "action-bar" }, [
        el("button", { className: "btn", textContent: "Back to Blackjack", onclick: () => { popView(); render(); } }),
      ]),
    ]);

    const game = runtime.blackjackGame;
    const reveal = game.phase === "settlement" || game.phase === "complete" || game.dealer.holeRevealed;
    const highlight = game.pendingAction?.player?.seat ?? game.human()?.seat;
    const snapshot = game.getTableSnapshot(reveal, highlight);
    const tableEl = renderTable(snapshot);
    const actionBar = el("div", { className: "action-bar" });

    if (game.phase === "betting" && game.pendingBet) {
      const betInput = el("input", {
        type: "number",
        min: String(game.config.minBet),
        max: String(Math.min(game.config.maxBet, game.human().bankroll)),
        value: String(game.config.minBet),
      });
      actionBar.appendChild(el("div", { className: "form-row" }, [
        el("label", { textContent: `Place bet ($${game.config.minBet}-$${game.config.maxBet}, 0 to leave)` }),
        betInput,
      ]));
      actionBar.appendChild(el("button", {
        className: "btn primary",
        textContent: "Deal",
        onclick: () => {
          const amount = parseInt(betInput.value, 10);
          if (amount === 0) {
            finishBlackjack(true);
            return;
          }
          if (!game.placeHumanBet(amount)) {
            showStatus(`Enter a bet between ${game.config.minBet} and ${Math.min(game.config.maxBet, game.human().bankroll)}.`, "error");
            return;
          }
          if (game.roundOverEarly) {
            finishBlackjack(true);
            return;
          }
          render();
        },
      }));
      actionBar.appendChild(el("button", {
        className: "btn",
        textContent: "Leave table",
        onclick: () => finishBlackjack(true),
      }));
    }

    if (game.pendingInsurance) {
      actionBar.appendChild(el("button", {
        className: "btn primary", textContent: "Take insurance",
        onclick: () => { game.takeInsurance(true); render(); },
      }));
      actionBar.appendChild(el("button", {
        className: "btn", textContent: "Decline",
        onclick: () => { game.takeInsurance(false); render(); },
      }));
    }

    if (game.pendingAction) {
      const legal = game.getCurrentLegalActions();
      const shortcuts = [
        [Action.HIT, "Hit (H)"], [Action.STAND, "Stand (S)"], [Action.DOUBLE, "Double (D)"],
        [Action.SPLIT, "Split (P)"], [Action.SURRENDER, "Surrender (U)"],
      ];
      for (const [act, label] of shortcuts) {
        if (legal.has(act)) {
          actionBar.appendChild(el("button", {
            className: "btn primary",
            textContent: label,
            onclick: () => { game.playerAction(act); render(); },
          }));
        }
      }
    }

    if (game.phase === "complete" && !game.roundOverEarly) {
      if (game.canPlayAnother()) {
        actionBar.appendChild(el("button", {
          className: "btn primary",
          textContent: "Play another hand",
          onclick: () => {
            runtime.blackjackSessionNet += game.humanNet;
            game.beginRound();
            render();
          },
        }));
      }
      actionBar.appendChild(el("button", {
        className: "btn",
        textContent: "Leave table",
        onclick: () => finishBlackjack(),
      }));
    }

    if (game.roundOverEarly && game.phase === "complete") {
      actionBar.appendChild(el("button", {
        className: "btn",
        textContent: "Leave table",
        onclick: () => finishBlackjack(),
      }));
    }

    return videoMachine("blackjack", {
      title: runtime.activeTableDealer ? runtime.activeTableDealer.name.toUpperCase() : "BLACKJACK",
      screenChildren: [
        runtime.activeTableDealer
          ? el("p", { className: "machine-status", textContent: runtime.activeTableDealer.tagline })
          : null,
        el("p", { className: "machine-status", textContent: game.statusLine() }),
        tableEl,
        machineLog(game.messages),
        game.phase === "complete" && !game.roundOverEarly
          ? machineLog(game.resultLines.map((line) => ({
            text: line,
            type: line.includes("+") ? "success" : line.includes("-") ? "error" : "",
          })), { max: 8 })
          : null,
      ],
      controls: actionBar,
      footerExtra: el("span", {
        className: "machine-led",
        textContent: game.phase === "betting" ? "PLACE BET" : game.phase.toUpperCase(),
      }),
    });
  }

  function finishBlackjack(silent = false) {
    if (runtime.blackjackGame) {
      if (runtime.blackjackGame.phase === "complete" && !runtime.blackjackGame.roundOverEarly) {
        runtime.blackjackSessionNet += runtime.blackjackGame.humanNet;
      }
      recordActivityResult("blackjack", runtime.blackjackSessionNet);
      persist();
      if (!silent) {
        showStatus(`Leaving table. Session net: ${runtime.blackjackSessionNet >= 0 ? "+" : ""}${runtime.blackjackSessionNet.toLocaleString()} chips`);
      }
      runtime.blackjackGame = null;
      runtime.blackjackSessionNet = 0;
    }
    popToView("floor");
    render();
  }

  return {
    "blackjack-menu": renderBlackjackMenu,
    "blackjack-custom": renderBlackjackCustom,
    "blackjack-play": renderBlackjackPlay,
    startBlackjack,
    finishBlackjack,
  };
}
