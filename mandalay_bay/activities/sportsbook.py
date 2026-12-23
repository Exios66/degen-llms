from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.prediction_markets import (
    MARKET_CATEGORIES,
    PredictionMarketsState,
    category_label,
    filter_markets,
    prediction_payout,
    refresh_market_prices,
    sell_value,
)
from mandalay_bay.pending_refunds import refund_slips
from mandalay_bay.rounding import round_half_up
from mandalay_bay.session import PlayerSession
from mandalay_bay.sport_simulator import (
    board_from_scenarios,
    event_from_scenario,
    fight_card,
    futures_rows,
    generate_board,
    grade_bet,
    load_catalog,
    load_fight_night,
    load_sports_scenarios,
    pick_label,
    simulate_event_outcome,
    slate_rows,
)
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier


@dataclass
class BetSlip:
    event: dict[str, Any]
    bet_type: str
    pick: str
    amount: int
    odds: int
    prop_id: str | None = None
    prop_label: str | None = None
    legs: list[BetSlip] = field(default_factory=list)


def combine_american_odds(legs: list[int]) -> int:
    decimal = 1.0
    for odds in legs:
        if odds > 0:
            decimal *= 1 + odds / 100
        else:
            decimal *= 1 + 100 / abs(odds)
    if decimal >= 2:
        return round_half_up((decimal - 1) * 100)
    return round_half_up(-100 / (decimal - 1))


BET_TYPE_LABELS = {
    "moneyline": "Moneyline",
    "spread": "Spread",
    "total": "Total (over or under)",
    "prop": "Game prop",
    "method": "Method of victory",
    "round": "Round betting",
    "outright": "Outright winner",
    "futures": "Season futures",
}


def available_bet_types(event: dict[str, Any]) -> list[str]:
    et = event.get("eventType")
    if et in ("futures", "outright"):
        return [et]
    types = ["moneyline"]
    if event.get("spread") is not None:
        types.append("spread")
    if event.get("total") is not None:
        types.append("total")
    if event.get("props"):
        types.append("prop")
    return types + [t for t in ("method", "round") if event.get(f"{t}Odds")]


def bet_options(event: dict[str, Any], bet_type: str) -> list[dict[str, Any]]:
    """Every selection the board offers on an event for one kind of bet."""
    home, away = event.get("home"), event.get("away")

    def option(pick: str, odds: int, label: str, **extra: Any) -> dict[str, Any]:
        return {"bet_type": bet_type, "pick": pick, "odds": odds, "label": label, **extra}

    if bet_type in ("outright", "futures"):
        return [option(name, event["outrightOdds"][name], name) for name in event["field"]]
    if bet_type == "moneyline":
        draw = [option("draw", event["drawOdds"], "Draw")] if "drawOdds" in event else []
        return [option(away, event["awayOdds"], away), option(home, event["homeOdds"], home), *draw]
    if bet_type == "spread":
        line = event["spread"]
        return [
            option(home, event["spreadHomeOdds"], f"{home} {line:+.1f}"),
            option(away, event["spreadAwayOdds"], f"{away} {-line:+.1f}"),
        ]
    if bet_type == "total":
        unit = " rounds" if event.get("eventType") == "fight" else ""
        return [
            option("over", event["totalOverOdds"], f"Over {event['total']}{unit}"),
            option("under", event["totalUnderOdds"], f"Under {event['total']}{unit}"),
        ]
    if bet_type == "prop":
        return [
            option(side, prop[f"{side}Odds"], f"{prop['label']}: {side}", prop_id=prop["id"], prop_label=prop["label"])
            for prop in event["props"] for side in ("yes", "no")
        ]
    return [option(pick, odds, pick_label(event, bet_type, pick)) for pick, odds in event[f"{bet_type}Odds"].items()]


