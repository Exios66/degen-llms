"""The daily offers on the members' phone (docs/js/phone-offers.js)."""

from __future__ import annotations

from typing import Any

from mandalay_bay.dining import ensure_dining
from mandalay_bay.gentlemans_club import ensure_club
from mandalay_bay.intoxication import record_consumption
from mandalay_bay.pool_complex import book_cabana, cabana_today
from mandalay_bay.rewards import TIERS, ensure_rewards, tier_for_wagered
from mandalay_bay.rewards_perks import RESORT_OFFERS, tier_index
from mandalay_bay.session import PlayerSession
from mandalay_bay.world_cycle import get_world_cycle_state

# The full evening already holds these.
IN_THE_EVENING = ("cabana", "course", "bottle")


def _today(session: PlayerSession) -> int:
    return get_world_cycle_state(session)["day_index"]


def _used_today(session: PlayerSession, offer_id: str) -> bool:
    return ensure_dining(session).offer_days.get(offer_id) == _today(session)


def _give_course(session: PlayerSession) -> None:
    ensure_dining(session).buffet_comp_credits += 1


def _open_bottle(session: PlayerSession) -> None:
    record_consumption(session, "gc_bottle_cristal", source="gentlemans_club")
    ensure_club(session).drinks.append("gc_bottle_cristal")


def list_offers(session: PlayerSession) -> list[dict[str, Any]]:
    """Every offer as it stands right now."""
    mine = tier_index(tier_for_wagered(ensure_rewards(session).lifetime_wagered).id)
    offers = []
    for offer in RESORT_OFFERS:
        offer_id = str(offer["id"])
        if offer_id == "cabana":
            used = cabana_today(session)
        else:
            used = (
                _used_today(session, offer_id)
                or (offer_id in IN_THE_EVENING and _used_today(session, "evening"))
                or (offer_id == "evening" and (_used_today(session, "course") or _used_today(session, "bottle")))
            )
        needed = int(offer["min_tier_index"])
        is_open = mine >= needed
        offers.append({**offer, "open": is_open, "used": used, "needs": None if is_open else TIERS[needed].label})
    return offers


def use_offer(session: PlayerSession, offer_id: str) -> dict[str, Any]:
    """Take today's. Each can be used once a casino day."""
    offer = next((entry for entry in list_offers(session) if entry["id"] == offer_id), None)
    if offer is None:
        return {"ok": False, "message": "That offer has ended."}
    if not offer["open"]:
        return {"ok": False, "message": f"That one opens with {offer['needs']} status."}
    if offer["used"]:
        return {"ok": False, "message": "You have had that one today. It comes back tomorrow."}
    if offer_id == "cabana":
        booked = book_cabana(session)
        if not booked.ok:
            return {"ok": False, "message": booked.message}
        message = booked.message
    elif offer_id == "betty_marg":
        record_consumption(session, "betty_comp_marg", source="comp")
        message = "It is on its way, with an umbrella and an opinion."
    elif offer_id == "course":
        _give_course(session)
        message = "Your next course at any of our restaurants is on the house."
    elif offer_id == "bottle":
        _open_bottle(session)
        message = "Blair opens a Cristal. The whole room pretends not to look."
    else:
        if not cabana_today(session):
            book_cabana(session, free=True)
        _give_course(session)
        _open_bottle(session)
        message = "The cabana is made up, a course is waiting, and a bottle is open at the Ledger."
    ensure_dining(session).offer_days[offer_id] = _today(session)
    return {"ok": True, "message": message}
