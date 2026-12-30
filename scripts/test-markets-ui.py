#!/usr/bin/env python3
"""Plays the lottery counter and the trading desk in a browser, on a mouse and on a phone.

Checks what the engine tests cannot: foil comes off under a real drag, the
keyboard can do everything the pointer can, prizes and stakes reach the save
before any animation, and an open position survives a reload.

Run with: python3 scripts/test-markets-ui.py
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from smoke_test_helpers import free_port, serve  # noqa: E402

CHIPS = 25_000
SAVED = """async () => { const { loadSlot } = await import("./js/core.js"); const s = loadSlot(1);
  return { chips: s.wallet.balance, desk: s.tradingDeskData, stats: s.activityStats }; }"""


def main() -> int:
    from playwright.sync_api import sync_playwright

    port = free_port()
    httpd = serve(port)
    base = f"http://127.0.0.1:{port}/index.html"

    with sync_playwright() as pw:
        browser = pw.chromium.launch()

        def visit(view: str, **options):
            context = browser.new_context(**options)
            page = context.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(base, wait_until="load")
            page.wait_for_function("window.__casinoReady === true")
            page.evaluate(f"""async () => {{ const {{ createSlot }} = await import("./js/core.js"); createSlot(1, {{ playerName: "Ada", chips: {CHIPS} }}); }}""")
            page.goto(f"{base}?slot=1&view={view}", wait_until="load")
            page.wait_for_function("window.__casinoReady === true")
            return page, errors

        def done(page, errors, name: str) -> None:
            wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert wide <= 0, f"{name} scrolls sideways by {wide}px"
            assert not errors, errors
            page.context.close()
            print(f"PASS {name}")

        # A scratch ticket, rubbed clear with the mouse.
        page, errors = visit("lottery", viewport={"width": 1280, "height": 800})
        page.locator('.lottery-ticket-card:has-text("Gold Rush")').click()
        page.keyboard.press("b")
        page.locator(".scratch__play.is-live").wait_for()
        paid = page.evaluate(SAVED)["chips"]
        assert "Rub the foil" in page.locator(".lottery__status").inner_text()
        assert page.locator(".scratch__cell:not([aria-hidden])").count() == 0, "a spot can be read before it is scratched"
        foil = page.locator(".scratch__foil").bounding_box()
        page.mouse.move(foil["x"] + 6, foil["y"] + 12)
        page.mouse.down()
        rows = 11
        for row in range(rows):
            y = foil["y"] + 12 + row * (foil["height"] - 24) / (rows - 1)
            left, right = foil["x"] + 6, foil["x"] + foil["width"] - 6
            for x in ((left, right) if row % 2 == 0 else (right, left)):
                page.mouse.move(x, y, steps=8)
        page.mouse.up()
        page.locator(".scratch__play.is-done").wait_for(timeout=4000)
        assert page.locator(".scratch__cell[aria-hidden]").count() == 0
        news = page.locator(".lottery__status").inner_text()
        won = int(news.split("$")[1].split()[0].rstrip(",").replace(",", "")) if "$" in news else 0
        assert paid == CHIPS - 5 + won, f"{news!r}, but the save already held {paid}"
        assert page.evaluate(SAVED)["chips"] == paid, "revealing a ticket must not pay it again"
        done(page, errors, "a scratch ticket opens under a dragged pointer and is paid once")

        # The same by keyboard, then the prize table and the wallet.
        page, errors = visit("lottery", viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="reduce")
        page.locator('.lottery-ticket-card:has-text("Diamond Vault")').click()
        page.keyboard.press("b")
        page.keyboard.press("s")
        assert page.locator(".scratch__cell.is-open").count() == 1
        page.keyboard.press("r")
        page.locator(".scratch__play.is-done").wait_for()
        page.locator(".lottery__turn").click()
        assert "74%" in page.locator(".scratch__back").inner_text()
        page.locator(".lottery__wallet").click()
        assert "1 ticket checked" in page.locator(".lottery-wallet").inner_text()
        page.keyboard.press("Escape")
        page.keyboard.press("0")
        page.locator(".lottery__rack").first.wait_for()
        done(page, errors, "a scratch ticket can be played from the keyboard on a phone")

        # Two lines on one Mega draw, with the grid, left in the middle of the draw.
        page, errors = visit("lottery", viewport={"width": 1280, "height": 800})
        page.locator('.lottery-ticket-card:has-text("Mandalay Mega")').click()
        page.locator('.slip__grid [aria-pressed="true"]').first.click()
        assert "Finish line A" in page.locator(".lottery__dock .btn.primary").inner_text()
        page.keyboard.press("q")
        page.keyboard.press("a")
        page.keyboard.press("b")
        page.locator(".lottery__dock .btn:has-text('Skip')").wait_for()
        settled = page.evaluate(SAVED)["chips"]
        assert settled >= CHIPS - 10
        page.keyboard.press("0")
        page.locator(".lottery__rack").first.wait_for()
        assert "unfinished ticket" in page.locator("body").inner_text()
        page.keyboard.press("0")
        page.wait_for_timeout(200)
        after = page.evaluate(SAVED)
        assert after["chips"] == settled, "leaving a draw changed what it paid"
        done(page, errors, "leaving a draw half way neither loses nor repeats its result")

        # A position is paid for, saved, and still there after a reload.
        page, errors = visit("trading-desk", viewport={"width": 1280, "height": 800})
        page.locator(".trading__buy").wait_for()
        page.locator('.watchlist__row:has-text("TSLA")').click()
        page.keyboard.press("b")
        page.locator(".holding").wait_for()
        saved = page.evaluate(SAVED)
        cost = saved["desk"]["positions"][0]["cost"]
        assert saved["chips"] == CHIPS - cost
        page.wait_for_timeout(1600)
        page.locator('.trading__speed [data-speed="0"]').click()
        tick = page.evaluate(SAVED)["desk"]["market"]["tick"]
        assert tick >= 2, "the market has to be saved while a position is open"
        page.goto(f"{base}?slot=1&view=trading-desk", wait_until="load")
        page.locator(".holding").wait_for()
        assert page.locator(".trading__quote h2").inner_text() == "TSLA"
        page.locator('.trading__speed [data-speed="0"]').click()
        page.keyboard.press("c")
        assert page.locator(".holding").count() == 0
        saved = page.evaluate(SAVED)
        assert saved["desk"]["market"]["tick"] >= tick, "a reload took prices back"
        assert saved["chips"] == CHIPS + saved["desk"]["blotter"][0]["pnl"]
        done(page, errors, "a position is saved, survives a reload and closes at the market")

        # A one-day option runs to the bell on a phone and settles by itself.
        page, errors = visit("trading-desk", viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="reduce")
        page.locator(".trading__buy").wait_for()
        page.locator(".trading__ticket .tabs button", has_text="Put").click()
        page.locator('.trading__ticket [data-id="1"]').click()
        page.locator(".trading__buy").click()
        page.locator(".trading__dock .btn", has_text="Run to the bell").click()
        page.wait_for_function("document.querySelectorAll('.holding').length === 0")
        saved = page.evaluate(SAVED)
        last = saved["desk"]["blotter"][0]
        assert last["kind"] == "Expired" and saved["chips"] == CHIPS + last["pnl"], (last, saved["chips"])
        said = page.locator(".trading__status").inner_text()
        assert ("win" if last["pnl"] > 0 else "lose" if last["pnl"] < 0 else "stake back") in said, (last["pnl"], said)
        page.keyboard.press("0")
        page.wait_for_timeout(200)
        assert page.evaluate(SAVED)["stats"]["trading_desk"]["netWinnings"] == last["pnl"]
        done(page, errors, "an option expires at the bell and the visit is booked once")

        # A three-week option can be run to its last day in one press, or stopped on the way.
        page, errors = visit("trading-desk", viewport={"width": 1280, "height": 800})
        page.locator('.trading__ticket [data-id="21"]').click()
        assert page.locator(".trading__dock .btn", has_text="Run to expiry").is_hidden(), "nothing is held yet"
        page.keyboard.press("b")
        page.keyboard.press("e")
        page.locator(".trading__dock .btn", has_text="Stop the clock").click()
        page.locator(".trading__dock .btn", has_text="Run to expiry").wait_for()
        assert page.locator(".holding").count() == 1, "stopping the clock must not end the position"
        page.keyboard.press("e")
        page.wait_for_function("document.querySelectorAll('.holding').length === 0", timeout=60000)
        saved = page.evaluate(SAVED)
        last = saved["desk"]["blotter"][0]
        assert last["kind"] == "Expired" and saved["chips"] == CHIPS + last["pnl"], (last, saved["chips"])
        assert saved["desk"]["market"]["tick"] >= 21 * 78
        done(page, errors, "a three-week option runs to expiry in one press and the clock can be stopped")

        browser.close()
    httpd.shutdown()
    print("\nAll lottery and trading screens passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
