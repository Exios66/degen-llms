import { TransactionKind } from "./core.js";
import { secureRandom } from "./secure-random.js";
import { TIERS, tierForWagered } from "./rewards.js";

/** @typedef {{ id: string, label: string, speedMultiplier: number, tagline: string, monthlyAmortizedCost: string, perks: string[], pitBossLine: string, pitTopupChance: number, pitTopupMin: number, pitTopupMax: number }} TierExperience */

/** @type {Record<string, TierExperience>} */
export const TIER_EXPERIENCE = {
  sapphire: {
    id: "sapphire",
    label: "Sapphire",
    speedMultiplier: 1.0,
    tagline: "You are in. Bring good shoes.",
    monthlyAmortizedCost: "$0 a month. You are the product.",
    perks: [
      "A welcome cocktail from Betty",
      "Every table and machine on the floor",
      "A room of your own, with a balcony",
    ],
    pitBossLine: "Pit bosses nod politely and forget your face.",
    pitTopupChance: 0,
    pitTopupMin: 0,
    pitTopupMax: 0,
  },
  pearl: {
    id: "pearl",
    label: "Pearl",
    speedMultiplier: 0.82,
    tagline: "People here have started to remember your face.",
    monthlyAmortizedCost: "$1,847 a month, waived for playing $10,000",
    perks: [
      "$10 of slot play, once",
      "A cabana by the pool for $160, not $200",
      "Reels, wheels and cards move a little faster",
    ],
    pitBossLine: "I saw that one. Have a little back on me.",
    pitTopupChance: 0.04,
    pitTopupMin: 25,
    pitTopupMax: 75,
  },
  gold: {
    id: "gold",
    label: "Gold",
    speedMultiplier: 0.68,
    tagline: "The rope opens, and somebody knows your drink.",
    monthlyAmortizedCost: "$8,400 a month, waived for liking the buffet",
    perks: [
      "The Velvet Ledger opens its rope for you",
      "One course on us at any restaurant, once",
      "One of Betty's margaritas on the house, every day",
      "Harvey Brief, your lawyer, in your contacts",
    ],
    pitBossLine: "Rough one. Your next few hands are on me.",
    pitTopupChance: 0.08,
    pitTopupMin: 50,
    pitTopupMax: 150,
  },
  platinum: {
    id: "platinum",
    label: "Platinum",
    speedMultiplier: 0.52,
    tagline: "You have a host now. She already knows.",
    monthlyAmortizedCost: "$34,000 a month, waived because Alexandra said so",
    perks: [
      "A night in your room, once",
      "A course on the house, every day",
      "Alexandra Vale, your casino host, in your contacts",
    ],
    pitBossLine: "Good to see you again. Let me take the edge off that.",
    pitTopupChance: 0.14,
    pitTopupMin: 100,
    pitTopupMax: 400,
  },
  noir: {
    id: "noir",
    label: "Noir",
    speedMultiplier: 0.36,
    tagline: "Doors open that you did not know were doors.",
    monthlyAmortizedCost: "$142,000 a month. It never shows on the bill.",
    perks: [
      "The Foundation Room, for Noir and up",
      "A suite, once",
      "A bottle of Cristal at the Velvet Ledger, every day",
    ],
    pitBossLine: "That one hurt to watch. This is from the house.",
    pitTopupChance: 0.22,
    pitTopupMin: 250,
    pitTopupMax: 1200,
  },
  chairman: {
    id: "chairman",
    label: "Chairman",
    speedMultiplier: 0.18,
    tagline: "There is nothing above this. We checked.",
    monthlyAmortizedCost: "$847,000 a month, and nobody has ever asked for it",
    perks: [
      "The penthouse, once",
      "The full evening: your cabana, dinner and a bottle, every day",
      "The fastest tables in the building",
    ],
    pitBossLine: "Consider it a misunderstanding. The chips are back in front of you.",
    pitTopupChance: 0.38,
    pitTopupMin: 500,
    pitTopupMax: 5000,
  },
};

