#!/usr/bin/env python3
"""Browser regressions for the resort walk (docs/rpg/) against a local static server.

Covers the title-screen disclaimer and source link, the HUD clock vs. the
world phase, the guest card wardrobe (looks only, guest type locked), the
leave-the-walk confirmation, a set at the House of Blues, a fare in Strip
Drive, easter eggs saving immediately, doors on the autosave frame,
conversations over waiting notices, daylight outdoors, room title cards,
overheard small talk, photo mode, and the guest-type perks (High Roller salon
floor, Convention Goer buy-in bonus, none for terminal-only sessions). Runs
without WebGL, on the flat view, except photo mode, which needs the 3D view;
`--webgl` uses the 3D view throughout.

Run with: python3 scripts/test-rpg-browser-regressions.py
"""
from __future__ import annotations

import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

HUD_PHASE_HOURS = {
    "Dawn": range(5, 11),
    "Midday": range(11, 17),
    "Neon": range(17, 23),
}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def wait_for_overworld(page):
    page.wait_for_function("window.__rpg && window.__rpg.scene && window.__rpg.scene.player",
                           timeout=30000)
    page.wait_for_timeout(500)


def go_to(page, room, x, y):
    """Step through a door without walking there, and clear any notice about it."""
    page.evaluate("([room, x, y]) => __rpg.scene._transitionMap(room, x, y, '')", [room, x, y])
    page.wait_for_function("room => __rpg.scene.currentMapId === room && __rpg.scene.canMove", arg=room, timeout=60000)


def check_title_cards(page):
    go_to(page, "spa", 15, 14)
    page.wait_for_selector("#map-banner.room-card--first.is-in", timeout=5000)
    card = page.inner_text("#map-banner")
    assert "Bathhouse Spa" in card and "Hotel" in card and "of 33 places found" in card, card
    assert page.locator(".room-card__flavour").count() == 1
    # The hour turning, or the clock being read for the first time, does not cut it short.
    page.evaluate("() => { __rpg.scene._lastPhaseId = 9; __rpg.scene._tickWorldCycle(); }")
    page.wait_for_timeout(300)
    assert page.locator("#map-banner.room-card--first.is-in").count() == 1
    go_to(page, "registration_lobby", 15, 20)
    go_to(page, "spa", 15, 14)
    page.wait_for_selector("#map-banner.room-card--again.is-in", timeout=5000)
    assert page.locator(".room-card__flavour").count() == 0
    print("PASS a room gets its full title card on the first visit and a small one after")


def check_chatter(page):
    go_to(page, "main_resort", 15, 16)
    page.evaluate("""() => {
      __rpg.dialogue._dismissSystem?.();
      // Two guests stand by the player, so there is always somebody to overhear.
      const { scene } = __rpg;
      const at = (id, dx) => scene.actors.set(id, { id, guest: true, look: {}, pose: 'idle', facing: 0, x: scene.player.x / 32 + dx, z: scene.player.y / 32 - 1 });
      at('guest:test-a', -1.4); at('guest:test-b', 1.4);
      scene.chatter.rand = () => 0;
      scene.chatter.wait = 0;
    }""")
    page.wait_for_function("document.querySelectorAll('.bubble:not(.is-gone)').length === 2", timeout=30000)
    pair = page.evaluate("""async () => {
      const { ROOM_VOICES } = await import('./js/data/room-voices.js');
      const said = [...document.querySelectorAll('.bubble:not(.is-gone)')].map((b) => b.textContent);
      return [document.querySelector('.chatter').getAttribute('aria-hidden'),
        ROOM_VOICES.main_resort.lines.some((l) => Array.isArray(l) && l.every((text) => said.includes(text)))];
    }""")
    assert pair == ["true", True], pair
    page.keyboard.press("Escape")
    page.wait_for_function("!document.querySelector('.bubble')", timeout=5000)
    page.evaluate("__rpg.scene.chatter.wait = 0")
    page.wait_for_timeout(800)
    assert page.locator(".bubble").count() == 0
    page.keyboard.press("Escape")
    page.evaluate("['guest:test-a', 'guest:test-b'].forEach((id) => __rpg.scene.actors.delete(id))")
    print("PASS two guests trade a line, out of the way of screen readers and the menu")


