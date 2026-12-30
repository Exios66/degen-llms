"""Lottery products: digit draws, the Mega draw and scratch tickets.

Prizes are always worked out from the price charged, so a stake tier changes the
size of a ticket and never its return. Mirrors docs/js/lottery.js.
"""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.rounding import round_half_up
from mandalay_bay.stakes import get_tier_payout_boost

if TYPE_CHECKING:
    from mandalay_bay.session import PlayerSession

MEGA_BALLS = 5
MEGA_BALL_MAX = 70
MEGA_POWERBALL_MAX = 25

# Fixed Mega prizes for 5 chips, by (lucky numbers, Megaball hit). All six is the jackpot.
MEGA_PRIZES = {
    (5, False): 3_000_000,
    (4, True): 200_000,
    (4, False): 10_000,
    (3, True): 3_000,
    (3, False): 100,
    (2, True): 100,
    (2, False): 5,
    (1, True): 10,
    (0, True): 10,
}

# The jackpot on a 5-chip ticket grows a little every draw and stops at the cap.
JACKPOT_POOL = "lottery_mega"
JACKPOT_START = 400_000_000
JACKPOT_CAP = 580_000_000
JACKPOT_GROWTH = (1_000_000, 7_000_000)
JACKPOT_RESET_ONE_IN = 40

_STRAIGHT = {3: 700, 4: 7000}
_BOX = {3: {6: 116, 3: 232}, 4: {24: 290, 12: 580, 6: 1160, 4: 1740}}

PLAYS = {"straight": "Straight, exact order", "box": "Box, any order", "split": "Straight and box, half on each"}


def _pick(ticket_id: str, name: str, digits: int, price: int) -> dict[str, Any]:
    return {
        "id": ticket_id, "name": name, "price": price, "kind": "pick", "digits": digits,
        "description": f"Pick {digits} digits, play them straight or boxed. Up to {_STRAIGHT[digits]:,} for 1.",
    }


def _mega(ticket_id: str, name: str, price: int, prize_mult: int) -> dict[str, Any]:
    return {
        "id": ticket_id, "name": name, "price": price, "kind": "mega", "prize_mult": prize_mult,
        "balls": MEGA_BALLS, "ball_max": MEGA_BALL_MAX, "mega_max": MEGA_POWERBALL_MAX,
        "description": "Five numbers from 70 and a Megaball from 25."
        if prize_mult == 1
        else f"The same Mega draw at {prize_mult} times the price and the prizes.",
    }


def _scratch(ticket_id: str, name: str, price: int, game: str, description: str) -> dict[str, Any]:
    return {"id": ticket_id, "name": name, "price": price, "kind": "scratch", "game": game, "description": description}


TICKET_TYPES: dict[str, dict[str, Any]] = {
    t["id"]: t
    for t in (
        _pick("pick3", "Strip Pick 3", 3, 2),
        _pick("pick4", "Neon Pick 4", 4, 2),
        _pick("pick3_high", "High Limit Pick 3", 3, 25),
        _pick("pick4_high", "High Limit Pick 4", 4, 25),
        _mega("mega", "Mandalay Mega", 5, 1),
        _mega("mega_high", "High Limit Mega", 50, 10),
        _mega("mega_salon", "Salon Mega", 500, 100),
        _scratch("scratch_gold", "Gold Rush", 5, "match3", "Find three matching amounts and win that amount."),
        _scratch("scratch_wild", "Wild Cards", 10, "beat", "Beat the house card in any hand and win that hand's prize."),
        _scratch("scratch_platinum", "Platinum Skyline", 50, "numbers", "Match a winning number and win the amount under yours."),
        _scratch("scratch_diamond", "Diamond Vault", 250, "bonus", "Match a vault number, then multiply by the bonus spot."),
    )
}

TICKET_ORDER = [
    "pick3", "pick4", "mega", "scratch_gold", "scratch_wild", "pick3_high", "pick4_high", "mega_high",
    "scratch_platinum", "mega_salon", "scratch_diamond",
]


@dataclass(frozen=True, slots=True)
class TicketResult:
    ticket_id: str
    name: str
    price: int
    player_picks: list[int]
    draw: list[int]
    win: int
    reason: str
    layout: dict[str, Any] = field(default_factory=dict)


def scaled_ticket_price(base_price: int, tier_id: str | None = None) -> int:
    return max(1, round_half_up(base_price * (get_tier_payout_boost(tier_id) if tier_id else 1)))


def ticket_kind(ticket_id: str) -> str:
    return str(TICKET_TYPES[ticket_id]["kind"])


# Digit draws


def quick_pick_digits(n: int) -> list[int]:
    return [SECURE_RANDOM.randint(0, 9) for _ in range(n)]


def parse_pick_input(raw: str, digits: int) -> list[int] | None:
    cleaned = [int(ch) for ch in raw if ch in "0123456789"]
    return cleaned if len(cleaned) == digits else None


