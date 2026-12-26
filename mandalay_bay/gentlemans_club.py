"""The Velvet Ledger: a stage, a long bar, people worth talking to, and three games."""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any
from collections.abc import Callable

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.chips import TransactionKind
from mandalay_bay.rewards import tier_for_wagered
from mandalay_bay.rewards_perks import tier_index

CLUB_NAME = "The Velvet Ledger"
GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX = 2

# Keep in sync with RAIN_TIERS in docs/js/gentlemans-club.js. ``rapport`` is the
# web host-representative phone rapport gain; the CLI has no phone contacts.
RAIN_TIERS = [
    {"id": "drizzle", "label": "Drizzle", "amount": 100, "tip_chance": 0.15, "tip_back": (20, 60), "rapport": 1},
    {"id": "shower", "label": "Shower", "amount": 500, "tip_chance": 0.28, "tip_back": (80, 200), "rapport": 2},
    {"id": "storm", "label": "Storm", "amount": 2000, "tip_chance": 0.4, "tip_back": (300, 900), "rapport": 4},
    {"id": "monsoon", "label": "Monsoon", "amount": 10000, "tip_chance": 0.55, "tip_back": (1500, 5000), "rapport": 8},
]

CLUB_DRINKS: list[dict[str, Any]] = [
    {"id": "gc_club_soda", "name": "Club Soda with a Look", "description": "Ice, lime, quiet judgment.", "price": 12},
    {"id": "gc_old_fashioned", "name": "Ledger Old Fashioned", "description": "Bourbon, demerara and an orange peel.", "price": 28},
    {"id": "gc_martini", "name": "Membership Martini", "description": "Gin so dry it files a complaint.", "price": 32},
    {"id": "gc_negroni", "name": "Noir Negroni", "description": "Campari, sweet vermouth, secrets.", "price": 30},
    {"id": "gc_champagne_coupe", "name": "Coupe of Ruinart", "description": "By the glass, and still a statement.", "price": 45},
    {"id": "gc_japanese_whisky", "name": "Yamazaki 12", "description": "A quiet pour over one clear sphere.", "price": 65},
    {"id": "gc_tequila_anejo", "name": "Clase Azul Añejo", "description": "From the tall painted bottle.", "price": 85},
    {"id": "gc_cognac", "name": "Hennessy Paradis", "description": "One ounce of very old weather.", "price": 120},
    {"id": "gc_bottle_dom", "name": "Dom Pérignon, the bottle", "description": "Ice bucket. Sparklers on request.", "price": 450},
    {"id": "gc_bottle_cristal", "name": "Cristal, the bottle", "description": "The room notices. Everyone notices.", "price": 650},
    {"id": "gc_bottle_ace_of_spades", "name": "Armand de Brignac, the bottle", "description": "Gold bottle, gold bucket, no subtlety.", "price": 900},
    {"id": "gc_bottle_louis_xiii", "name": "Louis XIII, the bottle", "description": "The ledger remembers this one for ever.", "price": 3500},
    {"id": "gc_bottle_rare_scotch", "name": "Macallan 25, the bottle", "description": "Highland royalty in crystal.", "price": 2800},
    {"id": "gc_velvet_flight", "name": "Velvet Flight", "description": "Five small pours, and Blair picks them.", "price": 180},
]

