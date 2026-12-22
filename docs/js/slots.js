/**
 * The slot machines and the engine that plays them.
 * Mirrored in mandalay_bay/activities/slots.py: after changing a machine run
 * scripts/export_slots_catalog.mjs, and change the rules on both sides.
 *
 * Every reel is a virtual strip of a few hundred stops. The glass and the
 * paytable never change; a stake tier only changes how many of those stops are
 * blank, which is how a real floor pays more on the dollar machines than on
 * the penny ones.
 */
import { secureRandomInt } from "./secure-random.js";
import { TIER_ORDER } from "./stakes.js";

/** `weight` is stops on the strip. `code` stands in where three letters of the name clash. */
const sym = (name, display, weight, code) => (code ? { name, display, weight, code } : { name, display, weight });
const blanks = (...stops) => Object.fromEntries(TIER_ORDER.map((id, i) => [id, stops[i]]));

export const MACHINES = [
  {
    id: "fortune", name: "Mandalay Fortune", minBet: 5, maxBet: 50,
    tagline: "The house classic. Sevens, bells and a forgiving cherry.",
    symbols: [
      sym("seven", "7", 39), sym("diamond", "💎", 52), sym("bar", "BAR", 84), sym("bell", "🔔", 68),
      sym("cherry", "🍒", 94), sym("lemon", "🍋", 50),
    ],
    paytable: {
      "seven|seven|seven": 200, "diamond|diamond|diamond": 100, "bell|bell|bell": 50, "bar|bar|bar": 30,
      "cherry|cherry|cherry": 20, "cherry|cherry": 4, cherry: 1,
    },
    blankStops: blanks(110, 98, 95, 94, 93),
    cherryRules: true, homeOnly: true,
  },
  {
    id: "high_roller", name: "High Roller", minBet: 25, maxBet: 500,
    tagline: "The same honest reels as Fortune, cut for bigger bets.",
    symbols: [
      sym("seven", "7", 39), sym("diamond", "💎", 52), sym("bar", "BAR", 84), sym("bell", "🔔", 68),
      sym("cherry", "🍒", 94), sym("lemon", "🍋", 50),
    ],
    paytable: {
      "seven|seven|seven": 200, "diamond|diamond|diamond": 100, "bell|bell|bell": 50, "bar|bar|bar": 30,
      "cherry|cherry|cherry": 20, "cherry|cherry": 4, cherry: 1,
    },
    blankStops: blanks(110, 98, 95, 94, 93),
    cherryRules: true,
  },
  {
    id: "megabucks", name: "Megabucks", minBet: 1, maxBet: 3,
    tagline: "The big one. Three megabucks at the qualifying bet take the pool.",
    symbols: [
      sym("megabuck", "💵", 3), sym("seven", "7", 43), sym("bar", "BAR", 75), sym("bell", "🔔", 82),
      sym("cherry", "🍒", 87), sym("lemon", "🍋", 50),
    ],
    paytable: {
      "megabuck|megabuck|megabuck": 1000, "seven|seven|seven": 200, "bar|bar|bar": 50, "bell|bell|bell": 40,
      "cherry|cherry|cherry": 25, "megabuck|megabuck": 25, "cherry|cherry": 5, megabuck: 3, cherry: 1,
    },
    blankStops: blanks(184, 164, 153, 150, 149),
    progressive: true, progressivePoolId: "megabucks", progressiveSeed: 1000000, progressiveContributionRate: 0.03,
    jackpotKey: "megabuck|megabuck|megabuck", jackpotRequiresMaxBet: true,
    cherryRules: true,
  },
  {
    id: "wheel_of_fortune", name: "Wheel of Fortune", minBet: 1, maxBet: 25,
    tagline: "Three SPIN symbols send you up to the wheel.",
    symbols: [
      sym("wheel", "🎡", 24), sym("diamond", "💎", 35), sym("bar", "BAR", 56), sym("bell", "🔔", 66),
      sym("cherry", "🍒", 79), sym("lemon", "🍋", 20), sym("spin", "SPIN", 110),
    ],
    paytable: {
      "wheel|wheel|wheel": 500, "diamond|diamond|diamond": 200, "bar|bar|bar": 60, "bell|bell|bell": 40,
      "cherry|cherry|cherry": 25, "cherry|cherry": 5, cherry: 1,
    },
    blankStops: blanks(113, 101, 98, 97, 96),
    feature: {
      kind: "wheel", name: "The Wheel", key: "spin|spin|spin",
      segments: [150, 8, 20, 12, 40, 6, 15, 10, 75, 8, 25, 12, 30, 6, 15, 20, 50, 8, 15, 12, 30, 10, 15, 8],
    },
    cherryRules: true,
  },
  {
    id: "blazin_7s", name: "Blazin' 7s", minBet: 1, maxBet: 25,
    tagline: "Three flaming sevens pay 400 times your bet.",
    symbols: [
      sym("seven", "7", 30), sym("bar", "BAR", 69), sym("bell", "🔔", 85), sym("cherry", "🍒", 84),
      sym("lemon", "🍋", 50), sym("diamond", "💎", 52),
    ],
    paytable: {
      "seven|seven|seven": 400, "diamond|diamond|diamond": 100, "bar|bar|bar": 50, "bell|bell|bell": 30,
      "cherry|cherry|cherry": 20, "cherry|cherry": 7, cherry: 1,
    },
    blankStops: blanks(127, 115, 112, 111, 110),
    cherryRules: true,
  },
  {
    id: "buffalo_gold", name: "Buffalo Gold", minBet: 1, maxBet: 50,
    tagline: "Three gold coins start ten free games, with every win paid four times over.",
    symbols: [
      sym("buffalo", "🦬", 22), sym("gold", "🥇", 35), sym("sunset", "🌅", 47), sym("eagle", "🦅", 55),
      sym("ace", "A", 52), sym("king", "K", 113), sym("freecoin", "🪙", 110),
    ],
    paytable: {
      "buffalo|buffalo|buffalo": 300, "gold|gold|gold": 150, "sunset|sunset|sunset": 75,
      "eagle|eagle|eagle": 50, "ace|ace|ace": 25, "buffalo|buffalo": 10, "ace|ace": 5, "king|king": 3,
      king: 1,
    },
    blankStops: blanks(71, 61, 58, 57, 56),
    feature: {
      kind: "freeGames", name: "Free Games", key: "freecoin|freecoin|freecoin",
      games: 10, multiplier: 4, atLeast: 10,
    },
  },
  {
    id: "monte_carlo", name: "Monte Carlo", minBet: 1, maxBet: 5,
    tagline: "Riviera manners, and a jackpot shared with Super Spin.",
    symbols: [
      sym("crown", "👑", 5), sym("diamond", "💎", 52), sym("bar", "BAR", 70), sym("bell", "🔔", 82),
      sym("cherry", "🍒", 81), sym("lemon", "🍋", 50),
    ],
    paytable: {
      "crown|crown|crown": 250, "diamond|diamond|diamond": 125, "bar|bar|bar": 60, "bell|bell|bell": 40,
      "cherry|cherry|cherry": 25, "cherry|cherry": 7, cherry: 1,
    },
    blankStops: blanks(174, 162, 150, 146, 145),
    progressive: true, progressivePoolId: "mandalay_linked", progressiveSeed: 250000, progressiveContributionRate: 0.025,
    jackpotKey: "crown|crown|crown", jackpotRequiresMaxBet: true,
    cherryRules: true,
  },
  {
    id: "super_spin", name: "Super Spin", minBet: 1, maxBet: 5,
    tagline: "Three stars take the jackpot it shares with Monte Carlo.",
    symbols: [
      sym("star", "⭐", 5), sym("seven", "7", 42), sym("bar", "BAR", 71), sym("bell", "🔔", 83),
      sym("cherry", "🍒", 87), sym("lemon", "🍋", 50),
    ],
    paytable: {
      "star|star|star": 500, "seven|seven|seven": 225, "bar|bar|bar": 60, "bell|bell|bell": 40,
      "cherry|cherry|cherry": 25, "cherry|cherry": 5, cherry: 1,
    },
    blankStops: blanks(179, 166, 154, 151, 150),
    progressive: true, progressivePoolId: "mandalay_linked", progressiveSeed: 250000, progressiveContributionRate: 0.025,
    jackpotKey: "star|star|star", jackpotRequiresMaxBet: true,
    cherryRules: true,
  },
  {
    id: "triple_red_hot_7s", name: "Triple Red Hot 7s", minBet: 1, maxBet: 25,
    tagline: "Red sevens, triple bars, nothing to read. Just pull.",
    symbols: [
      sym("seven", "7", 45), sym("bar", "BAR", 70), sym("bell", "🔔", 92), sym("cherry", "🍒", 90),
      sym("lemon", "🍋", 50),
    ],
    paytable: {
      "seven|seven|seven": 175, "bar|bar|bar": 60, "bell|bell|bell": 30, "cherry|cherry|cherry": 20,
      "cherry|cherry": 5, cherry: 1,
    },
    blankStops: blanks(150, 138, 135, 134, 133),
    cherryRules: true,
  },
  {
    id: "double_jackpot", name: "Double Jackpot", minBet: 1, maxBet: 25,
    tagline: "Two jackpot symbols pay 25 times your bet. Three pay 500.",
    symbols: [
      sym("jackpot", "JP", 22), sym("seven", "7", 41), sym("bar", "BAR", 66), sym("bell", "🔔", 77),
      sym("cherry", "🍒", 87), sym("lemon", "🍋", 50),
    ],
    paytable: {
      "jackpot|jackpot|jackpot": 500, "seven|seven|seven": 200, "bar|bar|bar": 60, "bell|bell|bell": 40,
      "cherry|cherry|cherry": 25, "jackpot|jackpot": 25, "cherry|cherry": 5, cherry: 1,
    },
    blankStops: blanks(156, 143, 140, 139, 138),
    cherryRules: true,
  },
  {
    id: "spooky_link", name: "Spooky Link", minBet: 1, maxBet: 25,
    tagline: "Three cauldrons open the cellar: nine jars, and you lift three lids.",
    symbols: [
      sym("ghost", "👻", 23), sym("mummy", "🧟", 36), sym("yeti", "❄️", 42), sym("moon", "🌙", 52),
      sym("skull", "💀", 46), sym("bat", "🦇", 94), sym("cauldron", "🫕", 110),
    ],
    paytable: {
      "ghost|ghost|ghost": 250, "mummy|mummy|mummy": 150, "yeti|yeti|yeti": 100, "moon|moon|moon": 60,
      "skull|skull|skull": 40, "ghost|ghost": 12, "skull|skull": 5, "bat|bat": 5, bat: 1,
    },
    blankStops: blanks(99, 86, 83, 82, 81),
    feature: {
      kind: "pick", name: "The Cellar", key: "cauldron|cauldron|cauldron",
      rounds: [{ picks: 3, prizes: [2, 3, 4, 4, 5, 6, 8, 13, 30] }],
    },
  },
  {
    id: "wizard_of_oz", name: "Wizard of Oz: I'll Get You, My Pretty", minBet: 1, maxBet: 25,
    tagline: "Three balloons start Hold and Spin. Every coin that lands stays.",
    symbols: [
      sym("witch", "🧙", 24), sym("slipper", "👠", 25), sym("emerald", "💚", 39), sym("tin", "🤖", 52),
      sym("lion", "🦁", 61), sym("scarecrow", "🌾", 113), sym("balloon", "🎈", 110),
    ],
    paytable: {
      "witch|witch|witch": 400, "slipper|slipper|slipper": 200, "emerald|emerald|emerald": 125,
      "tin|tin|tin": 60, "lion|lion|lion": 40, "slipper|slipper": 12, "scarecrow|scarecrow": 3,
      scarecrow: 1,
    },
    blankStops: blanks(76, 63, 60, 59, 58),
    feature: {
      kind: "holdSpin", name: "Hold and Spin", key: "balloon|balloon|balloon",
      cells: 15, start: 3, respins: 3, landChance: 6, full: 500,
      coins: [{ pays: 1, weight: 40 }, { pays: 2, weight: 25 }, { pays: 3, weight: 15 }, { pays: 5, weight: 12 }, { pays: 10, weight: 6 }, { pays: 25, weight: 2 }],
    },
  },
  {
    id: "emerald_guardian", name: "Emerald Guardian", minBet: 1, maxBet: 25,
    tagline: "The dragon guards the vault. Three of him pay 450 times your bet.",
    symbols: [
      sym("guardian", "🐉", 27), sym("emerald", "💚", 30), sym("shield", "🛡️", 50), sym("sword", "⚔️", 61),
      sym("gem", "💎", 72), sym("coin", "🪙", 131),
    ],
    paytable: {
      "guardian|guardian|guardian": 450, "emerald|emerald|emerald": 200, "shield|shield|shield": 100,
      "sword|sword|sword": 60, "gem|gem|gem": 40, "emerald|emerald": 12, "coin|coin": 3, coin: 1,
    },
    blankStops: blanks(127, 114, 110, 109, 108),
  },
  {
    id: "tiger_and_dragon", name: "Tiger and Dragon: Super Bonus", minBet: 1, maxBet: 50,
    tagline: "Three red envelopes start Hold and Spin. A tiger and dragon mix pays 90.",
    symbols: [
      sym("tiger", "🐯", 27), sym("dragon", "🐲", 27), sym("pearl", "🔮", 42), sym("fan", "🪭", 44),
      sym("coin", "🪙", 45), sym("lantern", "🏮", 113), sym("envelope", "🧧", 104),
    ],
    paytable: {
      "tiger|tiger|tiger": 300, "dragon|dragon|dragon": 300, "pearl|pearl|pearl": 100,
      "tiger|tiger|dragon": 90, "dragon|dragon|tiger": 90, "fan|fan|fan": 50, "coin|coin|coin": 25,
      "coin|coin": 8, "fan|fan": 5, "lantern|lantern": 3, lantern: 1,
    },
    blankStops: blanks(98, 85, 82, 80, 79),
    feature: {
      kind: "holdSpin", name: "Hold and Spin", key: "envelope|envelope|envelope",
      cells: 15, start: 3, respins: 3, landChance: 5, full: 1000,
      coins: [{ pays: 1, weight: 30 }, { pays: 2, weight: 28 }, { pays: 3, weight: 18 }, { pays: 5, weight: 12 }, { pays: 8, weight: 8 }, { pays: 20, weight: 3 }, { pays: 50, weight: 1 }],
    },
  },
  {
    id: "salon_obsidian", name: "Obsidian Vault", minBet: 100, maxBet: 2500,
    tagline: "Black glass, white gloves. Salon guests only.",
    symbols: [
      sym("obsidian", "⬛", 16), sym("diamond", "💎", 23), sym("crown", "👑", 31), sym("seven", "7", 41),
      sym("bar", "BAR", 59), sym("cherry", "🍒", 62),
    ],
    paytable: {
      "obsidian|obsidian|obsidian": 2000, "diamond|diamond|diamond": 800, "crown|crown|crown": 400,
      "seven|seven|seven": 200, "bar|bar|bar": 80, "cherry|cherry|cherry": 40, "cherry|cherry": 8,
      cherry: 2,
    },
    blankStops: blanks(266, 253, 250, 249, 248),
    cherryRules: true, salonOnly: true,
  },
  {
    id: "salon_whale_watch", name: "Whale Watch Progressive", minBet: 250, maxBet: 5000,
    tagline: "The salon's own progressive. The qualifying bet plays for it.",
    symbols: [
      sym("whale", "🐋", 23), sym("champagne", "🍾", 35), sym("chip", "🪙", 46), sym("diamond", "💎", 54),
      sym("seven", "7", 61), sym("lemon", "🍋", 131),
    ],
    paytable: {
      "whale|whale|whale": 500, "champagne|champagne|champagne": 300, "chip|chip|chip": 150,
      "diamond|diamond|diamond": 100, "seven|seven|seven": 75, "lemon|lemon": 3, lemon: 1,
    },
    blankStops: blanks(182, 167, 152, 151, 150),
    progressive: true, progressivePoolId: "salon_whale", progressiveSeed: 250000, progressiveContributionRate: 0.04,
    jackpotKey: "whale|whale|whale", jackpotRequiresMaxBet: true,
    salonOnly: true,
  },
  {
    id: "salon_chairman_vault", name: "Chairman Vault", minBet: 500, maxBet: 10000,
    tagline: "Three vaults pay 5,000 times your bet. Long quiet spells are normal.",
    symbols: [
      sym("vault", "🔐", 12), sym("crown", "👑", 21), sym("gold", "🥇", 27), sym("diamond", "💎", 36),
      sym("seven", "7", 47), sym("bar", "BAR", 72),
    ],
    paytable: {
      "vault|vault|vault": 5000, "crown|crown|crown": 1200, "gold|gold|gold": 600,
      "diamond|diamond|diamond": 300, "seven|seven|seven": 150, "bar|bar|bar": 75, "bar|bar": 3, bar: 1,
    },
    blankStops: blanks(285, 274, 271, 270, 269),
    salonOnly: true,
  },
  {
    id: "luxor_obelisk", name: "Luxor Obelisk", minBet: 5, maxBet: 100,
    tagline: "Luxor only. Three obelisks under the beam pay 800.",
    symbols: [
      sym("obelisk", "🗼", 22), sym("scarab", "🪲", 33), sym("ankh", "☥", 43), sym("gold", "🥇", 56),
      sym("seven", "7", 67), sym("cherry", "🍒", 94),
    ],
    paytable: {
      "obelisk|obelisk|obelisk": 800, "scarab|scarab|scarab": 300, "ankh|ankh|ankh": 150,
      "gold|gold|gold": 80, "seven|seven|seven": 50, "cherry|cherry|cherry": 20, "cherry|cherry": 4,
      cherry: 1,
    },
    blankStops: blanks(183, 171, 168, 167, 166),
    cherryRules: true, destinationOnly: true, destinationId: "luxor",
  },
  {
    id: "sphinx_spin", name: "Sphinx Spin", minBet: 10, maxBet: 200,
    tagline: "Luxor only. The Sphinx never blinks on a dry spell.",
    symbols: [
      sym("sphinx", "🦁", 21), sym("pyramid", "🔺", 30), sym("eye", "👁", 39), sym("diamond", "💎", 52),
      sym("seven", "7", 63), sym("bar", "BAR", 90),
    ],
    paytable: {
      "sphinx|sphinx|sphinx": 1000, "pyramid|pyramid|pyramid": 400, "eye|eye|eye": 200,
      "diamond|diamond|diamond": 100, "seven|seven|seven": 60, "bar|bar|bar": 30, "bar|bar": 3, bar: 1,
    },
    blankStops: blanks(205, 193, 190, 189, 188),
    destinationOnly: true, destinationId: "luxor",
  },
  {
    id: "castle_jackpot", name: "Castle Jackpot", minBet: 5, maxBet: 75,
    tagline: "Excalibur only. Three castles drop the drawbridge for 750.",
    symbols: [
      sym("castle", "🏰", 23), sym("sword", "⚔", 34), sym("shield", "🛡", 44), sym("crown", "👑", 53),
      sym("seven", "7", 70), sym("cherry", "🍒", 96),
    ],
    paytable: {
      "castle|castle|castle": 750, "sword|sword|sword": 280, "shield|shield|shield": 140,
      "crown|crown|crown": 90, "seven|seven|seven": 45, "cherry|cherry|cherry": 18, "cherry|cherry": 4,
      cherry: 1,
    },
    blankStops: blanks(180, 168, 165, 164, 163),
    cherryRules: true, destinationOnly: true, destinationId: "excalibur",
  },
  {
    id: "joust_reels", name: "Joust Reels", minBet: 10, maxBet: 150,
    tagline: "Three trumpets call a joust: three passes, three shields to choose from.",
    symbols: [
      sym("lance", "🏇", 18), sym("helmet", "🪖", 27), sym("banner", "🚩", 36), sym("gem", "💎", 44),
      sym("seven", "7", 56), sym("bar", "BAR", 82), sym("trumpet", "🎺", 110),
    ],
    paytable: {
      "lance|lance|lance": 900, "helmet|helmet|helmet": 350, "banner|banner|banner": 160,
      "gem|gem|gem": 100, "seven|seven|seven": 55, "bar|bar|bar": 28, "bar|bar": 3, bar: 1,
    },
    blankStops: blanks(133, 121, 118, 117, 116),
    feature: {
      kind: "pick", name: "The Joust", key: "trumpet|trumpet|trumpet",
      rounds: [{ picks: 1, prizes: [2, 4, 6] }, { picks: 1, prizes: [4, 6, 14] }, { picks: 1, prizes: [5, 10, 30] }],
    },
    destinationOnly: true, destinationId: "excalibur",
  },
  {
    id: "fountain_fortune", name: "Fountain Fortune", minBet: 10, maxBet: 250,
    tagline: "Bellagio only. Three fountains pay 1,200 times your bet.",
    symbols: [
      sym("fountain", "⛲", 19), sym("glass", "🥂", 29), sym("orchid", "🌸", 39), sym("diamond", "💎", 48),
      sym("seven", "7", 60), sym("cherry", "🍒", 87),
    ],
    paytable: {
      "fountain|fountain|fountain": 1200, "glass|glass|glass": 450, "orchid|orchid|orchid": 200,
      "diamond|diamond|diamond": 120, "seven|seven|seven": 70, "cherry|cherry|cherry": 25,
      "cherry|cherry": 5, cherry: 1,
    },
    blankStops: blanks(215, 203, 200, 199, 198),
    cherryRules: true, destinationOnly: true, destinationId: "bellagio",
  },
  {
    id: "conservatory_spin", name: "Conservatory Spin", minBet: 15, maxBet: 300,
    tagline: "Bellagio only. The conservatory in bloom pays 1,100.",
    symbols: [
      sym("bloom", "🌺", 20), sym("marble", "🏛", 29), sym("pearl", "🫧", 41), sym("crown", "👑", 50),
      sym("seven", "7", 61), sym("bar", "BAR", 88),
    ],
    paytable: {
      "bloom|bloom|bloom": 1100, "marble|marble|marble": 420, "pearl|pearl|pearl": 180,
      "crown|crown|crown": 110, "seven|seven|seven": 65, "bar|bar|bar": 32, "bar|bar": 3, bar: 1,
    },
    blankStops: blanks(208, 196, 193, 192, 191),
    destinationOnly: true, destinationId: "bellagio",
  },
  {
    id: "neon_stadium", name: "Neon Stadium", minBet: 5, maxBet: 200,
    tagline: "Circa only. Three stadiums under the lights pay 950.",
    symbols: [
      sym("stadium", "🏟", 21), sym("neon", "💜", 30), sym("chip", "🪙", 42), sym("star", "⭐", 51, "STR"),
      sym("seven", "7", 65), sym("cherry", "🍒", 92),
    ],
    paytable: {
      "stadium|stadium|stadium": 950, "neon|neon|neon": 380, "chip|chip|chip": 170, "star|star|star": 100,
      "seven|seven|seven": 55, "cherry|cherry|cherry": 22, "cherry|cherry": 4, cherry: 1,
    },
    blankStops: blanks(196, 184, 181, 180, 179),
    cherryRules: true, destinationOnly: true, destinationId: "circa",
  },
  {
    id: "fremont_flash", name: "Fremont Flash", minBet: 10, maxBet: 250,
    tagline: "Circa only. Three bolts of Fremont lightning pay 1,000.",
    symbols: [
      sym("flash", "⚡", 21), sym("vamp", "🦇", 30), sym("dice", "🎲", 41), sym("diamond", "💎", 50),
      sym("seven", "7", 63), sym("bar", "BAR", 90),
    ],
    paytable: {
      "flash|flash|flash": 1000, "vamp|vamp|vamp": 400, "dice|dice|dice": 180,
      "diamond|diamond|diamond": 110, "seven|seven|seven": 60, "bar|bar|bar": 30, "bar|bar": 3, bar: 1,
    },
    blankStops: blanks(205, 194, 191, 190, 189),
    destinationOnly: true, destinationId: "circa",
  },
  {
    id: "scarab_stampede", name: "Scarab Stampede", minBet: 5, maxBet: 125,
    tagline: "Luxor only. Scarab, pyramid, eye in that order pays 500.",
    symbols: [
      sym("scarab", "🪲", 23), sym("pyramid", "🔺", 34), sym("eye", "👁", 42), sym("ankh", "☥", 53),
      sym("gold", "🥇", 63), sym("cherry", "🍒", 96),
    ],
    paytable: {
      "scarab|scarab|scarab": 700, "scarab|pyramid|eye": 500, "pyramid|pyramid|pyramid": 280,
      "eye|eye|eye": 160, "ankh|ankh|ankh": 90, "gold|gold|gold": 60, "cherry|cherry|cherry": 18,
      "cherry|cherry": 4, cherry: 1,
    },
    blankStops: blanks(215, 203, 199, 198, 197),
    cherryRules: true, destinationOnly: true, destinationId: "luxor",
  },
  {
    id: "nile_nights", name: "Nile Nights", minBet: 10, maxBet: 200,
    tagline: "Luxor only. Moon, boat, lotus in that order pays 420.",
    symbols: [
      sym("moon", "🌙", 22), sym("boat", "🛶", 33), sym("lotus", "🪷", 41), sym("cobra", "🐍", 48),
      sym("seven", "7", 65), sym("bar", "BAR", 91),
    ],
    paytable: {
      "moon|moon|moon": 850, "moon|boat|lotus": 420, "boat|boat|boat": 300, "lotus|lotus|lotus": 180,
      "cobra|cobra|cobra": 120, "seven|seven|seven": 55, "bar|bar|bar": 28, "bar|bar": 3, bar: 1,
    },
    blankStops: blanks(220, 208, 205, 204, 203),
    destinationOnly: true, destinationId: "luxor",
  },
  {
    id: "beam_of_ra", name: "Beam of Ra", minBet: 10, maxBet: 250,
    tagline: "Luxor's progressive. Three suns at the qualifying bet take it.",
    symbols: [
      sym("sun", "☀️", 9), sym("obelisk", "🗼", 33), sym("eye", "👁", 42), sym("scarab", "🪲", 48),
      sym("gold", "🥇", 57), sym("seven", "7", 80),
    ],
    paytable: {
      "sun|obelisk|eye": 600, "sun|sun|sun": 500, "obelisk|obelisk|obelisk": 350, "eye|eye|eye": 200,
      "scarab|scarab|scarab": 140, "gold|gold|gold": 90, "seven|seven|seven": 50, "seven|seven": 3,
      seven: 1,
    },
    blankStops: blanks(263, 241, 236, 235, 234),
    progressive: true, progressivePoolId: "luxor_ra", progressiveSeed: 250000, progressiveContributionRate: 0.04,
    jackpotKey: "sun|sun|sun", jackpotRequiresMaxBet: true,
    destinationOnly: true, destinationId: "luxor",
  },
  {
    id: "dragon_keep", name: "Dragon Keep", minBet: 5, maxBet: 150,
    tagline: "Excalibur only. Dragon, sword, flame in that order pays 550.",
    symbols: [
      sym("dragon", "🐉", 21), sym("sword", "⚔", 32), sym("flame", "🔥", 41), sym("shield", "🛡", 50),
      sym("crown", "👑", 56), sym("cherry", "🍒", 94),
    ],
    paytable: {
      "dragon|dragon|dragon": 900, "dragon|sword|flame": 550, "sword|sword|sword": 320,
      "flame|flame|flame": 180, "shield|shield|shield": 110, "crown|crown|crown": 80,
      "cherry|cherry|cherry": 20, "cherry|cherry": 4, cherry: 1,
    },
    blankStops: blanks(229, 216, 213, 212, 211),
    cherryRules: true, destinationOnly: true, destinationId: "excalibur",
  },
  {
    id: "round_table_reels", name: "Round Table Reels", minBet: 10, maxBet: 175,
    tagline: "Excalibur only. Chalice, table, chalice pays 480.",
    symbols: [
      sym("table", "🪑", 22), sym("chalice", "🏆", 33), sym("banner", "🚩", 43), sym("helmet", "🪖", 48),
      sym("gem", "💎", 54), sym("seven", "7", 80),
    ],
    paytable: {
      "table|table|table": 800, "chalice|table|chalice": 480, "chalice|chalice|chalice": 300,
      "banner|banner|banner": 160, "helmet|helmet|helmet": 120, "gem|gem|gem": 90, "seven|seven|seven": 50,
      "seven|seven": 3, seven: 1,
    },
    blankStops: blanks(237, 225, 222, 221, 220),
    destinationOnly: true, destinationId: "excalibur",
  },
  {
    id: "holy_grail_spin", name: "Holy Grail Spin", minBet: 15, maxBet: 300,
    tagline: "Excalibur's progressive. Three grails at the qualifying bet take it.",
    symbols: [
      sym("grail", "🏺", 9), sym("crown", "👑", 32), sym("cross", "✝️", 40, "CRS"), sym("sword", "⚔", 48),
      sym("gem", "💎", 55), sym("seven", "7", 78),
    ],
    paytable: {
      "grail|crown|grail": 700, "grail|grail|grail": 500, "crown|crown|crown": 400,
      "cross|cross|cross": 220, "sword|sword|sword": 140, "gem|gem|gem": 100, "seven|seven|seven": 55,
      "seven|seven": 3, seven: 1,
    },
    blankStops: blanks(257, 238, 233, 231, 230),
    progressive: true, progressivePoolId: "excalibur_grail", progressiveSeed: 200000, progressiveContributionRate: 0.04,
    jackpotKey: "grail|grail|grail", jackpotRequiresMaxBet: true,
    destinationOnly: true, destinationId: "excalibur",
  },
  {
    id: "lake_lights", name: "Lake Lights", minBet: 10, maxBet: 220,
    tagline: "Bellagio only. Lake, spark, glass in that order pays 520.",
    symbols: [
      sym("lake", "🌊", 21), sym("spark", "✨", 33), sym("glass", "🥂", 41), sym("orchid", "🌸", 48),
      sym("diamond", "💎", 54), sym("cherry", "🍒", 89),
    ],
    paytable: {
      "lake|lake|lake": 950, "lake|spark|glass": 520, "spark|spark|spark": 300, "glass|glass|glass": 180,
      "orchid|orchid|orchid": 120, "diamond|diamond|diamond": 90, "cherry|cherry|cherry": 22,
      "cherry|cherry": 5, cherry: 1,
    },
    blankStops: blanks(237, 224, 221, 220, 219),
    cherryRules: true, destinationOnly: true, destinationId: "bellagio",
  },
  {
    id: "glass_garden", name: "Glass Garden", minBet: 10, maxBet: 250,
    tagline: "Bellagio only. Butterfly, vase, butterfly pays 460.",
    symbols: [
      sym("glassflower", "🌷", 22), sym("vase", "🪴", 34), sym("butterfly", "🦋", 43),
      sym("pearl", "🫧", 50), sym("crown", "👑", 55), sym("seven", "7", 80),
    ],
    paytable: {
      "glassflower|glassflower|glassflower": 880, "butterfly|vase|butterfly": 460, "vase|vase|vase": 280,
      "butterfly|butterfly|butterfly": 160, "pearl|pearl|pearl": 110, "crown|crown|crown": 85,
      "seven|seven|seven": 50, "seven|seven": 3, seven: 1,
    },
    blankStops: blanks(262, 250, 246, 245, 244),
    destinationOnly: true, destinationId: "bellagio",
  },
  {
    id: "prima_fontana", name: "Prima Fontana", minBet: 20, maxBet: 400,
    tagline: "Bellagio's progressive. Three fountains at the qualifying bet take it.",
    symbols: [
      sym("fontana", "⛲", 8), sym("diamond", "💎", 31), sym("glass", "🥂", 39), sym("orchid", "🌸", 47),
      sym("star", "⭐", 55), sym("seven", "7", 76),
    ],
    paytable: {
      "fontana|diamond|glass": 750, "fontana|fontana|fontana": 500, "diamond|diamond|diamond": 420,
      "glass|glass|glass": 240, "orchid|orchid|orchid": 150, "star|star|star": 100, "seven|seven|seven": 60,
      "seven|seven": 3, seven: 1,
    },
    blankStops: blanks(274, 253, 247, 246, 245),
    progressive: true, progressivePoolId: "bellagio_fontana", progressiveSeed: 350000, progressiveContributionRate: 0.045,
    jackpotKey: "fontana|fontana|fontana", jackpotRequiresMaxBet: true,
    destinationOnly: true, destinationId: "bellagio",
  },
  {
    id: "vegas_vamp", name: "Vegas Vamp", minBet: 5, maxBet: 180,
    tagline: "Circa only. Vampire, neon, fangs in that order pays 540.",
    symbols: [
      sym("vamp", "🦇", 22), sym("neon", "💜", 33), sym("fang", "🩸", 41), sym("moon", "🌙", 48),
      sym("dice", "🎲", 54), sym("cherry", "🍒", 94),
    ],
    paytable: {
      "vamp|vamp|vamp": 900, "vamp|neon|fang": 540, "neon|neon|neon": 320, "fang|fang|fang": 180,
      "moon|moon|moon": 120, "dice|dice|dice": 90, "cherry|cherry|cherry": 20, "cherry|cherry": 4,
      cherry: 1,
    },
    blankStops: blanks(235, 223, 219, 218, 217),
    cherryRules: true, destinationOnly: true, destinationId: "circa",
  },
  {
    id: "stadium_swipe", name: "Stadium Swipe", minBet: 10, maxBet: 220,
    tagline: "Circa only. Ball, ticket, chip in that order pays 500.",
    symbols: [
      sym("stadium", "🏟", 21), sym("ball", "🏈", 33), sym("ticket", "🎟", 42), sym("chip", "🪙", 48),
      sym("flash", "⚡", 54), sym("seven", "7", 78),
    ],
    paytable: {
      "stadium|stadium|stadium": 920, "ball|ticket|chip": 500, "ball|ball|ball": 300,
      "ticket|ticket|ticket": 170, "chip|chip|chip": 120, "flash|flash|flash": 90, "seven|seven|seven": 55,
      "seven|seven": 3, seven: 1,
    },
    blankStops: blanks(273, 261, 258, 257, 256),
    destinationOnly: true, destinationId: "circa",
  },
  {
    id: "downtown_drop", name: "Downtown Drop", minBet: 15, maxBet: 350,
    tagline: "Circa's progressive. Three drops at the qualifying bet take it.",
    symbols: [
      sym("drop", "💜", 8), sym("flash", "⚡", 32), sym("neon", "💙", 40), sym("dice", "🎲", 48),
      sym("star", "⭐", 55), sym("seven", "7", 76),
    ],
    paytable: {
      "flash|drop|neon": 680, "drop|drop|drop": 500, "flash|flash|flash": 380, "neon|neon|neon": 220,
      "dice|dice|dice": 140, "star|star|star": 100, "seven|seven|seven": 60, "seven|seven": 3, seven: 1,
    },
    blankStops: blanks(267, 247, 242, 241, 240),
    progressive: true, progressivePoolId: "circa_downtown", progressiveSeed: 280000, progressiveContributionRate: 0.04,
    jackpotKey: "drop|drop|drop", jackpotRequiresMaxBet: true,
    destinationOnly: true, destinationId: "circa",
  },
];

