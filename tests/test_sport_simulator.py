import random

import pytest

from mandalay_bay import sport_simulator as book
from mandalay_bay.activities.sportsbook import available_bet_types, bet_options
from mandalay_bay.sport_simulator import generate_board, load_catalog, simulate_event_outcome


def test_nba_scores_differ_from_nfl_ranges() -> None:
    catalog = load_catalog()
    from mandalay_bay.sport_simulator import generate_event

    nfl = generate_event(catalog, "NFL")
    nba = generate_event(catalog, "NBA")
    simulate_event_outcome(catalog, nfl)
    simulate_event_outcome(catalog, nba)
    assert nfl["homeScore"] <= 45
    assert nba["homeScore"] >= 85


def test_total_resolution_from_shared_score() -> None:
    from mandalay_bay.activities.sportsbook import BetSlip, SportsbookActivity
    from mandalay_bay.sport_simulator import generate_event

    catalog = load_catalog()
    event = generate_event(catalog, "NBA")
    event["homeScore"] = 110
    event["awayScore"] = 108
    event["total"] = 215.0
    activity = SportsbookActivity()
    slip = BetSlip(event=event, bet_type="total", pick="over", amount=100, odds=-110)
    won, payout, _ = activity._resolve_slip(slip)
    assert won is True
    assert payout > 100


def test_board_has_multiple_sports() -> None:
    catalog = load_catalog()
    board = generate_board(catalog, 10)
    sports = {e["sport"] for e in board}
    assert len(board) == 10
    assert len(sports) >= 3


@pytest.fixture
def seeded(monkeypatch):
    rng = random.Random(20260)
    for name in ("random", "randint", "shuffle"):
        monkeypatch.setattr(book.SECURE_RANDOM, name, getattr(rng, name))


ROWS = book.load_sports_scenarios()["scenarios"]
ONE_OF_EACH = list({(r["sport"], r["eventType"]): r for r in reversed(ROWS)}.values())


def _reprice(row):
    catalog = load_catalog()
    if row["eventType"] == "game":
        return book.price_game(catalog, row["sport"], row["home"], row["away"])
    if row["eventType"] == "match":
        return book.price_match(catalog, row["home"], row["away"])
    if row["eventType"] == "futures":
        return book.price_futures(catalog, row["sport"], row["label"])
    if row["eventType"] == "outright":
        return book.price_golf(catalog, row["starts"], row["label"])
    people = {f["name"]: f for f in catalog["sports"][row["sport"]]["fighters"]}
    profile = catalog["sports"][row["sport"]]["scoringProfile"]
    return book.price_bout(profile, people[row["home"]], people[row["away"]], row["sport"], row["sportLabel"])


@pytest.mark.parametrize("row", ONE_OF_EACH, ids=lambda r: r["scenarioId"])
def test_stored_lines_come_from_the_model(row) -> None:
    assert {k: v for k, v in row.items() if k != "scenarioId"} == _reprice(row)


@pytest.mark.parametrize("row", ONE_OF_EACH, ids=lambda r: r["scenarioId"])
def test_model_agrees_with_the_games_it_plays(seeded, row) -> None:
    """Every bet, played out a few thousand times, loses about what its price says and never wins."""
    catalog = load_catalog()
    trials = 400 if row["eventType"] == "futures" else 1500
    options = [o for t in available_bet_types(row) for o in bet_options(row, t)]
    returned = [0.0] * len(options)
    for _ in range(trials):
        event = simulate_event_outcome(catalog, dict(row))
        for i, o in enumerate(options):
            result = book.grade_bet(event, o["bet_type"], o["pick"], o.get("prop_id"))
            decimal = 1 + (o["odds"] / 100 if o["odds"] > 0 else -100 / o["odds"])
            returned[i] += {"win": decimal, "push": 1, "lose": 0}[result]
    for o, total in zip(options, returned, strict=True):
        spread = (2 * max(1, o["odds"] / 100) / trials) ** 0.5
        assert -0.35 - 4 * spread < total / trials - 1 < 4 * spread, o


def test_books_hold_what_a_real_one_does() -> None:
    def overround(odds):
        return sum(book.implied_probability(o) for o in odds)

    for row in ROWS:
        if row["eventType"] in ("futures", "outright"):
            assert 1.15 <= overround(row["outrightOdds"].values()) <= 1.30, row["scenarioId"]
            continue
        money = [row["homeOdds"], row["awayOdds"], *([row["drawOdds"]] if "drawOdds" in row else [])]
        pairs = [money, [row["totalOverOdds"], row["totalUnderOdds"]]]
        if "spread" in row:
            pairs.append([row["spreadHomeOdds"], row["spreadAwayOdds"]])
        for pair in pairs:
            assert 1.03 <= overround(pair) <= 1.065, (row["scenarioId"], pair)


def test_every_stored_event_settles_every_bet(seeded) -> None:
    catalog = load_catalog()
    for row in ROWS:
        event = simulate_event_outcome(catalog, book.event_from_scenario(row))
        assert event["settled"] and not event.get("void")
        for bet_type in available_bet_types(event):
            results = [book.grade_bet(event, bet_type, o["pick"], o.get("prop_id")) for o in bet_options(event, bet_type)]
            assert set(results) <= {"win", "lose", "push"}
            if bet_type != "round":
                assert "win" in results or "push" in results, (row["scenarioId"], bet_type)


def test_nobody_plays_twice_on_one_slate() -> None:
    db = book.load_sports_scenarios()
    rows = book.slate_rows(db)["scenarios"]
    assert len(rows) % db["boardSize"] == 0
    for start in range(0, len(rows), db["boardSize"]):
        teams = [r[side] for r in rows[start:start + db["boardSize"]] if r["eventType"] == "game" for side in ("home", "away")]
        assert len(set(teams)) == len(teams)


def test_unknown_event_is_void_and_every_bet_comes_back() -> None:
    event = {"sport": "Curling", "eventType": "game", "home": "A", "away": "B", "homeOdds": -110, "awayOdds": -110, "props": []}
    simulate_event_outcome(load_catalog(), event)
    assert event["settled"]
    assert book.grade_bet(event, "moneyline", "A") == "push"


def test_fight_card_is_priced_and_plays(seeded) -> None:
    night = book.load_fight_night()
    for cursor in range(len(night["cards"])):
        for bout in book.fight_card(night, cursor):
            chances = sum(book.implied_probability(o) for o in bout["methodOdds"].values())
            assert 1.05 <= chances <= 1.17, bout["label"]
            simulate_event_outcome(load_catalog(), bout)
            assert bout["settled"] and bout["method"] in bout["methodOdds"]
            assert bout["roundKey"] == "distance" or bout["roundKey"] in bout["roundOdds"]
