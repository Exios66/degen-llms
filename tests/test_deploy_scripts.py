"""GitHub Pages deploy logging: local-only logs, no git config writes, opt-in commits.

Each test copies scripts/ into a throwaway git repository, so nothing here
touches this checkout's git config, branches, or remotes.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

pytestmark = pytest.mark.skipif(
    shutil.which("bash") is None or shutil.which("git") is None,
    reason="needs bash and git",
)


def _env(**extra: str) -> dict[str, str]:
    env = {k: v for k, v in os.environ.items() if not k.startswith(("GITHUB_", "GIT_", "GBP_"))}
    env.pop("COMMIT_DEPLOY_LOGS", None)
    env.update(extra)
    return env


def _git(repo: Path, *args: str) -> str:
    return subprocess.run(
        ["git", *args], cwd=repo, check=True, capture_output=True, text=True, env=_env()
    ).stdout.strip()


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    work = tmp_path / "repo"
    shutil.copytree(ROOT / "scripts", work / "scripts", ignore=shutil.ignore_patterns("__pycache__"))
    _git(work, "init", "-q", "-b", "main")
    _git(work, "add", "-A")
    _git(work, "-c", "user.name=Seed", "-c", "user.email=seed@example.com", "commit", "-qm", "seed")
    return work


def _bash(repo: Path, script: str, **env: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["bash", "-c", f"set -euo pipefail; source scripts/lib/gh-pages-build-log.sh; {script}"],
        cwd=repo, capture_output=True, text=True, env=_env(**env),
    )


def _local_identity(repo: Path) -> str:
    out = subprocess.run(
        ["git", "config", "--local", "--get-regexp", r"^user\."],
        cwd=repo, capture_output=True, text=True,
    )
    return out.stdout.strip()


def test_logs_default_to_git_dir_not_worktree(repo: Path) -> None:
    result = _bash(repo, 'echo "$GBP_BUILD_LOG_FILE"; gh_pages_build_log_append success GBP-000 "" ""')
    assert result.returncode == 0, result.stderr
    log_path = Path(result.stdout.splitlines()[0])
    expected = (repo / ".git" / "gh-pages-logs" / "gh-pages-build-status.log").resolve()
    assert log_path.resolve() == expected
    assert "outcome=success | code=GBP-000" in expected.read_text()
    assert not (repo / "logs").exists()


def test_log_commit_is_a_noop_without_opt_in(repo: Path) -> None:
    before = _git(repo, "rev-parse", "HEAD")
    result = _bash(
        repo,
        'gh_pages_build_log_append success GBP-000 "" ""; '
        'gh_pages_logs_commit main "$GBP_BUILD_LOG_FILE"',
    )
    assert result.returncode == 0, result.stderr
    assert "kept local" in result.stdout
    assert _git(repo, "rev-parse", "HEAD") == before
    assert _local_identity(repo) == ""


def test_opt_in_commit_uses_own_identity_locally(repo: Path) -> None:
    _git(repo, "config", "user.name", "Owner")
    _git(repo, "config", "user.email", "owner@example.com")
    result = _bash(
        repo,
        'gh_pages_build_log_append success GBP-000 "" ""; '
        'gh_pages_logs_commit main "$GBP_BUILD_LOG_FILE"',
        COMMIT_DEPLOY_LOGS="1", COMMIT_DEPLOY_LOGS_PUSH="0",
    )
    assert result.returncode == 0, result.stderr
    assert _git(repo, "log", "-1", "--format=%an <%ae>") == "Owner <owner@example.com>"
    assert _git(repo, "show", "--name-only", "--format=", "HEAD") == "logs/gh-pages-build-status.log"
    assert _local_identity(repo) == "user.name Owner\nuser.email owner@example.com"


def test_opt_in_commit_uses_bot_identity_per_command_in_actions(repo: Path) -> None:
    result = _bash(
        repo,
        'gh_pages_build_log_append success GBP-000 "" ""; '
        'gh_pages_logs_commit main "$GBP_BUILD_LOG_FILE"',
        COMMIT_DEPLOY_LOGS="1", COMMIT_DEPLOY_LOGS_PUSH="0", GITHUB_ACTIONS="true",
    )
    assert result.returncode == 0, result.stderr
    assert _git(repo, "log", "-1", "--format=%an").startswith("github-actions[bot]")
    # The bot identity was passed with `git -c`, never persisted.
    assert _local_identity(repo) == ""


def test_workflow_failure_logger_writes_step_summary_and_never_commits(repo: Path, tmp_path: Path) -> None:
    summary = tmp_path / "summary.md"
    before = _git(repo, "rev-parse", "HEAD")
    result = subprocess.run(
        ["bash", "scripts/log-gh-pages-workflow-failure.sh", "failure", "runner exploded"],
        cwd=repo, capture_output=True, text=True,
        env=_env(GITHUB_ACTIONS="true", GITHUB_RUN_ID="4242", GITHUB_STEP_SUMMARY=str(summary)),
    )
    assert result.returncode == 0, result.stderr
    text = summary.read_text()
    assert "GBP-010" in text and 'error="runner exploded"' in text and "workflow_run_id=4242" in text
    log = repo / ".git" / "gh-pages-logs" / "gh-pages-build-status.log"
    assert "workflow_run_id=4242" in log.read_text()
    assert _git(repo, "rev-parse", "HEAD") == before
    assert _git(repo, "status", "--porcelain") == ""
    assert _local_identity(repo) == ""


def test_no_script_persists_a_git_identity() -> None:
    pattern = re.compile(r"git\s+config\s+(--local\s+|--global\s+)?user\.")
    offenders = []
    for base in (ROOT / "scripts", ROOT / ".cursor", ROOT / ".github"):
        for path in base.rglob("*"):
            if path.is_file() and path.suffix in {".sh", ".py", ".yml", ".yaml", ".mjs"}:
                if pattern.search(path.read_text(encoding="utf-8", errors="replace")):
                    offenders.append(str(path.relative_to(ROOT)))
    assert offenders == []


def test_sync_script_keeps_logs_out_of_the_worktree_and_main() -> None:
    sync = (ROOT / "scripts" / "sync-gh-pages.sh").read_text()
    assert 'LOG_FILE="${LOG_FILE:-$GBP_LOG_DIR/gh-pages-sync.log}"' in sync
    assert "git push origin \"$SOURCE_BRANCH\"" not in sync
    # Guide sources are pruned from the staged tree before the change diff.
    assert sync.index('-name \'*.md\'') < sync.index("CHANGED_FILES=0")
