/**
 * The other players. Each has a style, and each decides from its own cards, the
 * board, the price and how everyone has bet. Nobody looks at hidden cards.
 * Mirrored in poker/bots.py.
 */
import { secureRandom, secureRandomInt } from "../secure-random.js";
import { cardCode, estimateEquity, startingPercentile } from "./equity.js";

/**
 * `range` scales how many hands they play, `raise` how often a playable hand is
 * raised, `bluff` how often a weak one is bet, and `loose` how far below the
 * price they will still call.
 */
export const BOT_STYLES = {
  rock: { name: "Tight and careful", range: 0.62, raise: 0.72, bluff: 0.05, loose: -0.03 },
  pro: { name: "Tight and aggressive", range: 0.95, raise: 0.92, bluff: 0.2, loose: 0 },
  shark: { name: "Loose and aggressive", range: 1.35, raise: 0.9, bluff: 0.3, loose: 0.015 },
  caller: { name: "Calls a lot, seldom raises", range: 1.7, raise: 0.3, bluff: 0.04, loose: 0.07 },
  gambler: { name: "Here for the action", range: 2, raise: 0.72, bluff: 0.38, loose: 0.05 },
};

export const BOT_ROSTER = [
  { name: "Nadia", style: "pro" },
  { name: "Walt", style: "rock" },
  { name: "Priya", style: "shark" },
  { name: "Big Lou", style: "caller" },
  { name: "Dex", style: "gambler" },
  { name: "Marguerite", style: "rock" },
  { name: "Tomas", style: "caller" },
  { name: "Imani", style: "pro" },
  { name: "Cody", style: "gambler" },
  { name: "Mei", style: "shark" },
];

/** Pick `count` people who are not already seated. */
export function drawBots(count, seated = []) {
  const free = BOT_ROSTER.filter((bot) => !seated.includes(bot.name));
  const picked = [];
  while (picked.length < count && free.length) picked.push(...free.splice(secureRandomInt(0, free.length - 1), 1));
  return picked;
}

const TRIALS = 240;
const chance = (p) => secureRandom() < p;
const between = (low, high) => low + (high - low) * secureRandom();

/** Hands worth opening with nobody in: tighter with more people still to act. */
const OPENING = [0.6, 0.42, 0.34, 0.27, 0.22];

/** Chips people actually bet: whole small blinds. */
function tidy(amount, table) {
  return Math.round(amount / table.smallBlind) * table.smallBlind;
}

/**
 * @returns {{ action: "fold"|"check"|"call"|"raise", raiseTo: number | null }}
 */
export function decide(table, player) {
  const style = BOT_STYLES[player.style] ?? BOT_STYLES.pro;
  const legal = table.legalActions(player);
  const toCall = Math.min(player.stack, Math.max(0, table.currentBet - player.betThisStreet));
  const passive = () => ({ action: legal.has("check") ? "check" : "call", raiseTo: null });
  const giveUp = () => ({ action: legal.has("check") ? "check" : "fold", raiseTo: null });
  const raise = (to) => {
    if (!legal.has("raise")) return passive();
    const most = table.maxRaiseTo(player);
    let target = Math.max(table.minRaiseTo(player), tidy(to, table));
    // A bet that leaves only crumbs behind is a shove.
    if (target - player.betThisStreet > player.stack * 0.65) target = most;
    return { action: "raise", raiseTo: Math.min(target, most) };
  };
  const spot = { table, player, style, legal, toCall, passive, giveUp, raise };
  return table.community.length ? afterFlop(spot) : beforeFlop(spot);
}

function equityOf({ table, player }) {
  const rivals = table.players.filter((p) => p !== player && !p.folded).map((p) => p.read);
  return { rivals, equity: estimateEquity(player.hole.map(cardCode), table.community.map(cardCode), rivals, TRIALS) };
}

function beforeFlop(spot) {
  const { table, player, style, toCall, passive, giveUp, raise } = spot;
  const strength = startingPercentile(...player.hole.map(cardCode));
  const behind = table.players.filter((p) => p !== player && !p.folded && !p.allIn && !p.hasActed).length;
  const open = Math.min(0.9, OPENING[Math.min(behind, OPENING.length - 1)] * style.range);

  if (table.raises === 0) {
    const limpers = table.players.filter((p) => p !== player && !p.folded && p.hasActed).length;
    const size = table.bigBlind * (between(2.3, 3.4) + limpers);
    if (strength < open) return chance(style.raise) ? raise(size) : passive();
    // Loose players limp along behind the raise-worthy hands; the small blind is half in already.
    const limp = open * (toCall < table.bigBlind ? 1.6 : 1) + (style.raise < 0.5 ? 0.18 : 0.04);
    return strength < limp ? passive() : giveUp();
  }

  // Someone has raised: weigh the price against the hands they would do that with.
  const { equity, rivals } = equityOf(spot);
  const price = toCall / (table.pot + toCall);
  const committing = toCall >= player.stack * 0.4;
  // Money still to come is easier to lose than to win, more so out of position or with a crowd.
  const toCome = committing ? 0 : 0.05 + 0.015 * rivals.length + 0.01 * behind;
  const fair = 1 / (rivals.length + 1);
  const strong = equity > fair + (table.raises > 1 ? 0.18 : 0.11) - style.loose;
  if (strong && !committing && chance(style.raise)) return raise(table.currentBet * between(2.6, 3.4));
  if (strong && committing && equity > 0.56 && chance(style.raise)) return raise(table.maxRaiseTo(player));
  if (equity > price + toCome - style.loose) return passive();
  const light = table.raises === 1 && !committing && strength < open * 1.3;
  if (light && chance(style.bluff * 0.25)) return raise(table.currentBet * between(2.6, 3.2));
  return giveUp();
}

function afterFlop(spot) {
  const { table, player, style, toCall, passive, giveUp, raise } = spot;
  const { equity, rivals } = equityOf(spot);
  const pot = table.pot;
  const cardsToCome = 5 - table.community.length;
  const isLast = !table.players.some((p) => p !== player && !p.folded && !p.allIn && !p.hasActed);
  const potBet = () => pot * (chance(0.2) ? between(0.85, 1.1) : between(0.4, 0.75));

  if (toCall === 0) {
    const value = 0.4 + 0.42 / (rivals.length + 1);
    if (equity > value) return chance(style.raise * 0.9) ? raise(potBet()) : passive();
    const steal = style.bluff * (isLast ? 1.4 : 0.8) * (rivals.length === 1 ? 1.3 : rivals.length === 2 ? 0.6 : 0.2);
    // Hands with cards to come make better bluffs than middling ones that can just check.
    const suited = equity < value - 0.18 || cardsToCome > 0;
    return suited && chance(steal) ? raise(potBet()) : passive();
  }

  const price = toCall / (pot + toCall);
  const committing = toCall >= player.stack * 0.5;
  const toCome = committing ? 0 : 0.015 * cardsToCome;
  if (equity > 0.72 - style.loose && chance(style.raise)) {
    return raise(table.currentBet + (pot + toCall) * between(0.6, 1));
  }
  if (equity > price + toCome - style.loose) return passive();
  if (!committing && rivals.length === 1 && table.raises === 1 && chance(style.bluff * 0.22)) {
    return raise(table.currentBet + (pot + toCall) * between(0.7, 1));
  }
  return giveUp();
}
