/** The Casino Guide: one chapter per game and place, with the odds worked out by the games themselves. */
import { fmtChips } from "../core.js";
import { oddsReport } from "../odds/index.js";
import { TIERS } from "../rewards.js";
import { STAKE_TIERS, TIER_ORDER } from "../stakes.js";
import { touchOnly } from "../settings.js";
import { sfx } from "../sound.js";
import { oddsTable } from "./odds-card.js";
import { choices } from "./resort-kit.js";
import { venueArt } from "./venue-art.js";

/**
 * @typedef {{ h?: string, p?: string[], list?: string[], steps?: string[], rows?: [string, string][] }} GuideBlock
 * @typedef {{ id: string, title: string, art: string, lead: string, body: GuideBlock[], keys?: [string, string][], odds?: string[] }} GuideChapter
 */

const TABLE_KEYS = [["Z", "Take back the last chip"], ["C", "Clear your chips"], ["R", "Same bets as last time"], ["D", "Double your bets"]];

/** @type {GuideChapter[]} */
export const GUIDE_CHAPTERS = [
  {
    id: "start", title: "Getting around", art: "lobby",
    lead: "Everything here works by touch, by mouse and from the keyboard. Nothing costs real money.",
    body: [
      { p: ["Choose what you want and it opens. Your chips stay at the top of the screen wherever you go. A wide screen has room for your bank and the time beside them. On a phone, open the Offshore account from the lobby, and look for the time at the top of the resort walk."] },
      { h: "Save slots", p: ["Five saves live in this browser. The casino saves as you play, and again when you leave. A guest visit plays everything and keeps nothing. The walk around the resort uses the same save: one wallet, one room key, one rewards card."] },
      { h: "Your phone", p: [`${touchOnly() ? "The phone in the corner is your MGM Rewards phone." : "Press P, or use the button in the corner, for the MGM Rewards phone."} Texts, offers, your card and a ride down the Strip are all in there.`] },
    ],
    keys: [["1 to 9", "Choose the numbered option"], ["0 or Esc", "Go back"], ["P", "Your phone"], ["O", "Options: sound, music, motion"], ["Tab, Enter", "Move and choose without a mouse"]],
  },
  {
    id: "chips", title: "Chips and stakes", art: "cage",
    lead: "One wallet pays for every game, drink and dinner in the building.",
    body: [
      { p: ["A bet leaves your wallet when you place it. A win comes back the moment it is decided. The cashier sells chips, buys them back, and keeps the ledger of every one."] },
      { h: "Stakes", p: ["Each game asks for your stakes when you sit down. Slots stop at the figure on the right. Tables have no maximum."], rows: TIER_ORDER.map((id) => [STAKE_TIERS[id].name, `From ${fmtChips(STAKE_TIERS[id].minBet)}${STAKE_TIERS[id].maxBet ? `, slots to ${fmtChips(STAKE_TIERS[id].maxBet)}` : ", no maximum"}`]) },
      { h: "Offshore account", p: ["Chips you cash out land here, out of reach of a bad mood. The account also buys chips, pays bills and opens a few doors. Your rewards tier sets how much can move at once."] },
    ],
  },
  {
    id: "blackjack", title: "Blackjack", art: "tables",
    lead: "Get closer to 21 than the dealer without going over. Played by the book, it is the best game on the floor.",
    body: [
      { steps: ["Put chips on the circle and deal. Aces count 1 or 11, face cards count 10.", "Hit for another card or stand on what you have. Over 21 loses at once.", "The dealer turns the hidden card, and draws until 17 or more."] },
      { h: "House rules", list: ["Six decks. The dealer hits a soft 17.", "Blackjack pays 3 to 2.", "Double on any first two cards, also after a split.", "Split pairs up to four hands. Split aces take one card each.", "Surrender gives half your bet back, before you take a card.", "Insurance pays 2 to 1 and costs more than it saves."] },
    ],
    keys: [["H", "Hit"], ["S", "Stand"], ["D", "Double"], ["P", "Split"], ["U", "Surrender"], ["B", "Ask the book for the right play"], ["Space", "Deal"]],
    odds: ["blackjack"],
  },
  {
    id: "holdem", title: "Texas Hold'em", art: "club",
    lead: "No limit, up to four other guests, and nobody takes a cut of the pot.",
    body: [
      { steps: ["Two cards for you, then a round of betting.", "Three shared cards, then one, then one more, with betting after each.", "The best five cards from your two and the shared five take the pot."] },
      { h: "Hands, best first", list: ["Royal flush: ace to ten in one suit", "Straight flush: five in a row, one suit", "Four of a kind", "Full house: three and a pair", "Flush: five of one suit", "Straight: five in a row", "Three of a kind", "Two pairs", "One pair", "High card"] },
      { h: "Your stack", p: ["You buy in once and play from that stack. Top up between hands. What is left goes back to your wallet when you leave."] },
    ],
    keys: [["F", "Fold"], ["C", "Check or call"], ["R", "Raise"], ["T", "Top up"], ["L", "Hand history"]],
    odds: ["holdem"],
  },
  {
    id: "roulette", title: "Roulette", art: "roulette",
    lead: "A single zero wheel: 37 pockets, and every bet on the layout costs the same.",
    body: [
      { p: ["Pick a chip, then choose a spot on the layout. A number, a line between two, a corner, a dozen or a color all take chips. Zero beats every outside bet."] },
      { p: ["The board shows what came up before. The ball has not read it."] },
    ],
    keys: [["Space", "Spin"], ...TABLE_KEYS, ["X", "Take bets off one at a time"]],
    odds: ["roulette"],
  },
  {
    id: "craps", title: "Craps", art: "craps",
    lead: "Two dice, a loud crowd and one very good bet: the pass line with odds behind it.",
    body: [
      { steps: ["Bet the pass line. The first throw is the come-out.", "7 or 11 wins at once. 2, 3 or 12 loses.", "Anything else becomes the point. Throw it again before a 7 and you win."] },
      { h: "Odds", p: ["Once there is a point you can back your line with up to three, four or five times as much. Odds are paid at the true price, so the house earns nothing on them."] },
      { h: "Don't pass", p: ["The other side of the same bet. It wins on 2 and 3, ties on 12, and wants the 7 before the point."] },
    ],
    keys: [["Space", "Throw the dice"], ...TABLE_KEYS, ["X", "Take bets off one at a time"]],
    odds: ["craps"],
  },
  {
    id: "slots", title: "Slots", art: "slots",
    lead: "Thirty-seven machines, and unlike the real ones, these print their odds.",
    body: [
      { p: ["Choose a machine, set the bet and spin. The paytable on each one shows what lines up and what it pays."] },
      { list: ["A higher denomination gives more back.", "A progressive jackpot grows with every spin. It pays only on the bet the machine names.", "Free spins and pick-a-prize rounds are already counted in the figures below.", "Four hotels up the Strip have five machines each that are found nowhere else."] },
    ],
    keys: [["Space", "Spin, or stop the reels"], ["Up, Down", "Change the bet"], ["M", "Highest bet"], ["A", "Auto-spin"], ["I", "Paytable"]],
    odds: ["slots"],
  },
  {
    id: "lottery", title: "Lottery and scratch tickets", art: "lottery",
    lead: "The longest odds in the building, and the only ones that end in eight zeros.",
    body: [
      { rows: [["Pick 3 and Pick 4", "Match the digits in order, in any order, or half on each"], ["Mega", "Five numbers from 70 and one Megaball from 25"], ["Scratch tickets", "Rub off the foil. The prizes are on the back"]] },
      { p: ["The Mega jackpot grows with every draw until somebody has it."] },
    ],
    keys: [["B", "Buy"], ["Q", "Quick pick"], ["A", "Add a line"], ["S", "Scratch one spot, or skip the draw"], ["R", "Reveal all"], ["T", "Turn the ticket over"]],
    odds: ["lottery"],
  },
  {
    id: "sportsbook", title: "Sports book", art: "sportsbook",
    lead: "Back a side, then watch the game on the big wall.",
    body: [
      { h: "Reading a price", p: ["+150 wins $150 on a $100 bet. -110 needs $110 to win $100."] },
      { h: "Kinds of bet", rows: [["Moneyline", "Who wins"], ["Spread", "Who wins once the favorite gives up points"], ["Total", "Over or under the two scores added together"], ["Props", "Something that happens inside the game"], ["Parlay", "Several picks on one slip. Every one has to land"], ["Futures", "The champion, months early"]] },
      { h: "Predictions", p: ["YES and NO contracts at a price in cents. Buy at 35 cents and it pays a dollar if you are right."] },
    ],
    odds: ["sportsbook"],
  },
  {
    id: "trading", title: "Trading floor", art: "trading",
    lead: "Shares, commodities and crypto on one live market. You can never lose more than you put up.",
    body: [
      { rows: [["Call", "Pays when the price ends above the strike"], ["Put", "Pays when it ends below"], ["Long future", "Gains as the price rises"], ["Short future", "Gains as it falls"]] },
      { p: ["Futures move ten times the market, five times for crypto. Lose seventy percent of what you put up and the desk closes you out. Close when you like, or let the market run to the bell. The smallest trade is $25."] },
    ],
    odds: ["trading_desk"],
  },
  {
    id: "arcade", title: "Arcade Alley", art: "arcade",
    lead: "Four cabinets where skill counts and the prize is mostly pride.",
    body: [
      { rows: [["Strip Cross", "Get everyone over the boulevard. $5"], ["Neon Invaders", "Hold the Strip against the old signs. $10"], ["High-Roller Breakout", "A clay chip and eight walls of cards. $10"], ["Showgirl Beat", "Hit the notes as they cross the line. $15"]] },
      { p: ["A good score prints tickets. The counter trades them for chips, a free slot spin or another round of the welcome cocktail."] },
    ],
  },
  {
    id: "racing", title: "Racing", art: "racing",
    lead: "The crowd sets the prices. The track keeps its share and pays out the rest.",
    body: [
      { h: "Bets", rows: [["Win", "Finishes first"], ["Place", "First or second"], ["Show", "In the first three"], ["Exacta", "First and second, in order"], ["Quinella", "First and second, either way round"], ["Trifecta", "First, second and third, in order"]] },
      { p: ["Prices are for a $2 ticket and include your $2. Read the form: last five finishes, the weight, and how often the rider wins. The horses you meet in the stables race here too."] },
    ],
    keys: TABLE_KEYS.slice(0, 3),
    odds: ["horse_racing"],
  },
  {
    id: "arena", title: "Dressage and show jumping", art: "arena",
    lead: "The same betting window, in a quieter hat.",
    body: [
      { h: "Dressage", p: ["Seven movements in front of five judges. The highest percentage wins."] },
      { h: "Show jumping", p: ["Every rail that falls is four faults. Two or more clear rounds go to a jump-off against the clock. You can also back a rider simply to jump clear."] },
    ],
    keys: TABLE_KEYS.slice(0, 3),
    odds: ["dressage", "jumper"],
  },
  {
    id: "hotel", title: "Your room", art: "suite",
    lead: "Carmen has the front desk. She has also seen everything.",
    body: [
      { list: ["A day at the resort lasts two real hours, and it goes on while you are away.", "Each morning the room, the resort fee and the parking go on your bill, and are paid from your chips.", "If they cannot be paid, the key stops working until you settle at the desk.", "The room has a television, a minibar, room service and a telephone that knows people."] },
      { p: ["Upgrades, late checkout and the wake-up call are all arranged at the desk or from the room."] },
    ],
  },
  {
    id: "resort", title: "Out and about", art: "pool",
    lead: "Everything that is not a bet, although some of it costs as much.",
    body: [
      { rows: [["Pool", "Wave pool, hot tubs, cabanas, Shark Reef and the beach club"], ["Shops", "What you buy goes in your bag, and some of it does something"], ["Spa", "Treatments that clear your head or leave you glowing"], ["Bars", "Each pours its own list. Drink too much and the room starts to move"], ["Dining", "A steakhouse, a modern Mexican kitchen and a room with a wine tower"]] },
      { h: "MGM Rewards", p: ["Every chip you bet on a game counts toward your card. New tiers bring comps and open ropes."], rows: TIERS.map((tier) => [tier.label, tier.minWagered ? `${fmtChips(tier.minWagered)} wagered` : "Where everyone starts"]) },
    ],
  },
  {
    id: "strip", title: "The Strip", art: "strip",
    lead: "Four more casinos, each with its own colors, tables, slots and one free show a day.",
    body: [
      { p: ["Order the car from the telephone in your room, or a rideshare from your phone. After that, Ride the Strip is in the lobby."] },
      { rows: [["Luxor", "The pyramid, and the light on top of it"], ["Excalibur", "Knights, turrets and a joust you can call"], ["Bellagio", "The lake that dances"], ["Circa", "Downtown, under the neon"]] },
      { p: ["Your chips travel with you. The ride home is always free."] },
    ],
  },
];

