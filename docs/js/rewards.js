import { secureRandomInt, TransactionKind } from "./core.js";
import { getTierExperience } from "./rewards-perks.js";
import { onTierRankUp } from "./phone-contacts.js";
import { recordConsumption } from "./intoxication-effects.js";
import { ensureDining } from "./dining.js";

export const SAVE_VERSION_WITH_REWARDS = 3;

/** Lifetime wager thresholds: keep in sync with mandalay_bay/rewards.py and docs/mgm-rewards.md */
export const TIERS = [
  { id: "sapphire", label: "Sapphire", minWagered: 0, comp: null },
  { id: "pearl", label: "Pearl", minWagered: 10_000, comp: "slot_freeplay" },
  { id: "gold", label: "Gold", minWagered: 50_000, comp: "buffet_comp" },
  { id: "platinum", label: "Platinum", minWagered: 200_000, comp: "room_night" },
  { id: "noir", label: "Noir", minWagered: 500_000, comp: "suite_upgrade" },
  { id: "chairman", label: "Chairman", minWagered: 1_000_000, comp: "penthouse_fantasy" },
];

export const COMP_CATALOG = {
  welcome_drink: {
    id: "welcome_drink",
    title: "Welcome Cocktail",
    body: "A drink on the house at Betty's Bar for joining.",
    redeemFlag: "redeemed_welcome_drink",
  },
  slot_freeplay: {
    id: "slot_freeplay",
    title: "$10 Slot Free-Play",
    body: "$10 in chips for the slot aisle, with Pearl tier.",
    redeemFlag: "redeemed_slot_freeplay",
  },
  buffet_comp: {
    id: "buffet_comp",
    title: "Buffet Comp",
    body: "One dining course on the house, with Gold tier.",
    redeemFlag: "redeemed_buffet_comp",
  },
  room_night: {
    id: "room_night",
    title: "Standard Room Night",
    body: "One more night on the house, with Platinum tier.",
    redeemFlag: "redeemed_room_night",
  },
  suite_upgrade: {
    id: "suite_upgrade",
    title: "Suite Upgrade",
    body: "The VIP lounge is open to you, with Noir tier.",
    redeemFlag: "redeemed_suite_upgrade",
  },
  penthouse_fantasy: {
    id: "penthouse_fantasy",
    title: "Penthouse Fantasy Comp",
    body: "The penthouse knows your name, with Chairman tier.",
    redeemFlag: "redeemed_penthouse_fantasy",
  },
};

function nowIso() {
  return new Date().toISOString();
}

export function defaultRewardsState(overrides = {}) {
  const memberId = overrides.memberId ?? `MB-${secureRandomInt(100000, 999999)}`;
  const base = {
    memberId,
    tier: "sapphire",
    lifetimeWagered: 0,
    unlockedComps: ["welcome_drink"],
    redeemedComps: [],
    notifications: [],
    phoneBook: {
      threads: {},
      easterEggs: [],
      introSent: [],
      intoxSecretsSent: false,
      settings: { muted: false, ringtoneId: "classic", smsSound: true },
    },
    ...overrides,
  };
  if (!base.notifications.length) {
    base.notifications.push({
      id: "welcome_enroll",
      title: "Welcome to MGM Rewards",
      body: "Your Sapphire membership is active. Play to earn comps, and collect your welcome cocktail at Betty's Bar.",
      read: false,
      timestamp: nowIso(),
    });
  }
  return base;
}

export function tierForWagered(amount) {
  let current = TIERS[0];
  for (const tier of TIERS) {
    if (amount >= tier.minWagered) current = tier;
  }
  return current;
}

export function nextTier(currentTierId) {
  const idx = TIERS.findIndex((t) => t.id === currentTierId);
  return idx >= 0 && idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
}

export function totalWageredFromWallet(wallet) {
  return wallet?.totalWagered ?? 0;
}

let keptNotes = 0;

/**
 * Track MGM Rewards tier progress and notifications for a PlayerSession.
 */
export class RewardsTracker {
  /**
   * @param {import("./core.js").PlayerSession} session
   * @param {{ onNotify?: (n: object) => void, onTierPromoted?: (tierId: string, prevTierId: string) => void }} [hooks]
   */
  constructor(session, hooks = {}) {
    this.session = session;
    this.onNotify = hooks.onNotify ?? null;
    this.onTierPromoted = hooks.onTierPromoted ?? null;
  }

