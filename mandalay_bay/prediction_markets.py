"""Yes/no contracts. Twin of docs/js/predictionMarkets.js.

Each open question has one chance, in cents, that moves up and down by equal
steps. Contracts sell a cent above it and are bought back a cent below, and the
question settles at whatever the chance is when it closes, so waiting for a
better price is worth nothing on average. Contracts on a game are priced off
the game's own lines and settle on its result.
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.sport_simulator import grade_bet, implied_probability

MARKET_CATEGORIES = [
    {"id": "sports-pulse", "label": "Tonight's games"},
    {"id": "history", "label": "History table"},
    {"id": "headlines", "label": "Headlines"},
    {"id": "vegas", "label": "Around the resort"},
    {"id": "sentiment", "label": "Betting public"},
    {"id": "easter-eggs", "label": "Long shots"},
]

PAGE_SIZE = 20
MIN_CHANCE, MAX_CHANCE = 4, 96
MAX_STEP = 3

_SCENARIOS: dict[str, Any] | None = None


def load_prediction_scenarios() -> dict[str, Any]:
    global _SCENARIOS
    if _SCENARIOS is None:
        path = Path(__file__).resolve().parent / "data" / "prediction_scenarios.json"
        _SCENARIOS = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"pageSize": PAGE_SIZE, "scenarios": []}
    return _SCENARIOS


def quote(chance: int) -> dict[str, int]:
    """What the desk charges for each side of a question at this chance."""
    return {"yesPrice": chance + 1, "noPrice": 101 - chance}


def _new_market(prefix: str, category: str, question: str, chance: int, volume: int, **extra: Any) -> dict[str, Any]:
    return {
        "marketId": f"{prefix}-{SECURE_RANDOM.randrange(10000, 99999)}",
        "category": category,
        "question": question,
        "chance": chance,
        **quote(chance),
        "volume": volume,
        "linkedEventId": None,
        "resolution": None,
        "blurb": None,
        **extra,
    }


def _fair_chance(odds: int, *others: int) -> float:
    mine = implied_probability(odds)
    return mine / (mine + sum(implied_probability(other) for other in others))


def _game_markets(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    markets: list[dict[str, Any]] = []
    for event in [e for e in events if e.get("eventType") == "game" and not e.get("settled")][:4]:
        rivals = [event["awayOdds"], *([event["drawOdds"]] if "drawOdds" in event else [])]
        for question, bet_type, pick, chance in (
            (f"{event['home']} beat {event['away']}?", "moneyline", event["home"], _fair_chance(event["homeOdds"], *rivals)),
            (
                f"{event['label']} goes over {event['total']:g}?", "total", "over",
                _fair_chance(event["totalOverOdds"], event["totalUnderOdds"]),
            ),
        ):
            markets.append(_new_market(
                "sp", "sports-pulse", question, min(MAX_CHANCE, max(MIN_CHANCE, math.floor(chance * 100 + 0.5))),
                SECURE_RANDOM.randint(800, 12000),
                linkedEventId=event["eventId"], linkedEvent=event, linkedBet={"betType": bet_type, "pick": pick},
            ))
    return markets


def page_from_scenarios(
    scenario_db: dict[str, Any] | None = None,
    cursor: int = 0,
    page_size: int | None = None,
    events: list[dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], int]:
    """Contracts on tonight's games, then the next stored questions."""
    db = scenario_db or load_prediction_scenarios()
    scenarios = db.get("scenarios") or []
    size = page_size or db.get("pageSize") or PAGE_SIZE
    markets = _game_markets(events or [])[:size]
    if not scenarios:
        return markets, 0
    idx = cursor % len(scenarios)
    while len(markets) < size:
        row = scenarios[idx]
        markets.append(_new_market(
            row["scenarioId"], row["category"], row["question"], row["chance"], row["volume"],
            scenarioId=row["scenarioId"], blurb=row.get("blurb"),
        ))
        idx = (idx + 1) % len(scenarios)
    return markets, idx


def generate_markets(
    events: list[dict[str, Any]] | None = None,
    scenario_db: dict[str, Any] | None = None,
    cursor: int = 0,
) -> list[dict[str, Any]]:
    return page_from_scenarios(scenario_db, cursor, None, events)[0]


