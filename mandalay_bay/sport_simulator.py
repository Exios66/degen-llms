"""Sports model, prices and results. Twin of docs/js/sportSimulator.js and docs/js/fight-night.js.

Every line is worked out from the same process that plays the event:

* Team games: each side's score is a run of independent possessions (drives,
  half-innings, minutes). Final scores outside the sport's range are replayed.
* Tennis: service games, sets to six with a tie-break, best of three.
* Golf: a final round over 18 holes from a known leaderboard.
* Fights: exchanges of a few seconds that can land, drop or stop somebody.
* Futures: an eight-team knockout made of the team games above.
"""

from __future__ import annotations

import json
import math
from collections.abc import Callable
from functools import lru_cache
from pathlib import Path
from typing import Any

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.rounding import round_half_up

Event = dict[str, Any]
Pmf = list[float]

LINE_VIG = 1.0476  # both sides of a fair coin at -110
PROP_VIG = 1.06
METHOD_VIG = 1.1
ROUND_VIG = 1.16
FIELD_VIG = 1.2

_CATALOG: dict[str, Any] | None = None
_SCENARIOS: dict[str, Any] | None = None
_FIGHTS: dict[str, Any] | None = None


def _data_file(name: str) -> Path:
    return Path(__file__).resolve().parent / "data" / name


def load_catalog() -> dict[str, Any]:
    global _CATALOG
    if _CATALOG is None:
        _CATALOG = json.loads(_data_file("sports_catalog.json").read_text(encoding="utf-8"))
    return _CATALOG


def load_sports_scenarios() -> dict[str, Any]:
    global _SCENARIOS
    if _SCENARIOS is None:
        path = _data_file("sports_scenarios.json")
        _SCENARIOS = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"boardSize": 12, "scenarios": []}
    return _SCENARIOS


def load_fight_night() -> dict[str, Any]:
    global _FIGHTS
    if _FIGHTS is None:
        _FIGHTS = json.loads(_data_file("fight_night.json").read_text(encoding="utf-8"))
    return _FIGHTS


# ── Boards ──────────────────────────────────────────────────────────────────


def event_from_scenario(scenario: Event, index: int = 0) -> Event:
    return {
        **scenario,
        "eventId": f"{scenario.get('scenarioId', 'sc')}-{index}-{SECURE_RANDOM.randint(1000, 9999)}",
        "homeScore": 0,
        "awayScore": 0,
        "winner": None,
        "propOutcomes": {},
        "status": "scheduled",
        "settled": False,
        "label": scenario.get("label") or f"{scenario.get('away')} at {scenario.get('home')}",
    }


def board_from_scenarios(
    scenario_db: dict[str, Any] | None = None,
    cursor: int = 0,
    count: int | None = None,
) -> tuple[list[Event], int]:
    db = scenario_db or load_sports_scenarios()
    scenarios = db.get("scenarios") or []
    if not scenarios:
        return [], 0
    board_size = count or db.get("boardSize") or 12
    idx = cursor % len(scenarios)
    events: list[Event] = []
    for i in range(board_size):
        events.append(event_from_scenario(scenarios[idx], i))
        idx = (idx + 1) % len(scenarios)
    return events, idx


def slate_rows(scenario_db: dict[str, Any]) -> dict[str, Any]:
    """The nightly games only: no season futures and none of the salon's card."""
    rows = [s for s in scenario_db.get("scenarios") or [] if s.get("eventType") != "futures" and not s.get("salonOnly")]
    return {"boardSize": scenario_db.get("boardSize"), "scenarios": rows}


def futures_rows(scenario_db: dict[str, Any]) -> list[Event]:
    return [s for s in scenario_db.get("scenarios") or [] if s.get("eventType") == "futures" and not s.get("salonOnly")]


def get_sport_keys(catalog: dict[str, Any]) -> list[str]:
    return list(catalog["sports"].keys())


def _participants(sport_def: dict[str, Any]) -> list[dict[str, Any]]:
    return sport_def.get("teams") or sport_def.get("fighters") or sport_def.get("players") or []


def _person(catalog: dict[str, Any], sport: str, name: str) -> dict[str, Any]:
    return next(p for p in _participants(catalog["sports"][sport]) if p["name"] == name)


def _short(person: dict[str, Any]) -> str:
    return person.get("short") or person["name"].split()[-1]


# ── Prices ──────────────────────────────────────────────────────────────────


def american_odds(implied: float) -> int:
    """Implied probability to posted odds, in the steps a book uses."""
    q = min(0.98, max(0.004, implied))
    raw = -100 * q / (1 - q) if q >= 0.5 else 100 * (1 - q) / q
    size = abs(raw)
    step = 5 if size < 300 else 10 if size < 1000 else 50 if size < 3000 else 100
    odds = round_half_up(size / step) * step
    if odds <= 100:
        return 100
    return -odds if raw < 0 else odds


def implied_probability(odds: int) -> float:
    return 100 / (100 + odds) if odds > 0 else -odds / (100 - odds)


def _two_way(p: float, vig: float = LINE_VIG) -> tuple[int, int]:
    return american_odds(p * vig), american_odds((1 - p) * vig)


def _book(probabilities: dict[str, float], vig: float) -> dict[str, int]:
    return {key: american_odds(p * vig) for key, p in probabilities.items()}


# ── Team games ──────────────────────────────────────────────────────────────


