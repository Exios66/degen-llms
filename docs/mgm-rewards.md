# MGM Rewards

Every chip you bet on a game counts towards your rewards tier. Tiers bring gifts, open doors and make the pit boss kinder. They depend on what you have bet over time, so losing your chips does not cost you your tier.

## Tiers

| Tier | Total bet | What it brings |
|------|-----------|----------------|
| **Sapphire** | Where everyone starts | A welcome cocktail |
| **Pearl** | $10,000 | $10 of slot play, a cheaper cabana, express checkout |
| **Gold** | $50,000 | A dining course, The Velvet Ledger, House of Blues on your room's TV, a lawyer in your contacts |
| **Platinum** | $200,000 | A free room night, $20 off the nightly resort fee, a casino host in your contacts |
| **Noir** | $500,000 | A free suite, and the Foundation Room once you have been introduced |
| **Chairman** | $1,000,000 | The penthouse, no resort fee, the fastest tables |

Reels, wheels and cards also move a little faster with each tier, and in the resort walk so do you. From Platinum you have a golf cart there.

## Comps

Each tier brings one gift, to be used once.

| Comp | Tier | What it does |
|------|------|--------------|
| Welcome cocktail | Sapphire | One drink on the house |
| Slot play | Pearl | Adds $10 in chips |
| Dining course | Gold | Pays for one food dish at any restaurant |
| Room night | Platinum | Covers one extra night |
| Suite | Noir | Moves you to a Panorama Suite |
| Penthouse | Chairman | Moves you to the Chairman Penthouse |

In the browser you use them from your phone. The casino moves you to the suite or the penthouse by itself when you reach the tier, as long as you have a room booked. In the Python CLI the first three are on the rewards phone, and the room comps are used at the hotel front desk.

## Daily offers

Your phone also has offers that come back every resort day:

| Tier | Offer |
|------|-------|
| Pearl | A cabana for $160 |
| Gold | One of Betty's margaritas |
| Platinum | A dining course |
| Noir | A bottle at The Velvet Ledger |
| Chairman | The full evening: cabana, dinner and a bottle |

## The pit boss

Leave blackjack, hold'em, roulette, craps or the slots with a loss, and the pit boss may hand some of it back. The gift is never more than you lost, and the ledger records it as a comp, not a win.

| Tier | Chance | Gift |
|------|--------|------|
| Sapphire | None | |
| Pearl | 4% | $25 to $75 |
| Gold | 8% | $50 to $150 |
| Platinum | 14% | $100 to $400 |
| Noir | 22% | $250 to $1,200 |
| Chairman | 38% | $500 to $5,000 |

## Your phone

Press **P** in the casino or the resort walk. On a touch screen, tap your tier at the top of the casino, or open the menu in the walk.

| Tab | What is there |
|-----|---------------|
| **Home** | Your tier, comps, daily offers, perks and sounds |
| **Connect** | People you have met. Text them, or call and talk |
| **Room** | Your booking, and the check-in for days that ask for the phone |
| **Inbox** | Messages from the resort |
| **Card** | Your member card and progress to the next tier |

More people appear in **Connect** as you meet them and as your tier rises. How you treat them changes what they say. One contact drives a rideshare, and calling them opens [rides along the Strip](strip-ride.md).

The Python CLI has a text version with your card, comps, perks, room, inbox and daily offers. It has no contacts to call.

## For developers

| Path | What it holds |
|------|---------------|
| `docs/js/rewards.js` | Tiers, comps and the member record |
| `docs/js/rewards-perks.js` | What each tier does, and the pit boss |
| `docs/js/phone-offers.js` | Daily offers |
| `docs/js/RewardsPhone.js` | The phone. Its screens are in `phone-screens.js` and `phone-chat.js` |
| `mandalay_bay/rewards.py`, `rewards_perks.py`, `rewards_experience.py` | The same in Python |

## See also

- [Chip Economy](chip-economy.md)
- [Resort Hotel](hotel.md)
