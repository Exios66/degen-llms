from __future__ import annotations

import argparse
import sys
from pathlib import Path

from mandalay_bay import CASINO_NAME, __version__
from mandalay_bay.chips import ChipWallet
from mandalay_bay.display import TerminalUI
from mandalay_bay.guest_directory import configure_signatures_store, signatures_path_for_save_dir
from mandalay_bay.hub import run_hub
from mandalay_bay.casino_time import format_save_slot_play_times
from mandalay_bay.saves import SaveLibrary, default_save_dir, run_save_picker
from mandalay_bay.session import PlayerSession


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="mandalay-bay",
        description=(
            f"{CASINO_NAME} — satirical Las Vegas resort simulator: eight casino floors, "
            "hotel, pool complex, dining, MGM Rewards, and a five-slot save library."
        ),
    )
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    parser.add_argument("--chips", type=int, default=1000, help="Starting chip balance for new saves")
    parser.add_argument("--name", type=str, default="Guest", help="Default player name for new saves")
    parser.add_argument("--slot", type=int, choices=range(1, 6), help="Load save slot 1-5 directly")
    parser.add_argument("--new-save", "--new", dest="new_save", action="store_true", help="With --slot, create a new save")
    parser.add_argument("--no-save", action="store_true", help="Play without saving (ephemeral session)")
    parser.add_argument("--list-saves", action="store_true", help="List save library and exit")
    parser.add_argument("--save-dir", type=str, help="Directory for save library files")
    parser.add_argument("--no-color", action="store_true", help="Disable ANSI colors")
    parser.add_argument(
        "--ascii",
        action="store_true",
        help="ASCII-only output (automatic when the terminal encoding is not UTF-8)",
    )
    parser.add_argument("--no-intro", action="store_true", help="Skip welcome screen")
    parser.add_argument("--save-label", type=str, help="Label when creating save via --slot --new-save")
    return parser


class SlotLoadError(Exception):
    """--slot N could not be loaded (empty or damaged slot)."""


def _stream_is_utf8(stream) -> bool:
    encoding = (getattr(stream, "encoding", None) or "").lower().replace("-", "").replace("_", "")
    return encoding in {"utf8", "utf8sig"}


def prepare_output_streams(args: argparse.Namespace) -> None:
    """Never crash on a legacy console: fall back to ASCII and replace the rest."""
    if _stream_is_utf8(sys.stdout):
        return
    args.ascii = True
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if reconfigure is not None:
            try:
                reconfigure(errors="replace")
            except (ValueError, OSError):
                pass


def validate_flag_combinations(parser: argparse.ArgumentParser, args: argparse.Namespace) -> None:
    if args.slot is None:
        if args.new_save:
            parser.error("--new-save needs --slot N (which slot to create).")
        if args.save_label is not None:
            parser.error("--save-label needs --slot N --new-save.")
    elif args.no_save:
        print(
            f"warning: --no-save plays an ephemeral session; --slot {args.slot} is ignored.",
            file=sys.stderr,
        )


def resolve_save_dir(args: argparse.Namespace) -> Path:
    if args.save_dir:
        return Path(args.save_dir).expanduser()
    return default_save_dir()


def format_save_library(library: SaveLibrary) -> str:
    lines = ["Save Library (most recent first):", ""]
    for entry in library.recent_slots():
        lines.append(
            f"  Slot {entry.slot_id}: {entry.label} — {entry.player_name}, "
            f"{entry.balance:,} chips · {format_save_slot_play_times(entry.casino_time_ms)}"
        )
    for slot in library.list_slots():
        if not slot.occupied and slot.slot_id not in {e.slot_id for e in library.recent_slots()}:
            lines.append(f"  Slot {slot.slot_id}: [Empty]")
    lines.append("")
    lines.append(f"Save directory: {library.save_dir}")
    return "\n".join(lines)


def resolve_session(args: argparse.Namespace, ui: TerminalUI, library: SaveLibrary) -> PlayerSession | None:
    use_color = not args.no_color
    use_unicode = not args.ascii

    if args.no_save:
        return PlayerSession(
            player_name=args.name,
            wallet=ChipWallet(balance=max(0, args.chips)),
            use_color=use_color,
            use_unicode=use_unicode,
        )

    if args.slot is not None:
        if args.new_save:
            occupied = library.list_slots()[args.slot - 1].occupied
            if occupied and not ui.prompt_yes_no(f"Overwrite save in slot {args.slot}?", default=False):
                return None
            # create_session's atomic save replaces the old file; deleting first
            # would lose the old save if the new write fails.
            return library.create_session(
                args.slot,
                player_name=args.name,
                starting_chips=max(0, args.chips),
                label=args.save_label or f"Slot {args.slot}",
                use_color=use_color,
                use_unicode=use_unicode,
            )
        loaded = library.load_slot(args.slot)
        if loaded is None:
            if library.list_slots()[args.slot - 1].occupied:
                reason = library.last_load_error or "The save may be damaged."
                raise SlotLoadError(
                    f"Could not load Slot {args.slot}. {reason} "
                    f"Use --slot {args.slot} --new-save to start over in that slot."
                )
            raise SlotLoadError(f"Slot {args.slot} is empty. Use --slot {args.slot} --new-save to create a save.")
        loaded.use_color = use_color
        loaded.use_unicode = use_unicode
        return loaded

    return run_save_picker(
        ui,
        library,
        default_name=args.name,
        default_chips=max(0, args.chips),
        use_color=use_color,
        use_unicode=use_unicode,
    )


def main(argv: list[str] | None = None) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)
    validate_flag_combinations(parser, args)
    prepare_output_streams(args)
    save_dir = resolve_save_dir(args)
    try:
        library = SaveLibrary(save_dir=save_dir)
    except OSError as exc:
        parser.error(f"Cannot use save directory {save_dir}: {exc}")

    if args.list_saves:
        print(format_save_library(library))
        sys.exit(0)

    if args.no_save:
        configure_signatures_store(in_memory=True)
    else:
        configure_signatures_store(path=signatures_path_for_save_dir(save_dir))

    ui = TerminalUI(use_color=not args.no_color, use_unicode=not args.ascii)
    try:
        session = resolve_session(args, ui, library)
    except SlotLoadError as exc:
        print(f"{parser.prog}: error: {exc}", file=sys.stderr)
        sys.exit(2)
    except (KeyboardInterrupt, EOFError):
        print(f"\n\nLeaving {CASINO_NAME}.")
        sys.exit(0)
    if session is None:
        sys.exit(0)

    try:
        run_hub(
            session,
            ui,
            library=library if not args.no_save else None,
            show_intro=not args.no_intro,
        )
    except (KeyboardInterrupt, EOFError):
        if session.has_save_slot and not args.no_save:
            library.save_slot(session)
            print(f"\n\nProgress saved to slot {session.slot_id}. Balance: ${session.wallet.balance:,}")
        else:
            print(f"\n\nLeaving {CASINO_NAME}. Balance: ${session.wallet.balance:,}")
        sys.exit(0)


if __name__ == "__main__":
    main()
