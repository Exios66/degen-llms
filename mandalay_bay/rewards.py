from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from mandalay_bay.chips import ChipWallet, TransactionKind
from mandalay_bay.rounding import round_half_up

if TYPE_CHECKING:
    from mandalay_bay.session import PlayerSession

SAVE_VERSION_WITH_REWARDS = 3

COMP_CATALOG: dict[str, dict[str, str]] = {
    "welcome_drink": {
        "title": "Welcome Cocktail",
        "body": "Complimentary drink at Betty's Bar — enrollment perk.",
    },
    "slot_freeplay": {
        "title": "$10 Slot Free-Play",
        "body": "Pearl tier voucher — $10 chip credit for the slot aisle.",
    },
    "buffet_comp": {
        "title": "Buffet Comp",
        "body": "Gold tier — one dining course on the house at resort restaurants.",
    },
    "room_night": {
        "title": "Standard Room Night",
        "body": "Platinum tier — one night on the house (extends your stay).",
    },
    "suite_upgrade": {
        "title": "Suite Upgrade",
        "body": "Noir tier — VIP lounge access flag unlocked.",
    },
    "penthouse_fantasy": {
        "title": "Penthouse Fantasy Comp",
        "body": "Chairman tier — the penthouse whispered your name.",
    },
}


@dataclass(frozen=True, slots=True)
class TierDef:
    id: str
    label: str
    min_wagered: int
    comp: str | None = None


# Lifetime wager thresholds — keep in sync with docs/js/rewards.js and docs/mgm-rewards.md
TIERS: tuple[TierDef, ...] = (
    TierDef("sapphire", "Sapphire", 0),
    TierDef("pearl", "Pearl", 10_000, "slot_freeplay"),
    TierDef("gold", "Gold", 50_000, "buffet_comp"),
    TierDef("platinum", "Platinum", 200_000, "room_night"),
    TierDef("noir", "Noir", 500_000, "suite_upgrade"),
    TierDef("chairman", "Chairman", 1_000_000, "penthouse_fantasy"),
)


def generate_member_id() -> str:
    """Random member number like web defaultRewardsState (MB-100000..999999)."""
    from blackjack.rng import SECURE_RANDOM

    return f"MB-{SECURE_RANDOM.randint(100000, 999999)}"


@dataclass
class RewardsState:
    member_id: str = field(default_factory=generate_member_id)
    tier: str = "sapphire"
    lifetime_wagered: int = 0
    unlocked_comps: list[str] = field(default_factory=lambda: ["welcome_drink"])
    redeemed_comps: list[str] = field(default_factory=list)
    notifications: list[dict] = field(default_factory=list)


def default_rewards_state() -> RewardsState:
    return RewardsState(
        notifications=[{
            "id": "welcome_enroll",
            "title": "Welcome to MGM Rewards",
            "body": "Your Sapphire membership is active.",
            "read": False,
        }]
    )


def total_wagered_from_wallet(wallet: ChipWallet) -> int:
    return sum(
        abs(t.amount)
        for t in wallet.transactions
        if t.kind == TransactionKind.WAGER
    )


def tier_for_wagered(amount: int) -> TierDef:
    current = TIERS[0]
    for tier in TIERS:
        if amount >= tier.min_wagered:
            current = tier
    return current


def next_tier(current_tier_id: str) -> TierDef | None:
    for idx, tier in enumerate(TIERS):
        if tier.id == current_tier_id and idx < len(TIERS) - 1:
            return TIERS[idx + 1]
    return None


def ensure_rewards(session: PlayerSession) -> RewardsState:
    if not hasattr(session, "rewards") or session.rewards is None:
        session.rewards = default_rewards_state()
    return session.rewards


def has_unredeemed_comp(rewards: RewardsState, comp_id: str) -> bool:
    return comp_id in rewards.unlocked_comps and comp_id not in rewards.redeemed_comps


def redeem_comp(rewards: RewardsState, comp_id: str) -> bool:
    if not has_unredeemed_comp(rewards, comp_id):
        return False
    rewards.redeemed_comps.append(comp_id)
    meta = COMP_CATALOG.get(comp_id, {})
    rewards.notifications.insert(0, {
        "title": "Comp Redeemed",
        "body": f"{meta.get('title', comp_id)} — enjoy, member.",
        "read": False,
    })
    return True


# Comps the rewards phone redeems directly; room comps go through the hotel desk.
PHONE_REDEEMABLE_COMPS = ("welcome_drink", "slot_freeplay", "buffet_comp")
SLOT_FREEPLAY_CHIPS = 10


