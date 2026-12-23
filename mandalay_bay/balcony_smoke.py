"""Your balcony, high over the Strip: something to smoke, and a city to pick out."""

from __future__ import annotations

from dataclasses import dataclass, field

from mandalay_bay.hotel import ensure_hotel
from mandalay_bay.intoxication import record_consumption
from mandalay_bay.session import PlayerSession
from mandalay_bay.world_cycle import can_access_hotel_room

BALCONY_JOINT_ID = "balcony_suite_joint"
# Every guest room has a balcony.
BALCONY_SMOKE_ROOM_TYPES = ("standard", "suite", "penthouse")
# How many puffs before it burns down.
BALCONY_HIT_MAX = 5

BALCONY_VIBE_LINES = [
    "The beam from the pyramid goes straight up and does not come back.",
    "Down there the traffic moves like chips across a felt.",
    "Somebody on the boulevard is singing. They are nearly in tune.",
    "A warm wind lifts the ember. Somewhere below, somebody loses a bet and laughs.",
    "The fountains start again. You can just about hear the music.",
    "Your own reflection in the glass looks very relaxed about all this.",
    "The lights run together into one long gold smear. Perfect.",
]

# What there is to pick out from the rail.
BALCONY_SIGHTS = [
    {"id": "pyramid", "name": "The pyramid", "text": "Forty thousand moths live in that beam, and every one of them thinks it is the headliner."},
    {"id": "wheel", "name": "The big wheel", "text": "One turn takes half an hour. Somebody up there is being proposed to. Somebody always is."},
    {"id": "tower", "name": "The little Paris", "text": "Half the size of the real one, and twice as many places to buy a hot dog."},
    {"id": "fountains", "name": "The fountains", "text": "A thousand jets, all in time. The hotel next door has a hose, and tries."},
    {"id": "sphere", "name": "The great round thing", "text": "Tonight it is an enormous eye. It blinks. You wave, to be polite."},
    {"id": "plane", "name": "The last flight out", "text": "Two hundred people going home with a story, and one of them with a stuffed shark."},
]


@dataclass
class BalconySmokeState:
    visits: int = 0
    lifetime_hits: int = 0
    last_visit_at: int | None = None
    eggs: list[str] = field(default_factory=list)
    sights: list[str] = field(default_factory=list)


@dataclass
class BalconySitting:
    room_type: str
    room_number: int
    floor: int
    hits: int = 0
    closed: bool = False


@dataclass
class ActionResult:
    ok: bool
    message: str
    hits: int = 0
    done: bool = False
    egg: str | None = None


def ensure_balcony_smoke(session: PlayerSession) -> BalconySmokeState:
    if not hasattr(session, "balcony_smoke") or session.balcony_smoke is None:
        session.balcony_smoke = BalconySmokeState()
    return session.balcony_smoke


def can_enter_balcony_smoke(session: PlayerSession) -> ActionResult:
    hotel = ensure_hotel(session)
    if not can_access_hotel_room(session) or not hotel.reached_room:
        return ActionResult(False, "Go up to your room first. The balcony is on the other side of the curtains.")
    return ActionResult(True, "The door slides open and the whole Strip is there.")


def start_balcony_visit(session: PlayerSession) -> tuple[ActionResult, BalconySitting | None]:
    gate = can_enter_balcony_smoke(session)
    if not gate.ok:
        return gate, None
    hotel = ensure_hotel(session)
    ensure_balcony_smoke(session).visits += 1
    return gate, BalconySitting(room_type=hotel.room_type, room_number=hotel.room_number, floor=hotel.floor)


def _find(ledger: BalconySmokeState, egg: str) -> str | None:
    """Unlock something once. Returns its id the first time, and None after that."""
    if egg in ledger.eggs:
        return None
    ledger.eggs.append(egg)
    return egg


def take_balcony_hit(session: PlayerSession, sitting: BalconySitting) -> ActionResult:
    if sitting.closed:
        return ActionResult(False, "Step out onto the balcony first.", done=True)
    if sitting.hits >= BALCONY_HIT_MAX:
        return ActionResult(False, "It has burned right down. Stay for the view.", hits=sitting.hits, done=True)
    record_consumption(session, BALCONY_JOINT_ID, source="balcony_smoke")
    sitting.hits += 1
    ledger = ensure_balcony_smoke(session)
    ledger.lifetime_hits += 1
    egg = _find(ledger, "high_roller_haze") if sitting.hits >= 3 else None
    vibe = BALCONY_VIBE_LINES[(sitting.hits + sitting.room_number) % len(BALCONY_VIBE_LINES)]
    return ActionResult(True, vibe, hits=sitting.hits, done=sitting.hits >= BALCONY_HIT_MAX, egg=egg)


def look_at_sight(session: PlayerSession, sight_id: str) -> ActionResult:
    """Look at one of the sights. The first time you have seen all of them is remembered."""
    sight = next((entry for entry in BALCONY_SIGHTS if entry["id"] == sight_id), None)
    if sight is None:
        return ActionResult(False, "Only dark out there.")
    ledger = ensure_balcony_smoke(session)
    if sight_id not in ledger.sights:
        ledger.sights.append(sight_id)
    egg = _find(ledger, "whole_strip") if len(ledger.sights) == len(BALCONY_SIGHTS) else None
    return ActionResult(True, sight["text"], egg=egg)


def close_balcony_sitting(session: PlayerSession, sitting: BalconySitting) -> ActionResult:
    sitting.closed = True
    if not sitting.hits:
        return ActionResult(True, "Back inside. The carpet is exactly as you left it.")
    puffs = "puff" if sitting.hits == 1 else "puffs"
    return ActionResult(
        True, f"Back inside after {sitting.hits} {puffs}. The Strip carries on without you.", hits=sitting.hits
    )
