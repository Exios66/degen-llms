/** The stakes picker: a row of table-limit placards you choose from before sitting down. */
import { ACTIVITIES, fmtChips } from "../core.js";
import { holdemGames, leastToSit } from "../holdem/stakes.js";
import { TICKET_TYPES, scaledTicketPrice } from "../lottery.js";
import { TIER_ORDER, effectiveTableStakes, getTier, getTierPayoutBoost } from "../stakes.js";
import { getActivityBranding } from "../strip-destinations.js";
import { waitingAt } from "../waiting-at.js";
import { chipEl } from "./table-kit.js";

const LAST_KEY = "mandalay-last-stakes";
/** Runtime slices that keep their own copy of the tier. */
const SLICES = { slots: "slots", roulette: "roulette", craps: "craps", lottery: "lottery", horse_racing: "horseRacing", dressage: "dressage", jumper: "jumper" };
const SLOT_RETURN = { penny: "about 89%", standard: "about 94.5%", high_limit: "about 96%", "401k_contribution": "about 96.5%", no_limit: "about 97%" };

/** The chips a player at each table has in front of them. */
const RACK = { penny: [1, 5, 1], standard: [5, 25, 5], high_limit: [25, 100, 25], "401k_contribution": [500, 1000, 500], no_limit: [1000, 5000, 1000] };

const INTRO = {
  slots: "Higher stakes play on looser reels: the pays stay the same, the blanks get fewer.",
  lottery: "The odds on a ticket never change. The tier sets what it costs, and prizes grow with the price.",
  blackjack: "This is the least you can put on a hand. The rules are the same at every table.",
  holdem: "This is the fewest chips that gets you a seat. Bigger blinds make bigger pots.",
  roulette: "This is the least you can put on a spin. The wheel is the same at every table.",
  craps: "This is the least you can put on the line. The dice do not care.",
  horse_racing: "This is the least you can put on a horse.",
  dressage: "This is the least you can put on a rider.",
  jumper: "This is the least you can put on a rider.",
};

const CHEAPEST_TICKET = Math.min(...Object.values(TICKET_TYPES).map((ticket) => ticket.price));

/** The least this game takes at this tier. Slot machines set their own, so the tier's figure stands. */
function leastAt(activityId, tier, activityMin) {
  if (activityId === "slots") return tier.minBet;
  if (activityId === "lottery") return scaledTicketPrice(CHEAPEST_TICKET, tier.id);
  return effectiveTableStakes(tier, Infinity, activityMin).minBet;
}

/**
 * The fewest chips that open a tier, which is the figure on its placard.
 * Hold'em is entered with a buy-in, which follows from the blinds.
 */
export function entry(activityId, tier, activityMin) {
  const least = leastAt(activityId, tier, activityMin);
  if (activityId !== "holdem") return { needs: least };
  const games = holdemGames(tier.id, Infinity, least);
  return { needs: leastToSit(games[0].bigBlind, least), games };
}

/** "$25" or "$1K", to fit a small space. */
const brief = (n) => (n >= 1000 ? `$${n / 1000}K` : `$${n}`);
export const blinds = ({ smallBlind, bigBlind }) => `${brief(smallBlind)}/${brief(bigBlind)}`;

/** The two lines under a placard's number, in the words of the game. */
function terms(activityId, tier, games) {
  if (activityId === "holdem") return [`blinds ${blinds(games[0])}${games.length > 1 ? ` to ${blinds(games.at(-1))}` : ""}`, `usual buy-in from ${fmtChips(games[0].min)}`];
  if (activityId === "slots") return [tier.maxBet ? `up to ${fmtChips(tier.maxBet)} a spin` : "no maximum", `pays back ${SLOT_RETURN[tier.id]}`];
  if (activityId === "lottery") {
    const times = getTierPayoutBoost(tier.id);
    return times === 1 ? ["face-value tickets", "face-value prizes"] : [`tickets cost ${times} times face value`, `prizes pay ${times} times as much`];
  }
  const unit = { blackjack: "a hand", craps: "on the line", roulette: "a spin" }[activityId] ?? "a bet";
  return [unit, "no maximum"];
}

/** What the player pays for once they have picked up what they left here. */
const NEXT = { slots: "paid spins", trading_desk: "new trades" };