def move_chance(chance: int) -> int:
    """One tick: up or down by the same amount, so the average never moves."""
    step = min(SECURE_RANDOM.randint(0, MAX_STEP), chance - MIN_CHANCE, MAX_CHANCE - chance)
    return chance + step if SECURE_RANDOM.randint(0, 1) else chance - step


def refresh_market_prices(markets: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Let some time pass. Game contracts hold still until their game is played."""
    for market in markets:
        if market.get("resolution") or market.get("linkedEventId") or "chance" not in market:
            continue
        market["chance"] = move_chance(market["chance"])
        market.update(quote(market["chance"]))
    return markets


def prediction_payout(amount: int, price_cents: int) -> int:
    return amount * 100 // price_cents if price_cents > 0 else 0


def sell_value(position: dict[str, Any], market: dict[str, Any]) -> int:
    """What the desk pays now to take a contract back, a cent under its chance."""
    chance = market["chance"] if position["side"] == "yes" else 100 - market["chance"]
    return prediction_payout(position["amount"], position["priceCents"]) * (chance - 1) // 100


def resolve_market(market: dict[str, Any], events: list[dict[str, Any]] | None = None) -> str:
    if market.get("resolution"):
        return market["resolution"]
    if market.get("fixedResolution") in ("yes", "no", "push"):
        return market["fixedResolution"]
    if market.get("linkedEventId"):
        event = next((e for e in events or [] if e["eventId"] == market["linkedEventId"]), None) or market.get("linkedEvent")
        if not event or not event.get("settled") or not market.get("linkedBet"):
            return "push"
        bet = market["linkedBet"]
        return {"win": "yes", "lose": "no", "push": "push"}[grade_bet(event, bet["betType"], bet["pick"])]
    chance = market.get("chance", market["yesPrice"])
    return "yes" if SECURE_RANDOM.randint(1, 100) <= chance else "no"


def resolve_position(position: dict[str, Any], resolution: str) -> dict[str, Any]:
    if resolution == "push":
        return {"won": True, "payout": position["amount"], "reason": "Push, stake returned"}
    side = position["side"].capitalize()
    if position["side"] == resolution:
        payout = prediction_payout(position["amount"], position["priceCents"])
        return {"won": True, "payout": payout, "reason": f"{side} was right and pays {payout:,} chips"}
    return {"won": False, "payout": 0, "reason": f"{side} was wrong"}


def category_label(category_id: str) -> str:
    return next((c["label"] for c in MARKET_CATEGORIES if c["id"] == category_id), category_id)


def filter_markets(markets: list[dict[str, Any]], category_filter: str) -> list[dict[str, Any]]:
    if not category_filter or category_filter == "all":
        return markets
    return [m for m in markets if m["category"] == category_filter]


@dataclass
class PredictionMarketsState:
    markets: list[dict[str, Any]] = field(default_factory=list)
    positions: list[dict[str, Any]] = field(default_factory=list)
    category_filter: str = "all"
    scenario_cursor: int = 0

    def _replace_markets(self, markets: list[dict[str, Any]]) -> None:
        """Deal a new page, keeping every question the player holds a contract on."""
        held = {position["marketId"] for position in self.positions}
        self.markets = [*markets, *(m for m in self.markets if m["marketId"] in held)]

    def sync_markets(self, events: list[dict[str, Any]], force: bool = False) -> None:
        if not self.markets or force:
            self.next_slate(events)

    def next_slate(self, events: list[dict[str, Any]] | None = None) -> None:
        markets, self.scenario_cursor = page_from_scenarios(None, self.scenario_cursor, None, events)
        self._replace_markets(markets)

    def settle_all(self, events: list[dict[str, Any]] | None = None) -> tuple[list[dict[str, Any]], int]:
        results: list[dict[str, Any]] = []
        for position in self.positions:
            market = next((m for m in self.markets if m["marketId"] == position["marketId"]), None)
            resolution = resolve_market(market, events) if market else "push"
            if market:
                market["resolution"] = resolution
            results.append({"position": position, "market": market, "resolution": resolution, **resolve_position(position, resolution)})
        self.positions = []
        return results, len(results)
