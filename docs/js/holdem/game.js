import { Shoe } from "../blackjack/cards.js";
import { secureRandomInt } from "../secure-random.js";
import { decide, drawBots } from "./bots.js";
import { bestHandFromCards, compareScores, describeHand } from "./hand_eval.js";

export const BettingAction = { FOLD: "fold", CHECK: "check", CALL: "call", RAISE: "raise" };
export const Street = {
  PREFLOP: "preflop",
  FLOP: "flop",
  TURN: "turn",
  RIVER: "river",
  SHOWDOWN: "showdown",
};

export const STREET_ORDER = [
  Street.PREFLOP,
  Street.FLOP,
  Street.TURN,
  Street.RIVER,
  Street.SHOWDOWN,
];

function makePlayer(name, isHuman, stack, style = null) {
  return {
    name,
    isHuman,
    style,
    stack,
    /** Chips put into pots and taken from them since sitting down. */
    paidIn: 0,
    collected: 0,
    /** What the table knows about them: hands dealt in and pre-flop raises made. */
    seen: { hands: 0, raises: 0 },
    /** How this hand's betting looks from outside, see `estimateEquity`. */
    read: { width: 1, heat: 0 },
    hole: [],
    betThisStreet: 0,
    totalInHand: 0,
    folded: false,
    allIn: false,
    hasActed: false,
    lastActionBet: null,
    reset() {
      this.hole = [];
      this.betThisStreet = 0;
      this.totalInHand = 0;
      this.folded = false;
      this.allIn = false;
      this.hasActed = false;
      this.lastActionBet = null;
      this.read = { width: 1, heat: 0 };
    },
  };
}

/** Money in words for the table log. */
const chips = (n) => `$${n.toLocaleString("en-US")}`;

/** "You call $20." and "Walt calls $20." */
const says = (player, verb, rest = "") => `${player.name} ${verb}${player.isHuman ? "" : "s"}${rest}.`;

/**
 * The engine runs a hand up to the next decision and keeps what happened. A
 * screen drains `takeEvents()` and plays it back; every event carries the table
 * as it stood at that moment.
 */
export class HoldemTable {
  constructor({ players, smallBlind, bigBlind, botStack = 0 }) {
    this.players = players;
    this.smallBlind = smallBlind;
    this.bigBlind = bigBlind;
    this.botStack = botStack;
    this.shoe = new Shoe(1);
    this.community = [];
    this.pot = 0;
    this.street = Street.PREFLOP;
    this.dealerIndex = 0;
    this.currentBet = 0;
    this.minRaise = bigBlind;
    /** Bets and raises made on this street; the blinds do not count. */
    this.raises = 0;
    this.actionIndex = 0;
    this.handOver = false;
    this.winners = [];
    this.showdownScores = [];
    /** How the last hand ended, see `_finishHand`. */
    this.lastResult = null;
    this.lastMessage = "";
    this.actionLog = [];
    this.events = [];
  }

  /**
   * Seats the player and up to four others.
   * @param {number} humanStack
   * @param {number} [numBots]
   * @param {[number, number] | null} [blinds] small and big blind; sized to the stack when left out
   */
  static quickTable(humanStack, numBots = 4, blinds = null) {
    const requestedBots = Number(numBots);
    const bots = Math.max(1, Math.min(Number.isFinite(requestedBots) ? Math.trunc(requestedBots) : 4, 4));
    const fallback = Math.max(10, Math.min(50, Math.floor(humanStack / 20)));
    const [smallBlind, bigBlind] = blinds ?? [Math.max(5, Math.floor(fallback / 2)), fallback];
    const botStack = blinds ? bigBlind * 100 : Math.max(humanStack, 500);
    const table = new HoldemTable({ players: [makePlayer("You", true, humanStack)], smallBlind, bigBlind, botStack });
    for (const bot of drawBots(bots)) table.players.push(makePlayer(bot.name, false, table._botBuyIn(), bot.style));
    return table;
  }

  /** Stacks vary, in whole big blinds. */
  _botBuyIn() {
    const blinds = Math.max(1, Math.floor(this.botStack / this.bigBlind));
    return this.bigBlind * secureRandomInt(Math.ceil(blinds * 0.6), Math.ceil(blinds * 1.5));
  }

