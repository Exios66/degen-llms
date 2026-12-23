"""Dressage and show jumping: who enters, how a test or a round goes, and what the
tote pays. Mirrored in docs/js/equestrian.js."""
from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.activities.tote_window import Window, run_window
from mandalay_bay.racing_tote import Market, Model, cap_favourite, crowd_strengths, draw_order, harville
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier
from mandalay_bay.terminal_fx import animate_countdown

# ── Dressage ──────────────────────────────────────────────────────────────────

DRESSAGE_RIDERS = [
    ("Isabelle Fontaine", "Éclat du Soir"),
    ("Klaus von Reiter", "Silbersturm"),
    ("Sofia Ramirez", "Fuego Dorado"),
    ("Emma Blackwell", "Midnight Sonata"),
    ("Henrik Larsson", "Kronborg Prince"),
    ("Yuki Tanaka", "Sakura Waltz"),
    ("Olivia Hartford", "Royal Minuet"),
    ("Marco Bellini", "Venezia Danza"),
]

MOVEMENTS = {
    "extendedTrot": "extended trot", "halfPass": "half-pass", "passage": "passage", "piaffe": "piaffe",
    "tempi": "tempi changes", "pirouette": "canter pirouette", "centreline": "final centreline", "walk": "extended walk",
}
DRESSAGE_LEVELS = {
    "Grand Prix": ("extendedTrot", "halfPass", "passage", "piaffe", "tempi", "pirouette", "centreline"),
    "Grand Prix Spécial": ("extendedTrot", "walk", "passage", "piaffe", "halfPass", "tempi", "centreline"),
    "Grand Prix Freestyle": ("passage", "halfPass", "pirouette", "extendedTrot", "tempi", "piaffe", "centreline"),
}
DRESSAGE_ARENAS = ("Mandalay Grand Arena", "Pavilion Dressage Ring", "Indoor Arena A")
DRESSAGE_BETS = ("win", "place", "show", "exacta", "quinella")
#: Seven movements, five judges, ten marks each in halves.
FULL_MARKS = 7 * 5 * 20


@dataclass
class DressageEntry:
    number: int
    rider: str
    horse: str
    ability: float  # the average test this pair would ride, in percent
    last: list[float]
    best: str
    worst: str
    strength: float = 0.0
    crowd: float = 0.0


@dataclass
class DressageCard:
    level: str
    arena: str
    entries: list[DressageEntry]
    results: list[int] | None = None
    scores: dict[int, float] | None = None


def dressage_strength(ability: float) -> float:
    return math.exp((ability - 74) / 4.6)


def _two_rolls() -> float:
    """Between -1 and 1, mostly near nothing."""
    return SECURE_RANDOM.random() + SECURE_RANDOM.random() - 1


def _generate_dressage() -> DressageCard:
    level = SECURE_RANDOM.choice(list(DRESSAGE_LEVELS))
    entries: list[DressageEntry] = []
    for i, (rider, horse) in enumerate(SECURE_RANDOM.sample(DRESSAGE_RIDERS, SECURE_RANDOM.randint(5, 6))):
        ability = 69 + SECURE_RANDOM.randint(0, 100) / 10
        best, worst = SECURE_RANDOM.sample(DRESSAGE_LEVELS[level], 2)
        last = [round(ability + _two_rolls() * 5, 1) for _ in range(3)]
        entries.append(DressageEntry(i + 1, rider, horse, ability, last, best, worst))
    for entry, strength in zip(entries, cap_favourite([dressage_strength(e.ability) for e in entries]), strict=True):
        entry.strength = strength
    for entry, crowd in zip(entries, crowd_strengths([e.strength for e in entries]), strict=True):
        entry.crowd = crowd
    return DressageCard(level, SECURE_RANDOM.choice(DRESSAGE_ARENAS), entries)


def _dressage_market(card: DressageCard) -> Market:
    return Market(harville([e.strength for e in card.entries]), harville([e.crowd for e in card.entries]))


