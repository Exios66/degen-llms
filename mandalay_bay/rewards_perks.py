"""What each club status is worth: speed, perks, offers, and how kind the pit boss is."""

from __future__ import annotations

from dataclasses import dataclass

from mandalay_bay.rewards import TIERS, tier_for_wagered
from mandalay_bay.rounding import round_half_up


@dataclass(frozen=True, slots=True)
class TierExperience:
    id: str
    label: str
    speed_multiplier: float
    tagline: str
    monthly_amortized_cost: str
    perks: tuple[str, ...]
    pit_boss_line: str
    pit_topup_chance: float
    pit_topup_min: int
    pit_topup_max: int


TIER_EXPERIENCE: dict[str, TierExperience] = {
    "sapphire": TierExperience(
        id="sapphire",
        label="Sapphire",
        speed_multiplier=1.0,
        tagline="You are in. Bring good shoes.",
        monthly_amortized_cost="$0 a month. You are the product.",
        perks=(
            "A welcome cocktail from Betty",
            "Every table and machine on the floor",
            "A room of your own, with a balcony",
        ),
        pit_boss_line="Pit bosses nod politely and forget your face.",
        pit_topup_chance=0.0,
        pit_topup_min=0,
        pit_topup_max=0,
    ),
    "pearl": TierExperience(
        id="pearl",
        label="Pearl",
        speed_multiplier=0.82,
        tagline="People here have started to remember your face.",
        monthly_amortized_cost="$1,847 a month, waived for playing $10,000",
        perks=(
            "$10 of slot play, once",
            "A cabana by the pool for $160, not $200",
            "Reels, wheels and cards move a little faster",
        ),
        pit_boss_line="I saw that one. Have a little back on me.",
        pit_topup_chance=0.04,
        pit_topup_min=25,
        pit_topup_max=75,
    ),
    "gold": TierExperience(
        id="gold",
        label="Gold",
        speed_multiplier=0.68,
        tagline="The rope opens, and somebody knows your drink.",
        monthly_amortized_cost="$8,400 a month, waived for liking the buffet",
        perks=(
            "The Velvet Ledger opens its rope for you",
            "One course on us at any restaurant, once",
            "One of Betty's margaritas on the house, every day",
            "Harvey Brief, your lawyer, in your contacts",
        ),
        pit_boss_line="Rough one. Your next few hands are on me.",
        pit_topup_chance=0.08,
        pit_topup_min=50,
        pit_topup_max=150,
    ),
    "platinum": TierExperience(
        id="platinum",
        label="Platinum",
        speed_multiplier=0.52,
        tagline="You have a host now. She already knows.",
        monthly_amortized_cost="$34,000 a month, waived because Alexandra said so",
        perks=(
            "A night in your room, once",
            "A course on the house, every day",
            "Alexandra Vale, your casino host, in your contacts",
        ),
        pit_boss_line="Good to see you again. Let me take the edge off that.",
        pit_topup_chance=0.14,
        pit_topup_min=100,
        pit_topup_max=400,
    ),
    "noir": TierExperience(
        id="noir",
        label="Noir",
        speed_multiplier=0.36,
        tagline="Doors open that you did not know were doors.",
        monthly_amortized_cost="$142,000 a month. It never shows on the bill.",
        perks=(
            "The Foundation Room, for Noir and up",
            "A suite, once",
            "A bottle of Cristal at the Velvet Ledger, every day",
        ),
        pit_boss_line="That one hurt to watch. This is from the house.",
        pit_topup_chance=0.22,
        pit_topup_min=250,
        pit_topup_max=1200,
    ),
    "chairman": TierExperience(
        id="chairman",
        label="Chairman",
        speed_multiplier=0.18,
        tagline="There is nothing above this. We checked.",
        monthly_amortized_cost="$847,000 a month, and nobody has ever asked for it",
        perks=(
            "The penthouse, once",
            "The full evening: your cabana, dinner and a bottle, every day",
            "The fastest tables in the building",
        ),
        pit_boss_line="Consider it a misunderstanding. The chips are back in front of you.",
        pit_topup_chance=0.38,
        pit_topup_min=500,
        pit_topup_max=5000,
    ),
}


