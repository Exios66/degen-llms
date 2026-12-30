"""The Trading Floor's price model, contracts and positions, and their browser twins."""

from __future__ import annotations

import json
import math
import random
import shutil
import subprocess
from pathlib import Path

import pytest

from mandalay_bay import lottery
from mandalay_bay.trading_desk import (
    Market,
    TradingDesk,
    black_scholes,
    contracts_for,
    entry_cost_chips,
    entry_price,
    future_contract,
    liquidation_price,
    list_contracts,
    load_market_symbols,
    option_chain,
    quote_contract,
)

ROOT = Path(__file__).resolve().parents[1]


def small_market(symbol: str = "BTC") -> Market:
    return Market({"symbols": [s for s in load_market_symbols()["symbols"] if s["symbol"] == symbol]})


def test_prices_move_with_their_stated_volatility_and_drift() -> None:
    rng = random.Random(5)
    market = small_market("TSLA")
    ticks = 40_000
    logs = []
    for _ in range(ticks):
        before = market.quote("TSLA")["spot"]
        market.step(rng.random)
        logs.append(math.log(market.quote("TSLA")["spot"] / before))
    per_year = market.rules["ticksPerDay"] * market.rules["daysPerYear"]
    mean = sum(logs) / ticks
    vol = math.sqrt(sum((x - mean) ** 2 for x in logs) / ticks * per_year)
    assert vol == pytest.approx(market.quote("TSLA")["annualVol"], rel=0.02)
    drift = market.rules["annualRate"] - market.quote("TSLA")["annualVol"] ** 2 / 2
    assert mean * per_year == pytest.approx(drift, abs=4 * vol / math.sqrt(ticks / per_year))


def test_black_scholes_against_the_textbook_example() -> None:
    """Hull: S 42, K 40, r 10%, vol 20%, six months. Call 4.76, put 0.81."""
    assert black_scholes("call", 42, 40, 0.2, 0.1, 0.5)["value"] == pytest.approx(4.7594, abs=1e-4)
    assert black_scholes("put", 42, 40, 0.2, 0.1, 0.5)["value"] == pytest.approx(0.8086, abs=1e-4)


@pytest.mark.parametrize("instrument", ["call", "put"])
def test_greeks_are_the_slopes_of_the_price(instrument: str) -> None:
    def value(spot: float = 100.0, years: float = 0.1) -> float:
        return black_scholes(instrument, spot, 103, 0.4, 0.04, years)["value"]

    greeks = black_scholes(instrument, 100, 103, 0.4, 0.04, 0.1)
    h = 1e-3
    assert greeks["delta"] == pytest.approx((value(100 + h) - value(100 - h)) / (2 * h), abs=1e-6)
    assert greeks["gamma"] == pytest.approx((value(100 + h) - 2 * value() + value(100 - h)) / h**2, abs=1e-4)
    assert greeks["theta"] * 252 == pytest.approx(-(value(years=0.1 + 1e-6) - value(years=0.1 - 1e-6)) / 2e-6, abs=1e-3)


def test_every_listed_option_can_win_and_costs_the_spread() -> None:
    market = Market()
    options = [c for c in list_contracts(market) if c["instrument"] != "future"]
    assert len(options) > 1000
    for contract in options:
        q = market.quote(contract["symbol"])
        quote = quote_contract(market, contract)
        sign = 1 if contract["instrument"] == "call" else -1
        break_even = contract["strike"] + sign * quote["ask"]
        width = q["annualVol"] * math.sqrt(market.years(quote["ticksLeft"]))
        # Break-even sits within reach of the move the contract has time for.
        assert break_even > 0 and sign * math.log(break_even / q["spot"]) < 3.3 * width
        assert quote["bid"] < quote["mid"] < quote["ask"]


def test_closing_at_an_unchanged_price_always_loses() -> None:
    desk = TradingDesk()
    for contract in list_contracts(desk.market):
        price = entry_price(contract, quote_contract(desk.market, contract))
        qty = contracts_for(contract, price, 5000)
        assert qty > 0 and entry_cost_chips(contract, price, qty) <= 5000
        assert entry_cost_chips(contract, price, qty + 1) >= 5000
        position = desk.open_position(contract, qty)
        assert desk.close(position)["pnl"] < 0
    assert desk.positions == []


@pytest.mark.parametrize("side", [1, -1])
def test_futures_are_liquidated_before_they_owe_anything(side: int) -> None:
    desk = TradingDesk(small_market())
    position = desk.open_position(future_contract(desk.market, "BTC", side), 50)
    stop = liquidation_price(position, desk.market.rules)
    quote = desk.market.quote("BTC")
    done = []
    while not done:
        # Losses round to the whole chip, so a future can sit one chip past its stop.
        assert (desk.mark(position)["price"] - stop) * side * position["contract"]["multiplier"] * 50 > -1
        quote["spot"] *= 1 - side * 0.002
        done = desk.step(lambda: 0.25)
    assert done[0]["reason"] == "liquidated"
    assert 0 < done[0]["payout"] <= position["cost"] * desk.market.rules["futures"]["maintenance"]


def test_options_expire_on_the_live_price() -> None:
    desk = TradingDesk(small_market("AAPL"))
    call, put = (desk.open_position(option_chain(desk.market, "AAPL", kind, 1)[2], 10) for kind in ("call", "put"))
    done = []
    while not done:
        done = desk.step()
    spot = desk.market.quote("AAPL")["spot"]
    strike = call["contract"]["strike"]
    assert desk.market.tick == desk.market.rules["ticksPerDay"]
    assert [r["payout"] for r in done] == [math.floor(max(0, spot - strike) * 10 + 1e-9), math.floor(max(0, strike - spot) * 10 + 1e-9)]
    assert put["contract"]["strike"] == strike and desk.positions == []


