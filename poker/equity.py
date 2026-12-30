"""Chances of winning from public information.

Cards are numbers here (rank 0-12, two to ace, times four plus suit) so hundreds
of deals stay quick. Mirrored in docs/js/holdem/equity.js.
"""

from __future__ import annotations

import random
from collections.abc import Callable, Sequence
from dataclasses import dataclass

from blackjack.cards import Card, Rank, Suit
from blackjack.rng import SECURE_RANDOM

_RANKS = [Rank.TWO, Rank.THREE, Rank.FOUR, Rank.FIVE, Rank.SIX, Rank.SEVEN, Rank.EIGHT,
          Rank.NINE, Rank.TEN, Rank.JACK, Rank.QUEEN, Rank.KING, Rank.ACE]
_SUITS = [Suit.HEARTS, Suit.SPADES, Suit.DIAMONDS, Suit.CLUBS]
_RANK_CODE = {rank: i for i, rank in enumerate(_RANKS)}
_SUIT_CODE = {suit: i for i, suit in enumerate(_SUITS)}
_WHEEL = 0b1000000001111


def card_code(card: Card) -> int:
    return _RANK_CODE[card.rank] * 4 + _SUIT_CODE[card.suit]


def _straight_top(mask: int) -> int:
    for top in range(12, 3, -1):
        if (mask >> (top - 4)) & 31 == 31:
            return top
    return 3 if mask & _WHEEL == _WHEEL else -1


# For every set of ranks: its straight, and its ranks from the top.
_STRAIGHT = [_straight_top(mask) for mask in range(1 << 13)]
_RANKS_DOWN = [tuple(rank for rank in range(12, -1, -1) if mask >> rank & 1) for mask in range(1 << 13)]


def _pack(ranks: Sequence[int], count: int) -> int:
    packed = 0
    for i in range(count):
        packed = packed << 4 | (ranks[i] if i < len(ranks) else 0)
    return packed


def hand_rank(codes: Sequence[int]) -> int:
    """Strength of the best five of up to seven cards. Bigger is better, equal is a tie.

    The class sits above bit 20, in the order of HAND_CLASS_NAMES except that a
    royal flush is the highest straight flush.
    """
    counts = [0] * 13
    suit_masks = [0, 0, 0, 0]
    suit_counts = [0, 0, 0, 0]
    mask = 0
    for code in codes:
        rank, suit = code >> 2, code & 3
        counts[rank] += 1
        mask |= 1 << rank
        suit_masks[suit] |= 1 << rank
        suit_counts[suit] += 1
    flush = next((i for i in range(4) if suit_counts[i] >= 5), -1)
    if flush >= 0 and _STRAIGHT[suit_masks[flush]] >= 0:
        return 8 << 20 | _STRAIGHT[suit_masks[flush]]
    quads = trips = -1
    pairs: list[int] = []
    for rank in _RANKS_DOWN[mask]:
        n = counts[rank]
        if n == 4 and quads < 0:
            quads = rank
        elif n == 3 and trips < 0:
            trips = rank
        elif n >= 2:
            pairs.append(rank)
    if quads >= 0:
        return 7 << 20 | quads << 4 | _pack(_RANKS_DOWN[mask & ~(1 << quads)], 1)
    if trips >= 0 and pairs:
        return 6 << 20 | trips << 4 | pairs[0]
    if flush >= 0:
        return 5 << 20 | _pack(_RANKS_DOWN[suit_masks[flush]], 5)
    if _STRAIGHT[mask] >= 0:
        return 4 << 20 | _STRAIGHT[mask]
    if trips >= 0:
        return 3 << 20 | trips << 8 | _pack(_RANKS_DOWN[mask & ~(1 << trips)], 2)
    if len(pairs) >= 2:
        rest = mask & ~(1 << pairs[0]) & ~(1 << pairs[1])
        return 2 << 20 | pairs[0] << 8 | pairs[1] << 4 | _pack(_RANKS_DOWN[rest], 1)
    if pairs:
        return 1 << 20 | pairs[0] << 12 | _pack(_RANKS_DOWN[mask & ~(1 << pairs[0])], 3)
    return _pack(_RANKS_DOWN[mask], 5)


