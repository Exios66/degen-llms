from __future__ import annotations

from typing import TYPE_CHECKING

from mandalay_bay import CASINO_NAME
from mandalay_bay.activities.registry import ACTIVITIES_BY_ID, ALL_ACTIVITIES, FLOOR_ORDER
from mandalay_bay.chips import ChipTransaction
from mandalay_bay.display import TerminalUI, fmt_chips
from mandalay_bay.help_text import GUIDE_TOPICS, SECTIONS, lobby_labels
from mandalay_bay.bank_account import (
    BANK_RESORT_PURCHASES,
    OUTSIDE_EXPENSE_GROUPS,
    BankTransaction,
    buy_in_for_session,
    cash_out_to_bank,
    ensure_bank,
    expense_category_label,
    fund_bank_from_outside,
    pay_bank_expense,
    purchase_bank_resort_item,
    rename_bank_account,
    resort_purchase_available,
)
from mandalay_bay.chip_limits import (
    BUY_CHIPS_MAX,
    CASHOUT_TO_BANK_MAX,
    bank_withdraw_max_for_session,
    cash_out_max_for_session,
)
from mandalay_bay.casino_amenities_experience import run_casino_floor
from mandalay_bay.hotel_experience import run_hotel_lobby
from mandalay_bay.rewards import ensure_rewards, sync_rewards_from_wallet, tier_for_wagered
from mandalay_bay.rewards_perks import apply_pit_boss_topup
from mandalay_bay.rewards_experience import run_rewards_phone
from mandalay_bay.session import PlayerSession
from mandalay_bay.casino_time import format_play_time_summary, get_casino_time_ms, start_casino_clock
from mandalay_bay.vegas_time import format_vegas_clock_label, format_vegas_time
from mandalay_bay.world_cycle import report_world_cycle
from mandalay_bay.staff_manifest import (
    clear_staff_override,
    editable_staff_entries,
    update_staff_override,
)

if TYPE_CHECKING:
    from mandalay_bay.saves import SaveLibrary

LOW_BALANCE_THRESHOLD = 50


def _autosave(session: PlayerSession, library: SaveLibrary | None) -> None:
    sync_rewards_from_wallet(session)
    if library is not None and session.has_save_slot:
        library.save_slot(session)


RPG_PAGES_URL = "https://exios66.github.io/degen-llms/rpg/"


def run_rpg_link(session: PlayerSession, ui: TerminalUI) -> None:
    ui.banner("Explore Resort (RPG)")
    ui.print("The pixel RPG open world runs in your web browser.")
    ui.print(f"\n  {RPG_PAGES_URL}")
    ui.dim(
        "Browser saves live in localStorage and are separate from CLI save files — "
        "this terminal's slot and chips do not carry over."
    )
    ui.pause()


def show_welcome(session: PlayerSession, ui: TerminalUI) -> None:
    ui.banner(CASINO_NAME)
    ui.print("Welcome to the floor — a choose-your-adventure digital casino.")
    ui.print(f"Your player card: {session.player_name}")
    if session.has_save_slot:
        ui.print(f"Save slot {session.slot_id}: {session.slot_label}")
        ui.dim(format_play_time_summary(get_casino_time_ms(session)))
    ui.dim(format_vegas_clock_label())
    ui.chip_line(session.wallet.balance)
    ui.print("\nExplore table games, slots, and the sports book.")
    ui.print("Your chips travel with you. Visit the Cashier anytime.")
    ui.dim("Tip: Select 'Casino Guide' from the lobby for rules and controls.")
    ui.pause()


def run_help(ui: TerminalUI) -> None:
    ui.banner("Casino Guide")
    labels = [label for label, _ in GUIDE_TOPICS] + ["View all sections"]
    choice = ui.menu_choice(labels, title="What would you like to read?")
    if choice == 0:
        return
    if choice == len(labels):
        for _, key in GUIDE_TOPICS:
            ui.print(SECTIONS[key])
    else:
        ui.print(SECTIONS[GUIDE_TOPICS[choice - 1][1]])
    ui.pause()


def _bank_line(session: PlayerSession, ui: TerminalUI) -> None:
    bank = ensure_bank(session)
    ui.dim(f"{bank.account_name}: {fmt_chips(bank.balance)} (off-floor)")