class SportsbookActivity(Activity):
    info = ActivityInfo(
        id="sportsbook",
        name="Mandalay Sports Book",
        floor="Sports Book",
        description=(
            "Games, matches, golf and fights with spreads, totals, props, parlays and futures, "
            "plus prediction markets."
        ),
        min_bet=10,
    )

    def __init__(self) -> None:
        self._catalog = load_catalog()
        self._scenario_db = load_sports_scenarios()
        self._scenario_cursor = 0
        self._events: list[dict[str, Any]] = []
        self._fight_night = load_fight_night()
        self._fight_cursor = 0
        self._bouts: list[dict[str, Any]] = fight_card(self._fight_night, 0)
        self._pending: list[BetSlip] = []
        self._predictions = PredictionMarketsState()
        self._refresh_board()

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        ui.banner(f"{self.info.floor} — {self.info.name}")
        ui.chip_line(session.wallet.balance)

        if not self.can_enter(session):
            ui.error(f"Minimum wager is {self.info.min_bet} chips.")
            ui.pause()
            return

        tier = pick_stake_tier(session, ui, title="Choose stake tier:")
        if tier is None:
            return
        ui.dim(tier.description)
        wager_min, wager_max = effective_table_stakes(
            tier, session.wallet.balance, activity_min=self.info.min_bet
        )

        session_net = 0
        bets_placed = 0

        try:
            while True:
                self._predictions.sync_markets(self._events)
                choice = ui.menu_choice(
                    [
                        f"Sports board ({len(self._events)} events, {len(self._pending)} ticket(s))",
                        f"Prediction markets ({len(self._predictions.positions)} open)",
                        "Settle all open positions",
                        "Next slate of games",
                        f"Fight night: {self._card_name()}",
                    ],
                    title="Sports Book:",
                )
                if choice == 0:
                    break
                if choice == 1:
                    net, count = self._sports_board_loop(session, ui, wager_min, wager_max)
                    session_net += net
                    bets_placed += count
                elif choice == 2:
                    net, count = self._prediction_markets_loop(session, ui, wager_min, wager_max)
                    session_net += net
                    bets_placed += count
                elif choice == 3:
                    net, _ = self._settle_all(session, ui)
                    session_net += net
                elif choice == 4:
                    self._refresh_board(force=True)
                    self._predictions.next_slate(self._events)
                    ui.success("A new slate is on the board.")
                elif choice == 5:
                    net, count = self._fight_night_loop(session, ui, wager_min, wager_max)
                    session_net += net
                    bets_placed += count

        finally:
            refunded = 0
            if self._pending:
                refunded += refund_slips(
                    session, self.info.id, [{"amount": s.amount} for s in self._pending],
                    reason="Sportsbook leave: open tickets returned",
                )
                self._pending = []
            if self._predictions.positions:
                refunded += refund_slips(
                    session,
                    self.info.id,
                    [{"amount": p["amount"]} for p in self._predictions.positions],
                    reason="Sportsbook leave: prediction stakes returned",
                )
                self._predictions.positions = []
            if refunded:
                ui.dim(f"Returned {refunded:,} chips from unsettled tickets.")

        session.record_result(self.info.id, session_net, bets=bets_placed)
        ui.pause()

    def _refresh_board(self, force: bool = False) -> None:
        if self._events and not force:
            return
        slate = slate_rows(self._scenario_db)
        if slate["scenarios"]:
            games, self._scenario_cursor = board_from_scenarios(slate, self._scenario_cursor)
            self._events = [*games, *(event_from_scenario(row) for row in futures_rows(self._scenario_db))]
        else:
            self._events = generate_board(self._catalog)

    def _card_name(self) -> str:
        cards = self._fight_night["cards"]
        return cards[self._fight_cursor % len(cards)]["name"]

    def _fight_night_loop(self, session: PlayerSession, ui, wager_min: int, wager_max: int) -> tuple[int, int]:
        """Bet the card at the Events Center, ring the bell, bring on the next one."""
        net = count = 0
        while True:
            ui.print(f"\n--- {self._card_name()} at the Events Center ---")
            for i, bout in enumerate(self._bouts, start=1):
                ui.print(self._format_event_line(i, bout))
            choice = ui.menu_choice(["Place a wager", "Ring the bell (settle everything)", "Next fight card"], title="Fight night:")
            if choice == 0:
                return net, count
            if choice == 1:
                count += self._place_wager(session, ui, wager_min, wager_max, self._bouts)
            elif choice == 2:
                net += self._settle_all(session, ui)[0]
            elif choice == 3:
                self._fight_cursor += 1
                self._bouts = fight_card(self._fight_night, self._fight_cursor)

    def _sports_board_loop(
        self,
        session: PlayerSession,
        ui,
        wager_min: int,
        wager_max: int,
    ) -> tuple[int, int]:
        net = 0
        count = 0
        while True:
            ui.print("\n--- Today's Board ---")
            for i, event in enumerate(self._events, start=1):
                ui.print(self._format_event_line(i, event))

            choice = ui.menu_choice(
                ["Place a wager", "Build parlay (2–4 legs)"],
                title="Sports board:",
            )
            if choice == 0:
                break
            if choice == 1:
                placed = self._place_wager(session, ui, wager_min, wager_max)
                if placed:
                    count += 1
            elif choice == 2:
                placed = self._place_parlay(session, ui, wager_min, wager_max)
                if placed:
                    count += 1
        return net, count

    def _prediction_markets_loop(
        self,
        session: PlayerSession,
        ui,
        wager_min: int,
        wager_max: int,
    ) -> tuple[int, int]:
        net = 0
        count = 0
        while True:
            ui.print("\n--- Prediction Markets ---")
            ui.dim("A contract pays 100 if the answer is right. Prices move as you wait; contracts can be sold back early.")
            visible = filter_markets(self._predictions.markets, self._predictions.category_filter)
            if not visible:
                visible = self._predictions.markets
            for i, market in enumerate(visible, start=1):
                ui.print(
                    f"  {i}) [{category_label(market['category'])}] {market['question']}\n"
                    f"     YES {market['yesPrice']}¢ | NO {market['noPrice']}¢ | Vol {market['volume']:,}"
                )

            choice = ui.menu_choice(
                [
                    "Buy YES/NO contract",
                    "Filter category",
                    "Wait for prices to move",
                    "Next page of questions",
                    f"Sell a contract back ({len(self._predictions.positions)} held)",
                ],
                title="Predictions:",
            )
            if choice == 0:
                break
            if choice == 1:
                placed = self._place_prediction(session, ui, wager_min, wager_max, visible)
                if placed:
                    count += 1
            elif choice == 2:
                cat_labels = ["All categories", *[c["label"] for c in MARKET_CATEGORIES]]
                cat_choice = ui.menu_choice(cat_labels, title="Board filter:")
                if cat_choice == 1:
                    self._predictions.category_filter = "all"
                elif cat_choice > 1:
                    self._predictions.category_filter = MARKET_CATEGORIES[cat_choice - 2]["id"]
            elif choice == 3:
                refresh_market_prices(self._predictions.markets)
            elif choice == 4:
                self._predictions.next_slate(self._events)
            elif choice == 5:
                net += self._sell_contract(session, ui)
        return net, count

    def _sell_contract(self, session: PlayerSession, ui) -> int:
        """Close a contract early at the desk's price; the net result in chips."""
        markets = {m["marketId"]: m for m in self._predictions.markets}
        held = [p for p in self._predictions.positions if "chance" in markets.get(p["marketId"], {})]
        if not held:
            ui.error("You hold no contracts.")
            return 0
        values = [sell_value(p, markets[p["marketId"]]) for p in held]
        choice = ui.menu_choice(
            [f"{p['side'].upper()} on {p['question']} cost {p['amount']:,}, sells for {v:,}" for p, v in zip(held, values, strict=True)],
            title="Sell which contract?",
        )
        if choice == 0:
            return 0
        position, value = held[choice - 1], values[choice - 1]
        self._predictions.positions.remove(position)
        session.wallet.credit(value, self.info.id, "Contract sold back")
        ui.success(f"Sold for {value:,} chips.")
        return value - position["amount"]

    def _format_event_line(self, index: int, event: dict[str, Any]) -> str:
        head = f"  {index}) [{event.get('sportLabel') or event['sport']}] {event['label']}"
        types = available_bet_types(event)
        lines = [
            f"     {BET_TYPE_LABELS[t]}: " + " | ".join(f"{o['label']} {self._fmt_odds(o['odds'])}" for o in bet_options(event, t))
            for t in types if t not in ("prop", "method", "round")
        ]
        extra = [BET_TYPE_LABELS[t] for t in types if t in ("prop", "method", "round")]
        if extra:
            lines.append("     Also: " + ", ".join(extra))
        return "\n".join([head, *lines])

    def _place_wager(
        self,
        session: PlayerSession,
        ui,
        wager_min: int,
        wager_max: int,
        events: list[dict[str, Any]] | None = None,
    ) -> bool:
        board = events or self._events
        if not board:
            ui.error("No events on the board.")
            return False
        idx = ui.prompt_int("Event number", 1, len(board), default=1) - 1
        event = board[idx]
        if event.get("settled"):
            ui.error("This event has already settled. Load the next slate.")
            return False
        types = available_bet_types(event)
        bet_choice = ui.menu_choice([BET_TYPE_LABELS[t] for t in types], title="Bet type:")
        if bet_choice == 0:
            return False
        options = bet_options(event, types[bet_choice - 1])
        choice = ui.menu_choice([f"{o['label']} ({self._fmt_odds(o['odds'])})" for o in options], title="Your pick:")
        if choice == 0:
            return False
        bet = options[choice - 1]

        amount = ui.prompt_int(
            f"Wager ({wager_min}-{wager_max})",
            wager_min,
            wager_max,
            default=wager_min,
        )
        if not session.wallet.debit(amount, self.info.id, f"Sports bet: {bet['label']}"):
            ui.error("Insufficient chips.")
            return False

        self._pending.append(BetSlip(
            event=event,
            bet_type=bet["bet_type"],
            pick=bet["pick"],
            amount=amount,
            odds=bet["odds"],
            prop_id=bet.get("prop_id"),
            prop_label=bet.get("prop_label"),
        ))
        ui.print(f"\nTicket placed: {amount:,} chips on {bet['label']} ({self._fmt_odds(bet['odds'])})")
        return True

    def _place_parlay(
        self,
        session: PlayerSession,
        ui,
        wager_min: int,
        wager_max: int,
    ) -> bool:
        games = [e for e in self._events if not e.get("settled")]
        if len(games) < 2:
            ui.error("A parlay needs at least two open events.")
            return False

        n_legs = ui.prompt_int("Number of legs (2–4)", 2, min(4, len(games)), default=2)
        legs: list[BetSlip] = []
        used: set[str] = set()
        for leg_i in range(n_legs):
            available = [e for e in games if e["eventId"] not in used]
            for i, event in enumerate(available, start=1):
                ui.print(f"  {i}) {event['label']}")
            idx = ui.prompt_int(f"Leg {leg_i + 1} event", 1, len(available), default=1) - 1
            event = available[idx]
            used.add(event["eventId"])
            options = [o for t in available_bet_types(event) for o in bet_options(event, t)]
            choice = ui.menu_choice([f"{o['label']} ({self._fmt_odds(o['odds'])})" for o in options], title=f"Leg {leg_i + 1} pick:")
            if choice == 0:
                return False
            bet = options[choice - 1]
            legs.append(BetSlip(
                event=event, bet_type=bet["bet_type"], pick=bet["pick"], amount=0, odds=bet["odds"],
                prop_id=bet.get("prop_id"), prop_label=bet.get("prop_label"),
            ))

        combined = combine_american_odds([leg.odds for leg in legs])
        amount = ui.prompt_int(
            f"Parlay stake ({wager_min}-{wager_max})",
            wager_min,
            wager_max,
            default=wager_min,
        )
        if not session.wallet.debit(amount, self.info.id, f"{len(legs)}-leg parlay"):
            ui.error("Insufficient chips.")
            return False

        slip = BetSlip(
            event=legs[0].event,
            bet_type="parlay",
            pick=f"{len(legs)}-leg",
            amount=amount,
            odds=combined,
            legs=legs,
        )
        self._pending.append(slip)
        ui.print(f"\nParlay placed: {amount:,} chips @ {self._fmt_odds(combined)}")
        return True

    def _place_prediction(
        self,
        session: PlayerSession,
        ui,
        wager_min: int,
        wager_max: int,
        markets: list[dict[str, Any]] | None = None,
    ) -> bool:
        board = markets or self._predictions.markets
        if not board:
            ui.error("No markets on the board.")
            return False
        idx = ui.prompt_int("Market number", 1, len(board), default=1) - 1
        market = board[idx]
        if market.get("resolution") or (market.get("linkedEvent") or {}).get("settled"):
            ui.error("This market is closed. Load the next slate.")
            return False
        side_choice = ui.menu_choice(["YES", "NO"], title="Buy side:")
        if side_choice == 0:
            return False
        side = "yes" if side_choice == 1 else "no"
        price = market["yesPrice"] if side == "yes" else market["noPrice"]

        amount = ui.prompt_int(
            f"Stake ({wager_min}-{wager_max})",
            wager_min,
            wager_max,
            default=wager_min,
        )
        if not session.wallet.debit(amount, self.info.id, f"Prediction {side.upper()} @ {price}¢"):
            ui.error("Insufficient chips.")
            return False

        payout = prediction_payout(amount, price)
        self._predictions.positions.append({
            "marketId": market["marketId"],
            "question": market["question"],
            "side": side,
            "priceCents": price,
            "amount": amount,
            "maxPayout": payout,
        })
        ui.print(f"\nContract placed: {amount:,} chips on {side.upper()} @ {price}¢ (max payout {payout:,})")
        return True

    def _settle_all(self, session: PlayerSession, ui) -> tuple[int, int]:
        if not self._pending and not self._predictions.positions:
            ui.error("No open positions.")
            return 0, 0

        session_net = 0
        count = 0
        simulated: set[str] = set()

        if self._pending:
            ui.banner("FINAL SCORES")
            settled_slips: list[tuple[BetSlip, list[dict[str, Any]], bool, int, str]] = []
            for slip in list(self._pending):
                events_to_sim = [leg.event for leg in slip.legs] if slip.bet_type == "parlay" else [slip.event]
                for event in events_to_sim:
                    eid = event.get("eventId") or id(event)
                    if eid not in simulated and not event.get("settled"):
                        simulate_event_outcome(self._catalog, event)
                        simulated.add(eid)

                # Settle before any score output: an interruption during the
                # reveal must not refund a ticket whose outcome is determined.
                won, payout, reason = self._resolve_slip(slip)
                if won:
                    session.wallet.credit(payout, self.info.id, reason)
                    session_net += payout - slip.amount
                else:
                    session_net -= slip.amount
                self._pending.remove(slip)
                settled_slips.append((slip, events_to_sim, won, payout, reason))
                count += 1

            for slip, events_to_sim, won, payout, reason in settled_slips:
                if slip.bet_type != "parlay":
                    for event in events_to_sim:
                        ui.print(f"\n{event['label']}: {self._score_line(event)}")
                if reason.startswith("Push"):
                    ui.print(f"  PUSH: {reason}")
                elif won:
                    ui.success(f"  WIN: {reason} (+{payout - slip.amount:,} chips)")
                else:
                    ui.error(f"  LOSE: {reason} (-{slip.amount:,} chips)")
            self._pending = []

        if self._predictions.positions:
            ui.banner("PREDICTION MARKET RESULTS")
            held = {position["marketId"] for position in self._predictions.positions}
            for market in self._predictions.markets:
                if market["marketId"] not in held:
                    continue
                event = next((e for e in self._events if e["eventId"] == market.get("linkedEventId")), None) or market.get("linkedEvent")
                if event and not event.get("settled"):
                    simulate_event_outcome(self._catalog, event)
                if event:
                    market["linkedEvent"] = event
            results, _ = self._predictions.settle_all(self._events)
            # Settle every contract before its reveal: an interruption during
            # the result output must not refund a determined stake.
            for result in results:
                position = result["position"]
                if result["won"]:
                    session.wallet.credit(result["payout"], self.info.id, result["reason"])
                    session_net += result["payout"] - position["amount"]
                else:
                    session_net -= position["amount"]
                count += 1
            for result in results:
                position = result["position"]
                resolution = result["resolution"]
                ui.print(f"\n{position['question']}: {resolution.upper()}")
                if (result["market"] or {}).get("blurb"):
                    ui.dim(f"  {result['market']['blurb']}")
                if resolution == "push":
                    ui.print(f"  PUSH: {result['reason']}")
                elif result["won"]:
                    ui.success(f"  WIN: {result['reason']}")
                else:
                    ui.error(f"  LOSE: {result['reason']} (-{position['amount']:,} chips)")

        ui.chip_line(session.wallet.balance)
        return session_net, count

    def _score_line(self, event: dict[str, Any]) -> str:
        if event.get("void"):
            return "called off, all bets returned"
        if event.get("eventType") in ("outright", "futures"):
            return f"{event['winner']} win it all" if event["eventType"] == "futures" else f"{event['winner']} wins"
        if event.get("eventType") == "fight":
            result = pick_label(event, "method", event["method"])
            return result if event["roundKey"] == "distance" else f"{result} in round {event['lastRound']}"
        return f"{event['away']} {event['awayScore']}, {event['home']} {event['homeScore']}"

    def _resolve_slip(self, slip: BetSlip) -> tuple[bool, int, str]:
        if slip.bet_type == "parlay":
            winning_odds = []
            for leg in slip.legs:
                won, _, reason = self._resolve_slip(leg)
                if not won:
                    return False, 0, "Parlay lost, a leg missed"
                if not reason.startswith("Push"):
                    winning_odds.append(leg.odds)
            if not winning_odds:
                return True, slip.amount, "Push, stake returned"
            odds = winning_odds[0] if len(winning_odds) == 1 else combine_american_odds(winning_odds)
            profit = self._profit(slip.amount, odds)
            return True, slip.amount + profit, f"Parlay cashes ({len(winning_odds)} legs)"

        result = grade_bet(slip.event, slip.bet_type, slip.pick, slip.prop_id)
        if result == "push":
            return True, slip.amount, "Push, stake returned"
        pick = self._pick_text(slip)
        if result == "lose":
            return False, 0, f"{pick} missed"
        return True, slip.amount + self._profit(slip.amount, slip.odds), f"{pick} cashes"

    @staticmethod
    def _pick_text(slip: BetSlip) -> str:
        if slip.bet_type == "total":
            return f"{slip.pick.capitalize()} {slip.event['total']}"
        if slip.bet_type == "prop":
            return f"{slip.prop_label}: {slip.pick}"
        if slip.bet_type == "spread":
            line = slip.event["spread"] * (1 if slip.pick == slip.event["home"] else -1)
            return f"{slip.pick} {line:+.1f}"
        return pick_label(slip.event, slip.bet_type, slip.pick)

    @staticmethod
    def _profit(amount: int, american_odds: int) -> int:
        if american_odds > 0:
            return amount * american_odds // 100
        return amount * 100 // abs(american_odds)

    @staticmethod
    def _fmt_odds(odds: int) -> str:
        return f"+{odds}" if odds > 0 else str(odds)
