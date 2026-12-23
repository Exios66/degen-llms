# Save Slots

There are five save slots. Each one holds a whole visit: your chips, your room, your phone, your rewards and everything you have found.

| Version | Where saves live |
|---------|------------------|
| **The casino** and **the resort walk** | In your browser, shared between the two |
| **The Python CLI** | In files on your computer, under `~/.mandalay_bay/saves/` |

Browser saves and CLI saves are separate. Neither can open the other's. If you point the CLI at a browser save, it says so and leaves the file alone.

## In the browser

Open **Save library** from the title screen of the casino.

- An empty slot starts a new visit. Choose a name, a label and your starting chips, from 100 to 1,000,000.
- A used slot opens that visit in the casino. **Walk the resort** opens the same visit in the walk, and **Delete** removes it after asking.
- **Play without saving** starts a guest visit with $1,000. You can still keep it later with **Save game** in the lobby.

The title screen also has **Continue**, which opens the visit you played last. In the walk, a new visit starts from the same five slots, with 100 to 100,000 chips.

The game saves as you play and again when you leave. **Save game** in the lobby, or **Save** in the walk's menu, does it at once.

If the page closes in the middle of a bet, the bet is settled then and there: a blackjack hand stands, a hold'em hand checks or folds, and a throw or spin plays out. The next time you open that visit, in the casino or the walk, one line says what happened and how much you won or lost. Craps bets that are still up wait for you at the table.

A guest visit can go from the casino to the walk and back in the same tab, with its chips. It ends when you close the tab, and a new guest link always starts fresh.

Saves belong to one browser on one device. Clearing the site's data deletes them. A private window forgets them when it closes.

### What belongs to the browser, not the save

Achievements and options such as sound, game speed and graphics quality apply to every save in that browser.

### Open a save by link

| Link | What it does |
|------|--------------|
| `?slot=2` | Opens save 2 |
| `?guest=1` | Starts a guest visit. Add `&name=Ace` or `&chips=5000` if you like |
| `?guest=1&view=hotel-lobby` | Starts a guest visit at a certain screen |

## In the Python CLI

The CLI opens at its save library. Slots you have used can be loaded, empty ones start a new save, and **Delete a save** clears one. Recent saves are listed first.

It saves:

- when you come back to the lobby from an activity
- when you choose **Save game**
- when you choose **Leave the casino**, or press **Ctrl+C**

### Commands

```bash
python3 -m mandalay_bay --list-saves
python3 -m mandalay_bay --slot 2
python3 -m mandalay_bay --slot 3 --new-save --name "Lucky" --chips 2500 --save-label "Vegas trip"
python3 -m mandalay_bay --no-save
python3 -m mandalay_bay --save-dir ./my_saves
```

`--new-save` asks before it replaces an existing save. An empty or damaged slot stops with status 2 and a message. `--no-save` writes nothing at all.

### Files

```
~/.mandalay_bay/saves/
├── library.json      the list of saves, and which was played last
├── slot_1.json
├── slot_2.json
└── ...
```

Use `--save-dir` or the `MANDALAY_BAY_SAVE_DIR` environment variable to keep them elsewhere. To back up your saves, copy the folder.

## Time keeps moving

Two real hours are one resort day, also while the game is closed. When you come back you may find a new day, a new check-in rule and one night on your hotel bill. However long you were away, only one night is charged. See [Resort Hotel](Resort-Hotel#the-resort-day).

## What a save holds

| Part | Browser | Python CLI |
|------|---------|------------|
| Player name, label and slot | Yes | Yes |
| Chips, the ledger and the offshore account | Yes | Yes |
| Statistics for each game | Yes | Yes |
| Progressive jackpots | Yes | Yes |
| Hotel, resort day, pool and rewards | Yes | Yes |
| Shops and what you own | Yes | Yes |
| Open sports tickets and trading positions | Yes | No. The counter clears them before you leave |
| Arcade tickets, scores and prizes | Yes | Yes |
| The walk: where you stand, your look, quests, collections and secrets | Yes | No |

## File format

Both formats are JSON.

**Browser.** The whole library is one `localStorage` entry named `mandalay-bay-library`. Each save has `version: 8` and names in camelCase, such as `playerName`, `wallet`, `activityStats`, `sportsbook`, `tradingDesk`, `progressivePools`, `bank`, `hotel`, `worldCycle`, `rewards`, `poolComplex`, `dining` and `rpg`.

**Python CLI.** Each `slot_N.json` has `version: 3` and names in snake_case: `version`, `player_name`, `slot_id`, `slot_label`, `use_color`, `use_unicode`, `wallet`, `activity_stats`, `progressive_pools`, `casino_time_ms`, `hotel`, `pool_complex`, `rewards`, `amenities`, `world_cycle` and `bank`, plus parts such as `arcade` once you have used them.

The `rpg` part of a browser save belongs to the resort walk:

| Key | What it holds |
|-----|---------------|
| `mapId`, `x`, `y` | The room you are in and where you stand |
| `archetype`, `archetypeChosen`, `appearance` | Your guest type and look |
| `quests`, `flags`, `eggs`, `dex`, `inventory` | Quests, things that have happened, secrets, collections and your bag |
| `worldTime` | The time of day in minutes, from 0 to 1439 |
| `reputation`, `mapVisits` | How different people see you, and the rooms you have visited |

The [design document for the walk](https://github.com/Exios66/degen-llms/blob/main/docs/rpg/GDD.md) describes the main keys in more detail.

## See also

- [Getting Started](Getting-Started)
- [Chip Economy](Chip-Economy)
