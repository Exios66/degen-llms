"""Slot machines. Mirrors docs/js/slots.js; the catalog is exported from there."""

from __future__ import annotations

import json
import math
from collections.abc import Callable
from dataclasses import dataclass, replace
from functools import cache
from pathlib import Path

from blackjack.rng import SECURE_RANDOM
from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.arcade_state import consume_arcade_slot_voucher
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import (
    StakeTier,
    effective_slot_stakes,
    format_stake_range,
    jackpot_qualifying_bet,
    pick_stake_tier,
    tier_uses_salon_limits,
)
from mandalay_bay.terminal_fx import animate_reel_tease, spin_pause


@dataclass(frozen=True, slots=True)
class Symbol:
    name: str
    display: str
    weight: int
    code: str | None = None


@dataclass(frozen=True, slots=True)
class SlotMachine:
    id: str
    name: str
    min_bet: int
    max_bet: int
    symbols: tuple[Symbol, ...]
    paytable: dict[str, int]
    blank_stops: dict[str, int]
    feature: dict | None = None
    tagline: str = ""
    progressive: bool = False
    progressive_pool_id: str | None = None
    jackpot_requires_max_bet: bool = False
    progressive_contribution_rate: float = 0.0
    progressive_seed: int = 100_000
    jackpot_key: str | None = None
    cherry_rules: bool = False
    salon_only: bool = False
    destination_only: bool = False
    destination_id: str | None = None
    home_only: bool = False


_CATALOG_PATH = Path(__file__).resolve().parent.parent / "data" / "slots_catalog.json"

STRIP_DESTINATIONS = {
    "luxor": "Luxor",
    "excalibur": "Excalibur",
    "bellagio": "Bellagio",
    "circa": "Circa",
}


def _machine_from_record(rec: dict) -> SlotMachine:
    symbols = tuple(Symbol(s["name"], s["display"], s["weight"], s.get("code")) for s in rec["symbols"])
    paytable = {k: int(v) for k, v in rec["paytable"].items()}
    pool_id = rec.get("progressivePoolId")
    return SlotMachine(
        id=rec["id"],
        name=rec["name"],
        min_bet=int(rec["minBet"]),
        max_bet=int(rec["maxBet"]),
        symbols=symbols,
        paytable=paytable,
        blank_stops={tier: int(n) for tier, n in rec["blankStops"].items()},
        feature=rec.get("feature"),
        tagline=str(rec.get("tagline") or ""),
        progressive=bool(rec.get("progressive")),
        progressive_pool_id=pool_id if pool_id else None,
        jackpot_requires_max_bet=bool(rec.get("jackpotRequiresMaxBet")),
        progressive_contribution_rate=float(rec.get("progressiveContributionRate") or 0),
        progressive_seed=int(rec.get("progressiveSeed") or 0),
        jackpot_key=rec.get("jackpotKey"),
        cherry_rules=bool(rec.get("cherryRules")),
        salon_only=bool(rec.get("salonOnly")),
        destination_only=bool(rec.get("destinationOnly")),
        destination_id=rec.get("destinationId"),
        home_only=bool(rec.get("homeOnly")),
    )


def _load_catalog() -> tuple[dict[str, SlotMachine], list[str]]:
    raw = json.loads(_CATALOG_PATH.read_text(encoding="utf-8"))
    machines = {rec["id"]: _machine_from_record(rec) for rec in raw}
    order = [rec["id"] for rec in raw]
    return machines, order


MACHINES, MACHINE_ORDER = _load_catalog()


def machines_for_catalog(catalog: str, *, tier_id: str | None = None) -> list[str]:
    """Filter machine ids: main_floor | salon | destination:<id> | all."""
    if catalog == "all":
        return list(MACHINE_ORDER)
    if catalog == "salon":
        return [mid for mid in MACHINE_ORDER if MACHINES[mid].salon_only]
    if catalog.startswith("destination:"):
        dest = catalog.split(":", 1)[1]
        return [
            mid for mid in MACHINE_ORDER
            if MACHINES[mid].destination_only and MACHINES[mid].destination_id == dest
        ]
    # main floor — exclude salon and destination exclusives
    return [
        mid for mid in MACHINE_ORDER
        if not MACHINES[mid].salon_only and not MACHINES[mid].destination_only
    ]


# Mirrors docs/js/venues.js (HIGH_LIMIT_SALON_CHIP_MIN / SALON_STAKE_TIER_IDS).
HIGH_LIMIT_SALON_CHIP_MIN = 10_000
SALON_STAKE_TIER_IDS = ("high_limit", "401k_contribution", "no_limit")


