"""CLI Trading Floor activity."""
from __future__ import annotations

from typing import Any

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.pending_refunds import refund_trading_positions
from mandalay_bay.session import PlayerSession
from mandalay_bay.trading_desk import (
    TradingDesk,
    contract_label,
    contracts_for,
    entry_cost_chips,
    entry_price,
    liquidation_price,
    list_contracts,
    quote_contract,
    underlyings_from_catalog,
)

PAGE_SIZE = 20
ASSET_CLASSES = ["all", "nyse", "commodities", "crypto"]
INSTRUMENTS = ["all", "future", "call", "put"]


class TradingDeskActivity(Activity):
    info = ActivityInfo(
        id="trading_desk",
        name="Mandalay Markets",
        floor="Trading Floor",
        description="Futures and call/put options on NYSE equities, commodities, and crypto contracts.",
        min_bet=25,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        if not self.can_enter(session):
            ui.error(f"Minimum trade is {self.info.min_bet} chips.")
            ui.pause()
            return

        desk = TradingDesk()
        self._net = 0
        self._trades = 0
        asset_class = "all"
        instrument = "all"
        finished = False

        try:
            while True:
                ui.banner("Trading Floor: Mandalay Markets")
                ui.chip_line(session.wallet.balance)
                quotes = underlyings_from_catalog(desk.market, asset_class=asset_class)
                ui.dim(f"Floor clock: {desk.market.clock()}. Showing {asset_class} markets, {instrument} contracts. {len(desk.positions)} open.")
                ui.print("  ".join(f"{q['symbol']} {q['spot']:,.5g} ({q['perf1dPct']:+.2f}%)" for q in quotes[:8]))
                for position in desk.positions:
                    ui.print(self._describe(desk, position))
                choice = ui.menu_choice(
                    [
                        "Buy a contract",
                        "Close a position",
                        "Filter markets",
                        "Filter contracts",
                        "Let the market run",
                        "Underlying quotes",
                    ],
                    title="Trading Floor:",
                )
                if choice == 0:
                    break
                if choice == 1:
                    self._buy(session, ui, desk, asset_class, instrument)
                elif choice == 2:
                    self._close(session, ui, desk)
                elif choice == 3:
                    picked = ui.menu_choice(ASSET_CLASSES, title="Markets:")
                    asset_class = ASSET_CLASSES[picked - 1] if picked else asset_class
                elif choice == 4:
                    picked = ui.menu_choice(INSTRUMENTS, title="Contracts:")
                    instrument = INSTRUMENTS[picked - 1] if picked else instrument
                elif choice == 5:
                    self._run_market(session, ui, desk)
                elif choice == 6:
                    ui.print("\nUnderlying spots, with the change since the open")
                    for q in quotes:
                        ui.print(f"{q['symbol']:6} {q['spot']:>12,.6g}  {q['perf1dPct']:+6.2f}% today  {q['perf1wPct']:+6.2f}% last week  {q['underlying']}")
                    ui.pause()
            finished = True
        finally:
            self._leave(session, ui, desk, finished=finished)

        ui.pause()

    def _describe(self, desk: TradingDesk, position: dict[str, Any]) -> str:
        contract = position["contract"]
        mark = desk.mark(position)
        days = mark["ticksLeft"] / desk.market.rules["ticksPerDay"]
        stop = f", liquidated at {liquidation_price(position, desk.market.rules):,.5g}" if contract["instrument"] == "future" else ""
        return f"{position['qty']} x {contract_label(contract)}: worth {mark['payout']:,} chips ({mark['pnl']:+,}), {days:.1f} days left{stop}"

    def _buy(self, session: PlayerSession, ui, desk: TradingDesk, asset_class: str, instrument: str) -> None:
        market = desk.market
        contracts = list_contracts(market, asset_class, instrument)
        start = 0
        while True:
            page = contracts[start : start + PAGE_SIZE]
            rows = []
            for contract in page:
                price = entry_price(contract, quote_contract(market, contract))
                days = (contract["expiryTick"] - market.tick) / market.rules["ticksPerDay"]
                rows.append(f"{contract_label(contract)}, {days:.1f} days: {entry_cost_chips(contract, price):,} chips each at {price:,.5g}")
            more = start + PAGE_SIZE < len(contracts)
            picked = ui.menu_choice([*rows, *(["More contracts"] if more else [])], title="Buy which contract?")
            if picked == 0:
                return
            if picked <= len(page):
                break
            start += PAGE_SIZE

        contract = page[picked - 1]
        price = entry_price(contract, quote_contract(market, contract))
        most = contracts_for(contract, price, session.wallet.balance)
        least = max(1, contracts_for(contract, price, self.info.min_bet))
        if most < least:
            ui.error(f"The smallest order is {least:,} contracts for {entry_cost_chips(contract, price, least):,} chips.")
            ui.pause()
            return
        qty = ui.prompt_int("Contracts", least, most, default=least)
        cost = entry_cost_chips(contract, price, qty)
        if not session.wallet.debit(cost, self.info.id, f"Open {contract_label(contract)}"):
            ui.error("Not enough chips.")
            ui.pause()
            return
        desk.open_position(contract, qty)
        ui.success(f"Opened {qty:,} x {contract_label(contract)} for {cost:,} chips.")
        ui.pause()

    def _close(self, session: PlayerSession, ui, desk: TradingDesk) -> None:
        if not desk.positions:
            ui.error("No open positions.")
            ui.pause()
            return
        picked = ui.menu_choice([self._describe(desk, p) for p in desk.positions], title="Close which position?")
        if picked:
            self._pay(session, ui, [desk.close(desk.positions[picked - 1])])
            ui.pause()

    def _run_market(self, session: PlayerSession, ui, desk: TradingDesk) -> None:
        market = desk.market
        choices = [("One hour", 12), ("To the closing bell", market.ticks_to_close), ("Five days", 5 * market.rules["ticksPerDay"])]
        picked = ui.menu_choice([label for label, _ in choices], title="Run the market for:")
        if not picked:
            return
        for _ in range(choices[picked - 1][1]):
            self._pay(session, ui, desk.step())
        ui.print(f"The clock now says {market.clock()}.")
        ui.pause()

    def _pay(self, session: PlayerSession, ui, results: list[dict[str, Any]]) -> None:
        """The one place finished positions are paid. Every payout is in the wallet before anything is printed."""
        for result in results:
            if result["payout"] > 0:
                label = contract_label(result["position"]["contract"])
                session.wallet.credit(result["payout"], self.info.id, f"{label} {result['reason']}")
            self._net += result["pnl"]
            self._trades += 1
        for result in results:
            ui.print(
                f"{contract_label(result['position']['contract'])} {result['reason']} at a price of {result['exitSpot']:,.5g}: "
                f"{result['payout']:,} chips back ({result['pnl']:+,})"
            )

    def _leave(self, session: PlayerSession, ui, desk: TradingDesk, *, finished: bool) -> None:
        """Close what is open. After an interrupt, a position the market has not touched yet is refunded."""
        untouched = [] if finished else [p for p in desk.positions if p["openedTick"] == desk.market.tick]
        closed = [desk.close(p) for p in desk.positions if not any(p is u for u in untouched)]
        desk.positions = []
        if untouched:
            refund_trading_positions(session, self.info.id, untouched, reason="Trading interrupted: untouched positions refunded")
        try:
            self._pay(session, ui, closed)
        finally:
            if self._trades:
                session.record_result(self.info.id, self._net, bets=self._trades)