def _simulate_dressage(card: DressageCard) -> list[int]:
    """Entry numbers, highest score first. The order is drawn, then the scores that produced it."""
    order = draw_order([e.strength for e in card.entries])
    totals = sorted((math.floor((e.ability + _two_rolls() * 4) / 100 * FULL_MARKS + 0.5) for e in card.entries), reverse=True)
    for i in range(1, len(totals)):
        totals[i] = min(totals[i], totals[i - 1] - SECURE_RANDOM.randint(2, 5))
    card.scores = {card.entries[index].number: total / FULL_MARKS * 100 for index, total in zip(order, totals, strict=True)}
    return [card.entries[index].number for index in order]


class DressageActivity(Activity):
    info = ActivityInfo(
        id="dressage",
        name="Dressage Arena",
        floor="Equestrian Arena",
        description="Five judges mark every movement. Bet on the horse and rider they place highest.",
        min_bet=5,
    )

    def run(self, session: PlayerSession, ui) -> None:
        def standing(card: DressageCard, number: int) -> str:
            entry = card.entries[number - 1]
            return f"{entry.rider} / {entry.horse}  {card.scores[number]:.3f}%"

        run_window(self, session, ui, Window(
            bets=DRESSAGE_BETS,
            generate=lambda: _generate_dressage(),
            market=_dressage_market,
            simulate=_simulate_dressage,
            order=lambda card: card.results,
            heading=lambda card: f"{card.level} — {card.arena}",
            entry_line=lambda e: (
                f"{e.rider} / {e.horse}  last {', '.join(f'{v:.1f}' for v in e.last)}; "
                f"shines at the {MOVEMENTS[e.best]}, struggles with the {MOVEMENTS[e.worst]}"
            ),
            entry_name=lambda e: e.rider,
            standing=standing,
            clear=None,
            pick_tier=pick_stake_tier,
            limits=effective_table_stakes,
            countdown=animate_countdown,
            words={
                "title": "Dressage arena:", "run": "Run test & settle tickets", "next": "New entry list",
                "pick": "Pick a rider:", "off": "Judges scoring", "order": "FINAL STANDINGS", "card": "entry list",
                "posted": "New entry list posted.", "refund": "Dressage leave: open tickets returned",
                "session": "Dressage", "unit": "event",
            },
        ))


# ── Show Jumping ──────────────────────────────────────────────────────────────

JUMPER_RIDERS = [
    ("Claudia Mercer", "Firefly"),
    ("Jan de Vries", "Dutch Courage"),
    ("Amara Osei", "Golden Horizon"),
    ("Lucas Bertrand", "Vent du Nord"),
    ("Priya Sharma", "Maharaja"),
    ("Caitlin O'Brien", "Irish Storm"),
    ("Tomas Kowalski", "Warsaw Knight"),
    ("Rin Nakamura", "Hayabusa"),
]
JUMPER_COURSES = ("Mandalay Grand Prix Course", "Pavilion Jumper Ring", "Open Derby Field")
JUMPER_BETS = ("win", "place", "show", "clear", "exacta")
FENCE_COUNT = 12
JUMP_OFF_FENCES = 6

#: Clocks run in ticks of a twentieth of a second.
TICK = 20
TIME_ALLOWED = 72 * TICK
ROUND_SPREAD = 60
JUMP_OFF_SPREAD = 50
JUMP_OFF_CARE = 0.015
REFUSAL_SHARE = 0.15
REFUSAL_DELAY = 6 * TICK


@dataclass
class JumperEntry:
    number: int
    rider: str
    horse: str
    clear_rate: float  # chance of jumping any one fence clean
    pace: int
    jump_off_pace: int
    last: list[int]


@dataclass
class JumperResult:
    entry_number: int
    faults: int  # 4 a rail or a stop, 1 for each second over the time allowed
    ticks: int
    jump_off: tuple[int, int] | None = None  # faults and ticks

    @property
    def time_seconds(self) -> float:
        return self.ticks / TICK

    @property
    def sort_key(self) -> tuple[int, int]:
        if self.faults:
            return (_fault_key(self.faults, self.ticks), self.entry_number)
        return (_clear_key(*self.jump_off) if self.jump_off else 0, self.entry_number)


