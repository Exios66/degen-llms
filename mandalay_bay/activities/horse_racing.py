"""Thoroughbred racing: the card, the run and the tote. Mirrored in docs/js/horse_racing.js."""
from __future__ import annotations

import csv
import math
from dataclasses import dataclass, field
from pathlib import Path

from blackjack.rng import SECURE_RANDOM, fisher_yates_shuffle
from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.activities.tote_window import Window, run_window
from mandalay_bay.racing_tote import Market, cap_favourite, crowd_strengths, draw_order, harville
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier
from mandalay_bay.terminal_fx import animate_countdown

HORSE_NAMES = [
    "Midnight Runner", "Desert Wind", "Golden Mane", "Silver Streak",
    "Lucky Charm", "Thunder Bolt", "Royal Flush", "Neon Star",
]

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_DEFAULT_CSV = _DATA_DIR / "horse_names.csv"
_name_cycle_offset = 0


TRACKS = ("Mandalay Turf", "Bay Downs", "Sunset Mile", "Neon Park")
GOINGS = ("fast", "good", "wet fast")
RACE_BETS = ("win", "place", "show", "exacta", "quinella", "trifecta")
MIN_FIELD = 6
MAX_FIELD = 8
STYLES = {"front": "front-runner", "stalker": "stalker", "closer": "closer"}
#: Riders and how many races in a hundred they win.
JOCKEYS = (
    ("R. Castellano", 22), ("M. Delacroix", 20), ("J. Ortega", 18), ("T. Whitfield", 16), ("A. Romero", 15),
    ("K. Nakashima", 14), ("L. Fontaine", 12), ("D. Mbeki", 11), ("S. Kowalczyk", 9), ("C. Baptiste", 8),
)
#: The eight horses kept behind the pavilion. One or two run in every race.
RESIDENTS = (
    ("Midnight", "closer"), ("Biscuit", "stalker"), ("Sterling", "stalker"), ("Ember", "front"),
    ("Hazel", "closer"), ("Cacao", "stalker"), ("Sovereign", "front"), ("Cloudberry", "closer"),
)


@dataclass
class RaceHorse:
    number: int
    name: str
    style: str
    speed: int
    distance: int
    jockey: str
    jockey_wins: int
    weight: int
    form: list[int] = field(default_factory=list)
    strength: float = 0.0
    crowd: float = 0.0


@dataclass
class RaceCard:
    track: str
    distance: int
    going: str
    entries: list[RaceHorse]
    results: list[int] | None = None

    @property
    def label(self) -> str:
        return f"{self.track} — {self.distance} furlongs, {self.going}, {len(self.entries)} runners"


def _parse_names_csv(path: Path) -> list[str]:
    names: list[str] = []
    if not path.is_file():
        return names
    with path.open(newline="", encoding="utf-8") as fh:
        reader = csv.reader(fh)
        for row in reader:
            if not row:
                continue
            cell = row[0].strip()
            if not cell or cell.lower() == "name" or cell.startswith("#"):
                continue
            if 2 <= len(cell) <= 48:
                names.append(cell)
    return list(dict.fromkeys(names))


def load_horse_name_pool(custom_path: Path | None = None) -> list[str]:
    """Load bundled CSV roster, or a custom path when provided."""
    path = custom_path or _DEFAULT_CSV
    parsed = _parse_names_csv(path)
    return parsed if len(parsed) >= 6 else HORSE_NAMES.copy()


def _pick_horse_names(pool: list[str], count: int) -> list[str]:
    global _name_cycle_offset
    names = [pool[(_name_cycle_offset + i) % len(pool)] for i in range(count)]
    _name_cycle_offset = (_name_cycle_offset + count) % len(pool)
    fisher_yates_shuffle(names, SECURE_RANDOM)
    return names


def rating_for(horse: RaceHorse) -> float:
    """Points today: class, the rider, the weight, and how the trip suits its way of running."""
    trip = {"front": 7 - horse.distance, "stalker": 0, "closer": horse.distance - 8}[horse.style] * 1.2
    return horse.speed + (horse.jockey_wins - 14) * 0.3 - (horse.weight - 120) * 0.35 + trip


