"""Tests for MGM Rewards tier experience perks and timing."""

from __future__ import annotations

import pytest

from mandalay_bay.rewards_perks import (
    RESORT_OFFERS,
    TIER_EXPERIENCE,
    activity_timing,
    maybe_pit_boss_topup,
    scale_delay,
)


def test_tier_speed_increases_with_rank() -> None:
    multipliers = [TIER_EXPERIENCE[t.id].speed_multiplier for t in (
        __import__("mandalay_bay.rewards", fromlist=["TIERS"]).TIERS
    )]
    assert multipliers == sorted(multipliers, reverse=True)


def test_chairman_fastest_timing() -> None:
    sapphire = activity_timing("sapphire")
    chairman = activity_timing("chairman")
    assert chairman["slots_reel_3"] < sapphire["slots_reel_3"]
    assert chairman["roulette_spin"] < sapphire["roulette_spin"]


def test_scale_delay_respects_floor() -> None:
    assert scale_delay(350, "chairman") >= 80


def test_every_status_names_the_comp_and_the_offer_it_brings() -> None:
    from mandalay_bay.rewards import TIERS

    words = {
        "welcome_drink": "cocktail", "slot_freeplay": "slot play", "buffet_comp": "course", "room_night": "night in your room",
        "suite_upgrade": "suite", "penthouse_fantasy": "penthouse",
        "cabana": "cabana", "betty_marg": "margarita", "course": "course on the house, every day", "bottle": "bottle", "evening": "full evening",
    }
    for index, tier in enumerate(TIERS):
        perks = " ".join(TIER_EXPERIENCE[tier.id].perks).lower()
        assert words[tier.comp or "welcome_drink"] in perks, f"{tier.id} does not mention its comp"
        for offer in RESORT_OFFERS:
            if offer["min_tier_index"] == index:
                assert words[str(offer["id"])] in perks, f"{tier.id} does not mention {offer['title']}"
        for promise in ("driver", "chef", "herb", "jet", "companion", "baddies"):
            assert promise not in perks, f"{tier.id} promises a {promise} that nobody can use"


def test_sapphire_no_pit_topups() -> None:
    assert maybe_pit_boss_topup("sapphire", 100, 0.0) is None


def test_chairman_pit_topup_on_low_roll() -> None:
    amount = maybe_pit_boss_topup("chairman", 1000, 0.01)
    assert amount is not None
    assert 500 <= amount <= 5000


def test_resort_offers_tier_gates() -> None:
    assert RESORT_OFFERS[0]["min_tier_index"] == 1
    assert RESORT_OFFERS[-1]["min_tier_index"] == 5


def test_daily_offers_open_with_status_and_come_back_the_next_day(monkeypatch: pytest.MonkeyPatch) -> None:
    from mandalay_bay import pool_complex, rewards_offers, world_cycle
    from mandalay_bay.dining import attach_dining_to_session, ensure_dining
    from mandalay_bay.rewards import ensure_rewards
    from mandalay_bay.chips import ChipWallet
    from mandalay_bay.session import PlayerSession

    day = {"day_index": 3}
    monkeypatch.setattr(rewards_offers, "get_world_cycle_state", lambda _session: day)
    monkeypatch.setattr(world_cycle, "get_world_cycle_state", lambda _session: day)
    session = PlayerSession(wallet=ChipWallet(balance=1_000))
    assert not rewards_offers.use_offer(session, "cabana")["ok"], "Sapphire has no offers"

    ensure_rewards(session).lifetime_wagered = 1_000_000
    assert rewards_offers.use_offer(session, "evening")["ok"]
    assert session.wallet.balance == 1_000, "the full evening is free"
    assert ensure_dining(session).buffet_comp_credits == 1
    assert pool_complex.cabana_today(session)
    for offer_id in ("evening", "course", "bottle", "cabana"):
        assert not rewards_offers.use_offer(session, offer_id)["ok"], f"{offer_id} is part of the evening"
    assert rewards_offers.use_offer(session, "betty_marg")["ok"]

    saved = {"dining": {"offer_days": dict(ensure_dining(session).offer_days)}}
    attach_dining_to_session(session, saved)
    assert not rewards_offers.use_offer(session, "betty_marg")["ok"], "used offers survive a save"

    day["day_index"] = 4
    assert rewards_offers.use_offer(session, "cabana")["ok"]
    assert session.wallet.balance == 840, "a member pays $160"
    assert rewards_offers.use_offer(session, "course")["ok"]
    assert not rewards_offers.use_offer(session, "evening")["ok"], "a course today uses up the evening"
