"""Trading Floor: one price model, and the futures and options quoted from it.

Every underlying follows geometric Brownian motion with its stated annual
volatility and the shared interest rate as drift. Contract quotes, positions
and settlement all read those prices. Mirrors docs/js/marketSymbols.js and
docs/js/tradingDesk.js.
"""
from __future__ import annotations

import json
import math
from collections.abc import Callable
from functools import cache
from pathlib import Path
from typing import Any

from blackjack.rng import SECURE_RANDOM

_DATA = Path(__file__).resolve().parent / "data"
_EPS = 1e-9

Contract = dict[str, Any]
Position = dict[str, Any]


@cache
def load_market_symbols() -> dict[str, Any]:
    """Underlyings: opening price, volatility, contract size, and past closes."""
    return json.loads((_DATA / "market_symbols.json").read_text(encoding="utf-8"))


@cache
def load_listing_rules() -> dict[str, Any]:
    return json.loads((_DATA / "trading_catalog.json").read_text(encoding="utf-8"))


def normal_draw(random: Callable[[], float] = SECURE_RANDOM.random) -> float:
    """Standard normal draw (Box-Muller) from a uniform source."""
    return math.sqrt(-2 * math.log(1 - random())) * math.cos(2 * math.pi * random())


class Market:
    """Live prices of every underlying, moved one five-minute tick at a time."""

    def __init__(self, symbol_db: dict[str, Any] | None = None, rules: dict[str, Any] | None = None) -> None:
        self.rules = rules or load_listing_rules()
        self.tick = 0
        self.quotes: dict[str, dict[str, Any]] = {}
        for row in (symbol_db or load_market_symbols())["symbols"]:
            spot = float(row["baseSpot"])
            opened = spot / (1 + float(row.get("perf1dPct") or 0) / 100)
            self.quotes[row["symbol"]] = {**row, "spot": spot, "open": opened, "anchor": spot}

    def quote(self, symbol: str) -> dict[str, Any]:
        if symbol not in self.quotes:
            raise ValueError(f"No underlying quote for {symbol}")
        return self.quotes[symbol]

    @property
    def day(self) -> int:
        return self.tick // self.rules["ticksPerDay"]

    @property
    def ticks_to_close(self) -> int:
        return self.rules["ticksPerDay"] - self.tick % self.rules["ticksPerDay"]

    def clock(self) -> str:
        minutes = 570 + (self.tick % self.rules["ticksPerDay"]) * 5
        hour = minutes // 60
        return f"day {self.day + 1}, {(hour + 11) % 12 + 1}:{minutes % 60:02d} {'AM' if hour < 12 else 'PM'}"

    def years(self, ticks: int) -> float:
        return max(0, ticks) / (self.rules["ticksPerDay"] * self.rules["daysPerYear"])

    def step(self, random: Callable[[], float] = SECURE_RANDOM.random) -> None:
        new_day = self.tick > 0 and self.tick % self.rules["ticksPerDay"] == 0
        dt = self.years(1)
        for q in self.quotes.values():
            if new_day:
                q["open"] = q["anchor"] = q["spot"]
            vol = q["annualVol"]
            q["spot"] *= math.exp((self.rules["annualRate"] - vol**2 / 2) * dt + vol * math.sqrt(dt) * normal_draw(random))
        self.tick += 1

    def day_change(self, symbol: str) -> float:
        q = self.quote(symbol)
        return (q["spot"] / q["open"] - 1) * 100


def norm_cdf(x: float) -> float:
    return math.erfc(-x / math.sqrt(2)) / 2


def black_scholes(
    instrument: str, spot: float, strike: float, vol: float, rate: float, years: float, days_per_year: int = 252
) -> dict[str, float]:
    """Value and sensitivities of one unit: delta per $1, theta per trading day."""
    sign = 1 if instrument == "call" else -1
    if years <= 0:
        value = max(0.0, sign * (spot - strike))
        in_money = 1.0 if value > 0 else 0.0
        return {"value": value, "delta": sign * in_money, "gamma": 0.0, "theta": 0.0, "chanceItm": in_money}
    width = vol * math.sqrt(years)
    d1 = (math.log(spot / strike) + (rate + vol**2 / 2) * years) / width
    d2 = d1 - width
    pv = strike * math.exp(-rate * years)
    density = math.exp(-d1 * d1 / 2) / math.sqrt(2 * math.pi)
    decay = -(spot * density * vol) / (2 * math.sqrt(years)) - sign * rate * pv * norm_cdf(sign * d2)
    return {
        "value": max(0.0, sign * (spot * norm_cdf(sign * d1) - pv * norm_cdf(sign * d2))),
        "delta": sign * norm_cdf(sign * d1),
        "gamma": density / (spot * width),
        "theta": decay / days_per_year,
        "chanceItm": norm_cdf(sign * d2),
    }


