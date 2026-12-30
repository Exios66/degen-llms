"""Hotel state and Mandalay Bay Hotel Experience logic (Python CLI parity)."""

from __future__ import annotations

from dataclasses import dataclass, field

from mandalay_bay.casino_amenities import has_mood, perk_total
from mandalay_bay.intoxication import get_intoxication_level
from mandalay_bay.rewards import RewardsState, has_unredeemed_comp, redeem_comp
from mandalay_bay.session import PlayerSession

ROOM_TYPES = {
    "standard": {"label": "Deluxe King", "wing": "south", "floor": 23, "comp_id": "room_night", "upgrade_fee": 0},
    "suite": {"label": "Panorama Suite", "wing": "east", "floor": 31, "comp_id": "suite_upgrade", "upgrade_fee": 500},
    "penthouse": {"label": "Chairman Penthouse", "wing": "sky", "floor": 62, "comp_id": "penthouse_fantasy", "upgrade_fee": 2000},
}

# Upgrades only move up (docs/js/hotel.js ROOM_RANK).
ROOM_RANK = {"standard": 0, "suite": 1, "penthouse": 2}

# Adding a night costs this much on top of the nightly rate.
EXTRA_NIGHT_FEE = 150
WAKE_BONUS = 15
WAKE_FEE = 10
# At or above this level the guest sleeps through the phone.
SLEEP_THROUGH_LEVEL = 16
# Share of the folio returned in comp chips, by stars.
STAR_REBATE = (0, 0, 2, 4, 7, 10)


@dataclass
class HallwayChoice:
    label: str
    wing: str
    quip: str | None = None


@dataclass
class HallwayBeat:
    text: str
    choices: list[HallwayChoice]


@dataclass
class RoomAmenitiesState:
    tv_channel: str | None = None
    channels_watched: list[str] = field(default_factory=list)
    minibar_purchases: list[str] = field(default_factory=list)
    minibar_tab: int = 0
    phone_calls: list[str] = field(default_factory=list)
    dishes: list[str] = field(default_factory=list)
    folio_charges: list[dict] = field(default_factory=list)
    decisions: list[str] = field(default_factory=list)
    unlocked_events: list[str] = field(default_factory=list)
    event_log: list[str] = field(default_factory=list)
    amenity_actions: int = 0
    wake_up_scheduled: bool = False
    checked_out: bool = False


def default_stay() -> dict:
    """What this stay has included so far; it decides the stars at checkout."""
    return {"nights": 0, "service": 0, "spa": 0, "tips": 0, "wake": 0, "evicted": False}


@dataclass
class HotelState:
    property_id: str = "mandalay_bay"
    reservation_code: str = "MB-0000"
    room_type: str = "standard"
    wing: str = "south"
    floor: int = 23
    room_number: int = 23017
    nights_remaining: int = 2
    found_reservation: bool = False
    room_key_active: bool = False
    reached_room: bool = False
    hallway_progress: int = 0
    hallway_log: list[str] = field(default_factory=list)
    carmen_desk_log: list[dict] = field(default_factory=list)
    room_amenities: RoomAmenitiesState | None = None
    resort_time: int = 0
    folio_reviewed: bool = False
    late_checkout_used: bool = False
    reservation_confirmed_desk: bool = False
    room_evicted: bool = False
    front_desk_visits: int = 0
    late_checkout_pending: bool = False
    # Resort day on which a held key works without a new check-in.
    key_held_for_day: int | None = None
    stay: dict = field(default_factory=default_stay)
    last_stay: dict | None = None
    stays_completed: int = 0


@dataclass
class ActionResult:
    ok: bool
    message: str


@dataclass
class ReservationResult:
    hint: str
    clue: str | None = None
    already: bool = False


def _generate_room_number(floor: int) -> int:
    from blackjack.rng import SECURE_RANDOM

    # docs/js/hotel.js generateRoomNumber: floor * 1000 + 10..38.
    return floor * 1000 + SECURE_RANDOM.randint(10, 38)


