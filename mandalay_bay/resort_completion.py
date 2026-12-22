"""Resort completion tracker (mirrors docs/js/resort-completion.js)."""

from __future__ import annotations

from mandalay_bay.balcony_smoke import ensure_balcony_smoke
from mandalay_bay.casino_amenities import (
    ALL_SHOP_STORES,
    BAR_DRINKS_BY_ID,
    CASINO_BARS,
    ensure_amenities,
    store_for_item,
)
from mandalay_bay.chips import TransactionKind
from mandalay_bay.dining import DINING_EGGS, ensure_dining
from mandalay_bay.gentlemans_club import ensure_club
from mandalay_bay.guest_directory import has_signed, sign_guest_directory
from mandalay_bay.hotel import ensure_hotel
from mandalay_bay.pool_complex import POOL_EVENTS, ensure_pool_complex
from mandalay_bay.room_amenities import ROOM_EVENTS, ROOM_SERVICE_MENU, TV_CHANNELS, ensure_room_amenities
from mandalay_bay.session import PlayerSession
from mandalay_bay.spa import SPA_TREATMENTS

# Share of the list seen, and the comp chips it pays, once each.
COMPLETION_REWARDS = ((25, 100), (50, 250), (75, 750), (100, 2500))

AUTO_SIGN_NOTE = "Found every story the room had to tell. The bay remembers."


def _player_name(session: PlayerSession) -> str:
    return (getattr(session, "player_name", "") or "").strip() or "Guest"


def _tagline(percent: int) -> str:
    if percent >= 100:
        return "Every corner of the resort. The sharks nod."
    if percent >= 75:
        return "Nearly a legend. One more bad decision."
    if percent >= 40:
        return "Halfway through a very good story."
    return "The resort awaits your questionable choices."


def _count_items(session: PlayerSession) -> list[dict]:
    ra = ensure_room_amenities(ensure_hotel(session))
    amenities = ensure_amenities(session)
    drinks = {d for d in amenities.bar_orders if d in BAR_DRINKS_BY_ID}
    bars = sum(any(d.id in drinks for d in bar.drinks) for bar in CASINO_BARS)
    stores = {store.id for i in amenities.purchased_items if (store := store_for_item(i))}
    rows = [
        ("room_events", "Room stories", len(ra.unlocked_events), len(ROOM_EVENTS)),
        ("tv_channels", "TV channels", len(ra.channels_watched), len(TV_CHANNELS)),
        ("room_service", "Room service dishes", len(ra.dishes), len(ROOM_SERVICE_MENU)),
        ("balcony", "Balcony at night", ensure_balcony_smoke(session).visits, 1),
        ("pool_events", "Pool stories", len(ensure_pool_complex(session).unlocked_events), len(POOL_EVENTS)),
        ("spa", "Spa treatments", len(amenities.spa["tried"]), len(SPA_TREATMENTS)),
        ("bars", "Bars", bars, len(CASINO_BARS)),
        ("dining_eggs", "Dining stories", len(ensure_dining(session).unlocked_eggs), len(DINING_EGGS)),
        ("club", "The Velvet Ledger", ensure_club(session).visits, 1),
        ("shops", "Shops bought from", len(stores), len(ALL_SHOP_STORES)),
        ("guest_book", "Guest book", int(has_signed(_player_name(session))), 1),
    ]
    return [{"id": i, "label": label, "current": min(seen, total), "total": total} for i, label, seen, total in rows]


def get_resort_completion(session: PlayerSession) -> dict:
    items = _count_items(session)
    earned = sum(i["current"] for i in items)
    possible = sum(i["total"] for i in items)
    percent = earned * 100 // possible
    claimed = ensure_amenities(session).completion_claims
    return {
        "items": items,
        "earned": earned,
        "possible": possible,
        "percent": percent,
        "is_complete": earned >= possible,
        "tagline": _tagline(percent),
        "ready": [(at, chips) for at, chips in COMPLETION_REWARDS if percent >= at and at not in claimed],
    }


def claim_completion_rewards(session: PlayerSession) -> int:
    """Pay every reward that is ready. Returns the chips paid."""
    ready = get_resort_completion(session)["ready"]
    chips = sum(amount for _, amount in ready)
    if chips:
        ensure_amenities(session).completion_claims.extend(at for at, _ in ready)
        session.wallet.credit(chips, "hotel", "Resort explorer reward", kind=TransactionKind.COMP)
    return chips


def format_completion_line(session: PlayerSession) -> str:
    completion = get_resort_completion(session)
    return f"Resort completion {completion['percent']}% ({completion['earned']}/{completion['possible']})"


def maybe_auto_sign_guest_book(session: PlayerSession) -> str | None:
    """Sign the lobby book once every room story is found (web parity).

    Returns the confirmation message when a signature was written.
    """
    hotel = ensure_hotel(session)
    ra = ensure_room_amenities(hotel)
    if len(ra.unlocked_events) < len(ROOM_EVENTS):
        return None
    name = _player_name(session)
    if has_signed(name):
        return None
    result = sign_guest_directory(name, AUTO_SIGN_NOTE)
    return result.message if result.ok else None
