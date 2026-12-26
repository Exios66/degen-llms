"""Dressage and show jumping: cards, results and tickets."""

from mandalay_bay.activities.equestrian import (
    DRESSAGE_LEVELS,
    FENCE_COUNT,
    DressageActivity,
    _dressage_market,
    _generate_dressage,
    _generate_jumper,
    _ride_round,
    _simulate_dressage,
    _simulate_jumper,
    jumper_model,
)
from mandalay_bay.chips import ChipWallet
from mandalay_bay.racing_tote import MIN_PAYOFF
from mandalay_bay.session import PlayerSession


def test_dressage_card_generation() -> None:
    for _ in range(50):
        card = _generate_dressage()
        assert 5 <= len(card.entries) <= 6
        assert card.level in ("Grand Prix", "Grand Prix Spécial", "Grand Prix Freestyle")
        market = _dressage_market(card)
        for entry in card.entries:
            assert market.price("win", [entry.number]) >= MIN_PAYOFF
            assert 0 < entry.ability < 100
            assert entry.best != entry.worst
            assert {entry.best, entry.worst} <= set(DRESSAGE_LEVELS[card.level])


def test_dressage_scores_explain_the_order() -> None:
    for _ in range(200):
        card = _generate_dressage()
        order = _simulate_dressage(card)
        assert sorted(order) == [e.number for e in card.entries]
        scores = [card.scores[number] for number in order]
        assert all(0 < score < 100 for score in scores)
        assert all(a > b for a, b in zip(scores, scores[1:], strict=False))


def test_jumper_card_and_simulation() -> None:
    for _ in range(200):
        card = _generate_jumper()
        assert len(card.entries) >= 5
        results = _simulate_jumper(card)
        assert sorted(r.entry_number for r in results) == [e.number for e in card.entries]
        assert all(r.faults >= 0 for r in results)
        faults = [r.faults for r in results]
        assert faults == sorted(faults)
        clears = [r for r in results if r.faults == 0]
        assert all((r.jump_off is not None) == (len(clears) > 1) for r in clears)
        assert all(r.jump_off is None for r in results if r.faults)
        rides = [r.jump_off for r in clears if r.jump_off]
        assert rides == sorted(rides)


def test_jumper_clear_chance_matches_the_rounds_ridden() -> None:
    card = _generate_jumper()
    entry, want = card.entries[0], jumper_model(card).clear[0]
    rides = 20_000
    clear = sum(_ride_round(entry).faults == 0 for _ in range(rides)) / rides
    assert abs(clear - want) < 5 * (want * (1 - want) / rides) ** 0.5
    assert want <= entry.clear_rate**FENCE_COUNT + 1e-12


def test_dressage_activity_can_enter() -> None:
    session = PlayerSession(player_name="Rider", wallet=ChipWallet(balance=100))
    assert DressageActivity().can_enter(session) is True