def _generate_reservation_code() -> str:
    from blackjack.rng import SECURE_RANDOM

    return f"MB-{SECURE_RANDOM.randint(1000, 9999)}"


def default_hotel_state() -> HotelState:
    return HotelState(
        reservation_code=_generate_reservation_code(),
        room_number=_generate_room_number(23),
    )


def ensure_hotel(session: PlayerSession) -> HotelState:
    if not hasattr(session, "hotel") or session.hotel is None:
        session.hotel = default_hotel_state()
    from mandalay_bay.world_cycle import sync_world_cycle

    sync_world_cycle(session)
    return session.hotel


def get_room_type(hotel: HotelState) -> dict:
    return ROOM_TYPES.get(hotel.room_type, ROOM_TYPES["standard"])


def reservation_hint(hotel: HotelState) -> str:
    room = get_room_type(hotel)
    return (
        f"{room['label']}, {hotel.wing} tower, floor {hotel.floor}, "
        f"room {hotel.room_number}. Confirmation {hotel.reservation_code}."
    )


def session_net_chips(session: PlayerSession) -> int:
    return session.wallet.net_session


def is_net_positive(session: PlayerSession) -> bool:
    return session_net_chips(session) > 0


def _hallway_beats(hotel: HotelState) -> list[HallwayBeat]:
    return [
        HallwayBeat(
            "The elevator dings. Hallway in three directions.",
            [
                HallwayChoice("Left, past the convention center", "west", "Synergy keynote. Not your room."),
                HallwayChoice("Right, toward the tower sign", hotel.wing),
                HallwayChoice("Straight on, along the shark mural", "reef", "Still lost."),
            ],
        ),
        HallwayBeat(
            f"Ice machine hums. Gold elevator to floor {hotel.floor}?",
            [
                HallwayChoice(f"Gold elevator to floor {hotel.floor}", hotel.wing),
                HallwayChoice("Check ice machine", "ice", "Ice only."),
                HallwayChoice("Follow cart", "service", "STAFF ONLY."),
            ],
        ),
        HallwayBeat(
            "Carpet pattern repeats.",
            [
                HallwayChoice(f"Find room {hotel.room_number}", hotel.wing),
                HallwayChoice("Ask tourist", "tourist", "They mention the wave pool."),
                HallwayChoice("Sit and reflect", "existential", "Not helpful."),
            ],
        ),
    ]


def find_reservation(session: PlayerSession) -> ReservationResult:
    from mandalay_bay.world_cycle import locate_reservation_via_phone

    result = locate_reservation_via_phone(session)
    hotel = ensure_hotel(session)
    hint = reservation_hint(hotel)
    if result.already:
        return ReservationResult(hint=hint, already=True)
    if not result.ok:
        return ReservationResult(hint=hint, clue=result.message)
    return ReservationResult(hint=hint, clue=result.message)


def find_reservation_at_desk(session: PlayerSession) -> ReservationResult:
    from mandalay_bay.world_cycle import confirm_reservation_at_desk

    result = confirm_reservation_at_desk(session)
    hotel = ensure_hotel(session)
    hint = reservation_hint(hotel)
    if result.already:
        return ReservationResult(hint=hint, already=True)
    if not result.ok:
        return ReservationResult(hint=hint, clue=result.message)
    return ReservationResult(hint=hint, clue=result.message)


def current_hallway_beat(session: PlayerSession) -> HallwayBeat | None:
    hotel = ensure_hotel(session)
    beats = _hallway_beats(hotel)
    if hotel.hallway_progress >= len(beats):
        return None
    return beats[hotel.hallway_progress]


@dataclass
class HallwayResult:
    success: bool
    quip: str | None = None
    done: bool = False