/**
 * @param {object} ctx shared renderer context (el, banner, goBack, ...)
 */
export function buildGuideRenderers(ctx) {
  const { el, banner, goBack } = ctx;

  const definitions = (rows) => el("dl", { className: "guide-rows" }, rows.flatMap(([term, text]) => [el("dt", { textContent: term }), el("dd", { textContent: text })]));
  const block = ({ h, p = [], steps, list, rows }) => [
    h ? el("h3", { textContent: h }) : null,
    ...p.map((text) => el("p", { textContent: text })),
    steps ? el("ol", { className: "guide-steps" }, steps.map((text) => el("li", { textContent: text }))) : null,
    list ? el("ul", { className: "guide-list" }, list.map((text) => el("li", { textContent: text }))) : null,
    rows ? definitions(rows) : null,
  ];

  /** Fill in a chapter's prices, from the game's own engine, the first time it is opened. */
  async function fillOdds(holder, games) {
    if (holder.dataset.filled) return;
    holder.dataset.filled = "true";
    for (const game of games) {
      try {
        const report = await oddsReport(game);
        holder.append(el("h3", { textContent: games.length > 1 ? report.title : "What it pays" }), el("p", { textContent: report.lead }), oddsTable(report));
      } catch {
        continue;
      }
    }
  }

  function chapterPage(chapter) {
    const odds = el("div", { className: "guide-odds" });
    const node = el("article", { className: "guide-section", id: `guide-${chapter.id}`, tabindex: "-1", "aria-label": chapter.title }, [
      el("header", {}, [el("img", { src: venueArt(chapter.art), alt: "", loading: "lazy" }), el("div", {}, [el("h2", { textContent: chapter.title }), el("p", { textContent: chapter.lead })])]),
      el("div", { className: "guide-body" }, [
        el("div", { className: "guide-text" }, [...chapter.body.flatMap(block), odds]),
        chapter.keys && !touchOnly() ? el("aside", {}, [el("h3", { textContent: "On the keyboard" }), el("dl", { className: "keys" }, chapter.keys.flatMap(([key, text]) => [el("dt", {}, [el("kbd", { textContent: key })]), el("dd", { textContent: text })]))]) : null,
      ]),
    ]);
    return { node, open: () => chapter.odds && fillOdds(odds, chapter.odds) };
  }

  function renderCasinoGuide() {
    const pages = GUIDE_CHAPTERS.map(chapterPage);
    const tabs = GUIDE_CHAPTERS.map((chapter, i) => el("li", {}, [el("button", { type: "button", className: "menu-btn", onclick: () => { sfx("flip"); show(i, true); } }, [
      // Keys take one digit, so only the first nine have one.
      i < 9 ? el("span", { className: "num", textContent: `${i + 1}` }) : null, ` ${chapter.title}`,
    ])]));
    const turn = (label, step) => el("button", { type: "button", className: "btn", textContent: label, onclick: () => { sfx("flip"); show(current + step, true); } });
    const [previous, next] = [turn("Previous", -1), turn("Next", 1)];
    let current = 0;
    function show(i, moved = false) {
      current = i;
      ctx.runtime.guideChapter = i;
      pages.forEach(({ node }, n) => { node.hidden = n !== i; });
      tabs.forEach((tab, n) => tab.firstChild.setAttribute("aria-current", String(n === i)));
      previous.disabled = i === 0;
      next.disabled = i === pages.length - 1;
      if (i > 0) previous.textContent = GUIDE_CHAPTERS[i - 1].title;
      if (i < pages.length - 1) next.textContent = GUIDE_CHAPTERS[i + 1].title;
      pages[i].open();
      if (!moved) return;
      const list = tabs[i].parentElement;
      list.scrollTo({ left: tabs[i].offsetLeft - list.offsetLeft - 16, behavior: "smooth" });
      pages[i].node.focus({ preventScroll: true });
      if (pages[i].node.getBoundingClientRect().top < 0) root.scrollIntoView();
    }
    const root = el("div", { className: "resort casino-guide" }, [
      el("header", { className: "place-head" }, [banner("Casino guide"), el("p", { textContent: "How everything works, what it pays and what it costs you to play." })]),
      el("div", { className: "guide-book" }, [
        el("nav", { "aria-label": "Chapters" }, [el("ul", { className: "menu-list guide-contents" }, tabs)]),
        el("div", {}, [...pages.map((page) => page.node), el("div", { className: "action-bar guide-turn" }, [previous, next])]),
      ]),
      choices([], { label: "Back", run: () => goBack({ doPersist: false }) }),
    ]);
    show(Math.min(ctx.runtime?.guideChapter ?? 0, pages.length - 1));
    return root;
  }

  return { "casino-guide": renderCasinoGuide };
}