CLUB_ENCOUNTERS: list[dict[str, Any]] = [
    {
        "id": "hostess_viva",
        "name": "Viva",
        "role": "Runs the floor",
        "blurb": "A clipboard, a smile, and every table in her head.",
        "choices": [
            {"label": "Ask for a better table", "cost": 200, "message": "Viva moves you two rows closer to the stage. You can see the pianist's left hand now."},
            {"label": "Ask who is on the list", "cost": 500, "egg": "egg_velvet_guest_list", "message": "She turns the clipboard round for one second. \"The man in row F still owes us a coupe. Do not be him.\""},
            {"label": "Just talk", "cost": 0, "message": "You talk about the weather, the band, and how to spot a whale by the shoes."},
        ],
    },
    {
        "id": "dealer_dante",
        "name": "Dante",
        "role": "One table, behind smoked glass",
        "blurb": "One table, one shoe, and a very steady hand.",
        "choices": [
            {"label": "Sit down for Felt Flip", "cost": 0, "minigame": "felt_flip", "message": "Dante squares the shoe. \"High or low.\""},
            {"label": "Ask about the side bet", "cost": 100, "credit": 80, "message": "\"The side bet pays in stories,\" says Dante. \"Tonight it also pays $80.\""},
            {"label": "Watch a few hands", "cost": 0, "message": "You watch, you nod, you leave with everything you came with. Rare."},
        ],
    },
    {
        "id": "bottle_blair",
        "name": "Blair",
        "role": "Runs the bar",
        "blurb": "She can name every bottle on that wall with her back to it.",
        "choices": [
            {"label": "Order the sparkler parade", "cost": 300, "message": "Six sparklers and a brass band cross the room to your table. It is nobody's birthday."},
            {"label": "Take her memory challenge", "cost": 0, "minigame": "bottle_memory", "message": "Blair lines up five bottles. \"Watch closely.\""},
            {"label": "Ask for something off the menu", "cost": 400, "egg": "egg_off_menu_pour", "message": "She pours from a bottle with no label. It tastes like the last page of a good book."},
        ],
    },
    {
        "id": "security_sasha",
        "name": "Sasha",
        "role": "Keeps the rope",
        "blurb": "An earpiece, a good coat, and no patience for cameras.",
        "choices": [
            {"label": "Ask about the back hallway", "cost": 0, "requires_rain": 1, "egg": "egg_velvet_back_hall", "message": "Sasha nods once and a service door clicks. Behind it are forty unclaimed coats and one gold umbrella."},
            {"label": "Ask for the quiet booth", "cost": 350, "message": "You are led to a booth where the bass is polite and the lamp is on your side."},
            {"label": "Put your phone away", "cost": 0, "message": "Sasha has seen a lot of guests. Very few of them do this. You get a nod."},
        ],
    },
]

# What you can find out here. ``hint`` shows until you have.
CLUB_SECRETS: dict[str, dict[str, str]] = {
    "egg_velvet_ledger": {"title": "Your name in the ledger", "hint": "Tip the room $5,000 in all.", "text": "Somebody underlined it. Twice."},
    "egg_monsoon_receipt": {"title": "The receipt for the weather", "hint": "Call a monsoon after an earlier shower.", "text": "It lists one item: rain."},
    "egg_velvet_guest_list": {"title": "Row F, seat nine", "hint": "Ask Viva who is on the list.", "text": "He still owes them a coupe."},
    "egg_off_menu_pour": {"title": "The bottle with no label", "hint": "Ask Blair for something off the menu.", "text": "Blair will not say. You have stopped asking."},
    "egg_velvet_back_hall": {"title": "Forty coats and an umbrella", "hint": "Tip the room once, then ask Sasha about the hallway.", "text": "The umbrella is gold. Nobody has come back for it."},
    "egg_louis_toast": {"title": "The hundred-year toast", "hint": "Buy the bottle of Louis XIII.", "text": "The bar stood up. You stood up. Somebody sang."},
    "egg_velvet_bar_tab": {"title": "A stool with your shape in it", "hint": "Order five drinks at the Ledger Bar.", "text": "Blair starts pouring when she sees your shoes."},
    "egg_perfect_cascade": {"title": "Right on the line", "hint": "Stop the champagne exactly on the gold line.", "text": "The band stopped to look."},
    "egg_triple_ace": {"title": "Three of a kind", "hint": "Remember a round of three gold bottles.", "text": "Blair very nearly smiled."},
    "egg_felt_ace": {"title": "The low card", "hint": "Call low and turn an ace.", "text": "Dante tipped his hat to you."},
}

