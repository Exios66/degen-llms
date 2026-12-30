/** Blinds and buy-ins for each stake tier. Mirrored in poker/stakes.py. */

export const HOLDEM_BLINDS = {
  penny: [[1, 2]],
  standard: [[2, 5], [5, 10]],
  high_limit: [[5, 10], [10, 25], [25, 50]],
  "401k_contribution": [[10, 25], [25, 50], [50, 100]],
  no_limit: [[50, 100], [100, 200], [500, 1000], [1000, 2000]],
};

export const MIN_BUY_IN_BLINDS = 20;
export const USUAL_BUY_IN_BLINDS = 100;
export const MAX_BUY_IN_BLINDS = 200;
/** A player who cannot cover the minimum may still sit with this many big blinds. */
const SHORT_BUY_IN_BLINDS = 5;

const ALL_BLINDS = [[1, 2], [2, 5], [5, 10], [10, 25], [25, 50], [50, 100], [100, 200], [500, 1000], [1000, 2000]];

/** The fewest chips anyone can sit down with, once they cannot cover the usual minimum. */
export const leastToSit = (bigBlind, floor = 0) => Math.max(floor, bigBlind * SHORT_BUY_IN_BLINDS);

/**
 * The games on offer, each with the buy-in range the player can meet.
 * @param {string | null} tierId null when no tier was chosen
 * @param {number} balance
 * @param {number} floor smallest buy-in the room or the tier allows
 */
export function holdemGames(tierId, balance, floor = 0) {
  return (HOLDEM_BLINDS[tierId] ?? ALL_BLINDS).map(([smallBlind, bigBlind]) => {
    const houseMin = Math.max(floor, bigBlind * MIN_BUY_IN_BLINDS);
    const max = Math.min(balance, Math.max(houseMin, bigBlind * MAX_BUY_IN_BLINDS));
    const short = leastToSit(bigBlind, floor);
    const min = balance >= houseMin ? houseMin : balance >= short ? balance : null;
    return {
      smallBlind, bigBlind, min, max,
      usual: min == null ? null : Math.min(max, Math.max(min, bigBlind * USUAL_BUY_IN_BLINDS)),
    };
  });
}

/** The game to suggest: the biggest one a full buy-in for which is at most a tenth of the chips. */
export function suggestedGame(games, balance) {
  const open = games.filter((game) => game.min != null);
  return open.findLast((game) => game.bigBlind * USUAL_BUY_IN_BLINDS <= balance / 10) ?? open[0] ?? null;
}