def salon_catalog_available(session: PlayerSession) -> bool:
    """High Limit Salon velvet rope — same rule as web ``canEnterHighLimitSalon``.

    Needs ``HIGH_LIMIT_SALON_CHIP_MIN`` chips on the floor or the offshore
    High Limit marker perk. The stake tier is not part of the gate; a
    non-salon tier is bumped to High Limit on entry (``salon_stake_tier``).
    """
    if session.wallet.balance >= HIGH_LIMIT_SALON_CHIP_MIN:
        return True
    bank = getattr(session, "bank", None)
    perks = getattr(bank, "resort_perks", None) or {}
    return bool(perks.get("high_limit_marker"))


def salon_stake_tier(tier):
    """Return a salon-qualifying stake tier (web ``enterSalonContext``)."""
    from mandalay_bay.stakes import get_tier

    if tier is not None and tier.id in SALON_STAKE_TIER_IDS:
        return tier
    return get_tier("high_limit")


def get_machine(machine_id: str) -> SlotMachine:
    return MACHINES[machine_id]


_BLANK = "blank"


@cache
def _tiered(machine_id: str, tier_id: str) -> SlotMachine:
    machine = MACHINES[machine_id]
    blank = Symbol(_BLANK, "—", machine.blank_stops[tier_id])
    return replace(machine, symbols=(*machine.symbols, blank))


def machine_for_tier(machine: SlotMachine, tier_id: str) -> SlotMachine:
    """The machine as a stake tier plays it: same symbols, that tier's blank stops."""
    return _tiered(machine.id, tier_id if tier_id in machine.blank_stops else "penny")


def _pool_balance(session: PlayerSession, pool_id: str, seed: int) -> float:
    return session.progressive_pools.get(pool_id, seed)


def progressive_pool(session: PlayerSession, pool_id: str, seed: int) -> int:
    """Chips a jackpot pays today. Pools accrue in fractions and pay whole chips."""
    return math.floor(_pool_balance(session, pool_id, seed))


def _contribute_to_progressive(session: PlayerSession, machine: SlotMachine, bet: int) -> None:
    if not machine.progressive or not machine.progressive_pool_id:
        return
    pool_id = machine.progressive_pool_id
    grown = _pool_balance(session, pool_id, machine.progressive_seed) + bet * machine.progressive_contribution_rate
    session.progressive_pools[pool_id] = round(grown, 6)


def _pick_stop(items, draw: Callable[[int, int], int], weight: Callable[[object], int]):
    """Walk the strip to the stop drawn. ``draw(low, high)`` is inclusive."""
    stop = draw(1, sum(weight(item) for item in items))
    for item in items:
        stop -= weight(item)
        if stop <= 0:
            return item
    raise ValueError("empty strip")


def _spin_reels(machine: SlotMachine, draw: Callable[[int, int], int] = SECURE_RANDOM.randint) -> list[Symbol]:
    return [_pick_stop(machine.symbols, draw, lambda s: s.weight) for _ in range(3)]


def _line_hit(reels: list[Symbol], machine: SlotMachine) -> tuple[str, int, int] | None:
    """The line pay for a stop as (key, multiple, reels that earned it)."""
    names = [r.name for r in reels]
    keys = [("|".join(names), 3)]
    if names[0] == names[1]:
        keys.append((f"{names[0]}|{names[1]}", 2))
    keys.append((names[0], 1))
    return next(((key, machine.paytable[key], n) for key, n in keys if key in machine.paytable), None)


def _is_feature_line(reels: list[Symbol], machine: SlotMachine) -> bool:
    return machine.feature is not None and "|".join(r.name for r in reels) == machine.feature["key"]


def _shuffled(items, draw: Callable[[int, int], int]) -> list:
    out = list(items)
    for i in range(len(out) - 1, 0, -1):
        j = draw(0, i)
        out[i], out[j] = out[j], out[i]
    return out


def _hold_and_spin(feature: dict, draw: Callable[[int, int], int]) -> dict:
    """Coins stick; each new one restores the respins; a full board adds a prize."""

    def coin() -> int:
        return _pick_stop(feature["coins"], draw, lambda c: c["weight"])["pays"]

    empty = feature["cells"] - feature["start"]
    steps = [[coin() for _ in range(feature["start"])]]
    left = feature["respins"]
    while left > 0 and empty > 0:
        landed = sum(draw(1, 100) <= feature["landChance"] for _ in range(empty))
        steps.append([coin() for _ in range(landed)])
        empty -= landed
        left = feature["respins"] if landed else left - 1
    filled = empty == 0
    return {"steps": steps, "filled": filled, "multiple": sum(map(sum, steps)) + (feature["full"] if filled else 0)}


