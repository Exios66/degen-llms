"""Real-time day/night cycle: 2 hours real time = 1 in-game day."""

from __future__ import annotations

import time
from dataclasses import dataclass, field

from mandalay_bay.casino_amenities import nightly_fee_credit
from mandalay_bay.hotel import (
    add_room_night_to_folio,
    close_stay,
    default_hotel_state,
    fmt_chips,
    has_booking,
    is_net_positive,
    ring_wake_up_call,
)
from mandalay_bay.resort_bridge import get_session_tier_index
from mandalay_bay.session import PlayerSession

MS_PER_GAME_DAY = 2 * 60 * 60 * 1000

WORLD_PHASES = [
    {"id": 0, "label": "Dawn", "start": 0.0, "end": 0.25},
    {"id": 1, "label": "Midday", "start": 0.25, "end": 0.5},
    {"id": 2, "label": "Neon dusk", "start": 0.5, "end": 0.75},
    {"id": 3, "label": "Late night", "start": 0.75, "end": 1.0},
]

RESERVATION_REQUIREMENTS = [
    {"id": "phone", "label": "Check in with Carmen at the front desk, or find your booking on the Rewards phone (press P, then Reservation)", "needs_phone": True, "needs_desk": False, "needs_net_positive": False},
    {"id": "desk", "label": "Front desk check-in with Carmen", "needs_phone": False, "needs_desk": True, "needs_net_positive": False},
    {"id": "both", "label": "Find your booking on the phone, then confirm it at the front desk", "needs_phone": True, "needs_desk": True, "needs_net_positive": False},
    {"id": "whale", "label": "Be ahead on the casino floor, then check in at the front desk", "needs_phone": False, "needs_desk": True, "needs_net_positive": True},
]

DAILY_RATES = {
    "standard": {"room": 89, "resort": 45, "parking": 25},
    "suite": {"room": 250, "resort": 45, "parking": 15},
    "penthouse": {"room": 890, "resort": 45, "parking": 0},
}


@dataclass
class WorldCycleState:
    clock_anchor_ms: int = field(default_factory=lambda: int(time.time() * 1000))
    processed_day: int = 0
    reservation_confirmed_desk: bool = False
    room_evicted: bool = False
    overdue_balance: int = 0
    # A night's bill held back by a late checkout; it posts at the next dawn or at checkout.
    deferred_charge: int = 0
    # What the last dawn did.
    away: dict | None = None
    last_rollover_messages: list[str] = field(default_factory=list)


@dataclass
class CycleResult:
    ok: bool
    message: str
    already: bool = False


def ensure_world_cycle(session: PlayerSession) -> WorldCycleState:
    if not hasattr(session, "world_cycle") or session.world_cycle is None:
        session.world_cycle = WorldCycleState()
    return session.world_cycle


def _now_ms() -> int:
    return int(time.time() * 1000)


def get_world_cycle_state(session: PlayerSession) -> dict:
    wc = ensure_world_cycle(session)
    elapsed = max(0, _now_ms() - wc.clock_anchor_ms)
    day_index = elapsed // MS_PER_GAME_DAY
    day_progress = (elapsed % MS_PER_GAME_DAY) / MS_PER_GAME_DAY
    phase = WORLD_PHASES[-1]
    for p in WORLD_PHASES:
        if p["start"] <= day_progress < p["end"]:
            phase = p
            break
    ms_until = MS_PER_GAME_DAY - (elapsed % MS_PER_GAME_DAY)
    requirement = RESERVATION_REQUIREMENTS[day_index % len(RESERVATION_REQUIREMENTS)]
    return {
        "day_index": day_index,
        "display_day": day_index + 1,
        "phase": phase,
        "ms_until_next_day": ms_until,
        "requirement": requirement,
        "room_evicted": wc.room_evicted,
        "overdue_balance": wc.overdue_balance,
    }


def get_daily_charge_total(hotel, tier_index: int = 0, session: PlayerSession | None = None) -> dict:
    """One night's bill. Tier status and things you own or feel come off the resort fee."""
    rates = dict(DAILY_RATES.get(hotel.room_type, DAILY_RATES["standard"]))
    resort = rates["resort"]
    if tier_index >= 3:
        resort = max(0, resort - 20)
    if tier_index >= 5:
        resort = 0
    if session is not None:
        resort = int(max(0, resort - nightly_fee_credit(session)))
    rates["resort"] = resort
    rates["total"] = rates["room"] + resort + rates["parking"]
    return rates


