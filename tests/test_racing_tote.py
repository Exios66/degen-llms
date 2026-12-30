"""The tote behind racing, dressage and jumping: fair maths, fair play, and the
same figures as the web build."""
from __future__ import annotations

import json
import shutil
import subprocess
from itertools import combinations, permutations
from pathlib import Path

import pytest

from mandalay_bay.activities import equestrian, horse_racing, tote_window
from mandalay_bay.chips import ChipWallet, TransactionKind
from mandalay_bay.racing_tote import PICKS, TAKEOUT, Market, harville, payoff_per2, ticket_return, ticket_wins
from mandalay_bay.session import PlayerSession

ROOT = Path(__file__).resolve().parents[1]

ACTIVITIES = {
    "horse_racing": horse_racing.HorseRacingActivity, "dressage": equestrian.DressageActivity, "jumper": equestrian.JumperActivity,
}
EVENTS = {
    "racing": (horse_racing._generate_race, horse_racing._race_market, horse_racing.RACE_BETS, 60),
    "dressage": (equestrian._generate_dressage, equestrian._dressage_market, equestrian.DRESSAGE_BETS, 60),
    "jumping": (equestrian._generate_jumper, lambda card: Market(equestrian.jumper_model(card)), equestrian.JUMPER_BETS, 3),
}


def _tickets(bet_type: str, count: int):
    numbers = range(1, count + 1)
    return combinations(numbers, 2) if bet_type == "quinella" else permutations(numbers, PICKS[bet_type])


@pytest.mark.parametrize("name", EVENTS)
def test_no_ticket_ever_favours_the_player(name: str) -> None:
    generate, market_of, bets, cards = EVENTS[name]
    for _ in range(cards):
        card = generate()
        market = market_of(card)
        for bet_type in bets:
            values = [market.chance(bet_type, p) * market.price(bet_type, p) / 200 for p in _tickets(bet_type, len(card.entries))]
            assert 0 < max(values) < 1
            assert 1 - TAKEOUT[bet_type] - 0.1 < sum(values) / len(values) < 1 - TAKEOUT[bet_type] + 0.05


@pytest.mark.parametrize("name", EVENTS)
def test_pools_add_up(name: str) -> None:
    generate, market_of, bets, _ = EVENTS[name]
    card = generate()
    market = market_of(card)
    for bet_type, winners in (("win", 1), ("place", 2), ("show", 3), ("exacta", 1), ("quinella", 1), ("trifecta", 1)):
        if bet_type in bets:
            assert sum(market.chance(bet_type, p) for p in _tickets(bet_type, len(card.entries))) == pytest.approx(winners, abs=1e-6)


def test_races_are_run_at_the_quoted_chances() -> None:
    card = horse_racing._generate_race()
    market = horse_racing._race_market(card)
    runs = 20_000
    hits = dict.fromkeys(range(1, len(card.entries) + 1), 0)
    placed = dict(hits)
    for _ in range(runs):
        order = horse_racing._simulate_race(card)
        hits[order[0]] += 1
        for number in order[:2]:
            placed[number] += 1
    for number in hits:
        for bet_type, tally in (("win", hits), ("place", placed)):
            p = market.chance(bet_type, [number])
            assert abs(tally[number] / runs - p) < 5 * (p * (1 - p) / runs) ** 0.5


def test_race_card_shape() -> None:
    home = {name for name, _ in horse_racing.RESIDENTS}
    for _ in range(100):
        card = horse_racing._generate_race()
        names = [h.name for h in card.entries]
        assert horse_racing.MIN_FIELD <= len(names) <= horse_racing.MAX_FIELD
        assert len(set(names)) == len(names)
        assert 1 <= len(home & set(names)) <= 2
        assert all(len(h.form) == 5 and all(1 <= p <= 9 for p in h.form) for h in card.entries)
        assert max(horse_racing._race_market(card).chance("win", [h.number]) for h in card.entries) <= 0.45 + 1e-9


def test_ticket_rules() -> None:
    order = [4, 2, 6, 1, 3, 5]
    assert ticket_wins("win", [4], order) and not ticket_wins("win", [2], order)
    assert ticket_wins("place", [2], order) and not ticket_wins("place", [6], order)
    assert ticket_wins("show", [6], order) and not ticket_wins("show", [1], order)
    assert ticket_wins("exacta", [4, 2], order) and not ticket_wins("exacta", [2, 4], order)
    assert ticket_wins("quinella", [2, 4], order) and not ticket_wins("quinella", [4, 6], order)
    assert not ticket_wins("quinella", [4, 4], order)
    assert ticket_wins("trifecta", [4, 2, 6], order) and not ticket_wins("trifecta", [4, 6, 2], order)


