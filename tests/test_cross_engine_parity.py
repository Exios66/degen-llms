"""Cross-engine parity guards: the CLI (mandalay_bay) and browser (docs/js) twins.

The data-file check is pure Python. The JS checks import the browser modules
with node (skipped when node is not installed; CI installs Node 22 so they run).
"""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
CLI_DATA = ROOT / "mandalay_bay" / "data"
WEB_DATA = ROOT / "docs" / "data"

# Files only one engine reads. slots_catalog.json is exported from
# docs/js/slots.js for the CLI (checked against the JS source below).
CLI_ONLY_DATA = {"slots_catalog.json"}
WEB_ONLY_DATA: set[str] = set()


def test_twinned_data_files_are_identical() -> None:
    cli = {p.name for p in CLI_DATA.iterdir() if p.is_file()}
    web = {p.name for p in WEB_DATA.iterdir() if p.is_file()}
    shared = sorted(cli & web)
    assert shared, "expected twinned data files in docs/data and mandalay_bay/data"
    drifted = [name for name in shared if (CLI_DATA / name).read_bytes() != (WEB_DATA / name).read_bytes()]
    assert not drifted, f"docs/data and mandalay_bay/data copies differ: {drifted}"
    assert cli - web <= CLI_ONLY_DATA, f"CLI-only data files: {sorted(cli - web - CLI_ONLY_DATA)}"
    assert web - cli <= WEB_ONLY_DATA, f"web-only data files: {sorted(web - cli - WEB_ONLY_DATA)}"


def test_horse_names_have_no_duplicates() -> None:
    lines = (CLI_DATA / "horse_names.csv").read_text(encoding="utf-8").splitlines()
    names = [line.strip() for line in lines[1:] if line.strip()]
    assert len(names) == len(set(names))


_NODE_DUMP = r"""
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const root = process.argv[1];
const load = (rel) => import(new URL(rel, `file://${root}/`).href);
const slots = await load("docs/js/slots.js");
const core = await load("docs/js/core.js");
const rewards = await load("docs/js/rewards.js");
const stakes = await load("docs/js/stakes.js");
const club = await load("docs/js/gentlemans-club.js");
const venues = await load("docs/js/venues.js");
const world = await load("docs/js/world-cycle.js");
const perks = await load("docs/js/rewards-perks.js");
const machines = slots.MACHINES.map((m) => ({
  id: m.id, name: m.name, minBet: m.minBet, maxBet: m.maxBet, symbols: m.symbols,
  paytable: m.paytable, tagline: m.tagline ?? "", blankStops: m.blankStops,
  feature: m.feature ?? null, cherryRules: Boolean(m.cherryRules),
  progressive: Boolean(m.progressive), progressivePoolId: m.progressivePoolId ?? null,
  jackpotRequiresMaxBet: Boolean(m.jackpotRequiresMaxBet),
  progressiveContributionRate: m.progressiveContributionRate ?? 0,
  progressiveSeed: m.progressiveSeed ?? 0, jackpotKey: m.jackpotKey ?? null,
  salonOnly: Boolean(m.salonOnly), destinationOnly: Boolean(m.destinationOnly),
  destinationId: m.destinationId ?? null, homeOnly: Boolean(m.homeOnly),
}));
process.stdout.write(JSON.stringify({
  machines,
  activities: Object.values(core.ACTIVITIES).map((a) => ({
    id: a.id, name: a.name, floor: a.floor, minBet: a.minBet, description: a.description,
  })),
  rewardTiers: rewards.TIERS,
  compTitles: Object.fromEntries(Object.entries(rewards.COMP_CATALOG).map(([k, v]) => [k, [v.title, v.body]])),
  stakeTiers: stakes.TIER_ORDER.map((id) => stakes.STAKE_TIERS[id]),
  tierPayoutBoost: stakes.TIER_PAYOUT_BOOST,
  rainTiers: club.RAIN_TIERS,
  salonChipMin: venues.HIGH_LIMIT_SALON_CHIP_MIN,
  salonStakeTierIds: venues.SALON_STAKE_TIER_IDS,
  dailyRates: world.DAILY_RATES,
  pitBossActivities: perks.PIT_BOSS_ACTIVITIES ? [...perks.PIT_BOSS_ACTIVITIES].sort() : null,
}));
"""