_WEB_DUMP = r"""
import { readFileSync } from "node:fs";
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const load = (rel) => import(new URL(rel, `file://${process.argv[1]}/`).href);
const json = (rel) => JSON.parse(readFileSync(`${process.argv[1]}/${rel}`, "utf8"));
const { Market } = await load("docs/js/marketSymbols.js");
const T = await load("docs/js/tradingDesk.js");
const L = await load("docs/js/lottery.js");
const uniform = () => { let i = 0; return () => { i += 1; return (i * 0.6180339887498949) % 1; }; };
const market = new Market(json("docs/data/market_symbols.json"), json("docs/data/trading_catalog.json"));
const random = uniform();
for (let i = 0; i < 100; i += 1) market.step(random);
const contracts = market.symbols.flatMap(({ symbol }) => [
  T.futureContract(market, symbol, 1), T.futureContract(market, symbol, -1),
  ...["call", "put"].flatMap((kind) => market.rules.options.days.flatMap((days) => T.optionChain(market, symbol, kind, days))),
]);
const quotes = contracts.map((c) => {
  const { mid, bid, ask, delta, gamma, theta, ticksLeft } = T.quoteContract(market, c);
  const price = T.entryPriceOf(c, { bid, ask });
  const qty = T.contractsFor(c, price, 3000);
  return [c.symbol, c.instrument, c.side, c.strike, c.expiryTick, mid, bid, ask, delta, gamma, theta, ticksLeft, qty, qty ? T.entryCostChips(c, price, qty) : 0];
});
const digits = [[1, 2, 3], [1, 1, 2], [1, 1, 1], [1, 2, 3, 4], [1, 1, 2, 3], [1, 1, 2, 2], [1, 1, 1, 2]];
const pays = digits.flatMap((d) => L.PLAYS.map(({ id }) => { const p = L.digitPays(d, id); return [p.straight, p.box]; }));
const mega = [];
for (const id of ["mega", "mega_high", "mega_salon"]) for (let m = 0; m <= 5; m += 1) for (const hit of [false, true]) mega.push(L.megaPrize(id, L.TICKET_TYPES[id].price * 4, m, hit, L.JACKPOT.cap));
process.stdout.write(JSON.stringify({
  quotes, pays, digits, mega, plays: L.PLAYS.map((p) => p.id), scratch: L.SCRATCH_PRIZES, order: L.TICKET_ORDER,
  tickets: Object.fromEntries(Object.values(L.TICKET_TYPES).map((t) => [t.id, [t.name, t.price, t.kind, t.description, t.game ?? null]])),
  jackpot: [L.JACKPOT.pool, L.JACKPOT.start, L.JACKPOT.cap, L.JACKPOT.growMin, L.JACKPOT.growMax, L.JACKPOT.resetOneIn],
}));
"""


@pytest.fixture(scope="module")
def web() -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    proc = subprocess.run(
        [node, "--input-type=module", "-e", _WEB_DUMP, str(ROOT)], capture_output=True, text=True, timeout=60, check=False
    )
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


def test_quotes_match_web(web: dict) -> None:
    """The same hundred random ticks give the same contracts, prices, greeks and costs on both sides."""
    draws = (i * 0.6180339887498949 % 1 for i in range(1, 10**7))
    market = Market()
    for _ in range(100):
        market.step(lambda: next(draws))
    contracts = []
    for symbol in market.quotes:
        contracts += [future_contract(market, symbol, 1), future_contract(market, symbol, -1)]
        for kind in ("call", "put"):
            for days in market.rules["options"]["days"]:
                contracts += option_chain(market, symbol, kind, days)
    assert len(contracts) == len(web["quotes"])
    for contract, (*terms, mid, bid, ask, delta, gamma, theta, left, qty, cost) in zip(contracts, web["quotes"], strict=True):
        assert terms == [contract[k] for k in ("symbol", "instrument", "side", "strike", "expiryTick")]
        quote = quote_contract(market, contract)
        assert (quote["ask"] is None) == (ask is None) and quote["ticksLeft"] == left
        near = [quote[k] for k in ("mid", "bid", "delta", "gamma", "theta")]
        assert near == pytest.approx([mid, bid, delta, gamma, theta], rel=1e-6, abs=1e-9), contract["contractId"]
        price = entry_price(contract, quote)
        assert contracts_for(contract, price, 3000) == qty
        assert not qty or entry_cost_chips(contract, price, qty) == cost


def test_lottery_tables_match_web(web: dict) -> None:
    assert web["order"] == lottery.TICKET_ORDER
    assert web["tickets"] == {t["id"]: [t["name"], t["price"], t["kind"], t["description"], t.get("game")] for t in lottery.TICKET_TYPES.values()}
    assert web["plays"] == list(lottery.PLAYS)
    assert web["pays"] == [list(lottery.digit_pays(d, play)) for d in web["digits"] for play in lottery.PLAYS]
    assert web["scratch"] == {k: [list(r) for r in rows] for k, rows in lottery.SCRATCH_PRIZES.items()}
    assert web["jackpot"] == [
        lottery.JACKPOT_POOL, lottery.JACKPOT_START, lottery.JACKPOT_CAP, *lottery.JACKPOT_GROWTH, lottery.JACKPOT_RESET_ONE_IN,
    ]
    assert web["mega"] == [
        lottery.mega_prize(t, lottery.TICKET_TYPES[t]["price"] * 4, m, hit, lottery.JACKPOT_CAP)
        for t in ("mega", "mega_high", "mega_salon") for m in range(6) for hit in (False, True)
    ]