/** What each status can have today. phone-offers.js hands them over. */
export const RESORT_OFFERS = [
  { id: "cabana", title: "A cabana, 20% off", detail: "$160 for the day, not $200.", minTierIndex: 1, action: "Book it for today" },
  { id: "betty_marg", title: "A margarita from Betty", detail: "One on the house at Betty's Bar, every day.", minTierIndex: 2, action: "Have it sent over" },
  { id: "course", title: "A course on the house", detail: "At any of our three restaurants, every day.", minTierIndex: 3, action: "Add it to my next dinner" },
  { id: "bottle", title: "A bottle at the Velvet Ledger", detail: "Cristal, on ice, every day.", minTierIndex: 4, action: "Ask Blair to open one" },
  { id: "evening", title: "The full evening", detail: "Your cabana, a course and a bottle, all at once, every day. It takes the place of those three.", minTierIndex: 5, action: "Arrange all of it" },
];

/** @param {string} tierId */
export function getTierExperience(tierId) {
  return TIER_EXPERIENCE[tierId] ?? TIER_EXPERIENCE.sapphire;
}

/** @param {string} tierId */
export function tierIndex(tierId) {
  const idx = TIERS.findIndex((t) => t.id === tierId);
  return idx >= 0 ? idx : 0;
}

/** @param {string} tierId */
export function getActivityTiming(tierId) {
  const mult = getTierExperience(tierId).speedMultiplier;
  return {
    speedMultiplier: mult,
    slotsReel1: Math.max(80, Math.round(350 * mult)),
    slotsReel2: Math.max(160, Math.round(700 * mult)),
    slotsReel3: Math.max(240, Math.round(1050 * mult)),
    rouletteSpin: Math.max(200, Math.round(1200 * mult)),
    lotteryBallStep: Math.max(100, Math.round(220 * mult)),
    lotteryScratch: Math.max(350, Math.round(850 * mult)),
  };
}

/** @param {import("./core.js").PlayerSession} session */
export function rewardsTierId(session) {
  const wagered = session.rewards?.lifetimeWagered ?? 0;
  return tierForWagered(wagered).id;
}

/** Games a pit boss watches: the table games and the slot floor. */
export const PIT_BOSS_ACTIVITIES = new Set(["blackjack", "holdem", "roulette", "craps", "slots"]);

/**
 * Pit boss may comp free-play chips when you leave a pit game down. One roll
 * in [0, 1) decides both the chance and the amount (same shape as
 * mandalay_bay/rewards_perks.py maybe_pit_boss_topup), and the comp never
 * exceeds the loss, so walking away cannot turn a sitting into profit.
 * @param {import("./core.js").PlayerSession} session
 * @param {string} activityId
 * @param {number} lossAmount
 * @param {number} [roll] uniform in [0, 1); defaults to the CSPRNG
 * @returns {{ amount: number, line: string } | null}
 */
export function maybePitBossTopUp(session, activityId, lossAmount, roll = secureRandom()) {
  if (!(lossAmount > 0) || !PIT_BOSS_ACTIVITIES.has(activityId)) return null;
  const exp = getTierExperience(rewardsTierId(session));
  if (exp.pitTopupChance <= 0 || exp.pitTopupMax <= 0 || roll >= exp.pitTopupChance) return null;
  const span = exp.pitTopupMax - exp.pitTopupMin;
  const amountRoll = Math.min(0.999999, roll / exp.pitTopupChance);
  const amount = Math.min(Math.floor(lossAmount), exp.pitTopupMin + Math.floor(amountRoll * (span + 1)));
  if (amount <= 0) return null;
  session.wallet.credit(amount, "pit_boss", `From the pit boss: ${activityId}`, TransactionKind.COMP);
  return {
    amount,
    line: `Pit boss comp: $${amount.toLocaleString()} back in front of you. "${exp.pitBossLine}"`,
  };
}

/** @param {string} tierId */
export function applyTierSpeedCss(tierId) {
  const mult = getTierExperience(tierId).speedMultiplier;
  document.documentElement.style.setProperty("--rewards-speed-mult", String(mult));
}