class _Ui:
    """Answers menus from a script and keeps what was printed."""

    def __init__(self, choices: list[int]) -> None:
        self.choices = list(choices)
        self.lines: list[str] = []

    def menu_choice(self, *_args, **_kwargs) -> int:
        return self.choices.pop(0)

    def prompt_int(self, _prompt, low, _high, *, default=None) -> int:
        return default or low

    def _say(self, text: str = "") -> None:
        self.lines.append(str(text))

    print = dim = error = success = banner = _say

    def chip_line(self, _balance) -> None: ...

    def pause(self, *_args) -> None: ...


def _table(monkeypatch, activity_id: str, choices: list[int], balance: int = 1_000):
    module = horse_racing if activity_id == "horse_racing" else equestrian
    monkeypatch.setattr(module, "animate_countdown", lambda *_a, **_k: None)
    monkeypatch.setattr(module, "pick_stake_tier", lambda *_a, **_k: type("Tier", (), {"description": "", "id": "main"})())
    monkeypatch.setattr(module, "effective_table_stakes", lambda *_a, **_k: (100, 100))
    session = PlayerSession(player_name="Punter", wallet=ChipWallet(balance=balance))
    ui = _Ui(choices)
    ACTIVITIES[activity_id]().run(session, ui)
    assert not ui.choices
    return session, ui


def test_trifecta_from_the_menu_pays_its_quoted_price(monkeypatch) -> None:
    prices = []
    real = tote_window.ticket_return
    monkeypatch.setattr(tote_window, "ticket_return", lambda amount, per2: prices.append(per2) or real(amount, per2))
    monkeypatch.setattr(horse_racing, "_simulate_race", lambda card: [h.number for h in card.entries])
    # Wager on 1, trifecta, then 2 and 3 (each first of those left), run, leave.
    session, ui = _table(monkeypatch, "horse_racing", [1, 1, 6, 1, 1, 2, 0])
    assert session.wallet.balance == 900 + real(100, prices[0])
    assert any(line.startswith("  WIN #1-2-3 trifecta") for line in ui.lines)


def test_backing_out_of_an_exotic_costs_nothing(monkeypatch) -> None:
    session, _ = _table(monkeypatch, "horse_racing", [1, 1, 4, 0, 0])
    assert session.wallet.balance == 1_000


def test_clear_round_ticket_does_not_need_a_placing(monkeypatch) -> None:
    def all_clear(card):
        return [equestrian.JumperResult(e.number, 0, 1_340, (0, 700 + e.number)) for e in reversed(card.entries)]

    monkeypatch.setattr(equestrian, "_simulate_jumper", all_clear)
    session, ui = _table(monkeypatch, "jumper", [1, 1, 4, 2, 0])
    assert session.wallet.balance > 1_000
    assert any(line.startswith("  WIN #1 clear") for line in ui.lines)


@pytest.mark.parametrize("activity_id", ["horse_racing", "dressage", "jumper"])
def test_two_events_in_a_row_then_leaving_returns_open_tickets(monkeypatch, activity_id: str) -> None:
    session, ui = _table(monkeypatch, activity_id, [1, 1, 1, 2, 1, 2, 1, 2, 1, 1, 1, 0])
    refunds = [t for t in session.wallet.transactions if t.kind == TransactionKind.REFUND]
    assert [t.amount for t in refunds] == [100]
    assert sum("ORDER" in line or "STANDINGS" in line for line in ui.lines) == 2
    assert session.stat_for(activity_id).hands_or_bets == 2


