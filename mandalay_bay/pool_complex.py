"""The pool deck: six places, four games and the stories they unlock. Mirrors docs/js/pool-complex.js."""

from __future__ import annotations

from dataclasses import dataclass, field

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.chips import TransactionKind
from mandalay_bay.hotel import fmt_chips, is_net_positive
from mandalay_bay.intoxication import POOL_CONSUMABLE_IDS, record_consumption
from mandalay_bay.rewards import tier_for_wagered
from mandalay_bay.rewards_perks import tier_index
from mandalay_bay.session import PlayerSession

POOL_PRICES = {
    "wave": 20, "rave": 40, "ring_min": 10, "ring_max": 500,
    "cabana": 200, "bottle": 85, "cover": 75, "frozen": 18, "vip": 50,
}
CABANA_MEMBER_RATE = 0.8

SWELLS = (
    {"id": "ripple", "label": "Ripple", "chance": 0.55, "good": 8, "perfect": 10},
    {"id": "roller", "label": "Roller", "chance": 0.35, "good": 20, "perfect": 25},
    {"id": "giant", "label": "Giant", "chance": 0.1, "good": 40, "perfect": 48},
)
WAVE_BEATS = 5

RING_TARGETS = (
    {"id": "tube", "label": "Inner tube", "chance": 0.45, "pays": 2},
    {"id": "tower", "label": "Lifeguard tower", "chance": 0.3, "pays": 3},
    {"id": "post", "label": "Cabana post", "chance": 0.17, "pays": 5},
)
RING_AIM = {"true": 1.0, "near": 0.7, "wide": 0.3}

RAVE_MOVES = ("Fist pump", "Shuffle", "Glow spin", "Hands up")
RAVE_ROUNDS = (3, 4, 5)
RAVE_PART_PAY = (0, 10, 20)
RAVE_TIPS = ({"chance": 0.6, "pays": 25}, {"chance": 0.3, "pays": 40}, {"chance": 0.1, "pays": 90})

POOL_ZONES = {
    "wave_pool": {"label": "Wave Pool", "description": "Eleven acres of artificial surf. Ride a wave, or toss a ring for chips."},
    "hot_tubs": {"label": "Hot Tubs", "description": "Warm water, soft light and very loose lips."},
    "cabanas": {"label": "Cabanas", "description": "Shade, a day bed and a number to call for champagne."},
    "shark_reef": {"label": "Shark Reef", "description": "Bring a camera. Five species, one tank and no flash, please."},
    "beach_club": {"label": "Beach Club", "description": "A quiet sun deck for guests over 21, with its own bar."},
    "beach_rave": {"label": "Beach Rave", "description": "Glow sticks, a DJ and one dance to remember."},
}

SHARK_SPECIES = {
    "sand_tiger": {"label": "Sand tiger shark"},
    "green_sea_turtle": {"label": "Green sea turtle"},
    "sawfish": {"label": "Largetooth sawfish"},
    "golden_ray": {"label": "Golden cownose ray"},
    "jellyfish": {"label": "Pacific sea nettle", "in_text": "Pacific sea nettle"},
}

POOL_EVENTS = {
    "first_splash": {
        "label": "First splash",
        "narrative": "The wave catches you perfectly. Chlorinated triumph.",
        "requires": {"zones": ["wave_pool"]},
    },
    "steam_and_chips": {
        "label": "Steam and chips",
        "narrative": "The hot tub has heard about your winning run. The bubbles applaud.",
        "requires": {"zones": ["hot_tubs"], "net_positive": True},
    },
    "cabana_king": {
        "label": "Cabana king",
        "narrative": "Your cabana, your rules. The ice bucket respects you.",
        "requires": {"flags": ["cabana_booked"]},
    },
    "reef_photographer": {
        "label": "Reef photographer",
        "narrative": "Five species captured. The gift shop sells your enthusiasm back to you.",
        "requires": {"shark_photos": 5},
    },
    "beach_club_initiate": {
        "label": "Beach club regular",
        "narrative": "You survived the rope line. The sun deck nods approvingly.",
        "requires": {"zones": ["beach_club"]},
    },
    "rave_til_dawn": {
        "label": "Rave till dawn",
        "narrative": "Glow sticks, bass drops and a wave pool still going at 2 AM.",
        "requires": {"zones": ["beach_rave"], "flags": ["rave_danced"]},
    },
    "eleven_acres": {
        "label": "Eleven acres conquered",
        "narrative": "Every zone in the complex. The lifeguard salutes. You need a nap.",
        "requires": {"zones": list(POOL_ZONES.keys())},
    },
    "steve_at_the_reef": {
        "label": "The voice of the reef",
        "narrative": "A game show host is narrating the shark tunnel. Survey says: apex predator.",
        "requires": {"zones": ["shark_reef"], "flags": ["steve_reef_rumor"]},
    },
}