@dataclass
class JumperCard:
    course: str
    entries: list[JumperEntry]
    results: list[JumperResult] | None = None


def _clear_key(faults: int, ticks: int) -> int:
    return faults * 2000 + ticks


def _fault_key(faults: int, ticks: int) -> int:
    return 1_000_000 + faults * 10_000 + ticks


def _time_faults(ticks: int) -> int:
    return max(0, math.ceil((ticks - TIME_ALLOWED) / TICK))


def _generate_jumper() -> JumperCard:
    entries: list[JumperEntry] = []
    for i, (rider, horse) in enumerate(SECURE_RANDOM.sample(JUMPER_RIDERS, SECURE_RANDOM.randint(5, 6))):
        clear_rate = 0.885 + SECURE_RANDOM.randint(0, 80) / 1000
        entries.append(JumperEntry(
            number=i + 1, rider=rider, horse=horse, clear_rate=clear_rate,
            pace=SECURE_RANDOM.randint(66 * TICK, 70 * TICK),
            jump_off_pace=SECURE_RANDOM.randint(36 * TICK, 41 * TICK),
            last=[4 * sum(SECURE_RANDOM.random() > clear_rate for _ in range(FENCE_COUNT)) for _ in range(5)],
        ))
    return JumperCard(SECURE_RANDOM.choice(JUMPER_COURSES), entries)


def _clock(centre: int, spread: int) -> Iterator[tuple[int, float]]:
    """Chance of each time that is two even rolls either side of ``centre``."""
    ways = (spread + 1) ** 2
    for d in range(-spread, spread + 1):
        yield centre + d, (spread + 1 - abs(d)) / ways


def _binomial(n: int, p: float) -> list[float]:
    return [math.comb(n, k) * p**k * (1 - p) ** (n - k) for k in range(n + 1)]


def _outcomes(entry: JumperEntry) -> tuple[dict[int, float], float]:
    """Every way an entry's day can go, as sort key to chance, plus its chance of a clear round."""
    keys: dict[int, float] = {}
    clear = 0.0
    for down, p_down in enumerate(_binomial(FENCE_COUNT, 1 - entry.clear_rate)):
        clean = (1 - REFUSAL_SHARE) ** down
        for refused, p in ((0, p_down * clean), (1, p_down * (1 - clean))):
            if p < 1e-12:
                continue
            for ticks, p_ticks in _clock(entry.pace + refused * REFUSAL_DELAY, ROUND_SPREAD):
                faults = down * 4 + _time_faults(ticks)
                if faults:
                    key = _fault_key(faults, ticks)
                    keys[key] = keys.get(key, 0.0) + p * p_ticks
                else:
                    clear += p * p_ticks
    for down, p_down in enumerate(_binomial(JUMP_OFF_FENCES, 1 - entry.clear_rate + JUMP_OFF_CARE)):
        for ticks, p_ticks in _clock(entry.jump_off_pace, JUMP_OFF_SPREAD):
            key = _clear_key(down * 4, ticks)
            keys[key] = keys.get(key, 0.0) + clear * p_down * p_ticks
    return keys, clear


def jumper_model(card: JumperCard) -> Model:
    """Exact chances: walk every possible result from best to worst, keeping the
    chance that each rival is still behind it. A dead heat goes to the earlier number."""
    n = len(card.entries)
    runs = [_outcomes(e) for e in card.entries]
    events = sorted((key * 8 + i, p, i) for i, (keys, _) in enumerate(runs) for key, p in keys.items())
    behind = [1.0] * n
    win, place, show = [0.0] * n, [0.0] * n, [0.0] * n
    pair = [[0.0] * n for _ in range(n)]
    for _, p, i in events:
        first, second, third = 1.0, 0.0, 0.0
        for j in range(n):
            if j == i:
                continue
            ahead = 1 - behind[j]
            third = third * behind[j] + second * ahead
            second = second * behind[j] + first * ahead
            first *= behind[j]
            others = p * ahead
            for k in range(n):
                if k not in (i, j):
                    others *= behind[k]
            pair[j][i] += others
        win[i] += p * first
        place[i] += p * (first + second)
        show[i] += p * (first + second + third)
        behind[i] -= p
    return Model(win=win, place=place, show=show, clear=[clear for _, clear in runs], exacta=lambda a, b: 0.0 if a == b else pair[a][b])