# What each status can have today. rewards_offers.py hands them over.
RESORT_OFFERS: tuple[dict[str, str | int], ...] = (
    {"id": "cabana", "title": "A cabana, 20% off", "detail": "$160 for the day, not $200.", "min_tier_index": 1, "action": "Book it for today"},
    {"id": "betty_marg", "title": "A margarita from Betty", "detail": "One on the house at Betty's Bar, every day.", "min_tier_index": 2, "action": "Have it sent over"},
    {"id": "course", "title": "A course on the house", "detail": "At any of our three restaurants, every day.", "min_tier_index": 3, "action": "Add it to my next dinner"},
    {"id": "bottle", "title": "A bottle at the Velvet Ledger", "detail": "Cristal, on ice, every day.", "min_tier_index": 4, "action": "Ask Blair to open one"},
    {"id": "evening", "title": "The full evening", "detail": "Your cabana, a course and a bottle, all at once, every day. It takes the place of those three.", "min_tier_index": 5, "action": "Arrange all of it"},
)


def get_tier_experience(tier_id: str) -> TierExperience:
    return TIER_EXPERIENCE.get(tier_id, TIER_EXPERIENCE["sapphire"])


def scale_delay(base_ms: int, tier_id: str) -> int:
    exp = get_tier_experience(tier_id)
    return max(80, round_half_up(base_ms * exp.speed_multiplier))


def activity_timing(tier_id: str) -> dict[str, int]:
    """Standard animation delays scaled by tier (lower ms = faster VIP)."""
    mult = get_tier_experience(tier_id).speed_multiplier
    return {
        "speed_multiplier": mult,
        "slots_reel_1": max(80, round_half_up(350 * mult)),
        "slots_reel_2": max(160, round_half_up(700 * mult)),
        "slots_reel_3": max(240, round_half_up(1050 * mult)),
        "roulette_spin": max(200, round_half_up(1200 * mult)),
    }


def tier_index(tier_id: str) -> int:
    for idx, tier in enumerate(TIERS):
        if tier.id == tier_id:
            return idx
    return 0


# Games a pit boss watches: the table games and the slot floor
# (PIT_BOSS_ACTIVITIES in docs/js/rewards-perks.js).
PIT_BOSS_ACTIVITIES = frozenset({"blackjack", "holdem", "roulette", "craps", "slots"})


def maybe_pit_boss_topup(tier_id: str, loss_amount: int, roll: float) -> int | None:
    """Return free-play chip amount if pit boss comps the loss (roll in 0..1).

    The comp never exceeds the loss, so walking away cannot turn a losing
    sitting into profit (same rule as web ``maybePitBossTopUp``).
    """
    if loss_amount <= 0:
        return None
    exp = get_tier_experience(tier_id)
    if exp.pit_topup_chance <= 0 or roll >= exp.pit_topup_chance:
        return None
    if exp.pit_topup_max <= 0:
        return None
    span = exp.pit_topup_max - exp.pit_topup_min
    amount_roll = min(0.999999, roll / exp.pit_topup_chance)
    amount = min(int(loss_amount), exp.pit_topup_min + int(amount_roll * (span + 1)))
    return amount if amount > 0 else None


def apply_pit_boss_topup(session, activity_id: str, loss_amount: int, roll: float | None = None) -> str | None:
    """Credit a pit-boss comp after a losing sitting; return the line to show.

    Called when the player leaves a pit game down (hub.run_floor), mirroring
    recordActivityResult in docs/js/app.js.
    """
    if activity_id not in PIT_BOSS_ACTIVITIES or loss_amount <= 0:
        return None
    from blackjack.rng import SECURE_RANDOM
    from mandalay_bay.chips import TransactionKind

    rewards = getattr(session, "rewards", None)
    tier_id = tier_for_wagered(int(getattr(rewards, "lifetime_wagered", 0) or 0)).id
    amount = maybe_pit_boss_topup(tier_id, loss_amount, SECURE_RANDOM.random() if roll is None else roll)
    if amount is None:
        return None
    session.wallet.credit(amount, "pit_boss", f"From the pit boss: {activity_id}", kind=TransactionKind.COMP)
    line = get_tier_experience(tier_id).pit_boss_line
    return f"Pit boss comp: ${amount:,} back in front of you. \"{line}\""
