#!/usr/bin/env python3
"""Render and publish the degen-llms Quarto docs site to Posit Connect Cloud.

Updates the content id recorded in ``_publish.yml``. As a safety guard it only
ever updates ids on ``ALLOWED_CONTENT_IDS``; any other id (for example one
edited into ``_publish.yml`` by mistake) is refused, so other content on the
same account cannot be overwritten. ``--force-new`` creates a brand-new content
item instead; add its id to the allowlist before updating it later.

Auth:
  - env POSIT_CONNECT_CLOUD_REFRESH_TOKEN / ACCESS_TOKEN (+ optional ACCOUNT_ID,
    ACCOUNT_NAME), or ~/.config/posit-connect-cloud.env with the same keys, or
  - device-code OAuth (prints URL + code; polls until approved)
Tokens from a refresh or OAuth are cached in
``$XDG_CONFIG_HOME/posit-connect-cloud/tokens.json`` (default ``~/.config``),
mode 0600 in a 0700 directory.

See dev-notes/posit-publish.md.
"""

from __future__ import annotations

import argparse
import io
import json
import os
import shutil
import subprocess
import tarfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Posit account to publish under when the login can see several.
ACCOUNT_NAME = os.environ.get("POSIT_CONNECT_CLOUD_ACCOUNT_NAME", "jackjburleson")
# The only existing content this script may update: the degen-llms docs site.
ALLOWED_CONTENT_IDS = frozenset({"019f9a67-d5c9-226b-b6b1-a86d1655be69"})
DEFAULT_TITLE = "The Mandalay Bay — degen-llms"
API = "https://api.connect.posit.cloud/v1"
AUTH_HOST = "login.posit.cloud"
CLIENT_ID = "quarto-cli"
SCOPE = "vivid"
PUBLISH_YML = ROOT / "_publish.yml"
# OAuth tokens are cached per user (0700 dir, 0600 file), never in shared /tmp.
TOKEN_CACHE = (
    Path(os.environ.get("XDG_CONFIG_HOME") or Path.home() / ".config")
    / "posit-connect-cloud"
    / "tokens.json"
)


def _log(msg: str) -> None:
    print(msg, flush=True)


def run(cmd: list[str], *, cwd: Path = ROOT) -> None:
    _log("$ " + " ".join(cmd))
    subprocess.run(cmd, cwd=cwd, check=True)


def ensure_quarto() -> None:
    if shutil.which("quarto") is None:
        raise SystemExit("quarto not on PATH; install Quarto ≥ 1.10")
    out = subprocess.check_output(["quarto", "--version"], text=True).strip()
    _log(f"quarto {out}")


def render_site() -> Path:
    ensure_quarto()
    env = os.environ.copy()
    env["PYTHONPATH"] = str(ROOT) + os.pathsep + env.get("PYTHONPATH", "")
    _log("$ PYTHONPATH=… quarto render")
    subprocess.run(["quarto", "render"], cwd=ROOT, check=True, env=env)
    site = ROOT / "_site"
    if not (site / "index.html").is_file():
        raise SystemExit("quarto render did not produce _site/index.html")
    return site


def post_form(url: str, data: dict[str, str]) -> dict:
    body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read().decode())


def save_tokens(tok: dict, path: Path | None = None) -> Path:
    """Write the token response readable by the current user only."""
    path = path or TOKEN_CACHE
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(path.parent, 0o700)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        os.fchmod(fd, 0o600)  # O_CREAT's mode does not apply to an existing file
        os.write(fd, json.dumps(tok, indent=2).encode("utf-8"))
    finally:
        os.close(fd)
    return path


def device_auth() -> dict:
    auth = post_form(
        f"https://{AUTH_HOST}/oauth/device/authorize",
        {"scope": SCOPE, "client_id": CLIENT_ID},
    )
    _log("=" * 72)
    _log("AUTHORIZE NOW (Posit Connect Cloud)")
    _log("=" * 72)
    _log(f"URL:  {auth['verification_uri_complete']}")
    _log(f"CODE: {auth['user_code']}")
    _log("=" * 72)
    interval = max(int(auth.get("interval", 5)), 5)
    expires = int(auth.get("expires_in", 1800))
    start = time.time()
    while True:
        if time.time() - start > expires:
            raise SystemExit("Device authorization timed out.")
        try:
            tok = post_form(
                f"https://{AUTH_HOST}/oauth/token",
                {
                    "scope": SCOPE,
                    "client_id": CLIENT_ID,
                    "grant_type": "urn:ietf:params:oauth:grant-type:device_code",
                    "device_code": auth["device_code"],
                },
            )
            _log(f"Authorized after {time.time() - start:.0f}s")
            save_tokens(tok)
            return tok
        except urllib.error.HTTPError as e:
            raw = e.read().decode()
            try:
                code = json.loads(raw).get("error", raw)
            except ValueError:
                code = raw.strip()
            if code == "authorization_pending":
                time.sleep(interval)
                continue
            if code == "slow_down":
                interval += 5
                time.sleep(interval)
                continue
            raise SystemExit(f"OAuth error: {code}") from e


