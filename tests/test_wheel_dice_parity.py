"""Roulette and craps play the same in the browser (docs/js) and the CLI."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from mandalay_bay import craps, roulette

ROOT = Path(__file__).resolve().parents[1]

_DUMP = r"""
const load = (rel) => import(new URL(rel, `file://${process.argv[1]}/`).href);
const wheel = await load("docs/js/roulette.js");
const dice = await load("docs/js/craps.js");
const spots = Object.fromEntries([...wheel.SPOTS].map(([id, s]) => [id, { payout: s.payout, group: s.group, inside: s.inside, numbers: [...s.numbers].sort((a, b) => a - b) }]));
const one = Object.fromEntries([...wheel.SPOTS.keys()].map((id) => [id, 15]));
const spins = [false, true].map((laPartage) => Array.from({ length: 37 }, (_, n) =>
  Object.fromEntries(wheel.settleSpin(one, n, { laPartage }).results.map((r) => [r.id, r.win]))));
const layouts = JSON.parse(process.argv[2]).map((bets) => wheel.layoutProblem(bets, { minBet: 10, balance: 100 }));

// Line odds only exist while a point is on.
const up = (point) => Object.keys(dice.BETS).filter((id) => point || !["pass_odds", "dont_odds"].includes(id));
const settled = {};
for (const point of [null, ...dice.POINTS]) for (const numbersWork of [false, true]) for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
  const table = new dice.CrapsTable({ point, numbersWork, bets: Object.fromEntries(up(point).map((id) => [id, 60])) });
  const out = table.settle(dice.makeRoll(a, b));
  settled[`${point}/${numbersWork}/${a}${b}`] = { credited: out.credited, net: out.net, point: table.point, bets: table.bets,
    events: out.events.map((e) => [e.id, e.result, e.profit, e.back, e.stays, e.to ?? null]) };
}
const limits = {};
for (const oddsRule of Object.keys(dice.ODDS_RULES)) for (const point of [null, ...dice.POINTS]) {
  const table = new dice.CrapsTable({ point, oddsRule, bets: { pass: 15, dont: 15, come_5: 25, dont_come_9: 25 } });
  for (const id of Object.keys(dice.BETS)) limits[`${oddsRule}/${point}/${id}`] = [table.maxOdds(id) || 0, table.unit(id), table.least(id, 25), table.closed(id), table.problem(id, 7, { minBet: 5, balance: 100 }), table.locked(id)];
}
process.stdout.write(JSON.stringify({ spots, wheelOrder: wheel.WHEEL_ORDER, spins, layouts, labels: Object.fromEntries(Object.values(dice.BETS).map((b) => [b.id, b.label])), settled, limits }));
"""

LAYOUTS = [
    {}, {"red": 10}, {"red": 9}, {"straight:7": 4}, {"straight:7": 4, "split:7-8": 6}, {"nope": 10},
    {"red": 10.5}, {"red": 60, "dozen1": 41}, {"red": 60, "dozen1": 40}, {"red": -10},
]


@pytest.fixture(scope="module")
def js() -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    proc = subprocess.run(
        [node, "--input-type=module", "-e", _DUMP, str(ROOT), json.dumps(LAYOUTS)],
        capture_output=True, text=True, timeout=60, check=False,
    )
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


def test_roulette_layout_matches(js: dict) -> None:
    cli = {
        key: {"payout": s.payout, "group": s.group, "inside": s.inside, "numbers": sorted(s.numbers)}
        for key, s in roulette.SPOTS.items()
    }
    assert cli == js["spots"]
    assert sorted(js["wheelOrder"]) == list(range(37))


def test_roulette_settles_alike_on_every_number(js: dict) -> None:
    bets = dict.fromkeys(roulette.SPOTS, 15)
    for la_partage, spins in enumerate(js["spins"]):
        for number, web in enumerate(spins):
            cli = roulette.settle_spin(bets, number, la_partage=bool(la_partage))
            assert {key: back for key, _, back, _ in cli} == web


def test_roulette_refuses_the_same_layouts(js: dict) -> None:
    assert [roulette.layout_problem(bets, min_bet=10, balance=100) for bets in LAYOUTS] == js["layouts"]


def test_every_roulette_bet_costs_one_thirty_seventh() -> None:
    for spot_id, spot in roulette.SPOTS.items():
        assert sum(roulette.resolve_bet(spot, 1, n)[0] for n in range(37)) == 36, spot_id


def test_craps_settles_every_bet_alike_on_every_roll(js: dict) -> None:
    assert {b.id: b.label for b in craps.BETS.values()} == js["labels"]
    for key, web in js["settled"].items():
        point, work, dice = key.split("/")
        point = None if point == "null" else int(point)
        up = [b for b in craps.BETS if point or b not in ("pass_odds", "dont_odds")]
        table = craps.CrapsTable(point=point, numbers_work=work == "true", bets=dict.fromkeys(up, 60))
        out = table.settle(craps.DiceRoll(int(dice[0]), int(dice[1])))
        assert {
            "credited": out.credited, "net": out.net, "point": table.point, "bets": table.bets,
            "events": [[e.id, e.result, e.profit, e.back, e.stays, e.to] for e in out.events],
        } == web, key


def test_craps_limits_and_refusals_match(js: dict) -> None:
    for key, web in js["limits"].items():
        rule, point, bet_id = key.split("/")
        table = craps.CrapsTable(
            point=None if point == "null" else int(point), odds_rule=rule,
            bets={"pass": 15, "dont": 15, "come_5": 25, "dont_come_9": 25},
        )
        max_odds = table.max_odds(bet_id) if craps.BETS[bet_id].kind == "odds" else 0
        assert [
            max_odds, table.unit(bet_id), table.least(bet_id, 25), table.closed(bet_id),
            table.problem(bet_id, 7, min_bet=5, balance=100), table.locked(bet_id),
        ] == web, key
