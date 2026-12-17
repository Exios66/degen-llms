# The Mandalay Bay — Pixel RPG Game Design Document

**Status:** Phases 1–6 complete
**Audience:** developers extending the Pokémon-style pixel resort
**Play URL:** `/rpg/index.html` — live at <https://exios66.github.io/degen-llms/rpg/>

---

## 1. Vision

The Mandalay Bay is a digital resort with three faces: a Python CLI, a web
terminal, and this pixel RPG. The web terminal and the RPG share one chip
wallet and one browser save library; the Python CLI keeps its own saves. All
three follow one set of game rules. The RPG's job is to make the resort a
*place* — thirty-three rooms you walk through, seventy-eight people who have
something to say, and a clock that charges you rent whether or not you are
winning.

The reference feel is Pokémon: a top-down overworld, a START menu that holds
your whole life, trainers who spot you from across the room, a collection dex,
and secrets that pay in flavor rather than money.

### The delegation rule

**The RPG does not reimplement game logic or game screens.** Every casino,
hotel, pool, and shopping flow lives once in `docs/js/` and is *mounted* by the
RPG inside an encounter panel. When the terminal gains a feature, the RPG gets
it for free.

The only screens the RPG draws itself are the ones that read better in-world:
blackjack, hold'em, roulette, the House of Blues rhythm minigame, and the
valet garage Strip Drive arcade cabinet. Those are the battle screens.

---

## 2. Architecture

```mermaid
flowchart TB
  subgraph shared ["docs/js/ — single source of truth"]
    LOGIC["Rules: slots, hotel, pool, sportsbook, bank, rewards, world-cycle"]
    SHELL["ui/shell.js — el, banner, chipLine, statusBanner, view stack"]
    UIFAC["ui/*.js — buildSlotsRenderers, buildHotelRenderers, ..."]
  end
  subgraph term ["docs/index.html — web terminal"]
    APP["app.js — bootstrap + RENDERERS assembly"]
  end
  subgraph rpg ["docs/rpg/ — Phaser overworld"]
    OW["OverworldScene"]
    HOST["TerminalHostOverlay + ctx shim"]
    MENU["MenuOverlay — START menu"]
    DATA["js/data/*.json — maps, NPCs, dialogue, quests, eggs"]
  end
  UIFAC --> LOGIC
  UIFAC --> SHELL
  APP --> UIFAC
  HOST --> UIFAC
  DATA --> OW
  OW -->|encounter id| HOST
  OW -->|Esc / X| MENU
  MENU --> HOST
```

### Where things live

| Concern | File |
|---------|------|
| Boot, save picker, HUD wiring | `js/main.js`, `js/scenes/TitleScreen.js` |
| Character creator / wardrobe, guest types | `js/systems/CharacterCreator.js`, `js/systems/CharacterAppearance.js` |
| Guest-type perks (applied by the shared engine) | `docs/js/archetype-perks.js` |
| Overworld scene, movement, triggers | `js/scenes/GameScenes.js` |
| Tile vocabulary | `js/systems/MapTiles.js` |
| JSON → tile layers | `js/systems/MapLoader.js` |
| Map/NPC/door accessors + procedural fallback | `js/systems/MapData.js` |
| Procedural ground / decor / fringe / character textures (16px → 2×) | `js/systems/TextureFactory.js` |
| Dialogue graph | `js/systems/DialogueManager.js` |
| Encounter routing | `js/systems/EncounterBridge.js`, `js/systems/HostedEncounters.js` |
| Mounting terminal screens | `js/systems/TerminalHostOverlay.js` |
| START menu | `js/systems/MenuOverlay.js` |
| Quests, dex, bag, secrets | `js/systems/QuestManager.js`, `Dex.js`, `Inventory.js`, `EasterEggs.js` |
| Save bridge | `js/systems/SaveAdapter.js`, `docs/js/core.js` |
| Procedural audio | `js/systems/AudioManager.js` |

### Art

Everything is drawn in code against a 16-pixel grid and blitted at 2×, so a tile
is 32 screen pixels and one art pixel is always two. `TILE_SIZE` and `ART_UNIT`
in `MapTiles.js` are the only two numbers that decide this.

