"""The members' phone in text mode."""

from __future__ import annotations

from mandalay_bay.display import TerminalUI, fmt_chips
from mandalay_bay.hotel import ensure_hotel, find_reservation, get_room_type, reservation_hint
from mandalay_bay.rewards import (
    COMP_CATALOG,
    PHONE_REDEEMABLE_COMPS,
    TIERS,
    ensure_rewards,
    has_unredeemed_comp,
    redeem_phone_comp,
    progress_to_next_tier,
    sync_rewards_from_wallet,
    tier_for_wagered,
)
from mandalay_bay.rewards_offers import list_offers, use_offer
from mandalay_bay.rewards_perks import get_tier_experience, tier_index
from mandalay_bay.session import PlayerSession


def run_rewards_phone(session: PlayerSession, ui: TerminalUI) -> None:
    sync_rewards_from_wallet(session)
    while True:
        rewards = ensure_rewards(session)
        tier = tier_for_wagered(rewards.lifetime_wagered)
        unread = sum(1 for n in rewards.notifications if not n.get("read"))
        ui.banner("Your phone")
        ui.print(f"{tier.label} member {rewards.member_id}")
        ui.dim(f"{fmt_chips(rewards.lifetime_wagered)} played so far")
        if unread:
            ui.print(f"{unread} unread")
        choice = ui.menu_choice(
            [
                "Your card",
                "Your comps",
                "What your status gets you",
                "Your room",
                "Inbox",
                "Today's offers",
            ],
            title="Your phone:",
        )
        if choice == 0:
            return
        if choice == 1:
            _show_member_card(session, ui)
        elif choice == 2:
            _show_comps(session, ui)
        elif choice == 3:
            _show_perks(session, ui)
        elif choice == 4:
            _show_reservation(session, ui)
        elif choice == 5:
            _show_notifications(session, ui)
        elif choice == 6:
            _show_offers(session, ui)


def _show_member_card(session: PlayerSession, ui: TerminalUI) -> None:
    rewards = ensure_rewards(session)
    tier = tier_for_wagered(rewards.lifetime_wagered)
    prog = progress_to_next_tier(rewards)
    ui.banner("Your card")
    ui.print(f"  {session.player_name}, {tier.label}")
    ui.print(f"  Member {rewards.member_id}")
    ui.print(f"  {fmt_chips(rewards.lifetime_wagered)} played so far")
    if prog["next"]:
        ui.dim(f"  {prog['pct']}% of the way to {prog['next'].label}. {fmt_chips(prog['remaining'])} more to play.")
    else:
        ui.dim("  There is nothing above this. We checked.")
    ui.pause()


def _show_perks(session: PlayerSession, ui: TerminalUI) -> None:
    tier = tier_for_wagered(ensure_rewards(session).lifetime_wagered)
    exp = get_tier_experience(tier.id)
    ui.banner(f"What {exp.label} gets you")
    ui.print(f"  {exp.tagline}")
    ui.dim(f"  Dues: {exp.monthly_amortized_cost}")
    for perk in exp.perks:
        ui.print(f"  {perk}")
    if exp.pit_topup_chance:
        ui.print(
            f"  When you leave a table down, a {round(exp.pit_topup_chance * 100)}% chance that the pit boss "
            f"gives back {fmt_chips(exp.pit_topup_min)} to {fmt_chips(exp.pit_topup_max)} of it"
        )
    idx = tier_index(tier.id)
    if idx < len(TIERS) - 1:
        ui.dim(f"  Next is {TIERS[idx + 1].label}.")
    ui.pause()


def _show_comps(session: PlayerSession, ui: TerminalUI) -> None:
    while True:
        rewards = ensure_rewards(session)
        ui.banner("Your comps")
        if not rewards.unlocked_comps:
            ui.dim("Nothing yet. Every status brings one.")
            ui.pause()
            return
        for comp_id in rewards.unlocked_comps:
            meta = COMP_CATALOG.get(comp_id, {})
            title = meta.get("title", comp_id)
            redeemed = comp_id in rewards.redeemed_comps
            status = "used" if redeemed else "ready"
            ui.print(f"  {title} ({status})")
            if meta.get("body"):
                ui.dim(f"    {meta['body']}")
            if not redeemed and comp_id not in PHONE_REDEEMABLE_COMPS:
                ui.dim("    Use it at the front desk.")
        redeemable = [c for c in PHONE_REDEEMABLE_COMPS if has_unredeemed_comp(rewards, c)]
        if not redeemable:
            ui.pause()
            return
        labels = [f"Use {COMP_CATALOG[c]['title']}" for c in redeemable]
        pick = ui.menu_choice(labels, title="Use one:")
        if pick == 0:
            return
        note = redeem_phone_comp(session, redeemable[pick - 1])
        if note:
            ui.success(note)
        else:
            ui.error("That comp is no longer available.")
        ui.pause()


def _show_reservation(session: PlayerSession, ui: TerminalUI) -> None:
    hotel = ensure_hotel(session)
    room = get_room_type(hotel)
    ui.banner("Your room")
    ui.print(f"  {room['label']}")
    ui.dim(f"  Booking {hotel.reservation_code}")
    if hotel.found_reservation:
        ui.dim(f"  {reservation_hint(hotel)}")
        ui.dim("  Go up from the hotel lobby.")
    else:
        ui.print("  We have not found your booking yet.")
        if ui.prompt_yes_no("Look for it now?", default=True):
            result = find_reservation(session)
            ui.print(result.hint)
            if result.clue:
                ui.success(result.clue)
    ui.pause()


def _show_notifications(session: PlayerSession, ui: TerminalUI) -> None:
    rewards = ensure_rewards(session)
    ui.banner("Inbox")
    if not rewards.notifications:
        ui.dim("Nothing here yet.")
    else:
        for note in rewards.notifications[:12]:
            read = note.get("read", False)
            prefix = "  " if read else "* "
            ui.print(f"{prefix}{note.get('title', 'Notice')}")
            if note.get("body"):
                ui.dim(f"    {note['body']}")
        if ui.prompt_yes_no("Mark all as read?", default=True):
            for note in rewards.notifications:
                note["read"] = True
    ui.pause()


def _show_offers(session: PlayerSession, ui: TerminalUI) -> None:
    while True:
        offers = list_offers(session)
        ui.banner("Today's offers")
        for offer in offers:
            ui.print(f"  {offer['title']}. {offer['detail']}")
            if offer["needs"]:
                ui.dim(f"    Opens with {offer['needs']} status.")
            elif offer["used"]:
                ui.dim("    Used today. It comes back tomorrow.")
        ready = [offer for offer in offers if offer["open"] and not offer["used"]]
        if not ready:
            ui.pause()
            return
        pick = ui.menu_choice([f"{offer['title']}: {str(offer['action']).lower()}" for offer in ready], title="Use one:")
        if pick == 0:
            return
        result = use_offer(session, str(ready[pick - 1]["id"]))
        ui.success(result["message"]) if result["ok"] else ui.error(result["message"])
        ui.pause()