  /** What has happened since the last call, oldest first. */
  takeEvents() {
    return this.events.splice(0);
  }

  _emit(type, data = {}) {
    this.events.push({
      type, ...data,
      view: {
        pot: this.pot,
        street: this.street,
        community: [...this.community],
        pots: this._pots().map((pot) => pot.amount),
        seats: this.players.map((p) => ({ stack: p.stack, bet: p.betThisStreet, folded: p.folded, allIn: p.allIn })),
      },
    });
  }

  _say(message) {
    this.lastMessage = message;
    this.actionLog.push(message);
  }

  _pay(player, amount) {
    player.stack -= amount;
    player.betThisStreet += amount;
    player.totalInHand += amount;
    player.paidIn += amount;
    this.pot += amount;
    if (player.stack === 0) player.allIn = true;
  }

  get human() {
    return this.players.find((p) => p.isHuman) ?? this.players[0];
  }

  minRaiseTo(player) {
    const maxTotal = player.betThisStreet + player.stack;
    const fullMin = this.currentBet > 0 ? this.currentBet + this.minRaise : this.minRaise;
    return Math.min(fullMin, maxTotal);
  }

  maxRaiseTo(player) {
    return player.betThisStreet + player.stack;
  }

  startHand() {
    this.community = [];
    this.pot = 0;
    this.street = Street.PREFLOP;
    this.currentBet = 0;
    this.minRaise = this.bigBlind;
    this.handOver = false;
    this.winners = [];
    this.showdownScores = [];
    this.lastResult = null;
    this.lastMessage = "";
    this.actionLog = [];
    this.raises = 0;

    this.players.forEach((p, seat) => {
      if (p.isHuman || p.stack > 0) return;
      const [bot] = drawBots(1, this.players.map((other) => other.name));
      this.players[seat] = makePlayer(bot.name, false, this._botBuyIn(), bot.style);
      this._emit("seat", { seat, left: p.name });
      this._say(`${p.name} is out of chips and leaves. ${bot.name} sits down.`);
    });
    this.players.forEach((p) => { p.reset(); p.folded = p.stack <= 0; });

    const eligible = this.players.filter((p) => p.stack > 0);
    if (eligible.length < 2) {
      this.handOver = true;
      this.lastMessage = "Not enough players with chips.";
      return;
    }

    const n = this.players.length;
    this.shoe.reshuffle();
    let sbIdx;
    let bbIdx;
    if (n === 2) {
      sbIdx = this.dealerIndex;
      bbIdx = (this.dealerIndex + 1) % n;
    } else {
      sbIdx = (this.dealerIndex + 1) % n;
      bbIdx = (this.dealerIndex + 2) % n;
    }

    this._postBlind(sbIdx, this.smallBlind);
    this._postBlind(bbIdx, this.bigBlind);
    this.currentBet = Math.max(...this.players.map((p) => p.betThisStreet));
    if (this._activeActors().length > 1) this.currentBet = Math.max(this.bigBlind, this.currentBet);

    for (const p of this.players) {
      if (p.folded) continue;
      p.hole = [this.shoe.deal(), this.shoe.deal()];
      p.seen.hands += 1;
    }
    this._emit("deal", { dealer: this.dealerIndex, smallBlind: sbIdx, bigBlind: bbIdx });
    this.actionIndex = (bbIdx + 1) % n;
    this._seekActor();
    this._say(`Blinds are ${chips(this.smallBlind)} and ${chips(this.bigBlind)}. Cards are dealt.`);
    if (this._roundComplete()) this._advanceStreet();
  }

  _postBlind(idx, amount) {
    const player = this.players[idx];
    if (player.stack <= 0) {
      player.folded = true;
      return;
    }
    this._pay(player, Math.min(amount, player.stack));
    player.hasActed = false;
  }

  _seekActor() {
    const n = this.players.length;
    for (let i = 0; i < n; i++) {
      const p = this.players[this.actionIndex];
      if (!p.folded && !p.allIn) return;
      this.actionIndex = (this.actionIndex + 1) % n;
    }
  }

  _inHand() {
    return this.players.filter((p) => !p.folded);
  }

  _activeActors() {
    return this.players.filter((p) => !p.folded && !p.allIn);
  }

