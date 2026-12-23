# The Mandalay Bay: Documentation

The Mandalay Bay is a satirical Las Vegas resort you can play. There are three ways in:

- **[The casino](https://exios66.github.io/degen-llms/)**, an illustrated lobby in your browser
- **[The resort walk](https://exios66.github.io/degen-llms/rpg/)**, the same resort in 3D, on foot
- **The Python CLI**, the same resort as text in a terminal

These guides cover playing it and building on it.

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named. For adults 18 and over. All chips are play money._

## Start here

| Guide | What it covers |
|-------|----------------|
| [Getting Started](getting-started.md) | Your first visit |
| [Player Guide](player-guide.md) | Finding your way around, controls and options |
| [Ways to Play](access-points.md) | Links, launch options and commands |
| [The Resort Walk](resort-walk.md) | The 3D resort: controls, rooms, people and quests |
| [About](about.md) | What the project is and why it exists |

## Games

| Guide | What it covers |
|-------|----------------|
| [Casino Offerings](casino-offerings.md) | Every floor, game and stake |
| [Blackjack](blackjack.md) | Rules, side bets and hints |
| [Table Games](table-games.md) | Hold'em, roulette and craps |
| [Slot Machines](slots.md) | The machines, what they pay and what they keep |
| [Lottery Counter](lottery.md) | Draws and scratch tickets |
| [Sports Book](sportsbook.md) | Bets, parlays, prediction markets and fight night |
| [Trading Floor](trading-floor.md) | Futures and options |
| [Racing and Equestrian](racing.md) | Horse racing, dressage, show jumping and the stables |
| [Arcade Alley](arcade.md) | Four cabinets and the prize counter |

## The resort

| Guide | What it covers |
|-------|----------------|
| [Resort Hotel](hotel.md) | Checking in, your room and your bill |
| [Pool Complex](pool-complex.md) | Mandalay Beach, cabanas and the reef |
| [Resort Dining](dining.md) | The restaurants |
| [Strip Ride](strip-ride.md) | The limo to other resorts |
| [MGM Rewards](mgm-rewards.md) | Players' club status, comps and the phone |

## Money and saves

| Guide | What it covers |
|-------|----------------|
| [Chip Economy](chip-economy.md) | Your wallet, the cashier and the ledger |
| [Save Slots](saves.md) | Where your game is kept |
| [RNG and Fairness](rng.md) | Where chance comes from, and the house edge |

## Building on it

| Guide | What it covers |
|-------|----------------|
| [Architecture](architecture.md) | How the parts fit together |
| [Resort walk design document](rpg/GDD.md) | World, camera, art kit, and how to add a room or a person |
| [Adding Activities](adding-activities.md) | How to add a game |
| [Testing](testing.md) | How to check your work |

## Commands

```bash
python3 -m mandalay_bay              # The Python CLI
python3 -m mandalay_bay --help       # Its options
python3 -m blackjack                 # Blackjack only
python3 -m http.server -d docs       # The browser game from your own copy
python3 -m pytest -q                 # The Python tests
```

The guides are also on the [documentation site](https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/) and the [GitHub Wiki](https://github.com/Exios66/degen-llms/wiki).