# Tonight's act changes with the casino day.
CLUB_ACTS: list[dict[str, Any]] = [
    {"id": "trio", "name": "The Late Edition", "kind": "Jazz trio", "lines": ["They open with something slow. The bass player has his eyes shut and has not missed a note since 1998.", "The pianist plays the tune from the elevator, and somehow it is heartbreaking.", "Last number. The drummer uses only brushes and one raised eyebrow."]},
    {"id": "comic", "name": "Dolores Finch", "kind": "Comedy", "lines": ["\"I asked the front desk for a room with a view. They gave me a mirror and said good luck.\"", "\"My husband has a system for roulette. The system is, he goes, and I hide the car keys.\"", "\"The buffet closes at ten. I close at ten fifteen. We have an understanding.\""]},
    {"id": "magician", "name": "The Adequate Arturo", "kind": "Magic", "lines": ["He finds your card. It is not your card. He is very gracious about it.", "He makes the coat check ticket vanish. Then he asks if anybody has seen it.", "The dove was a napkin all along. The dove is also in his hat. You are no longer sure about anything."]},
    {"id": "singer", "name": "Marguerite Vale", "kind": "Torch songs", "lines": ["She sings one about a man who left on the 6:15. Everybody checks the time.", "The spotlight finds her a second late, and she waits for it. The room laughs with her.", "She ends on a note so quiet that the ice machine apologises."]},
]

# The hand-played games. Each ``chance`` is a share of one.
CASCADE_MOODS: list[dict[str, Any]] = [
    {"id": "quiet", "label": "A quiet room", "chance": 0.5, "perfect": 60, "good": 40},
    {"id": "lively", "label": "A lively room", "chance": 0.35, "perfect": 110, "good": 80},
    {"id": "roaring", "label": "A roaring room", "chance": 0.15, "perfect": 180, "good": 140},
]
CASCADE_BAND = {"from": 0.62, "to": 0.78, "centre": 0.7, "perfect": 0.025}

BOTTLE_LABELS = ["Dom", "Cristal", "Ace", "Paradis", "Macallan"]
BOTTLE_ROUNDS = [3, 4, 5, 6]
# What you keep if you miss, by how many rounds you had finished.
BOTTLE_PART_PAY = [0, 25, 50, 75]
# What is under the last cork when you remember every round.
BOTTLE_CORKS: list[dict[str, Any]] = [
    {"chance": 0.45, "pays": 75},
    {"chance": 0.35, "pays": 150},
    {"chance": 0.15, "pays": 225},
    {"chance": 0.05, "pays": 400},
]

CLUB_MINIGAMES: list[dict[str, Any]] = [
    {"id": "tip_cascade", "name": "Tip Cascade", "blurb": "Champagne climbs a tower of glasses. Stop it on the gold line.", "ante": 100},
    {"id": "bottle_memory", "name": "Bottle Memory", "blurb": "Blair lights up bottles, one more each round. Repeat the order.", "ante": 150},
    {"id": "felt_flip", "name": "Felt Flip", "blurb": "Call high or low on one card. A seven belongs to Dante.", "ante": 250},
]


@dataclass
class GentlemansClubState:
    visits: int = 0
    rain_count: int = 0
    total_rained: int = 0
    drinks: list[str] = field(default_factory=list)
    encounters: list[str] = field(default_factory=list)
    minigames_played: int = 0
    eggs: list[str] = field(default_factory=list)
    # A game that is paid for and not finished.
    cascade: str | None = None
    bottles: dict[str, Any] | None = None


def ensure_club(session) -> GentlemansClubState:
    club = getattr(session, "gentlemans_club", None)
    if not isinstance(club, GentlemansClubState):
        if isinstance(club, dict):
            club = GentlemansClubState(
                visits=int(club.get("visits", 0)),
                rain_count=int(club.get("rain_count", club.get("rainCount", 0))),
                total_rained=int(club.get("total_rained", club.get("totalRained", 0))),
                drinks=list(club.get("drinks", [])),
                encounters=list(club.get("encounters", [])),
                minigames_played=int(club.get("minigames_played", club.get("minigamesPlayed", 0))),
                eggs=list(club.get("eggs", [])),
                cascade=club.get("cascade"),
                bottles=club.get("bottles"),
            )
        else:
            club = GentlemansClubState()
        session.gentlemans_club = club
    return club