  legalActions(player) {
    if (player.folded || player.allIn || this.handOver) return new Set();
    const toCall = this.currentBet - player.betThisStreet;
    const actions = new Set([BettingAction.FOLD]);
    if (toCall <= 0) actions.add(BettingAction.CHECK);
    else if (player.stack > 0) actions.add(BettingAction.CALL);
    const canReopen = player.lastActionBet == null || this.currentBet - player.lastActionBet >= this.minRaise;
    if (player.stack > toCall && canReopen && this._activeActors().length > 1) actions.add(BettingAction.RAISE);
    return actions;
  }

  applyAction(player, action, raiseTo = null) {
    if (this.handOver) return "Hand is over.";
    if (player !== this.players[this.actionIndex]) throw new Error("It is not this player's turn");
    const legal = this.legalActions(player);
    if (!legal.has(action)) throw new Error(`${player.name} cannot ${action} now`);

    const toCall = Math.max(0, this.currentBet - player.betThisStreet);
    const potBefore = this.pot;
    let raised = false;
    let msg;

    if (action === BettingAction.FOLD) {
      player.folded = true;
      msg = says(player, "fold");
    } else if (action === BettingAction.CHECK) {
      if (toCall > 0) throw new Error("Cannot check facing a bet");
      msg = says(player, "check");
    } else if (action === BettingAction.CALL) {
      const pay = Math.min(toCall, player.stack);
      this._pay(player, pay);
      msg = says(player, "call", player.allIn ? ` all in for ${chips(pay)}` : ` ${chips(pay)}`);
    } else if (action === BettingAction.RAISE) {
      const maxTotal = this.maxRaiseTo(player);
      const minTotal = this.minRaiseTo(player);
      let target = raiseTo == null ? minTotal : Number(raiseTo);
      if (!Number.isSafeInteger(target)) throw new Error("Raise amount must be an integer");
      if (target < minTotal && target < maxTotal) {
        throw new Error(`Raise must be at least ${minTotal} (or all-in)`);
      }
      if (target > maxTotal) target = maxTotal;
      if (target <= player.betThisStreet) throw new Error("Raise must increase your bet");

      const add = Math.min(target - player.betThisStreet, player.stack);
      const openingBet = toCall <= 0;
      this._pay(player, add);

      if (player.betThisStreet > this.currentBet) {
        const raiseSize = player.betThisStreet - this.currentBet;
        if (raiseSize >= this.minRaise) this.minRaise = raiseSize;
        this.currentBet = player.betThisStreet;
        raised = true;
      }
      msg = says(player, openingBet ? "bet" : "raise", `${openingBet ? "" : " to"} ${chips(player.betThisStreet)}${player.allIn ? ", all in" : ""}`);
    } else {
      throw new Error(`Unknown action ${action}`);
    }

    player.hasActed = true;
    player.lastActionBet = action === BettingAction.CHECK ? null : this.currentBet;
    this._updateRead(player, action, { toCall, potBefore });
    if (raised) {
      this.raises += 1;
      for (const other of this.players) {
        if (other !== player && !other.folded && !other.allIn) other.hasActed = false;
      }
    }

    this._say(msg);
    this._emit("action", { seat: this.players.indexOf(player), action, toCall, message: msg });
    this._afterAction(player);
    return msg;
  }

  /** Narrow down what a player can hold, from nothing but the bet everyone just saw. */
  _updateRead(player, action, { toCall, potBefore }) {
    const { read, seen } = player;
    const blinds = player.betThisStreet / this.bigBlind;
    if (this.street === Street.PREFLOP) {
      if (action === BettingAction.RAISE) {
        seen.raises += 1;
        // Start from a usual raiser and lean towards how often this one really does it.
        const habit = (2.2 + seen.raises) / (10 + seen.hands);
        const size = blinds > 12 ? 0.55 : blinds > 4.5 ? 0.8 : 1;
        read.width = Math.min(read.width, Math.max(0.03, Math.min(0.9, habit * size * 0.5 ** this.raises)));
      } else if (action === BettingAction.CALL) {
        const width = this.raises === 0 ? 0.75 : blinds > 12 ? 0.12 : this.raises > 1 ? 0.2 : 0.4;
        read.width = Math.min(read.width, width);
      }
      return;
    }
    if (action === BettingAction.RAISE) {
      const oversized = player.betThisStreet - toCall > potBefore * 1.2;
      read.heat = Math.min(4, read.heat + (this.raises > 0 ? 2 : 1) + (oversized ? 1 : 0));
    } else if (action === BettingAction.CALL && toCall > potBefore * 0.15) {
      read.heat = Math.min(3, read.heat + 1);
    }
  }

