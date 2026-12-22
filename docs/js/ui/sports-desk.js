/** The window clerk: every chip that moves in the sports book passes through here. */
import { ACTIVITIES, fmtChips } from "../core.js";
import { track } from "../achievements.js";
import { refundSportsbookOpen } from "../pendingRefunds.js";
import { resolveActivityMin } from "../salon-exclusives.js";
import { sfx } from "../sound.js";
import { MAX_LEGS } from "../sportsbook.js";
import { combineAmericanOdds } from "../sports-bets.js";
import { effectiveTableStakes, formatStakeRange } from "../stakes.js";
import { getActivityBranding } from "../strip-destinations.js";
import { confirmDialog, toast } from "./dialogs.js";
import { plural } from "./sports-parts.js";

const ID = "sportsbook";
const LONG_SHOT = 500;

export function createDesk(ctx) {
  const { runtime } = ctx;
  let sitting = { net: 0, bets: 0 };

  const wallet = () => ctx.session.wallet;
  const book = () => runtime.sportsbook;

  /** Pay finished bets and count them towards this sitting. */
  function settle(entries, description) {
    for (const { title, stake, payout, odds, result } of entries) {
      wallet().credit(payout, ID, `${description}: ${title}`);
      sitting.net += payout - stake;
      sitting.bets += 1;
      if (result === "win" && odds >= LONG_SHOT) track("longshot");
    }
  }

  /** Show the new balance. The host hands the same screen back. */
  function refresh() {
    ctx.persist();
    ctx.render();
  }

  function closeSitting() {
    if (sitting.bets) ctx.recordActivityResult(ID, sitting.net, sitting.bets);
    sitting = { net: 0, bets: 0 };
  }

  return {
    get book() { return book(); },
    get balance() { return wallet().balance; },
    title: () => getActivityBranding(ctx.session, ID, ACTIVITIES[ID].name).name,
    limits() {
      return effectiveTableStakes(runtime.stakeTier ?? { minBet: 0 }, wallet().balance, resolveActivityMin(runtime, ACTIVITIES[ID].minBet));
    },
    limitsText() {
      const { minBet, maxBet } = this.limits();
      return formatStakeRange(minBet, maxBet, { noCap: true });
    },

    /** Start a visit, and hand over anything decided while the player was away. */
    open() {
      ctx.recordActivityVisitOnce(ID);
      const due = book().takeUnpaid();
      if (!due.length) return;
      settle(due, "Sports book, paid while you were away");
      ctx.persist();
      const back = due.reduce((sum, entry) => sum + entry.payout, 0);
      toast({ title: back ? `${fmtChips(back)} paid` : "Your last tickets missed", text: `${plural(due.length, "ticket")} settled while you were away.`, icon: "bank" });
    },

    /**
     * Why these picks cannot be bet at this stake, or null when they can.
     * @param {object[]} picks selections off the slip
     */
    problem(picks, stake, parlay) {
      const { minBet } = this.limits();
      if (picks.some(({ event }) => event.settled)) return "One of those has already been played.";
      if (parlay && new Set(picks.map(({ event }) => event.eventId)).size < picks.length) return "A parlay takes one pick from each event.";
      if (parlay && picks.length > MAX_LEGS) return `A parlay can have up to ${MAX_LEGS} legs.`;
      if (stake < minBet) return `The smallest bet is ${fmtChips(minBet)}.`;
      if (!wallet().canAfford(parlay ? stake : stake * picks.length)) return "You do not have enough chips for that.";
      return null;
    },

    /** Write the tickets. Returns them, or null when something stopped it. */
    place(picks, stake, parlay) {
      if (!picks.length || this.problem(picks, stake, parlay)) return null;
      const legs = picks.map(({ event, betType, pick, odds, propId, propLabel }) => ({ event, betType, pick, odds, propId, propLabel, amount: stake }));
      const tickets = parlay ? [{ event: null, betType: "parlay", pick: "parlay", amount: stake, odds: combineAmericanOdds(legs.map((leg) => leg.odds)), legs }] : legs;
      for (const ticket of tickets) {
        const label = parlay ? `${legs.length}-leg parlay` : picks[tickets.indexOf(ticket)].label;
        if (!wallet().debit(stake, ID, `Sports bet: ${label}`)) return null;
        book().addTicket(ticket);
      }
      refresh();
      return tickets;
    },

    /** Buy a yes or no contract. Returns it, or null when it could not be bought. */
    buyContract(market, side, stake) {
      if (market.resolution || market.linkedEvent?.settled || stake < this.limits().minBet) return null;
      if (!wallet().debit(stake, ID, `Prediction: ${side}, ${market.question}`)) return null;
      const position = book().predictions.buy(market, side, stake);
      refresh();
      return position;
    },

    sellContract(position) {
      const value = book().predictions.sell(position);
      const entry = { title: `${position.side === "yes" ? "Yes" : "No"}: ${position.question}`, detail: "Sold back", stake: position.stake ?? position.amount, payout: value, odds: null, result: "cashed" };
      settle([entry], "Prediction sold");
      book().file([entry]);
      refresh();
      return entry;
    },

    /** Decide an event. The result is saved at once and paid when it has been watched. */
    start(event) {
      book().startEvent(event);
      ctx.persist();
    },

    /** Pay what one event decided, or everything that is waiting. */
    payOut(event = null) {
      const due = book().takeUnpaid((entry) => !event || entry.eventId === event.eventId);
      settle(due, "Sports book");
      refresh();
      return due;
    },

    /** Contracts that settled by themselves on the prediction desk. */
    payContracts(entries) {
      settle(entries, "Prediction settled");
      refresh();
      return entries;
    },

    cashOut(entry, value) {
      book().cashOut(entry, value);
      const cashed = { ...entry, payout: value, result: "cashed" };
      settle([cashed], "Ticket cashed out");
      refresh();
      return cashed;
    },

    /** Play every event with money on it and settle the lot. */
    settleEverything() {
      const events = book().openEvents();
      for (const event of events) book().startEvent(event);
      const contracts = book().settleQuestions();
      settle(contracts, "Prediction settled");
      return [...this.payOut(), ...contracts];
    },

    saveOnly: () => ctx.persist(),

    /** The screen is going away: nothing decided may be left unpaid. */
    close() {
      settle(book().takeUnpaid(), "Sports book");
      closeSitting();
      ctx.persist();
    },

    async leave() {
      const open = book().getOpenPositionCount();
      if (open) {
        const sure = await confirmDialog({
          title: "Leave with bets still open?",
          text: "Open tickets are torn up and their stakes returned. Prediction contracts are sold back at the price on the board.",
          confirm: "Leave", cancel: "Stay",
        });
        if (!sure) return;
      }
      sfx("back");
      sitting.net += book().predictions.positions.reduce((sum, { amount, stake = amount }) => sum + amount - stake, 0);
      refundSportsbookOpen(ctx.session, book(), "Sports book, left early");
      closeSitting();
      ctx.clearActivityVisit(ID);
      ctx.persist();
      ctx.goBack();
    },
  };
}