def _roll_feature(machine: SlotMachine, draw: Callable[[int, int], int] = SECURE_RANDOM.randint) -> dict:
    """Play a machine's feature to its end: its story plus ``multiple``, the prize in bets."""
    feature = machine.feature
    kind = feature["kind"]
    if kind == "wheel":
        stop = draw(0, len(feature["segments"]) - 1)
        return {"stop": stop, "multiple": feature["segments"][stop]}
    if kind == "pick":
        opened = [_shuffled(r["prizes"], draw)[: r["picks"]] for r in feature["rounds"]]
        return {"opened": opened, "multiple": sum(map(sum, opened))}
    if kind == "freeGames":
        spins = []
        for _ in range(feature["games"]):
            hit = _line_hit(_spin_reels(machine, draw), machine)
            spins.append(feature["multiplier"] * (hit[1] if hit else 0))
        return {"spins": spins, "multiple": max(feature["atLeast"], sum(spins))}
    return _hold_and_spin(feature, draw)


def _feature_story(machine: SlotMachine, result: dict) -> list[str]:
    """What the feature did, a line at a time."""
    kind = machine.feature["kind"]
    if kind == "wheel":
        return ["The wheel turns... and stops."]
    if kind == "pick":
        return [f"You open: {', '.join(f'{p}x' for p in prizes)}" for prizes in result["opened"]]
    if kind == "freeGames":
        games = len(result["spins"])
        lines = [f"Free game {i} of {games}: {f'{pays}x' if pays else 'nothing'}" for i, pays in enumerate(result["spins"], 1)]
        if sum(result["spins"]) < result["multiple"]:
            lines.append(f"Topped up to the {result['multiple']}x minimum.")
        return lines
    lines = [f"Coins on the board: {', '.join(f'{p}x' for p in result['steps'][0])}"]
    lines += [f"New coin: {', '.join(f'{p}x' for p in landed)}" for landed in result["steps"][1:] if landed]
    if result["filled"]:
        lines.append(f"The board is full: {machine.feature['full']}x more!")
    return lines


def _hold_coin_counts(feature: dict) -> dict[int, float]:
    """Chance of ending Hold and Spin with each number of coins on the board."""
    cells, respins, p = feature["cells"], feature["respins"], feature["landChance"] / 100

    @cache
    def walk(n: int, left: int) -> dict[int, float]:
        if n == cells or left == 0:
            return {n: 1.0}
        out: dict[int, float] = {}
        for k in range(cells - n + 1):
            chance = math.comb(cells - n, k) * p**k * (1 - p) ** (cells - n - k)
            for end, q in walk(n + k, respins if k else left - 1).items():
                out[end] = out.get(end, 0.0) + chance * q
        return out

    return walk(feature["start"], respins)


def _free_games_mean(feature: dict, lines: dict[int, float]) -> float:
    """Average of every run of free games, each topped up to the minimum prize."""
    totals = {0: 1.0}
    for _ in range(feature["games"]):
        grown: dict[int, float] = {}
        for total, p in totals.items():
            for pays, q in lines.items():
                grown[total + pays] = grown.get(total + pays, 0.0) + p * q
        totals = grown
    return sum(p * max(feature["atLeast"], total * feature["multiplier"]) for total, p in totals.items())


def feature_mean(feature: dict, lines: dict[int, float]) -> float:
    """Average prize of a feature in bets, exactly. ``lines`` is the chance of each line pay in one spin."""
    kind = feature["kind"]
    if kind == "wheel":
        return sum(feature["segments"]) / len(feature["segments"])
    if kind == "pick":
        return sum(r["picks"] * sum(r["prizes"]) / len(r["prizes"]) for r in feature["rounds"])
    if kind == "freeGames":
        return _free_games_mean(feature, lines)
    coins = feature["coins"]
    coin_mean = sum(c["pays"] * c["weight"] for c in coins) / sum(c["weight"] for c in coins)
    return sum(
        p * (n * coin_mean + (feature["full"] if n == feature["cells"] else 0))
        for n, p in _hold_coin_counts(feature).items()
    )


