#!/usr/bin/env python3
"""Fetch GitHub PR metadata and write docs/assets/pr-graph/pr-data.json.

Uses the gh CLI when it is installed and authenticated, otherwise the public
GitHub REST API (anonymous, or with GITHUB_TOKEN / GH_TOKEN when valid).
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "assets" / "pr-graph" / "pr-data.json"
REPO = "Exios66/degen-llms"

AREA_RULES = [
    ("rpg", re.compile(r"\brpg\b|phaser|sprite|pixel|three\.js|webgl|overworld|tiles?", re.I)),
    ("docs", re.compile(r"\bdocs?\b|wiki|readme|changelog|quarto|posit|contributing|skill", re.I)),
    ("hotel", re.compile(r"hotel|suite|hallway|front desk|carmen|room|folio|balcony|valet", re.I)),
    ("pool", re.compile(r"\bpool\b|beach|mandalay beach", re.I)),
    (
        "casino",
        re.compile(
            r"slot|blackjack|roulette|holdem|hold.?em|craps|lottery|casino|table game|"
            r"sportsbook|trading|arcade|racing|horse|equestrian|bar|dining|rewards|"
            r"phone|intox|overlay|minigame",
            re.I,
        ),
    ),
    ("infra", re.compile(r"gh-pages|ci|workflow|pypi|publish|deploy|cache|template|environment", re.I)),
]

STOP = {
    "add",
    "fix",
    "feat",
    "the",
    "a",
    "an",
    "and",
    "or",
    "to",
    "for",
    "of",
    "in",
    "on",
    "with",
    "from",
    "into",
    "by",
    "as",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "being",
    "update",
    "docs",
    "chore",
    "prune",
    "restore",
    "wire",
    "enlarge",
    "settle",
    "expand",
}


def classify(title: str, labels: list[dict], body: str = "") -> str:
    text = f"{title} {' '.join(lab.get('name', '') for lab in labels)} {body or ''}"
    for area, rx in AREA_RULES:
        if rx.search(text):
            return area
    return "other"


def status_of(pr: dict) -> str:
    if pr.get("isDraft") and pr["state"] == "OPEN":
        return "DRAFT"
    if pr["state"] == "MERGED":
        return "MERGED"
    if pr["state"] == "OPEN":
        return "OPEN"
    return "CLOSED"


def _rest_get(url: str, token: str | None) -> list[dict]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "degen-llms-pr-graph",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60) as r:
        return json.loads(r.read().decode())


def pr_from_rest(pr: dict) -> dict:
    """Map a REST pulls item onto the gh --json field names build_graph uses."""
    if pr.get("merged_at"):
        state = "MERGED"
    elif pr.get("state") == "open":
        state = "OPEN"
    else:
        state = "CLOSED"
    return {
        "number": pr["number"],
        "title": pr["title"],
        "state": state,
        "mergedAt": pr.get("merged_at"),
        "createdAt": pr["created_at"],
        "closedAt": pr.get("closed_at"),
        "url": pr["html_url"],
        "author": {"login": (pr.get("user") or {}).get("login")},
        "isDraft": bool(pr.get("draft")),
        "labels": [{"name": lab.get("name", "")} for lab in pr.get("labels") or []],
        "body": pr.get("body") or "",
        "headRefName": (pr.get("head") or {}).get("ref") or "",
    }


def fetch_prs_rest() -> list[dict]:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    prs: list[dict] = []
    page = 1
    while page <= 10:
        url = f"https://api.github.com/repos/{REPO}/pulls?state=all&per_page=100&page={page}"
        try:
            batch = _rest_get(url, token)
        except urllib.error.HTTPError as exc:
            if exc.code == 401 and token:
                token = None  # stale token: public data needs none
                continue
            raise
        prs.extend(pr_from_rest(pr) for pr in batch)
        if len(batch) < 100:
            break
        page += 1
    return prs


def fetch_prs() -> list[dict]:
    cmd = [
        "gh",
        "pr",
        "list",
        "--repo",
        REPO,
        "--state",
        "all",
        "--limit",
        "500",
        "--json",
        "number,title,state,mergedAt,createdAt,closedAt,url,author,isDraft,labels,body,headRefName",
    ]
    try:
        raw = subprocess.check_output(cmd, text=True, stderr=subprocess.DEVNULL)
        return json.loads(raw)
    except (subprocess.CalledProcessError, FileNotFoundError) as exc:
        print(f"gh pr list unavailable ({exc}); using the GitHub REST API", file=sys.stderr)
    try:
        return fetch_prs_rest()
    except (urllib.error.URLError, OSError, ValueError) as exc:
        print(f"Failed to fetch PRs via the REST API: {exc}", file=sys.stderr)
        if OUT.exists():
            print(f"Keeping existing {OUT}", file=sys.stderr)
            sys.exit(0)
        raise SystemExit(1) from exc


def build_graph(raw: list[dict]) -> dict:
    nodes = []
    for pr in raw:
        when = pr.get("mergedAt") or pr.get("closedAt") or pr.get("createdAt")
        nodes.append(
            {
                "id": pr["number"],
                "number": pr["number"],
                "title": pr["title"],
                "state": status_of(pr),
                "url": pr["url"],
                "createdAt": pr["createdAt"],
                "mergedAt": pr.get("mergedAt"),
                "closedAt": pr.get("closedAt"),
                "when": when,
                "author": (pr.get("author") or {}).get("login") or "unknown",
                "area": classify(pr["title"], pr.get("labels") or [], pr.get("body") or ""),
                "branch": pr.get("headRefName") or "",
                "labels": [lab.get("name") for lab in (pr.get("labels") or [])],
            }
        )
    nodes.sort(key=lambda n: n["when"] or n["createdAt"])

    edges: list[dict] = []
    by_area: dict[str, list] = {}
    for node in nodes:
        by_area.setdefault(node["area"], []).append(node)
    for area, group in by_area.items():
        for left, right in zip(group, group[1:], strict=False):
            edges.append(
                {"source": left["id"], "target": right["id"], "kind": "area-flow", "area": area}
            )

    merged = sorted(
        [n for n in nodes if n["state"] == "MERGED"],
        key=lambda n: n["mergedAt"] or n["when"],
    )
    for left, right in zip(merged, merged[1:], strict=False):
        edges.append({"source": left["id"], "target": right["id"], "kind": "timeline"})

    token_map: dict[str, list[int]] = {}
    for node in nodes:
        for tok in re.findall(r"[a-z0-9']{4,}", node["title"].lower()):
            if tok in STOP:
                continue
            token_map.setdefault(tok, []).append(node["id"])

    related: set[tuple[int, int, str]] = set()
    for tok, ids in token_map.items():
        if not (2 <= len(ids) <= 8):
            continue
        for i in range(len(ids) - 1):
            a, b = ids[i], ids[i + 1]
            key = (min(a, b), max(a, b), "relates")
            if key in related:
                continue
            related.add(key)
            edges.append({"source": a, "target": b, "kind": "relates", "token": tok})

    return {
        "generatedAt": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "repo": REPO,
        "repoUrl": f"https://github.com/{REPO}",
        "counts": {
            "nodes": len(nodes),
            "edges": len(edges),
            "merged": sum(1 for n in nodes if n["state"] == "MERGED"),
            "open": sum(1 for n in nodes if n["state"] == "OPEN"),
            "draft": sum(1 for n in nodes if n["state"] == "DRAFT"),
            "closed": sum(1 for n in nodes if n["state"] == "CLOSED"),
        },
        "areas": sorted({n["area"] for n in nodes}),
        "nodes": nodes,
        "edges": edges,
    }


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    graph = build_graph(fetch_prs())
    OUT.write_text(json.dumps(graph, indent=2) + "\n")
    print(f"Wrote {OUT} — {graph['counts']}")


if __name__ == "__main__":
    main()
