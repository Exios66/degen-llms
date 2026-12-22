import { fmtChips, signedChips } from "../core.js";

import { BettingAction, HoldemTable } from "../holdem/game.js";
import { HAND_CLASS_NAMES } from "../holdem/hand_eval.js";

import { effectiveTableStakes } from "../stakes.js";
import { resolveActivityMin } from "../salon-exclusives.js";

export function buildHoldemRenderers(ctx) {
  const { el, showStatus, dealerPanel, videoMachine, cardRow, machineLog, pushView, popView, goBack, popToView, render, persist, recordActivityVisitOnce, recordActivityResult } = ctx;
  const runtime = ctx.runtime;

  function renderHoldemTable(table) {
    const felt = el("div", { className: "felt-table holdem-table-layout" });
    felt.appendChild(el("div", { className: "holdem-pot", textContent: `Pot ${fmtChips(table.pot)}` }));
    felt.appendChild(el("div", { className: "holdem-street", textContent: table.street }));

    const boardCards = [];
    for (let i = 0; i < 5; i++) boardCards.push(table.community[i] ?? null);
    felt.appendChild(cardRow(boardCards, { slots: 5, rowId: "holdem-board" }));

    const playersEl = el("div", { className: "holdem-players" });
    for (const p of table.players) {
      const isActive = !table.handOver && table.players[table.actionIndex] === p;
      const holeCards = p.isHuman || table.handOver
        ? p.hole
        : p.hole.map(() => null);
      const seat = el("div", {
        className: [
          "holdem-seat",
          p.isHuman ? "holdem-seat--you" : "",
          p.folded ? "holdem-seat--folded" : "",
          isActive ? "holdem-seat--active" : "",
        ].filter(Boolean).join(" "),
      }, [
        el("div", { className: "holdem-seat-name", textContent: p.name }),
        el("div", { className: "holdem-seat-stack", textContent: `${fmtChips(p.stack)}${p.folded ? " · folded" : ""}${p.allIn ? " · all-in" : ""}` }),
        el("div", { className: "holdem-hole-cards" }, [
          cardRow(holeCards, {
            hiddenMask: (_, c) => !c,
            rowId: `holdem-hole-${p.name}`,
          }),
        ]),
      ]);
      playersEl.appendChild(seat);
    }
    felt.appendChild(playersEl);
    return felt;
  }

  function renderHoldemMenu() {
    const act = ACTIVITIES.holdem;
    if (ctx.session.wallet.balance < act.minBet) {
      return videoMachine("holdem", {
        title: "TEXAS HOLD'EM",
        screenChildren: [
          el("p", { className: "error", textContent: `You need at least ${act.minBet} chips to sit down.` }),
        ],
        controls: el("div", { className: "action-bar" }, [
          el("button", { className: "btn", textContent: "Back", onclick: () => goBack() }),
        ]),
      });
    }
    recordActivityVisitOnce("holdem");
    persist();
    const tier = runtime.stakeTier;
    const activityMin = resolveActivityMin(runtime, act.minBet);
    const buyInStakes = tier
      ? effectiveTableStakes(tier, ctx.session.wallet.balance, activityMin)
      : { minBet: activityMin, maxBet: ctx.session.wallet.balance };
    const buyInInput = el("input", {
      type: "number",
      min: String(buyInStakes.minBet),
      max: String(buyInStakes.maxBet),
      value: String(Math.min(200, buyInStakes.maxBet)),
    });
    const ranksEl = el("div", {
      className: "holdem-rank-ref dim",
      textContent: HAND_CLASS_NAMES.map((n, i) => `${i}: ${n}`).join(" · "),
    });
    return videoMachine("holdem", {
      title: "TEXAS HOLD'EM",
      screenChildren: [
        dealerPanel("holdem"),
        el("p", {
          className: "dim",
          textContent: "No-limit Hold'em · 5-handed (you + 4 bots) · Preflop → Flop → Turn → River. Buy-in stays on the table across hands.",
        }),
        el("p", { className: "machine-screen-label", textContent: "Hand rankings" }),
        ranksEl,
        el("div", { className: "form-row" }, [
          el("label", { textContent: `Buy-in (${buyInStakes.minBet}–${buyInStakes.maxBet})` }),
          buyInInput,
        ]),
      ],
      controls: el("div", { className: "action-bar" }, [
        el("button", {
          className: "btn primary",
          textContent: "Sit down",
          onclick: () => {
            const buyIn = parseInt(buyInInput.value, 10);
            if (buyIn < buyInStakes.minBet) { alert(`Minimum buy-in is ${buyInStakes.minBet}.`); return; }
            if (buyIn > buyInStakes.maxBet) { alert(`Maximum buy-in is ${buyInStakes.maxBet}.`); return; }
            if (!ctx.session.wallet.debit(buyIn, "holdem", `Hold'em buy-in ${fmtChips(buyIn)}`)) {
              alert("Insufficient chips."); return;
            }
            ctx.session.holdemEscrow = buyIn;
            persist();
            runtime.holdem = {
              table: HoldemTable.quickTable(buyIn, 4),
              buyIn,
              sessionNet: 0,
              hands: 0,
              log: [],
            };
            runtime.holdem.table.startHand();
            processHoldemBots();
            pushView("holdem-play");
          },
        }),
        el("button", { className: "btn", textContent: "Back", onclick: () => goBack() }),
      ]),
    });
  }

  function processHoldemBots() {
    if (!runtime.holdem || runtime.holdem.table.handOver) return;
    const table = runtime.holdem.table;
    let guard = 0;
    while (!table.handOver && guard < 80) {
      guard += 1;
      const player = table.players[table.actionIndex];
      if (!player || player.folded || player.allIn) {
        table.actionIndex = (table.actionIndex + 1) % table.players.length;
        table._seekActor();
        continue;
      }
      if (player.isHuman) break;
      const decision = table.botAction(player);
      const msg = table.applyAction(player, decision.action, decision.raiseTo);
      runtime.holdem.log.push(msg);
    }
  }

  function renderHoldemPlay() {
    if (!runtime.holdem) return el("div", { className: "panel" }, [
      el("p", { className: "error", textContent: "No active Hold'em table." }),
      el("div", { className: "action-bar" }, [
        el("button", { className: "btn", textContent: "Back to Hold'em", onclick: () => { popView(); render(); } }),
      ]),
    ]);
    const table = runtime.holdem.table;
    // Mirror the felt stack into the save so a reload can return it.
    if (ctx.session.holdemEscrow !== table.human.stack) {
      ctx.session.holdemEscrow = table.human.stack;
      persist();
    }

    // Keep the action log in sync with engine street / bot messages.
    if (table.actionLog?.length) {
      runtime.holdem.log = [...table.actionLog];
    }
    const logLines = [...runtime.holdem.log];

    if (table.handOver) {
      if (table.showdownScores.length) {
        for (const { name, score } of table.showdownScores) {
          logLines.push({ text: `${name}: ${score.name}`, type: "" });
        }
      }
      if (table.lastMessage) logLines.push({ text: table.lastMessage, type: "success" });
    }

    const sessionDelta = table.human.stack - runtime.holdem.buyIn;
    const actionBar = el("div", { className: "action-bar holdem-action-bar" });

    if (table.handOver) {
      if (table.human.stack >= table.bigBlind) {
        actionBar.appendChild(el("button", {
          className: "btn primary",
          textContent: "Next hand",
          onclick: () => {
            runtime.holdem.hands += 1;
            runtime.holdem.log = [];
            table.startHand();
            processHoldemBots();
            render();
          },
        }));
      }
      actionBar.appendChild(el("button", {
        className: "btn",
        textContent: "Leave table",
        onclick: () => finishHoldem(),
      }));
    } else {
      const player = table.players[table.actionIndex];
      if (player?.isHuman) {
        const legal = table.legalActions(player);
        const toCall = Math.max(0, table.currentBet - player.betThisStreet);
        if (legal.has(BettingAction.CHECK)) {
          actionBar.appendChild(el("button", {
            className: "btn primary",
            textContent: "Check",
            onclick: () => {
              table.applyAction(player, BettingAction.CHECK);
              processHoldemBots();
              render();
            },
          }));
        }
        if (legal.has(BettingAction.CALL)) {
          actionBar.appendChild(el("button", {
            className: "btn primary",
            textContent: toCall >= player.stack ? `All-in ${fmtChips(player.stack)}` : `Call ${fmtChips(toCall)}`,
            onclick: () => {
              table.applyAction(player, BettingAction.CALL);
              processHoldemBots();
              render();
            },
          }));
        }
        if (legal.has(BettingAction.RAISE)) {
          const minTo = table.minRaiseTo(player);
          const maxTo = table.maxRaiseTo(player);
          const raiseWrap = el("div", { className: "holdem-raise-controls" });
          const raiseInput = el("input", {
            type: "number",
            className: "holdem-raise-input",
            min: String(minTo),
            max: String(maxTo),
            value: String(minTo),
            title: `Raise to between ${minTo} and ${maxTo}`,
          });
          raiseWrap.appendChild(el("label", {
            className: "holdem-raise-label",
            textContent: toCall > 0 ? "Raise to" : "Bet",
          }));
          raiseWrap.appendChild(raiseInput);
          raiseWrap.appendChild(el("button", {
            className: "btn primary",
            textContent: maxTo <= minTo ? `All-in ${fmtChips(maxTo)}` : (toCall > 0 ? "Raise" : "Bet"),
            onclick: () => {
              let raiseTo = parseInt(raiseInput.value, 10);
              if (!Number.isFinite(raiseTo)) raiseTo = minTo;
              if (raiseTo < minTo && raiseTo < maxTo) {
                alert(`Raise must be at least ${fmtChips(minTo)}, or go all-in for ${fmtChips(maxTo)}.`);
                return;
              }
              raiseTo = Math.min(Math.max(raiseTo, Math.min(minTo, maxTo)), maxTo);
              try {
                table.applyAction(player, BettingAction.RAISE, raiseTo);
              } catch (err) {
                alert(err.message || String(err));
                return;
              }
              processHoldemBots();
              render();
            },
          }));
          raiseWrap.appendChild(el("button", {
            className: "btn",
            textContent: "All-in",
            onclick: () => {
              try {
                table.applyAction(player, BettingAction.RAISE, maxTo);
              } catch (err) {
                alert(err.message || String(err));
                return;
              }
              processHoldemBots();
              render();
            },
          }));
          actionBar.appendChild(raiseWrap);
        }
        if (legal.has(BettingAction.FOLD)) {
          actionBar.appendChild(el("button", {
            className: "btn",
            textContent: "Fold",
            onclick: () => {
              table.applyAction(player, BettingAction.FOLD);
              processHoldemBots();
              render();
            },
          }));
        }
      } else {
        actionBar.appendChild(el("p", { className: "dim", textContent: "Bots acting…" }));
        queueMicrotask(() => {
          processHoldemBots();
          render();
        });
      }
      actionBar.appendChild(el("button", {
        className: "btn",
        textContent: "Leave table",
        onclick: () => {
          if (!confirm("Leave mid-hand? Chips already committed to the pot are forfeited.")) return;
          finishHoldem();
        },
      }));
    }

    return videoMachine("holdem", {
      title: "TEXAS HOLD'EM",
      screenChildren: [
        el("p", {
          className: "machine-status",
          textContent: `Stack ${fmtChips(table.human.stack)} · Buy-in ${fmtChips(runtime.holdem.buyIn)} · Session ${signedChips(sessionDelta)} · Blinds ${fmtChips(table.smallBlind)}/${fmtChips(table.bigBlind)} · ${table.players.length} players`,
        }),
        renderHoldemTable(table),
        machineLog(logLines, { max: 16 }),
      ],
      controls: actionBar,
      footerExtra: el("span", {
        className: "machine-led",
        textContent: `HAND ${runtime.holdem.hands + 1} · ${String(table.street).toUpperCase()}`,
      }),
    });
  }

  function finishHoldem(silent = false) {
    if (runtime.holdem) {
      const cash = runtime.holdem.table.human.stack;
      ctx.session.wallet.credit(cash, "holdem", "Cash out from Hold'em table");
      ctx.session.holdemEscrow = 0;
      runtime.holdem.sessionNet = cash - runtime.holdem.buyIn;
      recordActivityResult("holdem", runtime.holdem.sessionNet, runtime.holdem.hands);
      persist();
      if (!silent) {
        showStatus(`Left Hold'em table. Session net: ${signedChips(runtime.holdem.sessionNet)}`);
      }
      runtime.holdem = null;
    }
    popToView("floor");
    render();
  }

  return {
    "holdem-menu": renderHoldemMenu,
    "holdem-play": renderHoldemPlay,
    finishHoldem,
  };
}