def strength_for(horse: RaceHorse) -> float:
    return math.exp((rating_for(horse) - 88) / 8)


def _form_line(rating: float) -> list[int]:
    """Last five finishes, latest first: better horses have better ones, not perfectly."""
    places = []
    for _ in range(5):
        luck = (SECURE_RANDOM.random() + SECURE_RANDOM.random() - 1) * 4.5
        places.append(max(1, min(9, math.floor(4.6 - (rating - 88) * 0.24 + luck + 0.5))))
    return places


def _generate_race(name_pool: list[str] | None = None) -> RaceCard:
    count = SECURE_RANDOM.randint(MIN_FIELD, MAX_FIELD)
    distance = SECURE_RANDOM.randint(6, 9)
    home = [] if name_pool else SECURE_RANDOM.sample(RESIDENTS, SECURE_RANDOM.randint(1, 2))
    names = _pick_horse_names(name_pool or load_horse_name_pool(), count - len(home))
    runners = [*home, *((name, SECURE_RANDOM.choice(list(STYLES))) for name in names)]
    fisher_yates_shuffle(runners, SECURE_RANDOM)
    riders = SECURE_RANDOM.sample(JOCKEYS, count)
    entries: list[RaceHorse] = []
    for i, (name, style) in enumerate(runners):
        speed = SECURE_RANDOM.randint(78, 98)
        horse = RaceHorse(
            number=i + 1, name=name, style=style, speed=speed, distance=distance,
            jockey=riders[i][0], jockey_wins=riders[i][1],
            weight=116 + math.floor((speed - 78) / 4 + 0.5) + SECURE_RANDOM.randint(0, 4),
        )
        horse.form = _form_line(rating_for(horse))
        entries.append(horse)
    for horse, strength in zip(entries, cap_favourite([strength_for(h) for h in entries]), strict=True):
        horse.strength = strength
    for horse, crowd in zip(entries, crowd_strengths([h.strength for h in entries]), strict=True):
        horse.crowd = crowd
    return RaceCard(SECURE_RANDOM.choice(TRACKS), distance, SECURE_RANDOM.choice(GOINGS), entries)


def _race_market(card: RaceCard) -> Market:
    return Market(harville([h.strength for h in card.entries]), harville([h.crowd for h in card.entries]))


def _simulate_race(card: RaceCard) -> list[int]:
    return [card.entries[i].number for i in draw_order([h.strength for h in card.entries])]


class HorseRacingActivity(Activity):
    info = ActivityInfo(
        id="horse_racing",
        name="Mandalay Racing",
        floor="Racing Pavilion",
        description="Simulated thoroughbred racing — win, place, and show wagers.",
        min_bet=5,
    )

    def run(self, session: PlayerSession, ui) -> None:
        run_window(self, session, ui, Window(
            bets=RACE_BETS,
            generate=lambda: _generate_race(),
            market=_race_market,
            simulate=_simulate_race,
            order=lambda card: card.results,
            heading=lambda card: card.label,
            entry_line=lambda h: (
                f"{h.name}  form {''.join(map(str, h.form))}, {h.weight} lb, "
                f"{h.jockey} ({h.jockey_wins}%), {STYLES[h.style]}"
            ),
            entry_name=lambda h: h.name,
            standing=lambda card, number: card.entries[number - 1].name,
            clear=None,
            pick_tier=pick_stake_tier,
            limits=effective_table_stakes,
            countdown=animate_countdown,
            words={
                "title": "Racing pavilion:", "run": "Run race & settle tickets", "next": "New race card",
                "pick": "Pick a horse:", "off": "And they're off", "order": "FINISH ORDER", "card": "race card",
                "posted": "Fresh race card posted.", "refund": "Racing leave — open tickets returned",
                "session": "Racing", "unit": "race",
            },
        ))
