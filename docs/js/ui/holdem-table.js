/** The hold'em table in play: the deal, everyone's turns one at a time, betting and the showdown. */
import { fmtChips } from "../core.js";
import { track, trackWin } from "../achievements.js";
import { seeded } from "../gfx/hash.js";
import { takeToTable } from "../holdem/bankroll.js";
import { BOT_STYLES } from "../holdem/bots.js";
import { cardCode, estimateEquity, faceUpEquity } from "../holdem/equity.js";
import { BettingAction, Street } from "../holdem/game.js";
import { bestHandFromCards, handLabel } from "../holdem/hand_eval.js";
import { MAX_BUY_IN_BLINDS, USUAL_BUY_IN_BLINDS } from "../holdem/stakes.js";
import { getSetting } from "../settings.js";
import { sfx } from "../sound.js";
import { leaveWord } from "../while-away.js";
import {
  createPacer, dealCard, focusFirst, gameKeys, guestPortrait, keyButton, relabel, restingChips, sendChips, settleOnExit, showChips, standing, turnCard, watchDock,
} from "./card-table.js";
import { confirmDialog, modalOpen, openModal } from "./dialogs.js";
import { holdemFeltSvg, isTall, layoutFor, lookOf, placesFor } from "./holdem-felt.js";
import { buyInPicker, openRankings } from "./holdem-parts.js";
import { createPlayingCardEl } from "./playing-cards.js";
import { el } from "./shell.js";
import { celebrate, dealerSpot, gameTop, leaveButton, oddsButton, tableFelt, winSize } from "./table-kit.js";
import { primaryButton, saveQuietly } from "./wheel-dice-kit.js";

const TRIALS = 1500;
const percent = (share) => `${Math.round(share * 100)}%`;
const same = (a, b) => a.rank === b.rank && a.suit === b.suit;

/**
 * @param {object} ctx host context
 * @param {{ leave: () => void, abandon: () => void }} actions `abandon` settles without leaving the page
 */
