/** The blackjack table in play: betting, the cards as they fall, decisions and the pay-out. */
import { actionValues } from "../odds/blackjack.js";
import { fmtChips, signedChips } from "../core.js";
import { track, trackWin } from "../achievements.js";
import { hiLo } from "../blackjack/cards.js";
import { Action } from "../blackjack/game.js";
import { SIDE_BETS } from "../blackjack/side_bets.js";
import { randomGuest } from "../gfx/looks.js";
import { getSetting } from "../settings.js";
import { sfx } from "../sound.js";
import { clearWord, leaveWord, netWords } from "../while-away.js";
import {
  createPacer, dealCard, focusFirst, gameKeys, guestPortrait, keyButton, listText, relabel, restingChips,
  sendChips, settleOnExit, showChips, standing, turnCard, watchDock,
} from "./card-table.js";
import { feltSvg } from "./blackjack-felt.js";
import { confirmDialog } from "./dialogs.js";
import { createPlayingCardEl } from "./playing-cards.js";
import { el } from "./shell.js";
import { celebrate, dealerSpot, gameTop, iconButton, leaveButton, oddsButton, tableFelt, winSize } from "./table-kit.js";
import { brokeNote, createTray, limitsText, primaryButton, saveQuietly, toolButton } from "./wheel-dice-kit.js";

const COUNT_KEY = "mandalay-count-trainer";
const SPOTS = ["pairs", "main", "poker"];
const NO_BETS = { main: 0, pairs: 0, poker: 0 };
const total = (bets) => bets.main + bets.pairs + bets.poker;

const OUTCOMES = { blackjack: "Blackjack", win: "Win", push: "Push", lose: "Lose", bust: "Bust", surrender: "Surrendered" };
const VERBS = { HIT: "hit", STAND: "stand", DOUBLE: "double", SPLIT: "split", SURRENDER: "surrender" };
const LAST_HAND = "Your last blackjack hand finished while you were away.";
const DOING = { HIT: "Hitting", STAND: "Standing", DOUBLE: "Doubling", SPLIT: "Splitting", SURRENDER: "Surrendering" };

function readCountSetting() {
  try { return { on: false, hidden: false, ...JSON.parse(localStorage.getItem(COUNT_KEY)) }; } catch { return { on: false, hidden: false }; }
}
function saveCountSetting(value) {
  try { localStorage.setItem(COUNT_KEY, JSON.stringify(value)); } catch { /* it still applies to this sitting */ }
}

/** What the player keeps between hands, stored with the game so a rebuilt screen carries on. */
const freshSeat = (min) => ({ bets: { ...NO_BETS, main: min }, undo: [], last: null, right: 0, decisions: 0 });

/**
 * @param {object} ctx host context
 * @param {{ leave: () => void, abandon: () => void }} actions `abandon` settles without leaving the page
 */
