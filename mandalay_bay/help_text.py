"""In-game and documentation help content for The Mandalay Bay."""

from __future__ import annotations


from mandalay_bay.activities.registry import FLOOR_ORDER

# One line per casino floor for the overview (lobby options 1..len(FLOOR_ORDER)).
FLOOR_BLURBS = {
    "Table Games": "Blackjack, Texas Hold'em, Roulette, Craps",
    "Slot Machines": "37 cabinets — Megabucks, Wheel of Fortune, the High Limit Salon",
    "Lottery Counter": "Pick 3/4, Mega draws, scratch tickets",
    "Sports Book": "Stored scenario board, parlays/futures, prediction markets",
    "Trading Floor": "Futures & call/put options (NYSE, commodities, crypto)",
    "Arcade Alley": "Four cabinets, played turn by turn for tickets and prizes",
    "Racing Pavilion": "Thoroughbred win, place, show and exotics",
    "Equestrian Arena": "Dressage competition & Show Jumping",
}

# Lobby entries after the floors, in menu order. hub.run_hub builds its menu
# from this tuple, so the overview numbering cannot drift from the real lobby.
LOBBY_EXTRAS: tuple[tuple[str, str], ...] = (
    ("Casino Floor — shopping & bars", "Shoppes, bars, resort dining, The Velvet Ledger"),
    ("Cashier", "Buy chips, cash out to the bank, view the ledger"),
    ("Private Offshore Account", "Deposit, expenses, resort privileges"),
    ("Staff Manifest", "Rename dealers and venue staff"),
    ("Player Stats", "Visits, bets, net winnings per activity"),
    ("Save Game", "Write progress to your save slot"),
    ("Exit to Hotel", "Front desk, your room, pool complex"),
    ("MGM Rewards", "Member card, comps, VIP perks, notifications"),
    ("Explore Resort (RPG)", "Link to the pixel RPG in your browser"),
    ("Casino Guide", "Rules and controls reference"),
    ("Leave Casino", "Auto-saves and exits"),
)


def lobby_labels() -> list[str]:
    return [f"Explore {floor}" for floor in FLOOR_ORDER] + [label for label, _ in LOBBY_EXTRAS]


def _lobby_lines() -> str:
    rows = [(floor, FLOOR_BLURBS.get(floor, "")) for floor in FLOOR_ORDER]
    rows += [(label.split(" — ")[0], blurb) for label, blurb in LOBBY_EXTRAS]
    return "\n".join(f"{i:>3}) {name:<25} — {blurb}" for i, (name, blurb) in enumerate(rows, start=1))


CASINO_OVERVIEW = f"""
THE MANDALAY BAY — PLAYER OVERVIEW
===================================
Explore the casino floor freely. Your chip wallet follows you everywhere.
Visit the Cashier to buy more chips or review your transaction history.

Main lobby options:
{_lobby_lines()}

Save system:
  • Pick or create a save slot when entering the casino
  • Up to 5 slots; most recently played appear first in the library
  • Progress auto-saves when leaving or after each activity
  • CLI: --list-saves, --slot N, --slot N --new-save

Navigation tips:
  • Press 0 at sub-menus to return to the previous screen
  • Type q or quit during bet prompts to leave a table
  • Chip balance is shown before every wager
"""

BLACKJACK_HELP = """
BLACKJACK — CONTROLS & RULES
============================
Betting:  Enter chip amount (q to leave table)
Actions:  (h)it  (s)tand  (d)ouble  (p)split  (u)surrender
Insurance: y / n when dealer shows Ace

Rules (default):
  • 6-deck shoe, dealer hits soft 17 (H17)
  • Blackjack pays 3:2
  • Double on any two cards; split up to 4 hands
  • Split aces receive one card each
  • Late surrender available
  • Insurance pays 2:1 (max half your bet)
"""