def box_ways(digits: list[int]) -> int:
    """How many different orders a set of digits can come out in."""
    ways = math.factorial(len(digits))
    for count in Counter(digits).values():
        ways //= math.factorial(count)
    return ways


def plays_for(digits: list[int]) -> list[str]:
    """Digits that are all the same have only one order, so they can only be played straight."""
    return list(PLAYS) if box_ways(digits) > 1 else ["straight"]


def digit_pays(digits: list[int], play: str = "straight") -> tuple[int, int]:
    """For-one payouts of a set of digits under a play: (exact order, any other order)."""
    straight = _STRAIGHT[len(digits)]
    box = _BOX[len(digits)].get(box_ways(digits), 0)
    if play == "box" and box:
        return box, box
    if play == "split" and box:
        return (straight + box) // 2, box // 2
    return straight, 0


def score_digits(picks: list[int], draw: list[int], price: int, *, ticket_id: str, play: str = "straight") -> TicketResult:
    name = TICKET_TYPES[ticket_id]["name"]
    exact_pays, box_pays = digit_pays(picks, play)
    exact = picks == draw
    win = price * (exact_pays if exact else box_pays if sorted(picks) == sorted(draw) else 0)
    shown = " ".join(map(str, draw))
    order = "in order" if exact and play != "box" else "in any order"
    reason = f"{name}: {shown} {order} pays ${win:,}" if win else f"{name}: drew {shown}"
    return TicketResult(ticket_id, name, price, picks, draw, win, reason)


def resolve_pick3(picks: list[int], price: int = 2, *, ticket_id: str = "pick3", play: str = "straight") -> TicketResult:
    return score_digits(picks, quick_pick_digits(3), price, ticket_id=ticket_id, play=play)


def resolve_pick4(picks: list[int], price: int = 2, *, ticket_id: str = "pick4", play: str = "straight") -> TicketResult:
    return score_digits(picks, quick_pick_digits(4), price, ticket_id=ticket_id, play=play)


# Mega


def draw_mega() -> tuple[list[int], int]:
    return SECURE_RANDOM.sample(range(1, MEGA_BALL_MAX + 1), MEGA_BALLS), SECURE_RANDOM.randint(1, MEGA_POWERBALL_MAX)


def quick_pick_mega() -> tuple[list[int], int]:
    balls, mega = draw_mega()
    return sorted(balls), mega


def validate_mega_picks(balls: list[int], powerball: int) -> str | None:
    """Return an error message if picks are invalid, else None."""
    if len(balls) != MEGA_BALLS or len(set(balls)) != MEGA_BALLS:
        return f"Pick {MEGA_BALLS} different numbers from 1 to {MEGA_BALL_MAX}."
    if any(isinstance(b, bool) or not isinstance(b, int) or not 1 <= b <= MEGA_BALL_MAX for b in balls):
        return f"Numbers run from 1 to {MEGA_BALL_MAX}."
    if isinstance(powerball, bool) or not isinstance(powerball, int) or not 1 <= powerball <= MEGA_POWERBALL_MAX:
        return f"Pick a Megaball from 1 to {MEGA_POWERBALL_MAX}."
    return None


def mega_prize(ticket_id: str, price: int, matched: int, mega_hit: bool, jackpot: int = JACKPOT_START) -> int:
    """Prize for a match on a ticket of this type at this price."""
    ticket = TICKET_TYPES[ticket_id]
    table = jackpot if matched == MEGA_BALLS and mega_hit else MEGA_PRIZES.get((matched, mega_hit), 0)
    return round_half_up(table * ticket["prize_mult"] * price / ticket["price"])


def score_mega(
    balls: list[int], mega: int, draw: tuple[list[int], int], price: int, *, ticket_id: str, jackpot: int = JACKPOT_START
) -> TicketResult:
    name = TICKET_TYPES[ticket_id]["name"]
    matched = len(set(balls) & set(draw[0]))
    mega_hit = mega == draw[1]
    win = mega_prize(ticket_id, price, matched, mega_hit, jackpot)
    hit = f"{matched} of 5{' and the Megaball' if mega_hit else ''}"
    reason = f"{name}: {hit} pays ${win:,}" if win else f"{name}: matched {hit}"
    return TicketResult(ticket_id, name, price, [*balls, mega], [*draw[0], draw[1]], win, reason)


def resolve_mega(
    balls: list[int], mega: int, price: int = 5, *, ticket_id: str = "mega", jackpot: int = JACKPOT_START
) -> TicketResult:
    return score_mega(balls, mega, draw_mega(), price, ticket_id=ticket_id, jackpot=jackpot)


def is_jackpot(result: TicketResult) -> bool:
    return ticket_kind(result.ticket_id) == "mega" and sorted(result.player_picks[:-1]) == sorted(result.draw[:-1]) and result.player_picks[-1] == result.draw[-1]


def current_jackpot(session: PlayerSession) -> int:
    saved = session.progressive_pools.get(JACKPOT_POOL, JACKPOT_START)
    return min(JACKPOT_CAP, max(JACKPOT_START, int(saved)))