_WEB = r"""
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const load = (rel) => import(new URL(rel, `file://${process.argv[1]}/`).href);
const tote = await load("docs/js/racing-tote.js");
const racing = await load("docs/js/horse_racing.js");
const horses = await load("docs/js/equestrian.js");
const { RESIDENTS } = await load("docs/js/stables.js");
const { tickets } = await load("docs/js/racing-odds.js");
const board = (market, bets, count) => Object.fromEntries(bets.map((bet) => [bet, [...tickets(bet, count)].map((picks) => [market.chance(bet, picks), market.price(bet, picks)])]));
const race = racing.generateRace(null), dressage = horses.generateDressage(), jumping = horses.generateJumper();
process.stdout.write(JSON.stringify({
  takeout: tote.TAKEOUT, picks: tote.PICKS,
  bets: { racing: racing.RACE_BETS, dressage: horses.DRESSAGE_BETS, jumping: horses.JUMPER_BETS },
  jockeys: racing.JOCKEYS, residents: RESIDENTS.map((r) => [r.name, r.style]), field: [racing.MIN_FIELD, racing.MAX_FIELD],
  fences: [horses.FENCE_COUNT, horses.JUMP_OFF_FENCES.length],
  movements: Object.keys(horses.MOVEMENTS),
  dressageStrength: horses.dressageStrength(75.5),
  ratings: race.entries.map((h) => racing.strengthFor({ ...h, distance: race.distance })), race, raceBoard: board(racing.raceMarket(race), racing.RACE_BETS, race.entries.length),
  dressage: dressage.entries, dressageBoard: board(horses.dressageMarket(dressage), horses.DRESSAGE_BETS, dressage.entries.length),
  jumping: jumping.entries, jumpingBoard: board(horses.jumperMarket(jumping), horses.JUMPER_BETS, jumping.entries.length),
  returns: [[7, 210], [15, 330], [1, 210], [25, 58848]].map(([a, p]) => tote.ticketReturn(a, p)),
}));
"""


@pytest.fixture(scope="module")
def web() -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    proc = subprocess.run([node, "--input-type=module", "-e", _WEB, str(ROOT)], capture_output=True, text=True, timeout=60, check=False)
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


def test_rules_match_the_web(web: dict) -> None:
    assert web["takeout"] == TAKEOUT
    assert web["picks"] == PICKS
    assert web["bets"] == {name: list(bets) for name, (_, _, bets, _) in EVENTS.items()}
    assert [tuple(j) for j in web["jockeys"]] == list(horse_racing.JOCKEYS)
    assert [tuple(r) for r in web["residents"]] == list(horse_racing.RESIDENTS)
    assert web["field"] == [horse_racing.MIN_FIELD, horse_racing.MAX_FIELD]
    assert web["fences"] == [equestrian.FENCE_COUNT, equestrian.JUMP_OFF_FENCES]
    assert set(web["movements"]) == set(equestrian.MOVEMENTS)
    assert web["dressageStrength"] == pytest.approx(equestrian.dressage_strength(75.5))
    assert web["returns"] == [ticket_return(a, p) for a, p in ((7, 210), (15, 330), (1, 210), (25, 58848))]


def _same_board(board: dict, market: Market, count: int) -> None:
    for bet_type, rows in board.items():
        picks = [p for p in _tickets(bet_type, count)]
        assert len(rows) == len(picks)
        for pick, (chance, price) in zip(picks, rows, strict=True):
            assert market.chance(bet_type, pick) == pytest.approx(chance, abs=1e-9)
            assert market.price(bet_type, pick) == price, (bet_type, pick)


def test_same_race_same_prices(web: dict) -> None:
    race = web["race"]
    runners = race["entries"]
    mine = [
        horse_racing.strength_for(horse_racing.RaceHorse(
            number=h["number"], name=h["name"], style=h["style"], speed=h["speed"], distance=race["distance"],
            jockey=h["jockey"], jockey_wins=h["jockeyWins"], weight=h["weight"],
        ))
        for h in runners
    ]
    assert mine == pytest.approx(web["ratings"])
    _same_board(web["raceBoard"], Market(harville([h["strength"] for h in runners]), harville([h["crowd"] for h in runners])), len(runners))


def test_same_dressage_same_prices(web: dict) -> None:
    entries = web["dressage"]
    _same_board(web["dressageBoard"], Market(harville([e["strength"] for e in entries]), harville([e["crowd"] for e in entries])), len(entries))


def test_same_jumping_same_prices(web: dict) -> None:
    entries = [
        equestrian.JumperEntry(e["number"], e["rider"], e["horse"], e["clearRate"], e["pace"], e["jumpOffPace"], [])
        for e in web["jumping"]
    ]
    _same_board(web["jumpingBoard"], Market(equestrian.jumper_model(equestrian.JumperCard("", entries))), len(entries))


def test_minimum_payoff_and_value_cap() -> None:
    assert payoff_per2("show", 0.999) == 210
    assert payoff_per2("win", 0.05, 0.2) == 950