def _convolve(a: Pmf, b: Pmf, hi: int) -> Pmf:
    out = [0.0] * min(hi + 1, len(a) + len(b) - 1)
    for i, pa in enumerate(a):
        if pa:
            for j, pb in enumerate(b):
                if i + j > hi:
                    break
                out[i + j] += pa * pb
    return out


def _between(pmf: Pmf, lo: int, hi: int) -> float:
    return sum(pmf[max(0, lo): hi + 1])


def step_outcomes(profile: dict[str, Any], mean: float) -> list[tuple[int, int, float]]:
    """Chance of each scoring play in one possession for a side expected to score `mean`."""
    base = sum(points * weight for points, _, weight in profile["outcomes"])
    scale = mean / (profile["steps"] * base)
    return [(points, counted, weight * scale) for points, counted, weight in profile["outcomes"]]


def _step_pmf(outcomes: list[tuple[int, int, float]], counted: int | None = None) -> Pmf:
    pmf = [0.0] * (max(o[0] for o in outcomes) + 1)
    if counted != 1:
        pmf[0] = 1 - sum(o[2] for o in outcomes)
    for points, flag, p in outcomes:
        if counted is None or flag == counted:
            pmf[points] += p
    return pmf


def _powers(pmf: Pmf, steps: int, hi: int) -> list[Pmf]:
    out = [[1.0]]
    for _ in range(steps):
        out.append(_convolve(out[-1], pmf, hi))
    return out


@lru_cache(maxsize=512)
def _side(sport: str, mean: float) -> dict[str, Any]:
    """Everything the board needs to know about one side's scoring."""
    profile = load_catalog()["sports"][sport]["scoringProfile"]
    lo, hi, steps = profile["minPerTeam"], profile["maxPerTeam"], profile["steps"]
    outcomes = step_outcomes(profile, mean)
    powers = _powers(_step_pmf(outcomes), steps, hi)
    inside = _between(powers[steps], lo, hi)
    final = [p / inside if s >= lo else 0.0 for s, p in enumerate(powers[steps])]
    early_steps = profile["early"][0]
    early = [
        p * _between(powers[steps - early_steps], lo - s, hi - s) / inside
        for s, p in enumerate(powers[early_steps])
    ]
    return {"outcomes": outcomes, "final": final, "early": early, "count": _count_pmf(profile, outcomes, inside)}


def _count_pmf(profile: dict[str, Any], outcomes: list[tuple[int, int, float]], inside: float) -> Pmf | None:
    """How many touchdowns, threes or home runs a side makes in regulation."""
    if not profile.get("counts"):
        return None
    lo, hi, steps = profile["minPerTeam"], profile["maxPerTeam"], profile["steps"]
    rest = _powers(_step_pmf(outcomes, 0), steps, hi)
    counted = _step_pmf(outcomes, 1)
    made: Pmf = [1.0]
    out: Pmf = []
    for k in range(steps + 1):
        weight = sum(p * _between(rest[steps - k], lo - s, hi - s) for s, p in enumerate(made) if p)
        out.append(math.comb(steps, k) * weight / inside)
        if k > 3 and out[-1] < 1e-9 and out[-2] < 1e-9:
            break
        made = _convolve(made, counted, hi)
    return out


def expected_scores(catalog: dict[str, Any], sport: str, home: str, away: str, neutral: bool = False) -> tuple[float, float]:
    sport_def = catalog["sports"][sport]
    h, a = _person(catalog, sport, home), _person(catalog, sport, away)
    total = sport_def["scoringProfile"]["meanTotal"] + h["pace"] + a["pace"]
    margin = sport_def["ratingScale"] * (h["powerRating"] - a["powerRating"]) + (0 if neutral else sport_def["homeField"])
    floor = total * 0.15
    home_mean = min(total - floor, max(floor, (total + margin) / 2))
    return round(home_mean, 6), round(total - home_mean, 6)


@lru_cache(maxsize=512)
def game_model(sport: str, home: str, away: str, neutral: bool = False) -> dict[str, Any]:
    """Exact joint distribution of the final score, overtime included."""
    catalog = load_catalog()
    profile = catalog["sports"][sport]["scoringProfile"]
    home_mean, away_mean = expected_scores(catalog, sport, home, away, neutral)
    h, a = _side(sport, home_mean), _side(sport, away_mean)
    overtime_edge = home_mean / (home_mean + away_mean)
    joint: dict[tuple[int, int], float] = {}
    tied = 0.0
    for hs, ph in enumerate(h["final"]):
        for as_, pa in enumerate(a["final"]):
            p = ph * pa
            if p <= 0:
                continue
            if hs != as_ or not profile["overtime"]:
                joint[hs, as_] = joint.get((hs, as_), 0.0) + p
                continue
            tied += p
            for w, lose, weight in profile["overtime"]:
                joint[hs + w, as_ + lose] = joint.get((hs + w, as_ + lose), 0.0) + p * weight * overtime_edge
                joint[hs + lose, as_ + w] = joint.get((hs + lose, as_ + w), 0.0) + p * weight * (1 - overtime_edge)
    return {"home": h, "away": a, "joint": joint, "tied": tied, "overtimeEdge": overtime_edge}


def _chance(joint: dict[tuple[int, int], float], test: Callable[[int, int], bool]) -> float:
    return sum(p for (h, a), p in joint.items() if test(h, a))


