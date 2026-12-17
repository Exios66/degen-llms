"""The Posit publish script must cache OAuth tokens privately, not in shared /tmp."""

from __future__ import annotations

import importlib.util
import json
import os
import stat
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

pytestmark = pytest.mark.skipif(sys.platform == "win32", reason="POSIX file modes")


def _load_publish(monkeypatch, config_home: Path):
    monkeypatch.setenv("XDG_CONFIG_HOME", str(config_home))
    path = ROOT / "scripts" / "publish_posit_degen_llms.py"
    spec = importlib.util.spec_from_file_location("publish_posit_tokens_under_test", path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _mode(path: Path) -> int:
    return stat.S_IMODE(path.stat().st_mode)


def test_token_cache_lives_in_the_user_config_dir(monkeypatch, tmp_path) -> None:
    publish = _load_publish(monkeypatch, tmp_path / "cfg")
    assert publish.TOKEN_CACHE == tmp_path / "cfg" / "posit-connect-cloud" / "tokens.json"
    source = (ROOT / "scripts" / "publish_posit_degen_llms.py").read_text()
    assert "/tmp/posit-tokens.json" not in source


def test_save_tokens_is_owner_only_even_with_a_loose_umask(monkeypatch, tmp_path) -> None:
    publish = _load_publish(monkeypatch, tmp_path / "cfg")
    old = os.umask(0o022)
    try:
        written = publish.save_tokens({"access_token": "a", "refresh_token": "r"})
    finally:
        os.umask(old)
    assert written == publish.TOKEN_CACHE
    assert _mode(written) == 0o600
    assert _mode(written.parent) == 0o700
    assert publish._cached_refresh(written) == "r"


def test_save_tokens_tightens_an_existing_world_readable_file(monkeypatch, tmp_path) -> None:
    publish = _load_publish(monkeypatch, tmp_path / "cfg")
    target = publish.TOKEN_CACHE
    target.parent.mkdir(parents=True, mode=0o755)
    target.write_text(json.dumps({"refresh_token": "old-and-much-longer-than-the-new-one"}))
    target.chmod(0o644)
    publish.save_tokens({"refresh_token": "new"})
    assert _mode(target) == 0o600
    assert _mode(target.parent) == 0o700
    assert json.loads(target.read_text()) == {"refresh_token": "new"}
