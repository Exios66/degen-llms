# Player Guide

This guide documents every screen, menu, and dialog in **The Mandalay Bay** digital resort simulator.

## Navigation model

The casino uses a **hub-and-spoke** pattern: lobby → floor → activity.

```mermaid
flowchart TD
    library[Save Library] --> lobby[Main Lobby]
    lobby --> floors["Eight casino floors"]
    lobby --> amenities["Casino Floor: shopping, bars, dining, Velvet Ledger"]
    lobby --> cashier[Cashier]
    lobby --> bank[Private Offshore Account]
    lobby --> hotel["Exit to Hotel: front desk, room, pool"]
    lobby --> rewards[MGM Rewards]
    lobby --> guide[Casino Guide]
    lobby --> exit[Leave Casino]

    floors --> tableGames[Table Games]
    floors --> slots[Slot Machines]
    floors --> sports[Sports Book]
    tableGames --> blackjack[Blackjack]
    tableGames --> holdem[HoldEm]
    tableGames --> roulette[Roulette]
    tableGames --> craps[Craps]
    slots --> machinePick[Stake tier, then machine]
    sports --> bookMenu[Sports Book Menu]
```

- **CLI main lobby** is the root: it has no `0)` option; leave with **Leave Casino**
- **Web hub** has `0) Back`, which returns to the save library
- **Every other menu** has exactly one `0)` option to go back (some are labelled, e.g. `0) Leave table`, `0) Back to hotel lobby`)
- **Chip balance** is displayed on every major screen

## Main lobby (CLI)

```
════════════════════════
  The Mandalay Bay
════════════════════════
Welcome, Tester
Save slot 1: Ace
Play time: 00:00:00 · Casino time: 0m in the casino
Las Vegas: 16:11:25 PT
Day 1 · Dawn over the bay · 1h 59m until next day
Chips: $1,000
Private Offshore Account: $0 (off-floor)

Choose your adventure:
  1) Explore Table Games
  2) Explore Slot Machines
  3) Explore Lottery Counter
  4) Explore Sports Book
  5) Explore Trading Floor
  6) Explore Arcade Alley
  7) Explore Racing Pavilion
  8) Explore Equestrian Arena
  9) Casino Floor — shopping & bars
  10) Cashier
  11) Private Offshore Account
  12) Staff Manifest
  13) Player Stats
  14) Save Game
  15) Exit to Hotel
  16) MGM Rewards
  17) Explore Resort (RPG)
  18) Casino Guide
  19) Leave Casino
```

| Option | Action |
|--------|--------|
| 1–8 | Enter a casino floor and pick an activity |
| 9 | The Shoppes, bars, resort dining, The Velvet Ledger |
| 10 | Buy chips, cash out to the bank, view the ledger |
| 11 | Deposit, expenses, resort privileges |
| 12 | Rename dealers and venue staff |
| 13 | Visits, bets and net winnings per activity |
| 14 | Manual save to your slot |
| 15 | Hotel lobby: front desk, your room, pool complex |
| 16 | Member card, comps, VIP perks, notifications |
| 17 | Prints the pixel RPG link (browser saves are separate from CLI saves) |
| 18 | In-game rules and controls reference |
| 19 | Auto-save and exit (confirmation required) |

The day line comes from the real-time world cycle. After time away, the lobby first prints `While you were away: N resort day(s) rolled over.` and any overdue-charge notice. Progress **auto-saves** after each floor activity and when leaving.

### Low balance notice

If your balance drops below **$50**, a warning appears suggesting a Cashier visit.

## Hub (web terminal)

The browser hub uses the same floors with a slightly different list:

| # | Option |
|---|--------|
| 1–8 | Explore a casino floor |
| 9 | Cashier |
| 10 | Private Offshore Account |
| 11 | Staff Manifest |
| 12 | Player Stats |
| 13 | Save Game |
| 14 | Exit to Hotel |
| 15 | Pool Complex — Mandalay Beach |
| 16 | Casino Amenities |
| 17 | Strip Ride — Limo / Uber / Lyft (only once the limo is unlocked or you are away) |
| 17 / 18 | Explore Resort (RPG) |
| 18 / 19 | Casino Guide — rules & controls |
| 19 / 20 | Leave Casino |
| 0 | Back to the save library |

Numbers after 16 shift by one when the Strip Ride entry is showing.

**Keyboard (web):** `1`–`9` pick the matching numbered option, `0` or `Esc` go back, **P** opens the MGM Rewards phone, and blackjack takes `H`/`S`/`D`/`P`/`U`. Number keys are ignored while you type in a field, while an overlay or the phone is open, and on the title screen.

---

## Cabinet title scene (web)

The browser terminal opens on a **digital table-game cabinet** attract screen — felt oval, chrome bezel, LED marquee, and a “Press Start” prompt — in the same spirit as the pixel RPG loading intro. It advances automatically after a few seconds, or immediately on **Enter** / click / tap.

Skip it with `?skipIntro=1` (or `?skipTitle=1`). Deep links (`?guest=1`, `?slot=N`) also skip straight into play.

---

## Save library (entry screen)

Before the casino floor, you pick a save slot. The CLI lists one row per slot:

```
Save slots:
  1) Load Slot 1 — Tester ($1,000) · 00:00:00 played · 0m in the casino
  2) New save in Slot 2 (empty)
  3) New save in Slot 3 (empty)
  4) New save in Slot 4 (empty)
  5) New save in Slot 5 (empty)
  6) Delete a save
  0) Exit without playing
```

The web library has the five slots, then **6) Play without saving** (guest visit), **7) Delete a save**, **8) Casino Guide — rules & controls** and **9) Exit without playing**. Exiting shows a goodbye screen with `0) Back to the save library`.

Most recently played saves appear first. CLI and browser saves are separate. See [Save Slots](Save-Slots) for CLI usage (`--slot`, `--new-save`, `--list-saves`, `--no-save`).

---

## Welcome screen

Shown once on launch (skip with `--no-intro`):

- Casino name and tagline
- Your player name and starting chips
- Tip about the Casino Guide

Press **Enter** to enter the lobby.

---

## Table Games floor

Activities: Blackjack and Texas Hold'em (min 10 chips), Mandalay Roulette and Mandalay Craps (min 5 chips). See [Table Games](Table-Games) for Hold'em, roulette, and craps.

```
Table Games:
  1) Blackjack — Classic 21 with solo or full-table play. 3:2 blackjack, split, double, insurance. (min 10 chips)
  2) Texas Hold'em — No-limit Hold'em vs 4 AI opponents — full streets through showdown. (min 10 chips)
  3) Mandalay Roulette — European single-zero wheel — straights, colors, dozens, and even-money bets. (min 5 chips)
  4) Mandalay Craps — Dice table — Pass / Don't Pass, Field, props, and hardways. (min 5 chips)
  0) Back
```

### Blackjack table menu

```
Choose your table:
  1) Quick hand (solo, table minimums)
  2) Custom table setup
  0) Back
```

**Quick hand** — Solo vs dealer, $10–$100 bets (capped by balance), 6 decks, H17.

**Custom table setup** walks through:

| Step | Options |
|------|---------|
| Table mode | Solo vs dealer / Full table with AI players |
| Minimum bet | $1 – your balance |
| Maximum bet | min bet – your balance |
| Decks | 1–8 |
| Simulated players | 1–6 (table mode only) |
| Your seat | 1 to (bots + 1) |
| Dealer rule | H17 or S17 |

### At the blackjack table

| Prompt | Input |
|--------|-------|
| Place bet | Dollar amount; `q`/`quit`/`leave` to exit |
| Your turn | `h` hit, `s` stand, `d` double, `p` split, `u` surrender |
| Insurance | `y` / `n` |
| Another hand | `y` / `n` |

