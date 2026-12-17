"""Repository metadata and tooling guards: versions, Quarto config, publish allowlist."""

from __future__ import annotations

import importlib.util
import re
import tomllib
from pathlib import Path
from types import ModuleType

import pytest

import blackjack
import mandalay_bay

ROOT = Path(__file__).resolve().parents[1]


def _load_script(name: str) -> ModuleType:
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _toml(name: str) -> dict:
    return tomllib.loads((ROOT / name).read_text(encoding="utf-8"))


def _publish_content_id() -> str:
    match = re.search(r"-\s*id:\s*([0-9a-f-]{36})", (ROOT / "_publish.yml").read_text())
    assert match, "_publish.yml has no content id"
    return match.group(1)


def test_versions_agree_across_manifests_and_packages() -> None:
    versions = {
        "pyproject.toml": _toml("pyproject.toml")["project"]["version"],
        "mandalay-bay.toml": _toml("mandalay-bay.toml")["project"]["version"],
        "mandalay_bay.__version__": mandalay_bay.__version__,
        "blackjack.__version__": blackjack.__version__,
    }
    assert len(set(versions.values())) == 1, versions


@pytest.mark.parametrize("manifest", ["pyproject.toml", "mandalay-bay.toml"])
def test_manifest_metadata_is_complete(manifest: str) -> None:
    data = _toml(manifest)
    project = data["project"]
    assert project["license"] == "MIT"
    assert project["license-files"] == ["LICENSE"]
    # SPDX license strings + license-files need setuptools >= 77 (PEP 639).
    assert data["build-system"]["requires"] == ["setuptools>=77"]
    assert project["authors"] and project["keywords"]
    assert project["urls"]["Repository"] == "https://github.com/Exios66/degen-llms"
    pythons = {c.rsplit(" ", 1)[-1] for c in project["classifiers"] if re.search(r":: 3\.\d+$", c)}
    assert pythons == {"3.11", "3.12", "3.13"}


def test_ci_tests_every_advertised_python_and_browser_suite() -> None:
    checks = (ROOT / ".github" / "workflows" / "checks.yml").read_text()
    assert 'python-version: ["3.11", "3.12", "3.13"]' in checks
    for script in (
        "smoke-test-web.py",
        "test-terminal-browser-regressions.py",
        "test-web-interaction-gaps.py",
        "smoke-test-site-bundle.py",
        "smoke-test-packages.py",
    ):
        assert f"scripts/{script}" in checks
        assert (ROOT / "scripts" / script).is_file()
    assert "ruff check" in checks


def test_quarto_site_is_project_docs_not_a_manuscript() -> None:
    config = (ROOT / "_quarto.yml").read_text()
    render = re.search(r"render:\n((?:\s+- .+\n)+)", config)
    assert render
    pages = [line.split("- ", 1)[1].strip() for line in render.group(1).splitlines()]
    missing = [page for page in pages if not (ROOT / page).is_file()]
    assert missing == []
    assert "CONTRIBUTING-POSIT" not in config
    assert f"site-url: https://{_publish_content_id()}.share.connect.posit.cloud/" in config
    assert "number-sections: false" in config
    assert re.search(r"execute:\n(?:\s+#.*\n)*\s+echo: false", config)
    for name in ("_quarto.yml", "styles.scss"):
        assert "c5050c" not in (ROOT / name).read_text().lower(), name


def test_publish_script_only_targets_the_allowlisted_content() -> None:
    publish = _load_script("publish_posit_degen_llms")
    content_id = _publish_content_id()
    assert content_id in publish.ALLOWED_CONTENT_IDS
    publish.assert_allowed_content_id(content_id)
    with pytest.raises(SystemExit, match="ALLOWED_CONTENT_IDS"):
        publish.assert_allowed_content_id("00000000-0000-0000-0000-000000000000")
    # A content item created in the same run is allowed for that run only.
    fresh = "11111111-1111-1111-1111-111111111111"
    publish.assert_allowed_content_id(fresh, created=frozenset({fresh}))
    source = (ROOT / "scripts" / "publish_posit_degen_llms.py").read_text()
    # site-url is maintained by hand; the script must not rewrite _quarto.yml.
    assert 'ROOT / "_quarto.yml"' not in source
    assert "/opt/cursor" not in source


def test_pr_graph_rest_fallback_maps_onto_gh_fields() -> None:
    refresh = _load_script("refresh_pr_graph_data")
    base = {
        "number": 7, "title": "Add craps", "created_at": "2026-01-01T00:00:00Z",
        "html_url": "https://github.com/Exios66/degen-llms/pull/7", "user": {"login": "dev"},
        "labels": [{"name": "casino"}], "body": None, "head": {"ref": "feat/craps"},
    }
    merged = refresh.pr_from_rest({**base, "state": "closed", "merged_at": "2026-01-02T00:00:00Z",
                                   "closed_at": "2026-01-02T00:00:00Z", "draft": False})
    closed = refresh.pr_from_rest({**base, "state": "closed", "merged_at": None,
                                   "closed_at": "2026-01-03T00:00:00Z", "draft": False})
    draft = refresh.pr_from_rest({**base, "state": "open", "merged_at": None, "closed_at": None, "draft": True})
    assert (merged["state"], closed["state"]) == ("MERGED", "CLOSED")
    assert refresh.status_of(draft) == "DRAFT"
    assert merged["author"] == {"login": "dev"} and merged["headRefName"] == "feat/craps"
    graph = refresh.build_graph([merged, closed])
    assert graph["counts"]["merged"] == 1 and graph["counts"]["closed"] == 1


def test_no_tracked_file_is_gitignored() -> None:
    """Deploy logs and other ignored output must not stay in the index."""
    import shutil
    import subprocess

    if shutil.which("git") is None or not (ROOT / ".git").exists():
        pytest.skip("not a git checkout")
    result = subprocess.run(
        ["git", "ls-files", "--cached", "--ignored", "--exclude-standard"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    assert result.stdout.split() == []
