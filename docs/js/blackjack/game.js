/**
 * One blackjack table. The engine resolves everything at once and keeps a list
 * of what happened; a screen drains `takeEvents()` and plays it back at its pace.
 */
import { Shoe, hiLo } from "./cards.js";
import { createHand } from "./hand.js";
import { Action, createTableState, dealerShouldHit, dealerShouldPeek, legalActions } from "./rules.js";
import { settleHand, settleInsurance, computeBotBet } from "./bankroll.js";
import { SIDE_BETS, sideBetHit } from "./side_bets.js";
import { basicStrategyAction } from "./strategy.js";
import { secureRandomInt } from "../secure-random.js";

const BOT_NAMES = ["Alex", "Sam", "Jordan", "Casey", "Riley", "Morgan"];
export const MAX_BOTS = BOT_NAMES.length;

const clampInt = (value, low, high, fallback) =>
  Number.isFinite(value) ? Math.min(high, Math.max(low, Math.trunc(value))) : fallback;

/** Rules that make sense together, whatever a form or a link asked for. */
export function normalizeConfig(config = {}) {
  const numBots = clampInt(config.numBots, 0, MAX_BOTS, 0);
  const minBet = clampInt(config.minBet, 1, Number.MAX_SAFE_INTEGER, 10);
  return {
    startingBankroll: clampInt(config.startingBankroll, 0, Number.MAX_SAFE_INTEGER, 0),
    minBet,
    maxBet: config.maxBet === Infinity ? Infinity : clampInt(config.maxBet, minBet, Number.MAX_SAFE_INTEGER, Infinity),
    numDecks: clampInt(config.numDecks, 1, 8, 6),
    dealerHitsSoft17: config.dealerHitsSoft17 ?? true,
    numBots,
    humanSeat: clampInt(config.humanSeat, 1, numBots + 1, 1),
  };
}

/** The house's standard table. Tables have no maximum beyond the player's chips. */
export function defaultConfig(balance, tier = null, activityMin = 10) {
  return normalizeConfig({
    startingBankroll: balance,
    minBet: Math.max(activityMin, tier?.minBet ?? 0),
    maxBet: Infinity,
  });
}

function createPlayer(name, seat, bankroll, isHuman) {
  const fresh = () => ({ hands: [], insuranceBet: 0, side: {}, currentHandIndex: 0 });
  return {
    name, seat, bankroll, isHuman,
    roundState: fresh(),
    resetRound() { this.roundState = fresh(); },
  };
}

const botBankroll = (config) => config.minBet * secureRandomInt(30, 110);

export function createPlayers(config) {
  let botIdx = 0;
  return Array.from({ length: config.numBots + 1 }, (_, i) => {
    const seat = i + 1;
    return seat === config.humanSeat
      ? createPlayer("You", seat, config.startingBankroll, true)
      : createPlayer(BOT_NAMES[botIdx++], seat, botBankroll(config), false);
  });
}

export class BlackjackGame {
  /**
   * @param {object} config see normalizeConfig
   * @param {(delta: number, reason: string) => void} [onChips] every change to the player's
   *   chips, reported before the cards that decide what happens next
   */
  constructor(config, onChips = () => {}) {
    this.config = normalizeConfig(config);
    this.onChips = onChips;
    this.shoe = new Shoe(this.config.numDecks);
    this.players = createPlayers(this.config);
    this.dealer = { hand: createHand(), holeRevealed: false };
    this.state = null;
    this.phase = "idle";
    this.humanNet = 0;
    this.sessionNet = 0;
    this.handsPlayed = 0;
    this.pendingInsurance = false;
    this.pendingAction = null;
    this.results = [];
    this.events = [];
    /** Hi-Lo running count of every card shown since the last shuffle. */
    this.count = 0;
  }

  human() {
    return this.players.find((p) => p.isHuman);
  }

  /** What has happened since the last call, oldest first. */
  takeEvents() {
    return this.events.splice(0);
  }

  _emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  _move(player, delta, reason) {
    player.bankroll += delta;
    if (player.isHuman && delta) this.onChips(delta, reason);
  }

  canPlayAnother() {
    return this.human().bankroll >= this.config.minBet;
  }

  beginRound() {
    if (!["idle", "complete"].includes(this.phase)) return this;
    this.humanNet = 0;
    this.pendingAction = null;
    this.pendingInsurance = false;
    this.results = [];
    this.dealer = { hand: createHand(), holeRevealed: false };
    for (const p of this.players) {
      p.resetRound();
      if (!p.isHuman && p.bankroll < this.config.minBet) p.bankroll = botBankroll(this.config);
    }
    this.phase = "betting";
    return this;
  }