When you leave, chips sync to your casino wallet and a session net is shown.

---

## Slot Machines floor

```
Slot Machines:
  1) Mandalay Bay Slots — 37 three-reel and video cabinets, from penny slots to linked progressives. (min 1 chips)
  0) Back
```

### Machine selection

Choose a **stake tier** first, then a catalog — **Main floor** or **Strip destination exclusives** — then a machine. The **High Limit Salon** catalog appears once you hold 10,000+ chips or an offshore High Limit marker; salon play uses the High Limit stake tier.

| Stake tier | Slot range |
|------------|-------|
| Penny & Low Limit | $1 – $25 |
| Standard | $5 – $100 |
| High Limit | $25 – $500 |
| **401K Contribution** | **$542 – $6,500** |
| **High Roller / No Limit** | **$2,500 – bankroll (no cap)** |

The catalog has **37 machines**: 14 on the main floor, 3 in the High Limit Salon, and 20 Strip-destination cabinets (Luxor, Excalibur, Bellagio, Circa). The main floor:

| Machine | Base bet range | Notes |
|---------|-----------|-------|
| Mandalay Fortune | $5 – $50 | Classic three-reel |
| High Roller | $25 – $500 | High-limit room |
| **Megabucks** | $1 – $3 | Progressive, seed 1,000,000 |
| Wheel of Fortune | $1 – $25 | Bonus wheel theme |
| Blazin' 7s | $1 – $25 | Flaming sevens |
| Buffalo Gold | $1 – $50 | Stampede theme |
| Monte Carlo | $1 – $5 | Linked progressive (Mandalay pool, seed 250,000) |
| Super Spin | $1 – $5 | Linked progressive (Mandalay pool) |
| Triple Red Hot 7s | $1 – $25 | Red-hot triple 7s |
| Double Jackpot | $1 – $25 | Two-tier jackpots |
| Spooky Link | $1 – $25 | Mo Mummy / Yo Yeti theme |
| Wizard of Oz | $1 – $25 | Hold & Spin theme |
| Emerald Guardian | $1 – $25 | Dragon guardian theme |
| Tiger and Dragon | $1 – $50 | Super bonus theme |

Progressive jackpots grow with every spin and persist in your save. **Max bet is required** to qualify for a progressive jackpot. Salon and destination machines, their progressives, and the paytables are in [Slot Machines](Slot-Machines).

If your balance is below a machine's minimum, you cannot play that machine.

### Spin loop

```
Chips: $950
Spin amount (5-50, 0 to leave) [5]: 25

  [ 🍒 | 7 | 🍋 ]

No win this spin.
Spin again? (Y/n):
```

| Input | Result |
|-------|--------|
| Bet amount | Spin the reels |
| `0` | Leave the machine |
| `n` at "Spin again?" | End session |

---

## Lottery Counter

Pick 3, Pick 4, Mega draws and tickets you scratch. Quick pick or choose your own numbers; the odds are on the back of every ticket. See [Lottery Counter](Lottery-Counter).

---

## Sports Book floor

Two tabs: **Sports** (moneyline, spread, totals, props, futures, parlays) and **Predictions** (binary contracts). Boards page through stored scenario DBs. See [Sports Book](Sports-Book-and-Prediction-Markets).

After picking a stake tier (CLI):

```
Sports Book:
  1) Sports board (10 events, 0 ticket(s))
  2) Prediction markets (0 open)
  3) Settle all open positions
  4) Next scenario slate (cursor 10/337)
  0) Back
```

The **Sports board** prints the slate and offers `1) Place a wager` and `2) Build parlay (2–4 legs)`:

```
--- Today's Board ---
Stored scenarios · cursor 10 · 337 in book
  1) [NFL] Bills @ Chiefs
     ML: Buffalo Bills +110 | Kansas City Chiefs -130
     Spread: Kansas City Chiefs -1.5 (-110) | Buffalo Bills +1.5 (-110)
     Total: O/U 43.0 (-110)
  ...
```