def _discover_egg(session, flag: str | None) -> str | None:
    if not flag:
        return None
    club = ensure_club(session)
    if flag in club.eggs:
        return None
    club.eggs.append(flag)
    rpg = getattr(session, "web_only_state", None) or {}
    flags = rpg.get("rpg", {}).get("flags") if isinstance(rpg.get("rpg"), dict) else None
    if isinstance(flags, dict):
        flags[flag] = True
    return flag


def can_enter_gentlemans_club(session) -> dict[str, Any]:
    rewards = getattr(session, "rewards", None)
    wagered = getattr(rewards, "lifetime_wagered", 0) if rewards else 0
    tier = tier_for_wagered(int(wagered or 0))
    idx = tier_index(tier.id)
    hotel = getattr(session, "hotel", None)
    room_type = getattr(hotel, "room_type", None) if hotel else None
    suite = room_type in ("suite", "penthouse")
    ra = getattr(hotel, "room_amenities", None) if hotel else None
    calls = getattr(ra, "phone_calls", []) if ra else []
    called = "gentlemans_club" in (calls or [])
    club = ensure_club(session)
    prior = club.visits > 0 or club.rain_count > 0
    if idx >= GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX or suite or called or prior:
        return {"ok": True, "tier_label": tier.label}
    return {
        "ok": False,
        "reason": (
            f"You are {tier.label} for now. Gold status, a suite key, or a call to the club "
            "from your room phone opens the rope."
        ),
    }


def _short(session, amount: int) -> str:
    return f"That takes ${amount:,}. You have ${session.wallet.balance:,}."


def _ante(game_id: str) -> int:
    return next(game["ante"] for game in CLUB_MINIGAMES if game["id"] == game_id)


def _draw(entries: list[dict[str, Any]]) -> dict[str, Any]:
    """Pick from a list whose ``chance`` shares add up to one."""
    roll = SECURE_RANDOM.random()
    for entry in entries:
        roll -= entry["chance"]
        if roll < 0:
            return entry
    return entries[-1]


def make_it_rain(session, tier_id: str) -> dict[str, Any]:
    tier = next((t for t in RAIN_TIERS if t["id"] == tier_id), None)
    if not tier:
        return {"ok": False, "message": "Pick how hard it should rain."}
    if not session.wallet.debit(tier["amount"], "gentlemans_club", f"Made it rain: {tier['label']}"):
        return {"ok": False, "message": _short(session, tier["amount"])}
    club = ensure_club(session)
    club.rain_count += 1
    club.total_rained += tier["amount"]
    tip_back = 0
    if SECURE_RANDOM.random() < tier["tip_chance"]:
        tip_back = SECURE_RANDOM.randint(*tier["tip_back"])
        session.wallet.credit(tip_back, "gentlemans_club", "The room sent some back")
    eggs = []
    if tier["id"] == "monsoon" and club.rain_count >= 2:
        eggs.append(_discover_egg(session, "egg_monsoon_receipt"))
    if club.total_rained >= 5000:
        eggs.append(_discover_egg(session, "egg_velvet_ledger"))
    eggs = [egg for egg in eggs if egg]
    session.record_visit("gentlemans_club")
    back = f"The room sends ${tip_back:,} back to you." if tip_back else "They play you a fanfare."
    return {
        "ok": True,
        "tip_back": tip_back,
        "eggs": eggs,
        "egg": eggs[0] if eggs else None,
        "message": f"${tier['amount']:,} for the band, the bar and the coat check. {back}",
    }