  /**
   * @param {number} amount
   * @param {{ pairs?: number, poker?: number }} [side] side bets, each at most the main bet
   * @returns {this | false} false when the bet is refused; nothing is taken then
   */
  placeHumanBet(amount, side = {}) {
    if (this.phase !== "betting" || !Number.isSafeInteger(amount)) return false;
    const human = this.human();
    const sides = Object.keys(SIDE_BETS).map((id) => [id, side[id] ?? 0]).filter(([, stake]) => stake !== 0);
    if (sides.some(([, stake]) => !Number.isSafeInteger(stake) || stake < 0 || stake > amount)) return false;
    const total = sides.reduce((sum, [, stake]) => sum + stake, amount);
    if (amount < this.config.minBet || amount > this.config.maxBet || total > human.bankroll) return false;

    this.phase = "deal";
    for (const player of this.players) {
      const bet = player.isHuman ? amount : computeBotBet(player.bankroll, this.config);
      player.roundState.hands = [createHand({ bet })];
      this._move(player, -bet, "Blackjack bet");
      if (!player.isHuman) this._emit("bet", { seat: player.seat, amount: bet });
    }
    for (const [id, stake] of sides) {
      human.roundState.side[id] = { stake, hit: null, net: -stake };
      this._move(human, -stake, SIDE_BETS[id].name);
    }
    this._dealInitial();
    return this._afterDeal();
  }

  _dealTo(player, handIndex) {
    const card = this.shoe.deal();
    player.roundState.hands[handIndex].addCard(card);
    this.count += hiLo(card);
    this._emit("card", { seat: player.seat, hand: handIndex, card });
  }

  _dealDealer({ hidden = false } = {}) {
    const card = this.shoe.deal();
    this.dealer.hand.addCard(card);
    if (!hidden) this.count += hiLo(card);
    this._emit("dealer-card", { card, hidden });
  }

  _dealInitial() {
    const shuffles = this.shoe.shuffleCount;
    this.shoe.beginRound();
    if (this.shoe.shuffleCount !== shuffles) {
      this.count = 0;
      this._emit("shuffle");
    }
    for (const pass of [0, 1]) {
      for (const player of this.players) this._dealTo(player, 0);
      this._dealDealer({ hidden: pass === 1 });
    }
  }

  _afterDeal() {
    const up = this.dealer.hand.cards[0];
    this.state = createTableState(up);
    this.state.dealerHasBlackjack = this.dealer.hand.isBlackjack;
    this._settleSideBets(up);

    // Insurance is chosen before the dealer checks the hole card.
    if (up.isAce && this.maxInsurance() > 0) {
      this.state.insuranceOffered = true;
      this.phase = "insurance";
      this.pendingInsurance = true;
      return this;
    }
    return this._peek();
  }

  _settleSideBets(up) {
    const human = this.human();
    const [first, second] = human.roundState.hands[0].cards;
    for (const [id, side] of Object.entries(human.roundState.side)) {
      side.hit = sideBetHit(id, [first, second, up]);
      if (side.hit) {
        side.net = side.stake * side.hit.pays;
        this._move(human, side.stake + side.net, `${SIDE_BETS[id].name}: ${side.hit.name.toLowerCase()}`);
      }
      this.humanNet += side.net;
      this._emit("side", { id, ...side });
    }
  }

  maxInsurance() {
    const human = this.human();
    return Math.min(Math.floor((human.roundState.hands[0]?.bet ?? 0) / 2), human.bankroll);
  }

  takeInsurance(take) {
    if (!this.pendingInsurance) return this;
    this.pendingInsurance = false;
    const stake = take ? this.maxInsurance() : 0;
    if (stake) {
      const human = this.human();
      human.roundState.insuranceBet = stake;
      this._move(human, -stake, "Insurance");
      this._emit("insurance", { stake });
    }
    return this._peek();
  }

  _peek() {
    if (dealerShouldPeek(this.state.dealerUpCard)) {
      this._emit("peek", { blackjack: this.state.dealerHasBlackjack });
      if (this.state.dealerHasBlackjack) return this._settle();
    }
    this.phase = "player";
    return this._advanceToNextAction();
  }

  _advanceToNextAction() {
    this.pendingAction = null;
    for (const player of this.players) {
      const { roundState } = player;
      for (let i = 0; i < roundState.hands.length; i += 1) {
        const hand = roundState.hands[i];
        if (hand.isFinished) continue;
        if (hand.value === 21) { hand.isFinished = true; continue; }
        roundState.currentHandIndex = i;
        if (player.isHuman) {
          this.pendingAction = { player, hand };
          this._emit("turn", { seat: player.seat, hand: i });
          return this;
        }
        this._playBotHand(player, hand);
      }
    }
    return this._dealerTurn();
  }

