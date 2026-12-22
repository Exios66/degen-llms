"""Single-zero roulette: every spot on the layout and how a spin settles.

Mirrors docs/js/roulette.js; tests/test_wheel_dice_parity.py compares the two.
"""

from __future__ import annotations

from dataclasses import dataclass

from blackjack.rng import SECURE_RANDOM

RED_NUMBERS = {
    1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
}

#: What each kind of bet pays, to one.
PAYOUTS = {
    "straight": 35, "split": 17, "street": 11, "trio": 11, "corner": 8,
    "four": 8, "line": 5, "column": 2, "dozen": 2, "even": 1,
}

_GRID = range(1, 37)


@dataclass(frozen=True, slots=True)
class RouletteBet:
    kind: str
    label: str
    payout: int
    numbers: frozenset[int]
    group: str = ""
    inside: bool = False


def _outside(kind: str, label: str, group: str, numbers) -> RouletteBet:
    return RouletteBet(kind, label, PAYOUTS[group], frozenset(numbers), group)


#: The single number, then every bet outside the grid. All but the first lose on zero.
BET_TYPES: list[RouletteBet] = [
    RouletteBet("straight", "Single number", PAYOUTS["straight"], frozenset(), "straight", True),
    _outside("red", "Red", "even", RED_NUMBERS),
    _outside("black", "Black", "even", (n for n in _GRID if n not in RED_NUMBERS)),
    _outside("odd", "Odd", "even", (n for n in _GRID if n % 2 == 1)),
    _outside("even", "Even", "even", (n for n in _GRID if n % 2 == 0)),
    _outside("low", "1 to 18", "even", range(1, 19)),
    _outside("high", "19 to 36", "even", range(19, 37)),
    _outside("dozen1", "First dozen", "dozen", range(1, 13)),
    _outside("dozen2", "Second dozen", "dozen", range(13, 25)),
    _outside("dozen3", "Third dozen", "dozen", range(25, 37)),
    _outside("column1", "First column", "column", (n for n in _GRID if n % 3 == 1)),
    _outside("column2", "Second column", "column", (n for n in _GRID if n % 3 == 2)),
    _outside("column3", "Third column", "column", (n for n in _GRID if n % 3 == 0)),
]


def _build_spots() -> dict[str, RouletteBet]:
    spots: dict[str, RouletteBet] = {}

    def inside(kind: str, *numbers: int) -> None:
        joined = ", ".join(map(str, numbers))
        spots[f"{kind}:{'-'.join(map(str, numbers))}"] = RouletteBet(
            kind, f"{kind.capitalize()} {joined}", PAYOUTS[kind], frozenset(numbers), kind, True
        )

    for n in range(37):
        inside("straight", n)
    for n in (1, 2, 3):
        inside("split", 0, n)
    for n in _GRID:
        if n % 3:
            inside("split", n, n + 1)
        if n <= 33:
            inside("split", n, n + 3)
    inside("trio", 0, 1, 2)
    inside("trio", 0, 2, 3)
    inside("four", 0, 1, 2, 3)
    for n in range(1, 35, 3):
        inside("street", n, n + 1, n + 2)
        if n > 31:
            continue
        inside("line", *range(n, n + 6))
        inside("corner", n, n + 1, n + 3, n + 4)
        inside("corner", n + 1, n + 2, n + 4, n + 5)
    for bet in BET_TYPES[1:]:
        spots[bet.kind] = bet
    return spots


#: Every place a chip can go, by id: "straight:17", "split:17-20", "red", "column2".
SPOTS = _build_spots()


def spin_wheel() -> int:
    """European roulette: 0 plus 1 to 36."""
    return SECURE_RANDOM.randrange(0, 37)


def wheel_color(number: int) -> str:
    if number == 0:
        return "green"
    return "red" if number in RED_NUMBERS else "black"


def append_spin_history(
    history: list[tuple[int, str]],
    number: int,
    *,
    limit: int = 60,
) -> list[tuple[int, str]]:
    """Newest-first spin history for the results board."""
    return [(number, wheel_color(number)), *history][:limit]


def resolve_bet(
    bet: RouletteBet,
    amount: int,
    number: int,
    straight_pick: int | None = None,
    *,
    la_partage: bool = False,
) -> tuple[int, str]:
    """Everything handed back on one bet, stake included, and why.

    Under la partage an even-money bet gets half its stake back when zero lands.
    """
    numbers = bet.numbers or ({straight_pick} if straight_pick is not None else set())
    if number in numbers:
        return amount * (bet.payout + 1), f"Winner! {bet.label} pays {bet.payout} to 1"
    if la_partage and number == 0 and bet.group == "even":
        return amount // 2, f"{bet.label} gets half back on zero"
    return 0, f"{bet.label} loses"


def settle_spin(bets: dict[str, int], number: int, *, la_partage: bool = False) -> list[tuple[str, int, int, str]]:
    """Settle every chip on the layout: (spot id, stake, handed back, reason)."""
    return [
        (spot_id, stake, *resolve_bet(SPOTS[spot_id], stake, number, la_partage=la_partage))
        for spot_id, stake in bets.items()
    ]


def layout_problem(bets: dict[str, int], *, min_bet: int, balance: int) -> str | None:
    """Why a layout cannot be spun, or None when it can.

    As on a real table, each outside bet has to meet the minimum alone; inside
    bets only have to together.
    """
    inside_total = 0
    for spot_id, amount in bets.items():
        spot = SPOTS.get(spot_id)
        if spot is None or not isinstance(amount, int) or isinstance(amount, bool) or amount <= 0:
            return "Bets are whole chips on a marked spot."
        if spot.inside:
            inside_total += amount
        elif amount < min_bet:
            return f"{spot.label} needs at least ${min_bet:,}."
    if not bets:
        return "Put a chip on the layout first."
    if inside_total and inside_total < min_bet:
        return f"Bets on the numbers need at least ${min_bet:,} between them."
    if sum(bets.values()) > balance:
        return "You do not have the chips for that layout."
    return None