@dataclass
class PoolComplexState:
    visited_zones: list[str] = field(default_factory=list)
    action_log: list[str] = field(default_factory=list)
    unlocked_events: list[str] = field(default_factory=list)
    flags: dict[str, bool] = field(default_factory=dict)
    wave_wins: int = 0
    ring_toss_wins: int = 0
    shark_photos: list[str] = field(default_factory=list)
    hot_tub_soaks: int = 0
    wave_target: int | None = None
    """Beat the paid-for wave breaks on; None when no ride is owed."""
    wave_swell: str | None = None
    rave_moves: list[int] = field(default_factory=list)
    rave_round: int = 0
    rave_step: int = 0
    cabana_day: int | None = None


@dataclass
class PoolResult:
    ok: bool
    message: str
    unlock: str | None = None
    won: bool = False
    payout: int = 0
    over: bool = False


def default_pool_complex_state() -> PoolComplexState:
    return PoolComplexState()


def ensure_pool_complex(session: PlayerSession) -> PoolComplexState:
    if not hasattr(session, "pool_complex") or session.pool_complex is None:
        session.pool_complex = default_pool_complex_state()
    pc = session.pool_complex
    if len(pc.rave_moves) != RAVE_ROUNDS[-1]:
        pc.rave_moves = []
    if pc.wave_swell is None:
        pc.wave_target = None
    return pc


def _has_all(haystack: list[str], needles: list[str]) -> bool:
    return all(n in haystack for n in needles)


def _requirements_met(session: PlayerSession, pc: PoolComplexState, event: dict) -> bool:
    req = event["requires"]
    if "zones" in req and not _has_all(pc.visited_zones, req["zones"]):
        return False
    if "shark_photos" in req and len(pc.shark_photos) < req["shark_photos"]:
        return False
    if "flags" in req and not all(pc.flags.get(f) for f in req["flags"]):
        return False
    if req.get("net_positive") and not is_net_positive(session):
        return False
    return True


def _try_unlock_events(session: PlayerSession) -> list[dict]:
    pc = ensure_pool_complex(session)
    unlocked = []
    for event_id, event in POOL_EVENTS.items():
        if event_id in pc.unlocked_events:
            continue
        if not _requirements_met(session, pc, event):
            continue
        pc.unlocked_events.append(event_id)
        pc.action_log.append(event["narrative"])
        unlocked.append(event)
    return unlocked


def _visit_zone(session: PlayerSession, zone_id: str) -> list[dict]:
    pc = ensure_pool_complex(session)
    if zone_id not in pc.visited_zones:
        pc.visited_zones.append(zone_id)
    return _try_unlock_events(session)


def _finish(message: str, unlocked: list[dict], *, won: bool = False, payout: int = 0, over: bool = False) -> PoolResult:
    if unlocked:
        message += f"\nStory found: {', '.join(e['label'] for e in unlocked)}."
    return PoolResult(True, message, won=won, payout=payout, over=over)


def _draw(entries: tuple[dict, ...]) -> dict:
    roll = SECURE_RANDOM.random()
    for entry in entries:
        roll -= entry["chance"]
        if roll < 0:
            return entry
    return entries[-1]


def _short(session: PlayerSession, thing: str, cost: int) -> PoolResult:
    return PoolResult(False, f"{thing} is {fmt_chips(cost)}. You have {fmt_chips(session.wallet.balance)}.")


def enter_zone(session: PlayerSession, zone_id: str) -> PoolResult:
    zone = POOL_ZONES.get(zone_id)
    if not zone:
        return PoolResult(False, "That door is a maintenance closet.")
    if zone_id == "beach_club":
        return enter_beach_club(session)
    return _finish(zone["description"], _visit_zone(session, zone_id))