@pytest.fixture(scope="module")
def js() -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    proc = subprocess.run(
        [node, "--input-type=module", "-e", _NODE_DUMP, str(ROOT)],
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


def test_slot_catalog_export_matches_docs_js(js: dict) -> None:
    exported = json.loads((CLI_DATA / "slots_catalog.json").read_text(encoding="utf-8"))
    assert exported == js["machines"], "re-run: node scripts/export_slots_catalog.mjs"


_SLOT_ODDS_DUMP = r"""
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const load = (rel) => import(new URL(rel, `file://${process.argv[1]}/`).href);
const { MACHINES } = await load("docs/js/slots.js");
const { machineOdds } = await load("docs/js/odds/slots.js");
const { TIER_ORDER } = await load("docs/js/stakes.js");
process.stdout.write(JSON.stringify(Object.fromEntries(MACHINES.flatMap((m) => TIER_ORDER.map((id) => {
  const odds = machineOdds(m, id);
  return [`${m.id}/${id}`, [odds.qualifying, odds.rtp, odds.hit]];
})))));
"""


def test_slot_returns_match_web() -> None:
    """Every machine at every tier: same qualifying bet, same exact return, same hit frequency."""
    from mandalay_bay.activities.slots import MACHINES, estimate_base_game_rtp, estimate_total_rtp
    from mandalay_bay.stakes import STAKE_TIERS, jackpot_qualifying_bet

    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    proc = subprocess.run(
        [node, "--input-type=module", "-e", _SLOT_ODDS_DUMP, str(ROOT)],
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    web = json.loads(proc.stdout)
    assert len(web) == len(MACHINES) * len(STAKE_TIERS)
    for key, (qualifying, rtp, hit_frequency) in web.items():
        machine_id, tier_id = key.split("/")
        machine, tier = MACHINES[machine_id], STAKE_TIERS[tier_id]
        assert jackpot_qualifying_bet(machine.min_bet, machine.max_bet, tier) == qualifying, key
        assert estimate_total_rtp(machine, tier) == pytest.approx(rtp, abs=1e-9), key
        assert estimate_base_game_rtp(machine, tier_id)[1] == pytest.approx(hit_frequency, abs=1e-9), key


def test_activity_registry_matches_web(js: dict) -> None:
    from mandalay_bay.activities.registry import ALL_ACTIVITIES

    cli = {
        a.info.id: {
            "id": a.info.id,
            "name": a.info.name,
            "floor": a.info.floor,
            "minBet": a.info.min_bet,
            "description": a.info.description,
        }
        for a in ALL_ACTIVITIES
    }
    web = {a["id"]: a for a in js["activities"]}
    assert cli == web


def test_rewards_tiers_and_comps_match_web(js: dict) -> None:
    from mandalay_bay.rewards import COMP_CATALOG, TIERS

    assert [
        {"id": t.id, "label": t.label, "minWagered": t.min_wagered, "comp": t.comp} for t in TIERS
    ] == js["rewardTiers"]
    assert {k: [v["title"], v["body"]] for k, v in COMP_CATALOG.items()} == js["compTitles"]


def test_stake_tiers_match_web(js: dict) -> None:
    from mandalay_bay.stakes import STAKE_TIERS, TIER_ORDER, TIER_PAYOUT_BOOST

    cli = [
        {"id": t.id, "name": t.name, "minBet": t.min_bet, "maxBet": t.max_bet}
        for t in (STAKE_TIERS[tid] for tid in TIER_ORDER)
    ]
    web = [{k: t[k] for k in ("id", "name", "minBet", "maxBet")} for t in js["stakeTiers"]]
    assert cli == web
    assert TIER_PAYOUT_BOOST == js["tierPayoutBoost"]


def test_club_rain_tiers_match_web(js: dict) -> None:
    from mandalay_bay.gentlemans_club import RAIN_TIERS

    cli = [
        {
            "id": t["id"],
            "label": t["label"],
            "amount": t["amount"],
            "tipChance": t["tip_chance"],
            "tipBack": list(t["tip_back"]),
            "rapport": t["rapport"],
        }
        for t in RAIN_TIERS
    ]
    assert cli == js["rainTiers"]


def test_salon_gate_and_daily_rates_match_web(js: dict) -> None:
    from mandalay_bay.activities.slots import HIGH_LIMIT_SALON_CHIP_MIN, SALON_STAKE_TIER_IDS
    from mandalay_bay.world_cycle import DAILY_RATES

    assert HIGH_LIMIT_SALON_CHIP_MIN == js["salonChipMin"]
    assert list(SALON_STAKE_TIER_IDS) == js["salonStakeTierIds"]
    web_rates = {
        room: {k: rates[k] for k in ("room", "resort", "parking")} for room, rates in js["dailyRates"].items()
    }
    assert DAILY_RATES == web_rates


def test_pit_boss_activities_match_web(js: dict) -> None:
    from mandalay_bay.rewards_perks import PIT_BOSS_ACTIVITIES

    if js["pitBossActivities"] is None:
        pytest.skip("docs/js/rewards-perks.js does not export PIT_BOSS_ACTIVITIES")
    assert sorted(PIT_BOSS_ACTIVITIES) == js["pitBossActivities"]
