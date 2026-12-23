"""In-game and documentation help content for The Mandalay Bay."""

from __future__ import annotations


from mandalay_bay.activities.registry import FLOOR_ORDER

# One line per casino floor for the overview (lobby options 1..len(FLOOR_ORDER)).
FLOOR_BLURBS = {
    "Table Games": "Blackjack, Texas Hold'em, Roulette, Craps",
    "Slot Machines": "37 machines on the main floor, in the salon and along the Strip",
    "Lottery Counter": "Pick 3, Pick 4, the Mega draw, scratch tickets",
    "Sports Book": "Games, parlays, futures, predictions, fight night",
    "Trading Floor": "Calls, puts and futures on shares, commodities and crypto",
    "Arcade Alley": "Four cabinets, played turn by turn for tickets and prizes",
    "Racing Pavilion": "Thoroughbred win, place, show and exotics",
    "Equestrian Arena": "Dressage and show jumping",
}

# Lobby entries after the floors, in menu order. hub.run_hub builds its menu
# from this tuple, so the overview numbering cannot drift from the real lobby.
LOBBY_EXTRAS: tuple[tuple[str, str], ...] = (
    ("Casino Floor — shopping & bars", "Shops, bars, resort dining, The Velvet Ledger, the spa"),
    ("Cashier", "Buy chips, cash out to the bank, view the ledger"),
    ("Private Offshore Account", "Deposits, bills, resort privileges"),
    ("Staff Manifest", "Rename dealers and venue staff"),
    ("Player Stats", "Visits, bets and winnings for each game"),
    ("Save Game", "Write progress to your save slot"),
    ("Exit to Hotel", "Front desk, your room, the pool"),
    ("MGM Rewards", "Member card, comps, perks, inbox, daily offers"),
    ("Explore Resort (RPG)", "Where to find the resort walk, in 3D in your browser"),
    ("Casino Guide", "Rules and controls"),
    ("Leave Casino", "Saves and exits"),
)


def lobby_labels() -> list[str]:
    return [f"Explore {floor}" for floor in FLOOR_ORDER] + [label for label, _ in LOBBY_EXTRAS]


def _lobby_lines() -> str:
    rows = [(floor, FLOOR_BLURBS.get(floor, "")) for floor in FLOOR_ORDER]
    rows += [(label.split(" — ")[0], blurb) for label, blurb in LOBBY_EXTRAS]
    return "\n".join(f"{i:>3}) {name:<25} {blurb}" for i, (name, blurb) in enumerate(rows, start=1))


CASINO_OVERVIEW = f"""
THE MANDALAY BAY: OVERVIEW
==========================
Go wherever you like. Your chips come with you, and one wallet pays for
every game, drink and hotel bill. The Cashier sells more chips and keeps
a ledger of where they went.

In the lobby:
{_lobby_lines()}

Saves:
  • Choose or create a save when you enter the casino
  • There are 5 slots, and recent saves are listed first
  • The game saves after each activity and when you leave
  • From the command line: --list-saves, --slot N, --slot N --new-save

Getting around:
  • Press 0 in a menu to go back
  • Type q at a blackjack bet to leave the table
  • Your chips are shown before every bet
"""

BLACKJACK_HELP = """
BLACKJACK
=========
Betting:   type an amount, or q to leave the table
Your turn: (h)it  (s)tand  (d)ouble  (p)split  (u)surrender
Insurance: y or n when the dealer shows an ace

House rules:
  • Six decks, and the dealer hits a soft 17
  • Blackjack pays 3 to 2
  • Double on any two cards, and split up to four hands
  • Split aces take one card each
  • Surrender gives back half your bet, before you take a card
  • Insurance pays 2 to 1 and costs up to half your bet

Custom table setup lets you choose the decks, the dealer's rule, up to six
other players and your seat. The side-bet table adds Perfect Pairs, which
pays up to 25 to 1, and 21+3, which pays up to 100 to 1.
"""

