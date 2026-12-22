/**
 * Casino Guide — the web terminal's in-app help desk. Condensed from the
 * CLI's mandalay_bay/help_text.py, rewritten for the browser controls.
 */

/** @typedef {{ id: string, title: string, lines: string[] }} GuideSection */

/** @type {GuideSection[]} */
export const GUIDE_SECTIONS = [
  {
    id: "controls",
    title: "Getting around",
    lines: [
      "Every screen is a numbered menu. Click an option or press its number key (1–9); 0 or Esc backs out.",
      "Tab and Enter work everywhere, and the highlighted option keeps its place after each move.",
      "Press P anywhere in the resort to open the MGM Rewards phone: texts, perks, tier progress, and the Strip limo.",
      "Your floor chips ride along on every screen. Leave a table and Player Stats books the session.",
    ],
  },
  {
    id: "saves",
    title: "Saves & guest visits",
    lines: [
      "Five save slots live in this browser. The most recent visit sits at the top of the Save Library.",
      "A guest visit plays everything and keeps nothing. Pick a slot to keep chips, the hotel room, and rewards.",
      "Saves are shared with the Pixel RPG: same wallet, same room key, same MGM Rewards tier.",
      "Use Save Game on the hub whenever you like; leaving the casino saves too.",
    ],
  },
  {
    id: "stakes",
    title: "Stake tiers & the chip economy",
    lines: [
      "Every table and machine asks for a stake tier first: Penny & Low Limit, Standard, High Limit, 401K Contribution, or High Roller / No Limit.",
      "One wallet powers the whole floor. Wagers debit at once; wins credit automatically.",
      "The Cashier sells chips (up to $1,000,000 a purchase) and wires winnings to your private offshore account.",
      "Every outcome is rolled with the browser's crypto RNG. The house edge is the only thing rigged.",
    ],
  },
  {
    id: "tables",
    title: "Table Games",
    lines: [
      "Blackjack: 6-deck shoe, dealer hits soft 17, blackjack pays 3:2. Keys: H hit · S stand · D double · P split · U surrender.",
      "Texas Hold'em: no-limit, you plus up to four bots. Blinds post themselves; your stack cashes out when you leave.",
      "Roulette: single-zero European wheel. Straight-ups pay 35:1, dozens 2:1, red/black, odd/even and halves 1:1.",
      "Craps: Pass or Don't Pass on the come-out, then ride the point. Field, Any Craps and the hardways sit on the side.",
    ],
  },
  {
    id: "slots",
    title: "Slot Machines",
    lines: [
      "37 cabinets, from penny reels to linked progressives. Each machine shows its paytable when you sit down.",
      "Progressive jackpots need max bet, grow with every spin, and persist in your save.",
      "Your last spin amount stays selected, so the next pull is one click away.",
    ],
  },
  {
    id: "lottery",
    title: "Lottery Counter",
    lines: [
      "Pick 3 and Pick 4: straight (exact order), box (any order), or half on each.",
      "Mega: five numbers from 70 and a Megaball from 25. The jackpot grows with every draw.",
      "Scratch tickets: rub the foil, or reveal all. The odds are on the back, and every ticket returns 60% to 75% of its price.",
    ],
  },
  {
    id: "sportsbook",
    title: "Sports Book",
    lines: [
      "A board of stored scenarios: moneyline, spread, totals, props, futures, and 2–4 leg parlays.",
      "Prediction markets sell YES/NO contracts at cent prices; the History Desk settles to the real record.",
      "Settle all open positions when you're ready for simulated finals. +150 wins $150 on $100; -110 risks $110 to win $100.",
    ],
  },
  {
    id: "trading",
    title: "Trading Floor",
    lines: [
      "Calls, puts and long or short futures on shares, commodities and crypto, all priced from one live market.",
      "You can never lose more than you put up. Close when you like, or run to the bell and let a contract expire. Minimum trade: 25 chips.",
    ],
  },
  {
    id: "arcade",
    title: "Arcade Alley",
    lines: [
      "Four CRT cabinets: Strip Cross, Neon Invaders, High-Roller Breakout, and Showgirl Beat.",
      "Scores earn tickets; redeem them for chip packs, a free-spin voucher, or a welcome-drink refill.",
    ],
  },
  {
    id: "racing",
    title: "Racing Pavilion & Equestrian Arena",
    lines: [
      "Racing: win (1st), place (top 2), or show (top 3) on a five- or six-horse card, then run the race.",
      "Dressage is scored on technical and artistic merit; show jumping counts faults, then time.",
      "A clear round (zero faults) pays 3× in show jumping.",
    ],
  },
  {
    id: "resort",
    title: "The resort",
    lines: [
      "Exit to Hotel: check in with Carmen at the front desk, find your room, and see what the room phone unlocks.",
      "Pool Complex: the wave pool, hot tubs, cabanas, Shark Reef, and the beach club, all on one deck.",
      "Casino Amenities: bars, the shops, and the venues your rewards tier opens. Some ropes want Gold or a suite key.",
      "Staff Manifest renames dealers and staff; Player Stats keeps the receipts.",
      "Strip Ride appears once the limo unlocks. Explore Resort (RPG) walks the same save through the pixel world.",
    ],
  },
];

/**
 * @param {object} ctx shared renderer context (el, banner, goBack, ...)
 */
export function buildGuideRenderers(ctx) {
  const { el, banner, goBack } = ctx;

  function renderCasinoGuide() {
    const sections = GUIDE_SECTIONS.map((section, i) => el("details", {
      className: "guide-section",
      ...(i === 0 ? { open: "" } : {}),
    }, [
      el("summary", { className: "guide-summary", textContent: section.title }),
      el("ul", { className: "guide-lines" }, section.lines.map((line) => el("li", { textContent: line }))),
    ]));

    return el("div", { className: "panel casino-guide" }, [
      banner("Casino Guide"),
      el("p", {
        className: "subtitle",
        textContent: "House rules, controls, and where everything is. Open a section; the dealer will wait.",
      }),
      ...sections,
      el("ul", { className: "menu-list" }, [
        el("li", {}, [
          el("button", {
            className: "menu-btn back",
            innerHTML: '<span class="num">0)</span> Back',
            onclick: () => goBack({ doPersist: false }),
          }),
        ]),
      ]),
    ]);
  }

  return { "casino-guide": renderCasinoGuide };
}
