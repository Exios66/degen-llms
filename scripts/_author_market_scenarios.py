#!/usr/bin/env python3
"""Author the stored sports slates and prediction questions (125 or more each).

Writes identical twins under docs/data/ and mandalay_bay/data/. Every line comes
from the model in mandalay_bay/sport_simulator.py that also plays the games, so
re-running it reproduces the committed files byte for byte.
"""
from __future__ import annotations

import json
import sys
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from mandalay_bay import sport_simulator as book  # noqa: E402

CATALOG = book.load_catalog()
SLATES = 14
GAMES_PER_SLATE = {"NFL": 2, "NBA": 2, "MLB": 2, "NHL": 1, "Soccer": 1, "NCAAF": 1, "NCAAB": 1}

FUTURES = [
    ("NFL", "Super Bowl winner"),
    ("NBA", "NBA Finals winner"),
    ("MLB", "World Series winner"),
    ("NHL", "Stanley Cup winner"),
    ("Soccer", "MLS Cup winner"),
    ("NCAAF", "College football champion"),
    ("NCAAB", "College basketball champion"),
]

BOUTS = [
    ("Ilia Topuria", "Max Holloway"),
    ("Islam Makhachev", "Charles Oliveira"),
    ("Jon Jones", "Alex Pereira"),
    ("Islam Makhachev", "Leon Edwards"),
    ("Ilia Topuria", "Sean O'Malley"),
    ("Charles Oliveira", "Max Holloway"),
    ("Leon Edwards", "Charles Oliveira"),
]

# Sunday leaderboards: where each player stands to par with a round to play.
SUNDAYS = [
    ("Desert Classic, final round", (-9, -10, -11, -9, -11, -10, -12, -8)),
    ("Bayside Invitational, final round", (-6, -5, -7, -6, -7, -8, -5, -8)),
    ("Canyon Open, final round", (-13, -14, -12, -14, -13, -15, -13, -12)),
    ("Silver State Championship, final round", (-8, -8, -9, -7, -10, -8, -10, -9)),
    ("Red Rock Masters, final round", (-4, -6, -5, -5, -6, -5, -7, -6)),
    ("Lakeside Pro-Am, final round", (-16, -15, -15, -17, -16, -14, -17, -16)),
    ("Palm Grove Trophy, final round", (-10, -11, -10, -9, -12, -11, -10, -12)),
]


def round_robin(names: list[str]) -> list[list[tuple[str, str]]]:
    """Seven rounds in which all eight teams play, then the same with venues swapped."""
    fixed, *rest = names
    rounds = []
    for turn in range(len(rest)):
        spin = rest[turn:] + rest[:turn]
        pairs = [(fixed, spin[0]), *zip(spin[1:4], reversed(spin[4:]), strict=True)]
        rounds.append([(b, a) if (turn + i) % 2 else (a, b) for i, (a, b) in enumerate(pairs)])
    return rounds + [[(b, a) for a, b in pairs] for pairs in rounds]


def tennis_matches() -> list[tuple[str, str]]:
    tours: dict[str, list[str]] = {}
    for player in CATALOG["sports"]["Tennis"]["players"]:
        tours.setdefault(player["tour"], []).append(player["name"])
    by_tour = [list(combinations(names, 2)) for names in tours.values()]
    matches = [match for pair in zip(*by_tour, strict=True) for match in pair]
    return matches + [(b, a) for a, b in matches]


