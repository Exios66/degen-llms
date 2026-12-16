"""Resort completion tracker (mirrors docs/js/resort-completion.js)."""

from __future__ import annotations

from mandalay_bay.dining import DINING_EGGS, ensure_dining
from mandalay_bay.guest_directory import has_signed, sign_guest_directory
from mandalay_bay.hotel import ensure_hotel
from mandalay_bay.pool_complex import POOL_EVENTS, ensure_pool_complex
from mandalay_bay.room_amenities import ROOM_EVENTS, TV_CHANNELS, ensure_room_amenities
from mandalay_bay.rounding import round_half_up
from mandalay_bay.session import PlayerSession

TOTAL_ROOM_EVENTS = len(ROOM_EVENTS)
TOTAL_POOL_EVENTS = len(POOL_EVENTS)
TOTAL_TV_CHANNELS = len(TV_CHANNELS)
TOTAL_DINING_EGGS = len(DINING_EGGS)

AUTO_SIGN_NOTE = "Unlocked every in-room Vegas vignette — the bay remembers."


def _player_name(session: PlayerSession) -> str:
    return (getattr(session, "player_name", "") or "").strip() or "Guest"


def _tagline(percent: int) -> str:
    if percent >= 100:
        return "Vegas highlight reel — complete. The sharks nod approvingly."
    if percent >= 75:
        return "Almost a Mandalay legend. One more bad decision."
    if percent >= 40:
        return "Mid-stay debauchery — respectable."
    return "The resort awaits your questionable choices."


def get_resort_completion(session: PlayerSession) -> dict:
    hotel = ensure_hotel(session)
    ra = ensure_room_amenities(hotel)
    pc = ensure_pool_complex(session)
    dining = ensure_dining(session)
    guest_book_signed = has_signed(_player_name(session))

    items = [
        {"id": "room_events", "label": "Room vignettes", "current": len(ra.unlocked_events), "total": TOTAL_ROOM_EVENTS},
        {"id": "pool_events", "label": "Pool vignettes", "current": len(pc.unlocked_events), "total": TOTAL_POOL_EVENTS},
        {"id": "tv_channels", "label": "TV channels sampled", "current": len(ra.channels_watched), "total": TOTAL_TV_CHANNELS},
        {"id": "guest_book", "label": "Guest directory signed", "current": 1 if guest_book_signed else 0, "total": 1},
        {"id": "dining_eggs", "label": "Dining encounter eggs", "current": len(dining.unlocked_eggs), "total": TOTAL_DINING_EGGS},
    ]
    earned = sum(min(i["current"], i["total"]) for i in items)
    possible = sum(i["total"] for i in items)
    percent = round_half_up((earned / possible) * 100) if possible else 0
    return {
        "items": items,
        "earned": earned,
        "possible": possible,
        "percent": percent,
        "is_complete": earned >= possible,
        "tagline": _tagline(percent),
    }


def format_completion_line(session: PlayerSession) -> str:
    completion = get_resort_completion(session)
    return f"Resort completion {completion['percent']}% ({completion['earned']}/{completion['possible']})"


def maybe_auto_sign_guest_book(session: PlayerSession) -> str | None:
    """Sign the lobby book once every in-room vignette is unlocked (web parity).

    Returns the confirmation message when a signature was written.
    """
    hotel = ensure_hotel(session)
    ra = ensure_room_amenities(hotel)
    if len(ra.unlocked_events) < TOTAL_ROOM_EVENTS:
        return None
    name = _player_name(session)
    if has_signed(name):
        return None
    result = sign_guest_directory(name, AUTO_SIGN_NOTE)
    return result.message if result.ok else None
