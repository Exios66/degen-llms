/** Blackjack: play the engine by the book, count the side bets card by card, and test the chart itself. */
import { BlackjackGame } from "../../docs/js/blackjack/game.js";
import { makeCard, Shoe } from "../../docs/js/blackjack/cards.js";
import { createHand } from "../../docs/js/blackjack/hand.js";
import { Action } from "../../docs/js/blackjack/rules.js";
import { SIDE_BETS, sideBetHit } from "../../docs/js/blackjack/side_bets.js";
import { basicStrategyAction } from "../../docs/js/blackjack/strategy.js";
import { actionValues, insuranceOdds, mainBetResults, report, sideBetOdds } from "../../docs/js/odds/blackjack.js";

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const HANDS = 90_000;

function playByTheBook(hands) {
  const game = new BlackjackGame({ startingBankroll: 1e9, minBet: 10 });
  const tally = { net: 0, squares: 0, wins: 0, balanced: true };
  for (let i = 0; i < hands; i += 1) {
    const before = game.human().bankroll;
    game.beginRound().placeHumanBet(10);
    game.takeInsurance(false);
    while (game.pendingAction) game.playerAction(game.bookAction(game.pendingAction.player, game.pendingAction.hand));
    game.takeEvents();
    const net = game.humanNet / 10;
    tally.net += net;
    tally.squares += net ** 2;
    if (net > 0) tally.wins += 1;
    if (game.human().bankroll - before !== game.humanNet) tally.balanced = false;
  }
  return tally;
}

/** Worst value given up by the chart against any other action on a two-card hand. */
function chartWorstMiss(decks, hitsSoft17) {
  let worst = 0;
  for (const upRank of RANKS) {
    const up = makeCard(upRank, "clubs");
    for (let i = 0; i < RANKS.length; i += 1) {
      for (let j = i; j < RANKS.length; j += 1) {
        const hand = createHand({ cards: [makeCard(RANKS[i], "spades"), makeCard(RANKS[j], "hearts")] });
        if (hand.isBlackjack) continue;
        const legal = new Set([Action.HIT, Action.STAND, Action.DOUBLE, Action.SURRENDER, ...(hand.isPair ? [Action.SPLIT] : [])]);
        const values = actionValues({ cards: hand.cards, up, legal, decks, hitsSoft17 });
        const play = basicStrategyAction(hand.value, up, { isSoft: hand.isSoft, isPair: hand.isPair, pairRank: hand.isPair ? hand.cards[0].rank : null, legal, hitsSoft17 });
        worst = Math.max(worst, Math.max(...Object.values(values)) - values[play]);
      }
    }
  }
  return worst;
}

export default async function checkBlackjack(check) {
  const study = mainBetResults();
  const total = study.results.reduce((sum, r) => sum + r.chance, 0);
  check(Math.abs(total - 1) < 1e-9, "blackjack: chances of every result add up to one");
  check(study.edge > 0.0045 && study.edge < 0.006, `blackjack: main bet edge ${(study.edge * 100).toFixed(3)}% fits a 6-deck H17 3 to 2 game`);

  const played = playByTheBook(HANDS);
  const mean = played.net / HANDS;
  const error = Math.sqrt((played.squares / HANDS - mean ** 2) / HANDS);
  check(played.balanced, "blackjack: the player's chips move by exactly the reported result");
  check(Math.abs(-mean - study.edge) < 4 * error, `blackjack: ${HANDS.toLocaleString()} engine hands give ${(-mean * 100).toFixed(2)}% against ${(study.edge * 100).toFixed(2)}% reported`);
  check(Math.abs(Math.sqrt(played.squares / HANDS - mean ** 2) - study.sd) < 0.02, "blackjack: engine swings match the reported deviation");
  check(Math.abs(played.wins / HANDS - study.winChance) < 4 * Math.sqrt(0.25 / HANDS), "blackjack: engine win rate matches the reported chance");

  for (const [decks, h17] of [[6, true], [6, false], [8, true]]) {
    const miss = chartWorstMiss(decks, h17);
    check(miss < 0.002, `blackjack: the ${decks}-deck ${h17 ? "H17" : "S17"} chart never gives up more than ${miss.toFixed(4)} of a bet`);
  }

  const cards = new Shoe(2)._cards;
  for (const id of Object.keys(SIDE_BETS)) {
    const wins = new Map();
    let deals = 0;
    for (let a = 0; a < cards.length; a += 1) {
      for (let b = 0; b < cards.length; b += 1) {
        if (a === b) continue;
        for (let c = 0; c < (id === "pairs" ? 1 : cards.length); c += 1) {
          if (id === "poker" && (c === a || c === b)) continue;
          deals += 1;
          const hit = sideBetHit(id, [cards[a], cards[b], cards[c]]);
          if (hit) wins.set(hit.id, (wins.get(hit.id) ?? 0) + 1);
        }
      }
    }
    const odds = sideBetOdds(id, 2);
    check(odds.lines.every((l) => Math.abs((wins.get(l.id) ?? 0) / deals - l.chance) < 1e-12), `blackjack: ${SIDE_BETS[id].name} chances match every deal of a 2-deck shoe`);
  }
  check(Math.abs(insuranceOdds(6).edge - 23 / 311) < 1e-12, "blackjack: insurance costs 7.4%");
  check(report({ decks: 8 }).rows[0].edge > study.edge, "blackjack: more decks favour the house");
}
