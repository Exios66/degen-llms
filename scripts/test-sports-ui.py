#!/usr/bin/env python3
"""Plays the sports book, the prediction desk and fight night in a browser.

Checks what the engine tests cannot: a tap on a price becomes a paid ticket, a
result reaches the save before anybody watches it and is paid exactly once, a
live ticket can be cashed out, contracts trade and survive a reload, and every
screen fits a phone.

Run with: python3 scripts/test-sports-ui.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from smoke_test_helpers import free_port, serve  # noqa: E402

CHIPS = 25_000
SAVED = """async () => { const { loadSlot } = await import("./js/core.js"); const s = loadSlot(1);
  return { chips: s.wallet.balance, book: s.sportsbookData, stats: s.activityStats }; }"""


def main() -> int:
    from playwright.sync_api import sync_playwright

    port = free_port()
    httpd = serve(port)
    base = f"http://127.0.0.1:{port}/index.html"

    with sync_playwright() as pw:
        browser = pw.chromium.launch()

        def ready(page, view: str) -> None:
            page.goto(f"{base}?slot=1&view={view}", wait_until="load")
            page.wait_for_function("window.__casinoReady === true")

        def visit(view: str, **options):
            page = browser.new_context(**options).new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(base, wait_until="load")
            page.wait_for_function("window.__casinoReady === true")
            page.evaluate(f"""async () => {{ const {{ createSlot }} = await import("./js/core.js"); createSlot(1, {{ playerName: "Ada", chips: {CHIPS} }}); }}""")
            ready(page, view)
            return page, errors

        def done(page, errors, name: str) -> None:
            wide = page.evaluate("document.querySelector('.book').scrollWidth - document.querySelector('.book').clientWidth")
            assert wide <= 0, f"{name} scrolls sideways by {wide}px"
            assert not errors, errors
            page.context.close()
            print(f"PASS {name}")

        def stake_of(page) -> int:
            return int(re.sub(r"\D", "", page.locator(".stake__sum strong").inner_text()))

        def owed(book) -> int:
            return sum(entry["payout"] for entry in book["unpaid"])

        desktop = {"viewport": {"width": 1280, "height": 800}}

        # A single: priced, paid for, decided and saved before it is watched.
        page, errors = visit("sportsbook", **desktop)
        page.locator(".board .odds").first.click()
        stake = stake_of(page)
        page.keyboard.press("b")
        page.locator("text=Your tickets (1)").wait_for()
        assert page.evaluate(SAVED)["chips"] == CHIPS - stake
        page.locator(".board__watch").first.click()
        page.locator(".bug").wait_for()
        saved = page.evaluate(SAVED)
        assert saved["chips"] == CHIPS - stake and not saved["book"]["pending"] and len(saved["book"]["unpaid"]) == 1
        after = CHIPS - stake + owed(saved["book"])

        # Walking out in the middle by closing the tab must not lose or double the pay.
        ready(page, "sportsbook")
        page.locator(".board").wait_for()
        assert page.evaluate(SAVED)["chips"] == after, "a result decided before the reload is paid once"
        ready(page, "sportsbook")
        assert page.evaluate(SAVED)["chips"] == after, "and only once"
        done(page, errors, "a ticket is paid once when the tab closes mid-game")

        # Cash out while it is live, then see the game through.
        page, errors = visit("sportsbook", **desktop)
        page.locator(".board .odds").nth(1).click()
        stake = stake_of(page)
        page.keyboard.press("b")
        page.locator(".board__watch").first.click()
        offer = page.locator(".riding__cash")
        offer.wait_for()
        value = int(re.sub(r"\D", "", offer.inner_text()))
        offer.click()
        sold = int(re.sub(r"\D", "", page.locator(".riding__cashed").inner_text()))
        assert sold > 0 and abs(sold - value) <= value, (sold, value)
        assert page.evaluate(SAVED)["chips"] == CHIPS - stake + sold
        page.keyboard.press("s")
        page.locator(".watch__headline:has-text('You ')").wait_for()
        assert page.evaluate(SAVED)["chips"] == CHIPS - stake + sold, "a sold ticket is not paid again at the end"
        done(page, errors, "a live ticket can be cashed out once")

        # A parlay takes one pick an event, and walks from leg to leg.
        page, errors = visit("sportsbook", **desktop)
        tiles = page.locator(".board__card")
        tiles.nth(0).locator(".odds").nth(0).click()
        tiles.nth(0).locator(".odds").nth(2).click()
        page.locator(".slip__form [data-id=parlay]").click()
        assert "one pick from each event" in page.locator(".slip__problem").inner_text()
        assert page.locator(".slip__place").is_disabled()
        page.locator(".slip__picks .icon-btn").first.click()
        tiles.nth(1).locator(".odds").nth(1).click()
        page.locator(".slip__form [data-id=parlay]").click()
        page.locator(".slip__place").click()
        page.locator(".book__tabs [data-id=tickets]").click()
        assert page.locator(".paper li").count() == 2
        page.locator(".paper__watch").click()
        page.keyboard.press("s")
        page.locator(".watch__headline:has-text('parlay'), .watch__headline:has-text('You lose')").first.wait_for()
        done(page, errors, "a parlay is written and watched leg by leg")

        # The four price formats, on the same bet.
        page, errors = visit("sportsbook", **desktop)
        first = page.locator(".board .odds strong").first
        shown = []
        for style in ("american", "decimal", "fractional", "implied"):
            page.locator(f".game__top [data-id={style}]").click()
            shown.append(first.inner_text())
        for text, pattern in zip(shown, (r"[+-]\d+", r"\d+\.\d\d", r"\d+/\d+", r"\d+\.\d%"), strict=True):
            assert re.fullmatch(pattern, text), shown
        done(page, errors, "prices read in four formats")

        # A contract: bought, kept over a reload, sold back.
        page, errors = visit("sportsbook-prediction", **desktop)
        page.locator(".question:has-text('traded') .odds--yes").first.click()
        stake = stake_of(page)
        page.keyboard.press("b")
        page.locator(".holdings li").wait_for()
        assert page.evaluate(SAVED)["chips"] == CHIPS - stake
        ready(page, "sportsbook-prediction")
        page.locator(".holdings li").wait_for()
        page.locator(".holdings .btn").click()
        page.locator(".holdings li").wait_for(state="detached")
        saved = page.evaluate(SAVED)
        assert CHIPS - stake < saved["chips"] < CHIPS and not saved["book"]["predictions"]["positions"], "selling straight back costs the spread"
        done(page, errors, "a contract survives a reload and sells at the desk's price")

        # Leaving with a ticket open asks first, then hands the stake back.
        page, errors = visit("sportsbook", **desktop)
        page.locator(".board .odds").first.click()
        page.keyboard.press("b")
        page.locator("text=Your tickets (1)").wait_for()
        page.keyboard.press("Escape")
        page.locator("dialog[open] .btn:has-text('Leave')").click()
        page.locator(".book").wait_for(state="detached")
        saved = page.evaluate(SAVED)
        assert saved["chips"] == CHIPS and not saved["book"]["pending"]
        assert not errors, errors
        page.context.close()
        print("PASS leaving returns the stake of an open ticket")

        # Fight night, and every screen again on a phone.
        phone = {"viewport": {"width": 390, "height": 844}, "has_touch": True, "is_mobile": True}
        for name, options in (("a desk", desktop), ("a phone", phone)):
            page, errors = visit("fight-night", **options)
            page.locator(".fight-prices .odds").first.click()
            if options is phone:
                page.locator(".sheet__handle").click()
            stake = stake_of(page)
            page.locator(".slip__place").click()
            page.locator(".poster__go .btn").click()
            page.locator(".pitch--ring canvas, .flat-ring__face").first.wait_for(state="attached")
            saved = page.evaluate(SAVED)
            page.locator(".watch__dock .btn:has-text('Skip')").click()
            page.locator(".watch__headline:has-text('You '), .watch__headline:has-text('push')").first.wait_for()
            assert page.evaluate(SAVED)["chips"] == saved["chips"] + owed(saved["book"])
            done(page, errors, f"a bout is bet, fought and paid on {name}")

        for view in ("sportsbook", "sportsbook-prediction", "sportsbook-settle"):
            page, errors = visit(view, **phone)
            page.locator(".book__tabs").wait_for()
            page.wait_for_timeout(500)
            done(page, errors, f"{view} fits a phone")

        browser.close()
    httpd.shutdown()
    print("sports: all browser checks passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