def run_cashier(session: PlayerSession, ui: TerminalUI) -> None:
    ui.banner("Cashier")
    ui.chip_line(session.wallet.balance)
    _bank_line(session, ui)
    choice = ui.menu_choice(
        [
            "Buy chips ($500 bundle)",
            "Buy custom amount",
            "Cash out chips to bank",
            "View floor transaction ledger",
        ],
        title="Chip window:",
    )
    if choice == 0:
        return
    if choice == 1:
        outcome = buy_in_for_session(session, 500, use_outside_funds=True)
        if outcome == "from_bank":
            ui.success(
                f"Purchased {fmt_chips(500)} from {ensure_bank(session).account_name}. "
                f"Floor balance: {fmt_chips(session.wallet.balance)}"
            )
        else:
            ui.success(f"Purchased {fmt_chips(500)} with outside funds. Balance: {fmt_chips(session.wallet.balance)}")
    elif choice == 2:
        ui.dim(f"Purchase limit: ${BUY_CHIPS_MAX:,} per transaction.")
        amount = ui.prompt_int("Amount to buy", 50, BUY_CHIPS_MAX, default=500)
        bank = ensure_bank(session)
        withdraw_max = bank_withdraw_max_for_session(session)
        rewards = getattr(session, "rewards", None)
        tier = tier_for_wagered(getattr(rewards, "lifetime_wagered", 0) or 0)
        if bank.balance >= amount:
            outcome = buy_in_for_session(session, amount)
            if outcome == "tier_withdraw_limit":
                if ui.prompt_yes_no(
                    f"{tier.label} offshore withdraw limit is ${withdraw_max:,}. Use outside funds?",
                    default=True,
                ):
                    outcome = buy_in_for_session(session, amount, use_outside_funds=True)
                else:
                    outcome = "cancelled"
        elif ui.prompt_yes_no(
            f"Only {fmt_chips(bank.balance)} in {bank.account_name}. Use outside funds for the buy-in?",
            default=True,
        ):
            outcome = buy_in_for_session(session, amount, use_outside_funds=True)
        else:
            outcome = "cancelled"
        if outcome == "from_bank":
            ui.success(
                f"Purchased {fmt_chips(amount)} from {bank.account_name}. "
                f"Floor balance: {fmt_chips(session.wallet.balance)}"
            )
        elif outcome == "outside_funds":
            ui.success(f"Purchased {fmt_chips(amount)} with outside funds. Balance: {fmt_chips(session.wallet.balance)}")
        elif outcome == "over_buy_limit":
            ui.error(f"Purchase limit is ${BUY_CHIPS_MAX:,}.")
        elif outcome != "cancelled":
            ui.error("Buy-in failed.")
    elif choice == 3:
        if session.wallet.balance <= 0:
            ui.error("You have no chips to cash out.")
        else:
            max_out = cash_out_max_for_session(session)
            ui.dim(f"Offshore cash-out limit: ${CASHOUT_TO_BANK_MAX:,} per transfer.")
            amount = ui.prompt_int(
                "Amount to cash out",
                1,
                max_out,
                default=max_out,
            )
            bank = ensure_bank(session)
            if cash_out_to_bank(session, amount):
                ui.success(
                    f"Cashed out {fmt_chips(amount)} to {bank.account_name}. "
                    f"Floor balance: {fmt_chips(session.wallet.balance)}"
                )
            else:
                ui.error("Cash out failed.")
    elif choice == 4:
        _show_ledger(session, ui)
    ui.pause()


def _show_ledger(session: PlayerSession, ui: TerminalUI) -> None:
    txs: list[ChipTransaction] = session.wallet.recent_transactions(20)
    if not txs:
        ui.dim("No transactions yet.")
        return
    ui.print("\n--- Recent Transactions ---")
    for tx in reversed(txs):
        sign = "+" if tx.amount >= 0 else ""
        ui.print(
            f"  {format_vegas_time(tx.timestamp)} | {tx.activity:12} | "
            f"{sign}{tx.amount:,} | bal {tx.balance_after:,} | {tx.description}"
        )


def _show_bank_ledger(session: PlayerSession, ui: TerminalUI) -> None:
    txs: list[BankTransaction] = ensure_bank(session).recent_transactions(20)
    if not txs:
        ui.dim("No bank transactions yet.")
        return
    ui.print("\n--- Recent Bank Transactions ---")
    for tx in reversed(txs):
        sign = "+" if tx.amount >= 0 else ""
        ui.print(
            f"  {format_vegas_time(tx.timestamp)} | {tx.category:12} | "
            f"{sign}{tx.amount:,} | bal {tx.balance_after:,} | {tx.description}"
        )


