from mandalay_bay.activities.registry import ALL_ACTIVITIES, FLOOR_ORDER
from mandalay_bay.activities.slots import (
    MACHINE_ORDER,
    MACHINES,
    Symbol,
    _contribute_to_progressive,
    _payout,
    _try_jackpot,
    estimate_base_game_rtp,
    get_machine,
    machines_for_catalog,
    progressive_pool,
    salon_catalog_available,
)
from mandalay_bay.session import PlayerSession


def test_all_floors_have_activities() -> None:
    floors = {a.info.floor for a in ALL_ACTIVITIES}
    for floor in FLOOR_ORDER:
        assert floor in floors


def test_machine_catalog_includes_megabucks() -> None:
    assert "megabucks" in MACHINES
    assert MACHINES["megabucks"].name == "Megabucks"
    assert MACHINES["megabucks"].progressive is True


def test_full_slot_catalog_parity() -> None:
    assert len(MACHINE_ORDER) == 37
    assert len(MACHINES) == 37
    assert "salon_obsidian" in MACHINES
    assert "luxor_obelisk" in MACHINES
    assert "downtown_drop" in MACHINES


def test_slot_catalog_filters() -> None:
    main = machines_for_catalog("main_floor")
    salon = machines_for_catalog("salon")
    luxor = machines_for_catalog("destination:luxor")
    assert "fortune" in main
    assert "luxor_obelisk" not in main
    assert len(salon) == 3
    assert "sphinx_spin" in luxor


def test_salon_gate_matches_web_venue_rule() -> None:
    """Web canEnterHighLimitSalon: 10k floor chips or the offshore marker."""
    from mandalay_bay.activities.slots import salon_stake_tier
    from mandalay_bay.chips import ChipWallet
    from mandalay_bay.session import PlayerSession
    from mandalay_bay.stakes import get_tier

    poor = PlayerSession(wallet=ChipWallet(balance=600))
    assert salon_catalog_available(poor) is False
    rich = PlayerSession(wallet=ChipWallet(balance=10_000))
    assert salon_catalog_available(rich) is True
    from mandalay_bay.bank_account import ensure_bank

    ensure_bank(poor).grant_perk("high_limit_marker")
    assert salon_catalog_available(poor) is True
    # A non-salon stake tier is bumped to High Limit, salon tiers are kept.
    assert salon_stake_tier(get_tier("penny")).id == "high_limit"
    assert salon_stake_tier(get_tier("401k_contribution")).id == "401k_contribution"


def test_full_mgm_lineup_present() -> None:
    expected_floor = {
        "fortune",
        "high_roller",
        "megabucks",
        "wheel_of_fortune",
        "blazin_7s",
        "buffalo_gold",
        "monte_carlo",
        "super_spin",
        "triple_red_hot_7s",
        "double_jackpot",
        "spooky_link",
        "wizard_of_oz",
        "emerald_guardian",
        "tiger_and_dragon",
    }
    main = set(machines_for_catalog("main_floor"))
    assert expected_floor <= main


def test_three_sevens_paytable() -> None:
    machine = get_machine("fortune")
    reels = [
        Symbol("seven", "7", 1),
        Symbol("seven", "7", 1),
        Symbol("seven", "7", 1),
    ]
    win, reason = _payout(reels, 10, machine)
    assert win == 2000
    assert "200x" in reason


def test_no_win() -> None:
    machine = get_machine("fortune")
    reels = [
        Symbol("lemon", "L", 1),
        Symbol("bar", "B", 1),
        Symbol("cherry", "C", 1),
    ]
    win, _ = _payout(reels, 10, machine)
    assert win == 0


def test_progressive_contribution() -> None:
    session = PlayerSession()
    machine = get_machine("megabucks")
    assert progressive_pool(session, "megabucks", machine.progressive_seed) == 1_000_000
    _contribute_to_progressive(session, machine, 3)
    assert session.progressive_pools["megabucks"] == 1_000_001


def test_megabucks_jackpot_at_max_bet() -> None:
    session = PlayerSession()
    session.progressive_pools["megabucks"] = 500_000
    machine = get_machine("megabucks")
    reels = [
        Symbol("megabuck", "💵", 1),
        Symbol("megabuck", "💵", 1),
        Symbol("megabuck", "💵", 1),
    ]
    jackpot = _try_jackpot(session, machine, reels, bet=3, effective_max=3)
    assert jackpot == 500_000
    assert session.progressive_pools["megabucks"] == machine.progressive_seed
    win, reason = _payout(reels, 3, machine, jackpot_amount=jackpot)
    assert win == 500_000
    assert "PROGRESSIVE" in reason


def test_megabucks_no_jackpot_below_max_bet() -> None:
    session = PlayerSession()
    session.progressive_pools["megabucks"] = 500_000
    machine = get_machine("megabucks")
    reels = [
        Symbol("megabuck", "💵", 1),
        Symbol("megabuck", "💵", 1),
        Symbol("megabuck", "💵", 1),
    ]
    jackpot = _try_jackpot(session, machine, reels, bet=1, effective_max=3)
    assert jackpot is None
    assert session.progressive_pools["megabucks"] == 500_000


def test_fortune_parody_rtp_band() -> None:
    machine = get_machine("fortune")
    rtp, hit_frequency = estimate_base_game_rtp(machine)
    assert 1.55 <= rtp <= 1.85
    assert hit_frequency >= 0.28


def test_megabucks_has_cherry_teaser_rules() -> None:
    machine = get_machine("megabucks")
    assert machine.cherry_rules is True
    assert "cherry|cherry" in machine.paytable