export function buildHoldemTable(ctx, { leave, abandon }) {
  const { runtime, session } = ctx;
  const sitting = runtime.holdem;
  const { table } = sitting;
  const pacer = createPacer();
  const human = 0;
  let playing = false;
  let closed = false;
  let allOpen = false;
  let paid = true;

  // ── Parts that stay put ─────────────────────────────────────────────────
  const notes = el("div");
  const floor = el("div", { className: "hd-floor" });
  const dealer = dealerSpot(ctx, "holdem");
  dealer.classList.add("hd-dealer");
  const deck = el("span", { className: "hd-deck" }, [createPlayingCardEl(null, { deal: false })]);
  const muck = el("span", { className: "hd-muck" });
  const house = el("div", { className: "hd-house" }, [muck, dealer, deck]);
  const potChips = el("div", { className: "hd-pot__chips" });
  const potText = el("p", { className: "hd-pot__text" });
  const pot = el("div", { className: "hd-pot" }, [potChips, potText]);
  const headline = el("p", { className: "game__result" });
  const detail = el("p", { className: "hd-news__detail" });
  const news = el("div", { className: "hd-news", role: "status", "aria-live": "polite" }, [headline, detail]);
  const board = el("div", { className: "hd-board" });
  const button = el("span", { className: "hd-button", role: "img", "aria-label": "Dealer button", textContent: "D" });
  const scene = el("div", { className: "game__felt hd-felt", "data-felt": tableFelt(runtime), onclick: (e) => { if (playing && !e.target.closest("button")) pacer.skip(); } }, [
    floor, house, pot, board, news, button,
  ]);

  // ── Seats ───────────────────────────────────────────────────────────────
  const places = placesFor(table.players.length - 1);
  const seats = table.players.map((player, index) => {
    const you = index === human;
    const cards = el("div", { className: "hd-cards" });
    const name = el("strong");
    const stack = el("span");
    const act = el("p", { className: "hd-act" });
    const face = el("div", { className: "hd-face" });
    const label = el("p", { className: "hd-hand-label" });
    const plate = el("div", { className: "hd-plate" }, [name, stack]);
    const node = el("div", { className: `hd-seat${you ? " is-you" : ""}`, "data-place": places[index] }, you ? [cards, el("div", { className: "hd-you-side" }, [plate, label, act])] : [face, cards, plate, act]);
    const bet = el("div", { className: "hd-bet" });
    scene.append(bet, node);
    return { index, you, node, cards, name, stack, act, face, label, bet, hole: [], amount: 0 };
  });

  function introduce(seat) {
    const player = table.players[seat.index];
    seat.name.textContent = player.name;
    if (seat.you) return;
    seat.node.title = BOT_STYLES[player.style]?.name ?? "";
    seat.face.replaceChildren(guestPortrait(lookOf(player.name), { size: 144, turn: seat.node.dataset.place < "c" ? 0.35 : -0.35 }));
  }

  /** Whoever is at this end of the wire: the seat's stack as a target for chips. */
  const pocket = (seat) => seat.stack;

  function setBet(seat, amount) {
    seat.amount = amount;
    seat.bet.replaceChildren(restingChips(amount, scene.clientWidth < 640 ? 22 : 28) ?? "");
  }

  /** `gathered` lies in the middle; `total` also counts the bets still in front of people. */
  function setPot(gathered, split = [], total = gathered) {
    pot.classList.toggle("is-empty", !total);
    const piles = split.length > 1 ? split : [gathered].filter(Boolean);
    potChips.replaceChildren(...piles.map((n) => restingChips(n, 26)));
    const side = split.slice(1).map(fmtChips).join(" and ");
    potText.textContent = !total ? "" : side ? `Main pot ${fmtChips(split[0])}, side ${split.length > 2 ? "pots" : "pot"} ${side}` : `Pot ${fmtChips(total)}`;
  }
  const betsOut = (view) => view.seats.reduce((sum, s) => sum + s.bet, 0);

  /** Chips behind each player, and who is out of the hand. */
  function setStacks(view) {
    view.seats.forEach((state, i) => {
      const seat = seats[i];
      seat.stack.textContent = state.allIn && !paid ? "All in" : fmtChips(state.stack);
      seat.node.classList.toggle("is-folded", state.folded);
      seat.node.classList.toggle("is-all-in", state.allIn);
    });
  }

  const viewNow = () => ({
    pot: table.pot, street: table.street, community: table.community, pots: [],
    seats: table.players.map((p) => ({ stack: p.stack, bet: p.betThisStreet, folded: p.folded, allIn: p.allIn })),
  });

  function setAct(seat, text = "", tone = "") {
    seat.act.textContent = text;
    seat.act.dataset.tone = tone;
  }

  function light(index, thinking = false) {
    seats.forEach((seat, i) => {
      seat.node.classList.toggle("is-acting", i === index);
      seat.node.classList.toggle("is-thinking", i === index && thinking);
    });
  }

  const say = (text, tone = "", more = "") => {
    headline.textContent = text;
    headline.className = `game__result${tone ? ` is-${tone}` : ""}`;
    detail.replaceChildren(...[more].flat().filter(Boolean).map((line) => el("span", { textContent: line })));
    scene.classList.toggle("has-news", Boolean(text));
  };

  const shownBoard = [];

  function labelMine() {
    const { label } = seats[human];
    const { hole, folded } = table.players[human];
    if (hole.length < 2) { label.textContent = ""; return; }
    if (folded) { label.textContent = "You folded"; return; }
    if (shownBoard.length >= 3) { label.textContent = handLabel(bestHandFromCards([...hole, ...shownBoard]).score); return; }
    const [a, b] = hole;
    label.textContent = a.rank === b.rank ? "A pair to start" : a.suit === b.suit ? "Suited" : "";
  }

  // ── Playing back what the engine did ────────────────────────────────────
  function clearTable() {
    allOpen = false;
    shownBoard.length = 0;
    board.replaceChildren(...Array.from({ length: 5 }, () => el("span", { className: "hd-slot" })));
    muck.replaceChildren();
    setPot(0);
    say("");
    scene.classList.remove("is-showdown");
    for (const seat of seats) {
      seat.hole = [];
      seat.cards.replaceChildren();
      seat.label.textContent = "";
      seat.node.classList.remove("is-winner", "is-folded", "is-all-in");
      setAct(seat);
      setBet(seat, 0);
    }
  }

  function addBoardCard(card) {
    const node = createPlayingCardEl(card, { deal: false });
    board.children[shownBoard.length].replaceChildren(node);
    shownBoard.push(card);
    return node;
  }

  function giveCard(seat, card, faceUp) {
    const node = createPlayingCardEl(faceUp ? card : null, { deal: false });
    seat.hole.push({ card, node });
    seat.cards.appendChild(node);
    return node;
  }

  /** Bring the bets into the middle. */
  async function sweepBets(total, pots) {
    const live = seats.filter((seat) => seat.amount);
    await Promise.all(live.map((seat) => {
      const flight = sendChips(pacer, scene, seat.bet, pot, seat.amount, { ms: 380, size: 22 });
      setBet(seat, 0);
      return flight;
    }));
    setPot(total, pots);
  }

  /** Turn over every hand still in. */
  async function openHands() {
    const closedHands = seats.filter((seat) => !seat.you && !table.players[seat.index].folded && seat.hole.length && seat.node.dataset.open !== "true");
    for (const seat of closedHands) {
      seat.node.dataset.open = "true";
      const turns = seat.hole.map((held) => {
        const { node, done } = turnCard(pacer, held.node, held.card);
        held.node = node;
        return done;
      });
      await Promise.all(turns);
      await pacer.wait(260);
    }
    allOpen = true;
  }

  /** With every live hand face up, show what each is worth. */
  function showChances() {
    const live = seats.filter((seat) => !table.players[seat.index].folded && seat.hole.length);
    const shares = faceUpEquity(live.map((seat) => seat.hole.map((h) => cardCode(h.card))), shownBoard.map(cardCode));
    live.forEach((seat, i) => setAct(seat, `Wins ${percent(shares[i])}`, "chance"));
  }

  const show = {
    async seat({ seat: index, left }) {
      const seat = seats[index];
      introduce(seat);
      setStacks({ seats: table.players.map((p) => ({ stack: p.stack, folded: false, allIn: false })) });
      say(`${table.players[index].name} sits down`, "", `${left} ran out of chips.`);
      await pacer.wait(1100);
    },
    async deal({ dealer: on, smallBlind, bigBlind, view }) {
      clearTable();
      paid = false;
      pots.shown = [];
      for (const seat of seats) delete seat.node.dataset.open;
      placeButton(on);
      sfx("shuffle");
      await pacer.wait(350);
      setStacks(view);
      for (const [index, text] of [[smallBlind, "Small blind"], [bigBlind, "Big blind"]]) {
        const { bet } = view.seats[index];
        if (!bet) continue;
        setAct(seats[index], text);
        await sendChips(pacer, scene, pocket(seats[index]), seats[index].bet, bet, { ms: 260, size: 22 });
        setBet(seats[index], bet);
      }
      setPot(0, [], view.pot);
      const order = seats.map((_, i) => seats[(on + 1 + i) % seats.length]).filter((seat) => table.players[seat.index].hole.length);
      for (const round of [0, 1]) {
        for (const seat of order) {
          dealCard(pacer, giveCard(seat, table.players[seat.index].hole[round], seat.you), deck, { ms: 320 });
          await pacer.wait(95);
        }
      }
      await pacer.wait(300);
      labelMine();
    },
    async action({ seat: index, action, view }) {
      const seat = seats[index];
      const state = view.seats[index];
      const did = (verb) => (seat.you ? verb : `${verb}s`);
      light(index);
      if (action === "fold") {
        setAct(seat, seat.you ? "" : did("Fold"), "quiet");
        sfx("flip");
        const away = seat.hole.map(({ node }) => pacer.animate(node, [{ transform: "none", opacity: 1 }, { transform: seat.you ? "translateY(-60px) rotate(-14deg)" : "scale(.6) rotate(30deg)", opacity: 0 }], { ms: 320, fill: "forwards" }));
        await Promise.all(away);
        if (!seat.you) { seat.cards.replaceChildren(); seat.hole = []; } else for (const { node } of seat.hole) node.getAnimations?.().forEach((a) => a.cancel());
        setStacks(view);
        labelMine();
      } else if (action === "check") {
        setAct(seat, did("Check"), "quiet");
        sfx("tick");
      } else {
        const put = state.bet - seat.amount;
        const opening = action === "raise" && !view.seats.some((s, i) => i !== index && s.bet);
        setAct(seat, state.allIn ? "All in" : action === "call" ? `${did("Call")} ${fmtChips(put)}` : `${opening ? did("Bet") : `${did("Raise")} to`} ${fmtChips(state.bet)}`, action === "raise" ? "raise" : "");
        await sendChips(pacer, scene, pocket(seat), seat.bet, put, { ms: 340, size: 22 });
        setBet(seat, state.bet);
        setStacks(view);
        setPot(view.pot - betsOut(view), pots.shown, view.pot);
      }
      await pacer.wait(seat.you ? 120 : 420);
    },
    async uncalled({ seat: index, amount, view }) {
      const seat = seats[index];
      await sendChips(pacer, scene, seat.bet, pocket(seat), amount, { ms: 320, size: 22 });
      setBet(seat, Math.max(0, seat.amount - amount));
      setStacks(view);
    },
    async street({ view }) {
      light(-1);
      await pacer.wait(200);
      pots.shown = view.pots;
      await sweepBets(view.pot, view.pots);
      setStacks(view);
      const live = view.seats.filter((s) => !s.folded);
      const runOut = live.length > 1 && live.filter((s) => !s.allIn).length < 2;
      if (runOut && !allOpen) {
        await openHands();
        showChances();
        await pacer.wait(900);
      }
      if (!runOut) for (const seat of seats) if (!view.seats[seat.index].folded) setAct(seat, view.seats[seat.index].allIn ? "All in" : "");
      const burn = createPlayingCardEl(null, { deal: false });
      muck.appendChild(burn);
      dealCard(pacer, burn, deck, { ms: 260, turn: false });
      await pacer.wait(240);
      for (const card of view.community.slice(shownBoard.length)) {
        dealCard(pacer, addBoardCard(card), deck, { ms: 380 });
        await pacer.wait(130);
      }
      await pacer.wait(280);
      labelMine();
      if (runOut) { showChances(); await pacer.wait(view.community.length < 5 ? 1100 : 700); }
    },
    async showdown({ view }) {
      light(-1);
      await sweepBets(view.pot, view.pots);
      setStacks(view);
      say("Showdown");
      if (!allOpen) await openHands();
      for (const { name, score } of table.showdownScores) {
        const seat = seats[table.players.findIndex((p) => p.name === name)];
        setAct(seat, seat.you ? "" : handLabel(score), "hand");
      }
      await pacer.wait(500);
    },
    async award({ result, view }) {
      light(-1);
      if (seats.some((seat) => seat.amount)) await sweepBets(result.total, []);
      const used = result.pots.flatMap(({ hand }) => hand?.cards ?? []);
      if (used.length) {
        scene.classList.add("is-showdown");
        const nodes = [...seats.flatMap((seat) => seat.hole), ...shownBoard.map((card, i) => ({ card, node: board.children[i].firstElementChild }))];
        for (const { card, node } of nodes) node.classList.toggle("is-used", used.some((c) => same(c, card)));
      }
      const { text, tone, more } = describe(result);
      say(text, tone, more);
      if (result.uncontested) for (const { seat } of result.won) setAct(seats[seat], "Wins", "hand");
      for (const { seat } of result.won) seats[seat].node.classList.add("is-winner");
      dealer.say(result.net[human] > 0 ? "win" : result.net[human] < 0 ? "lose" : "idle");
      if (tone === "win") reward(result);
      else if (result.net[human] < 0) sfx("lose");
      await Promise.all(result.won.map(({ seat, amount }) => sendChips(pacer, scene, pot, pocket(seats[seat]), amount, { ms: 520 })));
      paid = true;
      setPot(0);
      setStacks(view);
      await pacer.wait(500);
    },
  };

  /** The pots as they stood when this street began. */
  const pots = { shown: [] };

  function reward(result) {
    const mine = result.pots.filter((p) => p.winners.some((w) => w.isHuman));
    if (result.uncontested) track("uncontested");
    if (mine.some((p) => p.hand?.score.handClass >= 8)) track("straight_flush");
    trackWin(result.net[human]);
    celebrate(winSize(result.net[human], table.human.totalInHand) ?? "small");
  }

  /** Who won and with what, from the player's side of the table. */
  function describe(result) {
    const net = result.net[human];
    const mine = result.won.find(({ player }) => player.isHuman);
    const several = result.won.length > 1;
    // With many winners, or on a phone, the hands are named under each player only.
    const brief = result.won.length > 2;
    const narrow = scene.clientWidth < 640;
    let lines = [];
    if (brief) {
      lines = [`${result.won.map(({ player, amount }) => `${player.name} ${fmtChips(amount)}`).join(", ")}.`];
    } else if (several) {
      lines = result.won.map(({ player, amount }) => {
        const { hand } = result.pots.find((p) => p.winners.includes(player));
        return `${player.isHuman ? "You take" : `${player.name} takes`} ${fmtChips(amount)}${narrow ? "" : ` with ${hand.words}`}.`;
      });
    }
    const [first] = result.pots;
    if (result.uncontested) {
      return mine ? { text: `You win ${fmtChips(mine.amount)}`, tone: "win", more: "Everyone else folded." } : { text: `${first.winners[0].name} wins ${fmtChips(first.amount)}`, tone: "", more: "Everyone else folded." };
    }
    const words = `with ${first.hand.words}`;
    if (mine && net > 0) return { text: `You win ${fmtChips(mine.amount)}`, tone: "win", more: lines.length ? lines : `${words[0].toUpperCase()}${words.slice(1)}.` };
    if (mine) return { text: net < 0 ? `You get back ${fmtChips(mine.amount)}` : "You break even", tone: "", more: lines };
    if (several) return { text: result.pots.length > 1 ? "The pots are paid" : "Split pot", tone: "", more: lines };
    return { text: `${first.winners[0].name} wins ${fmtChips(result.total)}`, tone: "", more: `${words[0].toUpperCase()}${words.slice(1)}.` };
  }

  function remember() {
    sitting.history.unshift({
      number: sitting.hands, hole: [...table.human.hole], board: [...table.community], net: table.lastResult?.net[human] ?? 0, lines: [...table.actionLog],
    });
    sitting.history.length = Math.min(sitting.history.length, 30);
  }

  /** Save the player's chips with the table, without a word to the screen. */
  function sync() {
    session.holdemEscrow = table.human.stack;
    saveQuietly(ctx);
  }

  const pause = seeded(`${table.players.map((p) => p.name).join()} ${sitting.hands}`);

  /** Play everything back, then let the others act until it is the player's turn. */
  async function run() {
    if (playing) return;
    playing = true;
    paint();
    try {
      for (;;) {
        for (let events = table.takeEvents(); events.length; events = table.takeEvents()) {
          status.textContent = table.human.folded ? "You are out of this hand" : "";
          for (const event of events) {
            if (closed) return;
            await show[event.type]?.(event);
          }
        }
        if (closed || table.handOver || table.players[table.actionIndex].isHuman) break;
        light(table.actionIndex, true);
        status.textContent = `${table.players[table.actionIndex].name} is thinking`;
        await pacer.wait(380 + pause() * 650);
        if (closed) return;
        table.actOnce();
        if (table.handOver) remember();
        sync();
      }
    } finally {
      playing = false;
      pacer.reset();
    }
    if (closed) return;
    paint();
  }

  // ── Decisions ───────────────────────────────────────────────────────────
  const myTurn = () => !playing && !table.handOver && table.players[table.actionIndex]?.isHuman;
  const legal = () => (myTurn() ? table.legalActions(table.human) : new Set());
  const toCall = () => Math.min(table.human.stack, Math.max(0, table.currentBet - table.human.betThisStreet));

  function act(action, raiseTo = null) {
    if (!legal().has(action)) return;
    table.applyAction(table.human, action, raiseTo);
    if (table.handOver) remember();
    sync();
    run();
  }

  function nextHand() {
    if (playing || !table.handOver) return;
    if (table.human.stack <= 0) { topUp(); return; }
    sitting.hands += 1;
    table.startHand();
    if (table.handOver) remember();
    sync();
    run();
  }

  function topUp() {
    if (playing || !table.handOver) return;
    const room = table.bigBlind * MAX_BUY_IN_BLINDS - table.human.stack;
    const max = Math.min(room, session.wallet.balance);
    const min = Math.min(max, table.human.stack > 0 ? table.bigBlind : table.bigBlind * 5);
    if (max <= 0) {
      openModal({ title: "Top up", body: el("p", { textContent: room <= 0 ? "You already have the most this table allows." : "You have no chips left to bring to the table." }) });
      return;
    }
    const short = table.bigBlind * USUAL_BUY_IN_BLINDS - table.human.stack;
    const full = short > 0 ? Math.min(max, Math.max(min, short)) : max;
    const picker = buyInPicker({ min, max, value: full, bigBlind: table.bigBlind, held: table.human.stack });
    const dialog = openModal({
      title: table.human.stack > 0 ? "Top up" : "Buy back in",
      body: [el("p", { textContent: `You have ${fmtChips(table.human.stack)} on the table and ${fmtChips(session.wallet.balance)} in your pocket.` }), picker.node],
      actions: [
        el("button", { type: "button", className: "btn", textContent: "Cancel", onclick: () => dialog.close() }),
        el("button", {
          type: "button", className: "btn primary", textContent: "Add chips",
          onclick: () => {
            const amount = picker.value;
            const row = takeToTable(session, amount, "Hold'em top-up");
            dialog.close();
            if (!row) return;
            table.topUp(amount);
            sitting.rows.push(row);
            sitting.buyIn += amount;
            sfx("chips");
            setStacks(viewNow());
            showChips(ctx);
            paint();
          },
        }),
      ],
    });
  }

  function openHistory() {
    const hands = sitting.history.map((hand) => el("details", { className: "hd-past" }, [
      el("summary", {}, [
        el("span", { className: "hd-past__n", textContent: `Hand ${hand.number}` }),
        el("span", { className: "hd-past__cards" }, hand.hole.map((c) => createPlayingCardEl(c, { deal: false }))),
        el("span", { className: "hd-past__cards" }, hand.board.map((c) => createPlayingCardEl(c, { deal: false }))),
        el("strong", { className: hand.net > 0 ? "is-up" : "", textContent: hand.net > 0 ? `Won ${fmtChips(hand.net)}` : hand.net < 0 ? `Lost ${fmtChips(-hand.net)}` : "Even" }),
      ]),
      el("ol", {}, hand.lines.map((line) => el("li", { textContent: line }))),
    ]));
    openModal({ title: "Hand history", wide: true, body: hands.length ? hands : el("p", { textContent: "Hands you play here are written down as they end." }) });
  }

  // ── The dock ────────────────────────────────────────────────────────────
  const status = el("p", { className: "hd-status" });
  const skip = keyButton("Skip ahead", "Space", () => pacer.skip(), "btn ghost small hd-skip");
  const waitDock = el("div", { className: "hd-wait" }, [status, skip]);

  const fold = keyButton("Fold", "F", () => act(BettingAction.FOLD), "btn big");
  const passive = keyButton("Check", "C", () => act(toCall() ? BettingAction.CALL : BettingAction.CHECK), "btn big hd-call");
  const raise = keyButton("Raise", "R", () => act(BettingAction.RAISE, raiseTo), "btn big");
  const slider = el("input", { type: "range", "aria-label": "Bet size", oninput: () => setRaise(sliderAmount()) });
  const presets = el("div", { className: "hd-presets", role: "group", "aria-label": "Bet size" });
  const step = (by) => { if (legal().has(BettingAction.RAISE)) setRaise(raiseTo + by * table.smallBlind); };
  const raiseBox = el("div", { className: "hd-raise" }, [
    presets,
    el("div", { className: "hd-raise__row" }, [
      el("button", { type: "button", className: "btn small", "aria-label": "Smaller bet", textContent: "\u2212", onclick: () => step(-1) }), slider,
      el("button", { type: "button", className: "btn small", "aria-label": "Bigger bet", textContent: "+", onclick: () => step(1) }),
    ]),
  ]);
  const hint = el("div", { className: "hd-hint", role: "status" });
  const turnDock = el("div", { className: "hd-turn" }, [hint, raiseBox, el("div", { className: "hd-moves" }, [fold, passive, raise])]);

  const next = primaryButton("Next hand", nextHand);
  const top = keyButton("Top up", "T", topUp, "btn");
  const history = keyButton("History", "L", openHistory, "btn");
  const sum = el("p", { className: "hd-status" });
  const restDock = el("div", { className: "hd-rest" }, [sum, el("div", { className: "hd-rest__buttons" }, [history, top, next])]);
  const dock = el("div", { className: "game__dock hd-dock", tabindex: "-1" }, [waitDock, turnDock, restDock]);

  let raiseTo = 0;
  const limits = () => ({ least: table.minRaiseTo(table.human), most: table.maxRaiseTo(table.human) });

  /** The slider's far end is always everything the player has. */
  const sliderAmount = () => {
    const { most } = limits();
    const value = Number(slider.value);
    return value >= most - table.smallBlind / 2 ? most : Math.round(value / table.smallBlind) * table.smallBlind;
  };

  function setRaise(amount) {
    const { least, most } = limits();
    raiseTo = Math.max(least, Math.min(most, Math.round(amount)));
    slider.value = String(raiseTo);
    slider.style.setProperty("--fill", `${most > least ? ((raiseTo - least) / (most - least)) * 100 : 100}%`);
    const words = raiseTo >= most ? `All in, ${fmtChips(most)}` : `${table.currentBet > 0 ? "Raise to" : "Bet"} ${fmtChips(raiseTo)}`;
    slider.setAttribute("aria-valuetext", words);
    relabel(raise, words, "R");
    for (const preset of presets.children) preset.setAttribute("aria-pressed", String(Number(preset.dataset.to) === raiseTo));
  }

  function paintRaise() {
    const open = legal().has(BettingAction.RAISE);
    raiseBox.hidden = !open;
    raise.disabled = !open;
    if (!open) { relabel(raise, "Raise", "R"); return; }
    const { least, most } = limits();
    Object.assign(slider, { min: String(least), max: String(most), step: "1" });
    const call = toCall();
    const share = (part) => table.currentBet + Math.round(((table.pot + call) * part) / table.smallBlind) * table.smallBlind;
    const seen = new Set();
    presets.replaceChildren(...[["Smallest", least], ["Half pot", share(0.5)], ["Pot", share(1)], ["All in", most]]
      .map(([text, to]) => [text, Math.max(least, Math.min(most, to))])
      .filter(([text, to]) => (text === "All in" || to < most) && !seen.has(to) && seen.add(to))
      .map(([text, to]) => el("button", { type: "button", className: "btn small", "data-to": String(to), textContent: text, onclick: () => { setRaise(to); sfx("chip"); } })));
    setRaise(table.raises === 0 && table.street === Street.PREFLOP ? table.bigBlind * 3 : least);
  }

  /** What the cards are worth against the hands the others would bet this way, and what a call costs. */
  function paintHint() {
    hint.replaceChildren();
    if (!getSetting("hints")) return;
    const rivals = table.players.filter((p) => !p.isHuman && !p.folded).map((p) => p.read);
    const equity = estimateEquity(table.human.hole.map(cardCode), table.community.map(cardCode), rivals, TRIALS);
    const call = toCall();
    const need = call / (table.pot + call);
    const verdict = !call ? "Checking is free." : equity > need + 0.03 ? "A call makes money on average." : equity < need - 0.03 ? "A call loses money on average." : "A call is about even.";
    hint.append(
      el("p", {}, ["You win about ", el("strong", { textContent: percent(equity) }), call ? [`. Calling ${fmtChips(call)} into ${fmtChips(table.pot)} needs `, el("strong", { textContent: percent(need) }), "."] : "."].flat()),
      el("span", { className: "hd-odds", role: "img", "aria-label": call ? `${percent(equity)} to win, ${percent(need)} needed` : `${percent(equity)} to win`, style: `--have:${equity * 100}%;--need:${need * 100}%`, "data-call": String(Boolean(call)) }),
      el("p", { className: "dim", textContent: verdict }),
    );
  }

  // ── Time to act ─────────────────────────────────────────────────────────
  let clock = null;
  function stopClock() {
    clearInterval(clock);
    clock = null;
    seats[human].node.style.removeProperty("--time");
  }
  function startClock() {
    stopClock();
    if (!sitting.seconds) return;
    let left = sitting.seconds * 10;
    clock = setInterval(() => {
      if (modalOpen() || document.hidden) return;
      left -= 1;
      seats[human].node.style.setProperty("--time", String(left / (sitting.seconds * 10)));
      if (left === 50) sfx("tick");
      if (left > 0) return;
      stopClock();
      act(legal().has(BettingAction.CHECK) ? BettingAction.CHECK : BettingAction.FOLD);
    }, 100);
  }

  function paint() {
    notes.replaceChildren(ctx.statusBanner() ?? "");
    const mine = myTurn();
    const rest = !playing && table.handOver;
    waitDock.hidden = mine || rest;
    turnDock.hidden = !mine;
    restDock.hidden = !rest;
    root.classList.toggle("is-turn", Boolean(mine));
    skip.hidden = !playing;
    stopClock();
    if (mine) {
      light(human);
      const call = toCall();
      relabel(passive, !call ? "Check" : call >= table.human.stack ? `Call all in, ${fmtChips(call)}` : `Call ${fmtChips(call)}`, "C");
      paintRaise();
      paintHint();
      startClock();
    }
    if (rest) {
      light(-1);
      const net = table.human.stack - sitting.buyIn;
      const out = table.human.stack <= 0;
      sum.textContent = out ? "You are out of chips at this table." : `${fmtChips(table.human.stack)} in front of you, ${standing(net)} after ${sitting.hands} hand${sitting.hands === 1 ? "" : "s"}.`;
      next.setLabel(out ? "Buy back in" : "Next hand");
      next.disabled = out && session.wallet.balance <= 0;
      top.hidden = out;
      top.disabled = table.human.stack >= table.bigBlind * MAX_BUY_IN_BLINDS || session.wallet.balance <= 0;
    }
  }

  // ── Laying it out ───────────────────────────────────────────────────────
  let buttonAt = table.dealerIndex;
  const at = (node, [x, y]) => { node.style.left = `${x * 100}%`; node.style.top = `${y * 100}%`; };

  function placeButton(index) {
    buttonAt = index;
    at(button, layoutFor(scene.clientWidth, scene.clientHeight)[places[index]].button);
  }

  let drawn = "";
  function layOut() {
    const { clientWidth: w, clientHeight: h } = scene;
    if (!w || drawn === `${w}x${h}`) return;
    drawn = `${w}x${h}`;
    floor.innerHTML = holdemFeltSvg(w, h);
    const spots = layoutFor(w, h);
    scene.classList.toggle("is-tall", isTall(w, h));
    at(house, spots.dealer);
    at(pot, spots.pot);
    at(news, spots.pot);
    at(board, spots.board);
    seats.forEach((seat) => {
      const spot = spots[places[seat.index]];
      at(seat.node, spot.seat);
      at(seat.bet, spot.bet);
      setBet(seat, seat.amount);
    });
    placeButton(buttonAt);
  }
  const watcher = new ResizeObserver(layOut);
  watcher.observe(scene);

  /** Put everything where the engine has it, with nothing moving. */
  function setOut() {
    clearTable();
    paid = table.handOver;
    const view = viewNow();
    for (const card of table.community) addBoardCard(card);
    for (const seat of seats) {
      const player = table.players[seat.index];
      const open = seat.you || (table.street === Street.SHOWDOWN && !player.folded);
      if (seat.you || !player.folded) for (const card of player.hole) giveCard(seat, card, open);
      setBet(seat, player.betThisStreet);
    }
    setStacks(view);
    setPot(view.pot - betsOut(view), [], view.pot);
    labelMine();
    if (table.handOver && table.lastResult) { const { text, tone, more } = describe(table.lastResult); say(text, tone, more); }
  }

  async function askToLeave() {
    if (!table.handOver && !table.human.folded) {
      const sure = await confirmDialog({
        title: "Leave in the middle of a hand?", text: "You check where it is free and fold otherwise. Chips already in the pot stay there.", confirm: "Leave the table", cancel: "Keep playing",
      });
      if (!sure || closed) return;
    }
    leave();
  }

  const leaveTable = leaveButton(askToLeave, "Leave table");
  leaveTable.setAttribute("aria-label", "Leave table");
  const root = el("div", { className: "game hd" }, [
    gameTop("Texas Hold'em", {
      limits: `No limit, blinds ${fmtChips(table.smallBlind)} and ${fmtChips(table.bigBlind)}`,
      extras: [oddsButton("holdem"), el("button", { type: "button", className: "odds-note", textContent: "Hand rankings", onclick: openRankings }), leaveTable],
    }),
    notes, scene, dock,
  ]);

  const bigger = () => step(1);
  const smaller = () => step(-1);
  bigger.repeats = smaller.repeats = true;
  const go = () => { if (playing) pacer.skip(); else if (table.handOver) nextHand(); else return false; return true; };
  const releaseKeys = gameKeys(ctx, root, {
    f: () => act(BettingAction.FOLD), c: () => act(toCall() ? BettingAction.CALL : BettingAction.CHECK), k: () => act(BettingAction.CHECK),
    r: () => act(BettingAction.RAISE, raiseTo), a: () => { if (legal().has(BettingAction.RAISE)) setRaise(limits().most); },
    arrowup: bigger, arrowdown: smaller, t: topUp, l: openHistory, space: go, enter: go,
  });
  const releaseExit = settleOnExit(ctx, () => {
    const live = !table.handOver && !table.human.folded;
    abandon();
    const { stack } = table.human;
    leaveWord(session, "holdem-play", `${live ? "Your hold'em hand was cut short, so you checked where it was free and folded otherwise. " : ""}You left the hold'em table with ${fmtChips(stack)}, ${standing(stack - sitting.buyIn)}.`);
  });
  const releaseDock = watchDock(dock);

  seats.forEach(introduce);
  if (table.events.length) { clearTable(); setStacks({ seats: table.players.map((p) => ({ stack: p.stack + p.totalInHand, folded: false, allIn: false })) }); } else setOut();
  focusFirst(root, dock);

  root.update = () => {
    if (playing) return;
    if (table.events.length) run(); else paint();
  };
  root.follow = (key) => { if (key === "hints" && myTurn()) paintHint(); };
  root.dispose = () => {
    closed = true;
    // A hand played out as the player got up is settled, but was never shown.
    trackWin(table.lastResult?.net[human] ?? 0);
    pacer.skip();
    stopClock();
    watcher.disconnect();
    releaseKeys();
    releaseExit();
    releaseDock();
  };
  return root;
}