def _run_bank_expense_tree(session: PlayerSession, ui: TerminalUI) -> None:
    bank = ensure_bank(session)
    if bank.balance <= 0:
        ui.error("Your bank account is empty.")
        return
    group_labels = [str(g["label"]) for g in OUTSIDE_EXPENSE_GROUPS]
    group_choice = ui.menu_choice(group_labels, title="Expense branch:")
    if group_choice == 0:
        return
    group = OUTSIDE_EXPENSE_GROUPS[group_choice - 1]
    categories = group["categories"]
    cat_labels = [label for _, label in categories]
    ui.dim(str(group["blurb"]))
    cat_choice = ui.menu_choice(cat_labels, title=f"{group['label']}:")
    if cat_choice == 0:
        return
    category_id = categories[cat_choice - 1][0]
    withdraw_max = bank_withdraw_max_for_session(session)
    rewards = getattr(session, "rewards", None)
    tier = tier_for_wagered(getattr(rewards, "lifetime_wagered", 0) or 0)
    spend_cap = min(bank.balance, withdraw_max)
    ui.dim(f"{tier.label} withdraw limit: ${withdraw_max:,} per transfer.")
    amount = ui.prompt_int(
        "Amount to spend",
        1,
        spend_cap,
        default=min(100, spend_cap),
    )
    note = ui.prompt("Memo (optional): ").strip()
    label = expense_category_label(category_id)
    description = f"{label}" + (f" — {note}" if note else "")
    outcome = pay_bank_expense(session, amount, category_id, description)
    if outcome == "ok":
        ui.success(f"Paid {fmt_chips(amount)} for {label}. Bank balance: {fmt_chips(bank.balance)}")
    elif outcome == "tier_withdraw_limit":
        ui.error(f"{tier.label} withdraw limit is ${withdraw_max:,}.")
    else:
        ui.error("Payment failed.")


def _run_bank_resort_shop(session: PlayerSession, ui: TerminalUI) -> None:
    bank = ensure_bank(session)
    if bank.balance <= 0:
        ui.error("Your bank account is empty.")
        return
    withdraw_max = bank_withdraw_max_for_session(session)
    rewards = getattr(session, "rewards", None)
    tier = tier_for_wagered(getattr(rewards, "lifetime_wagered", 0) or 0)
    ui.dim(f"In-resort privileges. {tier.label} withdraw cap ${withdraw_max:,}.")
    options = []
    for item in BANK_RESORT_PURCHASES:
        ok, reason = resort_purchase_available(session, item)
        tag = f"${int(item['cost']):,}" if ok else "unavailable"
        options.append(f"{item['label']} ({tag})")
        ui.dim(f"  · {item['label']}: {item['blurb']}")
    choice = ui.menu_choice(options, title="Purchase:")
    if choice == 0:
        return
    item = BANK_RESORT_PURCHASES[choice - 1]
    ok, reason = resort_purchase_available(session, item)
    if not ok:
        ui.error(reason or "Unavailable.")
        return
    outcome = purchase_bank_resort_item(session, str(item["id"]))
    if outcome == "ok":
        ui.success(f"Purchased {item['label']}. Bank balance: {fmt_chips(bank.balance)}")
    elif outcome == "tier_withdraw_limit":
        ui.error(f"{tier.label} withdraw limit is ${withdraw_max:,}.")
    elif outcome == "insufficient":
        ui.error("Insufficient offshore balance.")
    else:
        ui.error(reason or "Purchase failed.")


def run_bank_account(session: PlayerSession, ui: TerminalUI) -> None:
    bank = ensure_bank(session)
    ui.banner(bank.account_name)
    ui.print("Your private offshore account — park winnings, pay life & business costs, or buy resort privileges.")
    ui.chip_line(session.wallet.balance)
    ui.print(f"Bank balance: {fmt_chips(bank.balance)}")
    choice = ui.menu_choice(
        [
            "Deposit outside funds",
            "Life & business expenses",
            "Buy resort privileges",
            "Rename account",
            "View bank ledger",
        ],
        title="Offshore banking:",
    )
    if choice == 0:
        return
    if choice == 1:
        amount = ui.prompt_int("Amount to deposit", 50, 1_000_000, default=500)
        fund_bank_from_outside(session, amount)
        ui.success(f"Deposited {fmt_chips(amount)}. Bank balance: {fmt_chips(bank.balance)}")
    elif choice == 2:
        _run_bank_expense_tree(session, ui)
    elif choice == 3:
        _run_bank_resort_shop(session, ui)
    elif choice == 4:
        new_name = ui.prompt(f"Account name [{bank.account_name}]: ").strip()
        if new_name:
            rename_bank_account(session, new_name)
            ui.success(f"Account renamed to {session.bank.account_name}.")
    elif choice == 5:
        _show_bank_ledger(session, ui)
    ui.pause()