@dataclass(frozen=True)
class StripSheet:
    """What one spin of a machine does at a tier, over every stop of its reels."""

    lines: dict[int, float]
    feature_chance: float
    jackpot_chance: float


@cache
def _strip_sheet(machine_id: str, tier_id: str) -> StripSheet:
    machine = _tiered(machine_id, tier_id)
    symbols = machine.symbols
    stops = sum(s.weight for s in symbols) ** 3
    lines: dict[int, float] = {}
    feature = jackpot = 0.0
    for left in symbols:
        for mid in symbols:
            for right in symbols:
                reels = [left, mid, right]
                probability = left.weight * mid.weight * right.weight / stops
                win, _ = _payout(reels, 1, machine)
                lines[win] = lines.get(win, 0.0) + probability
                if _is_feature_line(reels, machine):
                    feature += probability
                if "|".join(r.name for r in reels) == machine.jackpot_key:
                    jackpot += probability
    return StripSheet(lines, feature, jackpot)


def estimate_base_game_rtp(machine: SlotMachine, tier_id: str = "penny") -> tuple[float, float]:
    """Exact return and hit frequency at a tier, features included, progressives excluded."""
    sheet = _strip_sheet(machine.id, tier_id)
    rtp = sum(pays * p for pays, p in sheet.lines.items())
    if machine.feature:
        rtp += sheet.feature_chance * feature_mean(machine.feature, sheet.lines)
    return rtp, 1 - sheet.lines[0] + sheet.feature_chance


def estimate_total_rtp(machine: SlotMachine, tier: StakeTier) -> float:
    """Exact return at the qualifying bet: base game, seed jackpot and pool contribution."""
    rtp, _ = estimate_base_game_rtp(machine, tier.id)
    if not machine.progressive:
        return rtp
    bet = jackpot_qualifying_bet(machine.min_bet, machine.max_bet, tier)
    line = machine.paytable.get(machine.jackpot_key, 0)
    prize_over_line = max(0.0, machine.progressive_seed / bet - line)
    return rtp + _strip_sheet(machine.id, tier.id).jackpot_chance * prize_over_line + machine.progressive_contribution_rate


_ASCII_SYMBOLS = {
    "bell", "cherry", "lemon", "diamond", "buffalo", "gold", "sunset", "eagle",
    "ghost", "mummy", "yeti", "moon", "skull", "bat", "witch", "slipper",
    "emerald", "tin", "lion", "scarecrow", "guardian", "shield", "sword", "gem",
    "coin", "tiger", "dragon", "pearl", "fan", "lantern", "wheel", "crown",
    "star", "megabuck", "obelisk", "scarab", "ankh", "sphinx", "pyramid", "eye",
    "castle", "lance", "helmet", "banner", "fountain", "glass", "orchid", "bloom",
    "marble", "stadium", "neon", "chip", "flash", "vamp", "dice", "vault", "whale",
    "champagne", "boat", "lotus", "cobra", "sun", "flame", "table", "chalice",
    "grail", "cross", "lake", "spark", "glassflower", "vase", "butterfly",
    "fontana", "fang", "ball", "ticket", "drop", "obsidian", "spin", "freecoin",
    "cauldron", "balloon", "envelope", "trumpet",
}


def _display_symbol(sym: Symbol, use_unicode: bool) -> str:
    if use_unicode:
        return sym.display
    if sym.name == _BLANK:
        return "---"
    return (sym.code or sym.name[:3]).upper() if sym.name in _ASCII_SYMBOLS else sym.display


def _hit_text(reels: list[Symbol], pays: int, count: int) -> str:
    names = [r.name for r in reels[:count]]
    text = ", ".join(names).capitalize()
    where = " on the first reel" if count == 1 else " combo" if len(set(names)) > 1 else ""
    return f"{text}{where}: {pays:,}x"


def _payout(
    reels: list[Symbol],
    bet: int,
    machine: SlotMachine,
    *,
    jackpot_amount: int | None = None,
    feature: dict | None = None,
) -> tuple[int, str]:
    """What a stop pays. A jackpot pays the pool or the line, whichever is larger."""
    if feature is not None:
        return bet * feature["multiple"], f"{machine.feature['name']}: {feature['multiple']:,}x"
    hit = _line_hit(reels, machine)
    line_win = bet * hit[1] if hit else 0
    if jackpot_amount is not None:
        win = max(jackpot_amount, line_win)
        return win, f"PROGRESSIVE JACKPOT: {win:,} chips"
    return (line_win, _hit_text(reels, hit[1], hit[2])) if hit else (0, "No win")


