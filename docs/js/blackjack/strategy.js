/**
 * Basic strategy for this table: four to eight decks, double any two cards,
 * double after a split, late surrender, dealer peeks. Only the soft 17 rule
 * varies. Mirrored in blackjack/strategy.py.
 *
 * Each play is an ordered wish list: the first legal action is the one to make.
 */
import { RANK_VALUES, Ranks } from "./cards.js";
import { Action } from "./rules.js";

const { HIT, STAND, DOUBLE, SPLIT, SURRENDER } = Action;
const DOUBLE_OR_HIT = [DOUBLE, HIT];
const DOUBLE_OR_STAND = [DOUBLE, STAND];
const between = (n, low, high) => n >= low && n <= high;

function hardPlay(total, dealer, h17) {
  if (total >= 18) return [STAND];
  if (total === 17) return dealer === 11 && h17 ? [SURRENDER, STAND] : [STAND];
  if (total === 16 && dealer >= 9) return [SURRENDER, HIT];
  if (total === 15 && (dealer === 10 || (dealer === 11 && h17))) return [SURRENDER, HIT];
  if (total >= 13) return dealer <= 6 ? [STAND] : [HIT];
  if (total === 12) return between(dealer, 4, 6) ? [STAND] : [HIT];
  if (total === 11) return dealer <= 10 || h17 ? DOUBLE_OR_HIT : [HIT];
  if (total === 10) return dealer <= 9 ? DOUBLE_OR_HIT : [HIT];
  if (total === 9) return between(dealer, 3, 6) ? DOUBLE_OR_HIT : [HIT];
  return [HIT];
}

function softPlay(total, dealer, h17) {
  if (total >= 20) return [STAND];
  if (total === 19) return dealer === 6 && h17 ? DOUBLE_OR_STAND : [STAND];
  if (total === 18) {
    if (between(dealer, h17 ? 2 : 3, 6)) return DOUBLE_OR_STAND;
    return dealer <= 8 ? [STAND] : [HIT];
  }
  const weakest = { 17: 3, 16: 4, 15: 4, 14: 5, 13: 5 }[total] ?? 7;
  return between(dealer, weakest, 6) ? DOUBLE_OR_HIT : [HIT];
}

/** Whether to split, before falling back to playing the pair as a total. */
function splits(value, dealer) {
  switch (value) {
    case 11: case 8: return true;
    case 9: return dealer <= 9 && dealer !== 7;
    case 7: case 3: case 2: return dealer <= 7;
    case 6: return dealer <= 6;
    case 4: return between(dealer, 5, 6);
    default: return false;
  }
}

export function basicStrategyAction(total, dealerUp, { isSoft, isPair, pairRank, legal, hitsSoft17 = true }) {
  const dealer = dealerUp.rank === Ranks.ACE ? 11 : dealerUp.value;
  const wishes = [];
  if (isPair && pairRank) {
    const value = RANK_VALUES[pairRank];
    if (value === 8 && dealer === 11 && hitsSoft17) wishes.push(SURRENDER);
    if (splits(value, dealer)) wishes.push(SPLIT);
  }
  wishes.push(...(isSoft ? softPlay : hardPlay)(total, dealer, hitsSoft17), HIT, STAND);
  return wishes.find((action) => legal.has(action)) ?? [...legal][0];
}
