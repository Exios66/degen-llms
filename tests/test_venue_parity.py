"""The pool, dining, club, balcony, drinks and phone offers read the same in the browser and the CLI."""

from __future__ import annotations

import dataclasses
import json
import re
import shutil
import subprocess
from importlib import import_module
from pathlib import Path
from typing import Any

import pytest

from mandalay_bay.intoxication import CONSUMABLE_POTENCY
from mandalay_bay.rewards_perks import TIER_EXPERIENCE

ROOT = Path(__file__).resolve().parents[1]

# (browser module, CLI module, shared names). A pair is (browser name, CLI name).
TWINS: list[tuple[str, str, list[Any]]] = [
    ("pool-complex", "pool_complex", [
        "POOL_PRICES", "CABANA_MEMBER_RATE", "SWELLS", "WAVE_BEATS", "RING_TARGETS", "RING_AIM", "RAVE_MOVES",
        "RAVE_ROUNDS", "RAVE_PART_PAY", "RAVE_TIPS", "POOL_ZONES", "SHARK_SPECIES", "POOL_EVENTS", "SOAKS",
        "CABANA_SERVICES", "BEACH_CLUB_ACTIONS",
    ]),
    ("dining", "dining", [
        "FULLNESS_MAX", "COMPOSURE_MAX", "DINING_CUTOFF_INTOX", "GIFT_SHARE", "COURSES", "DINING_VENUES",
        "DINING_ENCOUNTERS", "DINING_EGGS", "STILL_FULL",
    ]),
    ("gentlemans-club", "gentlemans_club", [
        "CLUB_NAME", "GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX", "RAIN_TIERS", ("CLUB_BAR", "CLUB_DRINKS"),
        "CLUB_ENCOUNTERS", "CLUB_SECRETS", "CLUB_ACTS", "CASCADE_MOODS", "CASCADE_BAND", "BOTTLE_LABELS",
        "BOTTLE_ROUNDS", "BOTTLE_PART_PAY", "BOTTLE_CORKS", "CLUB_MINIGAMES",
    ]),
    ("balcony-smoke", "balcony_smoke", ["BALCONY_JOINT_ID", "BALCONY_HIT_MAX", "BALCONY_VIBE_LINES", "BALCONY_DAY_LINES", "BALCONY_SIGHTS"]),
    ("intoxication-effects", "intoxication", ["INTOXICATION_MAX"]),
    ("rewards-perks", "rewards_perks", ["RESORT_OFFERS"]),
]
CASES = [
    (web, cli, *(name if isinstance(name, tuple) else (name, name)))
    for web, cli, names in TWINS for name in names
]
# The browser draws these; the CLI has no use for them.
WEB_ONLY = {"cast", "at", "rapport", "key", "top"}
ALIASES = {"set_flag": "egg"}

DUMP = r"""
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const [root, names] = [process.argv[1], JSON.parse(process.argv[2])];
const plain = (_, v) => v instanceof Set ? [...v].sort() : v instanceof Map ? Object.fromEntries(v) : v;
const out = {};
const intox = await import(`file://${root}/docs/js/intoxication-effects.js`);
const bars = await import(`file://${root}/docs/js/bar.js`);
const barDrinks = Object.values(bars.BAR_VENUES).flatMap((bar) => bar.drinks.map((drink) => drink.id));
for (const [file, name] of names) out[`${file}.${name}`] = (await import(`file://${root}/docs/js/${file}.js`))[name];
const { TIER_EXPERIENCE } = await import(`file://${root}/docs/js/rewards-perks.js`);
process.stdout.write(JSON.stringify({ ...out, TIER_EXPERIENCE, potency: intox.CONSUMABLE_POTENCY, barDrinks }, plain));
"""


def _snake(name: str) -> str:
    return re.sub(r"(?<=[a-z0-9])([A-Z])", lambda m: "_" + m.group(1).lower(), name)


def _plain(value: Any) -> Any:
    """One shape for both: snake_case keys, lists for tuples and sets, no empty extras."""
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        value = dataclasses.asdict(value)
    if isinstance(value, dict):
        value = {k: dataclasses.asdict(v) if dataclasses.is_dataclass(v) else v for k, v in value.items()}
        # A table of rows keyed by id need not repeat the id inside each row.
        value = {k: {n: x for n, x in v.items() if n != "id" or x != k} if isinstance(v, dict) else v for k, v in value.items()}
        out = {ALIASES.get(_snake(str(k)), _snake(str(k))): _plain(v) for k, v in value.items()}
        return {k: v for k, v in out.items() if k not in WEB_ONLY and v is not None}
    if isinstance(value, (set, frozenset)):
        return sorted(value)
    if isinstance(value, (list, tuple)):
        return [_plain(v) for v in value]
    return value


@pytest.fixture(scope="module")
def web() -> dict[str, Any]:
    if shutil.which("node") is None:
        pytest.skip("node is not installed")
    names = json.dumps([[case[0], case[2]] for case in CASES])
    done = subprocess.run(
        ["node", "--input-type=module", "-e", DUMP, str(ROOT), names], capture_output=True, text=True, check=False,
    )
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


@pytest.mark.parametrize(("web_module", "cli_module", "web_name", "cli_name"), CASES)
def test_the_two_games_agree(web: dict[str, Any], web_module: str, cli_module: str, web_name: str, cli_name: str) -> None:
    key = f"{web_module}.{web_name}"
    assert key in web, f"docs/js/{web_module}.js no longer exports {web_name}"
    assert _plain(web[key]) == _plain(getattr(import_module(f"mandalay_bay.{cli_module}"), cli_name))


def test_what_each_status_is_worth_agrees(web: dict[str, Any]) -> None:
    assert _plain(web["TIER_EXPERIENCE"]) == _plain(TIER_EXPERIENCE)


def test_a_drink_is_as_strong_in_both_games(web: dict[str, Any]) -> None:
    ours = {key: dict(value) for key, value in CONSUMABLE_POTENCY.items()}
    assert ours.items() <= {key: value for key, value in web["potency"].items() if key in ours}.items()
    # Only the browser has the bars, so only their menus may be missing here.
    assert set(web["potency"]) - set(ours) <= set(web["barDrinks"])