def start_wave(session: PlayerSession) -> PoolResult:
    """Buy a ride. Its size and breaking beat are settled here; a ride already paid for is kept."""
    pc = ensure_pool_complex(session)
    if pc.wave_target is not None:
        return PoolResult(True, "Your wave is waiting.")
    if not session.wallet.debit(POOL_PRICES["wave"], "pool", "Wave pool ride", kind=TransactionKind.WAGER):
        return _short(session, "A ride", POOL_PRICES["wave"])
    unlocked = _visit_zone(session, "wave_pool")
    pc.wave_swell = _draw(SWELLS)["id"]
    pc.wave_target = SECURE_RANDOM.randint(2, WAVE_BEATS)
    return _finish("Paddle out and watch the crest.", unlocked)


def finish_wave(session: PlayerSession, grade: str) -> PoolResult:
    pc = ensure_pool_complex(session)
    if pc.wave_target is None:
        return PoolResult(False, "Buy a ride first.")
    swell = next((s for s in SWELLS if s["id"] == pc.wave_swell), SWELLS[0])
    pc.wave_target = pc.wave_swell = None
    payout = swell.get(grade, 0) if grade in ("good", "perfect") else 0
    if not payout:
        return PoolResult(True, "The wave goes over your head. Dry off and try the next one.")
    pc.wave_wins += 1
    session.wallet.credit(payout, "pool", "Wave pool judges", kind=TransactionKind.WIN)
    praise = "Perfect timing" if grade == "perfect" else "Good timing"
    message = f"{praise} on a {swell['label'].lower()}. The judges pay {fmt_chips(payout)}."
    return _finish(message, _try_unlock_events(session), won=True, payout=payout)


def play_catch_wave(session: PlayerSession, beat: int = 3) -> PoolResult:
    """One whole ride, jumping on ``beat``. On the beat is perfect, one beat out is good."""
    start = start_wave(session)
    if not start.ok:
        return start
    miss = abs(beat - ensure_pool_complex(session).wave_target)
    return finish_wave(session, "perfect" if miss == 0 else "good" if miss == 1 else "miss")


def ring_chance(ring_index: int, aim: str = "true") -> float:
    return RING_TARGETS[ring_index]["chance"] * RING_AIM.get(aim, RING_AIM["wide"])


def play_ring_toss(session: PlayerSession, bet: int, ring_index: int, aim: str = "true") -> PoolResult:
    if type(ring_index) is not int or not 0 <= ring_index < len(RING_TARGETS):
        return PoolResult(False, "Pick a target.")
    if type(bet) is not int or not POOL_PRICES["ring_min"] <= bet <= POOL_PRICES["ring_max"]:
        return PoolResult(False, f"Rings are {fmt_chips(POOL_PRICES['ring_min'])} to {fmt_chips(POOL_PRICES['ring_max'])} a throw.")
    target = RING_TARGETS[ring_index]
    pc = ensure_pool_complex(session)
    if not session.wallet.debit(bet, "pool", "Ring toss", kind=TransactionKind.WAGER):
        return _short(session, "That throw", bet)
    visited = _visit_zone(session, "wave_pool")
    if SECURE_RANDOM.random() >= ring_chance(ring_index, aim):
        return _finish(f"The ring kisses the {target['label'].lower()} and sinks. You lose {fmt_chips(bet)}.", visited)
    payout = bet * target["pays"]
    session.wallet.credit(payout, "pool", "Ring toss winner", kind=TransactionKind.WIN)
    pc.ring_toss_wins += 1
    message = f"Ringer on the {target['label'].lower()}. You win {fmt_chips(payout - bet)}."
    return _finish(message, visited + _try_unlock_events(session), won=True, payout=payout)


def photograph_shark(session: PlayerSession, species_id: str) -> PoolResult:
    pc = ensure_pool_complex(session)
    visited = _visit_zone(session, "shark_reef")
    species = SHARK_SPECIES.get(species_id)
    if not species:
        return PoolResult(False, "Only water in that one.")
    if species_id in pc.shark_photos:
        name = species.get("in_text", species["label"].lower())
        return _finish(f"Another {name}. It is already in the album.", visited)
    pc.shark_photos.append(species_id)
    message = f"{species['label']}. That is {len(pc.shark_photos)} of 5 for the album."
    return _finish(message, visited + _try_unlock_events(session))