  _afterAction(acted) {
    const live = this._inHand();
    if (live.length === 1) {
      this._awardUncontested(live[0]);
      return;
    }

    this.actionIndex = (this.players.indexOf(acted) + 1) % this.players.length;
    this._seekActor();
    if (this._roundComplete()) this._advanceStreet();
  }

  _roundComplete() {
    const active = this._activeActors();
    if (!active.length) return true;
    if (active.length === 1 && active[0].betThisStreet >= this.currentBet) return true;
    return active.every((p) => p.hasActed && p.betThisStreet === this.currentBet);
  }

  /** Chips nobody called go straight back to whoever bet them. */
  _returnUncalled() {
    const [top, next] = [...this.players].sort((a, b) => b.totalInHand - a.totalInHand);
    const extra = top.totalInHand - (next?.totalInHand ?? 0);
    if (extra <= 0) return;
    top.stack += extra;
    top.totalInHand -= extra;
    top.betThisStreet = Math.max(0, top.betThisStreet - extra);
    top.paidIn -= extra;
    this.pot -= extra;
    this._emit("uncalled", { seat: this.players.indexOf(top), amount: extra });
  }

  _advanceStreet() {
    this._returnUncalled();
    if (this._inHand().length === 1) {
      this._awardUncontested(this._inHand()[0]);
      return;
    }

    for (const p of this.players) {
      p.betThisStreet = 0;
      p.hasActed = false;
      p.lastActionBet = null;
    }
    this.currentBet = 0;
    this.minRaise = this.bigBlind;
    this.raises = 0;

    if (this.street === Street.PREFLOP) {
      this.community.push(this.shoe.deal(), this.shoe.deal(), this.shoe.deal());
      this.street = Street.FLOP;
    } else if (this.street === Street.FLOP) {
      this.community.push(this.shoe.deal());
      this.street = Street.TURN;
    } else if (this.street === Street.TURN) {
      this.community.push(this.shoe.deal());
      this.street = Street.RIVER;
    } else if (this.street === Street.RIVER) {
      this._showdown();
      return;
    }

    const names = { [Street.FLOP]: "flop", [Street.TURN]: "turn", [Street.RIVER]: "river" };
    const dealt = this.street === Street.FLOP ? this.community : this.community.slice(-1);
    this._say(`The ${names[this.street]}: ${dealt.map((c) => c.rank + c.symbol).join(" ")}.`);
    this._emit("street", { street: this.street });

    // Run out the board when fewer than two players can still bet.
    if (this._activeActors().length < 2) {
      this._advanceStreet();
      return;
    }

    this.actionIndex = (this.dealerIndex + 1) % this.players.length;
    this._seekActor();
  }

  /**
   * The main pot and any side pots. Each level of contribution is a pot of its
   * own: folded chips stay in, but a short all-in can win only the levels it paid for.
   */
  _pots() {
    const pots = [];
    let previous = 0;
    const levels = [...new Set(this.players.map((p) => p.totalInHand).filter((n) => n > 0))].sort((a, b) => a - b);
    for (const level of levels) {
      const amount = (level - previous) * this.players.filter((p) => p.totalInHand >= level).length;
      const players = this._inHand().filter((p) => p.totalInHand >= level);
      const last = pots.at(-1);
      if (last && last.players.length === players.length) last.amount += amount;
      else pots.push({ amount, players });
      previous = level;
    }
    return pots;
  }

