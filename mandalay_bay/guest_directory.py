"""Mandalay Bay lobby guest directory — hardcoded roster + persistent signatures."""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, UTC
from pathlib import Path

from mandalay_bay.vegas_time import format_vegas_signed_at

_DATA_DIR = Path(__file__).resolve().parent / "data"
_REGISTRY_PATH = _DATA_DIR / "guest_directory.json"


SIGNATURES_FILENAME = "guest_directory_signatures.json"

# Where signatures live for this process. ``None`` means the legacy default
# (~/.mandalay_bay/); main() points it at the save directory, or switches to an
# in-memory list for --no-save so an ephemeral session writes nothing to disk.
_signatures_path_override: Path | None = None
_memory_store: list[GuestEntry] | None = None


def _legacy_signatures_path() -> Path:
    return Path.home() / ".mandalay_bay" / SIGNATURES_FILENAME


def signatures_path_for_save_dir(save_dir: Path) -> Path:
    """Signatures sit beside the save library they belong to.

    The default library (~/.mandalay_bay/saves) keeps the historical
    ~/.mandalay_bay/guest_directory_signatures.json location.
    """
    save_dir = Path(save_dir).expanduser()
    if save_dir == Path.home() / ".mandalay_bay" / "saves":
        return _legacy_signatures_path()
    return save_dir / SIGNATURES_FILENAME


def configure_signatures_store(*, path: Path | None = None, in_memory: bool = False) -> None:
    """Point the guest book at ``path``, or keep it in memory (``in_memory``)."""
    global _signatures_path_override, _memory_store
    _signatures_path_override = Path(path) if path is not None else None
    _memory_store = [] if in_memory else None


def _default_signatures_path() -> Path:
    return _signatures_path_override or _legacy_signatures_path()


def _use_memory(path: Path | None) -> bool:
    return path is None and _memory_store is not None


@dataclass(frozen=True)
class GuestEntry:
    name: str
    signed_at: str
    note: str | None = None
    seed: bool = False


@dataclass
class SignResult:
    ok: bool
    message: str
    entry: GuestEntry | None = None


def _normalize_name(name: str) -> str:
    return " ".join(name.strip().split())


def _names_match(a: str, b: str) -> bool:
    return _normalize_name(a).casefold() == _normalize_name(b).casefold()


def load_registry() -> tuple[str, str, list[GuestEntry]]:
    """Load the hardcoded guest roster bundled with the project."""
    if not _REGISTRY_PATH.is_file():
        return "Mandalay Bay Guest Directory", "", []
    data = json.loads(_REGISTRY_PATH.read_text(encoding="utf-8"))
    title = str(data.get("title", "Mandalay Bay Guest Directory"))
    subtitle = str(data.get("subtitle", ""))
    guests: list[GuestEntry] = []
    for raw in data.get("guests", []):
        if not isinstance(raw, dict):
            continue
        name = str(raw.get("name", "")).strip()
        signed_at = str(raw.get("signedAt", "")).strip()
        if not name or not signed_at:
            continue
        note = raw.get("note")
        guests.append(
            GuestEntry(
                name=name,
                signed_at=signed_at,
                note=str(note).strip() if note else None,
                seed=True,
            )
        )
    return title, subtitle, guests


def load_stored_signatures(path: Path | None = None) -> list[GuestEntry]:
    """Load visitor signatures persisted on disk (or the in-memory store)."""
    if _use_memory(path):
        return list(_memory_store or [])
    sig_path = path or _default_signatures_path()
    if not sig_path.is_file():
        return []
    try:
        data = json.loads(sig_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return []
    if not isinstance(data, list):
        return []
    entries: list[GuestEntry] = []
    for raw in data:
        if not isinstance(raw, dict):
            continue
        name = str(raw.get("name", "")).strip()
        signed_at = str(raw.get("signedAt", "")).strip()
        if not name or not signed_at:
            continue
        note = raw.get("note")
        entries.append(
            GuestEntry(
                name=name,
                signed_at=signed_at,
                note=str(note).strip() if note else None,
                seed=False,
            )
        )
    return entries


def write_stored_signatures(entries: list[GuestEntry], path: Path | None = None) -> None:
    global _memory_store
    if _use_memory(path):
        _memory_store = list(entries)
        return
    sig_path = path or _default_signatures_path()
    sig_path.parent.mkdir(parents=True, exist_ok=True)
    payload = [
        {
            "name": e.name,
            "signedAt": e.signed_at,
            **({"note": e.note} if e.note else {}),
        }
        for e in entries
    ]
    sig_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def list_all_guests(signatures_path: Path | None = None) -> list[GuestEntry]:
    """Merge hardcoded roster with persisted signatures, oldest first."""
    _, _, seed = load_registry()
    stored = load_stored_signatures(signatures_path)
    merged = seed + stored
    merged.sort(key=lambda g: g.signed_at)
    return merged


def has_signed(name: str, signatures_path: Path | None = None) -> bool:
    normalized = _normalize_name(name)
    if not normalized:
        return False
    return any(_names_match(g.name, normalized) for g in load_stored_signatures(signatures_path))


def sign_guest_directory(
    name: str,
    note: str = "",
    *,
    signatures_path: Path | None = None,
) -> SignResult:
    trimmed = _normalize_name(name)
    if not trimmed:
        return SignResult(False, "Enter a name to sign the guest book.")
    if len(trimmed) > 64:
        return SignResult(False, "Name must be 64 characters or fewer.")
    note_trimmed = " ".join(note.strip().split())[:160] or None
    path = signatures_path
    stored = load_stored_signatures(path)
    if any(_names_match(g.name, trimmed) for g in stored):
        return SignResult(False, f'"{trimmed}" has already signed the guest directory.')
    entry = GuestEntry(
        name=trimmed,
        signed_at=datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        note=note_trimmed,
    )
    stored.append(entry)
    write_stored_signatures(stored, path)
    return SignResult(True, f'"{trimmed}" signed the guest directory.', entry)


def format_signed_at(iso: str) -> str:
    try:
        return format_vegas_signed_at(iso)
    except ValueError:
        return iso