def hallway_choice(session: PlayerSession, choice_index: int) -> HallwayResult:
    from mandalay_bay.world_cycle import reservation_access_met, sync_world_cycle

    sync_world_cycle(session)
    hotel = ensure_hotel(session)
    wc = getattr(session, "world_cycle", None)
    if wc and wc.room_evicted:
        return HallwayResult(False, "Settle overdue charges at the front desk.")
    if not reservation_access_met(session):
        return HallwayResult(False, "Complete today's reservation requirement first.")
    beat = current_hallway_beat(session)
    if beat is None:
        hotel.reached_room = True
        return HallwayResult(True, f"Room {hotel.room_number}.", done=True)
    if choice_index < 0 or choice_index >= len(beat.choices):
        return HallwayResult(False, "Pick a direction.")
    pick = beat.choices[choice_index]
    hotel.hallway_log.append(pick.label)
    from mandalay_bay.dining import consume_food_coma_flag

    if consume_food_coma_flag(session):
        return HallwayResult(
            False,
            pick.quip or "Food coma. You drift toward the ice machines instead. Try again.",
        )
    if pick.wing == hotel.wing and pick.quip is None:
        hotel.hallway_progress += 1
        if hotel.hallway_progress >= len(_hallway_beats(hotel)):
            hotel.reached_room = True
            return HallwayResult(True, f"Room {hotel.room_number}.", done=True)
        return HallwayResult(True, "That felt right.")
    return HallwayResult(False, pick.quip or "Dead end.")


def reset_hallway(session: PlayerSession) -> None:
    hotel = ensure_hotel(session)
    hotel.hallway_progress = 0
    hotel.hallway_log.clear()
    hotel.reached_room = False
    # Key stays active: the guest can retry the hallway or skip to the door.


def use_room_key_to_door(session: PlayerSession) -> ActionResult:
    """Skip the hallway once today's check-in has activated the key."""
    from mandalay_bay.world_cycle import (
        can_access_hotel_room,
        grant_room_key_if_reservation_ready,
        reservation_status_message,
    )

    if not can_access_hotel_room(session):
        return ActionResult(False, reservation_status_message(session))
    hotel = ensure_hotel(session)
    if not hotel.room_key_active and not grant_room_key_if_reservation_ready(session):
        return ActionResult(False, "Your key is not active yet. Finish today's check-in first.")
    hotel.room_key_active = True
    hotel.reached_room = True
    return ActionResult(
        True,
        f"The key works on the first try. Room {hotel.room_number}. Carmen pretends not to be impressed.",
    )


def has_booking(hotel: HotelState) -> bool:
    """True while a room is booked in the guest's name."""
    return not (hotel.room_amenities and hotel.room_amenities.checked_out)


def _has_comp(session: PlayerSession, comp_id: str) -> bool:
    rewards: RewardsState | None = getattr(session, "rewards", None)
    return bool(rewards and has_unredeemed_comp(rewards, comp_id))


@dataclass
class TierTerms:
    """What moving into a better room would take right now."""

    ok: bool
    cost: int = 0
    comp: bool = False
    reason: str = ""


def room_tier_terms(session: PlayerSession, target: str) -> TierTerms:
    spec = ROOM_TYPES[target]
    fee = spec["upgrade_fee"]
    if not fee:
        return TierTerms(True)
    if _has_comp(session, spec["comp_id"]):
        return TierTerms(True, comp=True)
    if not is_net_positive(session):
        return TierTerms(False, fee, reason="Get ahead on the casino floor or earn the comp first.")
    if session.wallet.balance < fee:
        return TierTerms(False, fee, reason=f"You need {fmt_chips(fee)} in chips.")
    return TierTerms(True, fee)


def upgrade_room(session: PlayerSession, target: str) -> ActionResult:
    hotel = ensure_hotel(session)
    spec = ROOM_TYPES.get(target)
    if not spec:
        return ActionResult(False, "Unknown room type.")
    if not has_booking(hotel):
        return ActionResult(False, "You have checked out. Book a room first.")
    if ROOM_RANK[target] <= ROOM_RANK.get(hotel.room_type, 0):
        if hotel.room_type == target:
            return ActionResult(False, f"You are already in the {spec['label']}.")
        return ActionResult(False, f"The {spec['label']} is below your current room. Upgrades only go up.")
    terms = room_tier_terms(session, target)
    if not terms.ok:
        return ActionResult(False, terms.reason)
    if terms.comp:
        redeem_comp(session.rewards, spec["comp_id"])
        how = "Your comp covered it"
    else:
        session.wallet.debit(terms.cost, "hotel", f"{spec['label']} upgrade")
        how = f"You paid {fmt_chips(terms.cost)}"
    _apply_room(session, target, spec)
    return ActionResult(True, f"{how}. Welcome to the {spec['label']}, room {hotel.room_number}.")


