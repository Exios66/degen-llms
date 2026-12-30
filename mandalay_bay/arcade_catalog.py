"""Arcade Alley catalog. Costs, par scores and prizes mirror docs/js/arcade/catalog.js.

At a cabinet's ``par`` score a run pays its full strip of tickets (one per chip
the play cost) and half the coin back, and nothing goes higher than that. The
best chip prize gives about 0.42 chips a ticket, so even a perfect player hands
the house a little on every coin.
"""
from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ArcadeCabinet:
    id: str
    title: str
    classic: str
    blurb: str
    cost: int
    par: int
    controls: str


@dataclass(frozen=True, slots=True)
class RedeemOffer:
    id: str
    label: str
    cost_tickets: int
    kind: str  # chips | flag
    amount: int = 0
    flag: str | None = None
    keepsake: bool = False


ARCADE_GAMES: tuple[ArcadeCabinet, ...] = (
    ArcadeCabinet(
        "strip_cross",
        "Strip Cross",
        "Road crossing",
        "Six lanes of taxis, five hotel doors. Fill every door to reach the next, faster block.",
        5,
        1500,
        "W/A/S/D move, X wait, Q end the run",
    ),
    ArcadeCabinet(
        "neon_invaders",
        "Neon Invaders",
        "Shooter",
        "The old signs are coming home, and they are not happy. Hold the Strip with one searchlight truck.",
        10,
        5000,
        "A/D drive, F fire, Q end the run",
    ),
    ArcadeCabinet(
        "high_roller_breakout",
        "High-Roller Breakout",
        "Brick breaker",
        "A clay chip, a leather rail and wall after wall of cards to knock down.",
        10,
        5000,
        "A/D slide the rail, F launch or wait, Q end the run",
    ),
    ArcadeCabinet(
        "showgirl_beat",
        "Showgirl Beat",
        "Rhythm",
        "The band plays a phrase, you play it back. Eight phrases, each longer than the last.",
        15,
        6000,
        "1 kick, 2 snare, 3 hat, Q end the run",
    ),
)

REDEEM_OFFERS: tuple[RedeemOffer, ...] = (
    RedeemOffer("welcome_refill", "Welcome drink refill", 25, "flag", flag="arcade_drink_refill"),
    RedeemOffer("slot_voucher", "Free-spin voucher", 40, "flag", flag="arcade_slot_voucher"),
    RedeemOffer("chips_50", "50 chips", 125, "chips", amount=50),
    RedeemOffer("chips_150", "150 chips", 360, "chips", amount=150),
    RedeemOffer("keepsake_token", "Brass alley token", 30, "flag", flag="arcade_keepsake_token", keepsake=True),
    RedeemOffer("keepsake_dice", "Fuzzy dice", 60, "flag", flag="arcade_keepsake_dice", keepsake=True),
    RedeemOffer("keepsake_globe", "Strip snow globe", 110, "flag", flag="arcade_keepsake_globe", keepsake=True),
    RedeemOffer("keepsake_flamingo", "Neon flamingo", 180, "flag", flag="arcade_keepsake_flamingo", keepsake=True),
    RedeemOffer("keepsake_shark", "Plush reef shark", 300, "flag", flag="arcade_keepsake_shark", keepsake=True),
)

CABINETS = tuple((g.title, g.cost, g.blurb) for g in ARCADE_GAMES)

GAME_BY_ID = {g.id: g for g in ARCADE_GAMES}
OFFER_BY_ID = {o.id: o for o in REDEEM_OFFERS}


def tickets_from_score(score: int, *, cleared: bool = False, per: float = 100, cap: float = math.inf) -> int:
    """Tickets for a finished run: one per ``per`` points, two more for a clear, never above ``cap``."""
    return int(min(cap, math.floor(max(0, score) / per) + (2 if cleared else 0)))


def payout_from_mult(cost: int, mult: float) -> int:
    """Chips back from a share of the coin, 0 to one half."""
    return math.floor(cost * max(0.0, min(0.5, float(mult))))


def run_prize(game: ArcadeCabinet, score: int, *, cleared: bool = False) -> tuple[int, int]:
    """What a run on this cabinet earns: ``(tickets, chips back)``."""
    return (
        tickets_from_score(score, cleared=cleared, per=game.par / game.cost, cap=game.cost),
        payout_from_mult(game.cost, (0.5 * max(0, score)) / game.par),
    )
