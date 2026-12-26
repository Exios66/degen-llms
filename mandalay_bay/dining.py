"""Resort dining: menus, how full and composed you are, who stops by, and the bill."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any
from collections.abc import Callable

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.intoxication import get_intoxication_level, is_heightened_intoxication, record_consumption
from mandalay_bay.rounding import round_half_up
from mandalay_bay.session import PlayerSession

FULLNESS_MAX = 100
COMPOSURE_MAX = 100
DINING_CUTOFF_INTOX = 85

# How much of what you have ordered the house will ever take off one bill.
GIFT_SHARE = 0.2
# Fullness you still carry into the next meal after eating too much at the last one.
STILL_FULL = 35

COURSES: dict[str, str] = {"start": "To start", "main": "Mains", "finish": "To finish", "pour": "To drink"}

DINING_VENUES: tuple[dict[str, Any], ...] = (
    {
        "id": "aureole",
        "name": "Aureole",
        "chef": "Charlie Palmer",
        "type": "American fine dining",
        "price_range": "$$$$$",
        "hours": "Dinner nightly",
        "location": "East lobby",
        "description": "A four-story wine tower with wine angels on wires, and a kitchen that takes its time.",
        "menu": (
            {"id": "aur_amuse", "name": "Amuse-Bouche Flight", "description": "Three tiny bites that cost more than your first apartment.", "price": 28, "course": "start", "kind": "food", "satiation": 6, "prestige": 2},
            {"id": "aur_tasting", "name": "Seasonal Tasting Menu", "description": "Seven courses. The last three are a blur.", "price": 185, "course": "main", "kind": "food", "satiation": 28, "prestige": 5},
            {"id": "aur_steak", "name": "Dry-Aged Ribeye", "description": "Forty-five days of patience. Ten minutes of glory.", "price": 96, "course": "main", "kind": "food", "satiation": 22, "prestige": 4},
            {"id": "aur_dessert", "name": "Chocolate Sphere", "description": "Hot sauce poured at the table. Applause optional.", "price": 32, "course": "finish", "kind": "extra", "satiation": 10, "prestige": 3},
            {"id": "aur_tower_pour", "name": "Wine Tower Cabernet", "description": "Somebody climbs four stories for your glass.", "price": 65, "course": "pour", "kind": "drink", "satiation": 2, "prestige": 5, "potency_id": "dining_aureole_cab"},
            {"id": "aur_champagne", "name": "Krug Grande Cuvée Glass", "description": "Bubbles that make strangers introduce themselves.", "price": 48, "course": "pour", "kind": "drink", "satiation": 1, "prestige": 4, "potency_id": "dining_aureole_krug"},
        ),
    },
    {
        "id": "border_grill",
        "name": "Border Grill",
        "chef": "Mary Sue Milliken and Susan Feniger",
        "type": "Modern Mexican",
        "price_range": "$$$$",
        "hours": "Brunch and dinner daily",
        "location": "Poolside",
        "description": "Bold Mexican cooking beside the lazy river, and a brunch people plan trips around.",
        "menu": (
            {"id": "bg_guacamole", "name": "Tableside Guacamole", "description": "Mashed with confidence and too much lime.", "price": 18, "course": "start", "kind": "food", "satiation": 8, "prestige": 1},
            {"id": "bg_ceviche", "name": "Ceviche Trio", "description": "Bright, sharp, and slightly judging your pace.", "price": 24, "course": "start", "kind": "food", "satiation": 10, "prestige": 2},
            {"id": "bg_brunch", "name": "Border Brunch Feast", "description": "Endless energy. Finite stomach.", "price": 55, "course": "main", "kind": "food", "satiation": 26, "prestige": 3},
            {"id": "bg_enchiladas", "name": "Chicken Enchiladas Suizas", "description": "Comfort food in a clean shirt.", "price": 32, "course": "main", "kind": "food", "satiation": 20, "prestige": 2},
            {"id": "bg_margarita", "name": "House Margarita", "description": "The pool is right there. Be careful.", "price": 16, "course": "pour", "kind": "drink", "satiation": 2, "prestige": 1, "potency_id": "dining_border_marg"},
            {"id": "bg_mezcal", "name": "Mezcal Flight", "description": "Smoke, citrus and three small decisions.", "price": 28, "course": "pour", "kind": "drink", "satiation": 1, "prestige": 3, "potency_id": "dining_border_mezcal"},
            {"id": "bg_bottomless", "name": "Brunch Mimosa", "description": "The carafe has its own chair.", "price": 22, "course": "pour", "kind": "extra", "satiation": 3, "prestige": 2, "potency_id": "dining_border_bottomless"},
        ),
    },
    {
        "id": "stripsteak",
        "name": "Stripsteak",
        "chef": "Michael Mina",
        "type": "Contemporary steakhouse",
        "price_range": "$$$$$",
        "hours": "Dinner nightly",
        "location": "Casino level",
        "description": "Prime and wagyu over a wood fire, fries cooked in duck fat, and a serious bar.",
        "menu": (
            {"id": "ss_oysters", "name": "Oysters on Ice", "description": "A dozen reasons to order something cold.", "price": 42, "course": "start", "kind": "food", "satiation": 8, "prestige": 3},
            {"id": "ss_fries", "name": "Duck-Fat Fries", "description": "A small tower. It will not stay a tower.", "price": 18, "course": "start", "kind": "extra", "satiation": 14, "prestige": 2},
            {"id": "ss_wagyu", "name": "A5 Wagyu Strip", "description": "Marbled like the high-limit floor.", "price": 145, "course": "main", "kind": "food", "satiation": 24, "prestige": 5},
            {"id": "ss_prime", "name": "Prime Bone-In Ribeye", "description": "The classic. The reason this place exists.", "price": 89, "course": "main", "kind": "food", "satiation": 22, "prestige": 4},
            {"id": "ss_cheesecake", "name": "Basque Cheesecake", "description": "Burnt top, soft middle.", "price": 16, "course": "finish", "kind": "food", "satiation": 12, "prestige": 2},
            {"id": "ss_old_fashioned", "name": "Barrel-Aged Old Fashioned", "description": "Smoke, oak and a little swagger.", "price": 26, "course": "pour", "kind": "drink", "satiation": 1, "prestige": 3, "potency_id": "dining_strip_of"},
            {"id": "ss_martini", "name": "Dirty Martini", "description": "Olives that have seen things.", "price": 22, "course": "pour", "kind": "drink", "satiation": 1, "prestige": 2, "potency_id": "dining_strip_martini"},
        ),
    },
)

DINING_ENCOUNTERS: tuple[dict[str, Any], ...] = (
    {
        "id": "stranger_crypto",
        "weight": 3,
        "min_drinks": 0,
        "title": "The dinner coin",
        "body": "A man in a very new jacket slides into the empty chair. \"Hear me out. Dinner, but as a coin.\"",
        "choices": (
            {"id": "listen", "label": "Hear him out", "reply": "He covers a side dish for your time and leaves to pitch the wine list.", "effect": {"chips": 40, "composure": 5}},
            {"id": "block", "label": "Look at the waiter", "reply": "The waiter needs one look. The chair is empty again.", "effect": {"composure": 10}},
        ),
    },
    {
        "id": "stranger_wedding",
        "weight": 2,
        "min_drinks": 1,
        "title": "The rehearsal dinner",
        "body": "A bridal party has decided you are Uncle Gary. Somebody pins a flower to your jacket.",
        "choices": (
            {"id": "toast", "label": "Give the toast", "reply": "You buy a round and say something about love and parking. There is applause.", "effect": {"chips": -25, "score": 15, "composure": -5}},
            {"id": "photo", "label": "Get in the photo", "reply": "You are now in somebody's wedding album for ever.", "effect": {"egg": "dining_wedding_photo", "score": 20}},
        ),
    },
    {
        "id": "stranger_tourist",
        "weight": 3,
        "min_drinks": 0,
        "title": "Lost, with a map",
        "body": "A couple with an upside-down map ask if this is the place with the sharks.",
        "choices": (
            {"id": "help", "label": "Turn the map round", "reply": "They insist on paying for your bread. The bread was free, so the host takes it off something else.", "effect": {"chips": 15, "composure": 5}},
            {"id": "sharks", "label": "Walk them to the reef", "reply": "You are back in ten minutes. Your napkin has been refolded.", "effect": {"score": 10}},
        ),
    },
    {
        "id": "stranger_rival",
        "weight": 2,
        "min_drinks": 2,
        "title": "A rival from the salon",
        "body": "Somebody from the high-limit room raises a glass across the floor. It is not entirely friendly.",
        "choices": (
            {"id": "accept", "label": "Accept a drink", "reply": "It arrives with their compliments and a very small umbrella.", "effect": {"drink_boost": 1, "score": 10}},
            {"id": "raise", "label": "Send them dessert", "reply": "It has a sparkler in it. The whole room knows who won.", "effect": {"chips": -40, "score": 25}},
        ),
    },
    {
        "id": "champagne_surprise",
        "weight": 2,
        "min_drinks": 2,
        "title": "Somebody ordered champagne",
        "body": "The sommelier arrives with a $400 bottle that you, apparently, insisted on.",
        "choices": (
            {"id": "decline", "label": "Send it back", "reply": "It goes back to the tower without a fuss.", "effect": {"composure": 15, "score": 5}},
            {"id": "split", "label": "Take one glass", "reply": "One glass, one polite price, and the next table gets the rest.", "effect": {"chips": -60, "drink_boost": 1, "score": 15}},
            {"id": "comp", "label": "Text Betty", "reply": "Betty texts the sommelier back. You never learn what she said.", "effect": {"egg": "dining_betty_bailout", "composure": 10}},
        ),
    },
    {
        "id": "pit_boss_dinner",
        "weight": 1,
        "min_drinks": 3,
        "title": "The quiet table next to you",
        "body": "The diner at the next table lifts a napkin to show a pit boss badge. \"Best manners I have seen all week. Allow me.\"",
        "choices": (
            {"id": "marker", "label": "Accept with thanks", "reply": "Something comes off your bill, and nobody mentions it.", "effect": {"chips": 120, "egg": "dining_pit_marker"}},
            {"id": "laugh", "label": "Insist on paying", "reply": "That gets a nod. A nod from the pit is worth having.", "effect": {"score": 20, "composure": 5}},
        ),
    },
    {
        "id": "timeshare_pitch",
        "weight": 2,
        "min_drinks": 3,
        "title": "A free gift, no strings",
        "body": "A cheerful pair with a clipboard would like ten minutes of your dinner to discuss a timeshare.",
        "choices": (
            {"id": "negotiate", "label": "Negotiate", "reply": "Twenty minutes later they have bought one from you.", "effect": {"score": 25, "composure": 10}},
            {"id": "exit", "label": "Not tonight", "reply": "They leave a pen. It is a good pen.", "effect": {"composure": 20}},
        ),
    },
    {
        "id": "celeb_fries",
        "weight": 2,
        "min_drinks": 1,
        "title": "Somebody famous stole a fry",
        "body": "A face you know from the billboards leans over and takes a fry off your plate. Cameras flash.",
        "choices": (
            {"id": "share", "label": "Offer the rest", "reply": "You share a plate and a story you will tell for years.", "effect": {"score": 30, "egg": "dining_celeb_fries"}},
            {"id": "autograph", "label": "Name your price", "reply": "They sign the menu and pay for the fries.", "effect": {"chips": 50, "score": 15}},
        ),
    },
    {
        "id": "celeb_cameo",
        "weight": 2,
        "min_drinks": 2,
        "title": "Quiet on set",
        "body": "A reality show is filming a casual dinner at the next table. They need somebody in the background who can chew.",
        "choices": (
            {"id": "cameo", "label": "Chew for the camera", "reply": "Eleven takes. The production covers a course.", "effect": {"chips": 75, "egg": "dining_reality_cameo", "composure": -10}},
            {"id": "pass", "label": "Turn your chair away", "reply": "Your back is very mysterious. They use it anyway.", "effect": {"score": 10, "composure": 10}},
        ),
    },
    {
        "id": "celeb_autograph",
        "weight": 1,
        "min_drinks": 0,
        "title": "A joke for a sparkling water",
        "body": "A touring comedian has left their wallet upstairs. They will trade a signed napkin for a sparkling water.",
        "choices": (
            {"id": "deal", "label": "Buy the water", "reply": "The napkin says \"You had to be there.\" You were.", "effect": {"chips": -20, "score": 20, "egg": "dining_napkin_autograph"}},
            {"id": "pass", "label": "Point at the tap", "reply": "\"That is my closing bit,\" they say, and write it down.", "effect": {"composure": 5}},
        ),
    },
    {
        "id": "staff_wine_angel",
        "weight": 1,
        "min_drinks": 1,
        "title": "Something from the top shelf",
        "body": "A wine angel comes down on a wire until you are eye to eye. \"You have been pacing well. This one is not on the list.\"",
        "choices": (
            {"id": "accept", "label": "Hold out your glass", "reply": "It tastes like a library that has been kept warm.", "effect": {"drink_boost": 1, "score": 35, "egg": "dining_wine_angel"}},
            {"id": "tip", "label": "Tip, and stay with water", "reply": "They salute, and rise.", "effect": {"chips": -80, "score": 40, "composure": 15}},
        ),
    },
    {
        "id": "staff_whale_host",
        "weight": 1,
        "min_drinks": 2,
        "title": "Your host stops by",
        "body": "A casino host appears with a plate you did not order and a look that says they know your average bet.",
        "choices": (
            {"id": "comp", "label": "Take the plate", "reply": "It is on the house, and so is part of the last one.", "effect": {"chips": 60, "score": 15}},
            {"id": "intel", "label": "Ask about the kitchen", "reply": "You now know which night the fish comes in. Guard this.", "effect": {"egg": "dining_kitchen_gossip", "score": 25}},
        ),
    },
)

DINING_EGGS: dict[str, str] = {
    "dining_wedding_photo": "You are in a stranger's wedding album.",
    "dining_betty_bailout": "Betty got you out of a $400 bottle by text.",
    "dining_pit_marker": "A pit boss admired your table manners.",
    "dining_celeb_fries": "You shared fries with somebody who has a publicist.",
    "dining_reality_cameo": "You were hungry guest number three on television.",
    "dining_napkin_autograph": "You own a signed napkin.",
    "dining_wine_angel": "A wine angel poured you something off the list.",
    "dining_kitchen_gossip": "You know which night the fish comes in.",
    "dining_food_coma": "You ate until the room tilted.",
    "dining_clean_sweep": "Five courses in one sitting. Carmen is concerned.",
}


@dataclass
class DiningState:
    visits: int = 0
    lifetime_courses: int = 0
    lifetime_drinks: int = 0
    encounters_seen: list[str] = field(default_factory=list)
    venue_high_scores: dict[str, int] = field(default_factory=dict)
    unlocked_eggs: list[str] = field(default_factory=list)
    food_coma_hallway: bool = False
    # MGM Rewards buffet comp: each credit pays for one food course.
    buffet_comp_credits: int = 0
    # The casino day each daily offer was last used.
    offer_days: dict[str, int] = field(default_factory=dict)


@dataclass
class DiningSitting:
    venue_id: str
    tab: int = 0
    encounter_chips: int = 0
    courses_cleared: int = 0
    drinks_this_sitting: int = 0
    fullness: int = 0
    composure: int = 80
    ordered_ids: list[str] = field(default_factory=list)
    score: int = 0
    busted: bool = False
    closed: bool = False
    pending_encounter: dict[str, Any] | None = None
    encounter_log: list[dict[str, str]] = field(default_factory=list)
    last_message: str = "Your table is ready. Take your time with the menu."


@dataclass(frozen=True, slots=True)
class DiningResult:
    ok: bool
    message: str
    busted: bool = False
    encounter: dict[str, Any] | None = None
    total: int = 0
    score: int = 0


_VENUES_BY_ID = {v["id"]: v for v in DINING_VENUES}
_ITEMS_BY_ID = {
    item["id"]: (item, venue["id"])
    for venue in DINING_VENUES
    for item in venue["menu"]
}


def ensure_dining(session: PlayerSession) -> DiningState:
    if not hasattr(session, "dining") or session.dining is None:
        session.dining = DiningState()
    return session.dining


def attach_dining_to_session(session: PlayerSession, data: dict | None = None) -> DiningState:
    raw = (data or {}).get("dining") or {}
    session.dining = DiningState(
        visits=int(raw.get("visits", 0)),
        lifetime_courses=int(raw.get("lifetime_courses", raw.get("lifetimeCourses", 0))),
        lifetime_drinks=int(raw.get("lifetime_drinks", raw.get("lifetimeDrinks", 0))),
        encounters_seen=list(raw.get("encounters_seen", raw.get("encountersSeen", []))),
        venue_high_scores=dict(raw.get("venue_high_scores", raw.get("venueHighScores", {}))),
        unlocked_eggs=list(raw.get("unlocked_eggs", raw.get("unlockedEggs", []))),
        food_coma_hallway=bool(raw.get("food_coma_hallway", raw.get("foodComaHallway", False))),
        buffet_comp_credits=max(0, int(raw.get("buffet_comp_credits", raw.get("buffetCompCredits", 0)) or 0)),
        offer_days=dict(raw.get("offer_days", raw.get("offerDays", {}))),
    )
    return session.dining


def get_venue(venue_id: str) -> dict[str, Any] | None:
    return _VENUES_BY_ID.get(venue_id)


def create_sitting(venue_id: str, session: PlayerSession | None = None) -> DiningSitting:
    """Sit down. Pass the guest to carry over how full the last meal left them."""
    sitting = DiningSitting(venue_id=venue_id)
    if session is not None and consume_food_coma_flag(session):
        sitting.fullness = STILL_FULL
        sitting.last_message = "You are still full from last time. Go gently."
    return sitting


def can_enter_dining(session: PlayerSession) -> DiningResult:
    if get_intoxication_level(session) >= DINING_CUTOFF_INTOX:
        return DiningResult(
            ok=False,
            message="The maître d' suggests some air first. Come back when the floor stops moving.",
        )
    return DiningResult(ok=True, message="")


def encounter_chance(sitting: DiningSitting, session: PlayerSession) -> float:
    intox = get_intoxication_level(session)
    base = 0.06
    drink_factor = sitting.drinks_this_sitting * 0.12
    intox_factor = intox * 0.003
    heightened = 0.08 if is_heightened_intoxication(session) else 0.0
    return min(0.78, base + drink_factor + intox_factor + heightened)


def _unlock_egg(session: PlayerSession, egg_id: str | None) -> str | None:
    if not egg_id or egg_id not in DINING_EGGS:
        return None
    dining = ensure_dining(session)
    if egg_id not in dining.unlocked_eggs:
        dining.unlocked_eggs.append(egg_id)
        return egg_id
    return None


def gift_room(sitting: DiningSitting) -> int:
    """What the house would still take off this bill."""
    return max(0, int(sitting.tab * GIFT_SHARE) - sitting.encounter_chips)


def _apply_effect(session: PlayerSession, sitting: DiningSitting, effect: dict[str, Any]) -> list[str]:
    notes: list[str] = []
    chips = int(effect.get("chips", 0))
    if chips > 0:
        gift = min(chips, gift_room(sitting))
        if gift > 0:
            session.wallet.credit(gift, "dining", "Taken off the bill")
            sitting.encounter_chips += gift
            notes.append(f"${gift} comes off the bill.")
    elif chips < 0:
        session.wallet.debit(-chips, "dining", "Something extra at the table")
        sitting.tab -= chips
        notes.append(f"${-chips} goes on the bill.")
    if "composure" in effect:
        sitting.composure = max(0, min(COMPOSURE_MAX, sitting.composure + int(effect["composure"])))
    sitting.score += int(effect.get("score", 0))
    if effect.get("drink_boost"):
        sitting.drinks_this_sitting += int(effect["drink_boost"])
        record_consumption(session, "dining_encounter_pour", source="dining")
    unlocked = _unlock_egg(session, effect.get("egg"))
    if unlocked:
        notes.append(f"Story found: {DINING_EGGS[unlocked]}")
    return notes


def _pick_encounter(sitting: DiningSitting, rng: Callable[[], float]) -> dict[str, Any] | None:
    """Nobody visits the same table twice in one sitting."""
    met = {entry["id"] for entry in sitting.encounter_log}
    pool = [e for e in DINING_ENCOUNTERS if sitting.drinks_this_sitting >= e["min_drinks"] and e["id"] not in met]
    if not pool:
        return None
    roll = rng() * sum(e["weight"] for e in pool)
    for enc in pool:
        roll -= enc["weight"]
        if roll <= 0:
            return enc
    return pool[-1]


def order_and_consume(
    session: PlayerSession,
    sitting: DiningSitting,
    item_id: str,
    pace: str = "pace",
    rng: Callable[[], float] | None = None,
) -> DiningResult:
    rng = rng or SECURE_RANDOM.random
    if sitting.busted or sitting.closed:
        return DiningResult(ok=False, message="This meal is over. Settle the bill.")
    if sitting.pending_encounter:
        return DiningResult(ok=False, message="Somebody is waiting for an answer first.")
    if pace not in ("pace", "clean_plate", "chase_shots"):
        return DiningResult(ok=False, message="Choose how you want to eat.")
    gate = can_enter_dining(session)
    if not gate.ok:
        return gate

    entry = _ITEMS_BY_ID.get(item_id)
    if not entry or entry[1] != sitting.venue_id:
        return DiningResult(ok=False, message="That is not on the menu here.")
    item = entry[0]
    venue = get_venue(sitting.venue_id)
    assert venue is not None
    dining_state = ensure_dining(session)
    use_buffet_comp = dining_state.buffet_comp_credits > 0 and item["kind"] == "food"
    if use_buffet_comp:
        dining_state.buffet_comp_credits -= 1
    elif not session.wallet.debit(item["price"], "dining", f"{item['name']} @ {venue['name']}"):
        return DiningResult(ok=False, message=f"{item['name']} is ${item['price']:,}. You have ${session.wallet.balance:,}.")

    sitting.tab += 0 if use_buffet_comp else item["price"]
    sitting.ordered_ids.append(item_id)

    covered = " Your dining credit covers it." if use_buffet_comp else ""
    satiation = int(item.get("satiation", 8))
    composure_delta = 0
    score_gain = int(item.get("prestige", 1))

    if pace == "pace":
        satiation = round_half_up(satiation * 0.7)
        composure_delta = 5
        message = f"You take your time with the {item['name']}.{covered}"
    elif pace == "clean_plate":
        satiation = round_half_up(satiation * 1.05)
        score_gain += int(item.get("prestige", 1)) * 2
        composure_delta = -3
        message = f"You clear every crumb of the {item['name']}.{covered}"
    else:  # chase_shots
        satiation = round_half_up(satiation * 0.55)
        composure_delta = -10
        score_gain += 5
        sitting.drinks_this_sitting += 1
        record_consumption(session, "dining_chase_shot", source="dining")
        message = f"You have the {item['name']} with something strong beside it.{covered}"

    sitting.fullness = min(FULLNESS_MAX, sitting.fullness + satiation)
    sitting.composure = max(0, min(COMPOSURE_MAX, sitting.composure + composure_delta))
    sitting.score += score_gain
    sitting.courses_cleared += 1

    if item["kind"] == "drink" or item.get("potency_id"):
        sitting.drinks_this_sitting += 1
        if item.get("potency_id"):
            record_consumption(session, item["potency_id"], source="dining")

    sitting.last_message = message
    dining = ensure_dining(session)

    if sitting.fullness >= FULLNESS_MAX or sitting.composure <= 0:
        sitting.busted = True
        sitting.last_message = (
            "The maître d' has your coat ready. It might be time."
            if sitting.composure <= 0
            else "You cannot eat another thing. The room tilts, gently."
        )
        _unlock_egg(session, "dining_food_coma")
        dining.food_coma_hallway = True
        return DiningResult(ok=True, busted=True, message=sitting.last_message)

    encounter = None
    if rng() < encounter_chance(sitting, session):
        picked = _pick_encounter(sitting, rng)
        if picked:
            encounter = {
                "id": picked["id"],
                "title": picked["title"],
                "body": picked["body"],
                "choices": list(picked["choices"]),
            }
            sitting.pending_encounter = encounter

    if sitting.courses_cleared >= 5:
        _unlock_egg(session, "dining_clean_sweep")

    return DiningResult(ok=True, message=sitting.last_message, encounter=encounter, score=sitting.score)


def resolve_encounter(session: PlayerSession, sitting: DiningSitting, choice_id: str) -> DiningResult:
    if sitting.closed:
        return DiningResult(ok=False, message="This meal is over.")
    pending = sitting.pending_encounter
    if not pending:
        return DiningResult(ok=False, message="Nobody is at your table.")
    enc = next((e for e in DINING_ENCOUNTERS if e["id"] == pending["id"]), None)
    choices = enc["choices"] if enc else pending["choices"]
    choice = next((c for c in choices if c["id"] == choice_id), None)
    if choice is None:
        return DiningResult(ok=False, message="Choose one of the answers.")
    cost = -min(0, int(choice["effect"].get("chips", 0)))
    if cost > session.wallet.balance:
        return DiningResult(ok=False, message=f"That takes ${cost}. You have ${session.wallet.balance:,}.")
    notes = _apply_effect(session, sitting, choice["effect"])
    dining = ensure_dining(session)
    if pending["id"] not in dining.encounters_seen:
        dining.encounters_seen.append(pending["id"])
    sitting.encounter_log.append({"id": pending["id"], "choice": choice["id"]})
    sitting.pending_encounter = None
    sitting.last_message = " ".join(filter(None, [choice.get("reply", ""), *notes]))
    return DiningResult(ok=True, message=sitting.last_message)


def settle_sitting(session: PlayerSession, sitting: DiningSitting, tip_percent: int = 18) -> DiningResult:
    if sitting.closed:
        return DiningResult(ok=True, message="This bill is paid.", total=sitting.tab, score=sitting.score)
    tip = max(0, round_half_up(sitting.tab * (min(30, max(0, tip_percent)) / 100)))
    if tip > 0 and session.wallet.debit(tip, "dining", "Dining tip"):
        sitting.tab += tip
    dining = ensure_dining(session)
    dining.visits += 1
    dining.lifetime_courses += sitting.courses_cleared
    dining.lifetime_drinks += sitting.drinks_this_sitting
    prev = dining.venue_high_scores.get(sitting.venue_id, 0)
    if sitting.score > prev:
        dining.venue_high_scores[sitting.venue_id] = sitting.score
    session.record_visit("dining")
    session.record_result("dining", sitting.encounter_chips - sitting.tab, max(1, sitting.courses_cleared))
    sitting.closed = True
    sitting.pending_encounter = None
    venue = get_venue(sitting.venue_id)
    name = venue["name"] if venue else "the restaurant"
    return DiningResult(
        ok=True,
        message=f"Closed out at {name}: ${sitting.tab - sitting.encounter_chips:,}, table score {sitting.score}.",
        total=sitting.tab,
        score=sitting.score,
    )


def consume_food_coma_flag(session: PlayerSession) -> bool:
    dining = ensure_dining(session)
    if not dining.food_coma_hallway:
        return False
    dining.food_coma_hallway = False
    return True


def dining_summary(session: PlayerSession) -> dict[str, Any]:
    d = ensure_dining(session)
    return {
        "visits": d.visits,
        "lifetime_courses": d.lifetime_courses,
        "lifetime_drinks": d.lifetime_drinks,
        "eggs": len(d.unlocked_eggs),
        "egg_total": len(DINING_EGGS),
        "encounters": len(d.encounters_seen),
        "high_scores": dict(d.venue_high_scores),
    }
