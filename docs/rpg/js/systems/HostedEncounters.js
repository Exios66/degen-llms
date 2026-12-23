import { MACHINES } from "../../../js/slots.js";

/**
 * Encounter ids that mount a shared terminal screen instead of a bespoke
 * mini-game. `view` is the entry renderer; `stakeFor` sends the player
 * through the shared stake-tier picker first, exactly like the terminal.
 */
export const HOSTED_ENCOUNTERS = {
  // ── Hotel tower ──────────────────────────────────────────────────────────
  hotel: { view: "hotel-lobby", activityId: "hotel", title: "Mandalay Bay Hotel" },
  hotel_front_desk: { view: "hotel-front-desk", activityId: "hotel", title: "Front Desk" },
  hotel_dining: { view: "hotel-dining", activityId: "dining", title: "Resort Dining" },
  restaurant_aureole: { view: "hotel-dining", activityId: "dining", title: "Aureole", venueId: "aureole" },
  restaurant_border_grill: { view: "hotel-dining", activityId: "dining", title: "Border Grill", venueId: "border_grill" },
  restaurant_stripsteak: { view: "hotel-dining", activityId: "dining", title: "Stripsteak", venueId: "stripsteak" },
  hotel_room: { view: "hotel-room", activityId: "hotel", title: "Your room" },
  hotel_minibar: { view: "hotel-room-minibar", activityId: "hotel", title: "Minibar" },
  hotel_hallway: { view: "hotel-hallway", activityId: "hotel", title: "Guest Floor" },
  guest_directory: { view: "hotel-guest-directory", title: "Guest Directory" },

  // ── Pool complex ─────────────────────────────────────────────────────────
  pool: { view: "pool-complex", activityId: "pool_complex", zoneId: "hub", title: "Mandalay Beach" },
  pool_wave: { view: "pool-wave", activityId: "pool_complex", zoneId: "wave_pool", title: "Wave Pool" },
  pool_hot_tubs: { view: "pool-hot-tubs", activityId: "pool_complex", zoneId: "hot_tubs", title: "Hot Tubs" },
  pool_cabanas: { view: "pool-cabanas", activityId: "pool_complex", zoneId: "cabanas", title: "Cabanas" },
  pool_reef: { view: "pool-reef", activityId: "pool_complex", zoneId: "shark_reef", title: "Shark Reef" },
  pool_beach_club: { view: "pool-beach-club", activityId: "pool_complex", zoneId: "beach_club", title: "Beach Club" },
  pool_rave: { view: "pool-rave", activityId: "pool_complex", zoneId: "beach_rave", title: "Moonlight Rave" },
  pool_events: { view: "pool-events", activityId: "pool_complex", zoneId: "events", title: "Pool Events" },

  // ── Shops and bars ───────────────────────────────────────────────────────
  amenities: { view: "casino-floor", activityId: "amenities", title: "Resort Amenities" },
  shops: { view: "mall-lobby", activityId: "amenities", title: "Mandalay Place" },
  trading_desk: { view: "trading-desk", activityId: "trading_desk", stakeFor: "trading_desk", title: "Trading Desk" },
  spa_treatments: { view: "spa-menu", title: "Spa Mandalay" },
  fight_night: { view: "fight-night", activityId: "sportsbook", stakeFor: "sportsbook", title: "Fight Night" },
  arcade: { view: "arcade-menu", activityId: "arcade", title: "Arcade Alley" },
  mall_bag: { view: "mall-bag", title: "Shopping Bag" },
  bar: { view: "bar-select", activityId: "bar", title: "Bars" },
  bar_eyecandy: { view: "bar-menu", activityId: "bar", title: "Eyecandy", venueId: "eyecandy" },
  bar_big_chill: { view: "bar-menu", activityId: "bar", title: "Big Chill", venueId: "big_chill" },
  bar_rhythm: { view: "bar-menu", activityId: "bar", title: "Rhythm & Riffs", venueId: "rhythm_riiffs" },
  bar_betty: { view: "bar-menu", activityId: "bar", title: "Betty's Bar", venueId: "betty_bar" },
  bar_skyfall: { view: "bar-menu", activityId: "bar", title: "Skyfall Lounge", venueId: "skyfall_lounge" },
  bar_velvet: { view: "bar-menu", activityId: "bar", title: "Ledger Bar", venueId: "velvet_ledger" },
  bar_beach_club: { view: "pool-beach-club", activityId: "bar", title: "Beach Club Bar", venueId: "pool_beach_club" },
  bar_foundation: { view: "foundation-room", activityId: "bar", title: "Foundation Bar", venueId: "foundation_room" },

  // ── Gambling floors ──────────────────────────────────────────────────────
  blackjack: { view: "blackjack-menu", activityId: "blackjack", stakeFor: "blackjack", title: "Blackjack" },
  holdem: { view: "holdem-menu", activityId: "holdem", stakeFor: "holdem", title: "Texas Hold'em" },
  roulette: { view: "roulette", activityId: "roulette", stakeFor: "roulette", title: "Roulette" },
  slots: { view: "slots-menu", activityId: "slots", stakeFor: "slots", title: "Slot Floor" },
  slots_fortune: { view: "slots-play", activityId: "slots", stakeFor: "slots", machineId: "fortune", title: "Fortune Reels" },
  slots_high_roller: { view: "slots-play", activityId: "slots", stakeFor: "slots", machineId: "high_roller", title: "High Roller" },
  craps: { view: "craps", activityId: "craps", stakeFor: "craps", title: "Craps Pit" },
  lottery: { view: "lottery", activityId: "lottery", stakeFor: "lottery", title: "Lottery Counter" },
  sportsbook: { view: "sportsbook", activityId: "sportsbook", stakeFor: "sportsbook", title: "Race & Sports Book" },
  predictions: { view: "sportsbook", activityId: "sportsbook", stakeFor: "sportsbook", tab: "predictions", title: "Prediction Markets" },
  horse_racing: { view: "horse-racing", activityId: "horse_racing", stakeFor: "horse_racing", title: "Horse Racing" },
  horse_stables: { view: "horse-stables", activityId: "horse_stables", title: "Stables" },
  dressage: { view: "dressage", activityId: "dressage", stakeFor: "dressage", title: "Dressage" },
  jumper: { view: "jumper", activityId: "jumper", stakeFor: "jumper", title: "Show Jumping" },

  // ── Money and meta ───────────────────────────────────────────────────────
  cashier: { view: "cashier", activityId: "cashier", title: "Cashier Cage" },
  bank: { view: "bank-account", title: "Off-Strip Bank" },
  stats: { view: "stats", title: "Player Stats" },
  staff_manifest: { view: "staff-manifest", title: "Staff Manifest" },

  // ── Gated venues ─────────────────────────────────────────────────────────
  high_limit_salon: { view: "high-limit-salon", title: "High Limit Salon" },
  foundation_room_lounge: { view: "foundation-room", title: "Foundation Room" },
  gentlemans_club: { view: "gentlemans-club", activityId: "gentlemans_club", title: "The Velvet Ledger" },
};

/** Prime host runtime state an entry view depends on (e.g. the chosen machine). */
export function prepareHostedState(runtime, spec) {
  if (spec.machineId) {
    const machine = MACHINES.find((m) => m.id === spec.machineId) ?? MACHINES[0];
    runtime.slots = {
      machine,
      sessionNet: 0,
      spins: 0,
      spinning: false,
      lastWin: false,
      lastReels: null,
      lastMessage: null,
      tier: runtime.stakeTier,
    };
  }
}
