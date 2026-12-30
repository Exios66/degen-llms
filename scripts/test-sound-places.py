#!/usr/bin/env python3
"""Listens to the resort: every place has its own sound, and none is heard from another.

Renders each place faster than real time and measures it, then goes in and out
of rooms and screens in the real pages. Everything steady must be gone 1.2
seconds after leaving, only the beach may rise and fall like surf, no place may
repeat itself every other second, and closing a screen must bring back the sound
of whatever is under it. The first touch is tried under the browser's own rule
for sound, which the other checks switch off.

Run with: python3 scripts/test-sound-places.py [--listen | --pages]
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from smoke_test_helpers import free_port, serve  # noqa: E402

LISTENER = Path(__file__).resolve().parent / "lib" / "offline-sound.js"
NOW = """async () => { const s = (await import("/js/sound.js")).nowPlaying(); return `${s.band}/${s.air}`; }"""

# One place alone, then silence. Loudness is weighted for the ear (ITU-R BS.1770).
MEASURE = """async ([air, seconds]) => {
  const total = seconds + 3;
  hearing(total);
  const { setSetting } = await import("/js/settings.js");
  setSetting("music", 0);
  const sound = await import("/js/sound.js");
  sound.armSound();
  dispatchEvent(new Event("pointerdown"));
  await Promise.resolve();
  const take = await hear(total, [[0, () => sound.setScene("casino", { air })], [seconds, () => sound.setScene(null)]]);
  const { rate } = take;
  const pass = (x, [b0, b1, b2], [a1, a2]) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const ear = (x) => pass(pass(x, [1.53084, -2.65098, 1.16908], [-1.66366, 0.71260]), [1, -2, 1], [-1.98917, 0.98920]);
  const [from, to] = [2 * rate, seconds * rate];
  let power = 0;
  for (const side of [take.left, take.right]) { const y = ear(side); for (let i = from; i < to; i++) power += y[i] * y[i]; }
  const loud = -0.691 + 10 * Math.log10(power / (to - from));
  let left = 0;
  for (let i = Math.ceil((seconds + 1.2) * rate); i < take.left.length; i++) left = Math.max(left, Math.abs(take.left[i]), Math.abs(take.right[i]));

  // How much of the rise and fall between 250 and 1800 Hz is slower than half a hertz.
  const cut = (type, hz) => { const w = 2 * Math.PI * hz / rate, c = Math.cos(w), a = Math.sin(w) / Math.SQRT2, d = 1 + a; const k = type === "low" ? (1 - c) / 2 : (1 + c) / 2; return [[k / d, (type === "low" ? 2 : -2) * k / d, k / d], [-2 * c / d, (1 - a) / d]]; };
  let band = take.left.map((x, i) => (x + take.right[i]) / 2);
  for (const [type, hz] of [["low", 1800], ["low", 1800], ["high", 250], ["high", 250]]) band = pass(band, ...cut(type, hz));
  const block = Math.round(rate / 40);
  const shape = [];
  for (let i = from; i + block <= to; i += block) { let sum = 0; for (let k = i; k < i + block; k++) sum += band[k] * band[k]; shape.push(Math.sqrt(sum / block)); }
  const mean = shape.reduce((a, b) => a + b, 0) / shape.length;
  let slow = 0, all = 0;
  for (let k = 1; k < shape.length / 2; k++) {
    let re = 0, im = 0;
    shape.forEach((x, i) => { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / shape.length); re += (x - mean) * w * Math.cos(2 * Math.PI * k * i / shape.length); im += (x - mean) * w * Math.sin(2 * Math.PI * k * i / shape.length); });
    const p = re * re + im * im;
    all += p;
    if (k * 40 / shape.length < 0.5) slow += p;
  }

  // How well two seconds and a bit later matches now: 1 is the same noise over again.
  const tenth = new Float32Array(Math.floor(take.left.length / 10));
  for (let i = 0; i < tenth.length; i++) { let sum = 0; for (let k = 0; k < 10; k++) sum += take.left[i * 10 + k]; tenth[i] = sum / 10; }
  const slowRate = rate / 10;
  let again = 0;
  for (let lag = Math.floor(1.75 * slowRate); lag < 2.3 * slowRate; lag++) {
    let both = 0, here = 0, there = 0;
    for (let i = 3 * slowRate; i < 8 * slowRate; i++) { const a = tenth[i], b = tenth[i + lag]; both += a * b; here += a * a; there += b * b; }
    again = Math.max(again, both / Math.sqrt(here * there + 1e-20));
  }
  return { loud, left, slow: slow / all, again, timers: take.timers };
}"""

# A browser for a phone, where only a finger that lifts, a click or a key counts as a gesture.
STRICT = ["--autoplay-policy=document-user-activation-required"]
PAD = """() => {
  window.__pad = { connected: true, id: "test", index: 0, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
}"""
# The resort's clock can be moved on, and the minute hand is looked at more often.
CLOCK = """() => {
  const real = Date.now.bind(Date), every = window.setInterval.bind(window);
  window.__later = 0;
  Date.now = () => real() + window.__later;
  window.setInterval = (run, ms, ...rest) => every(run, ms > 3000 ? 150 : ms, ...rest);
}"""
WORKERS = """() => {
  const Real = window.Worker;
  window.__workers = [];
  window.Worker = class extends Real { constructor(url, options) { super(url, options); window.__workers.push(String(url).split("/").at(-1)); } };
}"""
LATE = "() => { window.__later = 1.6 * 3600e3; }"


def listen(browser, base: str) -> None:
    """Every place alone, heard for a while and then left."""
    errors: list[str] = []
    tabs = []
    for _ in range(3):
        page = browser.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script(path=str(LISTENER))
        tabs.append(page)

    def measure(airs: list[str], seconds: int) -> dict[str, dict]:
        """Three at a time: start one take in each tab, then collect them."""
        heard = {}
        for i in range(0, len(airs), len(tabs)):
            batch = list(zip(tabs, airs[i:i + len(tabs)], strict=False))
            for page, air in batch:
                page.goto(f"{base}/404.html")
                page.evaluate(f"(ask) => {{ window.take = ({MEASURE})(ask); }}", [air, seconds])
            for page, air in batch:
                heard[air] = page.evaluate("window.take")
        return heard

    tabs[0].goto(f"{base}/404.html")
    airs = tabs[0].evaluate("""async () => Object.keys((await import("/js/ambience.js")).AIRS)""")
    for air, got in measure(airs, 13).items():
        assert got["left"] == 0, f"{air} is still heard 1.2 seconds after leaving it ({got['left']:.6f})"
        assert got["timers"] == 0, f"{air} left {got['timers']} timers running"
        assert -53 < got["loud"] < -38, f"{air} is out of balance with the rest: {got['loud']:.1f} LUFS"
        assert got["again"] < 0.5, f"{air} says the same thing every other second (match {got['again']:.2f})"
    print(f"PASS {len(airs)} places fall silent within 1.2 seconds, none drowns another and none goes round in circles")

    dry = ["floor", "south", "bar", "dining", "lobby", "street", "sports", "sky", "shops", "bridge", "cards"]
    got = measure(["beach", *dry], 26)
    surf = got.pop("beach")
    over = surf["loud"] - got["floor"]["loud"]
    assert over < 4, f"the surf is {over:.1f} dB over the casino floor"
    assert surf["slow"] > 0.75, f"the beach no longer rolls: {surf['slow']:.0%}"
    for air, heard in got.items():
        assert heard["slow"] < 0.6, f"{air} rises and falls like surf: {heard['slow']:.0%} of its movement is a slow swell"
    print("PASS only the beach rolls like the sea")
    assert not errors, errors
    for page in tabs:
        page.close()


def first_touch(pw, base: str) -> None:
    """Sound starts with the first touch a real phone browser accepts. Read over the debugger: Playwright's own calls count as gestures."""
    browser = pw.chromium.launch(args=STRICT)
    for address, ready, spot in (
        ("index.html?view=hub&guest=1&chips=20000", "window.__casinoReady === true", "[200, 110]"),
        ("rpg/index.html?guest=1&chips=25000&archetype=high_roller&view=2d&quality=low", "Boolean(window.__rpg?.scene?.canMove)",
         "(() => { const r = document.querySelector('.touch-btn--up').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()"),
    ):
        context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page = context.new_page()
        wire = context.new_cdp_session(page)

        def ask(code: str, wire=wire):
            return wire.send("Runtime.evaluate", {"expression": code, "awaitPromise": True, "returnByValue": True})["result"].get("value")

        def until(code: str, seconds: float, what: str, page=page, ask=ask) -> None:
            for _ in range(int(seconds * 5)):
                if ask(code):
                    return
                page.wait_for_timeout(200)
            raise AssertionError(what)

        page.goto(f"{base}/{address}", wait_until="load")
        until(ready, 60, f"{address} did not start")
        heard = "import('/js/sound.js').then((m) => m.nowPlaying().air)"
        assert ask(heard) is None, "something is heard before the first touch"
        x, y = ask(spot)
        wire.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
        page.wait_for_timeout(1500)
        wire.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        until(f"{heard}.then(Boolean)", 8, f"{address}: silent after the first touch, held for a while and let go")
        context.close()
    browser.close()
    print("PASS the first touch starts the sound, on the page and on the walking pad")


def pages(browser, base: str) -> None:
    """The real pages: what is heard before, during and after each screen."""

    def visit(address: str, ready: str, *scripts: str):
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        for script in scripts:
            page.add_init_script(f"({script})()")
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"{base}/{address}", wait_until="load")
        page.wait_for_function(f"window.{ready} === true", timeout=60_000)
        page.keyboard.press("Shift")
        page.wait_for_function("""async () => (await import("/js/sound.js")).nowPlaying().air !== null""")
        return page, errors

    def leave(page) -> None:
        for _ in range(4):
            if not page.locator("body.venue-open").count():
                return
            page.keyboard.press("Escape")
            page.wait_for_timeout(120)
        raise AssertionError("the screen did not close")

    # Screens opened over a casino page used to leave their sound behind.
    page, errors = visit("index.html?view=hub&guest=1&chips=20000", "__casinoReady", WORKERS)
    assert page.evaluate(NOW) == "casino/floor", page.evaluate(NOW)
    page.wait_for_function("""async () => (await import("/js/sound.js")).nowPlaying().layers === 5""", timeout=20_000)
    assert page.evaluate("window.__workers") == ["ambience-worker.js"], "the loops were written on the page's own thread"
    page.locator("#app button", has_text="Pool").first.click()
    page.locator(".pool-overlay--open").wait_for()
    assert page.evaluate(NOW) == "pool/beach", page.evaluate(NOW)
    page.locator(".pool-zone-card", has_text="Hot Tubs").click()
    assert page.evaluate(NOW) == "pool/tubs", page.evaluate(NOW)
    page.keyboard.press("Escape")
    assert page.evaluate(NOW) == "pool/beach", page.evaluate(NOW)
    leave(page)
    assert page.evaluate(NOW) == "casino/floor", f"the pool is still heard in the casino: {page.evaluate(NOW)}"
    page.goto(f"{base}/index.html?view=casino-floor&guest=1&chips=20000", wait_until="load")
    page.wait_for_function("window.__casinoReady === true")
    page.keyboard.press("Shift")
    page.wait_for_function("""async () => (await import("/js/sound.js")).nowPlaying().air === "shops" """)
    page.locator("#app button", has_text="Dining").first.click()
    page.locator("body.venue-open").wait_for()
    assert page.evaluate(NOW) == "lounge/dining", page.evaluate(NOW)
    leave(page)
    assert page.evaluate(NOW) == "hotel/shops", f"the restaurant is still heard in the shops: {page.evaluate(NOW)}"
    assert not errors, errors
    page.close()
    print("PASS closing the pool or a restaurant brings back the page's own sound")

    # Back closes a place opened from the lobby. It used to leave the casino.
    page, errors = visit("index.html?guest=1&chips=20000", "__casinoReady")
    page.locator("#app button", has_text="Mandalay Beach").first.click()
    page.locator(".pool-overlay--open").wait_for()
    page.go_back()
    page.wait_for_function("window.__casinoReady && !document.body.classList.contains('venue-open')", timeout=15_000, polling=100)
    assert page.evaluate(NOW) == "casino/floor", page.evaluate(NOW)
    assert not errors, errors
    page.close()

    # A cabinet gives Back a run to pause, then a card to leave.
    page, errors = visit("index.html?view=arcade-menu&guest=1&chips=20000", "__casinoReady")
    page.locator("#app button", has_text="Neon").first.click()
    page.locator(".cab__play").click()
    state = "document.querySelector('.cab')?.dataset.state ?? null"
    for want in ("paused", None):
        page.go_back()
        page.wait_for_function(f"(want) => ({state}) === want", arg=want, timeout=15_000, polling=100)
    assert page.evaluate("document.getElementById('app').classList.contains('view-arcade-menu')"), "Back left the arcade with the cabinet"
    assert not errors, errors
    page.close()
    print("PASS Back closes a place, and pauses a cabinet before it leaves it")

    # Start opens the menu over the pool; what it leads to must not end up behind the pool.
    page, errors = visit("index.html?view=hub&guest=1&chips=20000", "__casinoReady", PAD, CLOCK)
    page.evaluate("dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: window.__pad }))")
    for choice, view in (("Save this visit", "view-save-guest"), ("Leave to the title", "view-leave")):
        page.evaluate("document.getElementById('app').classList.contains('view-hub') || document.querySelector('.hud__home, [data-home]')?.click()")
        page.evaluate("async () => { if (!document.querySelector('.pool-overlay--open')) [...document.querySelectorAll('#app button')].find((b) => b.textContent.includes('Mandalay Beach')).click(); }")
        page.locator(".pool-overlay--open").wait_for()
        page.evaluate("window.__pad.buttons[9] = { pressed: true, value: 1 }")
        page.locator("dialog.modal[open]").wait_for()
        page.evaluate("window.__pad.buttons[9] = { pressed: false, value: 0 }")
        page.locator("dialog.modal[open] button", has_text=choice).click()
        page.wait_for_function("(view) => document.getElementById('app').classList.contains(view)", arg=view)
        assert not page.locator("body.venue-open").count(), f"{choice}: the pool is still in front of it"
        page.keyboard.press("Escape")
        page.wait_for_function("document.getElementById('app').classList.contains('view-hub')")

    # The casino's nights are nights: the gulls go home, at the pool and on the page under it.
    night = """async () => (await import("/js/sound.js")).nowPlaying().night"""
    page.locator("#app button", has_text="Mandalay Beach").first.click()
    assert page.evaluate(NOW) == "pool/beach" and not page.evaluate(night), "it is night at noon"
    page.evaluate(LATE)
    page.wait_for_function(night, timeout=15_000, polling=100)
    assert not errors, errors
    page.close()
    print("PASS the menu's screens come to the front, and night falls on the casino's pool")

    # Room to room on foot, then a game and the pool opened inside rooms.
    page, errors = visit("rpg/index.html?guest=1&chips=25000&archetype=high_roller&view=2d", "__rpgReady")
    page.wait_for_function("window.__rpg?.scene?.canMove", timeout=60_000)
    rooms = page.evaluate("""async () => Object.fromEntries(Object.entries((await import("/rpg/js/systems/AudioManager.js")).ROOMS).map(([id, room]) => [id, room.air]))""")

    def walk_to(room: str) -> None:
        page.evaluate("""async (room) => { const { getMapDefinition } = await import("/rpg/js/systems/MapData.js"); const { x, y } = getMapDefinition(room).spawn ?? { x: 10, y: 10 }; __rpg.scene._transitionMap(room, x, y, ""); }""", room)
        page.wait_for_function("(room) => __rpg.scene.currentMapId === room && !__rpg.scene._transitioning", arg=room)
        page.wait_for_timeout(60)
        heard = page.evaluate(NOW).split("/")[1]
        assert heard == rooms[room], f"{room} sounds like {heard}, not {rooms[room]}"

    for room in ("mandalay_beach", "main_resort", "rave_stage", "spa", "strip_sidewalk", "high_limit_salon", "mandalay_beach", "guest_room"):
        walk_to(room)
    print("PASS each room of the walk is heard on its own")

    walk_to("main_resort")
    for encounter, heard in (("pool", "pool/beach"), ("bar_skyfall", "lounge/sky"), ("cashier", "casino/cage"), ("vegas_strip_drive", "strip/limo")):
        page.evaluate("(id) => { __rpg.scene._runEncounter(id, null); }", encounter)
        page.wait_for_function("""async (want) => { const s = (await import("/js/sound.js")).nowPlaying(); return `${s.band}/${s.air}` === want; }""", arg=heard, timeout=20_000, polling=100)
        for _ in range(6):
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)
            if page.evaluate(NOW) == "casino/floor":
                break
        assert page.evaluate(NOW) == "casino/floor", f"{encounter} left {page.evaluate(NOW)} in the casino"
    print("PASS a game or a screen opened in a room gives the room back")

    # A set called off in the count-in gives the club back while its card is still up.
    walk_to("house_of_blues")
    page.evaluate("() => { __rpg.scene._runEncounter('house_of_blues', null); }")
    page.locator(".rhythm-start").click()
    page.wait_for_function("""async () => (await import("/js/sound.js")).nowPlaying().air === null""")
    page.keyboard.press("Escape")
    page.locator(".cab__quit").click()
    page.wait_for_timeout(100)
    assert page.evaluate(NOW) == "club/crowd", f"the club is silent after a set that never began: {page.evaluate(NOW)}"
    page.locator(".cab__leave").click()
    page.wait_for_function("!__rpg.encounters.isAnyActive()")
    assert not errors, errors
    page.close()
    print("PASS a set called off in the count-in gives the club back")

    # Behind a screen that fills the page the room is not drawn, but its clock goes on.
    page, errors = visit("rpg/index.html?guest=1&chips=25000&archetype=high_roller&view=2d", "__rpgReady", CLOCK)
    page.wait_for_function("window.__rpg?.scene?.canMove", timeout=60_000)
    page.evaluate("""() => { const { view } = __rpg.scene; const draw = view.frame.bind(view); window.__drawn = 0; view.frame = (...a) => { window.__drawn += 1; draw(...a); }; }""")

    def drawn(ms: int = 700) -> int:
        start = page.evaluate("window.__drawn")
        page.wait_for_timeout(ms)
        return page.evaluate("window.__drawn") - start

    page.evaluate("() => { __rpg.scene._runEncounter('pool', null); }")
    page.locator(".pool-overlay--open").wait_for()
    assert drawn() == 0, "the room is still drawn behind the pool"
    page.locator(".pool-zone-card", has_text="Cabanas").click()
    page.evaluate("""async () => { const { VenueOverlay } = await import("/js/ui/venue-overlay.js"); const root = document.getElementById("bar-overlay"); window.__second = new VenueOverlay(root, {}, { name: "bar", openClass: "bar-overlay--open", bodyClass: "bar-open", label: "Bar", sound: ["lounge", { air: "bar" }] }); __second.setSession(__rpg.session); __second._enter(); __second._leave(); }""")
    assert drawn() == 0, "closing a screen on top of the pool wakes the room under it"
    page.evaluate(LATE)
    page.wait_for_function("""async () => __rpg.scene.dayPhase.id === 3 && (await import("/js/sound.js")).nowPlaying().night""", timeout=15_000, polling=100)
    page.evaluate("() => { __rpg.dialogue.showSystemMessage('The front desk calls.', { durationMs: 60000 }); }")
    assert page.locator("#dialogue-overlay").is_hidden(), "a notice was shown where nobody could read it"
    leave(page)
    page.wait_for_function("window.__drawn > 0 && __rpg.scene.canMove")
    page.locator("#dialogue-overlay", has_text="The front desk calls.").wait_for()
    assert drawn(1500) > 0, "the room did not wake up"
    page.wait_for_function("!__rpg.dialogue.isBlocking?.()")
    page.evaluate("__rpg.menu.open()")
    assert drawn(1500) > 0, "the room rests behind a menu it can be seen through"
    assert not errors, errors
    page.close()
    print("PASS the room rests behind a screen that fills the page, and its clock does not")


def main() -> int:
    from playwright.sync_api import sync_playwright

    port = free_port()
    httpd = serve(port)
    base = f"http://127.0.0.1:{port}"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        if "--pages" not in sys.argv:
            listen(browser, base)
        if "--listen" not in sys.argv:
            pages(browser, base)
        browser.close()
        if "--listen" not in sys.argv:
            first_touch(pw, base)
    httpd.shutdown()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