SLOTS_HELP = """
SLOT MACHINES
=============
There are 37 machines: 14 on the main floor, 3 in the High Limit Salon and
20 from the casinos along the Strip. Each has its own symbols and prizes,
shown when you sit down along with what it pays back over the long run.

Choose your stakes first. Every game except the arcade asks for them.
  Penny & Low Limit        from $1, slots up to $25 a spin
  Standard                 from $5, slots up to $100
  High Limit               from $25, slots up to $500
  401K Contribution        from $542, slots up to $6,500
  High Roller / No Limit   from $2,500, no limit but your chips

Higher stakes pay back more. A machine may stop at a lower bet of its own,
and tables have no maximum.

Progressive jackpots grow with every spin and stay in your save. They pay
only on the bet the machine names:
  Megabucks                 three Megabucks symbols, from $1,000,000
  Monte Carlo, Super Spin   three crowns or three stars, one shared jackpot
  Whale Watch               in the High Limit Salon
  Beam of Ra, Holy Grail Spin, Prima Fontana, Downtown Drop   on the Strip

The salon opens with 10,000 chips or a High Limit marker. Your last bet is
offered again on the next spin. Enter 0 to leave the machine.
"""

SPORTSBOOK_HELP = """
SPORTS BOOK
===========
1) Sports board: football, basketball, baseball, hockey, soccer, tennis,
   golf and fights
2) Prediction markets: yes or no questions, priced in cents
3) Settle all open positions: play every event you have a ticket on
4) Next slate of games: a new board
5) Fight night: a boxing card, with its own bell

Bets:
  Moneyline   who wins
  Spread      who wins once the favorite gives up points
  Total       over or under the two scores added together
  Game prop   something that happens inside the game
  Method, round   how and when a fight ends
  Outright    who wins a match or a tournament
  Futures     the champion at the end of the season
  Parlay      two to four picks on one ticket, and all of them must win

A tie with the line gives your stake back.

Predictions:
  A contract pays 100 if the answer is right. Buy YES at 35 and it costs
  35. Prices move as you wait, and you can sell a contract back early.

Reading a price:
  +150   a $100 bet wins $150
  -110   a $110 bet wins $100

Settle before you leave. Open tickets are handed back at the door.
"""

TRADING_DESK_HELP = """
TRADING FLOOR
=============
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
TEXAS HOLD'EM
=============
No-limit hold'em against four other players.

  • Choose the blinds, then how much to bring to the table
  • Two cards for you, then three shared cards, then one, then one more,
    with a round of betting each time
  • The best five cards from your two and the shared five win the pot
  • Raise anything from the minimum up to your whole stack
  • Add chips between hands. What is left comes back when you leave

Hands, lowest first:
  High card, one pair, two pair, three of a kind, straight, flush,
  full house, four of a kind, straight flush, royal flush
"""

ROULETTE_HELP = """
ROULETTE
========
A single zero wheel: 0 and the numbers 1 to 36. Put as many bets on a spin
as you like.

  Single number                         35 to 1
  Split, two numbers                    17 to 1
  Street or trio, three numbers         11 to 1
  Corner or the first four               8 to 1
  Six line                               5 to 1
  A dozen or a column                    2 to 1
  Red, black, odd, even, 1 to 18, 19 to 36   1 to 1

Bets on the outside lose when zero lands. A bet on the numbers wins if it
covers zero. The table lists recent results, newest first.
"""

CRAPS_HELP = """
CRAPS
=====
The first throw is the come-out:
  • The pass line wins on 7 or 11 and loses on 2, 3 or 12
  • Don't pass wins on 2 or 3, ties on 12 and loses on 7 or 11
  • Any other number becomes the point

After that:
  • The pass line wins if the point comes again before a 7
  • Don't pass wins if the 7 comes first
  • Odds behind either one are paid at the true price, so the house earns
    nothing on them. You can bet 3 times your line on 4 or 10, 4 times on
    5 or 9, and 5 times on 6 or 8

More bets:
  • Come and don't come work like the line, once there is a point
  • Place, buy and lay bets back one number. Place and buy bets rest until
    there is a point
  • Hardways win on a pair, and lose to a 7 or the same total another way
  • Field, any seven, any craps, aces, ace deuce, yo eleven, boxcars, horn,
    and craps and eleven are decided by the next throw
"""