def roll_jackpot(session: PlayerSession, *, won: bool) -> int:
    """After a draw the jackpot grows, unless it was won here or by a ticket holder elsewhere."""
    if won or SECURE_RANDOM.randint(1, JACKPOT_RESET_ONE_IN) == 1:
        jackpot = JACKPOT_START
    else:
        jackpot = min(JACKPOT_CAP, current_jackpot(session) + SECURE_RANDOM.randint(*JACKPOT_GROWTH))
    session.progressive_pools[JACKPOT_POOL] = jackpot
    return jackpot


# Scratch tickets

PRINT_RUN = 1_000_000

# (tickets in a run of a million, prize as a multiple of the price) for each game.
SCRATCH_PRIZES: dict[str, list[tuple[int, int]]] = {
    "scratch_gold": [
        (15, 2000), (80, 400), (500, 100), (3_500, 20), (10_000, 10), (20_000, 4), (74_000, 2), (130_000, 1),
    ],
    "scratch_wild": [
        (8, 2500), (50, 500), (350, 100), (2_800, 25), (8_000, 10), (18_000, 5), (30_000, 3), (70_000, 2), (120_000, 1),
    ],
    "scratch_platinum": [
        (12, 2000), (36, 1000), (180, 200), (900, 50), (3_500, 20), (10_500, 10), (31_000, 4), (80_000, 2), (110_000, 1),
    ],
    "scratch_diamond": [
        (16, 2000), (95, 400), (700, 80), (4_000, 20), (11_000, 10), (37_000, 4), (85_000, 2), (106_000, 1),
    ],
}


def scratch_prize(rows: list[tuple[int, int]], roll: int | None = None) -> int:
    """Prize multiple for a roll against (weight, prize) rows. What the rows do not cover loses."""
    if roll is None:
        roll = SECURE_RANDOM.randrange(PRINT_RUN)
    up_to = 0
    for weight, prize in rows:
        up_to += weight
        if roll < up_to:
            return prize
    return 0


def _match3(multiple: int, amounts: list[int]) -> dict[str, Any]:
    pool = [a for a in amounts if a != multiple for _ in range(2)]
    SECURE_RANDOM.shuffle(pool)
    cells = [*([multiple] * 3 if multiple else []), *pool][:9]
    SECURE_RANDOM.shuffle(cells)
    return {"cells": cells}


def _beat(multiple: int, amounts: list[int]) -> dict[str, Any]:
    winner = SECURE_RANDOM.randrange(4) if multiple else -1
    hands = []
    for i in range(4):
        low, high = sorted(SECURE_RANDOM.sample(range(2, 15), 2))
        house, yours = (low, high) if i == winner else (high, low)
        hands.append({"house": house, "yours": yours, "amount": multiple if i == winner else SECURE_RANDOM.choice(amounts)})
    return {"hands": hands}


def _numbers(multiple: int, amounts: list[int], winners: int = 2, spots: int = 10) -> dict[str, Any]:
    drawn = SECURE_RANDOM.sample(range(1, 41), winners + spots)
    winning = drawn[:winners]
    yours = [{"n": n, "amount": SECURE_RANDOM.choice(amounts)} for n in drawn[winners:]]
    if multiple:
        yours[SECURE_RANDOM.randrange(spots)] = {"n": SECURE_RANDOM.choice(winning), "amount": multiple}
    return {"winning": winning, "yours": yours}


def _bonus(multiple: int, amounts: list[int]) -> dict[str, Any]:
    bonus = SECURE_RANDOM.choice([b for b in (1, 1, 1, 2, 2, 5, 10) if not multiple or multiple / b in amounts])
    return {**_numbers(multiple // bonus, amounts, winners=3, spots=8), "bonus": bonus}


_LAYOUTS = {"match3": _match3, "beat": _beat, "numbers": _numbers, "bonus": _bonus}


def read_scratch_ticket(layout: dict[str, Any]) -> int:
    """Read a scratched ticket the way a clerk would: the multiple of the price it shows."""
    if "cells" in layout:
        return next((amount for amount, count in Counter(layout["cells"]).items() if count == 3), 0)
    if "hands" in layout:
        return sum(h["amount"] for h in layout["hands"] if h["yours"] > h["house"])
    return sum(s["amount"] for s in layout["yours"] if s["n"] in layout["winning"]) * layout.get("bonus", 1)


def resolve_scratcher(ticket_id: str, *, tier_id: str | None = None, price: int | None = None) -> TicketResult:
    ticket = TICKET_TYPES[ticket_id]
    charged = price if price is not None else scaled_ticket_price(ticket["price"], tier_id)
    rows = SCRATCH_PRIZES[ticket_id]
    multiple = scratch_prize(rows)
    win = multiple * charged
    layout = _LAYOUTS[ticket["game"]](multiple, [m for _, m in rows])
    reason = f"{ticket['name']} pays ${win:,}" if win else f"{ticket['name']}: no prize"
    return TicketResult(ticket_id, ticket["name"], charged, [], [], win, reason, layout)
