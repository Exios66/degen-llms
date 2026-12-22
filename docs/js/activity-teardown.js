/** Shared leave/settle cleanup for hosted casino screens (web terminal + RPG host). */
import { refundSportsbookOpen, refundSlips } from "./pendingRefunds.js";
import { takeDownAll } from "./craps.js";
import { settlePendingLottery } from "./lottery.js";
import { standUp } from "./ui/slot-play.js";

/**
 * Run activity-specific refunds and session stats before forcibly closing a hosted view.
 * @param {object} ctx — terminal or RPG host context
 * @param {string | null | undefined} viewName — current view stack entry
 * @param {{ clearSlotsSpinTimers?: () => void }} helpers
 */
export function teardownHostedView(ctx, viewName, helpers = {}) {
  if (!viewName || viewName.startsWith("__")) return;
  const baseView = viewName.startsWith("horse-racing") ? "horse-racing"
    : viewName.startsWith("dressage") ? "dressage"
      : viewName.startsWith("jumper") ? "jumper"
        : viewName.startsWith("sportsbook-") ? "sportsbook"
          : viewName;
  const { session, runtime, recordActivityResult, clearActivityVisit, persist } = ctx;
  const { clearSlotsSpinTimers } = helpers;

  switch (baseView) {
    case "slots-play": {
      clearSlotsSpinTimers?.();
      standUp(ctx);
      break;
    }
    case "sportsbook": {
      refundSportsbookOpen(session, runtime.sportsbook, "Sportsbook leave");
      clearActivityVisit?.("sportsbook");
      break;
    }
    case "craps": {
      leaveCrapsTable(ctx);
      break;
    }
    case "roulette": {
      // Chips on the layout are only taken when the wheel turns, and a spin is
      // paid before the ball moves, so there is nothing to refund here.
      const table = runtime.roulette;
      if (table.spins) recordActivityResult?.("roulette", table.sessionNet, table.spins);
      Object.assign(table, { sessionNet: 0, spins: 0, lastNumber: null, spinning: false, history: [], bets: {}, undo: [], lastBets: null, outcome: null });
      clearActivityVisit?.("roulette");
      break;
    }
    case "horse-racing": {
      if (runtime.horseRacing?.pending?.length) {
        refundSlips(session, "horse_racing", runtime.horseRacing.pending, "Racing leave — open tickets returned");
        runtime.horseRacing.pending = [];
      }
      if (runtime.horseRacing?.races > 0 || runtime.horseRacing?.sessionNet) {
        recordActivityResult?.("horse_racing", runtime.horseRacing.sessionNet, runtime.horseRacing.races || 1);
      }
      runtime.horseRacing.cachedResults = null;
      runtime.horseRacing.settleCompleted = false;
      clearActivityVisit?.("horse_racing");
      break;
    }
    case "blackjack-play": {
      // Leaving a hosted table mid-hand abandons the game object; settle the
      // recorded net once and drop it so the next encounter starts clean.
      const game = runtime.blackjackGame;
      if (game) {
        if (game.phase === "complete" && !game.roundOverEarly) {
          runtime.blackjackSessionNet += game.humanNet;
        }
        recordActivityResult?.("blackjack", runtime.blackjackSessionNet, 1);
        runtime.blackjackGame = null;
        runtime.blackjackSessionNet = 0;
      }
      clearActivityVisit?.("blackjack");
      break;
    }
    case "holdem-play": {
      // The table stack lives outside the wallet between hands, so a host close
      // must cash it out or the guest loses every chip still on the felt.
      const holdem = runtime.holdem;
      if (holdem?.table) {
        const cash = holdem.table.human.stack;
        if (cash > 0) {
          session.wallet.credit(cash, "holdem", "Hold'em leave — table stack returned");
        }
        holdem.sessionNet = cash - holdem.buyIn;
        recordActivityResult?.("holdem", holdem.sessionNet, holdem.hands ?? 0);
        runtime.holdem = null;
      }
      session.holdemEscrow = 0;
      clearActivityVisit?.("holdem");
      break;
    }
    case "dressage": {
      if (runtime.dressage?.pending?.length) {
        refundSlips(session, "dressage", runtime.dressage.pending, "Dressage leave — open tickets returned");
        runtime.dressage.pending = [];
      }
      if (runtime.dressage?.events > 0 || runtime.dressage?.sessionNet) {
        recordActivityResult?.("dressage", runtime.dressage.sessionNet, runtime.dressage.events || 1);
      }
      clearActivityVisit?.("dressage");
      break;
    }
    case "jumper": {
      if (runtime.jumper?.pending?.length) {
        refundSlips(session, "jumper", runtime.jumper.pending, "Jumper leave — open tickets returned");
        runtime.jumper.pending = [];
      }
      if (runtime.jumper?.events > 0 || runtime.jumper?.sessionNet) {
        recordActivityResult?.("jumper", runtime.jumper.sessionNet, runtime.jumper.events || 1);
      }
      clearActivityVisit?.("jumper");
      break;
    }
    case "trading-desk": {
      // Open positions are the player's and stay in the save; only the closed trades are booked.
      const sitting = runtime.tradingDesk?.endSitting();
      if (sitting?.trades) recordActivityResult?.("trading_desk", sitting.net, sitting.trades);
      if (runtime.tradingDesk) session.tradingDeskData = runtime.tradingDesk.toJSON();
      clearActivityVisit?.("trading_desk");
      break;
    }
    case "lottery": {
      const L = runtime.lottery;
      if (L) settlePendingLottery(session, L);
      if (L?.tickets > 0 || L?.sessionNet) {
        recordActivityResult?.("lottery", L.sessionNet, L.tickets || 1);
        L.sessionNet = 0;
        L.tickets = 0;
      }
      break;
    }
    case "arcade-menu": {
      if (runtime.arcade?.plays > 0 || runtime.arcade?.sessionNet) {
        recordActivityResult?.("arcade", runtime.arcade.sessionNet, runtime.arcade.plays || 1);
        runtime.arcade.sessionNet = 0;
        runtime.arcade.plays = 0;
      }
      break;
    }
    default:
      break;
  }
  persist?.();
}

/**
 * Get up from the craps table. Bets a player may pick up come back; a pass line
 * or come bet with its number set is a contract, so it waits on the saved table.
 */
function leaveCrapsTable({ session, runtime, recordActivityResult, clearActivityVisit, addStatusNote }) {
  const sitting = runtime.craps;
  const stats = session.statFor("craps");
  if (sitting.table) {
    takeDownAll(sitting.table, session.wallet);
    if (sitting.table.onTable) {
      stats.table = sitting.table.toJSON();
      addStatusNote?.("Your bet stays up at the craps table until its number is decided.");
    } else delete stats.table;
  }
  if (sitting.rolls) recordActivityResult?.("craps", sitting.sessionNet, sitting.rolls);
  Object.assign(sitting, { table: null, sessionNet: 0, rolls: 0, rolling: false, undo: [], lastBets: null, outcome: null });
  clearActivityVisit?.("craps");
}