def refresh_access(refresh_token: str) -> str | None:
    """Trade a refresh token for a live access token, or None if it is spent."""
    try:
        tok = post_form(
            f"https://{AUTH_HOST}/oauth/token",
            {
                "grant_type": "refresh_token",
                "refresh_token": refresh_token,
                "client_id": CLIENT_ID,
                "scope": SCOPE,
            },
        )
    except urllib.error.HTTPError as e:
        _log(f"Refresh token rejected ({e.code}); falling back")
        return None
    save_tokens(tok)
    return tok.get("access_token")


def usable(access: str) -> bool:
    """Cheap probe — access tokens expire between runs, refresh tokens do not."""
    req = urllib.request.Request(
        f"{API}/accounts?has_user_role=true",
        headers={"Accept": "application/json", "Authorization": f"Bearer {access}"},
    )
    try:
        with urllib.request.urlopen(req):
            return True
    except urllib.error.HTTPError:
        return False


def _load_dotenv_file(path: Path) -> None:
    """Load KEY=VALUE lines into os.environ if the key is not already set."""
    if not path.is_file():
        return
    try:
        for raw in path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, val = line.partition("=")
            key = key.strip()
            if not key or key in os.environ:
                continue
            os.environ[key] = val.strip().strip('"').strip("'")
        _log(f"Loaded credentials from {path}")
    except OSError as exc:
        _log(f"Could not read {path}: {exc}")


def load_tokens() -> str:
    # Prefer environment variables; fall back to a local dotenv from a prior OAuth.
    _load_dotenv_file(Path.home() / ".config" / "posit-connect-cloud.env")
    cached = TOKEN_CACHE
    access = os.environ.get("POSIT_CONNECT_CLOUD_ACCESS_TOKEN")
    if access and usable(access):
        _log("Using POSIT_CONNECT_CLOUD_ACCESS_TOKEN")
        return access
    for source, refresh in (
        ("POSIT_CONNECT_CLOUD_REFRESH_TOKEN", os.environ.get("POSIT_CONNECT_CLOUD_REFRESH_TOKEN")),
        (str(cached), _cached_refresh(cached)),
    ):
        if not refresh:
            continue
        fresh = refresh_access(refresh)
        if fresh:
            _log(f"Refreshed access token via {source}")
            return fresh
    if cached.is_file():
        tok = json.loads(cached.read_text(encoding="utf-8"))
        if tok.get("access_token") and usable(tok["access_token"]):
            _log(f"Using {cached}")
            return tok["access_token"]
    return device_auth()["access_token"]


def _cached_refresh(cached: Path) -> str | None:
    if not cached.is_file():
        return None
    try:
        return json.loads(cached.read_text(encoding="utf-8")).get("refresh_token")
    except json.JSONDecodeError:
        return None


