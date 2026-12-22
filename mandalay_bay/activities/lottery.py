from __future__ import annotations

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.lottery import (
    MEGA_BALL_MAX,
    MEGA_POWERBALL_MAX,
    PLAYS,
    TICKET_ORDER,
    TICKET_TYPES,
    TicketResult,
    current_jackpot,
    is_jackpot,
    parse_pick_input,
    plays_for,
    quick_pick_digits,
    quick_pick_mega,
    resolve_mega,
    resolve_pick3,
    resolve_pick4,
    resolve_scratcher,
    roll_jackpot,
    scaled_ticket_price,
    ticket_kind,
    validate_mega_picks,
)
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import get_tier_payout_boost, pick_stake_tier
from mandalay_bay.terminal_fx import spin_pause

_CARD_NAMES = {11: "J", 12: "Q", 13: "K", 14: "A"}


def scratch_lines(result: TicketResult) -> list[str]:
    """The scratched ticket in words, with amounts in chips."""
    layout = result.layout
    if "cells" in layout:
        amounts = [f"${a * result.price:,}" for a in layout["cells"]]
        return ["  ".join(amounts[i : i + 3]) for i in range(0, 9, 3)]
    if "hands" in layout:
        return [
            f"House {_CARD_NAMES.get(h['house'], h['house'])}, you {_CARD_NAMES.get(h['yours'], h['yours'])}, for ${h['amount'] * result.price:,}"
            for h in layout["hands"]
        ]
    lines = [f"Winning numbers: {', '.join(map(str, layout['winning']))}"]
    lines.append("Yours: " + ", ".join(f"{s['n']} (${s['amount'] * result.price:,})" for s in layout["yours"]))
    if "bonus" in layout:
        lines.append(f"Bonus spot: {layout['bonus']} times")
    return lines


class LotteryActivity(Activity):
    info = ActivityInfo(
        id="lottery",
        name="Mandalay Lottery",
        floor="Lottery Counter",
        description="Pick 3/4, Mega/Powerball jackpot draws, and instant scratchers.",
        min_bet=2,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        ui.banner(f"{self.info.floor}: {self.info.name}")
        ui.chip_line(session.wallet.balance)

        if not self.can_enter(session):
            ui.error(f"Minimum ticket is {self.info.min_bet} chips.")
            ui.pause()
            return

        tier = pick_stake_tier(session, ui, title="Choose stake tier:")
        if tier is None:
            return
        scale = get_tier_payout_boost(tier.id)
        ui.dim(f"{tier.name} tickets cost {scale:g} times the counter price and pay {scale:g} times the prizes.")

        session_net = 0
        tickets = 0

        while True:
            ui.chip_line(session.wallet.balance)
            labels = []
            for tid in TICKET_ORDER:
                meta = TICKET_TYPES[tid]
                price = scaled_ticket_price(int(meta["price"]), tier.id)
                labels.append(
                    f"{meta['name']}, {price:,} chips. {meta['description']}"
                )
            choice = ui.menu_choice(labels, title="Choose a ticket:")
            if choice == 0:
                break
            ticket_id = TICKET_ORDER[choice - 1]
            meta = TICKET_TYPES[ticket_id]
            price = scaled_ticket_price(int(meta["price"]), tier.id)
            kind = ticket_kind(ticket_id)
            if not session.wallet.can_afford(price):
                ui.error("Insufficient chips for that ticket.")
                continue

            result = None
            if kind == "pick":
                digits = int(meta["digits"])
                mode = ui.menu_choice(["Quick pick, played straight", "Choose numbers"], title="Lucky numbers:")
                if mode == 0:
                    continue
                options = {}
                if mode == 1:
                    picks = quick_pick_digits(digits)
                else:
                    raw = ui.prompt(f"Enter {digits} digits (e.g. {'0' * digits}): ")
                    picks = parse_pick_input(raw, digits)
                    if picks is None:
                        ui.error(f"Enter exactly {digits} digits.")
                        continue
                    plays = plays_for(picks)
                    if len(plays) > 1:
                        chosen = ui.menu_choice([PLAYS[p] for p in plays], title="How to play them:")
                        if chosen == 0:
                            continue
                        options["play"] = plays[chosen - 1]
                if not session.wallet.debit(price, self.info.id, str(meta["name"])):
                    ui.error("Insufficient chips.")
                    continue
                result = (
                    resolve_pick3(picks, price, ticket_id=ticket_id, **options)
                    if digits == 3
                    else resolve_pick4(picks, price, ticket_id=ticket_id, **options)
                )
                ui.print(f"Your lucky numbers: {' '.join(map(str, picks))}")
            elif kind == "mega":
                jackpot = current_jackpot(session)
                ui.print(f"Tonight's jackpot on this ticket: ${jackpot * price // TICKET_TYPES['mega']['price']:,}")
                mode = ui.menu_choice(["Quick pick", "Choose numbers"], title="Lucky numbers:")
                if mode == 0:
                    continue
                if mode == 1:
                    balls, mega = quick_pick_mega()
                else:
                    raw = ui.prompt(
                        f"Enter 5 different numbers from 1 to {MEGA_BALL_MAX}, separated by commas: "
                    )
                    try:
                        balls = sorted({int(x.strip()) for x in raw.split(",")})
                    except ValueError:
                        ui.error("Those are not numbers.")
                        continue
                    mega = ui.prompt_int(f"Megaball, 1 to {MEGA_POWERBALL_MAX}", 1, MEGA_POWERBALL_MAX, default=7)
                    err = validate_mega_picks(balls, mega)
                    if err:
                        ui.error(err)
                        continue
                if not session.wallet.debit(price, self.info.id, str(meta["name"])):
                    ui.error("Insufficient chips.")
                    continue
                result = resolve_mega(balls, mega, price, ticket_id=ticket_id, jackpot=jackpot)
                ui.print(
                    f"Your ticket: {' '.join(map(str, balls))} and Megaball {mega}"
                )
            else:
                if not session.wallet.debit(price, self.info.id, str(meta["name"])):
                    ui.error("Insufficient chips.")
                    continue
                result = resolve_scratcher(ticket_id, price=price)

            assert result is not None
            tickets += 1
            session_net -= price
            # Settle before the draw/scratch output: Ctrl+C during the reveal
            # must not void a ticket whose result is already determined.
            if result.win > 0:
                session.wallet.credit(result.win, self.info.id, result.reason)
                session_net += result.win
            if kind == "mega":
                roll_jackpot(session, won=is_jackpot(result))
                for ball in result.draw[:-1]:
                    spin_pause(0.15)
                    ui.print(f"    Ball: {ball}")
                spin_pause(0.2)
                ui.print(f"    Megaball: {result.draw[-1]}")
            elif kind == "pick":
                for digit in result.draw:
                    spin_pause(0.12)
                    ui.print(f"    Ball: {digit}")
            else:
                for line in scratch_lines(result):
                    spin_pause(0.15)
                    ui.print(f"    {line}")
            ui.print(f"\n  {result.reason}")
            if result.win > 0:
                ui.success(f"You win ${result.win:,}")

            if not ui.prompt_yes_no("Buy another ticket?", default=True):
                break

        session.record_result(self.info.id, session_net, bets=tickets)
        ui.print(
            f"\nThis visit: {session_net:+,} chips over {tickets} ticket{'' if tickets == 1 else 's'}."
        )
        ui.pause()
