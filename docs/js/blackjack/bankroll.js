/** Net result of one hand. Half chips do not exist here: odd bets round in the house's favour. */
export function settleHand(playerHand, dealerHand, dealerHasBlackjack) {
  const bet = playerHand.bet;
  const result = (outcome, netChange) => ({ outcome, netChange });

  if (playerHand.isSurrendered) return result("surrender", -Math.ceil(bet / 2));
  if (playerHand.isBust) return result("bust", -bet);

  const playerBj = playerHand.isBlackjack;
  if (playerBj && dealerHasBlackjack) return result("push", 0);
  if (playerBj) return result("blackjack", Math.floor((bet * 3) / 2));
  if (dealerHasBlackjack) return result("lose", -bet);
  if (dealerHand.isBust || playerHand.value > dealerHand.value) return result("win", bet);
  if (playerHand.value < dealerHand.value) return result("lose", -bet);
  return result("push", 0);
}

export function settleInsurance(insuranceBet, dealerHasBlackjack) {
  if (insuranceBet <= 0) return 0;
  return dealerHasBlackjack ? insuranceBet * 2 : -insuranceBet;
}

export function computeBotBet(bankroll, config) {
  if (bankroll < config.minBet) return 0;
  const target = Math.max(config.minBet, Math.floor(bankroll * 0.03));
  const rounded = Math.floor(target / config.minBet) * config.minBet;
  return Math.max(config.minBet, Math.min(rounded, config.maxBet, bankroll));
}
