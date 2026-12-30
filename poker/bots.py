"""The other players at the table.

Each has a style, and each decides from its own cards, the board, the price and
how everyone has bet. Nobody looks at hidden cards. Mirrored in docs/js/holdem/bots.js.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from typing import TYPE_CHECKING

from blackjack.rng import SECURE_RANDOM
from poker.equity import Read, card_code, estimate_equity, starting_percentile

if TYPE_CHECKING:
    from poker.holdem import BettingAction, HoldemPlayer, HoldemTable


@dataclass(frozen=True)
class BotStyle:
    """``range`` scales how many hands they play, ``raise_`` how often a playable hand is
    raised, ``bluff`` how often a weak one is bet, and ``loose`` how far below the price
    they will still call."""

    name: str
    range: float
    raise_: float
    bluff: float
    loose: float


BOT_STYLES: dict[str, BotStyle] = {
    "rock": BotStyle("Tight and careful", 0.62, 0.72, 0.05, -0.03),
    "pro": BotStyle("Tight and aggressive", 0.95, 0.92, 0.2, 0),
    "shark": BotStyle("Loose and aggressive", 1.35, 0.9, 0.3, 0.015),
    "caller": BotStyle("Calls a lot, seldom raises", 1.7, 0.3, 0.04, 0.07),
    "gambler": BotStyle("Here for the action", 2, 0.72, 0.38, 0.05),
}

BOT_ROSTER: list[tuple[str, str]] = [
    ("Nadia", "pro"),
    ("Walt", "rock"),
    ("Priya", "shark"),
    ("Big Lou", "caller"),
    ("Dex", "gambler"),
    ("Marguerite", "rock"),
    ("Tomas", "caller"),
    ("Imani", "pro"),
    ("Cody", "gambler"),
    ("Mei", "shark"),
]

# Hands worth opening with nobody in: tighter with more people still to act.
_OPENING = (0.6, 0.42, 0.34, 0.27, 0.22)


def draw_bots(count: int, seated: Iterable[str] = ()) -> list[tuple[str, str]]:
    """Pick ``count`` (name, style) pairs who are not already seated."""
    seated = set(seated)
    free = [bot for bot in BOT_ROSTER if bot[0] not in seated]
    return SECURE_RANDOM.sample(free, min(count, len(free)))


def _chance(p: float) -> bool:
    return SECURE_RANDOM.random() < p


def _between(low: float, high: float) -> float:
    return low + (high - low) * SECURE_RANDOM.random()


class _Spot:
    """One decision: the table, whose turn it is, and the moves open to them."""

    def __init__(self, table: HoldemTable, player: HoldemPlayer) -> None:
        from poker.holdem import BettingAction

        self.actions = BettingAction
        self.table = table
        self.player = player
        self.style = BOT_STYLES.get(player.style or "", BOT_STYLES["pro"])
        self.legal = table.legal_actions(player)
        self.to_call = min(player.stack, max(0, table.current_bet - player.bet_this_street))
        self.others = [p for p in table.players if p is not player and not p.folded]

    def passive(self) -> tuple[BettingAction, int | None]:
        check = self.actions.CHECK in self.legal
        return (self.actions.CHECK if check else self.actions.CALL), None

    def give_up(self) -> tuple[BettingAction, int | None]:
        check = self.actions.CHECK in self.legal
        return (self.actions.CHECK if check else self.actions.FOLD), None

    def raise_to(self, amount: float) -> tuple[BettingAction, int | None]:
        if self.actions.RAISE not in self.legal:
            return self.passive()
        table, player = self.table, self.player
        most = table.max_raise_to(player)
        # Chips people actually bet: whole small blinds.
        tidy = int(amount / table.small_blind + 0.5) * table.small_blind
        target = max(table.min_raise_to(player), tidy)
        # A bet that leaves only crumbs behind is a shove.
        if target - player.bet_this_street > player.stack * 0.65:
            target = most
        return self.actions.RAISE, min(target, most)

    def equity(self) -> float:
        reads: list[Read] = [p.read for p in self.others]
        return estimate_equity([card_code(c) for c in self.player.hole], [card_code(c) for c in self.table.community], reads)


def decide(table: HoldemTable, player: HoldemPlayer) -> tuple[BettingAction, int | None]:
    """What a bot does now: (action, raise_to), with raise_to set only for a raise."""
    spot = _Spot(table, player)
    return _after_flop(spot) if table.community else _before_flop(spot)


def _before_flop(spot: _Spot) -> tuple[BettingAction, int | None]:
    table, player, style, to_call = spot.table, spot.player, spot.style, spot.to_call
    strength = starting_percentile(*(card_code(c) for c in player.hole))
    behind = sum(not p.all_in and not p.has_acted for p in spot.others)
    open_ = min(0.9, _OPENING[min(behind, len(_OPENING) - 1)] * style.range)

    if table.raises == 0:
        limpers = sum(p.has_acted for p in spot.others)
        size = table.big_blind * (_between(2.3, 3.4) + limpers)
        if strength < open_:
            return spot.raise_to(size) if _chance(style.raise_) else spot.passive()
        # Loose players limp along behind the raise-worthy hands; the small blind is half in already.
        limp = open_ * (1.6 if to_call < table.big_blind else 1) + (0.18 if style.raise_ < 0.5 else 0.04)
        return spot.passive() if strength < limp else spot.give_up()

    # Someone has raised: weigh the price against the hands they would do that with.
    equity = spot.equity()
    price = to_call / (table.pot + to_call)
    committing = to_call >= player.stack * 0.4
    # Money still to come is easier to lose than to win, more so out of position or with a crowd.
    to_come = 0 if committing else 0.05 + 0.015 * len(spot.others) + 0.01 * behind
    fair = 1 / (len(spot.others) + 1)
    strong = equity > fair + (0.18 if table.raises > 1 else 0.11) - style.loose
    if strong and not committing and _chance(style.raise_):
        return spot.raise_to(table.current_bet * _between(2.6, 3.4))
    if strong and committing and equity > 0.56 and _chance(style.raise_):
        return spot.raise_to(table.max_raise_to(player))
    if equity > price + to_come - style.loose:
        return spot.passive()
    light = table.raises == 1 and not committing and strength < open_ * 1.3
    if light and _chance(style.bluff * 0.25):
        return spot.raise_to(table.current_bet * _between(2.6, 3.2))
    return spot.give_up()


def _after_flop(spot: _Spot) -> tuple[BettingAction, int | None]:
    table, player, style, to_call = spot.table, spot.player, spot.style, spot.to_call
    equity = spot.equity()
    pot = table.pot
    rivals = len(spot.others)
    cards_to_come = 5 - len(table.community)
    is_last = all(p.all_in or p.has_acted for p in spot.others)

    if to_call == 0:
        pot_bet = pot * (_between(0.85, 1.1) if _chance(0.2) else _between(0.4, 0.75))
        value = 0.4 + 0.42 / (rivals + 1)
        if equity > value:
            return spot.raise_to(pot_bet) if _chance(style.raise_ * 0.9) else spot.passive()
        crowd = 1.3 if rivals == 1 else 0.6 if rivals == 2 else 0.2
        steal = style.bluff * (1.4 if is_last else 0.8) * crowd
        # Hands with cards to come make better bluffs than middling ones that can just check.
        suited = equity < value - 0.18 or cards_to_come > 0
        return spot.raise_to(pot_bet) if suited and _chance(steal) else spot.passive()

    price = to_call / (pot + to_call)
    committing = to_call >= player.stack * 0.5
    to_come = 0 if committing else 0.015 * cards_to_come
    if equity > 0.72 - style.loose and _chance(style.raise_):
        return spot.raise_to(table.current_bet + (pot + to_call) * _between(0.6, 1))
    if equity > price + to_come - style.loose:
        return spot.passive()
    if not committing and rivals == 1 and table.raises == 1 and _chance(style.bluff * 0.22):
        return spot.raise_to(table.current_bet + (pot + to_call) * _between(0.7, 1))
    return spot.give_up()
