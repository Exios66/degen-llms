"""Basic strategy for this table: four to eight decks, double any two cards,
double after a split, late surrender, dealer peeks. Only the soft 17 rule varies.
Mirrored in docs/js/blackjack/strategy.js.

Each play is an ordered wish list: the first legal action is the one to make.
"""

from __future__ import annotations

from blackjack.cards import RANK_VALUES, Card, Rank
from blackjack.rules import Action

_DOUBLE_OR_HIT = [Action.DOUBLE, Action.HIT]
_DOUBLE_OR_STAND = [Action.DOUBLE, Action.STAND]
_SURRENDER_OR_HIT = [Action.SURRENDER, Action.HIT]


def _hard_play(total: int, dealer: int, h17: bool) -> list[Action]:
    if total >= 18:
        return [Action.STAND]
    if total == 17:
        return [Action.SURRENDER, Action.STAND] if dealer == 11 and h17 else [Action.STAND]
    if total == 16 and dealer >= 9:
        return _SURRENDER_OR_HIT
    if total == 15 and (dealer == 10 or (dealer == 11 and h17)):
        return _SURRENDER_OR_HIT
    if total >= 13:
        return [Action.STAND] if dealer <= 6 else [Action.HIT]
    if total == 12:
        return [Action.STAND] if 4 <= dealer <= 6 else [Action.HIT]
    if total == 11:
        return _DOUBLE_OR_HIT if dealer <= 10 or h17 else [Action.HIT]
    if total == 10:
        return _DOUBLE_OR_HIT if dealer <= 9 else [Action.HIT]
    if total == 9:
        return _DOUBLE_OR_HIT if 3 <= dealer <= 6 else [Action.HIT]
    return [Action.HIT]


def _soft_play(total: int, dealer: int, h17: bool) -> list[Action]:
    if total >= 20:
        return [Action.STAND]
    if total == 19:
        return _DOUBLE_OR_STAND if dealer == 6 and h17 else [Action.STAND]
    if total == 18:
        if (2 if h17 else 3) <= dealer <= 6:
            return _DOUBLE_OR_STAND
        return [Action.STAND] if dealer <= 8 else [Action.HIT]
    weakest = {17: 3, 16: 4, 15: 4, 14: 5, 13: 5}.get(total, 7)
    return _DOUBLE_OR_HIT if weakest <= dealer <= 6 else [Action.HIT]


def _splits(value: int, dealer: int) -> bool:
    """Whether to split, before falling back to playing the pair as a total."""
    if value in (11, 8):
        return True
    if value == 9:
        return dealer <= 9 and dealer != 7
    if value in (7, 3, 2):
        return dealer <= 7
    if value == 6:
        return dealer <= 6
    if value == 4:
        return dealer in (5, 6)
    return False


def basic_strategy_action(
    total: int,
    dealer_up: Card,
    *,
    is_soft: bool,
    is_pair: bool,
    pair_rank: Rank | None,
    legal: set[Action],
    hits_soft_17: bool = True,
) -> Action:
    dealer = dealer_up.value
    wishes: list[Action] = []
    if is_pair and pair_rank is not None:
        value = RANK_VALUES[pair_rank]
        if value == 8 and dealer == 11 and hits_soft_17:
            wishes.append(Action.SURRENDER)
        if _splits(value, dealer):
            wishes.append(Action.SPLIT)
    wishes += (_soft_play if is_soft else _hard_play)(total, dealer, hits_soft_17)
    wishes += [Action.HIT, Action.STAND]
    return next((action for action in wishes if action in legal), None) or next(iter(legal))