def _roll_clock(centre: int, spread: int) -> int:
    return centre + SECURE_RANDOM.randint(0, spread) + SECURE_RANDOM.randint(0, spread) - spread


def _ride_round(entry: JumperEntry) -> JumperResult:
    down = 0
    refused = False
    for _ in range(FENCE_COUNT):
        if SECURE_RANDOM.random() < entry.clear_rate:
            continue
        down += 1
        refused = refused or SECURE_RANDOM.random() < REFUSAL_SHARE
    ticks = _roll_clock(entry.pace + refused * REFUSAL_DELAY, ROUND_SPREAD)
    return JumperResult(entry.number, down * 4 + _time_faults(ticks), ticks)


def _ride_jump_off(entry: JumperEntry) -> tuple[int, int]:
    down = sum(SECURE_RANDOM.random() >= entry.clear_rate - JUMP_OFF_CARE for _ in range(JUMP_OFF_FENCES))
    return down * 4, _roll_clock(entry.jump_off_pace, JUMP_OFF_SPREAD)


def _simulate_jumper(card: JumperCard) -> list[JumperResult]:
    """Two or more clear rounds go to a jump-off against the clock."""
    results = [_ride_round(e) for e in card.entries]
    clears = [r for r in results if r.faults == 0]
    if len(clears) > 1:
        for result in clears:
            result.jump_off = _ride_jump_off(card.entries[result.entry_number - 1])
    return sorted(results, key=lambda r: r.sort_key)


class JumperActivity(Activity):
    info = ActivityInfo(
        id="jumper",
        name="Show Jumping",
        floor="Equestrian Arena",
        description="Show jumping against the clock. Bet on clear rounds and podium finishes.",
        min_bet=5,
    )

    def run(self, session: PlayerSession, ui) -> None:
        def standing(card: JumperCard, number: int) -> str:
            entry = card.entries[number - 1]
            result = next(r for r in card.results if r.entry_number == number)
            text = f"{entry.rider} / {entry.horse}  {'Clear' if result.faults == 0 else f'{result.faults} faults'}  {result.time_seconds:.2f}s"
            if result.jump_off:
                faults, ticks = result.jump_off
                text += f", jump-off {faults} faults in {ticks / TICK:.2f}s"
            return text

        run_window(self, session, ui, Window(
            bets=JUMPER_BETS,
            generate=lambda: _generate_jumper(),
            market=lambda card: Market(jumper_model(card)),
            simulate=_simulate_jumper,
            order=lambda card: [r.entry_number for r in card.results],
            heading=lambda card: f"{card.course} — {len(card.entries)} competitors, {FENCE_COUNT} fences, {TIME_ALLOWED // TICK} seconds allowed",
            entry_line=lambda e: f"{e.rider} / {e.horse}  last five {' '.join(map(str, e.last))}, usually {e.pace / TICK:.0f}s",
            entry_name=lambda e: e.rider,
            standing=standing,
            clear=lambda card: {r.entry_number for r in card.results if r.faults == 0},
            pick_tier=pick_stake_tier,
            limits=effective_table_stakes,
            countdown=animate_countdown,
            words={
                "title": "Show jumping:", "run": "Run course & settle tickets", "next": "New draw",
                "pick": "Pick a rider:", "off": "Course running", "order": "FINAL STANDINGS", "card": "entry list",
                "posted": "New draw posted.", "refund": "Jumper leave: open tickets returned",
                "session": "Jumper", "unit": "event",
            },
        ))