### Placing a wager

1. **Event number** — pick from the board
2. **Bet type** — Moneyline, Spread, Total, Prop, Outright, or Futures (gated by event)
3. **Pick** — Team, side, or field member
4. **Wager amount** — min $10 up to your balance

Chips are debited immediately when the ticket is placed.

### Settling bets

Select **Settle all open positions** to simulate final scores and resolve all pending tickets. Wins credit your wallet; losses are already debited.

### Next scenario slate

Moves the board cursor to the next slate of stored scenarios. (At the web salon sports desk the 6-scenario whale card is the only slate, so the option is hidden there.)

---

## Trading Floor

Watch the market live, buy calls and puts or go long and short with futures, and close when you like or let them expire. See [Trading Floor](Trading-Floor).

---

## Arcade Alley

Four cabinets — Strip Cross, Neon Invaders, High-Roller Breakout, and Showgirl Beat. The web terminal opens each as a **CRT overlay**; the CLI plays text-mode versions with move prompts. Earn tickets and redeem small perks. See [Arcade Alley](Arcade-Alley).

---

## Racing Pavilion & Equestrian Arena

Thoroughbred win/place/show wagering (min 5 chips) and equestrian dressage / show jumping (min 5 chips). See [Racing and Equestrian](Racing-and-Equestrian).

---

## Cashier

```
Chip window:
  1) Buy chips ($500 bundle)
  2) Buy custom amount
  3) Cash out chips to bank
  4) View floor transaction ledger
  0) Back
```

| Option | Behavior |
|--------|----------|
| $500 bundle | Instant $500 buy-in |
| Custom amount | $50 – $1,000,000 |
| Cash out | $1 – current balance (disabled at $0) |
| Ledger | Last 20 transactions with timestamps |

---

## Player Stats

Displays:

- Player name and current balance
- Session net (gambling only, excludes buy-ins)
- Per-activity: visits, total bets, net winnings

---

## Casino Guide

In-game help. The CLI guide (lobby option 18) has 20 topics plus **View all**: overview & navigation, blackjack, Hold'em, roulette, craps, slots, lottery, sports book & prediction markets, trading floor, arcade, horse racing, equestrian, hotel & resort days, pool complex, dining, The Velvet Ledger, MGM Rewards & comps, the offshore account, chip economy, and save slots.

The web terminal has its own **Casino Guide — rules & controls** (on the hub and the save library, or `?guest=1&view=casino-guide`): 11 collapsible sections — getting around; saves & guest visits; stake tiers & the chip economy; table games; slot machines; lottery counter; sports book; trading floor; arcade alley; racing pavilion & equestrian arena; the resort.

---

## Mandalay Bay Hotel Experience

Exit the casino floor to the **hotel lobby** (CLI: lobby option 15; web: hub menu or RPG HUD link; deep link: `?view=hotel-lobby`).

### Hotel flow

1. **MGM Rewards (P)** → Reservation — locate your tower and floor
2. **Front desk** — confirm at the desk on the days that require it; your key activates the moment the day's requirement is met, from either the phone or the desk; **Resort dining** opens the restaurant overlay
3. **Hallway mini-game** — three beats of directional choices (wrong turns are comedic; food coma from dining forces one miss)
4. **Gentleman's Club — The Velvet Ledger** — door: Gold+, suite key, or club phone line (calling the club line from your room has no tier gate)
5. **Your room** — TV, minibar, phone, decisions, unlockable Vegas vignettes; room phone limo / Rewards Connect Uber unlock **Strip Ride** (web only)

### Resort dining

From the front desk or **Casino Floor → Resort dining**, open Aureole, Border Grill, or Stripsteak. Order courses with pacing (pace / clean plate / chase shots). Drinks raise encounter odds — strangers, celebrities, satirical escort gags, and staff drop-ins. See [Resort Dining](Resort-Dining).

