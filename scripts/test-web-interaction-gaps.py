#!/usr/bin/env python3
"""Browser regressions for interaction gaps the walkthrough suites leave open.

Covers confirmed defects (the terminal cases are listed at the bottom):
  * the Konami easter egg was unreachable because the walk swallowed
    arrow keys (it now tracks them on the window event);
  * save creation accepted negative/huge starting chips and threw an uncaught
    ChipWallet error instead of rejecting the form;
  * the RPG's hosted High Limit Salon offered blackjack, hold'em, and roulette
    entries the host had no renderer for, so the screen closed instantly;
  * web terminal: junk ?chips= crashed boot; bare ?view= links were dropped and
    unknown views fell through to the hub; number keys did nothing and focus
    fell to <body> after every render; Velvet Ledger results vanished on
    re-render; "Exit without playing" stranded the visitor; the blackjack
    betting prompt had no Leave button; there was no in-app guide or project
    credits; and 404.html lost its styles under nested URLs. The parody
    disclaimer must stay legible (AA contrast, 12px on phones) and the active
    game tab's underline must not run under the separator before it;
  * a guest's chips must cross between the casino and the walk in one tab,
    while a plain guest link always starts fresh; and a hand, throw or spin cut
    off by a reload must be explained, with its amount, on the next visit;
  * a phone must be told what to tap, never which key to press.

Run with: python3 scripts/test-web-interaction-gaps.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from smoke_test_helpers import free_port, serve  # noqa: E402

IGNORED = ("favicon", "ERR_CONNECTION", "Failed to load resource: net::ERR", "AudioContext")


def parse_rgb(css: str) -> tuple[float, float, float]:
    """'rgb(1, 2, 3)' or 'rgba(1, 2, 3, 1)' -> (1, 2, 3)."""
    parts = css[css.index("(") + 1 : css.index(")")].split(",")
    return tuple(float(p) for p in parts[:3])  # type: ignore[return-value]


def contrast(fg: tuple[float, float, float], bg: tuple[float, float, float]) -> float:
    """WCAG 2 contrast ratio between two sRGB colors."""
    def lum(rgb: tuple[float, float, float]) -> float:
        lin = [c / 255 / 12.92 if c / 255 <= 0.03928 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in rgb]
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
    hi, lo = sorted((lum(fg), lum(bg)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def main() -> int:
    from playwright.sync_api import sync_playwright

    port = free_port()
    httpd = serve(port)
    base = f"http://127.0.0.1:{port}"
    failures: list[str] = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--disable-webgl"])

        def new_page():
            context = browser.new_context()
            page = context.new_page()
            errors: list[str] = []
            page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}")
                    if m.type == "error" and not any(i in m.text for i in IGNORED) else None)
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            return context, page, errors

        def step(name: str, ok: bool, detail: str, errors: list[str]) -> None:
            for err in errors:
                failures.append(f"{name}: {err}")
            if not ok:
                failures.append(f"{name}: {detail}")
            print(f"  gap/{name:<28} {'FAIL' if not ok or errors else 'ok'}")
            errors.clear()

        # ── Arcade: one coin a run, keys stay in the cabinet, quitting pays ──
        context, page, errors = new_page()
        page.goto(f"{base}/index.html?guest=1&chips=500&view=arcade-menu", wait_until="load")
        page.wait_for_function("window.__casinoReady === true", timeout=20000)
        chips = lambda: int(page.inner_text('[data-tally="chips"]').replace("$", "").replace(",", ""))  # noqa: E731
        page.keyboard.press("2")
        page.wait_for_selector(".arcade-overlay--open .cab__play", timeout=5000)
        covered = page.evaluate("""() => {
            const r = document.querySelector('.cab__leave').getBoundingClientRect();
            return !document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.cab__leave');
        }""")
        free = chips()
        focused = page.evaluate("document.activeElement.classList.contains('cab__play')")
        page.keyboard.press("Enter")
        page.wait_for_function("document.querySelector('[data-tally=chips]').isConnected && document.querySelector('.cab').dataset.state === 'play'")
        page.wait_for_function("document.querySelector('.hud').textContent.includes('$490')", timeout=8000)
        for key in ("Space", "Enter", "1", "3", "0", "Space", "Enter"):
            page.keyboard.press(key)
        one_coin = page.inner_text(".hud .chip-line") == "Floor chips: $490" and page.inner_text(".cab__title") == "Neon Invaders"
        page.keyboard.press("Escape")
        paused = page.inner_text(".cab__card h3")
        page.keyboard.press("Escape")
        resumed = page.evaluate("document.querySelector('.cab').dataset.state")
        page.keyboard.press("p")
        page.click("text=End this run")
        page.wait_for_selector(".cab__score", timeout=5000)
        page.keyboard.press("Enter")
        page.wait_for_function("!document.querySelector('.cab')", timeout=5000)
        after = chips()
        inert = page.evaluate("document.getElementById('app').inert")
        step("arcade-one-coin-a-run",
             not covered and free == 500 and focused and one_coin and paused == "Paused" and resumed == "play" and 490 <= after <= 495 and not inert,
             f"covered={covered} free={free} focused={focused} one_coin={one_coin} paused={paused} resumed={resumed} after={after} inert={inert}", errors)
        context.close()

        # ── Konami egg: real arrow-key presses must reach the tracker ────────
        context, page, errors = new_page()
        page.goto(f"{base}/rpg/index.html?guest=1&chips=500000&archetype=high_roller", wait_until="load")
        page.wait_for_function("window.__rpgReady === true", timeout=20000)
        page.wait_for_timeout(1500)
        page.evaluate("() => { const d = window.__rpg.dialogue; if (d.isActive()) d.close(); }")
        for key in ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft",
                    "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]:
            page.keyboard.press(key)
            page.wait_for_timeout(40)
        eggs = page.evaluate("() => Object.keys(window.__rpg.session.ensureRpgState().eggs ?? {})")
        step("konami-discovers-egg", "konami_mode" in eggs, f"eggs={eggs}", errors)
        page.evaluate("() => { window.__rpg.menu.close(); window.__rpg.menu.open('eggs'); }")
        page.wait_for_timeout(150)
        secrets = page.inner_text("#menu-overlay")
        step("konami-secrets-page", "Retro palette" in secrets, "Secrets page did not reveal the egg", errors)
        context.close()

        # ── Save creation rejects out-of-range starting chips ────────────────
        context, page, errors = new_page()
        dialogs: list[str] = []
        page.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))

        def form_error() -> str:
            shown = page.locator("#app .error:visible")
            return shown.first.inner_text() if shown.count() else ""

        page.goto(f"{base}/index.html?slot=5&new=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("input[type=number]").fill("-50")
        page.click("button:has-text('Start your visit')")
        page.wait_for_timeout(250)
        title = page.locator("#app .banner h1").inner_text()
        step("save-rejects-negative",
             title.startswith("New save") and "Starting chips" in form_error() and not dialogs,
             f"title={title!r} error={form_error()!r} dialogs={dialogs}", errors)

        page.locator("input[type=number]").fill("999999999")
        page.click("button:has-text('Start your visit')")
        page.wait_for_timeout(250)
        title = page.locator("#app .banner h1").inner_text()
        step("save-rejects-infinite-roll",
             title.startswith("New save") and "Starting chips" in form_error() and not dialogs,
             f"title={title!r} error={form_error()!r} dialogs={dialogs}", errors)

        page.locator("input[type=number]").fill("2500")
        page.click("button:has-text('Start your visit')")
        page.wait_for_timeout(350)
        chips = page.locator(".chip-line").first.inner_text()
        step("save-accepts-valid-range",
             chips == "Floor chips: $2,500" and not dialogs,
             f"dialogs={dialogs} chips={chips!r}", errors)
        page.evaluate("async () => { const core = await import('/js/core.js'); core.deleteSlot(5); }")
        context.close()

        # ── RPG hosted salon tables must render, not close the screen ───────
        context, page, errors = new_page()
        page.goto(f"{base}/rpg/index.html?guest=1&chips=500000&archetype=high_roller", wait_until="load")
        page.wait_for_function("window.__rpgReady === true", timeout=20000)
        page.wait_for_timeout(1500)
        page.evaluate("() => { const d = window.__rpg.dialogue; if (d.isActive()) d.close(); }")

        for index, label in [(1, "blackjack-menu"), (2, "holdem-menu"), (3, "roulette"), (4, "craps")]:
            page.evaluate("() => { const h = window.__rpg.terminalHost; if (h.isActive()) h.close(); }")
            page.evaluate("() => { window.__rpg.encounters.start('high_limit_salon', {}); }")
            page.wait_for_timeout(400)
            page.locator("#terminal-overlay .terminal-host-mount .menu-btn").nth(index - 1).click()
            page.wait_for_timeout(400)
            active = page.evaluate("() => window.__rpg.terminalHost.isActive()")
            view = page.evaluate("() => window.__rpg.terminalHost.views.current()?.name")
            step(f"salon-{label}", active and view == label, f"host active={active} view={view!r}", errors)

        # Mid-hand EXIT settles teardown without leaving a live table behind.
        page.evaluate("() => { const h = window.__rpg.terminalHost; if (h.isActive()) h.close(); }")
        page.evaluate("() => { window.__rpg.encounters.start('high_limit_salon', {}); }")
        page.wait_for_timeout(400)
        page.locator("#terminal-overlay .terminal-host-mount .menu-btn").nth(0).click()
        page.wait_for_timeout(400)
        if page.locator("#terminal-overlay button:has-text('Quick hand')").count():
            page.click("#terminal-overlay button:has-text('Quick hand')")
            page.wait_for_timeout(300)
        if page.locator("#terminal-overlay button:has-text('Deal')").count():
            page.click("#terminal-overlay button:has-text('Deal')")
            page.wait_for_timeout(250)
        page.click("#terminal-overlay .terminal-host-exit")
        page.wait_for_timeout(400)
        leftovers = page.evaluate(
            "() => ({ active: window.__rpg.terminalHost.isActive(),"
            " game: Boolean(window.__rpg.terminalHost.runtime.blackjackGame) })")
        step("salon-blackjack-teardown",
             leftovers == {"active": False, "game": False}, str(leftovers), errors)

        # Roulette mid-spin EXIT resolves the pending spin exactly once.
        page.evaluate("() => { window.__rpg.encounters.start('high_limit_salon', {}); }")
        page.wait_for_timeout(400)
        page.locator("#terminal-overlay .terminal-host-mount .menu-btn").nth(2).click()
        page.wait_for_timeout(400)
        page.click('#terminal-overlay [data-spot="red"]')
        page.click("#terminal-overlay .wd-go")
        page.wait_for_timeout(80)
        page.click("#terminal-overlay .terminal-host-exit")
        page.wait_for_timeout(500)
        roulette = page.evaluate("""() => {
          const r = window.__rpg.terminalHost.runtime.roulette;
          return { spinning: r.spinning, staked: Object.keys(r.bets ?? {}).length,
                   plays: window.__rpg.session.activityStats.roulette?.handsOrBets ?? 0 };
        }""")
        step("salon-roulette-teardown",
             roulette["spinning"] is False and roulette["staked"] == 0 and roulette["plays"] == 1,
             str(roulette), errors)

        # Hotel room phone must not navigate to the terminal-only Strip screen.
        page.evaluate("""async () => {
          const wc = await import('/js/world-cycle.js');
          wc.locateReservationViaPhone(window.__rpg.session);
          wc.confirmReservationAtDesk(window.__rpg.session);
          const hotel = window.__rpg.session.hotel;
          hotel.reachedRoom = true;
          hotel.roomKeyActive = true;
          window.__rpg.saveAdapter.persist();
        }""")
        page.evaluate("() => { window.__rpg.encounters.start('hotel_room', {}); }")
        page.wait_for_timeout(450)
        page.click("#terminal-overlay button:has-text('Room phone')")
        page.wait_for_timeout(300)
        page.click("#terminal-overlay button:has-text('Call limo / private driver')")
        page.wait_for_timeout(400)
        room_phone = page.evaluate("""() => ({
          active: window.__rpg.terminalHost.isActive(),
          view: window.__rpg.terminalHost.views.current()?.name,
          text: document.getElementById('terminal-overlay').innerText,
        })""")
        step("room-phone-limo-stays",
             room_phone["active"] and room_phone["view"] == "hotel-room-phone"
             and "Private driver" in room_phone["text"],
             f"active={room_phone['active']} view={room_phone['view']!r}", errors)
        page.evaluate("() => { const h = window.__rpg.terminalHost; if (h.isActive()) h.close(); }")

        # ── Web terminal: launch params ──────────────────────────────────────
        context, page, errors = new_page()

        def boot(query: str) -> str:
            page.goto(f"{base}/index.html?{query}", wait_until="load")
            page.wait_for_function("window.__casinoReady === true", timeout=15000)
            page.wait_for_timeout(150)
            return page.inner_text("#app")

        boot("guest=1&chips=abc")
        chips = page.locator(".chip-line").first.inner_text()
        step("guest-junk-chips-boots", chips == "Floor chips: $1,000", f"chip line={chips!r}", errors)
        boot("guest=1&chips=99999999999999")
        chips = page.locator(".chip-line").first.inner_text()
        step("guest-chips-capped", chips == "Floor chips: $1,000,000", f"chip line={chips!r}", errors)

        text = boot("skipIntro=1&view=hotel-lobby")
        step("bare-view-waits-on-library", "Save library" in text and "hotel lobby" in text,
             f"text={text[:160]!r}", errors)
        page.click("#app .menu-btn:has-text('Play without saving')")
        page.wait_for_timeout(300)
        text = page.inner_text("#app")
        step("bare-view-opens-after-guest", "Hotel" in page.locator("#app .banner h1").first.inner_text(),
             f"banner={page.locator('#app .banner h1').first.inner_text()!r}", errors)
        text = boot("guest=1&view=no-such-floor")
        step("unknown-view-wrong-floor", "Wrong floor" in text and "no-such-floor" in text,
             f"text={text[:120]!r}", errors)
        context.close()

        # ── A guest visit crosses between the casino and the walk ────────────
        context, page, errors = new_page()
        balance = "() => window.__rpg.session.wallet.balance"

        def floor_chips() -> str:
            page.wait_for_function("window.__casinoReady === true", timeout=20000)
            return page.locator(".chip-line").first.inner_text()

        def walk_ready() -> None:
            page.wait_for_function("window.__rpg?.scene?.player", timeout=30000)
            page.wait_for_timeout(300)
            page.evaluate("() => { const d = window.__rpg.dialogue; if (d.isActive()) d.close(); }")

        page.goto(f"{base}/index.html?guest=1&chips=5000&view=roulette", wait_until="load")
        floor_chips()
        page.locator('[data-spot="red"]').click()
        page.locator(".wd-go").click()
        page.locator(".roulette:not(.is-spinning) .wd-readout", has_text="over 1 spin").wait_for(timeout=20000)
        after_spin = floor_chips()
        page.locator(".hud__brand").click()
        page.locator("#app a.btn:has-text('Walk the resort in 3D')").click()
        page.wait_for_url("**/rpg/**")
        page.locator("button:has-text('Choose a look')").click(timeout=20000)
        page.locator(".character-creator__archetype[data-archetype='weekend_warrior']").click(timeout=15000)
        page.locator(".character-creator__confirm").click()
        walk_ready()
        carried = f"Floor chips: ${page.evaluate(balance):,}"
        step("guest-carries-into-walk", carried == after_spin and after_spin != "Floor chips: $5,000",
             f"casino={after_spin!r} walk={carried!r}", errors)

        page.evaluate("() => window.__rpg.session.wallet.debit(137, 'bar', 'A round for the band')")
        spent = page.evaluate(balance)
        page.evaluate("() => window.__rpg.menu.open('exit')")
        page.locator("#menu-overlay button:has-text('Go to the casino lobby')").click()
        page.wait_for_url("**/index.html?guest=1&carry=1")
        back = floor_chips()
        step("guest-carries-back", back == f"Floor chips: ${spent:,}", f"walk={spent} casino={back!r}", errors)

        page.goto(f"{base}/index.html?guest=1", wait_until="load")
        fresh = floor_chips()
        step("guest-link-starts-fresh", fresh == "Floor chips: $1,000", f"chip line={fresh!r}", errors)
        page.evaluate("async () => { const c = await import('./js/core.js'); c.keepGuestVisit(c.createGuestSession({ chips: 4321 })); }")
        page.goto(f"{base}/rpg/index.html?guest=1&archetype=weekend_warrior", wait_until="load")
        walk_ready()
        chips = page.evaluate(balance)
        step("guest-walk-link-starts-fresh", chips != 4321, f"chips={chips}", errors)
        context.close()

        # ── A phone is told what to tap, not which key to press ──────────────
        context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        keys_shown = """() => [...document.querySelectorAll('kbd, .menu-btn .num, .key-hint')]
            .filter((n) => n.checkVisibility()).map((n) => n.textContent)"""
        for view in ("arcade-menu", "bar-select", "hotel-dining", "pool-complex", "gentlemans-club", "casino-guide", "craps"):
            page.goto(f"{base}/index.html?guest=1&chips=5000&view={view}", wait_until="load")
            floor_chips()
            shown = page.evaluate(keys_shown)
            step(f"phone-no-keys-{view}", not shown, f"keys on screen: {shown[:6]}", errors)
        page.goto(f"{base}/index.html?guest=1&chips=5000&view=arcade-menu", wait_until="load")
        floor_chips()
        for cabinet in ("strip_cross", "neon_invaders", "high_roller_breakout", "showgirl_beat"):
            page.locator(f"[data-game={cabinet}]").tap()
            controls = page.locator(".cab__card .cab__keys").inner_text()
            step(f"phone-cabinet-{cabinet}", re.search(r"Tap|Drag", controls) is not None and not re.search(r"Space|keys|mouse", controls),
                 f"controls={controls!r}", errors)
            page.locator(".cab__leave").tap()
        page.goto(f"{base}/rpg/index.html?guest=1&archetype=weekend_warrior", wait_until="load")
        walk_ready()
        for name, wanted in (("rhythm", "Tap a drum lane"), ("vegas_strip_drive", "Hold to drive")):
            page.evaluate(f"() => void window.__rpg.encounters.overlays.{name}.open()")
            card = page.locator(".cab__card").inner_text()
            step(f"phone-{name}", wanted in card and "1 2 3" not in card and "Up\n" not in card, f"card={card[:200]!r}", errors)
            page.locator(".cab__leave").tap()
        page.evaluate("() => window.__rpg.menu.open()")
        details = page.locator("#menu-overlay .menu-detail").all_inner_texts()
        step("phone-walk-menu", len(details) > 3 and not {"M", "T", "P"} & set(details), f"details={details}", errors)
        context.close()

        # ── A reload in the middle of a bet is explained on the next visit ───
        context, page, errors = new_page()
        page.goto(f"{base}/index.html", wait_until="load")
        page.evaluate("async () => { (await import('./js/core.js')).createSlot(3, { playerName: 'Reload', chips: 5000 }); }")
        page.goto(f"{base}/rpg/index.html?slot=3&skipIntro=1", wait_until="load")
        page.locator("button:has-text('Choose a look')").click(timeout=20000)
        page.locator(".character-creator__archetype[data-archetype='weekend_warrior']").click()
        page.locator(".character-creator__confirm").click()
        walk_ready()
        def dollars(text: str) -> int:
            return int(re.sub(r"\D", "", text))

        at_the_table = {"chips": 0}

        def open_table(view: str) -> None:
            page.goto(f"{base}/index.html?slot=3&view={view}", wait_until="load")
            at_the_table["chips"] = dollars(floor_chips())

        def cut_off_hand() -> None:
            """Deal until the guest has a decision to make, and stop there."""
            for _ in range(20):
                open_table("blackjack-menu")
                page.get_by_role("button", name="Quick hand").first.click()
                page.get_by_role("button", name="Deal", exact=True).click()
                turn = page.locator('button[aria-label="Stand (S)"]:enabled')
                turn.or_(page.get_by_role("button", name="Deal", exact=True)).or_(page.get_by_role("button", name="Decline", exact=True)).first.wait_for(timeout=20000)
                if turn.count():
                    return
            raise AssertionError("no playable blackjack hand in twenty deals")

        def cut_off_poker() -> None:
            open_table("holdem-menu")
            page.get_by_role("button", name="Sit down").first.click()
            page.locator(".hd-moves button:enabled").first.wait_for(timeout=20000)

        def cut_off_throw() -> None:
            open_table("craps")
            page.locator('[data-spot="field"]').click()
            page.locator(".wd-go").click()

        def cut_off_spin() -> None:
            open_table("roulette")
            page.locator('[data-spot="red"]').click()
            page.locator(".wd-go").click()

        def told(where: str) -> str:
            """What the player reads on arriving back, in the casino or the walk."""
            if where == "walk":
                page.goto(f"{base}/rpg/index.html?slot=3&skipIntro=1", wait_until="load")
                walk_ready()
                return " ".join(page.locator(".toasts").all_inner_texts())
            page.goto(f"{base}/index.html?slot=3", wait_until="load")
            page.wait_for_function("window.__casinoReady === true", timeout=20000)
            return page.inner_text("#app")

        for game, play, words in (
            ("blackjack", cut_off_hand, r"Your blackjack hand was cut short, so you stood on it\. (You (win|lose) \$[\d,]+\.|Your bet comes back\.)"),
            ("holdem", cut_off_poker, r"You left the hold'em table with \$[\d,]+"),
            ("craps", cut_off_throw, r"Your last craps roll was an? \d+\. You (win|lose) \$[\d,]+\."),
            ("roulette", cut_off_spin, r"Your last roulette spin landed on .+ You (win|lose) \$[\d,]+\."),
        ):
            for where in ("casino", "walk"):
                play()
                page.goto("about:blank")
                text = told(where)
                chips = page.evaluate(balance) if where == "walk" else dollars(floor_chips())
                net = re.search(r"You (win|lose) (\$[\d,]+)", text)
                moved = (dollars(net[2]) * (1 if net[1] == "win" else -1)) if net else 0
                fits = game == "holdem" or chips - at_the_table["chips"] == moved
                again = told(where)
                step(f"reload-{game}-{where}", re.search(words, text) is not None and re.search(words, again) is None and fits,
                     f"chips={at_the_table['chips']}->{chips} first={text[:300]!r} second={again[:200]!r}", errors)
        context.close()

        # ── Web terminal: number-key menus and focus ─────────────────────────
        context, page, errors = new_page()
        page.goto(f"{base}/index.html?guest=1&chips=5000", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.keyboard.press("1")
        page.wait_for_timeout(200)
        banner = page.locator("#app .banner h1").first.inner_text()
        focused = page.evaluate("() => document.activeElement?.classList.contains('menu-btn')")
        step("key-1-opens-floor", banner == "Table Games" and focused,
             f"banner={banner!r} focus-on-menu={focused}", errors)
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        text = page.inner_text("#app")
        step("key-esc-goes-back", "Choose your adventure" in text, f"text={text[:120]!r}", errors)
        page.keyboard.press("Tab")
        page.keyboard.press("0")
        page.wait_for_timeout(200)
        step("key-0-leaves-hub", "Save library" in page.inner_text("#app"), "0 did not back out of the hub", errors)
        page.goto(f"{base}/index.html?slot=4&new=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("input[type=text]").first.fill("")
        page.locator("input[type=text]").first.type("1203")
        page.wait_for_timeout(150)
        typed = page.locator("input[type=text]").first.input_value()
        step("digits-stay-in-inputs", typed == "1203" and "New save" in page.inner_text("#app"),
             f"input={typed!r}", errors)
        context.close()

        # ── Web casino: leaving a table from another screen, Back over an overlay ──
        context, page, errors = new_page()
        hud_chips = lambda: page.inner_text(".hud .chip-line")  # noqa: E731

        def sit_at_holdem(slot: int) -> str:
            page.goto(f"{base}/index.html?slot={slot}&new=1", wait_until="load")
            page.wait_for_function("window.__casinoReady === true")
            page.locator("input[type=number]").fill("5000")
            page.keyboard.press("Enter")
            page.locator("#app .menu-btn", has_text="Table Games").click()
            page.locator("#app .menu-btn", has_text="Hold'em").click()
            page.locator("#app .placard").first.click()
            page.locator("#app .btn.primary").first.click()
            page.wait_for_function("!document.querySelector('.hud .chip-line').textContent.includes('$5,000')", timeout=8000)
            return hud_chips()

        seated = sit_at_holdem(1)
        page.click(".hud__bank")
        page.click(".hud__brand")
        page.wait_for_timeout(300)
        step("home-over-bank-cashes-out-table", hud_chips() == "Floor chips: $5,000",
             f"seated={seated!r} after={hud_chips()!r}", errors)
        seated = sit_at_holdem(2)
        page.locator(".hud").get_by_role("button", name="Options").click()
        page.get_by_role("button", name="Leave to the title").click()
        page.click("#app .btn.danger")
        page.wait_for_timeout(300)
        kept = page.inner_text(".title__save")
        step("leave-from-options-cashes-out-table", "$5,000 in chips" in kept, f"seated={seated!r} title={kept!r}", errors)

        page.goto(f"{base}/index.html?guest=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("#app .menu-btn", has_text="Player stats").click()
        page.keyboard.press("0")
        page.wait_for_timeout(200)
        left_at = page.evaluate("scrollY")
        step("lobby-remembers-its-scroll", left_at > 100, f"scrollY={left_at}", errors)
        page.goto(f"{base}/index.html?guest=1&chips=0", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("#app .menu-btn", has_text="Slot Machines").click()
        refused = page.inner_text(".status-banner")
        page.wait_for_timeout(1100)
        page.locator("#app .menu-btn", has_text="Table Games").click()
        step("message-stays-on-its-screen", "The cashier can help" in refused and page.locator(".status-banner").count() == 0,
             f"refused={refused!r} still={page.locator('.status-banner').count()}", errors)
        # The first click of a double click changes the screen; the second must not land on the new one.
        page.goto(f"{base}/index.html", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator(".title__actions .btn.primary").dblclick()
        page.wait_for_timeout(500)
        step("double-click-opens-one-screen", "Choose your adventure" in page.inner_text("#app"),
             f"title={page.title()!r}", errors)
        page.goto(f"{base}/index.html?guest=1&view=pool-wave", wait_until="load")
        page.wait_for_function("document.getElementById('pool-overlay').getAttribute('aria-hidden') === 'false'")
        # Back goes the way Esc does: from the water to the deck, from the deck to the hotel, and never off the site.
        page.go_back()
        page.locator(".venue h1", has_text="Mandalay Beach").wait_for(timeout=5000)
        page.go_back()
        page.wait_for_function("document.getElementById('pool-overlay').getAttribute('aria-hidden') === 'true'", timeout=5000)
        step("back-closes-the-overlay-first", page.title().startswith("The Hotel"), f"Back out of the pool led to {page.title()!r}", errors)
        # The phone and a dialog over the lobby are steps in as well: Back closes them and keeps the visit.
        for key, shown in (("p", ".rewards-phone-root.is-open"), ("o", "dialog.modal[open]")):
            page.goto(f"{base}/index.html?guest=1", wait_until="load")
            page.wait_for_function("window.__casinoReady === true")
            page.keyboard.press(key)
            page.locator(shown).wait_for(timeout=5000)
            page.go_back()
            page.wait_for_timeout(300)
            step(f"back-closes-what-{key}-opened", page.locator(".hub").count() == 1 and page.locator(shown).count() == 0,
                 f"Back led to {page.url} {page.title()!r}", errors)
        context.close()

        # ── Web casino: guide, credits, title ─────────────────────────────────
        context, page, errors = new_page()
        page.goto(f"{base}/index.html?skipIntro=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        hrefs = page.eval_on_selector_all(".site-credits a", "els => els.map(a => a.getAttribute('href'))")
        credits = page.locator(".site-credits").inner_text()
        step("library-credits",
             "https://github.com/Exios66/degen-llms" in hrefs and "./rpg/" in hrefs
             and "not affiliated with or endorsed by MGM Resorts" in credits,
             f"hrefs={hrefs} credits={credits[:80]!r}", errors)
        page.click("#app .menu-btn:has-text('Back to the title')")
        page.wait_for_timeout(200)
        way_in = page.locator("#app .title__links button:has-text('Save library')")
        step("library-backs-out-to-title", page.locator("#app .title__name").count() == 1 and way_in.count() == 1,
             "the title did not open from the save library", errors)
        way_in.click()
        page.wait_for_timeout(200)
        step("title-returns-to-library", "Save library" in page.inner_text("#app .banner h1"), "did not return", errors)
        page.goto(f"{base}/index.html?guest=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.click("#app .menu-btn:has-text('Casino Guide')")
        page.wait_for_timeout(200)
        sections = page.locator(".casino-guide .guide-section").count()
        guide = page.locator(".casino-guide").text_content()
        step("guide-from-hub", sections >= 8 and "Blackjack" in guide and "Press P" in guide,
             f"sections={sections}", errors)
        page.keyboard.press("0")
        page.wait_for_timeout(200)
        step("guide-back-to-hub", "Choose your adventure" in page.inner_text("#app"), "guide Back failed", errors)
        hub_links = page.eval_on_selector_all(".site-credits a", "els => els.map(a => a.getAttribute('href'))")
        step("hub-credits", any(h.startswith("./rpg/") for h in hub_links)
             and "https://github.com/Exios66/degen-llms" in hub_links, f"hrefs={hub_links}", errors)
        context.close()

        # ── Web terminal: disclaimer legibility, game-tab separator ──────────
        # The parody disclaimer was ~2.6:1 grey at ~9px on phones, and the
        # active game tab's underline ran under the "·" separator before it.
        context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e, errors=errors: errors.append(f"pageerror: {e}"))
        page.goto(f"{base}/index.html", wait_until="load")
        page.wait_for_selector(".cabinet-title-disclaimer", state="attached", timeout=10000)
        probe = """sel => {
            const el = document.querySelector(sel);
            const cs = getComputedStyle(el);
            return { color: cs.color, opacity: Number(cs.opacity), px: parseFloat(cs.fontSize) };
        }"""
        title = page.evaluate(probe, ".cabinet-title-disclaimer")
        page.goto(f"{base}/index.html?skipIntro=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        footer = page.evaluate(probe, ".site-credits-disclaimer")
        bg = parse_rgb("rgb(27, 16, 38)")  # the plum behind both lines
        for name, got in (("title", title), ("footer", footer)):
            ratio = contrast(parse_rgb(got["color"]), bg)
            step(f"disclaimer-legible-{name}",
                 got["opacity"] == 1 and ratio >= 4.5 and got["px"] >= 12,
                 f"{got} contrast={ratio:.2f}", errors)
        page.goto(f"{base}/index.html?guest=1&chips=5000&view=holdem-menu", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        # The buy-in follows the blinds, and the chosen row is marked for more than sighted players.
        page.get_by_role("radio", name="$5/$10", exact=True).click()
        lobby = page.evaluate("""() => ({
            checked: [...document.querySelectorAll('.segments')].map((g) => g.querySelectorAll('[aria-checked="true"]').length),
            blinds: document.querySelector('.segments [aria-checked="true"]').textContent,
            focused: document.activeElement.textContent,
            buyIn: document.querySelector('.buy-in__amount').textContent,
            range: [document.querySelector('.buy-in input').min, document.querySelector('.buy-in input').max],
        })""")
        step("holdem-lobby-buy-in-follows-blinds",
             lobby == {"checked": [1, 1, 1], "blinds": "$5/$10", "focused": "$5/$10", "buyIn": "$1,000", "range": ["200", "2000"]},
             f"{lobby}", errors)
        context.close()

        # ── Web terminal: blackjack bet prompt can leave the table ───────────
        context, page, errors = new_page()
        page.goto(f"{base}/index.html?guest=1&chips=5000&view=blackjack-menu", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("#app .menu-btn").first.click()
        page.wait_for_timeout(300)
        leave = page.get_by_role("button", name="Leave table", exact=True)
        has_leave = leave.count() == 1 and page.get_by_role("button", name="Deal", exact=True).count() == 1
        if has_leave:
            leave.click()
            page.wait_for_timeout(250)
        step("blackjack-bet-leave", has_leave and "Table Games" in page.inner_text("#app"),
             f"leave buttons={leave.count()}", errors)
        context.close()

        # ── Web terminal: Velvet Ledger results survive the re-render ────────
        context, page, errors = new_page()
        page.goto(f"{base}/index.html?skipIntro=1", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.evaluate("""async () => {
          const core = await import('./js/core.js');
          core.deleteSlot(5);
          const s = core.createSlot(5, { playerName: 'Club', chips: 500000 });
          s.rewards = s.rewards || {};
          s.rewards.lifetimeWagered = 1200000;
          core.saveSlot(s);
        }""")
        page.goto(f"{base}/index.html?slot=5&view=gentlemans-club-rain", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("#app .menu-btn").filter(has_text="$").first.click()
        page.wait_for_timeout(300)
        log = page.locator("#app .log-area").inner_text().strip()
        step("club-rain-result-shown", bool(log), "log area empty after Make it rain", errors)
        page.goto(f"{base}/index.html?slot=5&view=gentlemans-club-encounters", wait_until="load")
        page.wait_for_function("window.__casinoReady === true")
        page.locator("#app .menu-btn").first.click()
        page.wait_for_timeout(200)
        page.locator("#app .menu-btn").first.click()
        page.wait_for_timeout(300)
        log = page.locator("#app .log-area").inner_text().strip()
        step("club-encounter-result-shown", bool(log), "log area empty after an encounter choice", errors)
        page.evaluate("async () => (await import('./js/core.js')).deleteSlot(5)")
        context.close()

        # ── 404.html resolves assets from the site root under nested URLs ────
        # GitHub Pages serves 404.html at whatever path was missing; check it
        # both at a local root and under a *.github.io project path.
        docs = Path(__file__).resolve().parents[1] / "docs"
        not_found = (docs / "404.html").read_text()

        def error_page_router(origin: str, root: str, missing: str):
            def handle(route):
                url = route.request.url
                if url == missing:
                    return route.fulfill(status=404, body=not_found, content_type="text/html")
                if origin != base and url.startswith(origin + root):
                    target = docs / url.split(root, 1)[1].split("?")[0]
                    if target.is_file():
                        return route.fulfill(status=200, path=str(target))
                    return route.fulfill(status=404, body="missing")
                if "fonts.googleapis.com" in url or "fonts.gstatic.com" in url:
                    return route.abort()
                return route.fallback()
            return handle

        context = browser.new_context()
        for origin, root in ((base, "/"), ("https://exios66.github.io", "/degen-llms/")):
            page = context.new_page()
            missing = f"{origin}{root}rpg/maps/no-such-page"
            page.route("**/*", error_page_router(origin, root, missing))
            bad: list[str] = []
            page.on(
                "response",
                lambda r, bad=bad: bad.append(r.url) if r.status >= 400 and not r.url.endswith("no-such-page") else None,
            )
            page.goto(missing, wait_until="load")
            bg = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
            links = page.evaluate("() => [...document.querySelectorAll('.error-actions a')].map(a => a.href)")
            step(f"404-nested{root.rstrip('/').replace('/', '-') or '-root'}",
                 bg != "rgba(0, 0, 0, 0)" and not bad and links == [f"{origin}{root}", f"{origin}{root}rpg/"],
                 f"bg={bg} bad={bad[:2]} links={links}", [])
            page.close()
        context.close()

        browser.close()
        context.close()

    httpd.shutdown()
    if failures:
        print("\nFAILURES:")
        for failure in failures:
            print(f"  - {failure}")
        return 1
    print("\nAll interaction-gap regressions passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