def nights_text(nights: int) -> str:
    return f"{nights} night{'' if nights == 1 else 's'}"


def record_charge(hotel: HotelState, label: str, amount: int, kind: str = "service", day: int | None = None) -> None:
    """Put a line on the folio."""
    if hotel.room_amenities is None:
        hotel.room_amenities = RoomAmenitiesState()
    hotel.room_amenities.folio_charges.append({"label": label, "amount": amount, "kind": kind, "day": day})


def add_room_night_to_folio(hotel: HotelState, day: int, amount: int) -> None:
    hotel.stay["nights"] += 1
    record_charge(hotel, f"{get_room_type(hotel)['label']}, night of day {day - 1}", amount, "room", day)


def _open_stay(hotel: HotelState) -> None:
    """Start a fresh folio on the room already in the guest's name."""
    if hotel.room_amenities is None:
        hotel.room_amenities = RoomAmenitiesState()
    ra = hotel.room_amenities
    ra.checked_out = False
    ra.folio_charges = []
    ra.minibar_tab = 0
    ra.wake_up_scheduled = False
    hotel.stay = default_stay()
    hotel.late_checkout_used = False
    hotel.late_checkout_pending = False
    hotel.folio_reviewed = False


def extend_stay(session: PlayerSession, nights: int = 1) -> ActionResult:
    """Add nights. After checkout this also gives the room back."""
    if type(nights) is not int or nights <= 0:
        return ActionResult(False, "Nights must be a positive whole number.")
    hotel = ensure_hotel(session)
    comp = nights == 1 and _has_comp(session, "room_night")
    cost = EXTRA_NIGHT_FEE * nights
    if comp:
        redeem_comp(session.rewards, "room_night")
    elif not session.wallet.debit(cost, "hotel", f"Extra {nights_text(nights)}"):
        return ActionResult(False, f"You need {fmt_chips(cost)} to add {nights_text(nights)}.")
    hotel.nights_remaining += nights
    if not has_booking(hotel):
        _open_stay(hotel)
    if not comp:
        record_charge(hotel, "Extra night", cost, "room")
    how = "Your room comp covered it" if comp else f"You paid {fmt_chips(cost)}"
    return ActionResult(True, f"{how}. {nights_text(hotel.nights_remaining)} left on your stay.")


@dataclass
class StayQuote:
    ok: bool
    reason: str
    held: int
    fee: int
    extra: int
    total: int
    comp: bool
    room_night: bool


def booking_range(session: PlayerSession) -> tuple[int, int]:
    """Fewest and most nights a new booking can run for: held nights are all used, so it never starts below them."""
    held = ensure_hotel(session).nights_remaining
    return max(1, held), max(7, held)


def quote_stay(session: PlayerSession, room_type: str, nights: int) -> StayQuote:
    """What a new booking would cost. Unused nights from the last stay come first."""
    hotel = ensure_hotel(session)
    held = min(hotel.nights_remaining, nights)
    keeps_tier = ROOM_RANK[room_type] <= ROOM_RANK.get(hotel.room_type, 0)
    terms = TierTerms(True) if keeps_tier else room_tier_terms(session, room_type)
    room_night = nights > held and _has_comp(session, "room_night")
    extra = EXTRA_NIGHT_FEE * max(0, nights - held - (1 if room_night else 0))
    total = terms.cost + extra
    short = terms.ok and total > session.wallet.balance
    reason = f"You need {fmt_chips(total)} in chips." if short else terms.reason
    return StayQuote(terms.ok and not short, reason, held, terms.cost, extra, total, terms.comp, room_night)