  ensureRewards() {
    const defaults = defaultRewardsState();
    if (!this.session.rewards) {
      this.session.rewards = defaults;
      return this.session.rewards;
    }
    const rewards = this.session.rewards;
    if (!rewards.memberId) rewards.memberId = defaults.memberId;
    if (!rewards.tier) rewards.tier = defaults.tier;
    if (typeof rewards.lifetimeWagered !== "number") rewards.lifetimeWagered = 0;
    if (!Array.isArray(rewards.unlockedComps)) rewards.unlockedComps = [...defaults.unlockedComps];
    if (!Array.isArray(rewards.redeemedComps)) rewards.redeemedComps = [];
    if (!Array.isArray(rewards.notifications)) rewards.notifications = [...defaults.notifications];
    if (!rewards.phoneBook) {
      rewards.phoneBook = {
        threads: {},
        easterEggs: [],
        introSent: [],
        settings: { muted: false, ringtoneId: "classic", smsSound: true },
      };
    }
    if (!rewards.phoneBook.settings) {
      rewards.phoneBook.settings = { muted: false, ringtoneId: "classic", smsSound: true };
    }
    return rewards;
  }

  /** @returns {object[]} newly created notifications */
  syncFromWallet() {
    const rewards = this.ensureRewards();
    const total = totalWageredFromWallet(this.session.wallet);
    const prev = rewards.lifetimeWagered;
    if (total <= prev) return [];
    rewards.lifetimeWagered = total;
    return this._applyTierProgress(rewards, prev, total);
  }

  /** @returns {object[]} */
  _applyTierProgress(rewards, prevTotal, newTotal) {
    const created = [];
    const prevTier = tierForWagered(prevTotal);
    const newTier = tierForWagered(newTotal);
    if (newTier.id !== prevTier.id) {
      rewards.tier = newTier.id;
      for (const tier of TIERS) {
        if (tier.minWagered <= newTotal && tier.comp && !rewards.unlockedComps.includes(tier.comp)) {
          rewards.unlockedComps.push(tier.comp);
        }
      }
      const compLabel = newTier.comp ? COMP_CATALOG[newTier.comp]?.title : "exclusive offers";
      const exp = getTierExperience(newTier.id);
      const note = {
        id: `tier_${newTier.id}_${Date.now()}`,
        title: `${newTier.label} Tier Unlocked!`,
        body: `You've reached ${newTier.label} status. ${compLabel ? `New comp: ${compLabel}. ` : ""}${exp.tagline}${newTier.id === "gold" || newTier.id === "platinum" ? " Check Connect on your phone for new contacts!" : ""}`,
        read: false,
        timestamp: nowIso(),
      };
      rewards.notifications.unshift(note);
      created.push(note);
      this.onNotify?.(note);
      onTierRankUp(this.session, newTier.id);
      this.onTierPromoted?.(newTier.id, prevTier.id);
    }
    return created;
  }

  unreadCount() {
    const rewards = this.ensureRewards();
    return rewards.notifications.filter((n) => !n.read).length;
  }

  markRead(notificationId) {
    const rewards = this.ensureRewards();
    const note = rewards.notifications.find((n) => n.id === notificationId);
    if (note) note.read = true;
  }

  markAllRead() {
    for (const n of this.ensureRewards().notifications) n.read = true;
  }

