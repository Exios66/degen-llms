# Pixel RPG Simulator

Walk **The Mandalay Bay** in a **Pokémon-style pixel overworld** built with Phaser 3. Inspired by [Operation Epic Furious](https://www.epicfurious.com/).

**Play URL:** https://exios66.github.io/degen-llms/rpg/

For the full design document (Phases 1–6, art pipeline, maps, quests), see [Pixel RPG GDD](rpg/GDD.md).

## Vision

Transform the menu-driven terminal casino into an explorable resort:

- Top-down overworld navigation
- NPC dialogue trees with branching choices
- Casino activities as **encounters** (DOM overlays, not scene redirects)
- Unified chip economy and browser save library shared with the web terminal (CLI saves are separate)
- Dense environmental storytelling, Easter eggs, and Mandalay Bay–themed zones

**Core loop:** walk → talk → play → earn chips → save position.

## Access

| Method | URL |
|--------|-----|
| Direct | https://exios66.github.io/degen-llms/rpg/ |
| From terminal | Link in web hub menu |

Saves use the same `localStorage` key (`mandalay-bay-library`) as the web terminal. RPG adds an `rpg` object to each save slot.

## Your guest

The title screen's character creator picks a guest type (archetype) and then the sprite you actually walk around as — skin tone, hair color, and outfit, with a live preview. The guest type is set once, at check-in (or with `?archetype=`). The Trainer Card's **Change outfit** reopens the creator as a wardrobe for skin, hair, and outfit only.

| Archetype | Flavor | Perk |
|-----------|--------|------|
| `weekend_warrior` | Default tourist | +10% on the first winning slot spin (once per save) |
| `high_roller` | Whale energy | High Limit Salon opens at 5,000 chips instead of 10,000 |
| `convention_goer` | Badge and lanyard | +10% bonus chips on cashier buy-ins of new money (not chips recycled from the bank) |
| `local` | Knows the shortcuts | Back-hall shortcut into the staff corridor |

Perks apply only to a guest type chosen in the RPG; the rules live in `docs/js/archetype-perks.js`, so they also hold in the web terminal for that save. Perk chips are booked as comps.

## Controls

| Input | Action |
|-------|--------|
| Arrow keys / WASD | Move |
| Tap / click a tile | Walk there — the resort is playable on a phone |
| Shift | Run |
| E / Enter / Space | Talk / advance dialogue |
| Mouse | Dialogue choices, game buttons |
| **Esc** / **X** | START menu |
| **T** | Trainer Card (portrait, perk, reputation, wardrobe) |
| **P** | MGM Rewards phone |

### On a phone

The canvas fills the screen and a thumb pad mounts in the bottom corners: a d-pad on the left, **B** to run, **A** to talk, **☰** for the START menu. Tap a tile to walk (`Pathfinder.js`), tap a person to talk, and tap anywhere to advance dialogue.

## The property

Thirty-three rooms across nine wings, authored as declarative JSON in `docs/rpg/js/data/maps/` and compiled into tile layers at boot by `MapLoader`. Seventy-eight NPCs live in `npcs.json`.

| Wing | Rooms |
|------|-------|
| Strip | Las Vegas Blvd — Mandalay, Luxor, Excalibur; Luxor Atrium; Excalibur Courtyard |
| Arrival | Valet & Parking, Registration Lobby |
| Casino | Casino Floor North, Casino Floor South, Race & Sports Book, High Limit Salon, Foundation Room |
| Retail | The Shoppes at Mandalay Place, Sky Bridge, Convention Center |
| Bars | Betty's Bar, Skyfall Lounge |
| Hotel | Tower Elevator Lobby, Gentleman's Club (Velvet Ledger), Guest Floor Corridor, Your Room, Delano Wing, Bathhouse Spa |
| Pool | Mandalay Beach, Cabanas & Hot Tubs, Moorea Beach Club, Moonlight Rave Stage |
| Attractions | Shark Reef Tunnel, Shark Reef Exhibit Hall, House of Blues, HOB Green Room, ULTRA Arena Concourse |
| Back of house | Back of House |

Four doors are gated: High Limit Salon (10,000 chips, 5,000 for a High Roller, or an offshore High Limit marker), Foundation Room (Noir+), Gentleman's Club / Velvet Ledger (Gold+ / suite / phone), and your room (unpaid folio lockout).

## Activity encounters

**The RPG does not reimplement game screens.** Hotel, pool, shops, bars, slots, sportsbook, prediction markets, craps, lottery, racing, equestrian, cashier, bank, and meta screens are written once in `docs/js/ui/` as `buildXRenderers(ctx)` factories. The RPG's `TerminalHostOverlay` mounts the identical functions inside an encounter panel.

Bespoke battle screens: blackjack, hold'em, roulette, House of Blues rhythm, and Valet garage Strip Drive (canvas arcade, no wager).

The **House of Blues** stage puts you on drums for one song: three lanes (kick, snare, hat on keys 1/2/3 or by touch), three songs, three difficulties, judged against the audio clock. Reaching the last bar with the crowd still there pays a 30 chip tip, up to three times per resort day, with no stake.

**Strip Drive** is a night run past five landmarks against the clock. Each landmark adds time and 4 chips to the fare; close passes and chips on the road add a little more, up to 30 chips. Three dents and the fare walks. Three paid fares per resort day.

| Encounter | Where it lives | Reached from |
|-----------|----------------|--------------|
| `blackjack`, `holdem`, `roulette` | Bespoke pixel overlays | Casino floor pits |
| `rhythm` | Bespoke rhythm stage | House of Blues stage |
| `vegas_strip_drive` | Bespoke driving game | Valet Vic / keys-desk cabinet |
| `craps`, `lottery` | Hosted from `docs/js/ui/` | Stickman Stan, Lottery Lena |
| `slots`, `sportsbook`, `predictions` | Hosted | Slot aisle, Bookie Blake |
| `horse_racing`, `dressage`, `jumper`, `horse_stables` | Hosted | Racing pavilion |
| `hotel*`, `pool*`, `shops`, `bar` | Hosted | Tower, pool deck, Shoppes |
| `cashier`, `bank`, `stats`, `staff_manifest` | Hosted | Cage, back of house, START menu |

## Pokémon-style systems

| System | Detail |
|--------|--------|
| **START menu** | Esc or X — Trainer Card, Quests, Dex, Bag, Secrets, Rewards Phone, Off-Strip Bank, Player Stats, Staff Manifest, Guest Book, Resort Completion, Options, Save Game, Exit to Terminal (asks before leaving) |
| **Challengers** | Fourteen NPCs with a `sight` cone spot you, walk over, and open with their encounter — once each |
| **Quests** | Ten in `js/data/quests.json`, progress derived from shared session state |
| **Dex** | Shark Reef species, all 37 slot machines, staff met |
| **Bag** | Quest items, mall purchases, minibar tabs |
| **Secrets** | Twenty-two easter eggs, cosmetic only — an egg never pays chips; finding one saves the slot |
| **Schedules** | NPCs move between positions as the world clock turns |
| **Clock** | Two real hours per resort day; the HUD shows Dawn 05:00–11:00, Midday 11:00–17:00, Neon dusk 17:00–23:00, 2 AM clarity 23:00–05:00 |

## Art pipeline (live boot path)

Tiles, props, and characters are drawn at boot by **`TextureFactory.js`** — there is no vendored `assets/tiles/` loader on the live path. Guest sprites are **32×44 tuxedo-style** pixel grids with a three-frame stride; the wardrobe recolors skin, hair, and outfit. There are no character sprite sheets: players, NPCs, and dealers are all procedural.

See [Pixel RPG GDD](rpg/GDD.md) for contact shadows, fringe bands, lighting, audio, and expansion notes.

## Unified saves

Position, quests, flags, and chips ride the same browser save slot as the web terminal. The Python CLI keeps its own save files, which the RPG does not read. See [Save Slots](saves.md).