LOTTERY_HELP = """
LOTTERY COUNTER
===============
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
RACING PAVILION
===============
Six to eight runners in every race. Prices are what $2 returns, stake included,
and they follow each horse's real chance after the track takes its cut.

  Win       your horse finishes first
  Place     first or second
  Show      first, second or third
  Exacta    the first two, in order
  Quinella  the first two, in either order
  Trifecta  the first three, in order

The house keeps 16% of win, place and show, 18% of exactas and quinellas and
19% of trifectas, then rounds down to the dime. The least a winning $2 ticket
returns is $2.10.

Form reads latest run first. Less weight and a busier jockey help. Front-runners
like a short trip and closers like a long one.
"""

EQUESTRIAN_HELP = """
EQUESTRIAN ARENA
================
Dressage and show jumping, with a betting window like the one at the races.
Prices are what $2 returns, after the house keeps 16% to 18%.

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

Buy your tickets, then watch the event to see how they did.
"""

CHIP_ECONOMY_HELP = """
CHIPS
=====
• One wallet pays for everything in the resort
• A bet leaves your wallet when you make it, and a win comes straight back
• Buying chips does not count as winning or losing
• Player Stats shows how you stand at each game
• The Cashier's ledger lists where your chips went
"""

SAVES_HELP = """
SAVES
=====
• 5 slots, with recent saves listed first
• A save holds your name, chips, statistics, ledger, hotel room, rewards,
  shopping and jackpots
• The game saves after each activity and when you leave
• "Save Game" in the lobby saves at once

From the command line:
  python3 -m mandalay_bay --list-saves
  python3 -m mandalay_bay --slot 2
  python3 -m mandalay_bay --slot 3 --new-save --name "Ace" --chips 2000
  python3 -m mandalay_bay --no-save
  python3 -m mandalay_bay --save-dir ./my_saves

Saves are files in ~/.mandalay_bay/saves/. Change that with --save-dir or
MANDALAY_BAY_SAVE_DIR. The browser versions at
https://exios66.github.io/degen-llms/ keep saves of their own, and one
kind cannot be opened in the other.
"""

ARCADE_HELP = """
ARCADE ALLEY
============
Four cabinets, played turn by turn here and live in the browser.

Cabinets:
  Strip Cross           5 chips    cross six lanes, fill five hotel doors
  Neon Invaders         10 chips   clear the signs before they land
  High-Roller Breakout  10 chips   keep the chip up, knock the cards down
  Showgirl Beat         15 chips   hear a phrase, play it back

Every cabinet goes on, faster, until you run out of lives. A run pays tickets
and up to half your coin back; both reach their top at the cabinet's par score.
Spend tickets at the prize counter on keepsakes, chips, a free slot spin or a
welcome drink refill.
"""

HOTEL_HELP = """
HOTEL
=====
"Exit to Hotel" in the lobby opens the hotel. You start with a Deluxe King,
booked for two nights.

The resort day:
  • Two real hours are one resort day, also while you are away
  • At dawn one night is billed to your chips: room, resort fee and parking.
    However long you were gone, it is one night
  • If you cannot pay, your room is locked until you choose "Settle overdue
    resort charges" at the front desk
  • When your booking runs out you are checked out, and nothing more is
    billed until you book again

Getting in:
  • Each day has a check-in rule: your phone, the front desk, both, or being
    ahead on the casino floor and then the front desk
  • Then walk the hallway, or use your key to go straight to the door

In your room there is a television, a minibar with sensors, a telephone,
room service, small decisions to make and 18 stories to find. Find them all
and the guest book in the lobby signs itself.

At the front desk:
  Panorama Suite       $500, or a comp from Noir
  Chairman Penthouse   $2,000, or a comp from Chairman
  Another night        $150, or the Platinum comp
  Late checkout        $75, or free if you are ahead. Once a stay
  Express checkout     from Pearl
You must be ahead on the floor to pay for an upgrade. A comp has no such
rule. Your stay is rated at checkout, and good ratings return part of the
bill.
"""