def run_staff_manifest(session: PlayerSession, ui: TerminalUI) -> None:
    ui.banner("Staff Manifest")
    ui.print("Customize dealer and venue staff names and context for your visit.")
    entries = editable_staff_entries(session)
    while True:
        options = [
            f"{entry['name']} ({entry['category'][:-1]})"
            + (" *" if entry["customized"] else "")
            for entry in entries
        ]
        options.append("Reset all customizations")
        choice = ui.menu_choice(options, title="Edit staff member:", back_label="Done")
        if choice == 0:
            break
        if choice == len(options):
            session.staff_overrides = None
            entries = editable_staff_entries(session)
            ui.success("Restored default staff manifest.")
            continue
        entry = entries[choice - 1]
        ui.print(f"\nEditing: {entry['id']} ({entry['category']})")
        if entry["category"] == "dealers":
            ui.dim(f"Games: {', '.join(entry['games'])}")
        else:
            ui.dim(f"Role: {entry.get('role', 'staff')}")
        new_name = ui.prompt(f"Display name [{entry['name']}]: ")
        if entry["category"] == "dealers":
            new_tagline = ui.prompt(f"Tagline [{entry['tagline']}]: ")
            new_context = ui.prompt(f"Context [{entry['context']}]: ")
            fields: dict[str, str] = {}
            if new_name.strip():
                fields["name"] = new_name
            if new_tagline.strip():
                fields["tagline"] = new_tagline
            if new_context.strip():
                fields["context"] = new_context
            if fields:
                update_staff_override(
                    session,
                    category="dealers",
                    staff_id=entry["id"],
                    fields=fields,
                )
            else:
                clear_staff_override(session, category="dealers", staff_id=entry["id"])
        else:
            new_context = ui.prompt(f"Context [{entry['context']}]: ")
            fields = {}
            if new_name.strip():
                fields["name"] = new_name
            if new_context.strip():
                fields["context"] = new_context
            if fields:
                update_staff_override(
                    session,
                    category="npcs",
                    staff_id=entry["id"],
                    fields=fields,
                )
            else:
                clear_staff_override(session, category="npcs", staff_id=entry["id"])
        entries = editable_staff_entries(session)
        ui.success(f"Updated {entry['id']}.")
    ui.pause()


# Stats keys that are not casino activities (resort venues record visits too).
RESORT_STAT_NAMES = {
    "gentlemans_club": "Gentleman's Club — The Velvet Ledger",
    "dining": "Resort dining",
    "shopping": "Shopping",
    "bar": "Full Service Bar",
}


def stat_display_name(activity_id: str) -> str:
    """Human label for an ``activity_stats`` key (activity or resort venue)."""
    activity = ACTIVITIES_BY_ID.get(activity_id)
    if activity is not None:
        return activity.info.name
    return RESORT_STAT_NAMES.get(activity_id, activity_id)


def run_stats(session: PlayerSession, ui: TerminalUI) -> None:
    ui.banner("Player Stats")
    ui.print(f"Player: {session.player_name}")
    ui.chip_line(session.wallet.balance)
    if session.has_save_slot:
        ui.print(format_play_time_summary(get_casino_time_ms(session)))
    ui.print(f"Session net (excl. buy-ins): {session.wallet.net_session:+,} chips\n")
    if not session.activity_stats:
        ui.dim("No activity history yet.")
    else:
        for activity_id, stats in session.activity_stats.items():
            name = stat_display_name(activity_id)
            ui.print(
                f"  {name}: {stats.visits} visit(s), "
                f"{stats.hands_or_bets} bet(s), net {stats.net_winnings:+,} chips"
            )
    ui.pause()