def redeem_phone_comp(session: PlayerSession, comp_id: str) -> str | None:
    """Redeem a phone comp and apply its effect (web RewardsTracker.redeemComp).

    Returns a description of the effect, or None when the comp is not
    redeemable (locked, already used, or a room comp).
    """
    if comp_id not in PHONE_REDEEMABLE_COMPS:
        return None
    rewards = ensure_rewards(session)
    if not redeem_comp(rewards, comp_id):
        return None
    if comp_id == "welcome_drink":
        from mandalay_bay.intoxication import record_consumption

        drink = record_consumption(session, "welcome_cocktail", source="comp")
        note = f"Welcome cocktail poured (intox +{drink['added']})." if drink["ok"] else "Welcome cocktail noted."
    elif comp_id == "slot_freeplay":
        session.wallet.credit(SLOT_FREEPLAY_CHIPS, "rewards", "Pearl slot free-play", kind=TransactionKind.COMP)
        note = f"+{SLOT_FREEPLAY_CHIPS} chips credited for the slot aisle."
    else:
        from mandalay_bay.dining import ensure_dining

        dining = ensure_dining(session)
        dining.buffet_comp_credits += 1
        note = "One dining course credit unlocked — order at a resort restaurant."
    if rewards.notifications:
        rewards.notifications[0]["body"] += f" {note}"
    return note


def progress_to_next_tier(rewards: RewardsState) -> dict:
    nxt = next_tier(rewards.tier)
    if nxt is None:
        return {"pct": 100, "next": None, "remaining": 0}
    current = tier_for_wagered(rewards.lifetime_wagered)
    span = nxt.min_wagered - current.min_wagered
    into = rewards.lifetime_wagered - current.min_wagered
    pct = min(100, round_half_up((into / span) * 100)) if span > 0 else 100
    return {"pct": pct, "next": nxt, "remaining": max(0, nxt.min_wagered - rewards.lifetime_wagered)}


def notify_tier_promotion(session_rewards: RewardsState, prev: int, new: int) -> list[str]:
    """Return titles of new tier notifications (CLI flavor)."""
    prev_tier = tier_for_wagered(prev)
    new_tier = tier_for_wagered(new)
    if new_tier.id == prev_tier.id:
        return []
    session_rewards.tier = new_tier.id
    for tier in TIERS:
        if tier.min_wagered <= new and tier.comp and tier.comp not in session_rewards.unlocked_comps:
            session_rewards.unlocked_comps.append(tier.comp)
    comp_label = COMP_CATALOG.get(new_tier.comp or "", {}).get("title", "exclusive offers")
    from mandalay_bay.rewards_perks import get_tier_experience

    exp = get_tier_experience(new_tier.id)
    title = f"{new_tier.label} Tier Unlocked!"
    body = f"You've reached {new_tier.label} status."
    if new_tier.comp:
        body += f" New comp: {comp_label}."
    body += f" {exp.tagline}"
    session_rewards.notifications.insert(0, {"title": title, "body": body, "read": False})
    return [title]


def sync_rewards_from_wallet(session: PlayerSession) -> list[str]:
    """Sync lifetime wagered and tier comps from wallet ledger. Returns new notification titles."""
    rewards = ensure_rewards(session)
    total = total_wagered_from_wallet(session.wallet)
    prev = rewards.lifetime_wagered
    if total <= prev:
        return []
    rewards.lifetime_wagered = total
    return notify_tier_promotion(rewards, prev, total)


def migrate_session_rewards(session: PlayerSession, data_version: int) -> None:
    ensure_rewards(session)
    total = total_wagered_from_wallet(session.wallet)
    rewards = session.rewards
    assert rewards is not None
    rewards.lifetime_wagered = max(rewards.lifetime_wagered, total)
    rewards.tier = tier_for_wagered(rewards.lifetime_wagered).id
    for tier in TIERS:
        if tier.min_wagered <= rewards.lifetime_wagered and tier.comp and tier.comp not in rewards.unlocked_comps:
            rewards.unlocked_comps.append(tier.comp)
    if data_version < SAVE_VERSION_WITH_REWARDS and not rewards.notifications:
        rewards.notifications.append({
            "id": "welcome_enroll",
            "title": "Welcome to MGM Rewards",
            "body": "Your Sapphire membership is active. Play to earn comps!",
            "read": False,
        })
