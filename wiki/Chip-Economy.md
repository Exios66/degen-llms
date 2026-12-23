# Chip Economy

One wallet pays for everything at The Mandalay Bay. The chips you win at craps can buy dinner, a ride on the Strip or a night in a suite.

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named. For adults 18 and over. Chips are play money. They cannot be bought or cashed in for real money._

## The basics

| Word | Meaning |
|------|---------|
| **Chip** | The only currency. One chip is one play dollar |
| **Wallet** | The chips you are carrying. A new guest starts with 1,000 |
| **Offshore account** | Where winnings go when you cash out |
| **Ledger** | A list of every chip in and out of your wallet |

The casino and the resort walk share the same wallet and the same saves. See [Save Slots](Save-Slots).

## How a bet works

1. You place a bet, and the chips leave your wallet.
2. The game decides the result.
3. A win pays your stake and the winnings. A tie gives the stake back.

Most games settle a bet before you see the animation, so closing the tab never costs you a result.

| Where | When chips move |
|-------|-----------------|
| **Blackjack** | Your bet leaves when the cards are dealt. Doubling, splitting and insurance add to it. Wins are paid at the end of the hand |
| **Hold'em** | Your buy-in leaves when you sit down. What is left comes back when you stand up |
| **Roulette** | The whole layout is paid for when the wheel turns |
| **Craps** | Each bet leaves when you put it down. Wins are paid on the roll |
| **Slots** | Every spin is paid for and settled before the reels move |
| **Lottery** | You pay for the ticket. Prizes are paid when the draw is decided |
| **Sports book** | You pay for the ticket. It is settled when the game is played |
| **Trading** | You pay when you open a position, and are paid when it closes or expires |
| **Racing and arena** | Tickets are paid for and settled when the event starts |
| **Arcade** | The coin goes in when the countdown ends |
| **Hotel, dining, bars, shops, pool** | You pay as you order. The hotel also charges for your room each day |

### If you leave early

| Game | What happens to your chips |
|------|----------------------------|
| **Blackjack** | You stand, and the hand is played out |
| **Hold'em** | You check or fold, and your stack comes back |
| **Craps** | Bets you may pick up come back. A line bet with its number set waits in your save |
| **Sports book** | Open tickets are refunded. Prediction contracts are sold back at their price |
| **Trading** | Positions stay open in your save |

## The Cashier

- **Buy chips** with cash from home or from your offshore account, up to $1,000,000 at a time.
- **Cash out** chips to your offshore account, up to $1,000,000,000 at a time.
- **Chip ledger** shows every bet, win and bill.

If you run low, the Cashier will always sell you more. Buying chips costs nothing real.

## The offshore account

Chips in your wallet can be lost. Money in the account cannot, until you bring it back. You can rename the account and read its statement.

How much you can move out at once depends on your MGM Rewards tier.

| Tier | Limit for one transfer |
|------|------------------------|
| Sapphire | $1,000,000 |
| Pearl | $5,000,000 |
| Gold | $25,000,000 |
| Platinum | $100,000,000 |
| Noir | $250,000,000 |
| Chairman | $1,000,000,000 |

### Spending it

**Life and business expenses** are a story you tell yourself: personal lifestyle, legal and obligations, business affairs, and miscellaneous.

**Resort privileges** do something in the game.

| Privilege | Price |
|-----------|-------|
| Welcome drink refill | $125 |
| Betty's welcome round | $175 |
| Free-spin voucher | $200 |
| Lucky rail | $250 |
| Late-checkout credit | $350 |
| Recovery spa | $400 |
| Floor float | $500 |
| VIP host retainer | $2,500 |
| High-roller float | $2,500 |
| High Limit marker | $5,000 |

The High Limit marker opens the High Limit Salon without 10,000 chips in hand.

## The ledger

Each line has a time, a place, an amount, your balance afterwards and a short description.

| Type | Meaning |
|------|---------|
| `buy_in` | Chips bought at the Cashier |
| `cash_out` | Chips sent to the offshore account |
| `wager` | A bet, or something you paid for |
| `win` | A payout |
| `push` | A tie, stake returned |
| `refund` | A bet returned because you left |
| `comp` | A gift from the house |

The browser keeps about the last 400 lines and remembers the totals of older ones. The Python CLI shows the last 20 under **Cashier**, then **View floor transaction ledger**.

## Player Stats

**Player Stats** shows your balance over time, your result at each game, and how that compares with what the odds predict. It also lists what you spent around the resort. The [Odds Room](RNG-and-Fairness#the-odds-room) goes further.

## MGM Rewards

Everything you bet counts toward your rewards tier, win or lose. See [MGM Rewards](MGM-Rewards).

## In the code

| Path | Role |
|------|------|
| `docs/js/core.js`, `mandalay_bay/chips.py` | The wallet and its ledger |
| `docs/js/bank-account.js`, `mandalay_bay/bank_account.py` | The offshore account |
| `docs/js/ui/cashier-renderers.js` | The Cashier and the account |
| `docs/js/pendingRefunds.js`, `docs/js/activity-teardown.js` | What comes back when you leave a game early |
| `docs/js/ui/meta-renderers.js` | Player Stats |