def _reset_daily_reservation(hotel) -> None:
    hotel.found_reservation = False
    hotel.reservation_confirmed_desk = False
    hotel.room_key_active = False
    hotel.reached_room = False
    hotel.hallway_progress = 0
    hotel.hallway_log.clear()
    if hasattr(hotel, "carmen_desk_log") and isinstance(hotel.carmen_desk_log, list):
        hotel.carmen_desk_log.clear()
    hotel.room_evicted = False


def _bill_night(session: PlayerSession, hotel, wc: WorldCycleState, day: int, charge: int) -> str:
    """Post one night to the wallet, or lock the room for what could not be paid."""
    carried = wc.overdue_balance + wc.deferred_charge
    due = charge + carried
    wc.deferred_charge = 0
    if due <= 0:
        return " Nothing to pay."
    if session.wallet.debit(due, "hotel", f"Day {day} resort charges"):
        wc.overdue_balance = 0
        wc.room_evicted = False
        hotel.room_evicted = False
        note = f", {fmt_chips(carried)} of it carried over" if carried > 0 else ""
        return f" {fmt_chips(due)} posted{note}."
    paid = session.wallet.balance
    if paid > 0:
        session.wallet.debit(paid, "hotel", f"Partial day {day} charges")
    wc.overdue_balance = due - paid
    wc.room_evicted = True
    hotel.room_evicted = True
    hotel.stay["evicted"] = True
    hotel.room_key_active = False
    hotel.reached_room = False
    return (
        f" You were short: {fmt_chips(wc.overdue_balance)} of {fmt_chips(due)} is overdue. "
        "Your room is locked until you settle it at the front desk."
    )


def _apply_day_rollover(session: PlayerSession, day_index: int, days_away: int) -> str:
    """Dawn. However long the guest was gone, one night is billed."""
    if not hasattr(session, "hotel") or session.hotel is None:
        session.hotel = default_hotel_state()
    hotel = session.hotel
    wc = ensure_world_cycle(session)
    day = day_index + 1
    before = session.wallet.balance
    away = {
        "day": day, "days_away": days_away, "billed": 0, "days_free": 0, "overdue": 0,
        "wake": None, "ended": False, "late": False, "no_room": False,
    }
    wc.away = away

    if not has_booking(hotel):
        _reset_daily_reservation(hotel)
        away["no_room"] = True
        return f"Day {day}: you have no room booked, so nothing was billed."

    away["wake"] = ring_wake_up_call(session, days_away)
    keeps_key = hotel.late_checkout_pending
    hotel.late_checkout_pending = False

    if hotel.nights_remaining <= 0 and not keeps_key:
        _reset_daily_reservation(hotel)
        close_stay(session, day=day)
        away["ended"] = True
        away["overdue"] = wc.overdue_balance
        return f"Day {day}: your booking ran out, so Carmen checked you out. Nothing was billed for today."

    charge = 0
    if hotel.nights_remaining > 0:
        charge = get_daily_charge_total(hotel, get_session_tier_index(session), session)["total"]
        hotel.nights_remaining -= 1
        add_room_night_to_folio(hotel, day, charge)
    away["days_free"] = max(0, days_away - 1)

    if keeps_key:
        away["late"] = True
        wc.deferred_charge += charge
        hotel.found_reservation = True
        hotel.reservation_confirmed_desk = True
        hotel.key_held_for_day = day_index
        waits = f" and {fmt_chips(charge)} waits until tomorrow" if charge else ""
        return f"Day {day}: late checkout held your room. Your key still works{waits}."

    _reset_daily_reservation(hotel)
    req = RESERVATION_REQUIREMENTS[day_index % len(RESERVATION_REQUIREMENTS)]
    billed = _bill_night(session, hotel, wc, day, charge)
    wake_chips = away["wake"]["chips"] if away["wake"] else 0
    away["billed"] = max(0, before - session.wallet.balance + wake_chips)
    away["overdue"] = wc.overdue_balance
    return f"Day {day}: {req['label']}.{billed}"