SLOTS_HELP = """
SLOT MACHINES — MANDALAY BAY FLOOR
===================================
Penny slots to high-limit progressives — pick any machine on the floor.
Your last spin amount stays selected as the default for the next pull.

Classic & high limit:
  Mandalay Fortune     5–50 chips per spin
  High Roller          25–500 chips per spin

Stake tiers (choose before playing any machine or table):
  Penny & Low Limit    $1–$25 per wager
  Standard             $5–$100 per wager
  High Limit           $25–$500 per wager
  401K Contribution    $542–$6,500 per wager (avg employee deferral)
  High Roller / No Limit  $2,500 minimum, no table maximum

Progressives (max bet required for jackpot):
  Megabucks            1–3 chips   — Three 💵 at max bet wins the pool
  Monte Carlo          1–5 chips   — Linked progressive (👑 x3)
  Super Spin           1–5 chips   — Linked progressive (⭐ x3)

Popular video & themed slots:
  Wheel of Fortune, Blazin' 7s, Buffalo Gold, Triple Red Hot 7s,
  Double Jackpot, Spooky Link, Wizard of Oz, Emerald Guardian,
  Tiger and Dragon — Super Bonus

Each machine has its own symbols and paytable (shown when you sit down).
Progressive jackpots grow with every spin and persist in your save slot.

Enter 0 as spin amount to leave the machine.
"""

SPORTSBOOK_HELP = """
SPORTS BOOK — HOW TO WAGER
==========================
1) Sports board — pages of 125+ stored scenarios (NFL, NBA, MLB, MLS, NHL, NCAA, UFC, Tennis, Golf)
2) Prediction markets — 125+ stored YES/NO contracts (History Desk, headlines, Vegas, sentiment, easter eggs)
3) Next scenario slate advances the stored DB cursor (boards cycle and wrap)
4) Settle all open positions when ready for simulated finals and market resolutions

Sports bet types:
  Moneyline — Pick the outright winner
  Spread    — Pick a team to cover the point spread
  Total     — Over/under the combined score line
  Props     — Side bets tied to the same simulated outcome
  Outright  — UFC, tennis, and golf winner markets
  Futures   — Season / tournament winner markets from the scenario book
  Parlay    — 2–4 legs (ML or totals), American odds combined

Prediction markets:
  Buy YES or NO at displayed cent prices (e.g. 35¢ YES → high upside if correct)
  History Desk — realistic historical claims that settle to recorded truth
  Easter Eggs — ludicrous longshot contracts for the chaotic visitor
  Filter the board by category; Refresh prices drifts quotes; Next slate pages the DB

American odds examples:
  +150  — Win $150 profit on a $100 bet
  -110  — Bet $110 to win $100 profit

Open positions appear in the unified bet slip.
"""

TRADING_DESK_HELP = """
TRADING FLOOR — MANDALAY MARKETS
================================
Calls, puts and long or short futures on shares, commodities and crypto.
Every price comes from one market that moves while you hold.

1) Buy a contract: filter by market or by kind of contract
2) Let the market run an hour, to the bell, or five days
3) Close a position when you like, or let it expire

Contracts:
  Call         pays the price minus the strike at expiry, if above zero
  Put          pays the strike minus the price at expiry, if above zero
  Long, short  a future on margin (10%, crypto 20%), closed out when
               70% of the margin is gone

You can never lose more than you put up. The house earns the gap between
the buying and selling price: about 2.4% on options, 0.5% to 1% of the
margin on most futures. Minimum trade: 25 chips.
"""

HOLDEM_HELP = """
TEXAS HOLD'EM — RULES & HAND RANKINGS
=====================================
Hand categories follow the UCI / Kaggle poker-hands dataset (CLASS 0–9):
  0 High card   1 One pair      2 Two pair       3 Three of a kind
  4 Straight    5 Flush         6 Full house     7 Four of a kind
  8 Straight flush   9 Royal flush

Gameplay:
  • 5-handed no-limit table: you + 4 AI opponents
  • Buy in once; your stack carries across hands with wins and losses
  • Blinds post automatically each hand
  • Full street flow: pre-flop → flop → turn → river → showdown
  • Each street has a betting round; bots fold, call, or raise
  • Raise to any amount from the minimum up to your stack (no-limit)
  • Best five-card hand from your two hole cards + five community cards
  • Cash out when you leave — remaining stack returns to your wallet
"""