def api(
    method: str,
    path: str,
    access: str,
    body: dict | None = None,
) -> dict | None:
    data = None if body is None else json.dumps(body).encode()
    headers = {"Accept": "application/json", "Authorization": f"Bearer {access}"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(f"{API}/{path}", data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw.decode()) if raw else None
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{method} {path} → {e.code}: {e.read().decode()[:800]}") from e


def assert_writable_account(access: str) -> str:
    accounts = api("GET", "accounts?has_user_role=true", access) or {}
    rows = accounts.get("data") or []
    names = [a.get("name") for a in rows]
    _log(f"Authorized accounts: {names}")
    for a in rows:
        if a.get("name") == ACCOUNT_NAME:
            return a["id"]
    env_id = os.environ.get("POSIT_CONNECT_CLOUD_ACCOUNT_ID")
    if env_id:
        return env_id
    if not rows:
        raise SystemExit("No publishable Posit accounts for this login.")
    _log(f"WARNING: '{ACCOUNT_NAME}' not in account list; using {rows[0].get('name')}")
    return rows[0]["id"]


def assert_allowed_content_id(content_id: str, *, created: frozenset[str] = frozenset()) -> None:
    """Refuse to touch any content id that is not this project's docs site."""
    if content_id in ALLOWED_CONTENT_IDS or content_id in created:
        return
    raise SystemExit(
        f"Refusing to publish to content id {content_id!r}: it is not in ALLOWED_CONTENT_IDS "
        f"in {Path(__file__).name}. Fix _publish.yml or add the id to the allowlist."
    )


def read_publish_yml() -> str | None:
    if not PUBLISH_YML.is_file():
        return None
    text = PUBLISH_YML.read_text(encoding="utf-8")
    for line in text.splitlines():
        # The writer emits the id as a list item ("- id: …"), so accept both forms;
        # missing it here silently creates a duplicate content item.
        line = line.strip().lstrip("-").strip()
        if line.startswith("id:"):
            value = line.split(":", 1)[1].strip().strip('"').strip("'")
            if value:
                return value
    return None


def write_publish_yml(content_id: str, ui_url: str) -> None:
    PUBLISH_YML.write_text(
        (
            "- source: project\n"
            "  posit-connect-cloud:\n"
            f"    - id: {content_id}\n"
            f"      url: {ui_url}\n"
        ),
        encoding="utf-8",
    )
    _log(f"Wrote {PUBLISH_YML} → {content_id}")


def make_bundle(site: Path) -> bytes:
    buf = io.BytesIO()
    files = sorted(p for p in site.rglob("*") if p.is_file())
    manifest = {
        "version": 1,
        "locale": "en_US",
        "platform": "4.0.0",
        "metadata": {"appmode": "static", "primary_rmd": None, "primary_html": "index.html"},
        "packages": None,
        "files": {p.relative_to(site).as_posix(): {"checksum": ""} for p in files},
        "users": None,
    }
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        man = json.dumps(manifest).encode()
        info = tarfile.TarInfo("manifest.json")
        info.size = len(man)
        tar.addfile(info, io.BytesIO(man))
        for p in files:
            tar.add(p, arcname=p.relative_to(site).as_posix())
    return buf.getvalue()


def create_content(access: str, account_id: str, title: str) -> dict:
    body = {
        "account_id": account_id,
        "title": title,
        "next_revision": {
            "source_type": "bundle",
            "content_type": "static",
            "app_mode": "static",
            "primary_file": "index.html",
        },
        "secrets": [],
    }
    created = api("POST", "contents", access, body) or {}
    content_id = created.get("id")
    if not content_id:
        raise SystemExit(f"createContent returned no id: {created}")
    _log(f"Created NEW content id={content_id}")
    _log(f"Add {content_id} to ALLOWED_CONTENT_IDS before updating it in a later run.")
    return created


def update_content_bundle(access: str, content_id: str) -> dict:
    assert_allowed_content_id(content_id)
    updated = api(
        "PATCH",
        f"contents/{content_id}?new_bundle=true",
        access,
        {
            "secrets": [],
            "revision_overrides": {"primary_file": "index.html", "app_mode": "static"},
        },
    ) or {}
    return updated


def upload_and_publish(
    access: str, content: dict, site: Path, *, created: frozenset[str] = frozenset()
) -> dict:
    content_id = content["id"]
    assert_allowed_content_id(content_id, created=created)

    rev = content.get("next_revision") or content.get("current_revision") or {}
    upload_url = rev.get("source_bundle_upload_url")
    if not upload_url:
        # After create, next_revision should have the URL; after PATCH too.
        refreshed = api("GET", f"contents/{content_id}", access) or {}
        rev = refreshed.get("next_revision") or refreshed.get("current_revision") or {}
        upload_url = rev.get("source_bundle_upload_url")
    if not upload_url:
        raise SystemExit(f"No upload URL for content {content_id}: {rev}")

    bundle = make_bundle(site)
    _log(f"Uploading bundle ({len(bundle)} bytes)")
    req = urllib.request.Request(
        upload_url,
        data=bundle,
        method="POST",
        headers={"Content-Type": "application/gzip"},
    )
    with urllib.request.urlopen(req) as r:
        _log(f"upload_status {r.status}")

    req = urllib.request.Request(
        f"{API}/contents/{content_id}/publish",
        method="POST",
        headers={"Accept": "application/json", "Authorization": f"Bearer {access}"},
    )
    with urllib.request.urlopen(req) as r:
        _log(f"publish_http {r.status}")
        r.read()

    share_fallback = f"https://{content_id}.share.connect.posit.cloud/"
    ui_url = f"https://connect.posit.cloud/{ACCOUNT_NAME}/content/{content_id}"
    for i in range(60):
        content = api("GET", f"contents/{content_id}", access) or {}
        rev = content.get("current_revision") or {}
        result = rev.get("publish_result")
        status = rev.get("status") or rev.get("state")
        url = rev.get("url")
        _log(f"poll[{i}] status={status} result={result} url={url}")
        if result == "success" or status == "published":
            return {
                "content": content,
                "content_id": content_id,
                "share_url": url or share_fallback,
                "ui_url": ui_url,
            }
        if result and result not in {"success", "running", None}:
            raise SystemExit(
                f"Publish failed: {rev.get('publish_error_code')} {rev.get('publish_error_args')}"
            )
        time.sleep(3)
    raise SystemExit("Timed out waiting for publish success")


def verify_live(
    share_url: str, *, expect_substrings: list[str], screenshot: Path | None = None
) -> None:
    req = urllib.request.Request(share_url, headers={"User-Agent": "degen-llms-posit-publish/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        html = r.read().decode("utf-8", "replace")
        code = r.status
    if code != 200:
        raise SystemExit(f"Live verify HTTP {code}")
    missing = [s for s in expect_substrings if s not in html]
    if missing:
        raise SystemExit(f"Live page missing expected strings: {missing}")
    _log(f"Live verification OK ({len(html)} bytes): {share_url}")
    if screenshot is None:
        return
    try:
        from playwright.sync_api import sync_playwright

        screenshot.parent.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.goto(share_url, wait_until="networkidle", timeout=90000)
            page.screenshot(path=str(screenshot), full_page=False)
            browser.close()
        _log(f"Screenshot → {screenshot}")
    except Exception as exc:  # noqa: BLE001
        _log(f"Screenshot skipped: {exc}")


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--skip-render", action="store_true", help="Publish existing _site/")
    p.add_argument("--title", default=DEFAULT_TITLE, help="Title for NEW content creation")
    p.add_argument(
        "--force-new",
        action="store_true",
        help="Always create a new content instance (ignore _publish.yml)",
    )
    p.add_argument(
        "--expect",
        action="append",
        default=[],
        help="Substring that must appear on the live share page (repeatable)",
    )
    p.add_argument(
        "--screenshot",
        type=Path,
        default=None,
        help="Save a screenshot of the live share page here (needs Playwright)",
    )
    args = p.parse_args(argv)

    existing_id = None if args.force_new else read_publish_yml()
    if existing_id:
        # Fail fast, before rendering or authenticating.
        assert_allowed_content_id(existing_id)

    if not args.skip_render:
        site = render_site()
    else:
        site = ROOT / "_site"
        if not (site / "index.html").is_file():
            raise SystemExit("_site/index.html missing; refuse --skip-render")

    access = load_tokens()
    account_id = assert_writable_account(access)
    _log(f"Using account_id={account_id}")

    created: frozenset[str] = frozenset()
    if existing_id:
        _log(f"Updating existing content {existing_id}")
        content = update_content_bundle(access, existing_id)
        content["id"] = existing_id
    else:
        content = create_content(access, account_id, args.title)
        created = frozenset({content["id"]})

    result = upload_and_publish(access, content, site, created=created)
    write_publish_yml(result["content_id"], result["ui_url"])
    # _quarto.yml site-url is maintained by hand (the public share URL); this
    # script deliberately does not rewrite it.

    expect = list(args.expect) or ["The Mandalay Bay", "Chip Economy", "Resort walk"]
    verify_live(result["share_url"], expect_substrings=expect, screenshot=args.screenshot)

    out = {**result, "account": ACCOUNT_NAME}
    Path("/tmp/posit-publish-result.json").write_text(json.dumps(out, indent=2, default=str))
    _log("UI_URL " + result["ui_url"])
    _log("SHARE_URL " + result["share_url"])
    _log("CONTENT_ID " + result["content_id"])
    _log("DONE")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