### Strip Ride (web terminal)

From the room phone (**Call limo / private driver**) or Rewards Phone **Connect → Call Uber / Lyft**, dispatch a chip-fare ride to Luxor, Excalibur, Bellagio, or Circa. Away floors restyle menus per property and add five exclusive slots each. See [Strip Ride](Strip-Ride).

### In-room amenities

| Amenity | Highlights |
|---------|------------|
| TV | Shark Reef (ch. 47), wave pool cam, ULTRA Arena boxing, House of Blues (Gold+) |
| Minibar | Sensor-enabled charges; concierge suggests items |
| Phone | Concierge, bookie, Foundation Room (Noir+ penthouse), Gentleman's Club / Velvet Ledger line, spa, Delano, **limo / private driver** (Strip Ride, web) |
| Gentleman's Club | Hotel lobby / casino amenities — make-it-rain tip storms (with tip-back odds), stocked bar, encounters, Tip Cascade / Bottle Memory / Felt Flip minigames, ledger eggs |
| Suite balcony POV | Fullscreen Strip vista smoke break from a Panorama Suite or Chairman Penthouse (the CLI has a text version) |
| Decisions | Balcony, sky bridge to Mandalay Place, suite/penthouse perks, wake-up roulette |

**18 unlockable room events** chain across pool visits, shopping (LUSH bath bomb), tier status, and bad decisions. Locked events show cryptic hints in the event log.

### World day/night cycle

**2 hours real time = 1 resort day.** The hub and hotel lobby show the current phase and time until the next day.

Each new day:
- **Daily charges** post automatically (room rate + resort fee + parking — higher for suites/penthouse)
- **Reservation requirement rotates:** phone only → desk only → phone + desk → net-positive whale check-in
- **Insufficient chips** locks room access until you settle overdue charges at the front desk or win on the casino floor

Platinum+ tiers reduce resort fees; Chairman tier waives them narratively.

### Stay lifecycle (Front Desk)

- **Review folio** — minibar + room service + Mandalay Place deliveries
- **Late checkout** — comp if net-positive, else $75
- **Express checkout** — Pearl+ skips the line; Chairman waives the folio narratively
- **Standard checkout** — decrements nights; at 0 nights Carmen offers extend-stay

### Resort completion tracker

The hotel lobby and room show a completion line: room vignettes, pool vignettes, TV channels sampled, guest book signed. Your first visit to the room signs the guest book automatically.

## The pixel RPG

Open `/rpg/index.html`, pick a guest type, and set your skin tone, hair, and
outfit — the preview is the sprite you'll actually walk around as. You can
restyle skin, hair, and outfit later from the Trainer Card's wardrobe; the guest
type is fixed at check-in. You arrive on Las Vegas Blvd and walk in through the
gold doors. Everything below runs on the same browser save slot, wallet, and
rules as the web terminal — the RPG mounts the terminal's own screens rather
than reimplementing them. (CLI saves are separate.)

| Guest type | Perk |
|------------|------|
| Weekend Warrior | +10% on your first winning slot spin (once per save) |
| High Roller | The High Limit Salon opens at 5,000 chips instead of 10,000 |
| Convention Goer | +10% bonus chips on cashier buy-ins of new money (not chips recycled from the bank) |
| Local | The back-hall shortcut into the staff corridor |

### Controls

| Input | Action |
|-------|--------|
| WASD / arrows | Walk |
| Tap / click a tile | Walk there — the whole game is playable on a phone |
| Shift | Run — faster once a host comps you the golf cart at Platinum |
| E / Enter / Space | Talk to whoever you are facing, advance dialogue |
| Esc / X | START menu |
| T | Trainer Card and wardrobe |
| P | MGM Rewards phone |