const BLANK = "blank";
const tiered = new Map();

/** The machine as a stake tier plays it: same symbols, that tier's blank stops. */
export function machineForTier(machine, tierId) {
  const id = machine.blankStops[tierId] == null ? "penny" : tierId;
  const key = `${machine.id}:${id}`;
  if (!tiered.has(key)) {
    tiered.set(key, { ...machine, symbols: [...machine.symbols, { name: BLANK, display: "—", weight: machine.blankStops[id] }] });
  }
  return tiered.get(key);
}

/* ── Progressives ───────────────────────────────────────────────────────── */

/** Chips a jackpot pays today. Pools accrue in fractions and pay whole chips. */
export function progressivePool(session, poolId, seed) {
  return Math.floor(poolBalance(session, poolId, seed));
}

/** The meter including the fraction of a chip it has accrued. */
export function poolBalance(session, poolId, seed) {
  return session.progressivePools?.[poolId] ?? seed;
}

export function contributeToProgressive(session, machine, bet) {
  if (!machine.progressive || !machine.progressivePoolId) return;
  session.progressivePools ??= {};
  const grown = poolBalance(session, machine.progressivePoolId, machine.progressiveSeed) + bet * machine.progressiveContributionRate;
  session.progressivePools[machine.progressivePoolId] = Math.round(grown * 1e6) / 1e6;
}