def order_club_drink(session, drink_id: str) -> dict[str, Any]:
    drink = next((d for d in CLUB_DRINKS if d["id"] == drink_id), None)
    if not drink:
        return {"ok": False, "message": "That is not on the shelf."}
    if not session.wallet.debit(drink["price"], "gentlemans_club", f"{drink['name']} @ {CLUB_NAME}"):
        return {"ok": False, "message": _short(session, drink["price"])}
    club = ensure_club(session)
    club.drinks.append(drink_id)
    from mandalay_bay.intoxication import record_consumption

    record_consumption(session, drink_id, source="gentlemans_club")
    egg = None
    if drink_id == "gc_bottle_louis_xiii":
        egg = _discover_egg(session, "egg_louis_toast")
    if len(club.drinks) >= 5:
        egg = egg or _discover_egg(session, "egg_velvet_bar_tab")
    session.record_visit("gentlemans_club")
    return {
        "ok": True,
        "egg": egg,
        "message": f"{drink['name']}, ${drink['price']:,}. Cheers.",
    }


def run_club_encounter(session, encounter_id: str, choice_index: int) -> dict[str, Any]:
    enc = next((e for e in CLUB_ENCOUNTERS if e["id"] == encounter_id), None)
    if not enc:
        return {"ok": False, "message": "They have gone home for the night."}
    if choice_index < 0 or choice_index >= len(enc["choices"]):
        return {"ok": False, "message": "Pick something to say."}
    choice = enc["choices"][choice_index]
    club = ensure_club(session)
    if choice.get("requires_rain", 0) and club.rain_count < choice["requires_rain"]:
        return {"ok": False, "message": "Sasha talks to guests who have tipped the room. Make it rain once first."}
    cost = int(choice.get("cost", 0))
    if cost > 0 and not session.wallet.debit(cost, "gentlemans_club", f"{enc['name']}: {choice['label']}"):
        return {"ok": False, "message": _short(session, cost)}
    if choice.get("credit"):
        session.wallet.credit(int(choice["credit"]), "gentlemans_club", f"{enc['name']} pays the side bet")
    egg = _discover_egg(session, choice.get("egg"))
    if encounter_id not in club.encounters:
        club.encounters.append(encounter_id)
    session.record_visit("gentlemans_club")
    return {
        "ok": True,
        "minigame": choice.get("minigame"),
        "egg": egg,
        "message": choice["message"],
    }


def start_tip_cascade(session) -> dict[str, Any]:
    """Pay, and find out what kind of room it is."""
    club = ensure_club(session)
    if club.cascade:
        return {"ok": True, "mood": next(mood for mood in CASCADE_MOODS if mood["id"] == club.cascade)}
    ante = _ante("tip_cascade")
    if not session.wallet.debit(ante, "gentlemans_club", "Tip Cascade", kind=TransactionKind.WAGER):
        return {"ok": False, "message": _short(session, ante)}
    mood = _draw(CASCADE_MOODS)
    club.cascade = mood["id"]
    club.minigames_played += 1
    session.record_visit("gentlemans_club")
    return {"ok": True, "mood": mood}


def finish_tip_cascade(session, stop_at: float) -> dict[str, Any]:
    """Stop the champagne. ``stop_at`` is how full the tower was, 0 to 1."""
    club = ensure_club(session)
    mood = next((entry for entry in CASCADE_MOODS if entry["id"] == club.cascade), None)
    if mood is None:
        return {"ok": False, "message": "Start the champagne first."}
    club.cascade = None
    hit = CASCADE_BAND["from"] <= stop_at <= CASCADE_BAND["to"]
    perfect = abs(stop_at - CASCADE_BAND["centre"]) <= CASCADE_BAND["perfect"]
    payout = mood["perfect"] if perfect else mood["good"] if hit else 0
    if payout:
        session.wallet.credit(payout, "gentlemans_club", "Tip Cascade", kind=TransactionKind.WIN)
    session.record_result("gentlemans_club", payout - _ante("tip_cascade"))
    egg = _discover_egg(session, "egg_perfect_cascade") if perfect else None
    if perfect:
        message = f"Right on the line. The room sends you ${payout}."
    elif hit:
        message = f"Close to the line. The room sends you ${payout}."
    elif stop_at < CASCADE_BAND["from"]:
        message = "Too soon. The top glasses are dry."
    else:
        message = "Too late. It is all over the table."
    return {"ok": True, "hit": hit, "perfect": perfect, "payout": payout, "egg": egg, "message": message}