export function buildBlackjackTable(ctx, { leave, abandon }) {
  const { runtime, session } = ctx;
  const { wallet } = session;
  const game = runtime.blackjackGame;
  const { config } = game;
  const human = game.human();
  const min = config.minBet;
  const ui = (game.ui ??= freshSeat(Math.min(min, wallet.balance)));
  const pacer = createPacer();
  const counting = readCountSetting();
  const hintsOn = () => getSetting("hints");
  let playing = false;
  let closed = false;
  let peeked = false;
  let bookNote = null;

  // ── Parts that stay put ─────────────────────────────────────────────────
  const notes = el("div");
  // Money that leaves shows at once; money that comes back waits for the cards to tell.
  game.onChips = (delta, reason) => {
    if (delta > 0) { wallet.credit(delta, "blackjack", reason); return; }
    wallet.debit(-delta, "blackjack", reason);
    showChips(ctx);
  };
  const dealer = dealerSpot(ctx, "blackjack");
  const dealerCards = el("div", { className: "bj-cards" });
  const dealerTag = el("span", { className: "bj-tag" });
  const dealerHand = el("div", { className: "bj-dealer-hand" }, [dealerCards, dealerTag]);
  const shoeLabel = el("span", { className: "bj-shoe__label" });
  const shoe = el("div", { className: "bj-shoe", role: "img" }, [el("span", { className: "bj-shoe__deck" }), shoeLabel]);
  const headline = el("p", { className: "game__result" });
  const detail = el("p", { className: "bj-news__detail" });
  const news = el("div", { className: "bj-news", role: "status", "aria-live": "polite" }, [headline, detail]);
  const offer = el("div", { className: "bj-offer" });
  const floor = el("div", { className: "bj-print-layer" });
  const seatsRow = el("div", { className: "bj-seats", "data-seats": String(game.players.length) });
  const countCard = el("button", { type: "button", className: "bj-count", onclick: () => { counting.hidden = !counting.hidden; saveCountSetting(counting); paintShoe(); } });
  const felt = el("div", { className: "game__felt bj-felt", "data-felt": tableFelt(runtime), onclick: (e) => { if (playing && !e.target.closest("button")) pacer.skip(); } }, [
    floor, el("div", { className: "bj-head" }, [dealer, dealerHand, el("div", { className: "bj-shoe-side" }, [shoe, countCard])]), news, seatsRow, offer,
  ]);

  // ── Seats ───────────────────────────────────────────────────────────────
  /** What is on show at each seat, which trails the engine while cards are in the air. */
  const seats = new Map();

  function buildSeat(player) {
    const you = player.isHuman;
    const hands = el("div", { className: "bj-hands" });
    const chips = el("div", { className: "bj-main" });
    const side = {};
    const circle = (id) => {
      const bet = SIDE_BETS[id];
      const spot = el("button", {
        type: "button", className: "bj-circle bj-circle--side", "data-spot": id, onclick: () => place(id),
      }, [el("span", { className: "bj-circle__name", textContent: bet.name }), el("span", { className: "bj-circle__pays", textContent: `up to ${bet.paytable[0].pays}:1` })]);
      side[id] = spot;
      return spot;
    };
    const parts = you
      ? [hands, el("div", { className: "bj-spots" }, [circle("pairs"), chips, circle("poker")])]
      : [hands, chips, el("div", { className: "bj-guest" }, [guestPortrait(randomGuest(`blackjack ${player.name}`)), el("span", { textContent: player.name })])];
    const node = el("div", { className: `bj-seat${you ? " is-you" : ""}` }, parts);
    const middle = (game.players.length + 1) / 2;
    node.style.setProperty("--lift", String(((player.seat - middle) / Math.max(1, middle)) ** 2));
    return { player, node, hands, chips, side, shown: [] };
  }

  function buildHand(seat, { bet }) {
    const cards = el("div", { className: "bj-cards" });
    const tag = el("span", { className: "bj-tag" });
    const outcome = el("span", { className: "bj-outcome" });
    const node = el("div", { className: "bj-hand" }, [cards, el("div", { className: "bj-hand__tags" }, [tag, outcome])]);
    return { node, cards, tag, outcome, held: [], bet, chip: null };
  }

  const cardNode = (card, hidden = false) => createPlayingCardEl(hidden ? null : card, { deal: false, hidden });

  /** Total of the cards on show. While a hand is still open an ace counts both ways. */
  function totalText(cards, open = false) {
    const low = cards.reduce((n, c) => n + (c.isAce ? 1 : c.value), 0);
    if (!cards.some((c) => c.isAce) || low + 10 > 21) return String(low);
    return open && cards.length > 1 && low + 10 < 21 ? `${low} / ${low + 10}` : String(low + 10);
  }

  function addCard(hand, card) {
    const node = cardNode(card);
    hand.held.push(card);
    hand.cards.appendChild(node);
    hand.cards.style.setProperty("--n", String(hand.held.length));
    return node;
  }

  const labelHand = (hand, open = true) => { hand.tag.textContent = hand.held.length ? totalText(hand.held, open) : ""; };

  /** The circles under the player's cards: one for each hand, or the one to bet in. */
  function paintChips(seat) {
    const you = seat.player.isHuman;
    const betting = you && !inHand();
    const amounts = betting ? [ui.bets.main] : seat.shown.map((h) => h.bet);
    const spots = (amounts.length ? amounts : [0]).map((amount, i) => {
      const live = seat.shown[i];
      const node = you
        ? el("button", {
          type: "button", className: "bj-circle", "data-spot": "main", disabled: !betting, onclick: () => place("main"),
          "aria-label": betting ? `Main bet, ${fmtChips(amount)}. Press to add a chip.` : `${fmtChips(amount)} bet`,
        }, [restingChips(amount) ?? el("span", { className: "bj-circle__name", textContent: "Your bet" })])
        : el("span", { className: "bj-circle" }, [restingChips(amount, 22)]);
      if (live && !betting) live.chip = node;
      return node;
    });
    seat.chips.replaceChildren(...spots);
    if (!you) return;
    for (const [id, spot] of Object.entries(seat.side)) {
      const bet = SIDE_BETS[id];
      const amount = betting ? ui.bets[id] : seat.sideShown?.[id] ?? 0;
      spot.querySelector(".chip-pile")?.remove();
      const pile = restingChips(amount, 28);
      if (pile) spot.appendChild(pile);
      spot.disabled = !betting;
      spot.classList.toggle("has-chips", Boolean(amount));
      spot.setAttribute("aria-label", `${bet.name} side bet, ${amount ? fmtChips(amount) : "empty"}. ${bet.text}`);
    }
  }

  function lightTurn(seatNo, handIndex) {
    for (const seat of seats.values()) {
      const theirs = seat.player.seat === seatNo;
      seat.node.classList.toggle("is-acting", theirs);
      seat.shown.forEach((hand, i) => {
        hand.node.classList.toggle("is-live", theirs && i === handIndex);
        hand.node.classList.toggle("is-waiting", theirs && seat.shown.length > 1 && i !== handIndex);
      });
    }
  }

  const you = () => seats.get(human.seat);
  const inHand = () => !["idle", "betting", "complete"].includes(game.phase) || playing;

  // ── The shoe and the count ──────────────────────────────────────────────
  const count = { running: 0, left: game.shoe.remaining };

  function paintShoe() {
    const share = count.left / game.shoe.initialSize;
    const decks = Math.max(0.5, Math.round(count.left / 26) / 2);
    shoe.style.setProperty("--left", String(share));
    shoe.style.setProperty("--cut", String(game.shoe.cutAt / game.shoe.initialSize));
    const past = count.left <= game.shoe.cutAt;
    shoeLabel.textContent = past ? "Last hand" : `${decks} deck${decks === 1 ? "" : "s"} left`;
    shoe.setAttribute("aria-label", past ? "The cut card is out. The next hand starts a new shoe." : `Shoe, about ${shoeLabel.textContent}`);
    countCard.hidden = !counting.on;
    if (!counting.on) return;
    const trueCount = Number((count.running / Math.max(0.5, count.left / 52)).toFixed(1));
    const signed = (n) => (n > 0 ? `+${n}` : String(n).replace("-", "\u2212"));
    const figure = (label, value) => el("span", {}, [label, el("strong", { textContent: counting.hidden ? "?" : signed(value) })]);
    countCard.replaceChildren(figure("Running", count.running), figure("True", trueCount));
    countCard.title = counting.hidden ? "Show the count" : "Hide the count and keep it yourself";
    countCard.setAttribute("aria-label", counting.hidden ? "Card count hidden. Show it." : `Running count ${count.running}, true count ${trueCount}. Hide it.`);
  }

  const see = (card) => { count.running += hiLo(card); };
  const drawFromShoe = () => { count.left -= 1; paintShoe(); };

  function toggleCount() {
    counting.on = !counting.on;
    saveCountSetting(counting);
    countButton.setAttribute("aria-pressed", String(counting.on));
    paintShoe();
    if (counting.on && !playing && !inHand()) say("Counting trainer on", "", "2 to 6 count plus one, tens and aces minus one. Press the count to hide it and keep your own.");
  }
  const countButton = iconButton("chart", "Card counting trainer", toggleCount, { "aria-pressed": String(counting.on) });

  // ── Betting ─────────────────────────────────────────────────────────────
  const say = (text, tone = "", more = "") => {
    headline.textContent = text;
    headline.className = `game__result${tone ? ` is-${tone}` : ""}`;
    detail.textContent = more;
    felt.classList.toggle("has-news", Boolean(text));
  };

  function refuse(text) {
    sfx("error");
    say(text);
  }

  function setBets(bets, sound = "chip") {
    ui.undo.push({ ...ui.bets });
    ui.bets = bets;
    sfx(sound);
    say("");
    paint();
  }

  function place(spot) {
    if (inHand()) return;
    const chip = tray.value;
    const room = wallet.balance - total(ui.bets);
    if (room <= 0) { refuse("All your chips are already down."); return; }
    let add = Math.min(chip, room);
    if (spot !== "main") {
      const most = ui.bets.main - ui.bets[spot];
      if (most <= 0) { refuse("A side bet can match your main bet, not beat it."); return; }
      add = Math.min(add, most);
    }
    setBets({ ...ui.bets, [spot]: ui.bets[spot] + add });
  }

  const undo = () => {
    if (inHand() || !ui.undo.length) return;
    ui.bets = ui.undo.pop();
    sfx("chips");
    say("");
    paint();
  };
  const clear = () => { if (!inHand() && total(ui.bets)) setBets({ ...NO_BETS }, "chips"); };
  const rebet = () => {
    if (inHand() || !ui.last) return;
    if (total(ui.last) > wallet.balance) { refuse(`Your last bet was ${fmtChips(total(ui.last))}, more than you have.`); return; }
    setBets({ ...ui.last }, "chips");
  };
  const double = () => {
    if (inHand() || !total(ui.bets)) return;
    const next = Object.fromEntries(SPOTS.map((id) => [id, ui.bets[id] * 2]));
    if (total(next) > wallet.balance) { refuse(`Doubling needs ${fmtChips(total(next))}, more than you have.`); return; }
    setBets(next, "chips");
  };

  /** The bet waiting in the circle for the next hand: the last one, as far as the chips go. */
  function nextBet() {
    const last = ui.last ?? { ...NO_BETS, main: min };
    if (total(last) <= wallet.balance) return { ...last };
    return { ...NO_BETS, main: Math.min(last.main, wallet.balance) };
  }

  function deal() {
    if (inHand()) return;
    if (ui.bets.main < min) { refuse(`The minimum here is ${fmtChips(min)}.`); return; }
    if (total(ui.bets) > wallet.balance) { refuse("You do not have the chips for that bet."); return; }
    ui.last = { ...ui.bets };
    ui.undo = [];
    peeked = false;
    bookNote = null;
    game.beginRound();
    if (!game.placeHumanBet(ui.bets.main, { pairs: ui.bets.pairs, poker: ui.bets.poker })) { refuse("That bet does not work here."); return; }
    say("");
    clearCards();
    const mine = you();
    mine.shown = [buildHand(mine, { bet: ui.last.main })];
    mine.sideShown = { pairs: ui.last.pairs, poker: ui.last.poker };
    mine.hands.replaceChildren(mine.shown[0].node);
    dealer.say("deal");
    playOut();
  }

  // ── Decisions ───────────────────────────────────────────────────────────
  const legal = () => (playing ? new Set() : game.getCurrentLegalActions());

  async function act(action) {
    if (!legal().has(action)) return;
    const { player, hand } = game.pendingAction;
    const book = game.bookAction(player, hand);
    const spot = { cards: [...hand.cards], up: game.dealer.hand.cards[0], legal: legal(), decks: config.numDecks, hitsSoft17: config.dealerHitsSoft17 };
    const stake = hand.bet;
    game.playerAction(action);
    if (hintsOn()) judge(action, book, spot, stake);
    playOut();
  }

  const keepScore = (right) => {
    if (peeked) return;
    ui.decisions += 1;
    if (right) ui.right += 1;
    runtime.bookStreak = right ? (runtime.bookStreak ?? 0) + 1 : 0;
    track("best", { key: "book_streak_best", value: runtime.bookStreak });
  };

  /** Say whether the play was the book's, and what the difference is worth. */
  async function judge(action, book, spot, stake) {
    keepScore(action === book);
    peeked = false;
    if (action === book) { bookNote = { right: true, text: `${DOING[action]} is the book play.` }; paintBook(); return; }
    const worth = actionValues(spot);
    const cost = Math.max(0, worth[book] - worth[action]) * stake;
    const price = cost < 0.005 ? "It makes next to no difference here." : `${DOING[action]} costs about ${cost < 10 ? `$${cost.toFixed(2)}` : fmtChips(Math.round(cost))} on average.`;
    bookNote = { right: false, text: `The book says ${VERBS[book]}. ${price}` };
    paintBook();
  }

  async function askBook() {
    if (!hintsOn() || !game.pendingAction || playing) return;
    const { player, hand } = game.pendingAction;
    const book = game.bookAction(player, hand);
    const open = legal();
    if (game.pendingAction?.hand !== hand) return;
    peeked = true;
    const worth = actionValues({ cards: hand.cards, up: game.dealer.hand.cards[0], legal: open, decks: config.numDecks, hitsSoft17: config.dealerHitsSoft17 });
    bookNote = { right: true, text: `The book says ${VERBS[book]}.`, worth, stake: hand.bet, best: book };
    paintBook();
  }

  function insure(take) {
    if (!game.pendingInsurance || playing) return;
    const stake = game.maxInsurance();
    game.takeInsurance(take);
    if (hintsOn()) {
      keepScore(!take);
      peeked = false;
      bookNote = take
        ? { right: false, text: `The book never takes insurance. It costs about ${fmtChips(Math.max(1, Math.round(stake * 0.074)))} of every ${fmtChips(stake)} bet.` }
        : { right: true, text: "Declining is the book play." };
      paintBook();
    }
    playOut();
  }

  // ── Playing back what the engine did ────────────────────────────────────
  let playback = Promise.resolve();

  function playOut() {
    const { hands, insuranceBet } = human.roundState;
    leaveWord(session, "blackjack-play", game.phase === "complete" ? `${LAST_HAND} ${netWords(game.humanNet)}`
      : `Your blackjack hand could not be finished after the page closed. You lose the ${fmtChips(hands.reduce((sum, hand) => sum + hand.bet, insuranceBet))} on it.`);
    saveQuietly(ctx);
    if (playing) return playback;
    playing = true;
    paint();
    playback = (async () => {
      try {
        for (let events = game.takeEvents(); events.length && !closed; events = game.takeEvents()) {
          for (const event of events) {
            if (closed) return;
            await show[event.type]?.(event);
          }
        }
      } finally {
        playing = false;
        pacer.reset();
      }
      if (closed) return;
      if (game.phase === "complete") {
        ui.bets = nextBet();
        count.left = game.shoe.remaining;
        count.running = game.count;
        clearWord(session, "blackjack-play");
        showChips(ctx);
      }
      paint();
      if (game.pendingAction) focusTable();
    })();
    return playback;
  }

  /** Keep the player's own seat in view on a small screen. */
  function focusTable() {
    const r = seatsRow.getBoundingClientRect();
    if (r.bottom > window.innerHeight + 40 || felt.getBoundingClientRect().top < -160) felt.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  const show = {
    async shuffle() {
      count.running = 0;
      count.left = game.shoe.initialSize;
      paintShoe();
      say("A new shoe.");
      sfx("shuffle");
      await pacer.wait(700);
      say("");
    },
    async bet({ seat, amount }) {
      const place = seats.get(seat);
      place.shown = [buildHand(place, { bet: amount })];
      place.hands.replaceChildren(place.shown[0].node);
      paintChips(place);
    },
    async card({ seat, hand, card }) {
      const target = seats.get(seat).shown[hand];
      const node = addCard(target, card);
      drawFromShoe();
      see(card);
      dealCard(pacer, node, shoe).then(() => labelHand(target));
      await pacer.wait(235);
    },
    async "dealer-card"({ card, hidden }) {
      const node = cardNode(card, hidden);
      dealerCards.appendChild(node);
      dealerCards.style.setProperty("--n", String(dealerCards.children.length));
      drawFromShoe();
      if (!hidden) see(card);
      const landing = dealCard(pacer, node, shoe, { turn: !hidden });
      const held = dealtToDealer(dealerCards.children.length);
      if (dealerCards.children.length > 2) { await landing; dealerTag.textContent = totalText(held); await pacer.wait(260); return; }
      if (!hidden) landing.then(() => { dealerTag.textContent = totalText(held); });
      await pacer.wait(hidden ? 420 : 235);
    },
    async side({ id, stake, hit, net }) {
      const spot = you().side[id];
      if (hit) {
        spot.classList.add("is-hit");
        say(`${hit.name}. ${SIDE_BETS[id].name} pays ${fmtChips(net)}.`, "win");
        sfx("win");
        await sendChips(pacer, felt, dealer, spot, net);
        await pacer.wait(900);
      } else {
        await sendChips(pacer, felt, spot, dealer, stake, { ms: 320 });
        spot.querySelector(".chip-pile")?.remove();
        spot.classList.remove("has-chips");
        you().sideShown[id] = 0;
      }
    },
    async insurance({ stake }) {
      offer.replaceChildren(el("p", { className: "bj-offer__down" }, ["Insured for ", el("strong", { textContent: fmtChips(stake) })]));
      sfx("chip");
      await pacer.wait(350);
    },
    async peek({ blackjack }) {
      const hole = dealerCards.lastElementChild;
      say("The dealer checks the hole card.");
      await pacer.animate(hole, [{ transform: "none" }, { transform: "rotate(-5deg) translateY(-6px)" }, { transform: "none" }], { ms: 620 });
      if (!blackjack) say("No blackjack. Play on.");
      await pacer.wait(blackjack ? 100 : 420);
      say("");
    },
    async turn({ seat, hand }) {
      lightTurn(seat, hand);
      if (seat === human.seat) say("");
      else await pacer.wait(320);
    },
    async action({ seat, hand, action }) {
      const place = seats.get(seat);
      const target = place.shown[hand];
      if (action === Action.DOUBLE) {
        target.bet *= 2;
        paintChips(place);
        sfx("chips");
      }
      if (seat !== human.seat || action === Action.SURRENDER) {
        target.outcome.textContent = { HIT: "Hit", STAND: "Stand", DOUBLE: "Double", SPLIT: "Split", SURRENDER: "Surrendered" }[action];
        await pacer.wait(260);
        if (action !== Action.SURRENDER) target.outcome.textContent = "";
      }
    },
    async split({ seat, hand }) {
      const place = seats.get(seat);
      const from = place.shown[hand];
      const second = buildHand(place, { bet: from.bet });
      const [moved] = from.held.splice(1, 1);
      from.cards.lastElementChild.remove();
      from.cards.style.setProperty("--n", "1");
      addCard(second, moved);
      place.shown.splice(hand + 1, 0, second);
      from.node.after(second.node);
      place.hands.dataset.hands = String(place.shown.length);
      labelHand(from);
      labelHand(second);
      paintChips(place);
      lightTurn(seat, hand);
      sfx("chips");
      await pacer.animate(second.node, [{ transform: "translateX(-46%)" }, { transform: "none" }], { ms: 320 });
    },
    async reveal({ card }) {
      lightTurn(null, -1);
      const hole = dealerCards.children[1];
      if (!hole) return;
      see(card);
      await pacer.wait(200);
      await turnCard(pacer, hole, card).done;
      dealerTag.textContent = totalText(dealtToDealer(2));
      paintShoe();
      await pacer.wait(380);
    },
    settle: (event) => payOut(event),
  };

  const dealtToDealer = (n) => game.dealer.hand.cards.slice(0, n).filter((_, i) => i !== 1 || game.dealer.holeRevealed || n > 2);

  async function payOut({ results, net }) {
    offer.replaceChildren();
    const mine = results.find((r) => r.isHuman);
    const others = results.filter((r) => !r.isHuman);
    for (const result of others) settleSeat(result);
    await Promise.all([settleSeat(mine), pacer.wait(500)]);
    if (closed) return;
    const { text, tone, more } = describeResult(mine, net);
    say(text, tone, more);
    dealer.say(net > 0 ? "win" : net < 0 ? "lose" : "push");
    if (mine.hands.some((h) => h.outcome === "blackjack")) track("natural");
    if (mine.hands.some((h) => h.doubled && h.net > 0)) track("double_win");
    countWin();
    const size = winSize(net, total(ui.last ?? { ...NO_BETS, main: mine.hands[0].bet }));
    if (size) celebrate(size);
    else sfx(net < 0 ? "lose" : "push");
    await pacer.wait(net > 0 ? 900 : 450);
    await Promise.all(you().shown.map((hand, i) => {
      const pile = hand.chip?.querySelector(".chip-pile");
      if (!pile || mine.hands[i].net < 0) return null;
      pile.style.opacity = "0";
      return sendChips(pacer, felt, hand.chip, dock, mine.hands[i].bet + mine.hands[i].net, { ms: 380 });
    }));
  }

  /** The round's best single bet, for the achievements. */
  function countWin() {
    const mine = game.results.find((r) => r.isHuman);
    if (mine) trackWin(game.humanNet, [...mine.hands, ...Object.values(human.roundState.side), mine.insurance].map((bet) => bet?.net ?? 0));
  }

  /** Mark a seat's hands and move its chips. */
  async function settleSeat({ seat, hands }) {
    const place = seats.get(seat);
    const work = hands.map(async ({ outcome, net, bet }, i) => {
      const hand = place.shown[i];
      hand.node.dataset.outcome = net > 0 ? "win" : net < 0 ? "lose" : "push";
      hand.outcome.textContent = place.player.isHuman && net ? `${OUTCOMES[outcome]} ${signedChips(net)}` : OUTCOMES[outcome];
      hand.node.classList.remove("is-waiting", "is-live");
      labelHand(hand, false);
      if (!hand.chip) return;
      if (net < 0) {
        const pile = hand.chip.querySelector(".chip-pile");
        if (pile) pile.style.opacity = "0";
        await sendChips(pacer, felt, hand.chip, dealer, -net, { delay: i * 120 });
      } else if (net > 0) {
        await sendChips(pacer, felt, dealer, hand.chip, net, { delay: i * 120 });
        if (place.player.isHuman) hand.chip.replaceChildren(restingChips(bet + net));
      }
      hand.bet = bet + net;
    });
    await Promise.all(work);
  }

  /** The result as a sentence, and how it came about. */
  function describeResult(mine, net) {
    const { hand } = game.dealer;
    const dealt = hand.isBlackjack ? "The dealer has blackjack." : hand.isBust ? `The dealer busts with ${hand.value}.` : `The dealer has ${hand.value}.`;
    const parts = [];
    const [only] = mine.hands;
    if (mine.hands.length > 1) {
      parts.push(`${listText(mine.hands.map((h, i) => `${i ? "hand" : "Hand"} ${i + 1} ${h.net > 0 ? `wins ${fmtChips(h.net)}` : h.net < 0 ? `loses ${fmtChips(-h.net)}` : "pushes"}`))}. ${dealt}`);
    } else if (only.outcome === "blackjack") parts.push("Blackjack pays 3 to 2.");
    else if (only.outcome === "bust") parts.push(`You bust with ${only.value}.`);
    else if (only.outcome === "surrender") parts.push("Half your bet comes back.");
    else parts.push(hand.isBust || hand.isBlackjack ? dealt : `${only.value} against ${hand.value}.`);
    if (mine.insurance) parts.push(mine.insurance.net > 0 ? `Insurance pays ${fmtChips(mine.insurance.net)}.` : `Insurance loses ${fmtChips(mine.insurance.bet)}.`);
    const sides = Object.entries(human.roundState.side).map(([id, side]) => ({ name: SIDE_BETS[id].name, ...side }));
    for (const side of sides) parts.push(side.hit ? `${side.name} pays ${fmtChips(side.net)}.` : `${side.name} loses ${fmtChips(side.stake)}.`);
    const more = parts.join(" ");
    if (net > 0) return { text: only.outcome === "blackjack" && mine.hands.length === 1 ? `Blackjack! You win ${fmtChips(net)}` : `You win ${fmtChips(net)}`, tone: "win", more };
    if (net < 0) return { text: `You lose ${fmtChips(-net)}`, tone: "loss", more };
    const flat = mine.hands.length === 1 && only.outcome === "push" && !mine.insurance && !sides.length;
    return { text: flat ? "Push. Your bet comes back" : "You come out even", tone: "", more };
  }

  // ── The dock ────────────────────────────────────────────────────────────
  const tray = createTray(min);
  const readout = el("p", { className: "wd-readout" });
  const tools = {
    undo: toolButton("undo", "Undo", "Z", undo),
    clear: toolButton("clear", "Clear", "C", clear),
    rebet: toolButton("repeat", "Rebet", "R", rebet),
    double: toolButton("double", "Double", "D", double),
  };
  const go = primaryButton("Deal", deal);
  go.setAttribute("aria-label", "Deal");
  const betDock = el("div", { className: "wd-dock bj-bet-dock" }, [readout, tray.node, el("div", { className: "wd-tools", role: "group", "aria-label": "Bets" }, Object.values(tools)), go]);

  const prompt = el("p", { className: "bj-prompt" });
  const moves = {
    [Action.HIT]: keyButton("Hit", "H", () => act(Action.HIT), "btn big"),
    [Action.STAND]: keyButton("Stand", "S", () => act(Action.STAND), "btn big"),
    [Action.DOUBLE]: keyButton("Double", "D", () => act(Action.DOUBLE), "btn big"),
    [Action.SPLIT]: keyButton("Split", "P", () => act(Action.SPLIT), "btn big"),
  };
  const skip = keyButton("Skip ahead", "Space", () => pacer.skip(), "btn ghost small bj-skip");
  const ask = keyButton("Ask the book", "B", askBook, "btn small bj-ask");
  const playDock = el("div", { className: "bj-play-dock" }, [
    el("div", { className: "bj-play-dock__line" }, [prompt, ask, skip]), el("div", { className: "bj-moves" }, Object.values(moves)),
  ]);
  const book = el("div", { className: "bj-book", role: "status" });
  const dock = el("div", { className: "game__dock bj-dock" }, [book, betDock, playDock]);

  function paintBook() {
    book.hidden = !hintsOn();
    ask.hidden = !hintsOn() || playing || !game.pendingAction;
    if (!hintsOn()) return;
    if (!bookNote) {
      book.className = "bj-book";
      book.replaceChildren(el("span", { className: "dim", textContent: ui.decisions ? `You have played ${ui.right} of ${ui.decisions} by the book.` : "The book knows the best play for every hand." }));
      return;
    }
    const { right, text, worth, best, stake } = bookNote;
    const bars = [];
    if (worth) {
      const entries = Object.entries(worth).sort((a, b) => b[1] - a[1]);
      for (const [action, value] of entries) {
        const chips = value * stake;
        bars.push(el("span", { className: `bj-worth${action === best ? " is-best" : ""}`, style: `--v:${Math.max(3, ((value + 2) / 4) * 100)}%` }, [
          el("span", { textContent: VERBS[action][0].toUpperCase() + VERBS[action].slice(1) }),
          el("strong", { textContent: `${chips < 0 ? "\u2212" : "+"}$${Math.abs(chips).toFixed(Math.abs(chips) < 100 ? 2 : 0)}` }),
        ]));
      }
      bars.unshift(el("span", { className: "dim", textContent: "Worth on average:" }));
    }
    book.className = `bj-book ${right ? "is-right" : "is-wrong"}`;
    book.replaceChildren(
      el("strong", { textContent: text }),
      ...bars,
      worth || !ui.decisions ? "" : el("span", { className: "dim", textContent: `${ui.right} of ${ui.decisions} by the book.` }),
    );
  }

  function paintOffer() {
    felt.classList.remove("has-offer");
    if (playing) {
      if (offer.querySelector("button")) offer.replaceChildren();
      return;
    }
    const nodes = [];
    if (game.pendingInsurance) {
      const stake = game.maxInsurance();
      const hand = human.roundState.hands[0];
      const evenMoney = hand.isBlackjack && stake * 2 === hand.bet;
      nodes.push(el("div", { className: "bj-insurance" }, [
        el("p", { textContent: evenMoney ? `Take even money? You keep a sure ${fmtChips(hand.bet)} win.` : "Insurance? It pays 2 to 1 if the dealer has blackjack." }),
        keyButton(evenMoney ? "Even money" : `Insure ${fmtChips(stake)}`, "I", () => insure(true), "btn"),
        el("button", { type: "button", className: "btn primary", "aria-label": "Decline", onclick: () => insure(false) }, [el("span", { textContent: "Decline" }), el("kbd", { "aria-hidden": "true", textContent: "N" })]),
      ]));
    } else if (legal().has(Action.SURRENDER)) {
      const { bet } = game.pendingAction.hand;
      nodes.push(keyButton(`Surrender, get back ${fmtChips(Math.floor(bet / 2))}`, "U", () => act(Action.SURRENDER), "btn small bj-surrender"));
    } else if (human.roundState.insuranceBet && game.phase === "player") return;
    felt.classList.toggle("has-offer", nodes.length > 0);
    offer.replaceChildren(...nodes);
  }

  function promptText() {
    if (game.pendingInsurance) return "The dealer shows an ace.";
    if (!game.pendingAction) return "";
    const { hand, player } = game.pendingAction;
    const up = game.dealer.hand.cards[0];
    const upText = up.isAce ? "an ace" : up.value === 8 ? "an 8" : `a ${up.value}`;
    const which = player.roundState.hands.length > 1 ? `Hand ${player.roundState.currentHandIndex + 1}: ` : "You have ";
    return `${which}${hand.isSoft ? "soft " : ""}${hand.value} against ${upText}.`;
  }

  // ── Drawing the state ───────────────────────────────────────────────────
  function clearCards() {
    dealerCards.replaceChildren();
    dealerCards.style.setProperty("--n", "0");
    dealerTag.textContent = "";
    offer.replaceChildren();
    for (const seat of seats.values()) {
      seat.shown = [];
      seat.hands.replaceChildren();
      delete seat.hands.dataset.hands;
      for (const spot of Object.values(seat.side)) spot.classList.remove("is-hit");
    }
  }

  /** Put everything where the engine has it, with nothing moving. */
  function layOut() {
    game.takeEvents();
    clearCards();
    count.left = game.shoe.remaining;
    count.running = game.count;
    const { cards } = game.dealer.hand;
    cards.forEach((card, i) => dealerCards.appendChild(cardNode(card, i === 1 && !game.dealer.holeRevealed)));
    dealerCards.style.setProperty("--n", String(cards.length));
    if (cards.length) dealerTag.textContent = totalText(dealtToDealer(cards.length));
    for (const seat of seats.values()) {
      const { hands, side } = seat.player.roundState;
      seat.shown = hands.map((h) => {
        const hand = buildHand(seat, { bet: h.bet });
        for (const card of h.cards) addCard(hand, card);
        labelHand(hand, game.phase !== "complete");
        return hand;
      });
      seat.sideShown = Object.fromEntries(Object.entries(side).map(([id, s]) => [id, s.hit ? s.stake : 0]));
      seat.hands.replaceChildren(...seat.shown.map((h) => h.node));
      if (seat.shown.length > 1) seat.hands.dataset.hands = String(seat.shown.length);
      const result = game.results.find((r) => r.seat === seat.player.seat);
      result?.hands.forEach((h, i) => {
        seat.shown[i].node.dataset.outcome = h.net > 0 ? "win" : h.net < 0 ? "lose" : "push";
        seat.shown[i].outcome.textContent = OUTCOMES[h.outcome];
        seat.shown[i].bet = h.bet + h.net;
      });
    }
    if (game.phase === "complete" && game.results.length) {
      const { text, tone, more } = describeResult(game.results.find((r) => r.isHuman), game.humanNet);
      say(text, tone, more);
    }
  }

  function paint() {
    notes.replaceChildren(ctx.statusBanner() ?? "");
    for (const seat of seats.values()) paintChips(seat);
    paintShoe();
    paintOffer();
    const betting = !inHand();
    const broke = betting && wallet.balance < min;
    betDock.hidden = !betting;
    playDock.hidden = betting;
    root.classList.toggle("is-betting", betting);
    if (betting) {
      lightTurn(null, -1);
      const onFelt = total(ui.bets);
      tray.refresh(wallet.balance);
      readout.replaceChildren(
        el("span", {}, ["Your bet ", el("strong", { textContent: fmtChips(onFelt) })]),
        el("span", { className: "wd-readout__sitting", textContent: game.handsPlayed ? `${standing(game.sessionNet)} after ${game.handsPlayed} hand${game.handsPlayed === 1 ? "" : "s"}` : "Tap a circle to add chips" }),
      );
      tools.undo.disabled = !ui.undo.length;
      tools.clear.disabled = tools.double.disabled = !onFelt;
      tools.rebet.disabled = !ui.last;
      go.disabled = broke;
      if (broke) { offer.replaceChildren(brokeNote(ctx, min)); felt.classList.add("has-offer"); }
    } else {
      const open = legal();
      for (const [action, button] of Object.entries(moves)) button.disabled = !open.has(action);
      if (game.pendingAction && !playing) {
        const { hand, player } = game.pendingAction;
        relabel(moves[Action.DOUBLE], `Double, ${fmtChips(hand.bet)}`, "D");
        lightTurn(player.seat, player.roundState.currentHandIndex);
      }
      prompt.textContent = playing ? "" : promptText();
      skip.hidden = !playing;
    }
    paintBook();
  }

  // ── The felt follows its contents ───────────────────────────────────────
  let drawn = "";
  function drawFelt() {
    const box = felt.getBoundingClientRect();
    if (!box.width) return;
    const head = dealerHand.getBoundingClientRect();
    const band = { top: head.bottom - box.top, bottom: seatsRow.getBoundingClientRect().top - box.top };
    const key = [box.width, box.height, band.top, band.bottom].map(Math.round).join();
    if (key === drawn) return;
    drawn = key;
    floor.innerHTML = feltSvg(Math.round(box.width), Math.round(box.height), band, config.dealerHitsSoft17);
  }
  const watcher = new ResizeObserver(drawFelt);
  watcher.observe(felt);
  watcher.observe(seatsRow);

  async function askToLeave() {
    if (inHand() && game.phase !== "complete") {
      const sure = await confirmDialog({
        title: "Leave in the middle of a hand?", text: "You stand on what you have and the dealer plays the hand out.", confirm: "Stand and leave", cancel: "Keep playing",
      });
      if (!sure || closed) return;
    }
    leave();
  }

  for (const player of game.players) {
    const seat = buildSeat(player);
    seats.set(player.seat, seat);
    seatsRow.appendChild(seat.node);
  }

  const leaveTable = leaveButton(askToLeave, "Leave table");
  leaveTable.setAttribute("aria-label", "Leave table");
  const decks = `${config.numDecks} deck${config.numDecks === 1 ? "" : "s"}`;
  const root = el("div", { className: "game bj" }, [
    gameTop("Blackjack", {
      limits: `${limitsText(min)}. ${decks}`,
      extras: [oddsButton("blackjack", { decks: config.numDecks, hitsSoft17: config.dealerHitsSoft17 }), countButton, leaveTable],
    }),
    notes, felt, dock,
  ]);

  const moving = (action) => () => (inHand() ? (act(action), true) : false);
  const releaseKeys = gameKeys(ctx, root, {
    h: moving(Action.HIT), s: moving(Action.STAND), u: moving(Action.SURRENDER),
    // P also opens the phone, which must not cover a hand when a split is not on offer.
    p: moving(Action.SPLIT),
    d: () => { if (inHand()) act(Action.DOUBLE); else double(); },
    i: () => (game.pendingInsurance ? insure(true) : false), n: () => (game.pendingInsurance ? insure(false) : false), b: () => { askBook(); },
    z: undo, c: clear, r: rebet,
    space: () => { if (playing) pacer.skip(); else deal(); },
    enter: () => { if (playing) pacer.skip(); else deal(); },
  });
  const releaseExit = settleOnExit(ctx, () => {
    const live = !["idle", "betting", "complete"].includes(game.phase);
    const unseen = live || playing;
    abandon();
    if (unseen) leaveWord(session, "blackjack-play", `${live ? "Your blackjack hand was cut short, so you stood on it." : LAST_HAND} ${netWords(game.humanNet)}`);
  });
  const releaseDock = watchDock(dock);

  layOut();
  focusFirst(root, go);
  root.update = () => {
    human.bankroll = wallet.balance;
    if (game.events.length && !playing) { playOut(); return; }
    if (!playing) {
      if (!inHand() && total(ui.bets) > wallet.balance) ui.bets = nextBet();
      if (!inHand() && !ui.bets.main && !ui.undo.length) ui.bets = nextBet();
      paint();
    }
  };
  // An old verdict is out of date by the time hints come back on.
  root.follow = (key) => { if (key === "hints") { bookNote = null; paintBook(); } };
  root.dispose = () => {
    closed = true;
    // A hand played out as the player got up is settled, but was never shown.
    if (game.phase === "complete") countWin();
    pacer.skip();
    watcher.disconnect();
    releaseKeys();
    releaseExit();
    releaseDock();
  };
  return root;
}