def build_sports_scenarios() -> dict:
    schedule = {sport: round_robin([t["name"] for t in CATALOG["sports"][sport]["teams"]]) for sport in GAMES_PER_SLATE}
    tennis = tennis_matches()
    ufc = CATALOG["sports"]["UFC"]
    fighters = {f["name"]: f for f in ufc["fighters"]}
    golfers = [p["name"] for p in CATALOG["sports"]["Golf"]["players"]]
    scenarios: list[dict] = []

    def add(event: dict) -> None:
        scenarios.append({"scenarioId": f"{event['sport'].lower()}-{len(scenarios) + 1:03d}", **event})

    for slate in range(SLATES):
        for sport, games in GAMES_PER_SLATE.items():
            for home, away in schedule[sport][slate][:games]:
                add(book.price_game(CATALOG, sport, home, away))
        add(book.price_match(CATALOG, *tennis[slate % len(tennis)]))
        if slate % 2:
            title, starts = SUNDAYS[slate // 2]
            add(book.price_golf(CATALOG, dict(zip(golfers, starts, strict=True)), title))
        else:
            home, away = BOUTS[slate // 2]
            add(book.price_bout(ufc["scoringProfile"], fighters[home], fighters[away], "UFC", ufc["label"]))
    for sport, title in FUTURES:
        add(book.price_futures(CATALOG, sport, title))
    return {"version": 2, "boardSize": CATALOG["boardSize"], "scenarios": scenarios}


# (question, chance in 100, what the desk says once it has settled)
HISTORY = [
    ("Somebody at the trivia table knows the year the Berlin Wall fell?", 71, "It opened on 9 November 1989."),
    ("The curator's talk opens with Apollo 11?", 34, "Armstrong and Aldrin landed on 20 July 1969."),
    ("A guest names the winner of the first Super Bowl?", 46, "Green Bay beat Kansas City 35 to 10 in January 1967."),
    ("The archive reel shows the Dunes coming down?", 41, "The Dunes was demolished in October 1993."),
    ("Someone claims Napoleon won at Waterloo and defends it?", 17, "He lost, on 18 June 1815."),
    ("The quiz host asks about the Miracle on Ice?", 38, "The USA beat the Soviet Union 4 to 3 at Lake Placid in 1980."),
    ("A table agrees on how long the Hundred Years' War lasted?", 22, "116 years, from 1337 to 1453."),
    ("The Titanic question stumps the whole room?", 12, "She struck ice on 14 April 1912 and sank early the next day."),
    ("The museum shop sells its last Rat Pack poster?", 57, "The Summit at the Sands ran through early 1960."),
    ("A guest knows which brother flew first at Kitty Hawk?", 29, "Orville, on 17 December 1903, for twelve seconds."),
    ("The lecture on Prohibition runs past its hour?", 63, "It ended on 5 December 1933, with the 21st Amendment."),
    ("The tour stops at the Hoover Dam model first?", 48, "The dam was finished in 1936, two years early."),
    ("Someone correctly says Magellan never made it home?", 26, "He died in the Philippines in 1521. His crew finished the trip."),
    ("The film night picks the 1955 Strip newsreel?", 44, "The Riviera and the Dunes both opened that spring."),
    ("A visitor asks where Bugsy Siegel's Flamingo stood?", 52, "It opened on 26 December 1946 and the name is still there."),
    ("The Pluto debate restarts at the science table?", 66, "It was reclassified as a dwarf planet in 2006."),
    ("Two guests argue about when Woodstock was held?", 33, "August 1969, in Bethel, New York."),
    ("The Sputnik model gets touched before closing?", 74, "Sputnik 1 went up on 4 October 1957."),
    ("A child beats the room on the pharaohs round?", 39, "The Great Pyramid is about 4,500 years old."),
    ("The final question is about Nevada statehood?", 31, "Nevada joined the Union on 31 October 1864."),
    ("A guest names all four Beatles in order of age?", 36, "Ringo, John, Paul, George."),
    ("The moon rock case has a queue at eight?", 59, "Six Apollo landings brought back 382 kilograms."),
    ("Someone blames Mrs. O'Leary's cow for Chicago's fire?", 61, "The cause of the 1871 fire was never proven."),
    ("The Elvis exhibit plays the 1969 comeback set?", 54, "He opened at the International on 31 July 1969."),
]
HEADLINES = [
    ("Tonight's award show gives the top prize to an outsider?", 32),
    ("The big streaming premiere finishes the night at number one?", 58),
    ("The late show host apologizes on air?", 14),
    ("The tech keynote ends with one more thing?", 63),
    ("The new blockbuster beats its opening forecast?", 47),
    ("A star player announces a retirement tonight?", 9),
    ("The fashion finale runs more than an hour late?", 41),
    ("The podcast guest leaks before the episode airs?", 53),
    ("The red carpet gown is the night's top search?", 37),
    ("The season finale ends on a cliffhanger?", 72),
    ("The charity telethon beats last year's total?", 66),
    ("The sneaker drop sells out in ten minutes?", 78),
    ("Weather leads the eleven o'clock news?", 44),
    ("The robot falls over during its live demo?", 23),
    ("The reunion tour adds a second Vegas night?", 49),
    ("The celebrity chef sends back his own dish?", 11),
    ("The game show crowns a new record winner?", 19),
    ("The morning show books the night's surprise winner?", 81),
    ("The movie trailer passes fifty million views by morning?", 35),
    ("The chess final goes to a tie-break?", 42),
    ("The baking final ends with a collapsed cake?", 27),
    ("The rocket launch leaves on its first attempt?", 56),
    ("The spelling bee needs more than fifteen rounds?", 39),
    ("The mayor cuts the ribbon with the right scissors?", 86),
    ("The orchestra plays a second encore?", 45),
    ("The auction's top lot beats its high estimate?", 51),
    ("The marathon record survives the weekend?", 83),
    ("The crossword app goes down before midnight?", 7),
]
VEGAS = [
    ("The lagoon wave machine runs past ten tonight?", 28),
    ("The buffet runs out of crab legs before nine?", 43),
    ("The valet line reaches the fountain at some point tonight?", 38),
    ("The Shark Reef sells its last evening ticket by six?", 47),
    ("A wedding party books the reef overlook tonight?", 52),
    ("Every cabana is taken by noon tomorrow?", 61),
    ("The high limit room fills every seat at once?", 24),
    ("A slot jackpot over 25,000 lands before midnight?", 36),
    ("The House of Blues show starts within ten minutes of the ticket time?", 33),
    ("The front desk wait stays under five minutes all evening?", 21),
    ("The rooftop lounge closes its outdoor bar for wind?", 18),
    ("The lazy river loses a flip-flop within the hour?", 91),
    ("The convention badge line wraps around the hall?", 57),
    ("The spa sells out its couples suites?", 64),
    ("Someone proposes at the wave pool today?", 48),
    ("The poker room starts a third no-limit table?", 55),
    ("The nightclub sells its last bottle table by eleven?", 46),
    ("The tram stops between stations tonight?", 13),
    ("The gift shop sells out of shark hats?", 40),
    ("The concierge gets a table at the full restaurant?", 69),
    ("A bachelorette party takes over the karaoke stage?", 76),
    ("The craps table sees a roll longer than thirty minutes?", 16),
    ("The piano bar plays the same request three times?", 58),
    ("The Events Center doors open on time?", 67),
    ("The sea turtle surfaces during the six o'clock feeding?", 73),
    ("The ice machine on the ninth floor survives the night?", 84),
    ("The pool DJ plays a song older than the hotel?", 62),
    ("The sunset turns the towers gold for ten minutes?", 79),
]
SENTIMENT = [
    ("The public backs the favorite on the late game?", 71),
    ("Most parlays tonight include an over?", 77),
    ("The biggest single bet of the night wins?", 46),
    ("The underdog takes more tickets than the favorite tonight?", 29),
    ("The first bet written tomorrow is on a home team?", 54),
    ("Somebody cashes a six-leg parlay tonight?", 34),
    ("The desk moves a football line before midnight?", 59),
    ("Hockey outdraws baseball at the windows tonight?", 26),
    ("The sharp crowd fades the public on the main game?", 48),
    ("A futures ticket over 10,000 is written tonight?", 22),
    ("The tennis match gets more bets than the golf?", 53),
    ("The big screen crowd cheers a missed field goal?", 65),
    ("The most popular prop of the night cashes?", 43),
    ("The desk pays more than it takes in this hour?", 38),
    ("A guest bets on both sides of the same game?", 82),
    ("The line for the windows passes twenty people?", 51),
    ("The radio show picks go over .500 today?", 44),
    ("The home crowd bets with its heart and wins?", 45),
    ("The boxing main event takes the most tickets tonight?", 31),
    ("Someone tears up a winning ticket by mistake?", 15),
    ("The late money comes in on the under?", 37),
    ("The bar bets run bigger than the window bets?", 8),
    ("A first-time bettor wins their first bet at the desk?", 49),
    ("The most popular team shirt tonight is on a loser?", 52),
]
LONG_SHOTS = [
    ("A pigeon walks into the high limit room tonight?", 6),
    ("A shark watches a whole hand of blackjack through the glass?", 21),
    ("A guest tries to check a horse into the hotel?", 5),
    ("The espresso machine at the book finally works all night?", 12),
    ("Someone names their dice before every throw?", 47),
    ("A guest orders the entire cocktail menu, one of each?", 10),
    ("The carpet pattern is mistaken for a treasure map?", 14),
    ("The valet brings the wrong car and nobody notices?", 8),
    ("Security asks a wizard to leave his staff at the door?", 18),
    ("The bride bets the bouquet money and doubles it?", 24),
    ("The piano player gets paid to stop?", 16),
    ("A guest tips the dealer in arcade tokens?", 27),
    ("The neon sign spells something rude when a letter fails?", 9),
    ("Somebody tries to buy the lazy river?", 7),
    ("An Elvis meets another Elvis at the elevators?", 33),
    ("A flamingo pool float reaches the casino floor?", 19),
    ("The slot machine nobody plays pays out first tonight?", 11),
    ("A toddler wins the claw machine on the first try?", 25),
    ("The magician's rabbit gets its own room?", 6),
    ("Two strangers arrive in the same Hawaiian shirt?", 68),
    ("The fortune teller asks a guest for directions?", 22),
    ("A room service cart wins a race down the corridor?", 13),
    ("The lifeguard is challenged to a cannonball contest?", 41),
    ("The lost and found receives a full set of dentures?", 17),
    ("The mariachi band and the bagpiper share an elevator?", 5),
    ("A guest asks the shark tank for a rematch?", 20),
]


def build_prediction_scenarios() -> dict:
    desks = {"history": HISTORY, "headlines": HEADLINES, "vegas": VEGAS, "sentiment": SENTIMENT, "easter-eggs": LONG_SHOTS}
    longest = max(len(rows) for rows in desks.values())
    # Dealt in turn, so every page has a bit of each desk.
    dealt = [(desk, rows[i]) for i in range(longest) for desk, rows in desks.items() if i < len(rows)]
    return {"version": 2, "pageSize": 20, "scenarios": [
        {
            "scenarioId": f"{desk}-{n:03d}",
            "category": desk,
            "question": row[0],
            "chance": row[1],
            "volume": 2000 + (n * 1597) % 38000,
            **({"blurb": row[2]} if len(row) > 2 else {}),
        }
        for n, (desk, row) in enumerate(dealt, start=1)
    ]}


def write_twins(name: str, payload: dict) -> None:
    rows = ",\n".join(f"    {json.dumps(row)}" for row in payload["scenarios"])
    head = "".join(f"  {json.dumps(key)}: {json.dumps(value)},\n" for key, value in payload.items() if key != "scenarios")
    text = f'{{\n{head}  "scenarios": [\n{rows}\n  ]\n}}\n'
    for base in (ROOT / "docs/data", ROOT / "mandalay_bay/data"):
        (base / name).write_text(text, encoding="utf-8")
    print(f"wrote {name}: {len(payload['scenarios'])} entries")


def main() -> None:
    write_twins("sports_scenarios.json", build_sports_scenarios())
    write_twins("prediction_scenarios.json", build_prediction_scenarios())


if __name__ == "__main__":
    main()
