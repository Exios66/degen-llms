# Blackjack

Get closer to 21 than the dealer without going over. A blackjack pays 3 to 2, and with good play the house keeps about half a chip in every hundred you bet.

![The blackjack table, with the dealer's cards above yours and the action buttons below](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/blackjack.jpg)

## Sitting down

Open **Table Games**, then **Blackjack**, and pick a stake tier. The smallest bet is 10 chips, or your tier's minimum if that is higher.

| Choice | What you get |
|--------|--------------|
| **Quick hand** | Six decks, or eight in the High Limit Salon, and the house rules below |
| **Set up a table** | Your own number of decks (1, 2, 4, 6 or 8), dealer rule, up to six other players, and your seat |

The other players follow basic strategy and act in seat order.

## House rules

| Rule | At this table |
|------|---------------|
| Blackjack | Pays 3 to 2. Half a chip left over from an odd bet is dropped |
| Soft 17 | The dealer hits. You can set up a table where the dealer stands |
| Double | Any two cards, also after a split |
| Split | Up to three times, for four hands |
| Split aces | One card each |
| Surrender | Give up half the bet as your first move, once the dealer has checked for blackjack |
| Insurance | Up to half your bet when the dealer shows an ace. Pays 2 to 1 |
| Even money | Offered when you hold a blackjack and the dealer shows an ace |
| Tie | Your bet comes back |
| Shuffle | When about a quarter of the cards are left |

## House edge

These figures assume you play every hand by the book.

| Decks | Dealer hits soft 17 | Dealer stands on soft 17 |
|-------|---------------------|--------------------------|
| 1 | 0.05% | -0.12%, in your favour |
| 2 | 0.34% | 0.15% |
| 6 | 0.53% | 0.33% |
| 8 | 0.56% | 0.36% |

Insurance costs 7.40% of the insurance bet with six decks. The book says no to it.

## Side bets

Both side bets are settled on the first cards. Neither can be larger than your main bet.

**Perfect Pairs** looks at your first two cards.

| Pair | Pays |
|------|------|
| Same rank and suit | 25 to 1 |
| Same rank and colour | 12 to 1 |
| Same rank, different colours | 6 to 1 |

**21+3** makes a poker hand from your two cards and the dealer's face-up card.

| Hand | Pays |
|------|------|
| Suited three of a kind | 100 to 1 |
| Straight flush | 40 to 1 |
| Three of a kind | 30 to 1 |
| Straight | 10 to 1 |
| Flush | 5 to 1 |

Fewer decks make both of them worse for you.

| Decks | Perfect Pairs edge | 21+3 edge |
|-------|--------------------|-----------|
| 8 | 4.10% | 3.70% |
| 6 | 6.11% | 4.62% |
| 2 | 22.33% | 11.17% |
| 1 | 47.06% | 18.21% |

## Learning as you play

- **Ask the book** shows what each move is worth on average with your cards and the dealer's.
- After each move the table tells you whether it was the book play, and what a mistake costs.
- It keeps score of how many hands you played by the book.
- The **card counting trainer** shows the Hi-Lo running count and true count. You can hide them and test yourself.

Turn hints off in Options if you would rather work it out alone.

## Keys

| Key | Action |
|-----|--------|
| `H` | Hit |
| `S` | Stand |
| `D` | Double. Before the deal, double your bet |
| `P` | Split |
| `U` | Surrender |
| `I`, `N` | Take or decline insurance |
| `B` | Ask the book |
| `Z`, `C`, `R` | Undo a chip, clear the bet, repeat the last bet |
| `Space` or `Enter` | Deal, or skip ahead |

If you leave in the middle of a hand, you stand on what you have and the hand is played to the end.

## In the Python CLI

Blackjack is on the Table Games floor of the resort CLI, with **Quick hand**, **Custom table setup** and a **Side-bet table**. It also runs on its own, with its own chips:

```bash
python3 -m blackjack                    # Menu
python3 -m blackjack --quick            # Straight to the table
python3 -m blackjack --bots 3 --seat 2  # Three other players, you in seat 2
python3 -m blackjack --side-bets        # With Perfect Pairs and 21+3
python3 -m blackjack --rounds 10        # Ten hands played for you by the book
```

| Flag | Meaning |
|------|---------|
| `--bankroll N` | Starting chips. Usually 500 |
| `--min-bet N`, `--max-bet N` | Table limits. Usually 10 and 100 |
| `--decks N` | 1 to 8. Usually 6 |
| `--bots N`, `--seat N` | Other players (0 to 6) and your seat |
| `--s17` | The dealer stands on soft 17 |
| `--side-bets` | Offer Perfect Pairs and 21+3 |
| `--rounds N` | Play N hands at the table minimum without asking, then stop |
| `--quick` | Skip the menu |
| `--no-color`, `--ascii` | Plain display |
| `--verbose-shuffle` | Print a fingerprint of each shuffle |

Keys there are `h`, `s`, `d`, `p` and `u`, with `y` or `n` for insurance and `q` to leave when asked for a bet.

## In the code

| Path | Role |
|------|------|
| `docs/js/blackjack/` | Browser rules, side bets, strategy and table |
| `blackjack/` | The same in Python, and the standalone game |
| `docs/js/ui/blackjack-*.js` | The screen, shared by the casino and the resort walk |
| `docs/js/odds/blackjack.js` | The odds card |
| `mandalay_bay/activities/blackjack.py`, `blackjack/runner.py` | Blackjack inside the resort CLI |
| `tests/test_card_table_parity.py`, `scripts/odds-checks/blackjack.mjs` | Check the two versions against each other, and the odds against dealt hands |

See [RNG and Fairness](RNG-and-Fairness) for how the cards are shuffled and how the odds are worked out.