/* Storage can be missing or blocked; the picker then just starts fresh. */
function readLast() {
  try { return JSON.parse(localStorage.getItem(LAST_KEY)) ?? {}; } catch { return {}; }
}
function rememberLast(activityId, tierId) {
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ ...readLast(), [activityId]: tierId })); } catch { /* the choice still counts for this sitting */ }
}

export function buildStakesRenderers(ctx) {
  const { el, runtime, pushView, goBack } = ctx;

  function choose(activityId, tier, nextView) {
    runtime.stakeTier = tier;
    if (SLICES[activityId]) runtime[SLICES[activityId]].tier = tier;
    rememberLast(activityId, tier.id);
    pushView(nextView);
  }

  /** `waiting` says what the player has left here, on the placards that lead back to it. */
  function placard(tier, index, { activityId, nextView, activityMin, last, waiting }) {
    const { needs, games } = entry(activityId, tier, activityMin);
    const short = ctx.session.wallet.balance < needs && !waiting;
    const [first, second] = waiting && ctx.session.wallet.balance < needs
      ? [waiting, `${NEXT[activityId] ?? "new bets"} from ${fmtChips(needs)}`] : terms(activityId, tier, games);
    return el("li", {}, [
      el("button", {
        type: "button", className: "menu-btn placard", "data-tier": tier.id, disabled: short,
        onclick: () => choose(activityId, tier, nextView),
      }, [
        el("span", { className: "num", textContent: `${index + 1}` }),
        last ? el("span", { className: "placard__last", textContent: "Last time" }) : null,
        el("span", { className: "placard__label", textContent: activityId === "lottery" ? "Tickets from" : "Minimum" }),
        el("span", { className: "placard__min", textContent: fmtChips(needs) }),
        el("span", { className: "placard__name", textContent: tier.name }),
        el("span", { className: "placard__terms" }, short
          ? [el("span", { textContent: `Needs ${fmtChips(needs)}` }), el("span", { textContent: `you have ${fmtChips(ctx.session.wallet.balance)}` })]
          : [el("span", { textContent: first }), el("span", { textContent: second })]),
        el("span", { className: "placard__chips", "aria-hidden": "true" }, RACK[tier.id].map((value) => chipEl(value, { size: 58 }))),
      ]),
    ]);
  }

  function renderStakeTier({ activityId, nextView } = {}) {
    const activity = ACTIVITIES[activityId];
    const brand = getActivityBranding(ctx.session, activityId, activity?.name ?? "This game");
    const lastId = readLast()[activityId];
    const activityMin = activity?.minBet ?? 1;
    // Where the game's own minimum makes two tiers the same table, only the higher one is offered.
    const all = TIER_ORDER.map(getTier);
    const needs = all.map((tier) => entry(activityId, tier, activityMin).needs);
    const tiers = all.filter((tier, i) => needs[i] !== needs[i + 1]);
    // Anything left at the game stays in reach without the chips for a new bet. A free spin works at any
    // stake; the rest is the same at every one, so the table they know, or the cheapest, is enough.
    const waiting = waitingAt(ctx.session, activityId);
    const known = tiers.find((tier) => tier.id === lastId) ?? tiers[0];
    const affordable = ctx.session.wallet.balance >= Math.min(...needs);
    const leadsBack = (tier) => waiting && (activityId === "slots" || (!affordable && tier === known));
    const root = el("div", { className: "stakes" }, [
      el("p", { className: "stakes__game", textContent: brand.name }),
      el("h1", { textContent: "Choose your stakes" }),
      el("p", { className: "stakes__intro", textContent: INTRO[activityId] ?? "This is the least you can bet." }),
      el("ul", { className: "menu-list placards", style: `--tiers:${tiers.length}` }, [
        ...tiers.map((tier, i) => placard(tier, i, { activityId, nextView, activityMin, last: tier.id === lastId, waiting: leadsBack(tier) ? waiting : null })),
        el("li", { className: "placards__back" }, [el("button", { type: "button", className: "menu-btn back", onclick: () => goBack() }, [el("span", { className: "num", textContent: "0" }), "Back"])]),
      ]),
    ]);
    requestAnimationFrame(() => root.querySelector(`[data-tier="${CSS.escape(lastId ?? "")}"]:not(:disabled)`)?.focus({ preventScroll: true }));
    return root;
  }

  return { "stake-tier": renderStakeTier };
}