/** Pay out and reseed the pool when the jackpot line lands on a qualifying bet, else null. */
export function tryJackpot(session, machine, reels, bet, qualifyingBet) {
  if (!machine.progressive || !machine.jackpotKey || !machine.progressivePoolId) return null;
  if (lineKey(reels) !== machine.jackpotKey) return null;
  if (machine.jackpotRequiresMaxBet && bet < qualifyingBet) return null;
  const amount = progressivePool(session, machine.progressivePoolId, machine.progressiveSeed);
  session.progressivePools ??= {};
  session.progressivePools[machine.progressivePoolId] = machine.progressiveSeed;
  return amount;
}

/* ── Reels and line pays ────────────────────────────────────────────────── */

const lineKey = (reels) => reels.map((r) => r.name).join("|");
const totalWeight = (items) => items.reduce((sum, item) => sum + item.weight, 0);

/** Walk the strip to the stop drawn. `int(min, max)` is inclusive. */
function weightedPick(items, int) {
  let stop = int(1, totalWeight(items));
  return items.find((item) => (stop -= item.weight) <= 0);
}

export function spinReels(machine, int = secureRandomInt) {
  return [0, 1, 2].map(() => weightedPick(machine.symbols, int));
}

export const isFeatureLine = (reels, machine) => Boolean(machine.feature) && lineKey(reels) === machine.feature.key;

