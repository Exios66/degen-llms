"""The betting window shared by racing, dressage and show jumping."""
from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

from mandalay_bay.activities.base import Activity
from mandalay_bay.dealers import announce_dealer, pick_quip
from mandalay_bay.pending_refunds import refund_slips
from mandalay_bay.racing_tote import BET_LABELS, PICKS, Market, payoff_text, ticket_return, ticket_wins
from mandalay_bay.session import PlayerSession


@dataclass
class Window:
    """What one event brings to the window."""

    bets: Sequence[str]
    generate: Callable[[], Any]
    market: Callable[[Any], Market]
    simulate: Callable[[Any], Any]
    order: Callable[[Any], list[int]]
    heading: Callable[[Any], str]
    entry_line: Callable[[Any], str]
    entry_name: Callable[[Any], str]
    standing: Callable[[Any, int], str]
    clear: Callable[[Any], set[int]] | None
    pick_tier: Callable[..., Any]
    limits: Callable[..., tuple[int, int]]
    countdown: Callable[..., None]
    words: dict[str, str]


def _slip_text(slip: dict) -> str:
    return f"#{'-'.join(map(str, slip['picks']))} {slip['bet_type']}"


def _print_card(ui, window: Window, card, market: Market) -> None:
    ui.print(f"\n{window.heading(card)}")
    singles = [b for b in window.bets if PICKS[b] == 1]
    for entry in card.entries:
        prices = "  ".join(f"{b.capitalize()} {payoff_text(market.price(b, [entry.number]))}" for b in singles)
        ui.print(f"  #{entry.number} {window.entry_line(entry)}")
        ui.dim(f"      {prices}")
    ui.dim("  Prices are what $2 returns, stake included.")


def _write_ticket(activity: Activity, session: PlayerSession, ui, window: Window, card, market: Market, limits: tuple[int, int]) -> dict | None:
    """Pick runners, a bet and an amount, and pay for it."""
    entries = list(card.entries)
    pick = ui.menu_choice([f"#{e.number} {window.entry_name(e)}" for e in entries], title=window.words["pick"])
    if pick == 0:
        return None
    bet_choice = ui.menu_choice([BET_LABELS[b] for b in window.bets], title="Bet type:")
    if bet_choice == 0:
        return None
    bet_type = window.bets[bet_choice - 1]
    picks = [entries[pick - 1].number]
    while len(picks) < PICKS[bet_type]:
        rest = [e for e in entries if e.number not in picks]
        title = "And with:" if bet_type == "quinella" else f"And {['second', 'third'][len(picks) - 1]}:"
        pick = ui.menu_choice([f"#{e.number} {window.entry_name(e)}" for e in rest], title=title)
        if pick == 0:
            return None
        picks.append(rest[pick - 1].number)
    per2 = market.price(bet_type, picks)
    ui.dim(f"  $2 returns {payoff_text(per2)}.")
    low, high = limits
    amount = ui.prompt_int(f"Wager ({low}-{high})", low, high, default=low)
    slip = {"picks": picks, "bet_type": bet_type, "per2": per2, "amount": amount}
    if not session.wallet.debit(amount, activity.info.id, _slip_text(slip)):
        ui.error("Insufficient chips.")
        return None
    return slip


def _settle(activity: Activity, session: PlayerSession, window: Window, card, pending: list[dict]) -> list[tuple[dict, bool, int]]:
    order = window.order(card)
    clear = window.clear(card) if window.clear else set()
    settled = []
    for slip in pending:
        won = slip["picks"][0] in clear if slip["bet_type"] == "clear" else ticket_wins(slip["bet_type"], slip["picks"], order)
        payout = ticket_return(slip["amount"], slip["per2"]) if won else 0
        if won:
            session.wallet.credit(payout, activity.info.id, _slip_text(slip))
        settled.append((slip, won, payout - slip["amount"]))
    return settled


def run_window(activity: Activity, session: PlayerSession, ui, window: Window) -> None:
    info, words = activity.info, window.words
    session.record_visit(info.id)
    ui.banner(f"{info.floor} — {info.name}")
    ui.chip_line(session.wallet.balance)
    dealer = announce_dealer(session, ui, "horse_racing")

    if not activity.can_enter(session):
        ui.error(f"Minimum wager is {info.min_bet} chips.")
        ui.pause()
        return
    tier = window.pick_tier(session, ui, title="Choose stake tier:")
    if tier is None:
        return
    ui.dim(tier.description)

    card = window.generate()
    market = window.market(card)
    pending: list[dict] = []
    session_net = 0
    events = 0
    try:
        while True:
            ui.chip_line(session.wallet.balance)
            _print_card(ui, window, card, market)
            if pending:
                ui.print("\nOpen tickets:")
                for slip in pending:
                    ui.print(f"  {slip['amount']:,} on {_slip_text(slip)}")
            choice = ui.menu_choice(["Place a wager", words["run"], words["next"]], title=words["title"])
            if choice == 0:
                break
            if choice == 1:
                if session.wallet.balance < info.min_bet:
                    ui.error("Insufficient chips.")
                    continue
                limits = window.limits(tier, session.wallet.balance, activity_min=info.min_bet)
                slip = _write_ticket(activity, session, ui, window, card, market, limits)
                if slip:
                    pending.append(slip)
                    ui.success(f"Ticket placed: {slip['amount']:,} chips on {_slip_text(slip)}.")
            elif choice == 2:
                if not pending:
                    ui.error("No open tickets.")
                    continue
                card.results = window.simulate(card)
                # Settle every ticket before the interruptible countdown and
                # standings, so an interrupt can never refund a decided result.
                settled = _settle(activity, session, window, card, pending)
                pending = []
                events += 1
                session_net += sum(delta for _, _, delta in settled)

                ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "deal")}"')
                window.countdown(ui, words["off"], ticks=3)
                ui.print(f"\n{words['order']}:")
                for position, number in enumerate(window.order(card), 1):
                    ui.print(f"  {position}. #{number} {window.standing(card, number)}")
                for slip, won, delta in settled:
                    if won:
                        ui.success(f"  WIN {_slip_text(slip)}: +{delta:,}")
                    else:
                        ui.dim(f"  LOSE {_slip_text(slip)}: {delta:,}")
                ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "win" if any(won for _, won, _ in settled) else "lose")}"')
                card = window.generate()
                market = window.market(card)
            elif choice == 3:
                if pending:
                    ui.error(f"Settle open tickets before changing the {words['card']}.")
                    continue
                card = window.generate()
                market = window.market(card)
                ui.print(words["posted"])
    finally:
        if pending:
            returned = refund_slips(session, info.id, pending, reason=words["refund"])
            ui.dim(f"Returned {returned:,} chips from unsettled tickets.")
        # Interrupts land here too: settled events still count toward stats.
        session.record_result(info.id, session_net, bets=events)

    ui.print(f"\n{words['session']} session: {session_net:+,} over {events} {words['unit']}(s)")
    ui.pause()