ROULETTE_HELP = """
MANDALAY ROULETTE — EUROPEAN WHEEL
==================================
Single-zero wheel: 0 (green) plus 1–36.

Bet types:
  • Straight (35:1) — pick one number 0–36
  • Red / Black, Odd / Even, 1–18 / 19–36 (1:1)
  • Dozens 1–12, 13–24, 25–36 (2:1)

Zero wins only on straight-up bets; all outside bets lose on 0.
A live spin history strip shows recent results (newest first) as you play.
"""

CRAPS_HELP = """
MANDALAY CRAPS — DICE TABLE
===========================
Come-out roll:
  • Pass Line wins on 7 or 11; loses on 2, 3, or 12; else a point is set
  • Don't Pass wins on 2 or 3; pushes on 12; loses on 7 or 11

Point phase:
  • Pass Line wins if the point repeats before a 7
  • Don't Pass wins on seven-out

One-roll sides: Field, Any Craps (7:1), Any Seven (4:1)
Hardways stay working until they hit hard or lose to a soft/seven.
"""

LOTTERY_HELP = """
MANDALAY LOTTERY — TICKET COUNTER
=================================
A stake tier multiplies the price and every prize together, so tickets
return 60% to 75% of their price at every tier.

Strip Pick 3 / Neon Pick 4 (+ High Limit variants):
  • Straight (exact order), Box (any order), or half on each
  • Choose your digits or take a quick pick

Mandalay Mega / High Limit Mega / Salon Mega:
  • 5 numbers from 70 and a Megaball from 25
  • The jackpot starts at $400,000,000 and grows with every draw

Scratch tickets:
  • Gold Rush, Wild Cards, Platinum Skyline and Diamond Vault
"""

HORSE_RACING_HELP = """
MANDALAY RACING — THE TOTE
==========================
Six to eight runners in every race. Prices are what $2 returns, stake included,
and they follow each horse's real chance after the track takes its cut.

  Win      — your horse finishes 1st
  Place    — 1st or 2nd
  Show     — 1st, 2nd or 3rd
  Exacta   — the first two, in order
  Quinella — the first two, in either order
  Trifecta — the first three, in order

The house keeps 16% of win, place and show, 18% of exactas and quinellas and
19% of trifectas, then rounds down to the dime. The least a winning $2 ticket
returns is $2.10.

Form reads latest run first. Less weight and a busier jockey help. Front-runners
like a short trip and closers like a long one.
"""

EQUESTRIAN_HELP = """
EQUESTRIAN ARENA — DRESSAGE & SHOW JUMPING
==========================================
The Equestrian Arena is a separate venue from the Racing Pavilion. The window
works the same way: prices are what $2 returns, after a cut of 16% to 18%.

Dressage:
  Seven movements in front of five judges. The highest percentage wins.
  Bet to win, place (top 2) or show (top 3), or name the first two with an
  exacta or a quinella.

Show Jumping:
  Twelve fences. A rail down or a refusal is 4 faults, and every second over
  the time allowed is 1 more. Two or more clear rounds go to a jump-off
  against the clock.
  Bet to win, place or show, on the first two in order (exacta), or on a rider
  to jump clear in the first round.

Place tickets before the event runs, then settle to see results.
"""

CHIP_ECONOMY_HELP = """
CHIP ECONOMY
============
• One wallet powers every activity on the floor
• Wagers debit your balance immediately
• Wins credit your balance automatically
• Buy-ins at the Cashier do not count as gambling profit/loss
• Player Stats shows net results per activity
• Full audit trail available at the Cashier ledger
"""

