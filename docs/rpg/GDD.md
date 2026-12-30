# The Resort Walk: Design Document

This document describes the resort walk as it is built today: what it is for, how it looks, how the world is stored, and how to add to it. It is written for anyone who wants to read or extend the code.

If you only want to play, start with [The Resort Walk](../resort-walk.md).

**Play:** <https://exios66.github.io/degen-llms/rpg/>

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named._

![Mandalay Beach seen from the walking camera, with water, palms, loungers and guests](../assets/screenshots/walk-beach.jpg)

## 1. The idea

The Mandalay Bay is one resort with three front doors:

| Door | What it is |
|------|------------|
| **The casino** | An illustrated lobby in the browser, with every game and service |
| **The resort walk** | The same resort as 33 rooms you walk through in 3D |
| **The Python CLI** | The same resort as text in a terminal, with its own saves |

The walk makes the resort a place. Distances matter, staff have names and habits, and the clock charges you rent whether or not you are winning.

Four rules guide it.

1. **Every game is built once.** The walk opens the casino's own screens. It never has its own copy of a rule or a table.
2. **The room is the menu.** A service is offered by a person or a thing you can see. Nothing important lives only in a list.
3. **You always know where to go.** A followed quest names the next room and lights the door. Each room has one landmark and a clear path.
4. **Secrets pay in jokes.** Finding a secret never pays chips. Quests do pay chips, and those are recorded as comps from the house.

## 2. The world

Each room is a grid of 30 by 30 tiles. One tile is about one metre. The outer ring is always wall, and doorways are always open.

| Wing | Rooms (map id) |
|------|----------------|
| Strip | `strip_sidewalk`, `strip_luxor`, `strip_excalibur`, `luxor_atrium`, `excalibur_courtyard` |
| Arrival | `valet_garage`, `registration_lobby` |
| Casino | `main_resort` (the Main Casino Floor), `casino_floor_south`, `race_sports_book`, `high_limit_salon`, `foundation_room` |
| Retail | `mandalay_place`, `sky_bridge`, `convention_center` |
| Bars | `betty_bar`, `skyfall_lounge` |
| Hotel | `hotel_tower`, `guest_corridor`, `guest_room`, `delano_wing`, `spa`, `gentlemans_club` (the Velvet Ledger) |
| Pool | `mandalay_beach`, `cabana_row`, `beach_club`, `rave_stage` |
| Attractions | `reef_tunnel`, `shark_reef`, `house_of_blues`, `hob_green_room`, `ultra_arena` |
| Back of house | `staff_corridor` |

New games start on `strip_sidewalk`. A save that names a room the game no longer has opens on `main_resort`.

### Two records per room

A room is described twice, on purpose.

**The plan** says where the floor and the doors are. It lives in `docs/rpg/js/data/maps/<id>.json` and is written by `scripts/_author_maps.py`.

```json
{
  "id": "betty_bar",
  "label": "Betty's Bar",
  "wing": "Bars",
  "bgm": "lobby",
  "spawn": { "x": 15, "y": 26 },
  "base": "WALL",
  "rects": [{ "tile": "CARPET", "x": 5, "y": 4, "w": 20, "h": 24 }],
  "doors": [{ "x": 15, "y": 27, "to": "main_resort", "toX": 5, "toY": 23,
              "message": "Back onto the carpet." }]
}
```

**The dressing** says what the room looks like and what can be used. It lives in `docs/rpg/js/world3d/rooms/` and is written by hand.

```js
const betty_bar = {
  theme: { base: "wood", wallHeight: 3.7, cove: 0xff4f9a, floors: { CARPET: "parquet" } },
  npcs: { barkeep_betty: { x: 15, y: 5, direction: "down" } },
  props: [
    { p: "rollBar", v: { cake: true }, at: [15, 6.5], solid: [11, 0.9],
      use: { prompt: "Order a drink", encounter: "bar_betty" } },
  ],
  crowd: [/* guests who sit, stand or stroll */],
  signs: [/* lettering in the room */],
};
```

`MapLoader` reads both and works out which tiles are blocked. A tile is blocked when furniture covers more than about a third of it, so what you see is what you bump into.

### Doors

A door can ask for something before it opens:

| Field | Meaning |
|-------|---------|
| `requiresFlag` | Something you have heard or done, such as the rumor about the north wall |
| `requiresChips` | A chip balance |
| `requiresRoomKey` | A room key that works today |
| `venueGate` | A rule shared with the casino, kept in `docs/js/venues.js` |

The shared rules are:

| Gate | Opens with |
|------|------------|
| `high_limit_salon` | 10,000 chips, or 5,000 for a High Roller, or an offshore High Limit marker. A salon stake is then chosen at the rope |
| `foundation_room` | Noir status, plus one of: host rapport of 15, a few drinks, a call to the room from your suite phone, a suite or penthouse, or a VIP host retainer |
| `gentlemans_club` | Gold status, a suite or penthouse key, a call to the club from your room phone, or an earlier visit |

`RoomGraph.js` holds each room's place on the resort map and finds routes between rooms. The resort map, the quest guide and fast travel all use it. Fast travel goes only to rooms you have visited and runs the same door checks.

## 3. The camera

The camera looks north, a little like a dollhouse with the front wall removed.

| | Indoors | Outdoors |
|---|---------|----------|
| Pitch | 50 degrees | 42 degrees |
| Distance | 15.5 | 17 |
| Field of view | 34 degrees | 38 degrees |

Those are the starting values. A room can set its own in `theme.cam`: the boulevards and the beach look lower and wider, so the skyline is in the picture.

- It follows the player smoothly and stops at the edges, so a room always fills the frame.
- At least 8.5 tiles fit across any screen, including a phone held upright.
- The mouse wheel zooms in and out.
- It leans a little toward where you are heading, and sways slightly while you stand. Reduced motion turns both off.
- A wall or prop that comes between the camera and the player is cut away around them.

Because the view never turns, the **north wall is the stage**. Landmarks, signs and backdrops belong there. South walls are kept to a low edge.

## 4. The art kit

Everything you see is built in code when a room loads. The engine is three.js, stored in the repository at `docs/vendor/three.bundle.js`, so the game asks no other site for it.

| Part | File | What it does |
|------|------|--------------|
| Kit | `docs/js/gfx/kit.js` | Palette, prop builder, shared materials, sign lettering, light halos, light shafts |
| Props | `docs/js/gfx/props/` | About 500 named props in families: core, casino, hotel, nightlife, pool, attractions, strip |
| Surfaces | `docs/js/gfx/surfaces.js` | Carpets, marble, sand, walls and water |
| Air | `docs/js/gfx/air.js` | What drifts in a room: dust, petals, embers, bubbles, mist and more |
| People | `docs/js/gfx/people.js`, `figure-*.js` | A jointed figure with 30 outfits, 18 hairstyles, 18 hats, poses and things to carry, drawn as one mesh |
| Cast | `docs/js/gfx/cast.js` | Who wears what: one look for each named character |
| Portraits | `docs/js/gfx/portrait.js` | The face beside a conversation, painted from the same look |
| Stage | `docs/js/gfx/stage.js` | Renderer, light, bloom, color grade, quality levels |
| Picture | `docs/js/gfx/post.js` | Floor reflections, contact shadows, haze, lens blur and the pixel look |
| Room builder | `docs/rpg/js/world3d/RoomBuilder.js` | Turns the two room records into a lit scene |
| Themes | `docs/rpg/js/world3d/themes.js` | Light and finish presets: casino, marble, wood, hotel, club, reef, spa, service, strip, pool, night |

**Look.** Simple, rounded shapes with soft edges. Warm brass light against plum shadows, with lagoon blue for water and glass. Outdoor rooms sit under a sunset sky. Signs and screens glow.

**Size.** One unit is one tile. A guest is about 1.75 units tall and an inner wall 3.1.

**Repeats are cheap.** Props of the same kind and variant are drawn together. Any variation comes from fixed noise, so a room looks the same on every visit.

The same rooms feed the casino. The title screen shows the Strip live, and the pictures on the lobby cards are taken from these rooms by `scripts/capture-venue-art.cjs`.

## 5. People

There are 78 records in `docs/rpg/js/data/npcs.json`. Most are people. A few are things that talk like people, such as the photo kiosk and the golden statue.