/**
 * The line pay for a stop, or null: { key, pays, count }, where `count` is how
 * many reels from the left earned it.
 */
export function lineHit(reels, machine) {
  const line = lineKey(reels);
  const [a, b] = reels.map((r) => r.name);
  const found = [[line, 3], [a === b ? `${a}|${b}` : null, 2], [a, 1]].find(([key]) => key && machine.paytable[key] != null);
  return found ? { key: found[0], pays: machine.paytable[found[0]], count: found[1] } : null;
}

function hitText(reels, { count, pays }) {
  const names = reels.slice(0, count).map((r) => r.name);
  const text = names.join(", ").replace(/^./, (c) => c.toUpperCase());
  const where = count === 1 ? " on the first reel" : new Set(names).size > 1 ? " combo" : "";
  return `${text}${where}: ${pays.toLocaleString("en-US")}x`;
}

/**
 * What a stop pays in chips. A jackpot pays the pool or the line, whichever is
 * larger; a feature pays what `rollFeature` drew.
 */
export function calculatePayout(reels, bet, machine, jackpotAmount = null, feature = null) {
  if (feature) return { win: bet * feature.multiple, reason: `${feature.name}: ${feature.multiple.toLocaleString("en-US")}x` };
  const hit = lineHit(reels, machine);
  if (jackpotAmount != null) {
    const win = Math.max(jackpotAmount, bet * (hit?.pays ?? 0));
    return { win, reason: `PROGRESSIVE JACKPOT: ${win.toLocaleString("en-US")} chips` };
  }
  return hit ? { win: bet * hit.pays, reason: hitText(reels, hit) } : { win: 0, reason: "No win" };
}