def sync_world_cycle(session: PlayerSession) -> dict:
    if getattr(session, "_world_cycle_syncing", False):
        state = get_world_cycle_state(session)
        state["advanced"] = False
        state["messages"] = []
        return state
    session._world_cycle_syncing = True
    try:
        wc = ensure_world_cycle(session)
        state = get_world_cycle_state(session)
        messages: list[str] = []
        day_index = state["day_index"]
        if day_index > wc.processed_day:
            days_away = day_index - wc.processed_day
            messages.append(_apply_day_rollover(session, day_index, days_away))
            wc.processed_day = day_index
            wc.last_rollover_messages = messages
            # Queue for the CLI: any call site may sync (ensure_hotel does),
            # so the next screen drains and shows these (report_world_cycle).
            unseen = list(getattr(session, "_world_cycle_unseen", None) or [])
            session._world_cycle_unseen = unseen + messages
            session._world_cycle_days_away = (getattr(session, "_world_cycle_days_away", 0) or 0) + days_away
        state = get_world_cycle_state(session)
        state["advanced"] = bool(messages)
        state["messages"] = messages
        return state
    finally:
        session._world_cycle_syncing = False


def format_world_cycle_line(state: dict) -> str:
    """'Day 3 · Neon dusk · 1h 12m until next day' for CLI headers."""
    minutes = max(0, int(state["ms_until_next_day"]) // 60_000)
    hours, mins = divmod(minutes, 60)
    return f"Day {state['display_day']} · {state['phase']['label']} · {hours}h {mins:02d}m until next day"


def drain_unseen_rollover_messages(session: PlayerSession) -> list[str]:
    messages = list(getattr(session, "_world_cycle_unseen", None) or [])
    session._world_cycle_unseen = []
    return messages


def report_world_cycle(session: PlayerSession, ui) -> dict:
    """Sync the day cycle and tell the player what it charged while they were away."""
    state = sync_world_cycle(session)
    messages = drain_unseen_rollover_messages(session)
    if messages:
        days = getattr(session, "_world_cycle_days_away", 0) or len(messages)
        session._world_cycle_days_away = 0
        ui.print(f"While you were away: {days} resort day(s) rolled over.")
        if days > len(messages):
            ui.dim("  Only the last night was billed.")
        for msg in messages:
            ui.dim(f"  {msg}")
        away = ensure_world_cycle(session).away or {}
        if away.get("wake"):
            ui.dim(f"  {away['wake']['text']}")
    ui.dim(format_world_cycle_line(state))
    overdue = int(state.get("overdue_balance") or 0)
    if overdue > 0:
        ui.error(f"Overdue resort charges: {fmt_chips(overdue)}. Your room is locked until you settle at the front desk.")
    return state


def get_reservation_requirement(session: PlayerSession) -> dict:
    return get_world_cycle_state(session)["requirement"]


def reservation_access_met(session: PlayerSession) -> bool:
    if not hasattr(session, "hotel") or session.hotel is None:
        return False
    hotel = session.hotel
    if not has_booking(hotel):
        return False
    state = get_world_cycle_state(session)
    if hotel.key_held_for_day == state["day_index"]:
        return True
    req = state["requirement"]
    if req.get("needs_net_positive") and not is_net_positive(session):
        return False
    if req.get("needs_phone") and not hotel.found_reservation:
        return False
    if req.get("needs_desk") and not hotel.reservation_confirmed_desk:
        return False
    return True


def reservation_status_message(session: PlayerSession) -> str:
    if not hasattr(session, "hotel") or session.hotel is None:
        return "Check in at the hotel lobby."
    hotel = session.hotel
    if not has_booking(hotel):
        return "You have checked out. Book a room at the front desk to get a new key."
    state = get_world_cycle_state(session)
    if hotel.key_held_for_day == state["day_index"]:
        return "Late checkout: your key works all day."
    req = state["requirement"]
    parts = [f"Today: {req['label']}"]
    if req.get("needs_phone"):
        parts.append("Phone: located" if hotel.found_reservation else "Phone: not located")
    if req.get("needs_desk"):
        parts.append("Desk: confirmed" if hotel.reservation_confirmed_desk else "Desk: pending")
    if req.get("needs_net_positive"):
        parts.append("Floor: you are ahead" if is_net_positive(session) else "Floor: not ahead yet")
    return " · ".join(parts)


def can_access_hotel_room(session: PlayerSession) -> bool:
    sync_world_cycle(session)
    if not hasattr(session, "hotel") or session.hotel is None:
        return False
    hotel = session.hotel
    if hotel.room_evicted or (session.world_cycle and session.world_cycle.room_evicted):
        return False
    return reservation_access_met(session)


def locate_reservation_via_phone(session: PlayerSession) -> CycleResult:
    sync_world_cycle(session)
    if not hasattr(session, "hotel") or session.hotel is None:
        session.hotel = default_hotel_state()
    hotel = session.hotel
    if not has_booking(hotel):
        return CycleResult(False, reservation_status_message(session))
    req = get_reservation_requirement(session)
    if not req.get("needs_phone") and req.get("needs_desk"):
        if req.get("needs_net_positive"):
            return CycleResult(False, "Whale check-in day. Get ahead on the casino floor first, then see Carmen.")
        return CycleResult(False, "Today's check-in is at the front desk only.")
    if hotel.found_reservation:
        grant_room_key_if_reservation_ready(session)
        return CycleResult(True, "Already located via phone.", already=True)
    hotel.found_reservation = True
    grant_room_key_if_reservation_ready(session)
    return CycleResult(True, f"Located. Tower {hotel.wing.upper()}, floor {hotel.floor}. Key active. Take the hallway.")


def grant_room_key_if_reservation_ready(session: PlayerSession) -> bool:
    """Activate the room key when today's check-in is satisfied. Does not skip the hallway."""
    from mandalay_bay.hotel import ensure_hotel

    sync_world_cycle(session)
    if not can_access_hotel_room(session):
        return False
    hotel = ensure_hotel(session)
    hotel.room_key_active = True
    return True


def confirm_reservation_at_desk(session: PlayerSession) -> CycleResult:
    """Carmen's desk terminal completes check-in for any day's rule (except whale gate)."""
    sync_world_cycle(session)
    if not hasattr(session, "hotel") or session.hotel is None:
        session.hotel = default_hotel_state()
    hotel = session.hotel
    if not has_booking(hotel):
        return CycleResult(False, reservation_status_message(session))
    req = get_reservation_requirement(session)
    if hotel.room_evicted or (session.world_cycle and session.world_cycle.room_evicted):
        return CycleResult(False, "Room locked for overdue charges. Settle the folio first.")
    if req.get("needs_net_positive") and not is_net_positive(session):
        return CycleResult(False, "Whale check-in day. Get ahead on the casino floor first, then see Carmen.")
    if reservation_access_met(session) and hotel.room_key_active:
        return CycleResult(
            True,
            f"Already checked in to room {hotel.room_number}. Take the hallway or skip to the door.",
            already=True,
        )
    hotel.found_reservation = True
    hotel.reservation_confirmed_desk = True
    grant_room_key_if_reservation_ready(session)
    return CycleResult(
        True,
        f"Got it, confirmation {hotel.reservation_code}. "
        f"{hotel.wing.capitalize()} tower, floor {hotel.floor}, room {hotel.room_number}. "
        "Key active. Take the hallway to your door.",
    )


def settle_hotel_overdue(session: PlayerSession) -> CycleResult:
    sync_world_cycle(session)
    wc = ensure_world_cycle(session)
    if wc.overdue_balance <= 0 and not wc.room_evicted:
        return CycleResult(True, "No overdue balance.")
    amount = wc.overdue_balance
    if not session.wallet.debit(amount, "hotel", "Overdue resort charges"):
        return CycleResult(False, f"Need {fmt_chips(amount)} to restore room access.")
    wc.overdue_balance = 0
    wc.room_evicted = False
    if hasattr(session, "hotel") and session.hotel is not None:
        session.hotel.room_evicted = False
        if not has_booking(session.hotel):
            return CycleResult(True, f"{fmt_chips(amount)} paid. You owe nothing.")
    back = "Your key works again." if grant_room_key_if_reservation_ready(session) else "Check in to get your key back."
    return CycleResult(True, f"{fmt_chips(amount)} paid. {back}")
