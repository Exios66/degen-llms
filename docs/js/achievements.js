/**
 * Achievements. They belong to the person playing in this browser, like a
 * platform account, so guest visits and every save slot count towards them.
 *
 * Games report facts with `track(event, data)`; nothing here changes odds or chips.
 */
const KEY = "mandalay-achievements";
const TABLES = ["blackjack", "holdem", "roulette", "craps", "slots", "sportsbook", "lottery", "horse_racing", "trading_desk", "dressage", "jumper"];

const total = (key, n) => (s) => (s.totals[key] ?? 0) >= n;

/** test(state) decides; `goal` gives a progress bar where one makes sense. */
export const ACHIEVEMENTS = [
  { id: "first_bet", name: "First Chip In", text: "Settle your first wager.", test: total("bets", 1) },
  { id: "hundred_bets", name: "Regular", text: "Settle 100 wagers.", test: total("bets", 100), goal: ["bets", 100] },
  { id: "thousand_bets", name: "Part of the Furniture", text: "Settle 1,000 wagers.", test: total("bets", 1000), goal: ["bets", 1000] },
  { id: "first_win", name: "Beginner's Luck", text: "Walk away from a game ahead.", test: total("wins", 1) },
  { id: "pit_tour", name: "Pit Tour", text: "Play blackjack, Hold'em, roulette and craps.", test: (s) => ["blackjack", "holdem", "roulette", "craps"].every((g) => s.games.includes(g)) },
  { id: "every_game", name: "Full House Tour", text: "Play every game in the casino.", test: (s) => TABLES.every((g) => s.games.includes(g)), goal: ["games", TABLES.length] },
  { id: "natural", name: "Natural", text: "Be dealt a blackjack.", test: total("natural", 1) },
  { id: "double_win", name: "Down for Double", text: "Win a hand you doubled.", test: total("double_win", 1) },
  { id: "book_strategy", name: "By the Book", text: "Play 25 blackjack decisions in a row that match basic strategy.", test: total("book_streak_best", 25), goal: ["book_streak_best", 25] },
  { id: "straight_up", name: "Straight Up", text: "Hit a single number at roulette.", test: total("straight_up", 1) },
  { id: "hot_shooter", name: "Hot Shooter", text: "Make three points in one craps roll.", test: total("points_made_best", 3), goal: ["points_made_best", 3] },
  { id: "hard_way", name: "The Hard Way", text: "Win a hardway bet.", test: total("hardway", 1) },
  { id: "royal", name: "Royal Treatment", text: "Win a Hold'em pot with a straight flush or better.", test: total("straight_flush", 1), hidden: true },
  { id: "bluff", name: "Nothing Personal", text: "Win a Hold'em pot because everyone folded.", test: total("uncontested", 1) },
  { id: "bonus_round", name: "Bonus Round", text: "Trigger a feature on a slot machine.", test: total("slot_feature", 1) },
  { id: "jackpot", name: "Hand Pay", text: "Win a jackpot on the slots.", test: total("jackpot", 1), hidden: true },
  { id: "every_slot", name: "Aisle Walker", text: "Spin ten different slot machines.", test: (s) => (s.sets.slots?.length ?? 0) >= 10, goal: ["set:slots", 10] },
  { id: "photo_finish", name: "Winner's Circle", text: "Cash a winning race ticket.", test: total("race_win", 1) },
  { id: "parlay", name: "Longshot", text: "Cash a sports or race ticket at +500 or better.", test: total("longshot", 1) },
  { id: "scratcher", name: "Silver Fingernail", text: "Win on a scratch ticket.", test: total("scratch_win", 1) },
  { id: "closing_bell", name: "Closing Bell", text: "Close a trade in profit.", test: total("trade_win", 1) },
  { id: "arcade", name: "Insert Coin", text: "Play a cabinet in Arcade Alley.", test: total("arcade", 1) },
  { id: "big_win", name: "Table's Watching", text: "Win $10,000 or more on one bet.", test: (s) => s.biggest >= 10_000, goal: ["biggest", 10_000] },
  { id: "bankroll", name: "Six Figures", text: "Hold $100,000 in chips.", test: (s) => s.peak >= 100_000, goal: ["peak", 100_000] },
  { id: "bust", name: "The House Remembers", text: "Lose your last chip.", test: total("bust", 1), hidden: true },
  { id: "tier_gold", name: "Going for Gold", text: "Reach Gold in the players' club.", test: (s) => ["gold", "platinum", "noir", "chairman"].includes(s.tier) },
  { id: "tier_chairman", name: "Chairman of the Boardwalk", text: "Reach Chairman tier.", test: (s) => s.tier === "chairman" },
  { id: "checked_in", name: "Do Not Disturb", text: "Find your own room upstairs.", test: total("visit:guest_room", 1) },
  { id: "dinner", name: "Table for One", text: "Finish a meal at a resort restaurant.", test: total("meal", 1) },
  { id: "shark", name: "Eye to Eye", text: "Visit the reef.", test: total("visit:shark_reef", 1) },
  { id: "walk_strip", name: "Blue Hour", text: "Step out onto the Strip.", test: total("visit:strip_sidewalk", 1) },
  { id: "explorer", name: "Knows a Shortcut", text: "Visit 20 rooms of the resort.", test: (s) => (s.sets.rooms?.length ?? 0) >= 20, goal: ["set:rooms", 20] },
  { id: "all_rooms", name: "Keys to the Building", text: "Visit all 33 rooms.", test: (s) => (s.sets.rooms?.length ?? 0) >= 33, goal: ["set:rooms", 33] },
  { id: "secret", name: "Something in the Wall", text: "Find a secret.", test: total("egg", 1) },
  { id: "quest", name: "Friend of the House", text: "Finish a quest.", test: total("quest", 1) },
  { id: "read_odds", name: "Reads the Fine Print", text: "Look up the odds of three different games.", test: (s) => (s.sets.odds?.length ?? 0) >= 3, goal: ["set:odds", 3] },
];

