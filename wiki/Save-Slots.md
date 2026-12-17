# Save Slots

The Mandalay Bay persists your progress in a **save library** with up to **5 slots**. Each surface family keeps its own library:

| Surface | Where saves live | Format |
|---------|------------------|--------|
| **Python CLI** | `~/.mandalay_bay/saves/` (JSON files) | snake_case keys, `version: 3` |
| **Web terminal + pixel RPG** | Browser `localStorage`, key `mandalay-bay-library` | camelCase keys, `version: 8` |

The web terminal and the pixel RPG share the same browser slots, so the same wallet, hotel and RPG progress. **CLI and browser saves are separate and cannot be loaded into each other.** The CLI recognises a browser save and refuses it with a clear "browser saves are separate" message instead of crashing.

## CLI save library location

Default path:

```
~/.mandalay_bay/saves/
├── library.json      # Index + recent-play order
├── slot_1.json
├── slot_2.json
...
```

Override with `--save-dir /path/to/saves` or the `MANDALAY_BAY_SAVE_DIR` environment variable. The guest book (`guest_directory_signatures.json`) follows `--save-dir`; with the default directory it stays in `~/.mandalay_bay/`.

## Entering the casino

On launch, the CLI shows the **Save Library** before the casino floor. Recent saves are listed first, then one menu row per slot:

```
--- Recent Saves ---
  Slot 1: Ace — Tester — $1,000 · 00:00:00 played · 0m in the casino (last: 2026-12-16 16:11 PT)
Save slots:
  1) Load Slot 1 — Tester ($1,000) · 00:00:00 played · 0m in the casino
  2) New save in Slot 2 (empty)
  3) New save in Slot 3 (empty)
  4) New save in Slot 4 (empty)
  5) New save in Slot 5 (empty)
  6) Delete a save
  0) Exit without playing
```

The web save library has the same five slots plus **6) Play without saving** (guest visit), **7) Delete a save**, **8) Casino Guide** and **9) Exit without playing**.

## What is saved

| Data | Saved |
|------|-------|
| Player name, save label & slot number | Yes |
| Chip balance and transaction ledger | Yes |
| Activity stats (visits, net) | Yes |
| Display preferences | Yes |
| Progressive jackpot pools | Yes |
| Hotel state & room amenities | Yes |
| Pool complex progress | Yes |
| MGM Rewards tier, comps, notifications | Yes |
| Shopping / bar purchases | Yes |
| Private Offshore Account | Yes |
| World cycle (resort day, overdue charges) | Yes |
| Open sports book tickets | Web: yes. CLI: no (settle before saving) |
| RPG position, quests, dex, flags ([pixel mode](Pixel-RPG-Simulator)) | Browser saves only |

## CLI save file (`slot_N.json`, version 3)

Top-level keys: `version`, `player_name`, `slot_id`, `slot_label`, `use_color`, `use_unicode`, `wallet`, `activity_stats`, `progressive_pools`, `casino_time_ms`, `hotel`, `pool_complex`, `rewards`, `amenities`, `world_cycle`, `bank`.

```json
{
  "version": 3,
  "player_name": "Tester",
  "hotel": {
    "property_id": "mandalay_bay",
    "reservation_code": "MB-4821",
    "room_type": "standard",
    "nights_remaining": 2,
    "room_amenities": { "...": "..." }
  },
  "world_cycle": {
    "clock_anchor_ms": 1717580000000,
    "processed_day": 3,
    "room_evicted": false,
    "overdue_balance": 0,
    "last_rollover_messages": ["Day 3 — Phone then desk…"]
  }
}
```

The library index (`library.json`) tracks label, player name, balance and last-played time for quick listing; the full session lives in `slot_N.json` (N is 1–5).

## Browser save (version 8)

The browser stores the whole library under one `localStorage` key. Each slot uses camelCase keys (`playerName`, `wallet`, `activityStats`, `sportsbook`, `tradingDesk`, `arcade`, `progressivePools`, `bank`, `hotel`, `worldCycle`, `rewards`, `poolComplex`, `rpg`, …). For example, `hotel`:

```json
{
  "propertyId": "mandalay_bay",
  "reservationCode": "MB-4821",
  "roomType": "standard",
  "nightsRemaining": 2,
  "roomAmenities": {
    "tvChannel": "aquarium",
    "minibarPurchases": ["salted_almonds"],
    "phoneCalls": ["concierge"],
    "decisions": ["balcony"],
    "unlockedEvents": ["shark_whisperer"]
  }
}
```

Cross-system room events also read `poolComplex.visitedZones`, `amenities.purchasedItems`, and the MGM Rewards tier from `rewards.lifetimeWagered`.

### RPG state (browser only)

When present, `rpg` on a browser save includes:

```json
{
  "mapId": "strip_sidewalk",
  "x": 15,
  "y": 26,
  "archetype": "high_roller",
  "archetypeChosen": true,
  "appearance": { "skin": "fair", "hair": "teal", "outfit": "teal" },
  "quests": { "shark_photos": { "stage": 2, "target": 5 } },
  "flags": { "tutorial_complete": true },
  "worldTime": 300,
  "reputation": { "whales": 0, "staff": 1, "tourists": 0 },
  "dex": {},
  "eggs": {},
  "mapVisits": {}
}
```

`worldTime` is minutes 0–1439 (day/night tint). Archetypes: `weekend_warrior`, `high_roller`, `convention_goer`, `local`; perks apply only once `archetypeChosen` is true. See the [Pixel RPG GDD](https://github.com/Exios66/degen-llms/blob/main/docs/rpg/GDD.md) for every key.

## World cycle (real-time day/night)

**2 hours real time = 1 in-game resort day.** Phase within the day: dawn → midday → neon dusk → 2 AM clarity.

Each new day:

- Posts daily room + resort + parking charges (varies by room type)
- Rotates the reservation requirement (phone / desk / both / net-positive whale check-in)
- Resets the hallway and reservation confirmation
- Locks the room if charges cannot be paid (settle at the front desk or win on the floor)

When you come back after time away, the CLI lobby and hotel lobby print `While you were away: N resort day(s) rolled over.` with the latest charge messages.

## Auto-save

Progress saves automatically when:

- You **leave the casino** (CLI lobby option 19)
- You return to the lobby after **any floor activity**
- You press **Ctrl+C** (interrupt)

Manual save anytime via lobby **Save Game** (CLI option 14).

## CLI reference

### List saves

```bash
python3 -m mandalay_bay --list-saves
```

Output:

```
Save Library (most recent first):

  Slot 3: Vegas Trip — Lucky, 2,500 chips · 00:00:00 played · 0m in the casino
  Slot 1: [Empty]
  ...

Save directory: /home/you/.mandalay_bay/saves
```

### Load a slot directly

```bash
python3 -m mandalay_bay --slot 2
```

Skips the save library menu and loads slot 2. An empty or damaged slot exits with status 2 and a `mandalay-bay: error: ...` message.

### Create a new save in a slot

```bash
python3 -m mandalay_bay --slot 3 --new-save --name "Lucky" --chips 2500 --save-label "Vegas Trip"
```

Creates a new game in slot 3, asking before it overwrites an existing save.

### Play without saving

```bash
python3 -m mandalay_bay --no-save
```

An ephemeral session: nothing is written, and the guest book is kept in memory.

### Custom save directory

```bash
python3 -m mandalay_bay --save-dir ./my_casino_saves
python3 -m mandalay_bay --list-saves --save-dir ./my_casino_saves
```

Useful for backups, multiple profiles, or testing.

## In-game

The lobby shows your active slot:

```
Save slot 2: High Roller
Chips: $4,250
```

Lobby option **14) Save Game** writes progress immediately without leaving.

## Tips

- Use descriptive save labels ("High Roller", "Weekend Trip")
- Delete old slots to free space for new runs
- `--list-saves` is safe to run anytime to check progress