def play_tip_cascade(session, stop_at: float) -> dict[str, Any]:
    started = start_tip_cascade(session)
    return finish_tip_cascade(session, stop_at) if started["ok"] else started


def bottle_round(session) -> dict[str, Any] | None:
    """The round in play, or None."""
    bottles = ensure_club(session).bottles
    if not bottles:
        return None
    return {"round": bottles["round"], "sequence": bottles["order"][: BOTTLE_ROUNDS[bottles["round"]]]}


def start_bottle_memory(session) -> dict[str, Any]:
    """Pay once, then repeat a longer order each round."""
    club = ensure_club(session)
    if not club.bottles:
        ante = _ante("bottle_memory")
        if not session.wallet.debit(ante, "gentlemans_club", "Bottle Memory", kind=TransactionKind.WAGER):
            return {"ok": False, "message": _short(session, ante)}
        club.bottles = {"round": 0, "order": [SECURE_RANDOM.choice(BOTTLE_LABELS) for _ in range(BOTTLE_ROUNDS[-1])]}
        club.minigames_played += 1
        session.record_visit("gentlemans_club")
    return {"ok": True, **(bottle_round(session) or {})}


def answer_bottle_memory(session, guess: list[str]) -> dict[str, Any]:
    """Answer the round in play. An answer of the wrong length changes nothing."""
    club = ensure_club(session)
    current = bottle_round(session)
    if current is None or club.bottles is None:
        return {"ok": False, "message": "Ask Blair to line up the bottles first."}
    number, sequence = current["round"], current["sequence"]
    if not isinstance(guess, list) or len(guess) != len(sequence) or any(g not in BOTTLE_LABELS for g in guess):
        return {"ok": False, "message": f"Name all {len(sequence)} bottles."}
    correct = sequence == guess
    egg = None
    if correct and number == 0 and all(label == "Ace" for label in sequence):
        egg = _discover_egg(session, "egg_triple_ace")
    if correct and number < len(BOTTLE_ROUNDS) - 1:
        club.bottles["round"] += 1
        message = f"Right. Now {BOTTLE_ROUNDS[number + 1]} bottles."
        return {"ok": True, "correct": True, "done": False, "payout": 0, "egg": egg, "message": message}
    payout = _draw(BOTTLE_CORKS)["pays"] if correct else BOTTLE_PART_PAY[number]
    club.bottles = None
    if payout:
        session.wallet.credit(payout, "gentlemans_club", "Bottle Memory", kind=TransactionKind.WIN)
    session.record_result("gentlemans_club", payout - _ante("bottle_memory"))
    if correct:
        message = f"There is ${payout} under the last cork."
    else:
        message = f"It was {', '.join(sequence)}." + (f" You keep ${payout} for the rounds you finished." if payout else "")
    return {"ok": True, "correct": correct, "done": True, "payout": payout, "egg": egg, "message": message}