const blank = () => ({ earned: {}, totals: {}, sets: {}, games: [], biggest: 0, peak: 0, tier: "sapphire" });

function load() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return blank();
  }
}

let state = load();
let announce = () => {};
let saveTimer = null;

/** Called with each achievement as it is earned. */
export function onAchievement(listener) {
  announce = listener;
}

function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  }, 250);
}

const add = (key, n = 1) => { state.totals[key] = (state.totals[key] ?? 0) + n; };
const raise = (key, n) => { state.totals[key] = Math.max(state.totals[key] ?? 0, n); };
const collect = (set, value) => {
  const items = (state.sets[set] ??= []);
  if (!items.includes(value)) items.push(value);
};

const HANDLERS = {
  /** One settled sitting: { activity, net, bets }. */
  result: ({ activity, net, bets = 1 }) => {
    add("bets", bets);
    if (net > 0) add("wins");
    if (!state.games.includes(activity)) state.games.push(activity);
  },
  /** One settled bet that came out ahead. */
  won: ({ amount }) => { state.biggest = Math.max(state.biggest, amount); },
  balance: ({ chips }) => {
    state.peak = Math.max(state.peak, chips);
    if (chips <= 0) raise("bust", 1);
  },
  tier: ({ tier }) => { state.tier = tier; },
  room: ({ map }) => { collect("rooms", map); raise(`visit:${map}`, 1); },
  slot: ({ machine }) => collect("slots", machine),
  odds: ({ game }) => collect("odds", game),
  best: ({ key, value }) => raise(key, value),
};

/** Report something that happened. Events with no handler above are counted by name. */
export function track(event, data = {}) {
  if (HANDLERS[event]) HANDLERS[event](data);
  else add(event);
  for (const item of ACHIEVEMENTS) {
    if (state.earned[item.id] || !item.test(state)) continue;
    state.earned[item.id] = new Date().toISOString();
    announce(item);
  }
  save();
}

/**
 * Report what one hand, spin, roll or ticket won, once the player has seen it.
 * @param {number} net what the whole play came out ahead
 * @param {number[]} [profits] each bet in it, when it held several: a win counts
 *   as one bet's, and only as far as the other bets did not eat it up
 */
export function trackWin(net, profits = [net]) {
  const amount = Math.min(net, Math.max(0, ...profits));
  if (amount > 0) track("won", { amount });
}

/** Every achievement with whether it is earned and how far along it is. */
export function achievementList() {
  return ACHIEVEMENTS.map((item) => {
    const [key, max] = item.goal ?? [];
    let value = 0;
    if (key === "games") value = state.games.length;
    else if (key === "biggest" || key === "peak") value = state[key];
    else if (key?.startsWith("set:")) value = state.sets[key.slice(4)]?.length ?? 0;
    else if (key) value = state.totals[key] ?? 0;
    return { ...item, earnedAt: state.earned[item.id] ?? null, value: Math.min(value, max ?? 0), max: max ?? null };
  });
}