Tiles are procedural: a base fill, a light edge on the top and left, a dark edge
on the bottom and right, then whatever pattern the surface needs. Every surface
lights from the top left; breaking that is what makes a set of tiles look like
it came from different games. Wide floors — lobby, carpet, felt, road, sand —
also register three scuffed variants, and `groundTileKey()` spreads them across
the map so a ballroom does not read as wallpaper. Water registers three animated
frames; the overworld cycles them. Neighbor-edge fringe overlays (foam, wet sand,
path, pool) soften tile seams. Decor and characters cast soft contact shadows;
slots, screens, and lanterns pulse. Walkable `FLOWER` clutter plus blocking
`ROCK` / `LANTERN` props densify outdoor maps. Hotel and Pool wings lean into a
cozy resort read — warm wood walls, rosewood carpet, honey travertine, fluffy
planters, boardwalk path rings, and soft amber day/night wash — while casino
floors keep their neon pit identity. Ground and decor are always procedural —
there is no vendored `assets/tiles/` loader on the live boot path.

Overworld characters are also baked by `TextureFactory.js` (32×44 tuxedo
sprites with wardrobe palettes from `CharacterAppearance.js`). Collision boxes
hug the feet via `CHAR_METRICS` / `FOOT_DROP`. There are no vendored character
sprite sheets: players, NPCs and dealers are all procedural.

---

## 3. The world

Thirty-three rooms, each a 30×30 tile grid, authored as declarative JSON in
`js/data/maps/`. `js/data/maps/index.json` lists them; `MapLoader.compileMap()`
turns each record into ground, collision, and decor layers at boot.

| Wing | Rooms |
|------|-------|
| Strip | Las Vegas Blvd — Mandalay, Luxor, Excalibur; Luxor Atrium; Excalibur Courtyard |
| Arrival | Valet & Parking, Registration Lobby |
| Casino | Casino Floor North, Casino Floor South, Race & Sports Book, High Limit Salon, Foundation Room |
| Retail | The Shoppes at Mandalay Place, Sky Bridge, Convention Center |
| Bars | Betty's Bar, Skyfall Lounge |
| Hotel | Hotel Tower, Gentleman's Club (Velvet Ledger), Guest Corridor, Room 24-118, Delano Wing, Bathhouse & Spa |
| Pool | Mandalay Beach, Cabana Row, Beach Club, Moonlight Rave Stage |
| Attractions | Shark Reef Tunnel, Shark Reef Exhibit, House of Blues, HOB Green Room, ULTRA Arena |
| Back of house | Staff Corridor |

The Strip wing is a walkable outdoor overworld: gold-path spines connect
Mandalay Bay's porte-cochère south to Luxor and Excalibur facade plazas. Atrium
and courtyard maps are visit destinations (atmosphere + NPCs + light encounters),
not full rival casino floors — the sky bridge also links Luxor atrium back into
Mandalay Place.

### Map record schema

```jsonc
{
  "id": "betty_bar",
  "label": "Betty's Bar",
  "bgm": "lobby",                       // AudioManager track id
  "spawn": { "x": 15, "y": 26 },        // per-map, not a global default
  "base": "WALL",                       // fill before anything else
  "rects":   [{ "tile": "CARPET", "x": 4, "y": 4, "w": 22, "h": 22 }],
  "decor":   [{ "tile": "BAR", "x": 8, "y": 8, "w": 14, "h": 1 },
              { "tile": "PLANT", "points": [[5, 5], [24, 5]] }],
  "scatter": [{ "tile": "PLANT", "mod": 11, "on": ["LOBBY"],
                "bounds": { "x": 3, "y": 21, "w": 24, "h": 5 } }],
  "clear":   [{ "tile": "CARPET", "x": 14, "y": 26, "w": 3, "h": 3 }],
  "signs":   [{ "x": 15, "y": 22, "text": "LOBBY",
                "color": "#fff8e8", "stroke": "#8a6a28" }],
  "doors":   [{ "x": 15, "y": 27, "to": "main_resort", "toX": 4, "toY": 23,
                "message": "Back to the casino floor." }]
}
```

Layers are applied in order: `base` → `rects` → `decor` → `scatter` → `clear`.
`clear` runs last so a doorway can always be punched through greenery.
`scatter` uses a deterministic hash, never a random number, so a saved position
can never end up inside new decor after an edit.

Two tiles exist purely to make a room readable at a glance. `PATH` is the gold
walkway that connects entrances, aisles, and doors, and `TRIM` is the dark
border that separates one floor type from the next — a `trim_ring()` helper in
the authoring script wraps a zone in one call. `signs` floats zone labels over
the floor in tile coordinates, fractions included, so a label can sit between
two tiles. Both are walkable; neither carries meaning beyond wayfinding.

Door options: `requiresFlag`, `requiresChips`,
`venueGate` (`high_limit_salon` | `foundation_room` | `gentlemans_club`, checked against
`docs/js/venues.js`, which also applies the High Roller 5,000-chip salon
perk), and `requiresRoomKey` (checked against `canAccessHotelRoom()`).

