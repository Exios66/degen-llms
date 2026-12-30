/** Chips going to the hold'em table and coming back. */
import { TransactionKind } from "../core.js";

/**
 * Move chips from the wallet to the felt. `session.holdemEscrow` holds what the
 * player has there, so a closed tab returns it on the next visit.
 * @returns {object | null} the ledger row, or null when the wallet cannot cover it
 */
export function takeToTable(session, amount, description) {
  if (!session.wallet.debit(amount, "holdem", description)) return null;
  session.holdemEscrow = (session.holdemEscrow ?? 0) + amount;
  return session.wallet.transactions.at(-1);
}

/**
 * Stand up, once any hand in play is over. Chips carried to the table were never a bet, so their rows turn into
 * a transfer, and the ledger then shows what went into pots and what came out.
 * @param {{ table: object, buyIn: number, rows?: object[] }} holdem
 * @returns {number} the result of the whole sitting
 */
export function cashOut(session, holdem, description) {
  const { wallet } = session;
  const { human } = holdem.table;
  if (human.hole?.length && !holdem.table.handOver) holdem.table.playOutAlone();
  const { stack, paidIn = 0, collected = 0 } = human;
  const rows = (holdem.rows ?? []).filter((row) => wallet.transactions.includes(row));
  const carried = rows.reduce((sum, row) => sum - row.amount, 0);
  session.holdemEscrow = 0;
  if (carried === holdem.buyIn && carried + collected - paidIn === stack) {
    for (const row of rows) row.kind = TransactionKind.CASH_OUT;
    wallet.credit(carried, "holdem", description, TransactionKind.BUY_IN);
    wallet.credit(collected, "holdem", "Hold'em pots won");
    if (paidIn) wallet.debit(paidIn, "holdem", "Hold'em chips bet");
  } else {
    wallet.credit(stack, "holdem", description);
  }
  return stack - holdem.buyIn;
}