def book_stay(session: PlayerSession, room_type: str, nights: int) -> ActionResult:
    """Book a new stay after checking out."""
    from mandalay_bay.world_cycle import ensure_world_cycle, reservation_status_message

    spec = ROOM_TYPES.get(room_type)
    if not spec:
        return ActionResult(False, "Unknown room type.")
    fewest, most = booking_range(session)
    if type(nights) is not int or not 1 <= nights <= most:
        return ActionResult(False, "Book between one and seven nights.")
    hotel = ensure_hotel(session)
    if has_booking(hotel):
        return ActionResult(False, "You already have a room. Check out first.")
    if nights < fewest:
        return ActionResult(False, f"You have {nights_text(fewest)} held from last time. Book at least that many.")
    overdue = ensure_world_cycle(session).overdue_balance
    if overdue > 0:
        return ActionResult(False, f"Settle the {fmt_chips(overdue)} you owe from last time first.")
    quote = quote_stay(session, room_type, nights)
    if not quote.ok:
        return ActionResult(False, quote.reason)
    if quote.total > 0:
        session.wallet.debit(quote.total, "hotel", f"Booking: {spec['label']}, {nights_text(nights)}")
    if quote.comp:
        redeem_comp(session.rewards, spec["comp_id"])
    if quote.room_night:
        redeem_comp(session.rewards, "room_night")
    _open_stay(hotel)
    if quote.total > 0:
        record_charge(hotel, f"Booking, {nights_text(nights)}", quote.total, "room")
    hotel.nights_remaining = nights
    hotel.reservation_code = _generate_reservation_code()
    _apply_room(session, room_type, spec)
    return ActionResult(
        True,
        f"Booked: {spec['label']}, {nights_text(hotel.nights_remaining)}, "
        f"confirmation {hotel.reservation_code}. {reservation_status_message(session)}",
    )


def _apply_room(session: PlayerSession, room_type: str, spec: dict) -> None:
    hotel = ensure_hotel(session)
    hotel.room_type = room_type
    hotel.wing = spec["wing"]
    hotel.floor = spec["floor"]
    hotel.room_number = _generate_room_number(spec["floor"])
    _clear_key(hotel)


def _clear_key(hotel: HotelState) -> None:
    hotel.found_reservation = False
    hotel.reservation_confirmed_desk = False
    hotel.room_key_active = False
    hotel.reached_room = False
    hotel.hallway_progress = 0
    hotel.hallway_log.clear()
    hotel.key_held_for_day = None


def fmt_chips(amount: int) -> str:
    return f"${amount:,}"


def build_folio_lines(session: PlayerSession) -> list[str]:
    """The folio as plain lines: every charge, what is due and tonight's bill."""
    from mandalay_bay.resort_bridge import get_session_tier_index
    from mandalay_bay.world_cycle import ensure_world_cycle, get_daily_charge_total

    hotel = ensure_hotel(session)
    ra = hotel.room_amenities or RoomAmenitiesState()
    wc = ensure_world_cycle(session)
    rows = list(ra.folio_charges)
    if not rows and ra.minibar_tab > 0:
        rows.append({"label": "Minibar tab", "amount": ra.minibar_tab})
    lines = [f"Folio for room {hotel.room_number}, confirmation {hotel.reservation_code}"]
    lines += [f"{row['label']}: {fmt_chips(row['amount'])}" for row in rows]
    amenities = getattr(session, "amenities", None)
    if amenities and amenities.purchased_items:
        lines.append(f"Shop deliveries to your room: {len(amenities.purchased_items)}")
    if wc.overdue_balance > 0:
        lines.append(f"Overdue: {fmt_chips(wc.overdue_balance)}")
    if wc.deferred_charge > 0:
        lines.append(f"Held back by late checkout: {fmt_chips(wc.deferred_charge)}")
    if has_booking(hotel) and hotel.nights_remaining > 0:
        tonight = get_daily_charge_total(hotel, get_session_tier_index(session), session)["total"]
        if tonight > 0:
            lines.append(f"Tonight: {fmt_chips(tonight)} (posts at dawn)")
    if len(lines) == 1:
        lines.append("No charges. Suspiciously responsible for Vegas.")
    total = sum(row["amount"] for row in rows)
    if total > 0:
        lines.append(f"Running folio total: {fmt_chips(total)}")
    return lines