  _legalFor(player, hand) {
    return legalActions(hand, this.state, this.config, hand.cards.length === 2, player.bankroll, player.roundState.hands.length);
  }

  /** The book's play for a hand, among the actions open to it. */
  bookAction(player, hand) {
    return basicStrategyAction(hand.value, this.state.dealerUpCard, {
      isSoft: hand.isSoft, isPair: hand.isPair, pairRank: hand.isPair ? hand.cards[0].rank : null,
      legal: this._legalFor(player, hand), hitsSoft17: this.config.dealerHitsSoft17,
    });
  }

  _playBotHand(player, hand) {
    this._emit("turn", { seat: player.seat, hand: player.roundState.currentHandIndex });
    while (!hand.isFinished) this._applyAction(player, hand, this.bookAction(player, hand));
  }

  getCurrentLegalActions() {
    if (!this.pendingAction) return new Set();
    return this._legalFor(this.pendingAction.player, this.pendingAction.hand);
  }

  playerAction(action) {
    if (!this.getCurrentLegalActions().has(action)) return false;
    const { player, hand } = this.pendingAction;
    this._applyAction(player, hand, action);
    return this._advanceToNextAction();
  }

  _applyAction(player, hand, action) {
    const { roundState } = player;
    const index = roundState.currentHandIndex;
    this._emit("action", { seat: player.seat, hand: index, action });
    if (action === Action.SURRENDER) hand.isSurrendered = true;
    if (action === Action.DOUBLE) {
      this._move(player, -hand.bet, "Double down");
      hand.bet *= 2;
      hand.isDoubled = true;
    }
    if (action === Action.SPLIT) {
      const second = hand.cloneForSplit();
      this._move(player, -hand.bet, "Split");
      hand.splitCount += 1;
      hand.cards = [hand.cards[0]];
      hand.isFromSplitAces = hand.cards[0].isAce;
      roundState.hands.splice(index + 1, 0, second);
      this._emit("split", { seat: player.seat, hand: index });
      this._dealTo(player, index);
      this._dealTo(player, index + 1);
      hand.isFinished = second.isFinished = hand.isFromSplitAces;
      return;
    }
    if (action === Action.HIT || action === Action.DOUBLE) this._dealTo(player, index);
    if (action !== Action.HIT || hand.value >= 21) hand.isFinished = true;
  }

  _dealerTurn() {
    const contested = this.players.some((p) => p.roundState.hands.some((h) => !h.isBust && !h.isSurrendered && !h.isBlackjack));
    this._revealHole();
    if (contested) {
      while (dealerShouldHit(this.dealer.hand, this.config.dealerHitsSoft17)) this._dealDealer();
    }
    return this._settle();
  }

  _revealHole() {
    if (this.dealer.holeRevealed) return;
    this.dealer.holeRevealed = true;
    this.count += hiLo(this.dealer.hand.cards[1]);
    this._emit("reveal", { card: this.dealer.hand.cards[1] });
  }

  _settle() {
    if (this.phase === "complete") return this;
    this.phase = "complete";
    this.pendingAction = null;
    this.pendingInsurance = false;
    this._revealHole();
    const dealerBlackjack = this.state.dealerHasBlackjack;

    this.results = this.players.map((player) => {
      const { hands, insuranceBet } = player.roundState;
      const settled = hands.map((hand, index) => {
        const { outcome, netChange } = settleHand(hand, this.dealer.hand, dealerBlackjack);
        return { index, outcome, net: netChange, bet: hand.bet, doubled: hand.isDoubled, value: hand.value };
      });
      const insurance = insuranceBet ? { bet: insuranceBet, net: settleInsurance(insuranceBet, dealerBlackjack) } : null;
      const net = settled.reduce((sum, h) => sum + h.net, insurance?.net ?? 0);
      const staked = settled.reduce((sum, h) => sum + h.bet, insuranceBet);
      this._move(player, staked + net, "Blackjack payout");
      return { seat: player.seat, name: player.name, isHuman: player.isHuman, hands: settled, insurance, net };
    });
    this.humanNet += this.results.find((r) => r.isHuman).net;
    this.sessionNet += this.humanNet;
    this.handsPlayed += 1;
    this.shoe.finishRound();
    this._emit("settle", { results: this.results, net: this.humanNet });
    return this;
  }

  /** Leaving mid-hand: decline insurance, stand on every hand and let the dealer finish. */
  standAndSettle() {
    this.takeInsurance(false);
    while (this.pendingAction) this.playerAction(Action.STAND);
    return this;
  }
}

export { Action };