- **Conversations** are a graph of 325 nodes in `dialogues.json`. A node has a speaker, text, and either a next node or replies. A reply can open a game, set a flag, start a quest, give an item, or change how whales, staff and tourists see you.
- **Challengers.** Fourteen people have a `sight` direction and range. Walk into view and they come over, once each.
- **Schedules.** Six people stand somewhere else for part of the day. They walk there when the hour changes.
- **Dealers.** The person at a pit is the dealer on shift, with the name you gave them in the staff directory.
- **Crowds.** Background guests are placed in each room's dressing. They do not block, talk or save.

![A conversation, with the speaker's portrait on the left and replies on the right](../assets/screenshots/walk-dialogue.jpg)

## 6. Your guest

The creator offers skin tones, hair colors, outfits and four guest types. The type is fixed once chosen, so perks cannot be swapped to suit the moment. Clothes, hair and skin can be changed later.

| Type | Perk |
|------|------|
| Weekend Warrior | 10% extra on the first winning slot spin, once per save |
| High Roller | High Limit Salon at 5,000 chips |
| Convention Goer | 10% bonus chips on buy-ins of new money. Cashing out and buying back earns nothing |
| Local | The back-hall shortcut into the staff corridor |

The rules are in `docs/js/archetype-perks.js`, shared with the casino. They apply only to a guest type that was chosen in the walk.

## 7. Quests, collections and secrets

**Quests** are in `quests.json`. There are two kinds.

- **Story quests** have ordered steps. Each step names a room, sometimes a person, and the condition that completes it.
- **Counting quests** have a target number.

Progress is read from the save each time, never added up separately. `QuestManager.syncDerived()` looks at reef photos, drinks ordered, machines played, purchases and so on. So a quest cannot disagree with the game, and work done before a quest is accepted still counts.

| Quest | From | Goal | Chips |
|-------|------|------|-------|
| First night in town | Starts by itself | 6 steps | 500 |
| South Strip stroll | Doorman Dante | 3 steps | 600 |
| Green room | HOB Bouncer | 3 steps | 800 |
| Past the velvet rope | High Limit Host | 3 steps | 2,500 |
| First hand at the pit | Starts by itself | 1 hand | 100 |
| Shark Reef photographer | Reef Docent | 5 species | 500 |
| Mandalay bar crawl | Barkeep Betty | 3 bars | 400 |
| Meet the dealers | Chip Chandler | 8 dealers | 750 |
| Jackpot hunt | Spinster Sal | 8 machines | 600 |
| Suite stories | Clerk Carmen | 5 room stories | 500 |
| Eleven acres | Lifeguard Lou | 4 pool stories | 500 |
| Sky bridge haul | Shop Clerk | 6 purchases | 600 |
| The bay remembers | Janitor Joe | 10 secrets | 1,500 |
| See it all | Golden Statue | 100% | 5,000 |

**Collections** cover reef species, slot machines played, and staff and dealers met.

**The bag** holds story items, shop purchases and minibar tabs. Some story items can be worn.

**Secrets** are in `easter_eggs.json`. There are 22, found through conversations, places and one very old button code. Each has a hint in the menu.

## 8. Games inside the walk

`EncounterBridge.js` takes an encounter id, such as `craps`, and opens a panel.

```mermaid
flowchart LR
  WALK["A person or prop"] --> BRIDGE["EncounterBridge"]
  BRIDGE --> HOST["TerminalHostOverlay"]
  BRIDGE --> OWN["Rhythm stage, Strip Drive"]
  HOST --> UI["docs/js/ui: the casino's screens"]
  UI --> RULES["docs/js: rules, odds, wallet"]
  APP["app.js: the casino"] --> UI
```

`HostedEncounters.js` lists every shared screen and whether to ask for a stake first. `TerminalHostOverlay.js` builds the same context the casino's `app.js` does, then mounts the screen. Dining, bars and the pool have panels of their own that both halves share.

Two games exist only in the walk:

| Game | Where | Rules |
|------|-------|-------|
| **House of Blues** | The stage | Three lanes, three songs, three levels, timed against the audio clock. A finished set pays a 30 chip tip, three times a resort day. No stake |
| **Strip Drive** | The limo on the sidewalk, or the machine in the valet garage | Five landmarks against the clock. 4 chips a landmark plus small extras, 30 at most. The fifth dent ends the ride and loses the extras. Three paid fares a resort day |

The limo to other resorts is available only in the casino.

## 9. Time

`docs/js/world-cycle.js` is the only clock. Two real hours are one resort day with four parts: Dawn, Midday, Neon dusk and Late night. While you walk, the scene checks the clock every few seconds and then:

- shows the day, the time and the part of the day
- moves the light, the sky and the city to that part of the day, outdoors and behind every window (`RoomLight` in `themes.js`)
- lets the guests of the last hours leave by the nearest door and those of the new ones come in (`when` in a room's `crowd`)
- sends staff to their next position
- tells you how the hotel is taking reservations today
- posts room charges when the day turns
- locks your room if the bill is unpaid

## 10. Sound

`docs/js/sound.js` makes every sound with Web Audio. Nothing is downloaded. Each of the 33 rooms has an ambience no other room shares, listed in `docs/js/ambience.js`, and a small lounge band plays over it. Crowds are made of voices, casinos of slot machines, and only places on the water have waves. One-off sounds come from the side they belong to: gulls at the beach, drips in the spa, a far jackpot on the casino floor. A place is sealed: its sounds and echoes go through one fader that shuts within a second of leaving. A game or screen opened in a room covers the room's sound and gives it back when it closes. Footsteps change with the floor. Music, effects and ambience have separate volumes.

## 11. Controls

| Input | Action |
|-------|--------|
| Arrows, WASD | Walk |
| Shift | Run. A comped golf cart at Platinum makes it faster |
| Click or tap | Walk there, or walk up to a person or thing and use it |
| E, Enter, Space | Talk, use, continue |
| M / T / P | Resort map / guest card / phone |
| Esc or X | Your visit (the menu) |
| C | Photo mode |
| Mouse wheel | Zoom |
| Controller | Stick or d-pad walks, A acts, B or Start opens the menu, Y the map, X the phone, shoulder or trigger runs |
| Touch buttons | Four arrows on the left; menu, Run and Talk on the right |

## 12. Accessibility

- Everything in the walk can be done with the keyboard, with touch, or by clicking.
- Names, doors and prompts are real text over the picture, so they stay sharp and scale with **Larger text**.
- An open panel keeps keyboard and screen reader focus. The room behind it is switched off until the panel closes.
- **Reduce motion** follows the system setting or can be set by hand. It turns off camera shake, sway and animated labels.
- Conversation speed has three settings, and a key press completes the line at once.
- Without WebGL, `FlatView.js` draws a flat map with the same people, doors and controls.

The 3D picture itself cannot be read by a screen reader. A player who relies on one will have a better time in the casino, where every game is laid out as text and buttons.

## 13. Performance

`stage.js` picks a level when the walk starts and drops down one if frames stay slow. A player can choose a level in Options, and `?quality=` in the address overrides both.

| Level | Pixel density | Shadow map | Bloom | Contact shadows | Floor reflections | Lights | Crowd |
|-------|---------------|------------|-------|-----------------|-------------------|--------|-------|
| Low | At most 0.75x | None | Off | Off | Off | 3 | 35% |
| Medium | At most 1x | 1024 | On | On | Off | 5 | 70% |
| High | At most 1.5x | 2048 | On | On | Half size | 8 | Full |
| Ultra | At most 2x | 4096 | On | Finer | Three-quarter size | 10 | Full |

Automatic starts phones, tablets and integrated graphics on Medium, other graphics cards on High, and software rendering on Low.

At Medium, a room as seen from its door should stay under 550,000 triangles and 280 draw calls, not counting shadows, which Medium redraws every second frame. The heaviest today are the rave stage by triangles and the Mandalay boulevard by draw calls. The [room dressing guide](https://github.com/Exios66/degen-llms/blob/main/dev-notes/design/room-dressing-guide.md) explains how.

## 14. Saves

The walk writes one `rpg` object into the same browser save slot the casino uses. The main keys:

| Key | Holds |
|-----|-------|
| `mapId`, `x`, `y` | Where you are |
| `archetype`, `archetypeChosen`, `appearance`, `equipped` | Your guest, and what they wear |
| `quests`, `trackedQuest` | Quest progress and the one you follow |
| `flags`, `eggs`, `dex`, `inventory`, `mapVisits` | What you have heard, found, met, carried and visited |
| `reputation` | How whales, staff and tourists see you |
| `perkState`, `hobEncores` | Perks used, and sets paid today |
| `options` | Conversation speed and footsteps |

The save version is 8, set in `docs/js/core.js`. Older saves are brought forward when they load. The Python CLI has separate save files and refuses a browser save with a clear message. See [Save Slots](../saves.md).

## 15. Where the code is

| Concern | File, under `docs/rpg/js/` |
|---------|------|
| Start-up, choosing the 3D or flat view | `main.js` |
| Title and save library | `scenes/TitleScreen.js` |
| Walking, doors, talking, the clock | `scenes/GameScenes.js` |
| Renderer, camera, people on screen | `world3d/View3D.js` |
| Flat map view | `world3d/FlatView.js` |
| Names, doors and prompts | `world3d/WorldLabels.js` |
| Room records and collisions | `systems/MapLoader.js`, `systems/MapData.js`, `world3d/dressing.js` |
| Conversations | `systems/DialogueManager.js` |
| Menu, map, HUD, touch buttons | `systems/MenuOverlay.js`, `systems/WorldMap.js`, `systems/WalkHud.js`, `systems/TouchControls.js` |
| Tap to walk | `systems/Pathfinder.js` |
| Saves | `systems/SaveAdapter.js` |

The scene that runs the game does not know how it is drawn. It passes positions to a view, and both views answer to the same calls.

## 16. Adding a room

1. **Plan it.** Add a record to `scripts/_author_maps.py` with a floor, a spawn point and at least one door. Put a matching door in the room next to it. Give the room a wing in `WINGS`.
2. **Write the data.** Run `python3 scripts/_author_maps.py`. Do not edit the JSON it makes.
3. **Place it on the map.** Add its position to `PLAN` in `docs/rpg/js/systems/RoomGraph.js`.
4. **Dress it.** Add a record to the right file in `docs/rpg/js/world3d/rooms/`. Aim for one landmark on the north wall, 15 to 60 props, 4 to 12 things to use, a few guests, and a clear path from door to door.
5. **Put someone in it.** Every room needs at least one person.
6. **Check it.**

```bash
node scripts/check-rooms.mjs your_room
node scripts/smoke-test-rpg.mjs
```

The first command checks that every door, person and prop can be reached on foot. The second checks the whole world for broken links.

## 17. Adding a person

1. Add a record to `NPCS` in `scripts/_author_maps.py`: an id, a name, a tile, a direction and a greeting id.
2. Write the greeting in `scripts/_author_dialogue.py`, with the person's name as the speaker.
3. Run both scripts.
4. Give them a look in `docs/js/gfx/cast.js`.
5. If the furniture calls for it, move them in the room's `npcs` entry.
6. Run the two checks above.

## 18. Adding other things

| To add | Do this |
|--------|---------|
| A prop | Call `defineProp` in a file under `docs/js/gfx/props/`, then name it in a room |
| Something to use | Give a prop a `use`: a prompt, and then an encounter, a conversation or a line to say |
| A quest | Add it to `quests.json`, read its progress in `QuestManager.syncDerived()`, and offer it from a conversation with `startQuest` |
| A secret | Add it to `easter_eggs.json` and set its flag from a conversation or a place. It must not pay chips |
| A casino screen | Build it in `docs/js/ui/`, list it in `HostedEncounters.js`, and give someone a line that opens it. See [Adding Activities](../adding-activities.md) |

## 19. Tests

| Check | Command |
|-------|---------|
| Every room can be walked | `node scripts/check-rooms.mjs` |
| World data, quests, saves and routing | `node scripts/smoke-test-rpg.mjs` |
| The walk in a real browser | `python3 scripts/test-rpg-browser-regressions.py` (add `--webgl` for the 3D view) |
| A full visit across both halves | `python3 scripts/smoke-test-web.py` |

See [Testing](../testing.md).
