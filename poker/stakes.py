"""Blinds and buy-ins for each stake tier. Mirrored in docs/js/holdem/stakes.js."""

from __future__ import annotations

from dataclasses import dataclass

HOLDEM_BLINDS: dict[str, list[tuple[int, int]]] = {
    "penny": [(1, 2)],
    "standard": [(2, 5), (5, 10)],
    "high_limit": [(5, 10), (10, 25), (25, 50)],
    "401k_contribution": [(10, 25), (25, 50), (50, 100)],
    "no_limit": [(50, 100), (100, 200), (500, 1000), (1000, 2000)],
}

MIN_BUY_IN_BLINDS = 20
USUAL_BUY_IN_BLINDS = 100
MAX_BUY_IN_BLINDS = 200
# A player who cannot cover the minimum may still sit with this many big blinds.
_SHORT_BUY_IN_BLINDS = 5

_ALL_BLINDS = [
    (1, 2), (2, 5), (5, 10), (10, 25), (25, 50), (50, 100), (100, 200), (500, 1000), (1000, 2000),
]


@dataclass(frozen=True)
class HoldemGame:
    small_blind: int
    big_blind: int
    min: int | None  # None when the player cannot sit down
    max: int
    usual: int | None


def holdem_games(tier_id: str | None, balance: int, floor: int = 0) -> list[HoldemGame]:
    """The games on offer, each with the buy-in range the player can meet."""
    games = []
    for small_blind, big_blind in HOLDEM_BLINDS.get(tier_id or "", _ALL_BLINDS):
        house_min = max(floor, big_blind * MIN_BUY_IN_BLINDS)
        most = min(balance, max(house_min, big_blind * MAX_BUY_IN_BLINDS))
        short = max(floor, big_blind * _SHORT_BUY_IN_BLINDS)
        least = house_min if balance >= house_min else balance if balance >= short else None
        usual = None if least is None else min(most, max(least, big_blind * USUAL_BUY_IN_BLINDS))
        games.append(HoldemGame(small_blind, big_blind, least, most, usual))
    return games


def suggested_game(games: list[HoldemGame], balance: int) -> HoldemGame | None:
    """The biggest game whose full buy-in is at most a tenth of the chips."""
    open_games = [game for game in games if game.min is not None]
    affordable = [game for game in open_games if game.big_blind * USUAL_BUY_IN_BLINDS <= balance / 10]
    return (affordable or open_games[:1] or [None])[-1]