def nice_strike(price: float) -> float:
    """Round a strike to the sort of number an exchange would list."""
    step = 5 * 10.0 ** (math.floor(math.log10(price)) - 3)
    return float(f"{math.floor(price / step + 0.5) * step:.6g}")


def expiry_tick(market: Market, days: int) -> int:
    """Tick at which a listing `days` out expires: the close of that trading day."""
    late = days == 1 and market.ticks_to_close < market.rules["options"]["minTicks"]
    return (market.day + days + int(late)) * market.rules["ticksPerDay"]


def _contract(market: Market, symbol: str, **fields: Any) -> Contract:
    q = market.quote(symbol)
    return {
        "symbol": symbol, "underlying": q["name"], "assetClass": q["assetClass"],
        "multiplier": q["multiplier"], "unit": q["unit"], "strike": None, **fields,
    }


def future_contract(market: Market, symbol: str, side: int = 1) -> Contract:
    rules = market.rules["futures"]
    expiry = expiry_tick(market, rules["days"])
    return _contract(
        market, symbol, contractId=f"{symbol}-F{'L' if side > 0 else 'S'}-{expiry}", instrument="future", side=side,
        expiryTick=expiry, marginRate=rules["marginRate"][market.quote(symbol)["assetClass"]],
    )


def option_chain(market: Market, symbol: str, instrument: str, days: int) -> list[Contract]:
    """The strikes listed for one expiry, set each morning around the opening price."""
    rules = market.rules["options"]
    q = market.quote(symbol)
    spacing = rules["strikeSpacing"] * q["annualVol"] * math.sqrt(days / market.rules["daysPerYear"])
    expiry = expiry_tick(market, days)
    strikes = dict.fromkeys(nice_strike(q["anchor"] * math.exp(k * spacing)) for k in rules["strikeSteps"])
    return [
        _contract(
            market, symbol, contractId=f"{symbol}-{'C' if instrument == 'call' else 'P'}{strike:g}-{expiry}",
            instrument=instrument, side=1, strike=strike, expiryTick=expiry,
        )
        for strike in strikes
    ]


def list_contracts(market: Market, asset_class: str = "all", instrument: str = "all") -> list[Contract]:
    """Everything on offer right now, longest-dated last."""
    out: list[Contract] = []
    for symbol, q in market.quotes.items():
        if asset_class not in ("all", q["assetClass"]):
            continue
        if instrument in ("all", "future"):
            out += [future_contract(market, symbol, 1), future_contract(market, symbol, -1)]
        for kind in ("call", "put"):
            if instrument in ("all", kind):
                for days in market.rules["options"]["days"]:
                    out += [c for c in option_chain(market, symbol, kind, days) if quote_contract(market, c)["ask"]]
    return out


def load_catalog() -> dict[str, Any]:
    """The listing rules with the contracts they put on the board at the opening bell."""
    return {**load_listing_rules(), "contracts": list_contracts(Market())}


def underlyings_from_catalog(market: Market | None = None, *, asset_class: str = "all") -> list[dict[str, Any]]:
    """Live quotes of the underlyings, by asset class and symbol."""
    market = market or Market()
    rows = [
        {
            "symbol": symbol, "underlying": q["name"], "assetClass": q["assetClass"], "sector": q["sector"], "spot": q["spot"],
            "perf1dPct": market.day_change(symbol), "perf1wPct": float(q.get("perf1wPct") or 0),
        }
        for symbol, q in market.quotes.items()
        if asset_class in ("all", q["assetClass"])
    ]
    return sorted(rows, key=lambda q: (q["assetClass"], q["symbol"]))


def underlying_spot(contract: Contract, market: Market) -> float:
    return float(market.quote(contract["symbol"])["spot"])


def quote_contract(market: Market, contract: Contract) -> dict[str, Any]:
    """Fair value, what you pay and what you are paid. `ask` is None when nobody sells it."""
    q = market.quote(contract["symbol"])
    rules = market.rules
    left = max(0, contract["expiryTick"] - market.tick)
    years = market.years(left)
    if contract["instrument"] == "future":
        mid = q["spot"] * math.exp(rules["annualRate"] * years)
        half = rules["futures"]["halfSpread"][contract["assetClass"]]
        return {"mid": mid, "bid": mid * (1 - half), "ask": mid * (1 + half), "delta": 1.0, "gamma": 0.0, "theta": 0.0, "ticksLeft": left, "spot": q["spot"]}
    greeks = black_scholes(contract["instrument"], q["spot"], contract["strike"], q["annualVol"], rules["annualRate"], years, rules["daysPerYear"])
    mid = greeks.pop("value")
    half = rules["options"]["halfSpread"]
    ask = mid * (1 + half)
    offered = left > 0 and ask >= q["spot"] * rules["options"]["minAsk"]
    return {"mid": mid, "bid": mid * (1 - half), "ask": ask if offered else None, **greeks, "ticksLeft": left, "spot": q["spot"]}