def review_folio(session: PlayerSession) -> ActionResult:
    hotel = ensure_hotel(session)
    hotel.folio_reviewed = True
    body = "\n".join(build_folio_lines(session))
    return ActionResult(True, body)


def late_checkout(session: PlayerSession) -> ActionResult:
    """Keep the key through the next dawn. The night's bill waits a day. Once a stay."""
    hotel = ensure_hotel(session)
    if not has_booking(hotel):
        return ActionResult(False, "You have already checked out.")
    if hotel.room_evicted:
        return ActionResult(False, "Settle the overdue charges first.")
    if hotel.late_checkout_used:
        return ActionResult(False, "You have already had late checkout on this stay.")
    bank = getattr(session, "bank", None)
    if bank is not None and bank.has_perk("late_checkout_credit"):
        bank.consume_perk("late_checkout_credit")
        how = "Your offshore late-checkout credit covered it."
    elif is_net_positive(session):
        how = "Carmen comps it, since you are ahead on the floor."
    else:
        cost = 75
        if not session.wallet.debit(cost, "hotel", "Late checkout"):
            return ActionResult(
                False,
                f"You need {fmt_chips(cost)}, a winning night on the floor, or an offshore late-checkout credit.",
            )
        record_charge(hotel, "Late checkout", cost, "room")
        how = f"You paid {fmt_chips(cost)}."
    hotel.late_checkout_used = True
    hotel.late_checkout_pending = True
    return ActionResult(
        True, f"{how} Two extra hours: your key works through the next dawn, and that night's bill waits a day."
    )


WAKE_UP_ALARMS = (
    "Steve Harvest: \"Rise and shine! Survey says... you're late for brunch!\"",
    "Shark Reef feed narration: \"The sand tiger approaches... your alarm clock.\"",
    "Convention keynote: \"Synergy waits for no one. Especially not you.\"",
)


def _pick_alarm() -> str:
    from blackjack.rng import SECURE_RANDOM

    return SECURE_RANDOM.choice(WAKE_UP_ALARMS)


def wake_up_call(session: PlayerSession) -> ActionResult:
    """Ring the phone now instead of at dawn."""
    hotel = ensure_hotel(session)
    if hotel.room_amenities is None:
        hotel.room_amenities = RoomAmenitiesState()
    hotel.room_amenities.wake_up_scheduled = False
    return ActionResult(True, _pick_alarm())


def ring_wake_up_call(session: PlayerSession, days_away: int = 1) -> dict | None:
    """The scheduled call at dawn: breakfast if you answer, a fee if you sleep on."""
    hotel = session.hotel
    ra = hotel.room_amenities
    if ra is None or not ra.wake_up_scheduled:
        return None
    ra.wake_up_scheduled = False
    alarm = _pick_alarm()
    if days_away > 1:
        return {"alarm": alarm, "answered": False, "chips": 0, "text": "Your wake-up call rang in an empty room."}
    if get_intoxication_level(session) >= SLEEP_THROUGH_LEVEL and not has_mood(session, "rested"):
        fee = WAKE_FEE if session.wallet.debit(WAKE_FEE, "hotel", "Missed wake-up call") else 0
        text = "You slept through your wake-up call."
        if fee:
            text += f" The second knock cost {fmt_chips(fee)}."
        return {"alarm": alarm, "answered": False, "chips": -fee, "text": text}
    hotel.stay["wake"] += 1
    session.wallet.credit(WAKE_BONUS, "hotel", "Early riser breakfast credit")
    text = f"You answered the wake-up call and got {fmt_chips(WAKE_BONUS)} toward breakfast."
    return {"alarm": alarm, "answered": True, "chips": WAKE_BONUS, "text": text}