  /**
   * Mark a comp redeemed and apply real resort effects (drink, chips, dining credit).
   * Room upgrades / stay extensions are handled by hotel helpers that call this
   * with `quiet`, because whoever asked them for the room tells the guest about it.
   * @returns {false | { ok: true, effectNote?: string }}
   */
  redeemComp(compId, { quiet = false } = {}) {
    const rewards = this.ensureRewards();
    if (!rewards.unlockedComps.includes(compId)) return false;
    if (rewards.redeemedComps.includes(compId)) return false;
    rewards.redeemedComps.push(compId);
    const meta = COMP_CATALOG[compId];
    if (meta?.redeemFlag) {
      this.session.rpg = this.session.rpg ?? {};
      this.session.rpg.flags = this.session.rpg.flags ?? {};
      this.session.rpg.flags[meta.redeemFlag] = true;
      if (compId === "welcome_drink") {
        delete this.session.rpg.flags.has_welcome_drink_comp;
      }
    }

    let effectNote = "";
    if (compId === "welcome_drink") {
      const drink = recordConsumption(this.session, "welcome_cocktail", { source: "comp" });
      effectNote = drink.ok
        ? "Poured, garnished and on its way."
        : "Betty is keeping it for you.";
    } else if (compId === "slot_freeplay") {
      const amount = 10;
      this.session.wallet?.credit?.(amount, "rewards", "Pearl slot free-play", TransactionKind.COMP);
      effectNote = `$${amount} added to your chips. Any machine you like.`;
    } else if (compId === "buffet_comp") {
      const dining = ensureDining(this.session);
      dining.buffetCompCredits = (dining.buffetCompCredits ?? 0) + 1;
      effectNote = "Your next dinner course is on the house, at any restaurant here.";
    }

    if (quiet) return { ok: true, effectNote };
    const note = {
      id: `redeem_${compId}_${Date.now()}`,
      title: meta?.title ?? "Your comp",
      body: effectNote || "It is all yours.",
      read: false,
      timestamp: nowIso(),
    };
    rewards.notifications.unshift(note);
    this.onNotify?.(note);
    return { ok: true, effectNote };
  }

  /** Keep something the guest has just read on screen, without a toast or a badge. */
  keepNote(title, body) {
    this.ensureRewards().notifications.unshift({ id: `note_${Date.now()}_${keptNotes += 1}`, title, body, read: true, timestamp: nowIso() });
  }

  pushNotification(title, body, id = null) {
    const rewards = this.ensureRewards();
    const note = {
      id: id ?? `note_${Date.now()}`,
      title,
      body,
      read: false,
      timestamp: nowIso(),
    };
    rewards.notifications.unshift(note);
    this.onNotify?.(note);
    return note;
  }

  progressToNextTier() {
    const rewards = this.ensureRewards();
    const next = nextTier(rewards.tier);
    if (!next) return { pct: 100, next: null, remaining: 0 };
    const currentTier = tierForWagered(rewards.lifetimeWagered);
    const span = next.minWagered - currentTier.minWagered;
    const into = rewards.lifetimeWagered - currentTier.minWagered;
    const pct = span > 0 ? Math.min(100, Math.round((into / span) * 100)) : 100;
    return { pct, next, remaining: Math.max(0, next.minWagered - rewards.lifetimeWagered) };
  }
}

export function migrateSessionRewards(session, dataVersion) {
  if (!session.rewards) {
    session.rewards = defaultRewardsState();
  }
  const total = totalWageredFromWallet(session.wallet);
  session.rewards.lifetimeWagered = Math.max(session.rewards.lifetimeWagered, total);
  session.rewards.tier = tierForWagered(session.rewards.lifetimeWagered).id;
  for (const tier of TIERS) {
    if (tier.minWagered <= session.rewards.lifetimeWagered && tier.comp && !session.rewards.unlockedComps.includes(tier.comp)) {
      session.rewards.unlockedComps.push(tier.comp);
    }
  }
  if (dataVersion < SAVE_VERSION_WITH_REWARDS && !session.rewards.notifications.length) {
    session.rewards.notifications.push({
      id: "welcome_enroll",
      title: "Welcome to MGM Rewards",
      body: "Your Sapphire membership is active. Play to earn comps!",
      read: false,
      timestamp: nowIso(),
    });
  }
  syncRewardsFlags(session);
}

export function syncRewardsFlags(session) {
  if (!session.rpg) return;
  session.rpg.flags = session.rpg.flags ?? {};
  const rewards = session.rewards;
  if (!rewards) return;
  if (rewards.unlockedComps.includes("welcome_drink") && !rewards.redeemedComps.includes("welcome_drink")) {
    session.rpg.flags.has_welcome_drink_comp = true;
  }
}

export function attachRewardsToSession(session, data) {
  const version = data.version ?? 1;
  if (data.rewards) {
    session.rewards = { ...defaultRewardsState(), ...data.rewards };
    syncRewardsFlags(session);
    return;
  }
  migrateSessionRewards(session, version);
}