def _fair(win: float, push: float) -> float:
    return win / (1 - push)


def _best_line(options: list[float], chance: Callable[[float], float]) -> tuple[float, float]:
    """The line closest to a coin flip, with its chance once pushes are refunded."""
    priced = [(line, chance(line)) for line in options]
    return min(priced, key=lambda item: (abs(item[1] - 0.5), abs(item[0])))


def _over(pmf: Pmf, line: float) -> float:
    return sum(p for total, p in enumerate(pmf) if total > line)


def _sum_pmf(a: Pmf, b: Pmf) -> Pmf:
    return _convolve(a, b, len(a) + len(b))


def _yes_no(prop_id: str, stat: str, line: float | None, label: str, p: float) -> dict[str, Any]:
    yes, no = _two_way(p, PROP_VIG)
    return {"id": prop_id, "stat": stat, "line": line, "label": label, "yesOdds": yes, "noOdds": no}


def _half_lines(pmf: Pmf) -> list[float]:
    return [n + 0.5 for n in range(len(pmf))]


def _game_props(profile: dict[str, Any], model: dict[str, Any]) -> list[dict[str, Any]]:
    props = []
    h, a = model["home"], model["away"]
    if profile.get("counts"):
        pmf = _sum_pmf(h["count"], a["count"])
        line, p = _best_line(_half_lines(pmf), lambda x: _over(pmf, x))
        props.append(_yes_no("count", "count", line, f"Over {line} {profile['counts']} in regulation", p))
    early = _sum_pmf(h["early"], a["early"])
    unit = {"points": "points", "runs": "runs", "goals": "goals"}[profile["type"]]
    line, p = _best_line(_half_lines(early), lambda x: _over(early, x))
    props.append(_yes_no("early", "early", line, f"Over {line} {unit} in the {profile['early'][1]}", p))
    joint = model["joint"]
    line, p = _best_line(
        [float(n) for n in range(1, profile["maxPerTeam"])],
        lambda x: _chance(joint, lambda hs, as_: min(hs, as_) >= x),
    )
    label = "Both teams score" if line == 1 else f"Both teams score {int(line)} or more"
    props.append(_yes_no("both-score", "both", line, label, p))
    if profile["overtime"]:
        extra = "Goes to extra innings" if profile["type"] == "runs" else "Goes to overtime"
        props.append(_yes_no("overtime", "overtime", None, extra, model["tied"]))
    return props


def price_game(catalog: dict[str, Any], sport: str, home: str, away: str) -> Event:
    sport_def = catalog["sports"][sport]
    profile = sport_def["scoringProfile"]
    model = game_model(sport, home, away)
    joint = model["joint"]
    win = _chance(joint, lambda h, a: h > a)
    draw = _chance(joint, lambda h, a: h == a)

    def covers(line: float) -> float:
        return _fair(_chance(joint, lambda h, a: h - a + line > 0), _chance(joint, lambda h, a: h - a + line == 0))

    def goes_over(line: float) -> float:
        return _fair(_chance(joint, lambda h, a: h + a > line), _chance(joint, lambda h, a: h + a == line))

    if profile.get("handicaps"):
        spreads = [side * line for line in profile["handicaps"] for side in (-1, 1)]
    else:
        spreads = [n / 2 for n in range(-60, 61) if n]
    centre = round_half_up(profile["meanTotal"])
    span = 40 if profile["type"] == "points" else 5
    totals = [centre + n / 2 for n in range(-2 * span, 2 * span + 1) if centre + n / 2 > 0]
    spread, cover = _best_line(spreads, covers)
    total, over = _best_line(totals, goes_over)
    home_side, away_side = _person(catalog, sport, home), _person(catalog, sport, away)
    spread_home, spread_away = _two_way(cover)
    over_odds, under_odds = _two_way(over)
    event: Event = {
        "sport": sport,
        "sportLabel": sport_def["label"],
        "eventType": "game",
        "home": home,
        "away": away,
        "homeOdds": american_odds(win * LINE_VIG),
        "awayOdds": american_odds((1 - win - draw) * LINE_VIG),
        "spread": spread,
        "total": total,
        "spreadHomeOdds": spread_home,
        "spreadAwayOdds": spread_away,
        "totalOverOdds": over_odds,
        "totalUnderOdds": under_odds,
        "props": _game_props(profile, model),
        "label": f"{_short(away_side)} at {_short(home_side)}",
    }
    if profile["allowTie"]:
        event["drawOdds"] = american_odds(draw * LINE_VIG)
    return event


def _play_side(outcomes: list[tuple[int, int, float]], profile: dict[str, Any]) -> list[tuple[int, int, int]]:
    """Possession by possession scoring plays: (step, points, counted)."""
    while True:
        plays = []
        for step in range(profile["steps"]):
            roll = SECURE_RANDOM.random()
            for points, counted, p in outcomes:
                roll -= p
                if roll < 0:
                    plays.append((step, points, counted))
                    break
        if profile["minPerTeam"] <= sum(p[1] for p in plays) <= profile["maxPerTeam"]:
            return plays


