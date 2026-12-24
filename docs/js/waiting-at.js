/**
 * What a guest has left at a game, in the words of its stakes placard. It is
 * theirs already, so being short of chips never keeps them from it.
 */
import { hasArcadeSlotVoucher } from "./arcade/state.js";

const any = (list) => Array.isArray(list) && list.length > 0;

const WAITING = {
  trading_desk: { words: "your trades are open", there: ({ tradingDeskData }) => any(tradingDeskData?.positions) },
  craps: { words: "your bet is still up", there: ({ activityStats }) => Object.values(activityStats?.craps?.table?.bets ?? {}).some((amount) => amount > 0) },
  sportsbook: {
    words: "your tickets are here",
    there: ({ sportsbookData: book }) => any(book?.pending) || any(book?.unpaid) || any(book?.predictions?.positions),
  },
  arcade: { words: "your tickets are here", there: ({ arcadeData }) => (arcadeData?.tickets ?? 0) > 0 },
  slots: { words: "your free spin works here", there: hasArcadeSlotVoucher },
  // The stables are behind the racing window. A race run without a bet does not make them yours; a name or a visit does.
  horse_racing: { words: "your horses are here", there: ({ rpg }) => Object.values(rpg?.flags?.stables ?? {}).some((horse) => horse.name || horse.grooms || horse.treats) },
};

/** "your trades are open", or null when nothing of the guest's is waiting at this game. */
export function waitingAt(session, activityId) {
  const left = WAITING[activityId];
  return left?.there(session) ? left.words : null;
}