def play_felt_flip(session, call: str) -> dict[str, Any]:
    """One card: 8 to king is high, ace to 6 is low, and 7 is the house's."""
    if call not in ("high", "low"):
        return {"ok": False, "message": "Call high or low."}
    ante = _ante("felt_flip")
    if not session.wallet.debit(ante, "gentlemans_club", "Felt Flip", kind=TransactionKind.WAGER):
        return {"ok": False, "message": _short(session, ante)}
    ensure_club(session).minigames_played += 1
    card = SECURE_RANDOM.randint(1, 13)
    win = card >= 8 if call == "high" else card <= 6
    payout = ante * 2 if win else 0
    if win:
        session.wallet.credit(payout, "gentlemans_club", "Felt Flip", kind=TransactionKind.WIN)
    egg = _discover_egg(session, "egg_felt_ace") if win and card == 1 else None
    session.record_visit("gentlemans_club")
    session.record_result("gentlemans_club", payout - ante)
    rank = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][card]
    if card == 7:
        message = "A seven. That one is Dante's."
    else:
        message = f"{rank}. You called {call}" + (f" and win ${ante}." if win else ".")
    return {"ok": True, "win": win, "card": rank, "payout": payout, "egg": egg, "message": message}


# The champagne climbs from empty to full once every CASCADE_PERIOD_S seconds, then the tower is drained.
CASCADE_PERIOD_S = 2.0
_clock: Callable[[], float] = time.monotonic


def cascade_position(elapsed_s: float, period_s: float = CASCADE_PERIOD_S) -> float:
    """Meter position (0.0–1.0) after ``elapsed_s`` seconds of rising rain."""
    if period_s <= 0:
        return 0.0
    return (max(0.0, elapsed_s) % period_s) / period_s


def _clear_screen(ui) -> None:
    """Hide the flashed bottle order before the player answers."""
    if getattr(ui, "use_color", False):
        ui.print("\033[2J\033[H")
    else:
        ui.print("\n" * 40)


def _play_tip_cascade_cli(session, ui, clock: Callable[[], float]) -> dict[str, Any]:
    started = start_tip_cascade(session)
    if not started["ok"]:
        return started
    mood = started["mood"]
    ui.print(f"{mood['label']} tonight. On the line pays ${mood['perfect']}, close to it pays ${mood['good']}.")
    ui.print(
        f"The tower fills once every {CASCADE_PERIOD_S:g} seconds. The gold line is at 70%, "
        "and anything from 62% to 78% counts as close."
    )
    ui.prompt("Press Enter to start pouring. ")
    started_at = clock()
    ui.prompt("Press Enter to stop. ")
    stop = cascade_position(clock() - started_at)
    ui.dim(f"You stop at {stop * 100:.0f}%.")
    return finish_tip_cascade(session, stop)


def _play_bottle_memory_cli(session, ui) -> dict[str, Any]:
    current = start_bottle_memory(session)
    if not current["ok"]:
        return current
    while True:
        sequence = current["sequence"]
        ui.print(f"Blair points to: {', '.join(sequence)}")
        ui.prompt("Remember the order, then press Enter. ")
        _clear_screen(ui)
        guess = [
            BOTTLE_LABELS[ui.menu_choice(list(BOTTLE_LABELS), title=f"Bottle {i + 1} of {len(sequence)}:", allow_back=False) - 1]
            for i in range(len(sequence))
        ]
        res = answer_bottle_memory(session, guess)
        if res["done"]:
            return res
        ui.success(res["message"])
        current = bottle_round(session) or {}


def _play_felt_flip_cli(session, ui) -> dict[str, Any] | None:
    pick = ui.menu_choice(["High (8 through K)", "Low (A through 6)"], title="Dante: high or low?")
    if pick == 0:
        return None
    return play_felt_flip(session, "high" if pick == 1 else "low")


def _run_minigame_menu(
    session,
    ui,
    game_id: str | None = None,
    *,
    clock: Callable[[], float] | None = None,
) -> None:
    clock = clock or _clock
    while True:
        if game_id is None:
            ui.banner("Games at the club")
            pick = ui.menu_choice(
                [f"{g['name']}, ${g['ante']}. {g['blurb']}" for g in CLUB_MINIGAMES],
                title="Play:",
            )
            if pick == 0:
                return
            game_id = CLUB_MINIGAMES[pick - 1]["id"]

        if game_id == "tip_cascade":
            res = _play_tip_cascade_cli(session, ui, clock)
        elif game_id == "bottle_memory":
            res = _play_bottle_memory_cli(session, ui)
        elif game_id == "felt_flip":
            res = _play_felt_flip_cli(session, ui)
        else:
            return

        game_id = None
        if res is None:
            continue
        _tell(ui, res)


