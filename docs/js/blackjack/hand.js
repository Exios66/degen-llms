import { Ranks } from "./cards.js";

export function createHand(overrides = {}) {
  return {
    cards: [],
    bet: 0,
    isDoubled: false,
    isSurrendered: false,
    isFinished: false,
    isFromSplitAces: false,
    splitCount: 0,
    ...overrides,
    addCard(card) { this.cards.push(card); },
    get value() {
      let total = this.cards.reduce((s, c) => s + c.value, 0);
      let aces = this.cards.filter((c) => c.isAce).length;
      while (total > 21 && aces > 0) { total -= 10; aces -= 1; }
      return total;
    },
    get isSoft() {
      let total = this.cards.reduce((s, c) => s + c.value, 0);
      let aces = this.cards.filter((c) => c.isAce).length;
      while (total > 21 && aces > 0) { total -= 10; aces -= 1; }
      return aces > 0 && total <= 21;
    },
    get isBust() { return this.value > 21; },
    get isBlackjack() {
      return this.cards.length === 2 && this.value === 21 && this.splitCount === 0;
    },
    get isPair() {
      return this.cards.length === 2 && this.cards[0].value === this.cards[1].value;
    },
    canSplit(maxSplits = 3) {
      return this.isPair && this.splitCount < maxSplits && !this.isFinished;
    },
    cloneForSplit() {
      return createHand({
        cards: [this.cards[1]],
        bet: this.bet,
        splitCount: this.splitCount + 1,
        isFromSplitAces: this.cards[0].rank === Ranks.ACE,
      });
    },
    /** "17", or "7 / 17" while an ace can still count as either. */
    totalText() {
      return this.isSoft && this.value < 21 ? `${this.value - 10} / ${this.value}` : String(this.value);
    },
  };
}