SAVES_HELP = """
SAVE SLOTS & LIBRARY
====================
• 5 save slots; most recently played listed first
• Saved data: player name, chips, stats, transaction ledger
• Auto-save: after each activity and when leaving the casino
• Manual save: lobby option "Save Game"

CLI:
  python3 -m mandalay_bay --list-saves
  python3 -m mandalay_bay --slot 2
  python3 -m mandalay_bay --slot 3 --new-save --name "Ace" --chips 2000
  python3 -m mandalay_bay --no-save
  python3 -m mandalay_bay --save-dir ./my_saves

Storage: ~/.mandalay_bay/saves/ (override with MANDALAY_BAY_SAVE_DIR or --save-dir)
Browser saves live in localStorage at https://exios66.github.io/degen-llms/ and
are separate from CLI save files; one cannot be loaded into the other.
"""

ARCADE_HELP = """
ARCADE ALLEY
============
Four cabinets, played turn by turn here and live in the web casino.

Cabinets:
  Strip Cross          — 5 chips  — cross six lanes, fill five hotel doors
  Neon Invaders        — 10 chips — clear the signs before they land
  High-Roller Breakout — 10 chips — keep the chip up, knock the cards down
  Showgirl Beat        — 15 chips — hear a phrase, play it back

Every cabinet goes on, faster, until you run out of lives. A run pays tickets
and up to half your coin back; both reach their top at the cabinet's par score.
Spend tickets at the prize counter on keepsakes, chips, a free slot spin or a
welcome drink refill.
"""

HOTEL_HELP = """
HOTEL — FRONT DESK, HALLWAY & YOUR ROOM
=======================================
Lobby option "Exit to Hotel" opens the hotel lobby.

Resort days:
  • Two real hours are one resort day — the day keeps turning while you're away
  • Each new day posts room + resort fee + parking to your chip wallet
  • Charges you can't cover go overdue and lock your room until settled
    at the front desk ("Settle overdue resort charges")
  • The hub and hotel headers show the day, phase, and time to the next day

Getting to your room:
  • Each day names a check-in rule: MGM Rewards phone locate, the front desk
    terminal, both, or finishing net-positive on the floor first
  • Then walk the hallway, or use your key to skip straight to the door

In the room: TV channels, the sensor minibar, the room phone (call the
Velvet Ledger to open its rope), room decisions, and the Vegas event log.
Unlock every room vignette and the lobby guest book signs itself.

Front desk: upgrades (comp, or 500 / 2,000 chips when net-positive — never
downgrades), extend stay, folio review, late / express / standard checkout.
"""

POOL_HELP = """
POOL COMPLEX — 11 ACRES
=======================
From the hotel lobby:
  Wave Pool     — catch the wave (timing) or ring toss ($10+ bet, ringer pays 3×)
  Hot Tubs      — gossip, relax, or an odds challenge
  Cabanas       — book ($200), bottle service ($85), nap, people-watch
  Shark Reef    — photograph each species for the photo quest
  Beach Club    — 21+ deck: cover $75, pool bar $18, VIP rope $50
  Beach Rave    — match the three-move beat sequence
The event log tracks the pool vignettes you've unlocked.
"""

REWARDS_HELP = """
MGM REWARDS
===========
Tiers rise with lifetime chips wagered:
  Sapphire 0 · Pearl 10,000 · Gold 50,000 · Platinum 200,000
  Noir 500,000 · Chairman 1,000,000

Comps unlock with tiers. Redeem from "My comps" on the rewards phone:
  Welcome Cocktail · $10 Slot Free-Play (chips) · Buffet Comp (one free
  dining course). Room comps (room night, suite, penthouse) are redeemed at
  the hotel front desk.

Pit boss: from Pearl up, leaving a table game or the slots down can earn a
free-play comp (never more than you lost). Higher tiers get bigger comps.
"""