def entry_price(contract: Contract, quote: dict[str, Any]) -> float | None:
    """Shorts sell at the bid, everyone else pays the ask."""
    return quote["bid"] if contract["side"] < 0 else quote["ask"]


def entry_cost_chips(contract: Contract, price: float, qty: int = 1) -> int:
    """Chips to open: the margin on a future, the whole premium of an option."""
    if isinstance(qty, bool) or not isinstance(qty, int) or qty < 1:
        raise ValueError("Quantity must be a positive integer.")
    notional = price * contract["multiplier"] * qty
    if contract["instrument"] == "future":
        return max(25, math.floor(notional * contract["marginRate"] + _EPS))
    return max(1, math.ceil(notional - _EPS))


def contracts_for(contract: Contract, price: float | None, stake: int) -> int:
    """The most contracts a stake buys."""
    if not price:
        return 0
    each = price * contract["multiplier"] * (contract["marginRate"] if contract["instrument"] == "future" else 1)
    qty = math.floor(stake / each + _EPS)
    while qty > 0 and entry_cost_chips(contract, price, qty) > stake:
        qty -= 1
    return qty


def liquidation_price(position: Position, rules: dict[str, Any]) -> float:
    contract = position["contract"]
    lost = position["cost"] * (1 - rules["futures"]["maintenance"])
    return position["entryPrice"] - contract["side"] * lost / (contract["multiplier"] * position["qty"])


def position_value(position: Position, price: float) -> int:
    """Chips a position returns when priced at `price` per unit. Never below zero."""
    contract = position["contract"]
    units = contract["multiplier"] * position["qty"]
    if contract["instrument"] == "future":
        move = (price - position["entryPrice"]) * contract["side"]
        return max(0, position["cost"] + math.trunc(move * units + math.copysign(_EPS, move) * (move != 0)))
    return math.floor(max(0.0, price) * units + _EPS)


def expiry_price(contract: Contract, spot: float) -> float:
    """What a contract is worth per unit at expiry."""
    if contract["instrument"] == "future":
        return spot
    return max(0.0, spot - contract["strike"] if contract["instrument"] == "call" else contract["strike"] - spot)


def settle_position(position: Position, exit_spot: float) -> dict[str, Any]:
    """Settle a position at expiry against the underlying."""
    payout = position_value(position, expiry_price(position["contract"], exit_spot))
    return {"payout": payout, "pnl": payout - position["cost"], "exitSpot": exit_spot, "reason": "expired"}


def contract_label(contract: Contract) -> str:
    if contract["instrument"] == "future":
        return f"{contract['symbol']} future, {'long' if contract['side'] > 0 else 'short'}"
    return f"{contract['symbol']} {contract['strike']:,g} {contract['instrument']}"


class TradingDesk:
    """Open positions on one market."""

    def __init__(self, market: Market | None = None) -> None:
        self.market = market or Market()
        self.positions: list[Position] = []

    def open_position(self, contract: Contract, qty: int = 1) -> Position:
        quote = quote_contract(self.market, contract)
        price = entry_price(contract, quote)
        if not price:
            raise ValueError("That contract has no offer.")
        position = {
            "contract": dict(contract), "qty": qty, "entryPrice": price, "entrySpot": quote["spot"],
            "cost": entry_cost_chips(contract, price, qty), "openedTick": self.market.tick,
        }
        self.positions.append(position)
        return position

    def mark(self, position: Position) -> dict[str, Any]:
        """What a position would return if closed this moment."""
        contract = position["contract"]
        quote = quote_contract(self.market, contract)
        if quote["ticksLeft"] == 0:
            price = expiry_price(contract, quote["spot"])
        else:
            price = quote["ask"] if contract["side"] < 0 else quote["bid"]
        payout = position_value(position, price)
        return {**quote, "price": price, "payout": payout, "pnl": payout - position["cost"]}

    def _drop(self, position: Position) -> None:
        self.positions = [p for p in self.positions if p is not position]

    def close(self, position: Position, reason: str = "closed") -> dict[str, Any]:
        mark = self.mark(position)
        self._drop(position)
        return {"position": position, "payout": mark["payout"], "pnl": mark["pnl"], "exitSpot": mark["spot"], "reason": reason}

    def step(self, random: Callable[[], float] = SECURE_RANDOM.random) -> list[dict[str, Any]]:
        """Let one tick pass. Returns whatever expired or was liquidated."""
        self.market.step(random)
        done = []
        for position in list(self.positions):
            contract = position["contract"]
            if self.market.tick >= contract["expiryTick"]:
                self._drop(position)
                done.append({"position": position, **settle_position(position, underlying_spot(contract, self.market))})
            elif contract["instrument"] == "future" and (
                self.mark(position)["payout"] <= position["cost"] * self.market.rules["futures"]["maintenance"]
            ):
                done.append(self.close(position, "liquidated"))
        return done