def rate_stay(hotel: HotelState) -> tuple[int, list[dict]]:
    """How the stay rates, with the reason for every star."""
    stay = {**default_stay(), **(hotel.stay or {})}
    stories = len(hotel.room_amenities.unlocked_events) if hotel.room_amenities else 0
    checks = [
        {"ok": not stay["evicted"] and not hotel.room_evicted, "label": "Paid your way"},
        {"ok": stay["nights"] > 0, "label": "Slept at least one night"},
        {"ok": stay["service"] + stay["spa"] > 0, "label": "Ordered in, or visited the spa"},
        {"ok": stay["tips"] > 0, "label": "Tipped housekeeping"},
        {"ok": stay["wake"] > 0 or stories >= 3, "label": "Up with the wake-up call, or three room stories found"},
    ]
    return max(1, sum(check["ok"] for check in checks)), checks


def close_stay(session: PlayerSession, *, day: int | None = None, express: bool = False) -> dict:
    """End the stay: key off, nightly bill stopped, stars given and the bonus paid."""
    hotel = session.hotel
    if hotel.room_amenities is None:
        hotel.room_amenities = RoomAmenitiesState()
    ra = hotel.room_amenities
    stars, checks = rate_stay(hotel)
    rows = [dict(row) for row in ra.folio_charges]
    spent = sum(row["amount"] for row in rows)
    rate = STAR_REBATE[stars] + (2 if express else 0) + perk_total(session, "rebate")
    bonus = spent * rate // 100
    hotel.last_stay = {
        "code": hotel.reservation_code, "room_type": hotel.room_type, "room_number": hotel.room_number,
        "nights": hotel.stay.get("nights", 0), "rows": rows, "spent": spent, "stars": stars,
        "checks": checks, "rate": rate, "bonus": bonus, "day": day,
    }
    hotel.stays_completed += 1
    ra.checked_out = True
    ra.wake_up_scheduled = False
    hotel.late_checkout_pending = False
    _clear_key(hotel)
    if bonus > 0:
        session.wallet.credit(bonus, "hotel", f"Stay bonus, {stars} stars")
    return hotel.last_stay


def _check_out(session: PlayerSession, *, express: bool) -> ActionResult:
    from mandalay_bay.world_cycle import ensure_world_cycle

    hotel = ensure_hotel(session)
    wc = ensure_world_cycle(session)
    due = wc.overdue_balance + wc.deferred_charge
    if due > 0 and not session.wallet.debit(due, "hotel", "Folio settled at checkout"):
        return ActionResult(False, f"You owe {fmt_chips(due)} and do not have the chips. Settle it before you check out.")
    wc.overdue_balance = 0
    wc.deferred_charge = 0
    wc.room_evicted = False
    hotel.room_evicted = False
    hotel.nights_remaining = max(0, hotel.nights_remaining - 1)
    receipt = close_stay(session, express=express)
    parts = [f"Checked out of room {receipt['room_number']}. {receipt['stars']} of 5 stars."]
    if receipt["bonus"] > 0:
        parts.append(f"Stay bonus: {fmt_chips(receipt['bonus'])}.")
    held = hotel.nights_remaining
    if held > 0:
        parts.append(f"{nights_text(held)} you did not use {'is' if held == 1 else 'are'} held for your next booking.")
    return ActionResult(True, " ".join(parts))


def checkout_stay(session: PlayerSession) -> ActionResult:
    if not has_booking(ensure_hotel(session)):
        return ActionResult(False, "You have already checked out. The carpet misses you.")
    return _check_out(session, express=False)


def express_checkout(session: PlayerSession) -> ActionResult:
    """Pearl and up: no line, and two more points on the bonus."""
    from mandalay_bay.resort_bridge import get_session_tier_index

    if not has_booking(ensure_hotel(session)):
        return ActionResult(False, "You have already checked out.")
    if get_session_tier_index(session) < 1:
        return ActionResult(False, "Express checkout is for Pearl members and up.")
    return _check_out(session, express=True)
