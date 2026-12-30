/**
 * What the tables have to tell a player whose tab closed before a bet was shown to its end.
 * One line per game, kept in the save, written when the chips are settled and wiped once the
 * player has watched the result.
 */
import { fmtChips } from "./core.js";

/** "You win $25." from a net result. */
export const netWords = (net, even = "Your bet comes back.") => (net > 0 ? `You win ${fmtChips(net)}.` : net < 0 ? `You lose ${fmtChips(-net)}.` : even);

export function leaveWord(session, game, line) {
  session.tableWords = { ...session.tableWords, [game]: line };
}

export function clearWord(session, game) {
  if (!session.tableWords?.[game]) return;
  const { [game]: read, ...rest } = session.tableWords;
  session.tableWords = rest;
}

/** The lines waiting for a returning player, which are then wiped, and a reminder of any craps bet still up. */
export function takeWords(session) {
  const lines = Object.values(session.tableWords ?? {});
  session.tableWords = {};
  const up = Object.values(session.activityStats?.craps?.table?.bets ?? {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  if (up) lines.push(`You still have ${fmtChips(up)} up at the craps table. It waits there until you roll again.`);
  return lines;
}
