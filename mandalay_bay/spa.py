"""The spa: treatments, prices and effects (mirrors docs/js/spa.js)."""

from __future__ import annotations

from dataclasses import dataclass

from mandalay_bay.casino_amenities import (
    MOOD_TEXT,
    PurchaseResult,
    ensure_amenities,
    fmt_chips,
    perk_total,
    set_mood,
    sober_up,
)
from mandalay_bay.hotel import ensure_hotel
from mandalay_bay.resort_bridge import get_session_tier_index
from mandalay_bay.rounding import round_half_up
from mandalay_bay.session import PlayerSession


@dataclass(frozen=True, slots=True)
class SpaTreatment:
    """``sober`` is how many points of drink it clears; ``mood`` lasts until dawn."""

    id: str
    name: str
    minutes: int
    price: int
    sober: int
    mood: str | None
    text: str
    result: str


SPA_TREATMENTS: tuple[SpaTreatment, ...] = (
    SpaTreatment(
        "cold_plunge", "Cold plunge", 5, 45, 15, None,
        "Four degrees of honesty. You come up with opinions.",
        "You surface, gasp once and remember your own name.",
    ),
    SpaTreatment(
        "eucalyptus_steam", "Eucalyptus steam", 20, 60, 8, None,
        "A tiled room full of warm cloud.",
        "Twenty minutes of cloud. Your shoulders come down from your ears.",
    ),
    SpaTreatment(
        "salt_glow", "Desert salt glow", 40, 150, 0, "glowing",
        "Sea salt, citrus oil and a very thorough scrub.",
        "Polished like a brass rail. Shop clerks notice.",
    ),
    SpaTreatment(
        "lagoon_massage", "Lagoon massage", 60, 180, 0, "rested",
        "An hour of warm stones, and nobody mentions the tables.",
        "You sleep through the last ten minutes. So does the city.",
    ),
    SpaTreatment(
        "recovery_drip", "Recovery drip", 45, 240, 100, None,
        "Fluids, vitamins and a recliner that knows what you did.",
        "Clear as a bell. Last night is now only a story.",
    ),
    SpaTreatment(
        "gold_facial", "Gold leaf facial", 50, 320, 5, "glowing",
        "Real gold on your face, which is one way to keep some.",
        "You leave twenty-four carats lighter in the wallet and brighter everywhere else.",
    ),
)
QUIET_TEA = SpaTreatment(
    "quiet_tea", "Quiet tea", 0, 0, 3, None,
    "Jasmine tea in the relaxation room. On the house, once a day.",
    "The kettle clicks off. Nothing happens, beautifully.",
)
TREATMENTS_BY_ID = {t.id: t for t in SPA_TREATMENTS}

# Every fifth paid treatment is on the house.
SPA_CARD_SIZE = 5
SPA_TIER_DISCOUNT = 15
SPA_TIER_INDEX = 3


def spa_discount(session: PlayerSession) -> int:
    tier = SPA_TIER_DISCOUNT if get_session_tier_index(session) >= SPA_TIER_INDEX else 0
    return perk_total(session, "spa") + tier


def spa_quote(session: PlayerSession, treatment_id: str) -> tuple[int, str | None]:
    """The price right now, and what makes it free ("voucher" or "card") if it is."""
    spa = ensure_amenities(session).spa
    if spa["vouchers"] > 0:
        return 0, "voucher"
    if spa["stamps"] >= SPA_CARD_SIZE - 1:
        return 0, "card"
    price = TREATMENTS_BY_ID[treatment_id].price
    return round_half_up(price * (100 - spa_discount(session)) / 100), None


def _treat(session: PlayerSession, treatment: SpaTreatment) -> PurchaseResult:
    parts = [treatment.result]
    if treatment.sober and sober_up(session, treatment.sober):
        parts.append("Your head clears.")
    if treatment.mood:
        set_mood(session, treatment.mood)
        parts.append(f"You feel {treatment.mood}. {MOOD_TEXT[treatment.mood]}")
    return PurchaseResult(True, " ".join(parts))


def book_treatment(session: PlayerSession, treatment_id: str) -> PurchaseResult:
    treatment = TREATMENTS_BY_ID.get(treatment_id)
    if treatment is None:
        return PurchaseResult(False, "That is not on the menu.")
    spa = ensure_amenities(session).spa
    price, free = spa_quote(session, treatment_id)
    if price > 0 and not session.wallet.debit(price, "spa", treatment.name):
        return PurchaseResult(False, f"{treatment.name} is {fmt_chips(price)}. You do not have the chips.")
    if free == "voucher":
        spa["vouchers"] -= 1
    elif free == "card":
        spa["stamps"] = 0
    else:
        spa["stamps"] += 1
    spa["visits"] += 1
    if treatment_id not in spa["tried"]:
        spa["tried"].append(treatment_id)
    ensure_hotel(session).stay["spa"] += 1
    session.record_visit("spa")
    return _treat(session, treatment)


def _today(session: PlayerSession) -> int:
    world = getattr(session, "world_cycle", None)
    return world.processed_day if world else 0


def tea_poured(session: PlayerSession) -> bool:
    return ensure_amenities(session).spa["tea_day"] == _today(session)


def pour_tea(session: PlayerSession) -> PurchaseResult:
    if tea_poured(session):
        return PurchaseResult(False, "One cup a day. The kettle is back on at dawn.")
    ensure_amenities(session).spa["tea_day"] = _today(session)
    return _treat(session, QUIET_TEA)
