# Lottery Counter

Printed tickets, two draw games and a jackpot at the **Lottery Counter** floor. Every ticket returns 60% to 75% of its price, which is what a real state lottery pays back, and the odds are printed on the ticket.

A stake tier changes the size of a ticket: the price and every prize are multiplied together, so the return is the same at Penny and at No Limit.

## Tickets

| Ticket | Price | Game | Return |
|--------|-------|------|--------|
| **Gold Rush** | $5 | Scratch: find three matching amounts | 64% |
| **Wild Cards** | $10 | Scratch: beat the house card in any of four hands | 67% |
| **Platinum Skyline** | $50 | Scratch: match a winning number | 71% |
| **Diamond Vault** | $250 | Scratch: match a vault number, times the bonus spot | 74% |
| **Strip Pick 3** | $2 | Three digits | 69.6% to 70% |
| **Neon Pick 4** | $2 | Four digits | 69.6% to 70% |
| **High Limit Pick 3 / Pick 4** | $25 | The same games for more | 69.6% to 70% |
| **Mandalay Mega** | $5 | Five numbers from 70 and a Megaball from 25 | 62% to 74% |
| **High Limit Mega** | $50 | Ten times the price and the prizes | 62% to 74% |
| **Salon Mega** | $500 | A hundred times the price and the prizes | 62% to 74% |

## Scratch tickets

Rub the foil with a finger or the mouse. A spot counts as open once half of it is clear. **Scratch one spot** (S) and **Reveal all** (R) do the same from the keyboard. **Prizes on the back** shows the prize table: how many winners of each size there are in a run of a million tickets, and the odds of each.

The prize is drawn first, then a ticket is printed that shows exactly that prize.

## Pick 3 and Pick 4

| Play | Wins when | Pays for $1 |
|------|-----------|-------------|
| **Straight** | Your digits come out in order | 700 (Pick 3), 7,000 (Pick 4) |
| **Box** | Your digits come out in any order | 116 or 232 (Pick 3), 290 to 1,740 (Pick 4) |
| **Straight and box** | Half the ticket on each | Half of each prize |

A box pays more when your digits have fewer orders. Digits that are all the same have only one order and can only be played straight.

## Mega

| Match | Prize on a $5 ticket |
|-------|----------------------|
| 5 and Megaball | Jackpot |
| 5 | $3,000,000 |
| 4 and Megaball | $200,000 |
| 4 | $10,000 |
| 3 and Megaball | $3,000 |
| 3, or 2 and Megaball | $100 |
| 1 and Megaball, or Megaball only | $10 |
| 2 | $5 |

The jackpot is 1 in 302,575,350. It starts at $400,000,000, grows by $1,000,000 to $7,000,000 every draw, stops at $580,000,000, and starts over when somebody hits it: you, or about once in 40 draws a ticket sold elsewhere. It is kept in your save.

A draw can be played on up to five lines at once. **Quick pick** (Q) fills a line, **Add a line** (A) adds one.

## My tickets

Tickets you buy on a visit are kept in **My tickets** with their results. Prizes are credited the moment the draw is decided, so leaving half way through a draw or a scratch loses nothing.

## The walk

Lottery Lena keeps the counter in The Shoppes at Mandalay Place. It opens the same screen in a panel.

## Implementation

| Path | Role |
|------|------|
| `docs/js/lottery.js`, `mandalay_bay/lottery.py` | Tickets, prize tables and draws |
| `docs/js/ui/lottery-renderers.js` | The counter, the play slip and the wallet |
| `docs/js/ui/lottery-scratch.js` | The foil and the print under it |
| `docs/js/ui/lottery-machine.js` | The ball machine |
| `docs/js/ui/lottery-art.js` | Ticket artwork |
| `docs/js/odds/lottery.js` | Odds card, counted from the same tables |
| `mandalay_bay/activities/lottery.py` | Terminal version |
| `tests/test_lottery.py`, `scripts/odds-checks/lottery.mjs` | Exact enumeration of every return |