On a phone the game fills the screen and a thumb pad appears in the bottom
corners: a d-pad on the left, **B** to run, **A** to talk, and **☰** for the
START menu. You can ignore the pad entirely and just tap — tap a tile to walk
there, tap somebody to walk over and talk to them, and tap anywhere on the
screen to advance dialogue. The pad gets out of the way whenever a conversation
or a panel is on screen.

Gold walkways are the resort's wayfinding: follow them and they connect the
entrance, the pits, the aisles, and every door. Dark trim marks where one floor
ends and the next begins, and floating signs name the zone you're standing in.

### Getting around

Thirty-three rooms across the Strip, Arrival, Casino, Retail, Bars, Hotel, Pool,
Attractions, and back-of-house wings. Doors sit on the outer walkable ring of each
room — walk onto one and you warp, with a placard naming where you landed.

| Wing | What's there |
|------|--------------|
| Strip | Las Vegas Blvd outside Mandalay Bay, Luxor, and Excalibur; the Luxor Atrium; the Excalibur Courtyard |
| Arrival | The valet garage (Strip Drive cabinet + exits east/south), registration lobby (Chip Chandler starts you off) |
| Casino | Two casino floors, the race & sports book, High Limit Salon, Foundation Room |
| Retail | The Shoppes at Mandalay Place, the sky bridge, the convention center |
| Bars | Betty's Bar and the Skyfall Lounge |
| Hotel | Tower elevators, guest corridor, your room, the Delano wing, the bathhouse, Gentleman's Club — The Velvet Ledger |
| Pool | Mandalay Beach wave pool, cabana row, the beach club, the moonlight rave |
| Attractions | Shark Reef tunnel and exhibit, House of Blues (+ green room), ULTRA Arena |
| Back of house | The staff corridor, if you can find the way in |

Three doors are gated: the High Limit Salon checks chips (10,000, or 5,000 for a
High Roller, or an offshore High Limit marker) at the rope, the Foundation Room
wants Noir standing, and the Gentleman's Club
(Velvet Ledger off the hotel tower) wants Gold+, a suite key, or the club
phone line. Your own room door stops working if the folio goes unpaid.

### The START menu

Trainer Card (with **Change outfit**), Quests, Dex, Bag, Secrets, Rewards Phone,
Off-Strip Bank, Player Stats, Staff Manifest, Guest Book, Resort Completion,
Options, Save Game, and Exit to Terminal (which asks first: stay or leave). The Quests page lists what you have accepted *and* what you have
not, with the name of the person who hands each one out.

### Trainers

Some staff will spot you from across the room, walk over, and put you on the
spot — fourteen of them, including Slot Tech Tessa, Bookie Blake, Spinster Sal,
Stickman Stan, Lifeguard Lou, the Moonlight DJ, Busker Bo, Housekeeper Hana,
Valet Vic, Jester Jess, Whale Warren, and the salon dealer. Each one challenges
you once.

### Collections

- **Dex** — five Shark Reef species, all thirty-seven slot machines, and every
  dealer and staff member you meet.
- **Bag** — quest rewards, mall purchases, and whatever the minibar sensors
  caught you taking.
- **Secrets** — twenty-two easter eggs. All cosmetic; none of them pay chips.

### The clock

Two real hours are one resort day, in four phases (Dawn 05:00–11:00, Midday
11:00–17:00, Neon dusk 17:00–23:00, 2 AM clarity 23:00–05:00). When the day turns, resort
charges post to your wallet, the reservation requirement rotates, and if you
cannot cover the bill your key stops working until you settle at the desk or
win it back on the floor. The HUD shows the day, the time, and the phase.

---

## Global shortcuts & tips

| Context | Shortcut |
|---------|----------|
| Sub-menus | `0` — go back (web: also `Esc`) |
| Blackjack bet | `q`, `quit`, `leave` — leave table |
| Yes/no prompts | Enter = default; `y`/`n` |
| Interrupt | `Ctrl+C` — exit with balance shown |

## Keyboard efficiency

All menus accept numeric choices. Defaults are shown in `[brackets]` — press Enter to accept.