def _simulate_game(catalog: dict[str, Any], event: Event, neutral: bool = False) -> None:
    profile = catalog["sports"][event["sport"]]["scoringProfile"]
    steps, periods = profile["steps"], profile["periods"]
    home_mean, away_mean = expected_scores(catalog, event["sport"], event["home"], event["away"], neutral)
    scores = [0, 0]
    lines: list[list[int]] = [[0] * len(periods), [0] * len(periods)]
    counted = early = 0
    for side, mean in enumerate((home_mean, away_mean)):
        for step, points, flag in _play_side(step_outcomes(profile, mean), profile):
            scores[side] += points
            lines[side][step * len(periods) // steps] += points
            counted += flag
            early += points if step < profile["early"][0] else 0
    overtime = scores[0] == scores[1] and bool(profile["overtime"])
    if overtime:
        w, lose = _pick([((w, lose), weight) for w, lose, weight in profile["overtime"]])
        extra = (w, lose) if SECURE_RANDOM.random() < home_mean / (home_mean + away_mean) else (lose, w)
        for side in (0, 1):
            scores[side] += extra[side]
            lines[side].append(extra[side])
    home, away = scores
    event.update(
        homeScore=home,
        awayScore=away,
        winner=event["home"] if home > away else event["away"] if away > home else None,
        periods={"home": lines[0], "away": lines[1]},
        stats={"count": counted, "early": early, "both": min(home, away), "overtime": overtime},
    )


# ── Season futures: an eight-team knockout ──────────────────────────────────


def _knockout_edge(sport: str, home: str, away: str) -> float:
    """Chance `home` goes through on a neutral floor; a draw goes to penalties."""
    joint = game_model(sport, home, away, True)["joint"]
    return _chance(joint, lambda h, a: h > a) + _chance(joint, lambda h, a: h == a) / 2


def bracket_seeds(catalog: dict[str, Any], sport: str) -> list[str]:
    ranked = [t["name"] for t in sorted(_participants(catalog["sports"][sport]), key=lambda t: -t["powerRating"])]
    return [ranked[i] for i in (0, 7, 3, 4, 1, 6, 2, 5)]


def bracket_chances(sport: str, seeds: list[str]) -> dict[str, float]:
    alive: list[dict[str, float]] = [{name: 1.0} for name in seeds]
    while len(alive) > 1:
        nxt = []
        for top, bottom in zip(alive[::2], alive[1::2], strict=True):
            merged = {name: 0.0 for name in (*top, *bottom)}
            for x, px in top.items():
                for y, py in bottom.items():
                    edge = _knockout_edge(sport, x, y)
                    merged[x] += px * py * edge
                    merged[y] += px * py * (1 - edge)
            nxt.append(merged)
        alive = nxt
    return alive[0]


def price_futures(catalog: dict[str, Any], sport: str, title: str) -> Event:
    seeds = bracket_seeds(catalog, sport)
    chances = bracket_chances(sport, seeds)
    field = sorted(seeds, key=lambda name: -chances[name])
    odds = _book({name: chances[name] for name in field}, FIELD_VIG)
    return {
        "sport": sport,
        "sportLabel": catalog["sports"][sport]["label"],
        "eventType": "futures",
        "home": field[0],
        "away": field[1],
        "field": field,
        "seeds": seeds,
        "outrightOdds": odds,
        "homeOdds": odds[field[0]],
        "awayOdds": odds[field[1]],
        "props": [],
        "label": title,
    }


def _simulate_bracket(catalog: dict[str, Any], event: Event) -> None:
    alive = event.get("seeds") or bracket_seeds(catalog, event["sport"])
    rounds = []
    while len(alive) > 1:
        ties = []
        for home, away in zip(alive[::2], alive[1::2], strict=True):
            game: Event = {"sport": event["sport"], "home": home, "away": away}
            _simulate_game(catalog, game, neutral=True)
            winner = game["winner"] or (home if SECURE_RANDOM.random() < 0.5 else away)
            ties.append({"home": home, "away": away, "homeScore": game["homeScore"], "awayScore": game["awayScore"], "winner": winner})
        rounds.append(ties)
        alive = [t["winner"] for t in ties]
    event.update(rounds=rounds, winner=alive[0])


# ── Golf: Sunday's final round ──────────────────────────────────────────────


def _golf_hole(profile: dict[str, Any], rating: float) -> list[tuple[int, float]]:
    form = (rating - 1500) / 50
    holes = [(strokes, max(0.001, base + tilt * form)) for strokes, base, tilt in profile["outcomes"].values()]
    return [*holes, (0, 1 - sum(p for _, p in holes))]


def golf_chances(catalog: dict[str, Any], field: list[str], starts: dict[str, int]) -> dict[str, float]:
    """Chance each player ends lowest; a tie goes to a playoff between equals."""
    profile = catalog["sports"]["Golf"]["scoringProfile"]
    cards: dict[str, dict[int, float]] = {}
    for name in field:
        card = {starts[name]: 1.0}
        for _ in range(profile["holes"]):
            nxt: dict[int, float] = {}
            for strokes, p in _golf_hole(profile, _person(catalog, "Golf", name)["powerRating"]):
                for total, q in card.items():
                    nxt[total + strokes] = nxt.get(total + strokes, 0.0) + p * q
            card = nxt
        cards[name] = card
    out = {}
    for name in field:
        chance = 0.0
        for score, p in cards[name].items():
            tied = [1.0]  # tied[k]: k rivals on this score and nobody lower
            for rival in field:
                if rival == name:
                    continue
                level = cards[rival].get(score, 0.0)
                worse = sum(q for s, q in cards[rival].items() if s > score)
                tied = [
                    (tied[k] * worse if k < len(tied) else 0.0) + (tied[k - 1] * level if k else 0.0)
                    for k in range(len(tied) + 1)
                ]
            chance += p * sum(q / (k + 1) for k, q in enumerate(tied))
        out[name] = chance
    return out


def price_golf(catalog: dict[str, Any], starts: dict[str, int], title: str) -> Event:
    chances = golf_chances(catalog, list(starts), starts)
    field = sorted(starts, key=lambda name: (starts[name], -chances[name]))
    odds = _book({name: chances[name] for name in field}, FIELD_VIG)
    return {
        "sport": "Golf",
        "sportLabel": catalog["sports"]["Golf"]["label"],
        "eventType": "outright",
        "home": field[0],
        "away": field[1],
        "field": field,
        "starts": {name: starts[name] for name in field},
        "outrightOdds": odds,
        "homeOdds": odds[field[0]],
        "awayOdds": odds[field[1]],
        "props": [],
        "label": title,
    }


def _simulate_golf(catalog: dict[str, Any], event: Event) -> None:
    profile = catalog["sports"]["Golf"]["scoringProfile"]
    cards = {}
    for name in event["field"]:
        holes = _golf_hole(profile, _person(catalog, "Golf", name)["powerRating"])
        cards[name] = [_pick(holes) for _ in range(profile["holes"])]
    totals = {name: event["starts"][name] + sum(card) for name, card in cards.items()}
    best = min(totals.values())
    level = [name for name, total in totals.items() if total == best]
    event.update(cards=cards, totals=totals, playoff=len(level) > 1, winner=level[SECURE_RANDOM.randint(0, len(level) - 1)])


def _pick(options: list[tuple[Any, float]]) -> Any:
    roll = SECURE_RANDOM.random()
    for value, p in options:
        roll -= p
        if roll < 0:
            return value
    return options[-1][0]


# ── Tennis: best of three sets ──────────────────────────────────────────────


def _holds(catalog: dict[str, Any], home: str, away: str) -> tuple[float, float]:
    profile = catalog["sports"]["Tennis"]["scoringProfile"]
    h, a = _person(catalog, "Tennis", home), _person(catalog, "Tennis", away)
    tilt = profile["ratingScale"] * (h["powerRating"] - a["powerRating"])
    base = profile["hold"][h["tour"]]
    return base + tilt, base - tilt


def _game_winner_chance(holds: tuple[float, float], games: tuple[int, int], first: int) -> float:
    """Chance the home player takes the next game of a set."""
    if games == (6, 6):
        return 0.5 + (holds[0] - holds[1])
    server = (first + sum(games)) % 2
    return holds[0] if server == 0 else 1 - holds[1]


def _set_over(h: int, a: int) -> bool:
    return max(h, a) >= 6 and abs(h - a) >= 2 or max(h, a) == 7


@lru_cache(maxsize=256)
def _set_results(holds: tuple[float, float], first: int) -> dict[tuple[int, int], float]:
    live = {(0, 0): 1.0}
    done: dict[tuple[int, int], float] = {}
    while live:
        nxt: dict[tuple[int, int], float] = {}
        for (h, a), p in live.items():
            up = _game_winner_chance(holds, (h, a), first)
            for state, q in (((h + 1, a), p * up), ((h, a + 1), p * (1 - up))):
                bucket = done if _set_over(*state) else nxt
                bucket[state] = bucket.get(state, 0.0) + q
        live = nxt
    return done


@lru_cache(maxsize=256)
def match_model(holds: tuple[float, float]) -> dict[tuple[int, int, int, int, bool], float]:
    """(home sets, away sets, home games, away games, any 6-0) with its chance. Home serves first."""
    live = {(0, 0, 0, 0, False, 0): 1.0}
    done: dict[tuple[int, int, int, int, bool], float] = {}
    while live:
        nxt: dict[tuple[int, int, int, int, bool, int], float] = {}
        for (hs, as_, hg, ag, bagel, first), p in live.items():
            for (h, a), q in _set_results(holds, first).items():
                sets = (hs + (h > a), as_ + (a > h))
                state = (*sets, hg + h, ag + a, bagel or min(h, a) == 0)
                if 2 in sets:
                    done[state] = done.get(state, 0.0) + p * q
                else:
                    key = (*state, (first + h + a) % 2)
                    nxt[key] = nxt.get(key, 0.0) + p * q
        live = nxt
    return done


def price_match(catalog: dict[str, Any], home: str, away: str) -> Event:
    sport_def = catalog["sports"]["Tennis"]
    model = match_model(_holds(catalog, home, away))

    def chance(test) -> float:
        return sum(p for key, p in model.items() if test(*key))

    win = chance(lambda hs, as_, hg, ag, bagel: hs > as_)
    spread, cover = _best_line(
        [n + 0.5 for n in range(-9, 9)], lambda x: chance(lambda hs, as_, hg, ag, bagel: hg - ag + x > 0),
    )
    total, over = _best_line(
        [n + 0.5 for n in range(14, 36)], lambda x: chance(lambda hs, as_, hg, ag, bagel: hg + ag > x),
    )
    home_odds, away_odds = _two_way(win)
    spread_home, spread_away = _two_way(cover)
    over_odds, under_odds = _two_way(over)
    return {
        "sport": "Tennis",
        "sportLabel": sport_def["label"],
        "eventType": "match",
        "home": home,
        "away": away,
        "homeOdds": home_odds,
        "awayOdds": away_odds,
        "spread": spread,
        "total": total,
        "spreadHomeOdds": spread_home,
        "spreadAwayOdds": spread_away,
        "totalOverOdds": over_odds,
        "totalUnderOdds": under_odds,
        "props": [
            _yes_no("deciding-set", "deciding", None, "Goes to a third set", chance(lambda hs, as_, hg, ag, bagel: hs + as_ == 3)),
            _yes_no("bagel", "bagel", None, "Any set ends 6-0", chance(lambda hs, as_, hg, ag, bagel: bagel)),
        ],
        "label": f"{_short(_person(catalog, 'Tennis', away))} v {_short(_person(catalog, 'Tennis', home))}",
    }


def _simulate_match(catalog: dict[str, Any], event: Event) -> None:
    holds = _holds(catalog, event["home"], event["away"])
    sets: list[list[int]] = []
    won = [0, 0]
    first = 0
    while max(won) < 2:
        h = a = 0
        while not _set_over(h, a):
            if SECURE_RANDOM.random() < _game_winner_chance(holds, (h, a), first):
                h += 1
            else:
                a += 1
        sets.append([h, a])
        won[0 if h > a else 1] += 1
        first = (first + h + a) % 2
    home_games, away_games = sum(s[0] for s in sets), sum(s[1] for s in sets)
    event.update(
        homeScore=won[0],
        awayScore=won[1],
        winner=event["home"] if won[0] > won[1] else event["away"],
        margin=home_games - away_games,
        totalScore=home_games + away_games,
        periods={"home": [s[0] for s in sets], "away": [s[1] for s in sets]},
        stats={"deciding": len(sets) == 3, "bagel": any(min(s) == 0 for s in sets)},
    )


# ── Fights ──────────────────────────────────────────────────────────────────

# What an exchange can bring, in the order the odds are stacked.
EXCHANGE = ("homeDrop", "awayDrop", "homeSub", "awaySub", "homeLand", "awayLand")
SPLIT_DRAW = 0.35  # level cards: about a third stay drawn, the rest go to a split decision


def exchange_chances(profile: dict[str, Any], home: dict[str, Any], away: dict[str, Any], round_no: int) -> dict[str, float]:
    wear = 0.8 + 0.4 * round_no / profile["rounds"]

    def land(x: dict[str, Any], y: dict[str, Any]) -> float:
        return min(0.45, max(0.08, 0.27 + (x["offence"] - y["defence"]) * 0.005))

    def drop(x: dict[str, Any], y: dict[str, Any]) -> float:
        return profile["drop"] * wear * math.exp((x["power"] - y["chin"]) / 24)

    def sub(x: dict[str, Any], y: dict[str, Any]) -> float:
        rate = profile.get("submission", 0)
        return rate * math.exp((x.get("submission", 0) - y.get("submission", 0)) / 30 - 1) if rate else 0.0

    return {
        "homeDrop": drop(home, away), "awayDrop": drop(away, home),
        "homeSub": sub(home, away), "awaySub": sub(away, home),
        "homeLand": land(home, away), "awayLand": land(away, home),
    }


def _round_card(lead: int, drops: int) -> dict[int, float]:
    """Points the home fighter takes from a finished round; a level one is a coin flip."""
    if lead == 0:
        return {1: 0.5, -1: 0.5}
    side = 1 if lead > 0 else -1
    return {side * (2 if drops * side > 0 else 1): 1.0}


def round_model(profile: dict[str, Any], home: dict[str, Any], away: dict[str, Any], round_no: int) -> dict[str, Any]:
    """Chance of each stoppage and each scorecard for one round."""
    chances = exchange_chances(profile, home, away, round_no)
    quiet = 1 - sum(chances.values())
    stop = profile["stop"]
    live = {(0, 0): 1.0}
    ends = {"homeKO": 0.0, "awayKO": 0.0, "homeSub": 0.0, "awaySub": 0.0}
    for _ in range(profile["exchanges"]):
        nxt: dict[tuple[int, int], float] = {}
        for (lead, drops), p in live.items():
            for side, key in ((1, "home"), (-1, "away")):
                dropped = p * chances[f"{key}Drop"]
                ends[f"{key}KO"] += dropped * stop
                ends[f"{key}Sub"] += p * chances[f"{key}Sub"]
                for state, q in (
                    ((lead + 4 * side, max(-3, min(3, drops + side))), dropped * (1 - stop)),
                    ((lead + side, drops), p * chances[f"{key}Land"]),
                ):
                    nxt[state] = nxt.get(state, 0.0) + q
            nxt[lead, drops] = nxt.get((lead, drops), 0.0) + p * quiet
        live = nxt
    cards: dict[int, float] = {}
    for (lead, drops), p in live.items():
        for points, q in _round_card(lead, drops).items():
            cards[points] = cards.get(points, 0.0) + p * q
    return {"ends": ends, "cards": cards}


def bout_model(profile: dict[str, Any], home: dict[str, Any], away: dict[str, Any]) -> dict[str, Any]:
    """Chances of every winner, method and round for a fight."""
    margins = {0: 1.0}
    methods = {"homeKO": 0.0, "awayKO": 0.0, "homeSub": 0.0, "awaySub": 0.0, "homeDecision": 0.0, "awayDecision": 0.0, "draw": 0.0}
    rounds: dict[str, float] = {}
    for round_no in range(1, profile["rounds"] + 1):
        model = round_model(profile, home, away, round_no)
        going = sum(margins.values())
        for key, p in model["ends"].items():
            methods[key] += going * p
        for side in ("home", "away"):
            rounds[f"{side}-{round_no}"] = going * (model["ends"][f"{side}KO"] + model["ends"][f"{side}Sub"])
        nxt: dict[int, float] = {}
        for margin, p in margins.items():
            for points, q in model["cards"].items():
                nxt[margin + points] = nxt.get(margin + points, 0.0) + p * q
        margins = nxt
    level = margins.get(0, 0.0)
    methods["draw"] = level * SPLIT_DRAW
    methods["homeDecision"] = sum(p for m, p in margins.items() if m > 0) + level * (1 - SPLIT_DRAW) / 2
    methods["awayDecision"] = sum(p for m, p in margins.items() if m < 0) + level * (1 - SPLIT_DRAW) / 2
    return {
        "home": methods["homeKO"] + methods["homeSub"] + methods["homeDecision"],
        "away": methods["awayKO"] + methods["awaySub"] + methods["awayDecision"],
        "draw": methods["draw"],
        "methods": methods,
        "rounds": rounds,
        "distance": sum(margins.values()),
    }


def price_bout(
    profile: dict[str, Any], home: dict[str, Any], away: dict[str, Any], sport: str, sport_label: str,
) -> Event:
    model = bout_model(profile, home, away)
    methods = {k: p for k, p in model["methods"].items() if profile.get("submission") or not k.endswith("Sub")}

    def lasts(line: float) -> float:
        return 1 - sum(p for key, p in model["rounds"].items() if int(key.split("-")[1]) <= line)

    total, over = _best_line([n + 0.5 for n in range(1, profile["rounds"])], lasts)
    over_odds, under_odds = _two_way(over)
    return {
        "sport": sport,
        "sportLabel": sport_label,
        "eventType": "fight",
        "rounds": profile["rounds"],
        "home": home["name"],
        "away": away["name"],
        "homeOdds": american_odds(model["home"] * LINE_VIG),
        "awayOdds": american_odds(model["away"] * LINE_VIG),
        "drawOdds": american_odds(model["draw"] * LINE_VIG),
        "total": total,
        "totalOverOdds": over_odds,
        "totalUnderOdds": under_odds,
        "methodOdds": _book(methods, METHOD_VIG),
        "roundOdds": _book(model["rounds"], ROUND_VIG),
        "props": [_yes_no("distance", "distance", None, "Goes the distance", model["distance"])],
        "label": f"{_short(home)} v {_short(away)}",
    }


def fight_card(night: dict[str, Any], cursor: int) -> list[Event]:
    """The bouts on one Events Center card, priced and ready to bet."""
    index = cursor % len(night["cards"])
    people = {f["name"]: f for f in night["fighters"]}
    bouts = []
    for i, bout in enumerate(night["cards"][index]["bouts"]):
        profile = {**night["scoringProfile"], "rounds": bout["rounds"]}
        event = price_bout(profile, people[bout["home"]], people[bout["away"]], "Boxing", "Boxing")
        bouts.append(event_from_scenario({**event, "scenarioId": f"fight-{index + 1}-{i + 1}", "title": bout["title"]}, i))
    return bouts


def _fight_setup(catalog: dict[str, Any], event: Event) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    if event["sport"] == "Boxing":
        night = load_fight_night()
        people = {f["name"]: f for f in night["fighters"]}
        profile = {**night["scoringProfile"], "rounds": event["rounds"]}
        return profile, people[event["home"]], people[event["away"]]
    profile = {**catalog["sports"][event["sport"]]["scoringProfile"], "rounds": event["rounds"]}
    return profile, _person(catalog, event["sport"], event["home"]), _person(catalog, event["sport"], event["away"])


def _simulate_fight(catalog: dict[str, Any], event: Event) -> None:
    profile, home, away = _fight_setup(catalog, event)
    margin, log, end = 0, [], None
    for round_no in range(1, profile["rounds"] + 1):
        chances = list(exchange_chances(profile, home, away, round_no).items())
        chances.append(("quiet", 1 - sum(p for _, p in chances)))
        lead = drops = 0
        for _ in range(profile["exchanges"]):
            what = _pick(chances)
            side = 1 if what.startswith("home") else -1
            if what.endswith("Sub"):
                end = (what, round_no)
            elif what.endswith("Drop"):
                log.append(f"{event['home'] if side > 0 else event['away']} scores a knockdown in round {round_no}")
                if SECURE_RANDOM.random() < profile["stop"]:
                    end = (what.replace("Drop", "KO"), round_no)
                lead, drops = lead + 4 * side, max(-3, min(3, drops + side))
            elif what.endswith("Land"):
                lead += side
            if end:
                break
        if end:
            break
        margin += _pick(list(_round_card(lead, drops).items()))
    if end:
        method, last = end
        split = False
    else:
        last = profile["rounds"]
        split = margin == 0
        if split:
            method = _pick([("draw", SPLIT_DRAW), ("homeDecision", (1 - SPLIT_DRAW) / 2), ("awayDecision", (1 - SPLIT_DRAW) / 2)])
        else:
            method = "homeDecision" if margin > 0 else "awayDecision"
    side = None if method == "draw" else "home" if method.startswith("home") else "away"
    event.update(
        homeScore=int(side == "home"),
        awayScore=int(side == "away"),
        winner=event[side] if side else None,
        method=method,
        splitDecision=split and side is not None,
        roundKey=f"{side}-{last}" if end else "distance",
        totalScore=last if end else profile["rounds"] + 1,
        lastRound=last,
        log=log,
        stats={"distance": end is None},
    )


def grade_bet(event: Event, bet_type: str, pick: str, prop_id: str | None = None) -> str:
    """"win", "lose" or "push" for one selection on a finished event."""
    if event.get("void"):
        return "push"
    if bet_type in ("outright", "futures"):
        return "win" if event.get("winner") == pick else "lose"
    if bet_type == "prop":
        outcome = (event.get("propOutcomes") or {}).get(prop_id)
        return "push" if outcome is None else "win" if outcome == (pick == "yes") else "lose"
    if bet_type in ("method", "round"):
        return "win" if event["method" if bet_type == "method" else "roundKey"] == pick else "lose"
    home, away = event["homeScore"], event["awayScore"]
    if bet_type == "moneyline":
        if home == away and "drawOdds" not in event:
            return "push"
        winner = "draw" if home == away else event["home"] if home > away else event["away"]
        return "win" if winner == pick else "lose"
    if bet_type == "spread":
        gap = event.get("margin", home - away) + event["spread"]
        gap = gap if pick == event["home"] else -gap
    else:
        gap = event.get("totalScore", home + away) - event["total"]
        gap = gap if pick == "over" else -gap
    return "win" if gap > 0 else "push" if gap == 0 else "lose"


METHOD_LABELS = {
    "homeKO": "{home} by knockout", "awayKO": "{away} by knockout",
    "homeSub": "{home} by submission", "awaySub": "{away} by submission",
    "homeDecision": "{home} on the cards", "awayDecision": "{away} on the cards", "draw": "Draw",
}


def pick_label(event: Event, bet_type: str, pick: str) -> str:
    """A method or round pick as a person would say it."""
    if bet_type == "method":
        return METHOD_LABELS[pick].format(home=event["home"], away=event["away"])
    if bet_type == "round":
        side, round_no = pick.split("-")
        return f"{event[side]} in round {round_no}"
    return pick


# ── Any event ───────────────────────────────────────────────────────────────


def generate_event(catalog: dict[str, Any], sport_key: str) -> Event:
    """A priced event between random opponents, for when no stored slate is at hand."""
    sport_def = catalog["sports"][sport_key]
    kind = sport_def["scoringProfile"]["type"]
    pool = _participants(sport_def)[:]
    SECURE_RANDOM.shuffle(pool)
    if kind == "golf":
        event = price_golf(catalog, {p["name"]: SECURE_RANDOM.randint(-12, -6) for p in pool}, "Sunday at the tour stop")
    elif kind == "bout":
        event = price_bout(sport_def["scoringProfile"], pool[0], pool[1], sport_key, sport_def["label"])
    elif kind == "tennis":
        rival = next(p for p in pool[1:] if p["tour"] == pool[0]["tour"])
        event = price_match(catalog, pool[0]["name"], rival["name"])
    else:
        event = price_game(catalog, sport_key, pool[0]["name"], pool[1]["name"])
    return event_from_scenario({**event, "scenarioId": f"{sport_key.lower()}-live"}, SECURE_RANDOM.randint(0, 99))


def generate_board(catalog: dict[str, Any], count: int | None = None) -> list[Event]:
    """Mixed slate: every sport comes up before any repeats."""
    board_size = count or catalog.get("boardSize", 12)
    keys: list[str] = []
    while len(keys) < board_size:
        batch = get_sport_keys(catalog)
        SECURE_RANDOM.shuffle(batch)
        keys.extend(batch)
    return [generate_event(catalog, key) for key in keys[:board_size]]


def _prop_result(prop: dict[str, Any], stats: dict[str, Any]) -> bool | None:
    value = stats.get(prop.get("stat"))
    if value is None:
        return None
    if prop["stat"] == "both":
        return value >= prop["line"]
    return bool(value) if isinstance(value, bool) else value > prop["line"]


def simulate_event_outcome(catalog: dict[str, Any], event: Event) -> Event:
    """Play an event once. One the model cannot play is void, and every bet on it is returned."""
    sport_def = catalog["sports"].get(event["sport"])
    kind = event.get("eventType")
    names = {p["name"] for p in _participants(sport_def)} if sport_def else set()
    known = event["sport"] == "Boxing" or (event.get("home") in names and event.get("away") in names)
    if not known:
        event["void"] = True
    elif kind == "futures":
        _simulate_bracket(catalog, event)
    elif kind == "outright":
        _simulate_golf(catalog, event)
    elif kind == "match":
        _simulate_match(catalog, event)
    elif kind == "fight":
        _simulate_fight(catalog, event)
    else:
        _simulate_game(catalog, event)
    results = ((prop["id"], _prop_result(prop, event.get("stats") or {})) for prop in event.get("props") or [])
    event["propOutcomes"] = {key: value for key, value in results if value is not None}
    event["status"] = "final"
    event["settled"] = True
    return event