POOL_HELP = """
POOL COMPLEX
============
From the hotel lobby. Eleven acres, six places:
  Wave Pool    Ride a wave for $20: listen to the count and pick the beat to
               jump on. Or toss a ring for $10 to $500. The inner tube pays
               2 times your bet, the lifeguard tower 3 and the cabana post 5
  Hot Tubs     Soak and listen to the gossip. Free
  Cabanas      $200 a day, $160 from Pearl. Champagne is $85
  Shark Reef   Photograph five species. Free
  Beach Club   For guests over 21. $75 once a stay, a frozen cocktail for
               $18, a quieter deck for $50
  Beach Rave   $40 a dance. Repeat 3 moves, then 4, then 5, for a tip of
               $25 to $90
"Stories found" lists the eight pool stories you have opened so far.
"""

REWARDS_HELP = """
MGM REWARDS
===========
Every chip you bet counts towards your tier, win or lose:
  Sapphire    where everyone starts     Pearl      $10,000
  Gold        $50,000                   Platinum   $200,000
  Noir        $500,000                  Chairman   $1,000,000

Each tier brings one comp, to be used once:
  Sapphire    a welcome cocktail        Pearl      $10 in slot chips
  Gold        one dining course         Platinum   a room night
  Noir        a suite                   Chairman   the penthouse
Use the first three under "Your comps". Carmen takes the room comps at the
hotel front desk. "Today's offers" has smaller gifts that come back daily.

The pit boss: from Pearl up, leaving a table game or the slots with a loss
may bring some of it back, never more than you lost. Higher tiers get more.
"""

BANK_HELP = """
PRIVATE OFFSHORE ACCOUNT
========================
Money here is away from the tables until you want it back.
  • Cash chips out to it at the Cashier, and buy chips from it
  • Deposit money of your own
  • Pay bills from the outside world, with a note if you like
  • Buy resort privileges, such as a late checkout or a High Limit marker
Your rewards tier sets how much can leave in one transfer.
"""

DINING_HELP = """
RESORT DINING
=============
Casino Floor or the front desk, then Resort dining. Choose Aureole, Border
Grill or Stripsteak, and order course by course.
  • Take your time, clear the plate for more score, or have a chaser with it
  • Watch your fullness and composure. Run out of room or calm and the meal
    is over
  • The more you drink, the more people come over to your table
  • Ask for the bill to finish. An 18% tip is added
Arrive too drunk and the host turns you away.
"""

CLUB_HELP = """
THE VELVET LEDGER
=================
The gentleman's club. It opens for Gold members and up, for guests with a
suite or penthouse, after a call to its line from your room, and for anyone
who has been before.

  Make it rain   Drizzle $100, Shower $500, Storm $2,000, Monsoon $10,000.
                 Sometimes chips come back, more often in bigger rain
  People         Everyone in the room has something to say, or to sell
  Ledger Bar     Cocktails, and bottles that turn heads
  Games
    Tip Cascade ($100)     Press Enter to pour and again to stop. The gold
                           line is at 70%, and 62% to 78% counts as close
    Bottle Memory ($150)   Repeat the order of the bottles. Each round adds
                           one more
    Felt Flip ($250)       Call high (8 to king) or low (ace to 6). A win
                           pays 2 times the ante, and a seven is the house's
"""

# Casino Guide menu: (label, section key) in display order.
GUIDE_TOPICS: tuple[tuple[str, str], ...] = (
    ("Overview & navigation", "overview"),
    ("Blackjack rules & controls", "blackjack"),
    ("Texas Hold'em guide", "holdem"),
    ("Roulette guide", "roulette"),
    ("Craps guide", "craps"),
    ("Slot machines guide", "slots"),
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
