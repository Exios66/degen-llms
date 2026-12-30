/**
 * One spin of a slot machine, start to finish, with nothing on screen.
 * The stake leaves and the winnings arrive here, before any reel moves, so
 * closing the machine half way through a spin cannot lose or repeat a chip.
 */
import { fmtChips } from "../core.js";
import { applyFirstSpinBonus } from "../archetype-perks.js";
import { consumeArcadeSlotVoucher, hasArcadeSlotVoucher } from "../arcade/state.js";
import { calculatePayout, contributeToProgressive, isFeatureLine, lineHit, machineForTier, rollFeature, spinReels, tryJackpot } from "../slots.js";
import { effectiveSlotStakes, getTier, jackpotQualifyingBet, tierUsesSalonLimits } from "../stakes.js";

export const slotTier = (runtime) => runtime.slots.tier ?? runtime.stakeTier ?? getTier("standard");

/** Seat the player at a machine with a clean session. */
export function sitDown(runtime, machine) {
  runtime.slots = {
    machine, tier: runtime.slots?.tier ?? runtime.stakeTier ?? null, salonOnly: runtime.slots?.salonOnly,
    sessionNet: 0, spins: 0, spinning: false, lastBet: null, history: [], recent: [],
  };
}

/** The bets printed on a machine, whatever the player can afford today. */
export function betRange(machine, tier) {
  const minBet = Math.max(machine.minBet, tier.minBet);
  if (tier.maxBet == null) return `${fmtChips(minBet)} and up`;
  const maxBet = Math.max(minBet, tierUsesSalonLimits(tier) ? tier.maxBet : Math.min(machine.maxBet, tier.maxBet));
  return minBet === maxBet ? fmtChips(minBet) : `${fmtChips(minBet)} to ${fmtChips(maxBet)}`;
}

/** Bets the machine takes right now, and the one that plays for its jackpot. */
export function betLimits(session, machine, tier) {
  const { minBet, maxBet } = effectiveSlotStakes(machine, tier, session.wallet.balance);
  const top = tier.maxBet == null ? Math.min(maxBet, Math.max(machine.maxBet, minBet)) : maxBet;
  return { minBet, maxBet, maxButton: top, qualifying: jackpotQualifyingBet(machine, tier) };
}

/** Round, reachable bets between the limits, always including both ends and the qualifying bet. */
export function betLadder({ minBet, maxBet, qualifying }) {
  if (maxBet < minBet) return [minBet];
  const steps = new Set([minBet, maxBet]);
  if (qualifying >= minBet && qualifying <= maxBet) steps.add(qualifying);
  for (let unit = 1; unit <= maxBet; unit *= 10) {
    for (const n of [1, 2, 3, 5]) if (n * unit > minBet && n * unit < maxBet) steps.add(n * unit);
  }
  return [...steps].sort((a, b) => a - b);
}

/** How a result deserves to be treated. Getting the bet back is not a win. */
export function resultSize({ win, bet, voucher, jackpot }) {
  if (jackpot) return "jackpot";
  if (win === 0) return "loss";
  if (win === bet && !voucher) return "push";
  const multiple = win / bet;
  return multiple >= 100 ? "mega" : multiple >= 15 ? "big" : "win";
}

/**
 * Pay for a spin, draw it and settle it. `afterStake` runs once the stake is
 * gone and nothing else has happened, for a host that shows the balance.
 * Returns null when the bet cannot be covered.
 */
export function playSpin(session, slots, tier, bet, afterStake = () => {}) {
  const { machine } = slots;
  const voucher = hasArcadeSlotVoucher(session);
  const stake = voucher ? machine.minBet : bet;
  const limits = betLimits(session, machine, tier);
  if (!voucher && (!Number.isInteger(stake) || stake < limits.minBet || stake > limits.maxBet)) return null;
  if (voucher) consumeArcadeSlotVoucher(session);
  else if (!session.wallet.debit(stake, "slots", `${machine.name} spin ${fmtChips(stake)}`)) return null;
  afterStake();
  const shown = session.wallet.balance;

  if (!voucher) contributeToProgressive(session, machine, stake);
  const played = machineForTier(machine, tier.id);
  const reels = spinReels(played);
  const jackpot = voucher ? null : tryJackpot(session, machine, reels, stake, limits.qualifying);
  const feature = isFeatureLine(reels, played) ? rollFeature(played) : null;
  const { win, reason } = calculatePayout(reels, stake, played, jackpot, feature);
  if (win > 0) session.wallet.credit(win, "slots", reason);
  const bonus = applyFirstSpinBonus(session, win);

  const net = win + bonus - (voucher ? 0 : stake);
  slots.sessionNet += net;
  slots.spins += 1;
  slots.lastBet = bet;
  const outcome = {
    reels, feature, voucher, win, bonus, net, reason, bet: stake, jackpot: jackpot != null,
    hit: feature ? { key: machine.feature.key, count: 3 } : lineHit(reels, played),
    balanceBefore: shown, balanceAfter: session.wallet.balance,
  };
  outcome.size = resultSize(outcome);
  slots.last = outcome;
  slots.history = [...(slots.history ?? []), slots.sessionNet].slice(-120);
  return outcome;
}

/** Leave the machine: file the session's result once. */
export function standUp({ runtime, recordActivityResult, clearActivityVisit }) {
  const { slots } = runtime;
  if (slots?.spins > 0) recordActivityResult?.("slots", slots.sessionNet, slots.spins);
  if (slots) Object.assign(slots, { spins: 0, sessionNet: 0, spinning: false, history: [], recent: [] });
  clearActivityVisit?.("slots");
}