BANK_HELP = """
PRIVATE OFFSHORE ACCOUNT
========================
Your off-floor bank, separate from the chip wallet:
  • Deposit outside funds
  • Life & business expenses (memo optional)
  • Buy resort privileges (late checkout credit, High Limit marker, ...)
  • Cash chips out to the bank at the Cashier; buy chips back from it
Per-transfer withdraw limits grow with your MGM Rewards tier.
"""

DINING_HELP = """
RESORT DINING — HOW MUCH CAN YOU HANDLE?
========================================
Casino Floor or front desk → Resort dining. Pick Aureole, Border Grill, or
Stripsteak, then order course by course.
  • Pace: pace yourself, clean the plate (more score), or chase with shots
  • Fullness and composure — overdo either and the sitting busts
  • Drinks raise the odds that someone approaches the table
  • Close out the tab (18% tip) to bank your score
Too intoxicated and the maître d' cuts you off.
"""

CLUB_HELP = """
THE VELVET LEDGER — GENTLEMAN'S CLUB
====================================
Entry: MGM Rewards Gold or higher, a suite or penthouse key, a call to the
club line from your room phone, or a previous visit.

  Make it rain — Drizzle $100 · Shower $500 · Storm $2,000 · Monsoon $10,000;
                 the crowd sometimes throws chips back (bigger rains, bigger odds)
  Encounters   — hostess, private felt, bottle captain, the velvet rope
  Ledger Bar   — signature pours and bottles
  Minigames:
    Tip Cascade ($100)   — press Enter to start the meter and again to stop it
                           in the 62–78% green zone (70% is perfect)
    Bottle Memory ($150) — memorize three labels, then pick them back in order
    Felt Flip ($250)     — call high (8–K) or low (A–7); a win pays 2× the ante
"""

# Casino Guide menu: (label, section key) in display order.
GUIDE_TOPICS: tuple[tuple[str, str], ...] = (
    ("Overview & navigation", "overview"),
    ("Blackjack rules & controls", "blackjack"),
    ("Texas Hold'em guide", "holdem"),
    ("Roulette guide", "roulette"),
    ("Craps guide", "craps"),
    ("Slot machine paytable", "slots"),
    ("Lottery guide", "lottery"),
    ("Sports book & prediction markets", "sportsbook"),
    ("Trading floor guide", "trading_desk"),
    ("Arcade Alley guide", "arcade"),
    ("Horse racing guide", "horse_racing"),
    ("Equestrian Arena guide", "equestrian"),
    ("Hotel, resort days & your room", "hotel"),
    ("Pool complex", "pool"),
    ("Resort dining", "dining"),
    ("The Velvet Ledger (gentleman's club)", "club"),
    ("MGM Rewards & comps", "rewards"),
    ("Private offshore account", "bank"),
    ("Chip economy", "chips"),
    ("Save slots & library", "saves"),
)

SECTIONS = {
    "overview": CASINO_OVERVIEW,
    "blackjack": BLACKJACK_HELP,
    "holdem": HOLDEM_HELP,
    "roulette": ROULETTE_HELP,
    "craps": CRAPS_HELP,
    "slots": SLOTS_HELP,
    "lottery": LOTTERY_HELP,
    "sportsbook": SPORTSBOOK_HELP,
    "trading_desk": TRADING_DESK_HELP,
    "arcade": ARCADE_HELP,
    "horse_racing": HORSE_RACING_HELP,
    "equestrian": EQUESTRIAN_HELP,
    "dressage": EQUESTRIAN_HELP,
    "jumper": EQUESTRIAN_HELP,
    "chips": CHIP_ECONOMY_HELP,
    "saves": SAVES_HELP,
    "hotel": HOTEL_HELP,
    "pool": POOL_HELP,
    "rewards": REWARDS_HELP,
    "bank": BANK_HELP,
    "dining": DINING_HELP,
    "club": CLUB_HELP,
}