def _try_jackpot(
    session: PlayerSession,
    machine: SlotMachine,
    reels: list[Symbol],
    bet: int,
    qualifying_bet: int,
) -> int | None:
    """Pay out and reseed the pool when the jackpot line lands on a qualifying bet."""
    if not machine.progressive or not machine.jackpot_key or not machine.progressive_pool_id:
        return None
    keys = [r.name for r in reels]
    if "|".join(keys) != machine.jackpot_key:
        return None
    if machine.jackpot_requires_max_bet and bet < qualifying_bet:
        return None
    pool_id = machine.progressive_pool_id
    amount = progressive_pool(session, pool_id, machine.progressive_seed)
    session.progressive_pools[pool_id] = machine.progressive_seed
    return amount


def format_paytable(machine: SlotMachine, *, qualifying_bet: int | None = None) -> str:
    lines = []
    if machine.jackpot_key:
        need = f"bet {qualifying_bet:,} or more" if qualifying_bet else "qualifying bet"
        lines.append(f"  {machine.jackpot_key.split('|')[0]} x3  PROGRESSIVE JACKPOT ({need})")
    if machine.feature:
        lines.append(f"  {machine.feature['key'].split('|')[0]} x3  {machine.feature['name']}")
    for key, pays in sorted(machine.paytable.items(), key=lambda item: -item[1]):
        parts = key.split("|")
        if len(parts) == 1:
            label = f"{key} (1st reel)"
        else:
            label = f"{parts[0]} x{len(parts)}" if len(set(parts)) == 1 else " / ".join(parts)
        if key == machine.jackpot_key:
            label += ", smaller bets"
        lines.append(f"  {label}  {pays:,}x bet")
    return "\n".join(lines)


