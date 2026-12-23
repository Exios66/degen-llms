/**
 * Arcade Alley's cabinets and prize counter. Mirrored for the terminal game in
 * mandalay_bay/arcade_catalog.py.
 *
 * What a run is worth: at a cabinet's `par` score it pays its full run of
 * tickets (one per chip the play cost) and half the coin back, and nothing goes
 * higher than that. The best chip prize gives about 0.42 chips a ticket, so
 * even a perfect player hands the house a little on every coin.
 */
export const ARCADE_GAMES = [
  {
    id: "strip_cross",
    title: "Strip Cross",
    classic: "Road crossing",
    blurb: "Six lanes of taxis, one lagoon, five hotel doors. Get everyone home before the signal changes.",
    cost: 5,
    par: 1500,
    accent: "#f7669a",
    keys: [["Arrow keys", "Hop one square"]],
    touch: [["Tap", "Hop forward"], ["Swipe", "Hop that way"]],
    tips: ["Fill all five doors to reach the next block.", "The faster you cross, the more the door pays.", "Flamingos sink from the second block on."],
    house: [["Dolores", 6240, 5], ["Big Sal", 4180, 4], ["Marguerite", 2950, 3], ["Teddy B", 1890, 2], ["Room 1412", 820, 1]],
  },
  {
    id: "neon_invaders",
    title: "Neon Invaders",
    classic: "Shooter",
    blurb: "The old signs are coming home, and they are not happy. Hold the Strip with one searchlight truck.",
    cost: 10,
    par: 5000,
    accent: "#34c3bf",
    keys: [["Left and right", "Drive the truck"], ["Space", "Fire, or hold to keep firing"]],
    touch: [["Drag, or the arrows", "Drive the truck"], ["Round button", "Fire, or hold to keep firing"]],
    tips: ["A shot that hits before the last one lands keeps your streak.", "The hotel shields wear away from both sides.", "Signs start to dive from the third wave."],
    house: [["Neon Ray", 38600, 7], ["Dolores", 21450, 5], ["Ticket Tom", 12300, 4], ["Big Sal", 6900, 3], ["Kiki", 3200, 2]],
  },
  {
    id: "high_roller_breakout",
    title: "High-Roller Breakout",
    classic: "Brick breaker",
    blurb: "A clay chip, a leather rail and eight walls of cards to knock down.",
    cost: 10,
    par: 5000,
    accent: "#e2ac4a",
    keys: [["Left and right, or mouse", "Slide the rail"], ["Space", "Launch, or fire the laser rail"]],
    touch: [["Drag", "Slide the rail"], ["Tap", "Launch, or fire the laser rail"]],
    tips: ["Catch the chip near the end of the rail for a steeper angle.", "Silver bricks take three hits. Brass never breaks.", "Knock out several bricks between catches for a bigger combo."],
    house: [["Marguerite", 24800, 7], ["Big Sal", 15200, 5], ["Neon Ray", 9400, 4], ["Dolores", 5600, 3], ["Teddy B", 2700, 1]],
  },
  {
    id: "showgirl_beat",
    title: "Showgirl Beat",
    classic: "Rhythm",
    blurb: "Three revue numbers, four lanes and a full house. Hit the notes as they cross the line.",
    cost: 15,
    par: 6000,
    accent: "#ff7a5c",
    keys: [["D F J K", "The four lanes, or use 1 to 4"]],
    touch: [["Tap a lane", "Play its note as it lands"]],
    tips: ["Longer streaks multiply every note, up to four times.", "Guessing breaks your streak, so wait for the note.", "If the crowd meter empties, the curtain comes down."],
    house: [["Kiki", 9720, 3], ["Dolores", 8150, 3], ["Miss Velvet", 6480, 2], ["Ticket Tom", 4300, 2], ["Big Sal", 1960, 1]],
  },
];

export const REDEEM_OFFERS = [
  { id: "welcome_refill", label: "Welcome drink refill", text: "Puts the welcome cocktail back on your Rewards card.", costTickets: 25, kind: "flag", flag: "arcade_drink_refill" },
  { id: "slot_voucher", label: "Free-spin voucher", text: "One slot spin on the house.", costTickets: 40, kind: "flag", flag: "arcade_slot_voucher" },
  { id: "chips_50", label: "50 chips", text: "Casino chips, good anywhere in the resort.", costTickets: 125, kind: "chips", amount: 50 },
  { id: "chips_150", label: "150 chips", text: "Three stacks for a little less.", costTickets: 360, kind: "chips", amount: 150 },
  { id: "keepsake_token", label: "Brass alley token", text: "Heavier than it looks.", costTickets: 30, kind: "flag", flag: "arcade_keepsake_token", keepsake: true },
  { id: "keepsake_dice", label: "Fuzzy dice", text: "For a car you left with the valet.", costTickets: 60, kind: "flag", flag: "arcade_keepsake_dice", keepsake: true },
  { id: "keepsake_globe", label: "Strip snow globe", text: "It has never snowed like this.", costTickets: 110, kind: "flag", flag: "arcade_keepsake_globe", keepsake: true },
  { id: "keepsake_flamingo", label: "Neon flamingo", text: "Hums a little. That is normal.", costTickets: 180, kind: "flag", flag: "arcade_keepsake_flamingo", keepsake: true },
  { id: "keepsake_shark", label: "Plush reef shark", text: "The one everybody points at.", costTickets: 300, kind: "flag", flag: "arcade_keepsake_shark", keepsake: true },
];

export function getArcadeGame(id) {
  return ARCADE_GAMES.find((g) => g.id === id) ?? null;
}

/** Tickets for a finished run: one per `per` points, two more for a clear, never above `cap`. */
export function ticketsFromScore(score, { cleared = false, per = 100, cap = Infinity } = {}) {
  return Math.min(cap, Math.floor(Math.max(0, score) / per) + (cleared ? 2 : 0));
}

/** Chips back from a share of the coin, 0 to one half. */
export function payoutFromMult(cost, mult) {
  return Math.floor(cost * Math.max(0, Math.min(0.5, Number(mult) || 0)));
}

/** What a run on this cabinet earns. */
export function runPrize(game, { score, cleared = false }) {
  return {
    tickets: ticketsFromScore(score, { cleared, per: game.par / game.cost, cap: game.cost }),
    payout: payoutFromMult(game.cost, (0.5 * Math.max(0, score)) / game.par),
  };
}