/* ── Features ───────────────────────────────────────────────────────────── */

const sum = (values) => values.reduce((a, b) => a + b, 0);

function shuffled(items, int) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = int(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const FEATURES = {
  /** One stop out of equal segments. */
  wheel: ({ segments }, _machine, int) => {
    const stop = int(0, segments.length - 1);
    return { stop, multiple: segments[stop] };
  },
  /** Prizes are shuffled first; the pots you open reveal them in that order. */
  pick: ({ rounds }, _machine, int) => {
    const dealt = rounds.map(({ picks, prizes }) => ({ picks, prizes: shuffled(prizes, int) }));
    return { rounds: dealt, multiple: sum(dealt.map((r) => sum(r.prizes.slice(0, r.picks)))) };
  },
  /** Real spins of the same reels, topped up to a minimum. Feature symbols do not pay or retrigger. */
  freeGames: ({ games, multiplier, atLeast }, machine, int) => {
    const spins = Array.from({ length: games }, () => {
      const reels = spinReels(machine, int);
      return { reels, pays: multiplier * (lineHit(reels, machine)?.pays ?? 0) };
    });
    return { spins, multiple: Math.max(atLeast, sum(spins.map((s) => s.pays))) };
  },
  /** Coins stick; each new one restores the respins; filling the board adds a prize. */
  holdSpin: ({ cells, start, respins, landChance, coins, full }, _machine, int) => {
    const coin = (cell) => ({ cell, pays: weightedPick(coins, int).pays });
    const open = shuffled(Array.from({ length: cells }, (_, i) => i), int);
    const steps = [open.splice(0, start).map(coin)];
    for (let left = respins; left > 0 && open.length;) {
      const landed = open.filter(() => int(1, 100) <= landChance);
      for (const cell of landed) open.splice(open.indexOf(cell), 1);
      steps.push(landed.map(coin));
      left = landed.length ? respins : left - 1;
    }
    const filled = open.length === 0;
    return { steps, filled, multiple: sum(steps.flat().map((c) => c.pays)) + (filled ? full : 0) };
  },
};

/** Play a machine's feature to its end. Returns the whole story plus `multiple`, the prize in bets. */
export function rollFeature(machine, int = secureRandomInt) {
  const { feature } = machine;
  return { kind: feature.kind, name: feature.name, ...FEATURES[feature.kind](feature, machine, int) };
}