def run_floor(
    session: PlayerSession,
    ui: TerminalUI,
    floor: str,
    library: SaveLibrary | None = None,
) -> None:
    activities = [a for a in ALL_ACTIVITIES if a.info.floor == floor]
    if not activities:
        ui.error("Nothing open on this floor.")
        ui.pause()
        return

    options = [f"{a.info.name} — {a.info.description} (min {a.info.min_bet} chips)" for a in activities]
    choice = ui.menu_choice(options, title=f"{floor}:")
    if choice == 0:
        return
    activity = activities[choice - 1]
    activity_id = activity.info.id
    net_before = session.stat_for(activity_id).net_winnings
    activity.run(session, ui)
    # Leaving a pit game down is when the rewards-tier pit boss may comp you.
    sitting_net = session.stat_for(activity_id).net_winnings - net_before
    comp_line = apply_pit_boss_topup(session, activity_id, -sitting_net) if sitting_net < 0 else None
    if comp_line:
        ui.success(comp_line)
        ensure_rewards(session).notifications.insert(0, {"title": "Pit Boss", "body": comp_line, "read": False})
        ui.pause()
    _autosave(session, library)


def _save_game(session: PlayerSession, ui: TerminalUI, library: SaveLibrary | None) -> None:
    if not library or not session.has_save_slot:
        ui.error("No save slot assigned to this session.")
        ui.pause()
        return
    library.save_slot(session)
    ui.success(
        f"Saved slot {session.slot_id} ({session.slot_label}) — "
        f"{fmt_chips(session.wallet.balance)}"
    )
    ui.pause()


def _maybe_low_balance_notice(session: PlayerSession, ui: TerminalUI) -> None:
    if 0 < session.wallet.balance < LOW_BALANCE_THRESHOLD:
        ui.error(f"Low balance ({fmt_chips(session.wallet.balance)}). Visit the Cashier to buy chips.")


def run_hub(
    session: PlayerSession,
    ui: TerminalUI,
    *,
    library: SaveLibrary | None = None,
    show_intro: bool = True,
) -> None:
    if show_intro:
        show_welcome(session, ui)
    if session.has_save_slot:
        start_casino_clock(session)

    while True:
        ui.print()
        ui.banner(CASINO_NAME)
        ui.print(f"Welcome, {session.player_name}")
        if session.has_save_slot:
            ui.dim(f"Save slot {session.slot_id}: {session.slot_label}")
            ui.dim(format_play_time_summary(get_casino_time_ms(session)))
        ui.dim(format_vegas_clock_label())
        # Settle resort days that elapsed while away before showing chips.
        report_world_cycle(session, ui)
        ui.chip_line(session.wallet.balance)
        _bank_line(session, ui)
        _maybe_low_balance_notice(session, ui)
        ui.print()

        # Built from help_text.LOBBY_EXTRAS so the Casino Guide overview
        # always shows the same numbering as this menu.
        lobby_options = lobby_labels()
        choice = ui.menu_choice(
            lobby_options,
            title="Choose your adventure:",
            allow_back=False,
        )
        if choice == 0:
            continue

        floor_count = len(FLOOR_ORDER)
        label = lobby_options[choice - 1]
        if choice <= floor_count:
            run_floor(session, ui, FLOOR_ORDER[choice - 1], library)
        elif label.startswith("Casino Floor"):
            run_casino_floor(session, ui)
            _autosave(session, library)
        elif label == "Cashier":
            run_cashier(session, ui)
            _autosave(session, library)
        elif label == "Private Offshore Account":
            run_bank_account(session, ui)
            _autosave(session, library)
        elif label == "Staff Manifest":
            run_staff_manifest(session, ui)
            _autosave(session, library)
        elif label == "Player Stats":
            run_stats(session, ui)
        elif label == "Save Game":
            _save_game(session, ui, library)
        elif label == "Exit to Hotel":
            run_hotel_lobby(session, ui)
            _autosave(session, library)
        elif label == "MGM Rewards":
            run_rewards_phone(session, ui)
            _autosave(session, library)
        elif label == "Explore Resort (RPG)":
            run_rpg_link(session, ui)
        elif label == "Casino Guide":
            run_help(ui)
        else:
            if ui.prompt_yes_no("Leave The Mandalay Bay?", default=False):
                _autosave(session, library)
                if session.has_save_slot:
                    ui.success(f"Progress saved to slot {session.slot_id}.")
                ui.print(f"\nThanks for visiting {CASINO_NAME}. Final balance: {fmt_chips(session.wallet.balance)}")
                break