  _showdown() {
    this._returnUncalled();
    this.street = Street.SHOWDOWN;
    const scored = this._inHand().map((player) => ({ player, ...bestHandFromCards([...player.hole, ...this.community]) }));
    this.showdownScores = scored.map((s) => ({ name: s.player.name, score: s.score }));
    this._emit("showdown");

    this._finishHand(this._pots().map(({ amount, players }) => {
      const eligible = scored.filter((s) => players.includes(s.player));
      const best = eligible.reduce((top, s) => (compareScores(s.score, top.score) > 0 ? s : top));
      const winners = eligible.filter((s) => compareScores(s.score, best.score) === 0);
      const beaten = eligible.filter((s) => !winners.includes(s));
      // Name the kicker only when it is what decided the pot.
      const kicker = beaten.some((s) => s.score.handClass === best.score.handClass
        && s.score.tiebreak[0] === best.score.tiebreak[0]
        && (best.score.handClass !== 2 || s.score.tiebreak[1] === best.score.tiebreak[1]));
      return {
        amount, eligible: eligible.map((s) => s.player), winners: winners.map((s) => s.player),
        hand: { score: best.score, cards: winners.flatMap((s) => s.cards), words: describeHand(best.score, { kicker }) },
      };
    }));
  }

  _awardUncontested(winner) {
    this._returnUncalled();
    this._finishHand([{ amount: this.pot, eligible: [winner], winners: [winner], hand: null }]);
  }

  /** Pay every pot and record how the hand ended. */
  _finishHand(pots) {
    const seats = this.players.length;
    // The first seat left of the button gets any odd chip.
    const order = (p) => (this.players.indexOf(p) - this.dealerIndex - 1 + seats) % seats;
    const total = this.pot;
    const won = new Map();
    for (const pot of pots) {
      pot.winners.sort((a, b) => order(a) - order(b));
      const share = Math.floor(pot.amount / pot.winners.length);
      pot.winners.forEach((player, i) => {
        const amount = share + (i < pot.amount % pot.winners.length ? 1 : 0);
        player.stack += amount;
        player.collected += amount;
        won.set(player, (won.get(player) ?? 0) + amount);
      });
    }
    this.winners = [...won.keys()].map((p) => p.name);
    this.lastResult = {
      total,
      uncontested: pots[0]?.hand == null,
      pots,
      won: [...won].map(([player, amount]) => ({ player, seat: this.players.indexOf(player), amount })),
      net: this.players.map((p) => (won.get(p) ?? 0) - p.totalInHand),
    };
    this.handOver = true;
    this.pot = 0;
    for (const line of this.resultLines()) this._say(line);
    this._emit("award", { result: this.lastResult });
    this.dealerIndex = (this.dealerIndex + 1) % seats;
  }

  /** The end of the hand in words, one line for each pot. */
  resultLines() {
    const { pots, uncontested } = this.lastResult;
    if (uncontested) return [says(pots[0].winners[0], "win", ` ${chips(pots[0].amount)}. Everyone else folded`)];
    return pots.map(({ amount, winners, hand }, i) => {
      const pot = pots.length === 1 ? "" : i === 0 ? " from the main pot" : ` from ${pots.length > 2 ? `side pot ${i}` : "the side pot"}`;
      if (winners.length === 1) return says(winners[0], "win", ` ${chips(amount)}${pot} with ${hand.words}`);
      const names = winners.map((p) => p.name);
      return `${names.slice(0, -1).join(", ")} and ${names.at(-1)} split ${chips(amount)}${pot} with ${hand.words}.`;
    });
  }

  /** More chips from the player's pocket, between hands only. */
  topUp(amount) {
    if (!this.handOver && this.human.hole.length) throw new Error("Chips can only be added between hands");
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Top-up must be a positive integer");
    this.human.stack += amount;
  }

  /** What a bot does now: `{ action, raiseTo }`, with raiseTo set only for a raise. */
  botAction(player) {
    return decide(this, player);
  }

  /** Let bots act until the hand ends or it is the player's turn. */
  playBots() {
    while (!this.handOver && !this.players[this.actionIndex].isHuman) this.actOnce();
  }

  /** The player walks away mid-hand: check where that is free, fold otherwise, and let the rest play on. */
  playOutAlone() {
    while (!this.handOver) {
      const player = this.players[this.actionIndex];
      if (!player.isHuman) { this.actOnce(); continue; }
      this.applyAction(player, this.legalActions(player).has(BettingAction.CHECK) ? BettingAction.CHECK : BettingAction.FOLD);
    }
  }

  /** One bot's turn. */
  actOnce() {
    const bot = this.players[this.actionIndex];
    const { action, raiseTo } = this.botAction(bot);
    this.applyAction(bot, action, raiseTo);
  }
}