class SlotsActivity(Activity):
    info = ActivityInfo(
        id="slots",
        name="Mandalay Bay Slots",
        floor="Slot Machines",
        description="37 three-reel and video cabinets, from penny slots to linked progressives.",
        min_bet=1,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        ui.banner(f"{self.info.floor} — {self.info.name}")
        ui.chip_line(session.wallet.balance)

        if not self.can_enter(session):
            ui.error(f"Minimum spin is {self.info.min_bet} chip.")
            ui.pause()
            return

        tier = pick_stake_tier(session, ui, title="Choose stake tier:")
        if tier is None:
            return
        ui.dim(tier.description)

        catalog_choice = self._pick_catalog(session, ui)
        if catalog_choice is None:
            return
        if catalog_choice == "salon":
            salon_tier = salon_stake_tier(tier)
            if salon_tier.id != tier.id:
                ui.dim(f"Velvet rope: stake tier set to {salon_tier.name} for the salon.")
                tier = salon_tier

        machine_ids = machines_for_catalog(catalog_choice, tier_id=tier.id)
        if not machine_ids:
            ui.error("No machines in that catalog.")
            ui.pause()
            return

        menu_labels = []
        for mid in machine_ids:
            m = MACHINES[mid]
            stakes = effective_slot_stakes(m.min_bet, m.max_bet, tier, session.wallet.balance)
            range_label = format_stake_range(
                stakes[0],
                stakes[1],
                no_cap=tier_uses_salon_limits(tier) and tier.max_bet is None,
            )
            prog = ""
            if m.progressive and m.progressive_pool_id:
                pool = progressive_pool(session, m.progressive_pool_id, m.progressive_seed)
                prog = f" [Jackpot: {pool:,}]"
            menu_labels.append(f"{m.name} ({range_label}){prog}")

        choice = ui.menu_choice(menu_labels, title="Pick a machine:")
        if choice == 0:
            return

        machine = MACHINES[machine_ids[choice - 1]]
        min_bet, max_bet = effective_slot_stakes(
            machine.min_bet, machine.max_bet, tier, session.wallet.balance
        )

        if session.wallet.balance < min_bet:
            ui.error(f"{machine.name} takes at least {min_bet:,} chips a spin at {tier.name}.")
            ui.pause()
            return

        reels_in_play = machine_for_tier(machine, tier.id)
        qualifying_bet = jackpot_qualifying_bet(machine.min_bet, machine.max_bet, tier)
        ui.print(f"\n{machine.name} ({tier.name})")
        if machine.tagline:
            ui.dim(machine.tagline)
        rtp, hit_frequency = estimate_total_rtp(machine, tier), estimate_base_game_rtp(machine, tier.id)[1]
        ui.dim(f"Returns {rtp:.1%} over the long run and pays on {hit_frequency:.1%} of spins.")
        if machine.progressive and machine.progressive_pool_id:
            pool = progressive_pool(session, machine.progressive_pool_id, machine.progressive_seed)
            ui.print(f"Current progressive jackpot: {pool:,} chips")
            if machine.jackpot_requires_max_bet:
                ui.dim(f"Bet {qualifying_bet:,} chips or more to play for the jackpot.")
        ui.print("\nPaytable:")
        ui.print(format_paytable(machine, qualifying_bet=qualifying_bet))
        ui.print("")

        session_net = 0
        spins = 0
        last_bet = min_bet
        while True:
            ui.chip_line(session.wallet.balance)
            if machine.progressive and machine.progressive_pool_id:
                pool = progressive_pool(session, machine.progressive_pool_id, machine.progressive_seed)
                ui.dim(f"Jackpot: {pool:,} chips")
            default_bet = last_bet if min_bet <= last_bet <= max_bet else min_bet
            bet = ui.prompt_int(
                f"Spin amount ({min_bet}-{max_bet}, 0 to leave)",
                0,
                max_bet,
                default=default_bet,
            )
            if bet == 0:
                break
            if bet < min_bet:
                ui.error(f"Minimum spin is {min_bet}.")
                continue
            last_bet = bet
            used_voucher = consume_arcade_slot_voucher(session)
            if used_voucher:
                bet = machine.min_bet
                ui.dim(f"Free spin at {bet:,} chips, the machine's minimum. It does not play for the jackpot.")
            elif not session.wallet.debit(bet, self.info.id, f"{machine.name} spin ${bet}"):
                ui.error("Insufficient chips.")
                continue

            if not used_voucher:
                _contribute_to_progressive(session, machine, bet)
            reels = _spin_reels(reels_in_play)
            jackpot_amount = None if used_voucher else _try_jackpot(session, machine, reels, bet, qualifying_bet)
            feature = _roll_feature(reels_in_play) if _is_feature_line(reels, reels_in_play) else None
            win, reason = _payout(reels, bet, reels_in_play, jackpot_amount=jackpot_amount, feature=feature)
            spins += 1
            # Settle the spin before the reveal animation so an interruption
            # cannot leave a paid spin without its result.
            if win > 0:
                session.wallet.credit(win, self.info.id, reason)
                session_net += win if used_voucher else win - bet
            elif not used_voucher:
                session_net -= bet

            spin_pause(0.15)
            reel_displays = [_display_symbol(r, session.use_unicode) for r in reels]
            symbol_pool = [_display_symbol(s, session.use_unicode) for s in reels_in_play.symbols]
            animate_reel_tease(ui, symbol_pool, " | ".join(reel_displays))
            if feature:
                ui.success(f"{machine.feature['name']}!")
                for line in _feature_story(reels_in_play, feature):
                    ui.print(line)
            if win > bet or (win and used_voucher):
                ui.success(f"{reason}. You win {win:,} chips.")
            elif win:
                ui.dim(f"{reason}. Your bet comes back.")
            else:
                ui.dim("No win this spin.")

            if not ui.prompt_yes_no("Spin again?", default=True):
                break

        session.record_result(self.info.id, session_net, bets=spins)
        ui.print(f"\nSlots session: {'+' if session_net >= 0 else ''}{session_net:,} chips over {spins} spin(s)")
        ui.pause()

    def _pick_catalog(self, session: PlayerSession, ui) -> str | None:
        options = ["Main floor"]
        keys = ["main_floor"]
        if salon_catalog_available(session):
            options.append("High Limit Salon exclusives")
            keys.append("salon")
        else:
            ui.dim(
                f"High Limit Salon: {HIGH_LIMIT_SALON_CHIP_MIN:,}+ chips on the floor "
                "(or an offshore High Limit marker)."
            )
        options.append("Strip destination exclusives")
        keys.append("destination_menu")
        while True:
            pick = ui.menu_choice(options, title="Slot catalog:")
            if pick == 0:
                return None
            key = keys[pick - 1]
            if key != "destination_menu":
                return key
            dest_labels = [STRIP_DESTINATIONS[d] for d in STRIP_DESTINATIONS]
            dest_pick = ui.menu_choice(dest_labels, title="Away casino:")
            if dest_pick == 0:
                # Back from the away-casino list returns to the catalog picker.
                continue
            dest_id = list(STRIP_DESTINATIONS.keys())[dest_pick - 1]
            return f"destination:{dest_id}"