SOAKS = {
    "gossip": {
        "label": "Listen to the gossip",
        "message": "Word in the bubbles is that a game show host was at the reef yesterday, narrating the sharks.",
        "flag": "steve_reef_rumor",
    },
    "relax": {"label": "Just soak", "message": "You soak until your chips feel lighter. They are not. You are."},
    "challenge": {
        "label": "Ten minutes without checking the odds",
        "message": "A stranger bets you cannot do it. You last four, which is the tub record.",
    },
}


def soak_hot_tub(session: PlayerSession, choice_id: str) -> PoolResult:
    soak = SOAKS.get(choice_id)
    if not soak:
        return PoolResult(False, "Pick a way to soak.")
    pc = ensure_pool_complex(session)
    pc.hot_tub_soaks += 1
    if soak.get("flag"):
        pc.flags[soak["flag"]] = True
    return _finish(soak["message"], _visit_zone(session, "hot_tubs"))


def cabana_price(session: PlayerSession) -> int:
    wagered = session.rewards.lifetime_wagered if getattr(session, "rewards", None) else 0
    member = tier_index(tier_for_wagered(wagered).id) >= 1
    return round(POOL_PRICES["cabana"] * CABANA_MEMBER_RATE) if member else POOL_PRICES["cabana"]


def _today(session: PlayerSession) -> int:
    # world_cycle reaches back here through resort_bridge, so it cannot be imported at the top.
    from mandalay_bay.world_cycle import get_world_cycle_state

    return get_world_cycle_state(session)["day_index"]


def cabana_today(session: PlayerSession) -> bool:
    """A rental runs until the resort's day turns over."""
    day = ensure_pool_complex(session).cabana_day
    return day is not None and day == _today(session)


def book_cabana(session: PlayerSession, *, free: bool = False) -> PoolResult:
    """``free`` when the club pays."""
    pc = ensure_pool_complex(session)
    visited = _visit_zone(session, "cabanas")
    if cabana_today(session):
        return _finish("Your cabana is ready, and it is yours all day.", visited)
    cost = 0 if free else cabana_price(session)
    if cost and not session.wallet.debit(cost, "pool", "Cabana rental"):
        return _short(session, "A cabana for the day", cost)
    pc.flags["cabana_booked"] = True
    pc.cabana_day = _today(session)
    paid = f"The cabana is yours for the day. {fmt_chips(cost)} paid."
    message = paid if cost else "The cabana is yours for the day, with our compliments."
    return _finish(message, visited + _try_unlock_events(session))


CABANA_SERVICES = {
    "bottle": {
        "label": "Order champagne", "price": POOL_PRICES["bottle"],
        "message": "Champagne arrives on ice, with two glasses in case you make a friend.",
    },
    "nap": {"label": "Take a nap", "price": 0, "message": "You sleep through the hottest hour of the day. Smart money."},
    "people_watch": {
        "label": "Watch the pool go by", "price": 0,
        "message": "A man in a flamingo ring is losing an argument with a wave. Free entertainment.",
    },
}


def cabana_service(session: PlayerSession, service_id: str) -> PoolResult:
    if not cabana_today(session):
        return PoolResult(False, "Book a cabana first.")
    service = CABANA_SERVICES.get(service_id)
    if not service:
        return PoolResult(False, "Curtis does not know that one.")
    if service["price"] and not session.wallet.debit(service["price"], "pool", "Cabana service"):
        return _short(session, "That", service["price"])
    if service_id == "bottle":
        record_consumption(session, POOL_CONSUMABLE_IDS["bottle"], source="pool_cabana")
    return PoolResult(True, service["message"])


def enter_beach_club(session: PlayerSession) -> PoolResult:
    """Pay the cover once; the pass then lasts for the stay."""
    pc = ensure_pool_complex(session)
    if pc.flags.get("beach_club_pass"):
        return _finish("Welcome back. The rope remembers you.", _visit_zone(session, "beach_club"))
    if not session.wallet.debit(POOL_PRICES["cover"], "pool", "Beach club cover"):
        return _short(session, "The cover", POOL_PRICES["cover"])
    pc.flags["beach_club_pass"] = True
    message = f"{fmt_chips(POOL_PRICES['cover'])} cover paid. Your pass is good for the whole stay."
    return _finish(message, _visit_zone(session, "beach_club"))


