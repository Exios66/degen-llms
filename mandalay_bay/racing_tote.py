"""The tote: one probability model for every finishing-order bet, and its prices.

Runners have strengths. The winner is drawn in proportion to strength, then the
runner-up from whoever is left, and so on (Harville's model). Races are run and
bets are priced from that same rule. Prices are cents returned on a $2 ticket,
stake included, rounded down to the dime. Mirrored in docs/js/racing-tote.js.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass

from blackjack.rng import SECURE_RANDOM

TAKEOUT = {"win": 0.16, "place": 0.16, "show": 0.16, "clear": 0.16, "exacta": 0.18, "quinella": 0.18, "trifecta": 0.19}
BET_LABELS = {
    "win": "Win", "place": "Place (top 2)", "show": "Show (top 3)", "clear": "Clear round (0 faults)",
    "exacta": "Exacta (first two, in order)", "quinella": "Quinella (first two, either order)",
    "trifecta": "Trifecta (first three, in order)",
}
PICKS = {"win": 1, "place": 1, "show": 1, "clear": 1, "exacta": 2, "quinella": 2, "trifecta": 3}

MIN_PAYOFF = 210
#: No ticket is ever worth more than this share of its price, whatever the crowd does.
BEST_VALUE = 0.95


@dataclass
class Model:
    """Exact chances for a field. Runners are indexed from 0."""

    win: list[float]
    place: list[float]
    show: list[float]
    exacta: Callable[[int, int], float]
    trifecta: Callable[[int, int, int], float] | None = None
    clear: list[float] | None = None


def harville(strengths: Sequence[float]) -> Model:
    total = sum(strengths)
    p = [s / total for s in strengths]
    field = range(len(p))

    def exacta(i: int, j: int) -> float:
        return 0.0 if i == j else p[i] * p[j] / (1 - p[i])

    def trifecta(i: int, j: int, k: int) -> float:
        return 0.0 if len({i, j, k}) < 3 else exacta(i, j) * p[k] / (1 - p[i] - p[j])

    second = [sum(exacta(j, i) for j in field) for i in field]
    third = [sum(trifecta(a, b, i) for a in field for b in field) for i in field]
    return Model(
        win=p,
        place=[p[i] + second[i] for i in field],
        show=[p[i] + second[i] + third[i] for i in field],
        exacta=exacta,
        trifecta=trifecta,
    )


def bet_chance(model: Model, bet_type: str, picks: Sequence[int]) -> float:
    if bet_type == "exacta":
        return model.exacta(picks[0], picks[1])
    if bet_type == "quinella":
        return model.exacta(picks[0], picks[1]) + model.exacta(picks[1], picks[0])
    if bet_type == "trifecta":
        return model.trifecta(*picks)
    return getattr(model, bet_type)[picks[0]]


def payoff_per2(bet_type: str, crowd: float, truth: float | None = None) -> int:
    """Cents back on $2. ``crowd`` sets the price; ``truth`` only caps it."""
    share = min((1 - TAKEOUT[bet_type]) / crowd, BEST_VALUE / (crowd if truth is None else truth))
    return max(MIN_PAYOFF, math.floor(share * 20 + 1e-9) * 10)


def ticket_return(amount: int, per2: int) -> int:
    """Whole chips back on a winning ticket."""
    return (amount * per2 + 100) // 200


def crowd_strengths(strengths: Sequence[float]) -> list[float]:
    """How the money goes on: a slight lean to longshots, and up to 3% either way."""
    return [s**0.98 * (0.97 + 0.06 * SECURE_RANDOM.random()) for s in strengths]


def cap_favourite(strengths: Sequence[float]) -> list[float]:
    """Class limits: no runner may win more than 45% of the time."""
    top = max(range(len(strengths)), key=lambda i: strengths[i])
    limit = (sum(strengths) - strengths[top]) * 0.45 / 0.55
    return [min(s, limit) if i == top else s for i, s in enumerate(strengths)]


def draw_order(strengths: Sequence[float]) -> list[int]:
    """Draw a finishing order, as indexes into ``strengths``."""
    left = list(enumerate(strengths))
    order: list[int] = []
    while left:
        roll = SECURE_RANDOM.random() * sum(s for _, s in left)
        at = len(left) - 1
        for i, (_, strength) in enumerate(left):
            roll -= strength
            if roll < 0:
                at = i
                break
        order.append(left.pop(at)[0])
    return order


def payoff_text(per2: int) -> str:
    return f"${per2 / 100:,.2f}"


def ticket_wins(bet_type: str, picks: Sequence[int], order: Sequence[int]) -> bool:
    """Does a ticket on these entry numbers win for this finishing order?"""
    if bet_type == "quinella":
        return len(set(picks)) == 2 and set(picks) == set(order[:2])
    if bet_type in ("exacta", "trifecta"):
        return list(order[: len(picks)]) == list(picks)
    return picks[0] in order[: {"win": 1, "place": 2, "show": 3}[bet_type]]


class Market:
    """Chances and prices for one card. Picks are entry numbers, from 1."""

    def __init__(self, truth: Model, crowd: Model | None = None) -> None:
        self.truth = truth
        self.crowd = crowd or truth

    def chance(self, bet_type: str, picks: Iterable[int]) -> float:
        return bet_chance(self.truth, bet_type, [n - 1 for n in picks])

    def price(self, bet_type: str, picks: Iterable[int]) -> int:
        index = [n - 1 for n in picks]
        return payoff_per2(bet_type, bet_chance(self.crowd, bet_type, index), bet_chance(self.truth, bet_type, index))
