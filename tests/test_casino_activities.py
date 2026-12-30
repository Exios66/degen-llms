import random
import statistics

from mandalay_bay.activities.registry import ALL_ACTIVITIES, FLOOR_ORDER
from mandalay_bay.activities.slots import (
    MACHINE_ORDER,
    MACHINES,
    Symbol,
    _contribute_to_progressive,
    _display_symbol,
    _is_feature_line,
    _payout,
    _roll_feature,
    _strip_sheet,
    _try_jackpot,
    estimate_base_game_rtp,
    estimate_total_rtp,
    feature_mean,
    get_machine,
    machine_for_tier,
    machines_for_catalog,
    progressive_pool,
    salon_catalog_available,
)
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import TIER_ORDER, get_tier, jackpot_qualifying_bet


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
    assert session.progressive_pools["megabucks"] == 1_000_000.09
    assert progressive_pool(session, "megabucks", machine.progressive_seed) == 1_000_000
    for _ in range(11):
        _contribute_to_progressive(session, machine, 3)
    assert progressive_pool(session, "megabucks", machine.progressive_seed) == 1_000_001


def test_megabucks_jackpot_at_max_bet() -> None:
    session = PlayerSession()
    session.progressive_pools["megabucks"] = 500_000
    machine = get_machine("megabucks")
    reels = [
        Symbol("megabuck", "💵", 1),
        Symbol("megabuck", "💵", 1),
        Symbol("megabuck", "💵", 1),
    ]
    jackpot = _try_jackpot(session, machine, reels, bet=3, qualifying_bet=3)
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
    jackpot = _try_jackpot(session, machine, reels, bet=1, qualifying_bet=3)
    assert jackpot is None
    assert session.progressive_pools["megabucks"] == 500_000


# What each denomination returns at the bet that plays for the jackpot.
RTP_TARGETS = {"penny": 0.89, "standard": 0.945, "high_limit": 0.96, "401k_contribution": 0.965, "no_limit": 0.97}


def test_every_machine_returns_its_tier_target() -> None:
    assert set(RTP_TARGETS) == set(TIER_ORDER)
    for machine in MACHINES.values():
        for tier_id, target in RTP_TARGETS.items():
            rtp = estimate_total_rtp(machine, get_tier(tier_id))
            assert abs(rtp - target) < 0.004, f"{machine.id} at {tier_id}: {rtp:.4f}"
            _, hit_frequency = estimate_base_game_rtp(machine, tier_id)
            assert 0.12 < hit_frequency < 0.32, f"{machine.id} at {tier_id}: {hit_frequency:.4f}"


def test_tier_changes_blank_stops_and_nothing_else() -> None:
    for machine in MACHINES.values():
        blanks = [machine.blank_stops[tier_id] for tier_id in TIER_ORDER]
        assert blanks == sorted(blanks, reverse=True)
        tiered = machine_for_tier(machine, "no_limit")
        assert tiered.symbols[:-1] == machine.symbols
        assert (tiered.symbols[-1].name, tiered.symbols[-1].weight) == ("blank", machine.blank_stops["no_limit"])
        assert tiered.paytable == machine.paytable
        assert _payout([tiered.symbols[-1]] * 3, 10, tiered) == (0, "No win")


def test_jackpot_never_pays_less_than_its_line() -> None:
    machine = get_machine("salon_whale_watch")
    whale = machine.symbols[0]
    assert _payout([whale] * 3, 6500, machine, jackpot_amount=250_000)[0] == 6500 * 500
    assert _payout([whale] * 3, 250, machine, jackpot_amount=250_000)[0] == 250_000


def test_jackpot_qualifying_bet_ignores_the_balance() -> None:
    def bet(machine_id: str, tier_id: str) -> int:
        machine = get_machine(machine_id)
        return jackpot_qualifying_bet(machine.min_bet, machine.max_bet, get_tier(tier_id))

    assert bet("megabucks", "penny") == 3
    assert bet("megabucks", "standard") == 5
    assert bet("beam_of_ra", "high_limit") == 250
    assert bet("salon_whale_watch", "401k_contribution") == 6500
    assert bet("salon_whale_watch", "no_limit") == 5000


FEATURE_MACHINES = {
    "wheel_of_fortune": "wheel",
    "buffalo_gold": "freeGames",
    "spooky_link": "pick",
    "wizard_of_oz": "holdSpin",
    "tiger_and_dragon": "holdSpin",
    "joust_reels": "pick",
}


def test_features_pay_their_stated_mean() -> None:
    """Each feature is played out with a fixed seed and compared with its exact average."""
    assert {m.id: m.feature["kind"] for m in MACHINES.values() if m.feature} == FEATURE_MACHINES
    draw = random.Random(1969).randint
    for machine_id in FEATURE_MACHINES:
        machine = machine_for_tier(get_machine(machine_id), "penny")
        lines = _strip_sheet(machine_id, "penny").lines
        prizes = [_roll_feature(machine, draw)["multiple"] for _ in range(12_000)]
        mean = statistics.fmean(prizes)
        margin = 4 * statistics.pstdev(prizes) / len(prizes) ** 0.5
        assert abs(mean - feature_mean(machine.feature, lines)) < margin, machine_id


def test_feature_line_pays_the_feature_and_nothing_else() -> None:
    machine = get_machine("wheel_of_fortune")
    spin = next(s for s in machine.symbols if s.name == "spin")
    assert _is_feature_line([spin] * 3, machine)
    assert not _is_feature_line([spin, spin, machine.symbols[0]], machine)
    assert _payout([spin] * 3, 5, machine) == (0, "No win")
    assert _payout([spin] * 3, 5, machine, feature={"multiple": 40})[0] == 200


def test_ascii_codes_are_unique_on_every_machine() -> None:
    for machine in MACHINES.values():
        symbols = machine_for_tier(machine, "penny").symbols
        assert len({_display_symbol(s, False) for s in symbols}) == len(symbols), machine.id


def test_megabucks_has_cherry_teaser_rules() -> None:
    machine = get_machine("megabucks")
    assert machine.cherry_rules is True
    assert "cherry|cherry" in machine.paytable
