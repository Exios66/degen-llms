"""The two optional bets beside the main circle: Perfect Pairs and 21+3.

Both are decided by the first cards out of the shoe, before anyone acts.
Mirrored in docs/js/blackjack/side_bets.js.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass

from blackjack.cards import Card, Rank, Suit

_ORDER = {rank: i for i, rank in enumerate(Rank)}
_RED = {Suit.HEARTS, Suit.DIAMONDS}


@dataclass(frozen=True)
class SideBetLine:
    id: str
    name: str
    pays: int


@dataclass(frozen=True)
class SideBet:
    id: str
    name: str
    # How many of (first card, second card, dealer's upcard) decide the bet.
    uses: int
    kind: Callable[[Sequence[Card]], str | None]
    paytable: tuple[SideBetLine, ...]

    def hit(self, cards: Sequence[Card]) -> SideBetLine | None:
        """The paytable line the cards land on, or None when the bet loses."""
        kind = self.kind(cards[: self.uses])
        return next((line for line in self.paytable if line.id == kind), None)


def _pair_kind(cards: Sequence[Card]) -> str | None:
    a, b = cards
    if a.rank != b.rank:
        return None
    if a.suit == b.suit:
        return "perfect"
    return "coloured" if (a.suit in _RED) == (b.suit in _RED) else "mixed"


def _poker_kind(cards: Sequence[Card]) -> str | None:
    flush = len({card.suit for card in cards}) == 1
    if len({card.rank for card in cards}) == 1:
        return "suited_trips" if flush else "trips"
    low, mid, high = sorted(_ORDER[card.rank] for card in cards)
    if (mid == low + 1 and high == mid + 1) or (low, mid, high) == (0, 11, 12):
        return "straight_flush" if flush else "straight"
    return "flush" if flush else None


SIDE_BETS: dict[str, SideBet] = {
    "pairs": SideBet("pairs", "Perfect Pairs", 2, _pair_kind, (
        SideBetLine("perfect", "Perfect pair", 25),
        SideBetLine("coloured", "Coloured pair", 12),
        SideBetLine("mixed", "Mixed pair", 6),
    )),
    "poker": SideBet("poker", "21+3", 3, _poker_kind, (
        SideBetLine("suited_trips", "Suited trips", 100),
        SideBetLine("straight_flush", "Straight flush", 40),
        SideBetLine("trips", "Three of a kind", 30),
        SideBetLine("straight", "Straight", 10),
        SideBetLine("flush", "Flush", 5),
    )),
}