def _tell(ui, res: dict[str, Any]) -> None:
    """Say what happened, and anything it turned up."""
    ui.success(res["message"]) if res["ok"] else ui.error(res["message"])
    for egg in res.get("eggs") or ([res["egg"]] if res.get("egg") else []):
        ui.success(f"Found: {CLUB_SECRETS[egg]['title']}. {CLUB_SECRETS[egg]['text']}")
    ui.pause()


def run_gentlemans_club(session, ui) -> None:
    gate = can_enter_gentlemans_club(session)
    if not gate["ok"]:
        ui.error(gate["reason"])
        ui.pause()
        return

    club = ensure_club(session)
    club.visits += 1
    session.record_visit("gentlemans_club")

    from mandalay_bay.world_cycle import get_world_cycle_state

    act = CLUB_ACTS[get_world_cycle_state(session)["day_index"] % len(CLUB_ACTS)]
    while True:
        ui.banner(CLUB_NAME)
        ui.chip_line(session.wallet.balance)
        ui.dim("Live music, low lamps, and nobody taking photographs.")
        ui.print(
            f"On stage tonight: {act['name']}, {act['kind'].lower()}. "
            f"You have found {len(club.eggs)} of {len(CLUB_SECRETS)} secrets."
        )
        choice = ui.menu_choice(
            [
                "Make it rain",
                "Talk to someone",
                "The Ledger Bar",
                "Games",
                "Your page in the ledger",
                "Watch the show",
            ],
            title="Velvet Ledger:",
            back_label="Leave",
        )
        if choice == 0:
            return
        if choice == 1:
            labels = [f"{t['label']}, ${t['amount']:,}" for t in RAIN_TIERS]
            pick = ui.menu_choice(labels, title="Make it rain:")
            if pick == 0:
                continue
            res = make_it_rain(session, RAIN_TIERS[pick - 1]["id"])
            _tell(ui, res)
        elif choice == 2:
            names = [f"{e['name']}. {e['role']}" for e in CLUB_ENCOUNTERS]
            pick = ui.menu_choice(names, title="Who do you approach?")
            if pick == 0:
                continue
            enc = CLUB_ENCOUNTERS[pick - 1]
            opts = [c["label"] + (f", ${c['cost']:,}" if c["cost"] else "") for c in enc["choices"]]
            c_pick = ui.menu_choice(opts, title=enc["name"])
            if c_pick == 0:
                continue
            res = run_club_encounter(session, enc["id"], c_pick - 1)
            _tell(ui, res)
            if res.get("ok") and res.get("minigame"):
                _run_minigame_menu(session, ui, res["minigame"])
        elif choice == 3:
            labels = [f"{d['name']}, ${d['price']:,}" for d in CLUB_DRINKS]
            pick = ui.menu_choice(labels, title="Ledger Bar:")
            if pick == 0:
                continue
            res = order_club_drink(session, CLUB_DRINKS[pick - 1]["id"])
            _tell(ui, res)
        elif choice == 4:
            _run_minigame_menu(session, ui)
        elif choice == 5:
            ui.banner("Your page in the ledger")
            ui.print(f"Visits: {club.visits}")
            ui.print(f"You have tipped the room {club.rain_count} times, ${club.total_rained:,} in all.")
            ui.print(f"Drinks {len(club.drinks)}, people met {len(club.encounters)}, games {club.minigames_played}.")
            for egg, secret in CLUB_SECRETS.items():
                ui.print(f"{secret['title']}: {secret['text']}" if egg in club.eggs else f"Not yet: {secret['hint']}")
            ui.pause()
        elif choice == 6:
            ui.banner(act["name"])
            for text in act["lines"]:
                ui.print(text)
                ui.pause()
