import random

import pytest

from mandalay_bay import prediction_markets
from mandalay_bay.prediction_markets import (
    MARKET_CATEGORIES,
    MAX_CHANCE,
    MAX_STEP,
    MIN_CHANCE,
    filter_markets,
    generate_markets,
    load_prediction_scenarios,
    prediction_payout,
    quote,
    resolve_market,
    resolve_position,
    sell_value,
)


def test_prediction_payout_at_35_cents() -> None:
    assert prediction_payout(100, 35) == 285


def test_prediction_payout_at_50_cents() -> None:
    assert prediction_payout(100, 50) == 200


def test_prediction_win_pays_multiple() -> None:
    position = {"side": "yes", "amount": 100, "priceCents": 40}
    result = resolve_position(position, "yes")
    assert result["won"] is True
    assert result["payout"] == 250


def test_prediction_loss_zero_payout() -> None:
    position = {"side": "yes", "amount": 100, "priceCents": 40}
    result = resolve_position(position, "no")
    assert result["won"] is False
    assert result["payout"] == 0


def test_board_includes_history_and_easter_eggs() -> None:
    db = load_prediction_scenarios()
    scenario_cats = {s["category"] for s in db.get("scenarios") or []}
    assert "history" in scenario_cats
    assert "easter-eggs" in scenario_cats
    assert scenario_cats <= {c["id"] for c in MARKET_CATEGORIES}
    assert generate_markets([])


@pytest.mark.parametrize("answer", ["yes", "no"])
def test_market_with_a_known_answer_settles_to_it(answer) -> None:
    market = {"question": "Known?", "yesPrice": 50, "fixedResolution": answer, "resolution": None, "linkedEventId": None}
    assert all(resolve_market(market, []) == answer for _ in range(40))


def test_no_stored_question_has_a_knowable_answer_or_repeats() -> None:
    rows = load_prediction_scenarios()["scenarios"]
    assert len({r["question"] for r in rows}) == len(rows)
    for row in rows:
        assert "fixedResolution" not in row
        assert MIN_CHANCE <= row["chance"] <= MAX_CHANCE
        assert row["question"].endswith("?") and "\u2014" not in row["question"]


@pytest.mark.parametrize("chance", [MIN_CHANCE, 5, 6, 30, 50, 95, MAX_CHANCE])
def test_waiting_for_a_better_price_is_worth_nothing(monkeypatch, chance) -> None:
    """The average of every possible tick is exactly the price before it."""
    moves = []
    for step in range(MAX_STEP + 1):
        for up in (0, 1):
            draws = iter([step, up])
            monkeypatch.setattr(prediction_markets.SECURE_RANDOM, "randint", lambda *_, d=draws: next(d))
            moves.append(prediction_markets.move_chance(chance))
    assert sum(moves) == chance * len(moves)
    assert min(moves) >= MIN_CHANCE and max(moves) <= MAX_CHANCE


def test_contracts_cost_more_than_they_are_worth_and_sell_for_less() -> None:
    for chance in range(MIN_CHANCE, MAX_CHANCE + 1):
        prices = quote(chance)
        market = {"chance": chance, **prices}
        for side, worth in (("yes", chance), ("no", 100 - chance)):
            price = prices[f"{side}Price"]
            assert price > worth
            position = {"side": side, "amount": 1000, "priceCents": price}
            assert sell_value(position, market) < 1000


def test_question_settles_at_its_own_chance(monkeypatch) -> None:
    rng = random.Random(7)
    monkeypatch.setattr(prediction_markets.SECURE_RANDOM, "randint", rng.randint)
    market = {"question": "?", "chance": 30, "yesPrice": 31, "resolution": None}
    share = sum(resolve_market(market) == "yes" for _ in range(20000)) / 20000
    assert abs(share - 0.30) < 0.012


def test_filter_markets_by_category() -> None:
    from mandalay_bay.prediction_markets import page_from_scenarios

    db = load_prediction_scenarios()
    # Seek a page that includes easter-egg scenarios
    cursor = 0
    eggs = []
    for _ in range(20):
        markets, cursor = page_from_scenarios(db, cursor, 20, [])
        eggs = filter_markets(markets, "easter-eggs")
        if eggs:
            break
    assert eggs
    assert all(m["category"] == "easter-eggs" for m in eggs)