def _chen_points(high: int, low: int, suited: bool) -> int:
    """Chen's starting-hand points, doubled to stay whole, with small pairs raised to what they win."""
    points = (2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20)[high]
    if high == low:
        return max(14, points * 2)
    gap = high - low - 1
    closed = (0, -2, -4, -8)[gap] if gap < 4 else -10
    return points + (4 if suited else 0) + closed + (2 if gap <= 1 and high < 10 else 0)


def _rank_starting_hands() -> tuple[list[tuple[int, int]], dict[tuple[int, int, bool], float]]:
    kinds = []
    for high in range(13):
        for low in range(high + 1):
            for suited in ([False] if high == low else [True, False]):
                deals = [
                    (high * 4 + a, low * 4 + b)
                    for a in range(4)
                    for b in range(a + 1 if high == low else 0, 4)
                    if high == low or (a == b) == suited
                ]
                order = _chen_points(high, low, suited) * 1000 + high * 20 + low
                kinds.append((order, (high, low, suited), deals))
    kinds.sort(key=lambda kind: -kind[0])
    ranked: list[tuple[int, int]] = []
    percentile = {}
    for _, key, deals in kinds:
        percentile[key] = len(ranked) / 1326
        ranked.extend(deals)
    return ranked, percentile


# Every two-card hand, best first, and the share of all of them that beats each kind.
_RANKED, _PERCENTILE = _rank_starting_hands()


def starting_percentile(a: int, b: int) -> float:
    high, low = max(a >> 2, b >> 2), min(a >> 2, b >> 2)
    return _PERCENTILE[(high, low, high != low and a & 3 == b & 3)]


@dataclass
class Read:
    """How one opponent's betting looks from outside.

    ``width`` is the share of starting hands they would have played this way and
    ``heat`` counts their bets since the flop.
    """

    width: float = 1.0
    heat: int = 0


# Share of a big bettor's hands assumed to be nothing special.
_BLUFF_SHARE = 0.25


def estimate_equity(
    hole: Sequence[int],
    board: Sequence[int],
    rivals: Sequence[Read],
    trials: int = 160,
    rand: Callable[[], float] | None = None,
) -> float:
    """The share of the pot a hand wins on average, from its cards, the board and the betting."""
    rand = rand or random.Random(SECURE_RANDOM.getrandbits(64)).random

    def draw_hand(width: float, gone: set[int]) -> tuple[int, int]:
        plausible = max(6, round(width * len(_RANKED)))
        tries = 0
        while True:
            pair = _RANKED[int(rand() * (plausible if tries < 40 else len(_RANKED)))]
            if pair[0] not in gone and pair[1] not in gone:
                return pair
            tries += 1

    def draw_rival(read: Read, gone: set[int]) -> tuple[int, int]:
        # The harder they have bet, the more plausible hands they get to pick the best of.
        best = draw_hand(read.width, gone)
        if not board or not read.heat or rand() < _BLUFF_SHARE:
            return best
        others = [draw_hand(read.width, gone) for _ in range(read.heat)]
        return max([best, *others], key=lambda pair: hand_rank([*pair, *board]))

    won = 0.0
    for _ in range(trials):
        gone = {*hole, *board}
        hands = []
        for read in rivals:
            hand = draw_rival(read, gone)
            gone.update(hand)
            hands.append(hand)
        full = list(board)
        while len(full) < 5:
            code = int(rand() * 52)
            if code not in gone:
                gone.add(code)
                full.append(code)
        mine = hand_rank([*hole, *full])
        ties = 1
        for hand in hands:
            theirs = hand_rank([*hand, *full])
            if theirs > mine:
                ties = 0
                break
            ties += theirs == mine
        if ties:
            won += 1 / ties
    return won / trials
