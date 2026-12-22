/** Bets on an event: what is offered, what each pick is called, and how it is graded. */
import { fightPickLabel } from "./fight-night.js";
import { decimalOdds, impliedProbability } from "./sports-odds.js";

export const ODDS_FORMATS = [["american", "American"], ["decimal", "Decimal"], ["fractional", "Fractional"], ["implied", "Implied chance"]];

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** A price in the player's chosen style: -110, 1.91, 10/11 or 52.4%. */
export function fmtOdds(odds, format = "american") {
  if (format === "decimal") return decimalOdds(odds).toFixed(2);
  if (format === "implied") return `${(impliedProbability(odds) * 100).toFixed(1)}%`;
  if (format === "fractional") {
    const [up, down] = odds > 0 ? [odds, 100] : [100, -odds];
    const shared = gcd(up, down);
    return `${up / shared}/${down / shared}`;
  }
  return odds > 0 ? `+${odds}` : String(odds);
}

export function profit(amount, odds) {
  return Math.floor(odds > 0 ? (amount * odds) / 100 : (amount * 100) / -odds);
}

/** One set of American odds for a whole parlay. */
export function combineAmericanOdds(legs) {
  const decimal = legs.reduce((product, odds) => product * decimalOdds(odds), 1);
  return Math.round(decimal >= 2 ? (decimal - 1) * 100 : -100 / (decimal - 1));
}

export const BET_TYPE_LABELS = {
  moneyline: "Moneyline", spread: "Spread", total: "Total", prop: "Prop", method: "Method", round: "Round", outright: "To win", futures: "Futures",
};

export function availableBetTypes(event) {
  if (["futures", "outright"].includes(event.eventType)) return [event.eventType];
  return [
    "moneyline", ...(event.spread != null ? ["spread"] : []), ...(event.total != null ? ["total"] : []),
    ...(event.props?.length ? ["prop"] : []), ...["method", "round"].filter((type) => event[`${type}Odds`]),
  ];
}

export const signedLine = (line) => (line > 0 ? `+${line}` : String(line));

/** Every selection the board offers on an event for one kind of bet. */
export function betOptions(event, betType) {
  const option = (pick, odds, label, extra = {}) => ({ betType, pick, odds, label, ...extra });
  const { home, away } = event;
  switch (betType) {
    case "outright":
    case "futures":
      return event.field.map((name) => option(name, event.outrightOdds[name], name));
    case "moneyline":
      return [
        option(away, event.awayOdds, `${away} to win`), option(home, event.homeOdds, `${home} to win`),
        ...(event.drawOdds ? [option("draw", event.drawOdds, "Draw")] : []),
      ];
    case "spread":
      return [
        option(away, event.spreadAwayOdds, `${away} ${signedLine(-event.spread)}`),
        option(home, event.spreadHomeOdds, `${home} ${signedLine(event.spread)}`),
      ];
    case "total": {
      const unit = event.eventType === "fight" ? " rounds" : event.eventType === "match" ? " games" : "";
      return [option("over", event.totalOverOdds, `Over ${event.total}${unit}`), option("under", event.totalUnderOdds, `Under ${event.total}${unit}`)];
    }
    case "prop":
      return event.props.flatMap((prop) => ["yes", "no"].map((side) =>
        option(side, prop[`${side}Odds`], `${prop.label}: ${side}`, { propId: prop.id, propLabel: prop.label })));
    default:
      return Object.entries(event[`${betType}Odds`]).map(([pick, odds]) => option(pick, odds, fightPickLabel(event, betType, pick)));
  }
}

/** How a bet already written reads on its ticket. */
export function pickLabel(bet) {
  const same = (o) => o.pick === bet.pick && (o.propId ?? null) === (bet.propId ?? null);
  return betOptions(bet.event, bet.betType).find(same)?.label ?? bet.pick;
}

/** "win", "lose" or "push" for one selection on a finished event. */
export function gradeBet(event, betType, pick, propId = null) {
  if (event.void) return "push";
  const verdict = (hit) => (hit ? "win" : "lose");
  if (betType === "outright" || betType === "futures") return verdict(event.winner === pick);
  if (betType === "method") return verdict(event.method === pick);
  if (betType === "round") return verdict(event.roundKey === pick);
  if (betType === "prop") {
    const outcome = event.propOutcomes?.[propId];
    return outcome == null ? "push" : verdict(outcome === (pick === "yes"));
  }
  const { homeScore: home, awayScore: away } = event;
  if (betType === "moneyline") {
    if (home === away && event.drawOdds == null) return "push";
    return verdict(pick === (home === away ? "draw" : home > away ? event.home : event.away));
  }
  const gap = betType === "spread"
    ? ((event.margin ?? home - away) + event.spread) * (pick === event.home ? 1 : -1)
    : ((event.totalScore ?? home + away) - event.total) * (pick === "over" ? 1 : -1);
  return gap === 0 ? "push" : verdict(gap > 0);
}

/** Settle a ticket whose events have been played. */
export function resolveSlip(slip) {
  const push = { won: true, payout: slip.amount, reason: "Push, stake returned" };
  if (slip.betType !== "parlay") {
    const result = gradeBet(slip.event, slip.betType, slip.pick, slip.propId);
    if (result === "push") return push;
    if (result === "lose") return { won: false, payout: 0, reason: "Missed" };
    return { won: true, payout: slip.amount + profit(slip.amount, slip.odds), reason: "Cashed" };
  }
  const legs = slip.legs.map((leg) => ({ odds: leg.odds, result: gradeBet(leg.event, leg.betType, leg.pick, leg.propId) }));
  if (legs.some((leg) => leg.result === "lose")) return { won: false, payout: 0, reason: "A leg missed" };
  const winning = legs.filter((leg) => leg.result === "win").map((leg) => leg.odds);
  if (!winning.length) return push;
  const odds = winning.length === 1 ? winning[0] : combineAmericanOdds(winning);
  return { won: true, payout: slip.amount + profit(slip.amount, odds), reason: `All ${winning.length} legs cashed` };
}

/** An event as a save keeps it: the result, without the play-by-play. */
export function withoutReplay(event) {
  const { plays, games, bout, cards, ...kept } = event;
  if (Array.isArray(kept.rounds)) delete kept.rounds;
  return kept;
}