BEACH_CLUB_ACTIONS = {
    "bar": {"label": "Frozen cocktail", "price": POOL_PRICES["frozen"], "message": "Cold, bright and gone in four sips."},
    "sun_deck": {
        "label": "Claim a lounger", "price": 0,
        "message": "You find the last lounger in the sun and defend it with a towel.",
    },
    "vip_rope": {
        "label": "Sit on the quiet deck", "price": POOL_PRICES["vip"],
        "message": "Fewer people, better cushions, and somebody brings cold towels.",
    },
}


def beach_club_action(session: PlayerSession, action_id: str) -> PoolResult:
    if not ensure_pool_complex(session).flags.get("beach_club_pass"):
        return PoolResult(False, "The rope is closed until you pay the cover.")
    action = BEACH_CLUB_ACTIONS.get(action_id)
    if not action:
        return PoolResult(False, "Pick something on the deck.")
    if action["price"] and not session.wallet.debit(action["price"], "pool", "Beach club"):
        return _short(session, "That", action["price"])
    if action_id == "bar":
        record_consumption(session, POOL_CONSUMABLE_IDS["bar"], source="pool_beach_club")
    return PoolResult(True, action["message"])


def start_rave_dance(session: PlayerSession) -> PoolResult:
    """Buy a dance: one sequence, repeated for 3, then 4, then 5 moves."""
    pc = ensure_pool_complex(session)
    if pc.rave_moves:
        return PoolResult(True, "The DJ is waiting for you.")
    if not session.wallet.debit(POOL_PRICES["rave"], "pool", "Beach rave dance", kind=TransactionKind.WAGER):
        return _short(session, "A dance", POOL_PRICES["rave"])
    pc.rave_moves = [SECURE_RANDOM.randint(0, len(RAVE_MOVES) - 1) for _ in range(RAVE_ROUNDS[-1])]
    pc.rave_round = pc.rave_step = 0
    return _finish("Watch the pads, then dance it back.", _visit_zone(session, "beach_rave"))


def rave_sequence(session: PlayerSession) -> list[int]:
    """The moves the DJ is showing right now."""
    pc = ensure_pool_complex(session)
    return pc.rave_moves[: RAVE_ROUNDS[pc.rave_round]]


def _end_rave(session: PlayerSession, payout: int, message: str) -> PoolResult:
    pc = ensure_pool_complex(session)
    pc.rave_moves = []
    pc.rave_round = pc.rave_step = 0
    if payout:
        session.wallet.credit(payout, "pool", "Beach rave crowd", kind=TransactionKind.WIN)
    return _finish(message, _try_unlock_events(session), won=payout > 0, payout=payout, over=True)


def submit_rave_move(session: PlayerSession, move_index: int) -> PoolResult:
    pc = ensure_pool_complex(session)
    if not pc.rave_moves:
        return PoolResult(False, "Buy a dance first.")
    if type(move_index) is not int or not 0 <= move_index < len(RAVE_MOVES):
        return PoolResult(False, "Pick a move.")
    if pc.rave_moves[pc.rave_step] != move_index:
        pay = RAVE_PART_PAY[pc.rave_round]
        crowd = f"The crowd still throws in {fmt_chips(pay)}." if pay else "The crowd claps anyway."
        return _end_rave(session, pay, f"{RAVE_MOVES[move_index]} was off the beat. {crowd}")
    pc.rave_step += 1
    if pc.rave_step < RAVE_ROUNDS[pc.rave_round]:
        return PoolResult(True, RAVE_MOVES[move_index])
    if pc.rave_round < len(RAVE_ROUNDS) - 1:
        pc.rave_round += 1
        pc.rave_step = 0
        return PoolResult(True, f"Round {pc.rave_round} done. Next comes {RAVE_ROUNDS[pc.rave_round]} moves.")
    pc.flags["rave_danced"] = True
    tip = _draw(RAVE_TIPS)["pays"]
    return _end_rave(session, tip, f"All three rounds. The crowd tips you {fmt_chips(tip)}.")


def get_pool_summary(session: PlayerSession) -> str:
    pc = ensure_pool_complex(session)
    parts = []
    if pc.visited_zones:
        parts.append(f"{len(pc.visited_zones)} of 6 places visited")
    if pc.shark_photos:
        parts.append(f"{len(pc.shark_photos)} of 5 reef photos")
    if pc.unlocked_events:
        parts.append(f"{len(pc.unlocked_events)} of {len(POOL_EVENTS)} stories")
    if cabana_today(session):
        parts.append("cabana booked")
    return f"{', '.join(parts)}." if parts else "Eleven acres of water, and not a towel in sight."