def check_photo_mode(browser, base):
    page = browser.new_page(viewport={"width": 960, "height": 600})
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "?guest=1&archetype=high_roller&chips=6000&quality=low", wait_until="load")
    wait_for_overworld(page)
    go_to(page, "mandalay_beach", 15, 20)
    page.evaluate("() => { __rpg.scene._greet = () => {}; __rpg.dialogue._dismissSystem?.(); }")
    page.wait_for_function("!__rpg.scene._blocked()", timeout=10000)
    state = """() => { const { scene } = __rpg; const { stage } = scene.view; const { tier } = stage;
      return JSON.stringify([scene.player.x, scene.player.y, stage.look, stage.auto, tier, stage.renderer.toneMappingExposure, stage.renderer.getPixelRatio(), scene.view._spec.phase]); }"""
    before = page.evaluate(state)
    page.keyboard.press("c")
    page.wait_for_selector("#photo-mode[open]", timeout=5000)
    assert page.evaluate("getComputedStyle(document.getElementById('hud')).visibility") == "hidden"
    assert page.evaluate("document.activeElement.textContent") == "Save picture"
    assert page.locator("#photo-mode").get_attribute("aria-labelledby") == "photo-title"

    # The arrows belong to the camera, and the guest stays put.
    crowd = "JSON.stringify([...__rpg.scene.actors.values()].filter((a) => a.path).map((a) => [a.x, a.z]))"
    walking = page.evaluate(crowd)
    page.keyboard.down("ArrowRight")
    page.wait_for_function("__rpg.scene.photo.shot.yaw > 0.15", timeout=20000)
    page.keyboard.up("ArrowRight")
    page.wait_for_function(f"{crowd} !== {walking!r}", timeout=20000)
    page.keyboard.press("m")
    page.keyboard.press("p")
    assert page.locator(".menu-root").count() == 0 or not page.locator(".menu-root").is_visible()
    page.evaluate("__rpg.scene.photo._nudge('yaw', 99)")
    assert page.evaluate("__rpg.scene.photo.shot.yaw") == 1.2

    page.get_by_role("button", name="Late night").click()
    page.get_by_role("button", name="Noir").click()
    page.get_by_label("Exposure").press("ArrowRight")
    shot = page.evaluate("(({ phase, finish, exposure }) => [phase, finish, Math.round(exposure * 10)])(__rpg.scene.photo.shot)")
    assert shot == [3, "noir", 1], shot
    print("PASS photo mode hides the HUD, holds the guest still and steers from the keyboard")

    with page.expect_download(timeout=60000) as saved:
        page.keyboard.press("c")
    assert saved.value.suggested_filename == "mandalay-bay-mandalay-beach-late-night.png", saved.value.suggested_filename
    data = Path(saved.value.path()).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 100_000, len(data)
    page.get_by_role("button", name="Pixel").click()
    assert page.evaluate("__rpg.scene.view.stage.look") == "pixel"
    print("PASS photo mode saves a PNG named after the room and the hour")

    page.keyboard.press("Escape")
    page.wait_for_function("!document.getElementById('photo-mode')", timeout=5000)
    after = page.evaluate(state)
    assert after == before, f"{before} -> {after}"
    assert page.evaluate("[document.activeElement.tagName, getComputedStyle(document.getElementById('hud')).visibility]") == ["CANVAS", "visible"]
    page.keyboard.press("Escape")
    page.locator(".menu-root button", has_text="Photo mode").click()
    page.wait_for_selector("#photo-mode[open]", timeout=5000)
    page.get_by_role("button", name="Leave photo mode").first.click()
    page.wait_for_function("!__rpg.scene._blocked()", timeout=5000)
    print("PASS leaving photo mode puts everything back, and the menu opens it too")
    assert not errors, errors
    page.close()


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "docs")))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/rpg/"
    with sync_playwright() as p:
        browser = p.chromium.launch(args=[] if "--webgl" in sys.argv else ["--disable-webgl"])

        # ── Title screen ──────────────────────────────────────────────────
        page = browser.new_page()
        errors: list[str] = []
        warnings: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: warnings.append(m.text) if m.type == "warning" else None)
        page.goto(base, wait_until="load")
        page.wait_for_selector(".title-intro .title-disclaimer", timeout=10000)
        assert "not affiliated" in page.inner_text(".title-intro .title-disclaimer")
        page.keyboard.press("Enter")
        page.wait_for_selector(".title-panel .title-disclaimer", timeout=10000)
        assert page.locator(".title-link a[href='https://github.com/Exios66/degen-llms']").count() == 1
        print("PASS title screen shows the parody disclaimer and the source link")
        viewport = page.get_attribute("meta[name=viewport]", "content") or ""
        assert "user-scalable" not in viewport and "maximum-scale" not in viewport, viewport
        print("PASS viewport does not block pinch-zoom")
        page.wait_for_timeout(5000)
        preload = [w for w in warnings if "preload" in w]
        assert not preload, preload
        print("PASS map/dialogue preloads are consumed (no 'preloaded but not used' warning)")
        assert not errors, errors
        page.close()

        # ── High Roller guest: HUD, salon perk, wardrobe, exit confirm, rhythm ──
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base + "?guest=1&archetype=high_roller&chips=6000", wait_until="load")
        wait_for_overworld(page)
        assert page.evaluate("__rpg.session.rpg.archetypeChosen === true")

        hud = page.inner_text(".hud-time")
        match = re.search(r"(\d+):(\d\d) · (.+)$", hud)
        assert match, hud
        hour, phase = int(match.group(1)), match.group(3)
        ok = any(phase.startswith(k) and hour in v for k, v in HUD_PHASE_HOURS.items()) or (
            phase.startswith("2 AM") and (hour >= 23 or hour < 5))
        assert ok, hud
        print(f"PASS HUD clock agrees with the phase label ({hud})")

        gate = page.evaluate("""async () => {
          const v = await import('../js/venues.js');
          return v.canEnterHighLimitSalon(__rpg.session, null);
        }""")
        assert gate["ok"], gate
        print("PASS High Roller enters the salon with 6,000 chips")

        page.keyboard.press("t")
        page.wait_for_selector("#menu-overlay .menu-trainer-archetype", timeout=5000)
        card = page.inner_text("#menu-overlay")
        assert "High Roller" in card and "high_roller" not in card, card
        assert "Perk: High Limit access at 5,000 chips" in card, card
        texture_before = page.evaluate("__rpg.scene.player.texture.key")
        page.locator("#menu-overlay button", has_text="Change outfit").click()
        page.wait_for_selector("#menu-overlay .character-creator", timeout=5000)
        assert page.locator("#menu-overlay .character-creator__archetype").count() == 0
        page.click("#menu-overlay .character-creator__swatch[data-group='outfit'][data-id='crimson']")
        page.locator("#menu-overlay button", has_text="Save outfit").click()
        page.wait_for_selector("#menu-overlay .menu-trainer-archetype", timeout=5000)
        state = page.evaluate("({ o: __rpg.session.rpg.appearance.outfit, a: __rpg.session.rpg.archetype,"
                              " t: __rpg.scene.player.texture.key })")
        assert state["o"] == "crimson" and state["a"] == "high_roller", state
        assert state["t"] != texture_before, (texture_before, state)
        print("PASS T → guest card → Change outfit changes the look, not the guest type")
        for _ in range(3):
            if not page.evaluate("__rpg.menu.isActive()"):
                break
            page.keyboard.press("Escape")
        assert not page.evaluate("__rpg.menu.isActive()"), "Escape does not close the menu"

        page.keyboard.press("Escape")
        page.wait_for_selector("#menu-overlay .menu-panel-list", timeout=5000)
        page.keyboard.press("ArrowUp")
        page.keyboard.press("Enter")
        page.wait_for_timeout(300)
        assert "/rpg/" in page.url, page.url
        assert "Leave the walk for the casino lobby?" in page.inner_text("#menu-overlay")
        page.keyboard.press("Enter")  # "Stay in the resort"
        page.wait_for_timeout(200)
        assert "/rpg/" in page.url
        page.keyboard.press("Escape")
        print("PASS leaving the walk asks first")

        # The stage: a silent set at ten times the tempo, played by the attract-mode drummer.
        rhythm = "__rpg.encounters.overlays.rhythm"
        balance = "__rpg.session.wallet.balance"
        page.evaluate(f"{rhythm}.options = {{ silent: true, rate: 10 }}; void {rhythm}.open()")
        page.wait_for_selector("#rhythm-overlay .rhythm-start", timeout=5000)
        chips_before = page.evaluate(balance)
        page.click("#rhythm-overlay .rhythm-start")
        page.wait_for_function(f"{rhythm}.running", timeout=8000)
        page.keyboard.press("1")
        assert page.evaluate(f"(({{ judged, strays }}) => judged + strays)({rhythm}.shell.runner.game.judge)") >= 1
        page.keyboard.press("Escape")
        page.wait_for_selector("#rhythm-overlay >> text=Paused", timeout=3000)
        page.keyboard.press("Escape")
        page.evaluate(f"""(() => {{
            const game = {rhythm}.shell.runner.game;
            const step = game.step.bind(game);
            game.step = (...args) => {{ step(...args); game.pilot(); }};
        }})()""")
        page.wait_for_selector("#rhythm-overlay .cab__paid", timeout=30000)
        assert "The band tips you 30 chips." in page.inner_text("#rhythm-overlay .cab__paid")
        assert page.evaluate(balance) - chips_before == 30
        print("PASS finishing a song on the House of Blues stage pays the 30 chip tip")
        page.click("#rhythm-overlay .cab__card .rhythm-start")
        page.click("#rhythm-overlay .cab__play")
        page.wait_for_selector("#rhythm-overlay .cab__paid", timeout=30000)
        assert "The band stopped" in page.inner_text("#rhythm-overlay .cab__card")
        assert page.evaluate(balance) - chips_before == 30
        page.click("#rhythm-overlay button:has-text('Leave stage')")
        page.wait_for_selector("#rhythm-overlay", state="hidden", timeout=3000)
        print("PASS a drummer who never plays empties the room and earns nothing")

        drive = "__rpg.encounters.overlays.vegas_strip_drive"
        page.evaluate(f"void {drive}.open().then((r) => {{ window.__driveNet = r.net; }})")
        page.click("#vegas-strip-drive-overlay .drive-start")
        page.wait_for_function(f"{drive}.running", timeout=8000)
        page.keyboard.down("ArrowUp")
        page.wait_for_function(f"{drive}.shell.runner.game.speed > 5", timeout=8000)
        page.keyboard.up("ArrowUp")
        page.keyboard.press("Escape")
        page.wait_for_selector("#vegas-strip-drive-overlay >> text=Paused", timeout=3000)
        rolled = page.evaluate(f"{drive}.shell.runner.game.z")
        page.wait_for_timeout(300)
        assert page.evaluate(f"{drive}.shell.runner.game.z") == rolled
        page.click("#vegas-strip-drive-overlay >> text=End this run")
        page.click("#vegas-strip-drive-overlay >> text=Hand back the keys")
        page.wait_for_function("window.__driveNet === 0", timeout=3000)
        assert page.evaluate(balance) - chips_before == 30
        landmark = "__rpg.session.ensureRpgState().flags.strip_drive_landmark === true"
        assert not page.evaluate(landmark), "handing back the keys at once finished the quest step"
        page.evaluate(f"void {drive}.open()")
        page.click("#vegas-strip-drive-overlay .drive-start")
        page.wait_for_function(f"{drive}.running", timeout=8000)
        # A run with one landmark behind it counts even when it is cut short.
        page.evaluate(f"""() => {{
            const {{ game }} = {drive}.shell.runner;
            const result = game.result.bind(game);
            game.result = () => {{ const r = result(); return {{ ...r, detail: {{ ...r.detail, stages: 1 }} }}; }};
        }}""")
        page.keyboard.press("Escape")
        page.click("#vegas-strip-drive-overlay >> text=End this run")
        page.click("#vegas-strip-drive-overlay >> text=Hand back the keys")
        assert page.evaluate(landmark)
        print("PASS the Strip Drive quest step needs a landmark, not just a started run")
        print("PASS Strip Drive answers the throttle, pauses, and pays nothing before the first landmark")
        assert not errors, errors
        page.close()

        # ── Saved slot: eggs save at once; Convention Goer buy-in bonus ──
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base + "?skipIntro=1", wait_until="load")
        page.evaluate("""async () => {
          const core = await import('../js/core.js');
          core.createSlot(1, { playerName: 'Regression', chips: 2000 });
        }""")
        page.goto(base + "?slot=1&skipIntro=1", wait_until="load")
        page.locator("button", has_text="Choose a look").click(timeout=15000)
        page.click(".character-creator__archetype[data-archetype='convention_goer']")
        page.click(".character-creator__confirm")
        wait_for_overworld(page)
        code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
        for look in ("pixel", None):
            for key in code:
                page.keyboard.press(key)
            assert page.evaluate("localStorage.getItem('mandalay-look')") == look, look
        print("PASS the old button code switches the pixel art look on, then off")
        assert page.evaluate("Object.values(localStorage).some((v) => v.includes('konami_mode'))")
        print("PASS finding an easter egg saves the slot immediately")

        # An autosave due on the very frame a guest reaches a door must not put them back on it.
        page.evaluate("""() => {
          const { scene, dialogue } = __rpg;
          __rpg.saveAdapter.setFlag('tutorial_complete');
          dialogue.close();
          scene._transitionMap('main_resort', 15, 24, '');
        }""")
        page.wait_for_function("__rpg.scene.currentMapId === 'main_resort' && __rpg.scene.canMove", timeout=10000)
        page.evaluate("""() => {
          const { scene } = __rpg;
          const due = setInterval(() => {
            if (scene.currentMapId !== 'main_resort') clearInterval(due);
            else scene._saveTimer = 1999;
          }, 1);
          scene.walkTo(15, 27);
        }""")
        page.wait_for_function("__rpg.scene.currentMapId === 'registration_lobby' && __rpg.scene.canMove", timeout=20000)
        page.wait_for_timeout(2500)
        saved = page.evaluate("[__rpg.session.rpg.mapId, __rpg.session.rpg.y, __rpg.scene.playerTile().y]")
        assert saved == ["registration_lobby", 4, 4], saved
        print("PASS a door still works when the autosave is due on the same frame")

        page.evaluate("""() => {
          __rpg.dialogue.showSystemMessage('First notice.');
          __rpg.dialogue.showSystemMessage('Second notice.');
          void __rpg.dialogue.start('chip_chandler_tips');
        }""")
        page.wait_for_function("document.querySelector('.dialogue-speaker')?.textContent === 'Chip Chandler'", timeout=5000)
        page.evaluate("__rpg.dialogue.close()")
        print("PASS a conversation starts even with notices waiting")

        page.evaluate("void __rpg.encounters.start('blackjack', {})")
        page.wait_for_function("__rpg.encounters.isAnyActive()", timeout=5000)
        for _ in range(6):
            if not page.evaluate("__rpg.encounters.isAnyActive()"):
                break
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
        assert not page.evaluate("Boolean(__rpg.session.rpg.flags.played_blackjack)")
        print("PASS looking at the blackjack menu is not a hand played")

        check_title_cards(page)
        check_chatter(page)
        if "--webgl" not in sys.argv:
            page.keyboard.press("c")
            page.wait_for_function("document.getElementById('dialogue-overlay').textContent.includes('Photo mode needs the 3D picture')", timeout=5000)
            assert not page.evaluate("__rpg.scene.photo.active")
            page.evaluate("__rpg.dialogue._dismissSystem?.()")
            print("PASS photo mode explains itself on the floor plan")

        light = page.evaluate("""async () => {
          const { resolveTheme, lightAt } = await import('./js/world3d/themes.js');
          const { ROOMS } = await import('./js/world3d/rooms/index.js');
          const keys = (id) => new Set([0, 1, 2, 3].map((hour) => JSON.stringify(lightAt(resolveTheme(ROOMS[id].theme), hour).key))).size;
          return [keys('strip_sidewalk'), keys('mandalay_beach'), keys('main_resort'), keys('rave_stage')];
        }""")
        assert light == [4, 4, 1, 1], light
        print("PASS outdoor rooms are lit by the hour, indoor rooms are not")

        page.evaluate("void __rpg.terminalHost.open({ view: 'cashier', title: 'CASHIER' })")
        page.wait_for_selector("#terminal-overlay .menu-btn", timeout=5000)
        before = page.evaluate("__rpg.session.wallet.balance")
        page.locator("#terminal-overlay .menu-btn", has_text="Buy chips ($500 bundle)").click()
        page.wait_for_timeout(300)
        assert page.evaluate("__rpg.session.wallet.balance") - before == 550
        assert "Convention Goer bonus" in page.inner_text("#terminal-overlay")
        print("PASS Convention Goer gets +10% on a cashier buy-in")

        perks = page.evaluate("""async () => {
          const core = await import('../js/core.js');
          const perks = await import('../js/archetype-perks.js');
          const s = new core.PlayerSession({ chips: 1000 });
          s.ensureRpgState();
          return [perks.applyBuyInBonus(s, 500), perks.applyFirstSpinBonus(s, 100)];
        }""")
        assert perks == [0, 0], perks
        print("PASS a terminal-only session's default archetype earns no perk")
        assert not errors, errors
        page.close()
        browser.close()

        # ── Photo mode: the 3D view, in software if need be ───────────────
        browser = p.chromium.launch()
        check_photo_mode(browser, base)
        browser.close()
    server.shutdown()
    print("\nAll RPG browser regressions passed.")


if __name__ == "__main__":
    main()