### Authoring

`scripts/_author_maps.py` holds the whole world as readable Python literals and
regenerates `js/data/maps/*.json` and `js/data/npcs.json`.
`scripts/_author_dialogue.py` holds the authored dialogue nodes and merges them
into `js/data/dialogues.json` (nodes it does not define are kept). Both are
deterministic: running either twice gives byte-identical output. Edit the
script, run it, then run `node scripts/smoke-test-rpg.mjs`. Do not hand-edit a
node the script defines; the next run would overwrite it.

`MapData.js` keeps the original procedural builders as a fallback: if
`MapLoader.loadWorld()` cannot fetch the JSON (file:// origin, bad deploy), the
RPG still boots into a nine-map procedural world rather than a black screen.

---

## 4. Pokémon-style systems

**START menu** (`Esc`, `X`, or `Enter` on empty ground) — Trainer Card, Quests,
Dex, Bag, Secrets, Rewards Phone, Off-Strip Bank, Player Stats, Staff Manifest,
Guest Book, Resort Completion, Options, Save Game, Exit to Terminal. Off-Strip
Bank, Player Stats, Staff Manifest and Guest Book mount shared terminal
screens; the rest are RPG panels (the Rewards Phone opens the phone overlay).

**Trainer Card and wardrobe** — `T` (or START → Trainer Card) shows the guest's
portrait, guest type and perk, reputation and progress. "Change outfit" opens
the character creator as a wardrobe: skin, hair and outfit only. The guest type
is fixed at check-in so perks cannot be swapped around. A save that never chose
one (for example a terminal slot that skipped the creator) can pick it in the
wardrobe once; after that it is locked like everyone else's.

**Guest types (perks)** — chosen once in the character creator and recorded as
`rpg.archetypeChosen`. Weekend Warrior: +10% on the first winning slot spin
(once per save). High Roller: High Limit salon at 5,000 chips instead of
10,000. Convention Goer: +10% bonus chips on cashier buy-ins of new money
(outside funds, or bank money beyond what was cashed out from the floor, so a
cash-out and buy-back round trip earns nothing). Local: the
back-hall shortcut into the staff corridor. The rules live in
`docs/js/archetype-perks.js` and are applied by the shared slots, cashier and
venue code, but only for an archetype chosen in the RPG; a terminal-only
session (whose `rpg` blob carries the default `weekend_warrior`) gets no perk.
A save that enters the overworld with `archetypeChosen` unset records it once
(`settleArchetypeChoice` in `SaveAdapter.js`): `true` only for pre-flag saves
that had already explored, otherwise `false`.

**Line-of-sight challengers** — an NPC with `sight: { dir, range }` notices you
entering its cone, walks over, plays its `challengeDialogueId`, and drops
straight into its encounter. Each NPC challenges once, tracked by a
`challenged_<id>` flag.

**Quests** — `js/data/quests.json`. A quest is `{ label, hint, target, giver,
giverName, category, reward, rewardItem }`. Progress is *derived*, not
incremented: `QuestManager.syncDerived()` reads reef photos, bar orders, dex
counts, purchases, unlocked vignettes, egg count, and resort completion from
shared session state, so quest progress can never disagree with the systems
that produced it. Work done before a quest is accepted still counts — the
derived value is banked and applied on accept.

**Dex** — three collections in `js/systems/Dex.js`: Shark Reef species, slot
machines played, and staff met. Dealers are remapped through the staff manifest
so a renamed dealer still reads correctly.

**Bag** — story items from quests and dialogue, plus mall purchases and minibar
tabs pulled from `session.amenities`.

**Secrets** — `js/data/easter_eggs.json`, twenty-two entries. Discovered by dialogue
choices, zone triggers, or the Konami code. **Cosmetic only** — an egg never
pays chips. This is a hard design rule.

**Schedules** — NPCs carry a `schedule` keyed by world-cycle phase
(`dawn`/`midday`/`dusk`/`late`). They tween to their new spot when the phase
turns rather than teleporting.

---

## 5. Time and money

`docs/js/world-cycle.js` is the single clock. Two real hours are one in-game
day, split into four phases. `OverworldScene._tickWorldCycle()` runs every four
seconds and is the only thing that advances the world:

- mirrors `rpg.worldTime` for older saves and the HUD readout
- re-tints the screen when the phase turns (`PHASE_WASH`)
- walks NPCs to their scheduled positions
- announces the day and today's reservation requirement
- surfaces daily resort charges when a rollover posts
- warns when the room is evicted, and blocks the Room 24-118 door until the
  folio is settled

The RPG player therefore feels the same pressure as the terminal player: rent
is due whether or not the night went well.

---

## 6. Save format

`SAVE_VERSION` is **8** (`docs/js/core.js`). The `rpg` blob:

| Key | Meaning |
|-----|---------|
| `mapId`, `x`, `y` | position; new games start on `strip_sidewalk` |
| `archetype`, `playerSprite` | guest type and overworld sprite |
| `archetypeChosen` | `true` once the guest type was picked in the RPG; perks require it |
| `perkState` | `{ firstSpinBonusPaid }` for the Weekend Warrior perk |
| `hobEncores` | `{ day, count }` House of Blues encore tips paid this resort day |
| `flags` | dialogue and world flags |
| `quests` | `{ id: { stage, target } }`, `stage: "complete"` when done |
| `inventory` | story item ids |
| `dex` | `{ reef: [], slots: [], staff: [] }` |
| `eggs` | `{ eggId: { at } }` |
| `mapVisits` | `{ mapId: count }` |
| `options` | `{ muted, textSpeed, footsteps }` |
| `reputation` | `{ whales, staff, tourists }` |
| `worldTime` | mirror of the world-cycle clock, kept for v7 readers |

`migrateRpgState()` folds a v7 save forward: existing keys are never renamed,
the new buckets are added empty, and a v7 save keeps the map it was saved on
instead of being moved to the new arrival map. The pre-Phase-1 `rpgData` blob
is folded into `rpg.flags` and no longer written.

The Python CLI keeps its own save files and never reads `localStorage`. If a
browser save is handed to it, `mandalay_bay/saves.py` recognises the camelCase
shape and refuses it with a "browser saves are separate" error rather than
loading it.

---

## 7. Tests

| Check | Command |
|-------|---------|
| World data integrity | `node scripts/smoke-test-rpg.mjs` |
| Browser walk + e2e journey | `python3 scripts/smoke-test-web.py` |
| Screenshots for review | `python3 scripts/rpg-screenshot.py` |
| Python rules | `python3 -m pytest` |

`smoke-test-rpg.mjs` installs the authored world exactly the way `main.js` does
and then asserts referential integrity across roughly 2,200 checks: every map
compiles to a connected walkable region, every door lands somewhere you can
actually stand, every NPC is reachable in all four day phases, every
`dialogueId` / `encounter` / `giveItem` / `requiresQuestStage` resolves, every
egg flag is set by something in the world, and a v7 save migrates cleanly.

It also walks the other direction: every routable encounter must be *offered* by
an NPC or a dialogue branch. That rule is what catches the failure mode this
architecture invites — the terminal grows a screen, the RPG dutifully hosts it,
and nobody in the world ever hands it to the player. Only `stats` and
`staff_manifest` are exempt, because they are pages of the START menu.

`smoke-test-web.py` opens every terminal view, every RPG encounter, every menu
page, and then runs one continuous journey: boot a save slot, walk, get spotted
by a challenger, open the START menu, check into the hotel, reload, and confirm
position and chips came back.

---

## 8. Extending

| To add… | Do this |
|---------|---------|
| A room | Add a record to `scripts/_author_maps.py`, regenerate, add doors both ways, run the checker |
| An NPC | Add to the `NPCS` table in the same script plus a `*_greet` node (speaker = the NPC's name) in `scripts/_author_dialogue.py`, then run both scripts |
| A dialogue branch | Add it to `scripts/_author_dialogue.py` and regenerate; gates are `requiresFlag`, `unlessFlag`, `requiresQuestStage` with `elseNext` |
| A quest | Add to `js/data/quests.json`, derive its progress in `QuestManager.syncDerived()`, and offer it from a dialogue node with `startQuest` |
| An easter egg | Add to `js/data/easter_eggs.json` and set its flag from a dialogue choice or a zone trigger. Cosmetic only |
| A casino screen | Build it in `docs/js/ui/` as `buildXRenderers(ctx)`, add an entry to `HostedEncounters.js`, then give somebody in the world a line that opens it. Do not write it twice |
| A tile type | Add to `MapTiles.js`, draw it in `TextureFactory.js`, and decide whether it belongs in `COLLISION` |

### Controls

| Input | Action |
|-------|--------|
| WASD / arrows | Walk |
| Tap / click a tile | Walk there (touch-first, same handler) |
| Shift | Run (faster with the comped golf cart at Platinum+) |
| E / Enter / Space | Talk, advance dialogue |
| Esc / X | START menu |
| T | Trainer Card ("Change outfit" opens the wardrobe) |
| P | Rewards phone |
| ↑↑↓↓←→←→BA | Retro palette |
