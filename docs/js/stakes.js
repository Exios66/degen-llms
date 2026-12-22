/** Keep in sync with mandalay_bay/stakes.py */

export const T401K_MIN = 542;
export const T401K_MAX = 6500;
export const NO_LIMIT_MIN = 2500;

export const STAKE_TIERS = {
  penny: {
    id: "penny",
    name: "Penny & Low Limit",
    description: "From $1. Slots go up to $25 a spin; tables have no maximum.",
    minBet: 1,
    maxBet: 25,
  },
  standard: {
    id: "standard",
    name: "Standard",
    description: "From $5. Slots go up to $100 a spin; tables have no maximum.",
    minBet: 5,
    maxBet: 100,
  },
  high_limit: {
    id: "high_limit",
    name: "High Limit",
    description: "From $25. Slots go up to $500 a spin; tables have no maximum.",
    minBet: 25,
    maxBet: 500,
  },
  "401k_contribution": {
    id: "401k_contribution",
    name: "401K Contribution",
    description: `A month of the average 401(k) deferral: from $${T401K_MIN.toLocaleString()}. Slots go up to $${T401K_MAX.toLocaleString()}, a year of it.`,
    minBet: T401K_MIN,
    maxBet: T401K_MAX,
  },
  no_limit: {
    id: "no_limit",
    name: "High Roller / No Limit",
    description: "From $2,500, with no maximum but your bankroll.",
    minBet: NO_LIMIT_MIN,
    maxBet: null,
  },
};

export const TIER_ORDER = [
  "penny",
  "standard",
  "high_limit",
  "401k_contribution",
  "no_limit",
];

export function getTier(tierId) {
  return STAKE_TIERS[tierId] ?? STAKE_TIERS.penny;
}

export function tierUsesSalonLimits(tier) {
  return tier.id === "401k_contribution" || tier.id === "no_limit";
}

export function effectiveTableStakes(tier, balance, activityMin = 1) {
  // Table games (blackjack, etc.): no table max — wager up to bankroll.
  const minBet = Math.max(activityMin, tier.minBet);
  const maxBet = balance;
  return { minBet, maxBet: Math.max(minBet, maxBet) };
}

export function effectiveSlotStakes(machine, tier, balance) {
  const minBet = Math.max(machine.minBet, tier.minBet);
  let maxBet;
  if (tier.maxBet == null) {
    maxBet = balance;
  } else if (tierUsesSalonLimits(tier)) {
    maxBet = Math.min(tier.maxBet, balance);
  } else {
    maxBet = Math.min(machine.maxBet, tier.maxBet, balance);
  }
  return { minBet, maxBet: Math.max(minBet, maxBet) };
}

export function formatStakeRange(minBet, maxBet, { noCap = false } = {}) {
  if (noCap || maxBet >= 1_000_000) {
    return `${minBet.toLocaleString()}+ chips (no limit)`;
  }
  if (minBet === maxBet) {
    return `${minBet.toLocaleString()} chips`;
  }
  return `${minBet.toLocaleString()}-${maxBet.toLocaleString()} chips`;
}

/**
 * The bet that plays for a machine's progressive at a tier. It belongs to the
 * machine and the tier, so being short of chips never makes a small bet qualify.
 */
export function jackpotQualifyingBet(machine, tier) {
  const minBet = Math.max(machine.minBet, tier.minBet);
  if (tier.maxBet == null) return Math.max(minBet, machine.maxBet);
  if (tierUsesSalonLimits(tier)) return Math.max(minBet, tier.maxBet);
  return Math.max(minBet, Math.min(machine.maxBet, tier.maxBet));
}

/** Lottery prize multiplier for each tier. Slot machines change their reel strips instead. */
export const TIER_PAYOUT_BOOST = {
  penny:             1.0,
  standard:          2.0,
  high_limit:        4.0,
  "401k_contribution": 8.0,
  no_limit:         15.0,
};

/** Returns the payout boost for a given tier id (1.0 if unknown). */
export function getTierPayoutBoost(tierId) {
  return TIER_PAYOUT_BOOST[tierId] ?? 1.0;
}
