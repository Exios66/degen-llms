#!/usr/bin/env python3
"""Browser regressions for the resort walk (docs/rpg/) against a local static server.

Covers the title-screen disclaimer and source link, the HUD clock vs. the
world phase, the guest card wardrobe (looks only, guest type locked), the
leave-the-walk confirmation, a set at the House of Blues, a fare in Strip
Drive, easter eggs saving immediately, doors on the autosave frame,
conversations over waiting notices, daylight outdoors, room title cards,
overheard small talk, photo mode, the hour in every window, lights held still for
reduced motion, walls that open only for whoever stands behind them, signs, taps that act once on a phone, the phone's
status bar, the menu and the phone together, and the guest-type perks (High Roller salon
floor, Convention Goer buy-in bonus, none for terminal-only sessions). Runs
without WebGL, on the flat view, except photo mode, the windows, the lights and the walls, which need the 3D view;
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
    # Every shader is built again for the full picture: slow work without a graphics card.
    page.keyboard.press("c")
    page.wait_for_selector("#photo-mode[open]", timeout=30000)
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

    # Under an open sky the camera looks up at the town from just above the sand, and gives its lens back when it leaves.
    lens = page.evaluate("__rpg.scene.view.stage.camera.fov")
    page.evaluate("() => { const { photo } = __rpg.scene; photo._nudge('pitch', -99); photo.shot.wide = 2; }")
    page.wait_for_function("(fov) => __rpg.scene.view.stage.camera.fov > fov + 10", arg=lens, timeout=20000)
    assert page.evaluate("[__rpg.scene.photo.shot.pitch, __rpg.scene.view.stage.camera.position.y >= 0.5]") == [-0.5, True]
    page.evaluate("() => { __rpg.scene.photo.shot.wide = 1; __rpg.scene.photo.shot.pitch = 0.4; }")

    # Any time between the four hours has its own light, and the caption names the part of the day it falls in.
    page.get_by_label("Time", exact=True).fill("86")
    turned = page.evaluate("[__rpg.scene.photo.shot.phase, Math.round(__rpg.scene.view.room.clock * 144), document.querySelector('output[for=photo-clock]').textContent, document.querySelector('.photo-caption small').textContent]")
    assert turned[:3] == [2, 86, "19:20"] and "Neon dusk" in turned[3], turned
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
    page.wait_for_selector("#photo-mode[open]", timeout=30000)
    page.get_by_role("button", name="Leave photo mode").first.click()
    page.wait_for_function("!__rpg.scene._blocked()", timeout=5000)
    print("PASS leaving photo mode puts everything back, and the menu opens it too")

    # The bridge and the beach stage once kept late night whatever the clock said. Card, light and picture now name the resort's hour.
    for room, x, y in (("sky_bridge", 15, 14), ("rave_stage", 15, 24)):
        go_to(page, room, x, y)
        card = page.evaluate("[document.querySelector('#map-banner').textContent, __rpg.scene.dayPhase.label, __rpg.scene.view.hasHours]")
        assert card[1] in card[0] and card[2], card
    page.evaluate("() => { const { scene } = __rpg; scene.openPhoto(); scene.photo.shot.phase = 1; scene.photo._sync(); }")
    assert page.inner_text(".photo-caption small").lower().endswith("midday"), page.inner_text(".photo-caption small")
    with page.expect_download(timeout=60000) as saved:
        page.evaluate("__rpg.scene.photo.take()")
    assert saved.value.suggested_filename == "mandalay-bay-rave-stage-midday.png", saved.value.suggested_filename
    print("PASS no room keeps an hour of its own")
    assert not errors, errors
    page.close()


# Everything below draws frames by hand: the stage's own loop is stopped and its clock moved on.
DRAW = """() => {
  const { stage } = __rpg.scene.view; stage.stop(); const { render } = stage; let now = 1000;
  const step = (n, ms) => { for (let i = 0; i < n; i += 1) { stage._lastTime = now; now += ms; stage.frame(now); } };
  const copy = document.createElement('canvas'); copy.width = stage.canvas.width; copy.height = stage.canvas.height;
  const ctx = copy.getContext('2d', { willReadFrequently: true });
  window.draw = {
    run(n, ms = 50) { stage.render = () => {}; step(n, ms); stage.fade = 0; stage._fadeTween = null; stage.render = render; },
    frame(ms = 50) { stage.render = render; step(1, ms); return this.read(); },
    read() { ctx.drawImage(stage.canvas, 0, 0); return ctx.getImageData(0, 0, copy.width, copy.height).data; },
    changed(a, b) { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n += 1; return (400 * n) / a.length; },
  };
}"""


def draw_room(browser, base, room, x, y, **context):
    page = browser.new_page(viewport={"width": 640, "height": 400}, **context)
    page.goto(base + "?guest=1&archetype=high_roller&chips=6000&quality=low", wait_until="load")
    wait_for_overworld(page)
    page.evaluate("() => { __rpg.scene._greet = () => {}; }")
    go_to(page, room, x, y)
    page.evaluate(DRAW)
    return page


def check_held_lights(browser, base):
    """Reduced motion: the show lights hold still. Without it they sweep."""
    moved = {}
    for motion in ("reduce", "no-preference"):
        page = draw_room(browser, base, "ultra_arena", 15, 6, reduced_motion=motion)
        moved[motion] = page.evaluate("() => { draw.run(30); const a = draw.frame(); draw.run(59); return draw.changed(a, draw.frame()); }")
        page.close()
    assert moved["reduce"] < 10 and moved["no-preference"] > 20, moved
    print(f"PASS reduced motion holds the show lights and screens still ({moved['reduce']:.0f}% of the picture moves, not {moved['no-preference']:.0f}%)")


def check_walls_and_signs(browser, base):
    """A wall opens for a guest behind it and not beside one, and the escalator signs can be read."""
    page = draw_room(browser, base, "staff_corridor", 12, 5)
    opened = """async () => {
      const { SHARED } = await import('../js/gfx/kit.js'); const { stage, room } = __rpg.scene.view;
      // Only the walls: a shelf in front of the guest may open as it likes.
      room.scene.traverse((o) => { if ((o.isMesh || o.isPoints) && !/:close:/.test(o.material.customProgramCacheKey?.() ?? '')) o.visible = false; });
      // White behind them, or an opening in a dark wall does not show: black upon black. Laid at the last moment, for with every step of the clock the room paints its own again.
      const look = (cut) => { room.scene.background.set(0xffffff); SHARED.uCut.value = cut; stage.render(); return draw.read(); };
      draw.run(20); draw.frame(); return draw.changed(look(1), look(0));
    }"""
    beside = page.evaluate(opened)
    page.close()
    page = draw_room(browser, base, "guest_corridor", 5, 7)
    behind = page.evaluate(opened)
    page.close()
    assert beside < 0.02 < 0.2 < behind, (beside, behind)
    print("PASS a wall opens for the guest behind it and stays whole beside one")

    page = draw_room(browser, base, "mandalay_place", 15, 5)
    contrast = page.evaluate("""() => {
      draw.run(20); const d = draw.frame(); const { stage, room } = __rpg.scene.view; const V = room.sunDir.constructor; const { width: w, height: h } = stage.canvas;
      const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return [[12.3, 3.75, 2.1, 0.62, 0.62], [18.7, 3.75, 2.1, 0.62, 0.62]].map(([x, y, z, hw, hh]) => {
        const at = [[-hw, hh], [hw, hh], [-hw, -hh], [hw, -hh]].map(([a, b]) => { const v = new V(x + a, y + b, z).project(stage.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; });
        const [xs, ys] = [0, 1].map((k) => at.map((p) => p[k])); const seen = [];
        for (let j = Math.ceil(Math.min(...ys)); j < Math.max(...ys); j += 1) for (let i = Math.ceil(Math.min(...xs)); i < Math.max(...xs); i += 1) { const k = (j * w + i) * 4; seen.push(0.2126 * lin(d[k]) + 0.7152 * lin(d[k + 1]) + 0.0722 * lin(d[k + 2])); }
        seen.sort((a, b) => a - b); return (seen[Math.floor(seen.length * 0.97)] + 0.05) / (seen[Math.floor(seen.length * 0.3)] + 0.05);
      });
    }""")
    assert min(contrast) > 2.4, contrast
    print("PASS the escalator signs stand out from their boards")
    page.close()


def check_windows(browser, base):
    """The day outside is the day in the window, and in the light it throws on the floor."""
    page = browser.new_page(viewport={"width": 640, "height": 400})
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "?guest=1&archetype=high_roller&chips=6000&quality=low", wait_until="load")
    wait_for_overworld(page)

    # A prop that shows the sky, or lets it in, belongs in a room that is told the hour.
    windows = page.evaluate("""async () => {
      const { getProp } = await import('../js/gfx/kit.js');
      const { ROOMS } = await import('./js/world3d/rooms/index.js');
      const found = {};
      for (const [id, room] of Object.entries(ROOMS)) {
        const seen = room.props.filter(({ p, v }) => { const made = getProp(p, v); return made.buckets.some((b) => b.material.name === 'kit-sky' || b.material.name.startsWith('vegas-pane')) || made.lights.some((l) => l.from); });
        if (seen.length || room.theme.view) found[id] = [seen.length > 0, Boolean(room.theme.view || room.theme.outdoor)];
      }
      return found;
    }""")
    rooms = ["guest_room", "guest_corridor", "skyfall_lounge", "foundation_room", "mandalay_place", "delano_wing", "luxor_atrium"]
    assert all(windows.get(room) == [True, True] for room in rooms), windows
    assert all(told for _, told in windows.values()), windows

    hours = page.evaluate("""async (rooms) => {
      const { resolveTheme, lightAt } = await import('./js/world3d/themes.js');
      const { ROOMS } = await import('./js/world3d/rooms/index.js');
      const street = resolveTheme(ROOMS.strip_sidewalk.theme);
      return rooms.map((id) => { const at = [0, 1, 2, 3].map((h) => lightAt(resolveTheme(ROOMS[id].theme), h)); const n = (pick) => new Set(at.map((l) => JSON.stringify(pick(l)))).size;
        return [n((l) => l.sky), n((l) => l.outside), n((l) => l.shaft), n((l) => l.key), at[1].windows === lightAt(street, 1).windows, at[3].shaft[1] < at[1].shaft[1] / 2]; });
    }""", [*rooms, "spa"])
    assert all(h == [4, 4, 4, 4, True, True] for h in hours), hours

    go_to(page, "guest_room", 15, 9)
    assert page.evaluate("__rpg.scene.view.hasHours")
    glass = page.evaluate("""async () => {
      const { SHARED, SKY } = await import('../js/gfx/kit.js'); const { room } = __rpg.scene.view; const out = [];
      for (const hour of [0, 1, 2, 3]) { room.setPhase(hour, 0); room.update(0.1, 1, room.sun.position.clone()); out.push([SKY.uTop.value.getHex(), SHARED.uShaft.value.toArray().map((n) => n.toFixed(2)).join(), SHARED.uOutside.value.w, SHARED.uWindows.value]); }
      return out;
    }""")
    assert len({g[0] for g in glass}) == 4 and len({g[1] for g in glass}) == 4 and all(g[2] == 1 for g in glass), glass
    assert glass[1][3] < 0.2 < 0.9 < glass[3][3], glass
    print("PASS every window shows the hour's sky, and its light on the floor agrees")

    go_to(page, "strip_sidewalk", 15, 14)
    sky = page.evaluate("""async () => {
      const { SHARED, SKY } = await import('../js/gfx/kit.js'); const { room } = __rpg.scene.view; const spot = room.sun.position.clone();
      // A painted room turns its lamp up and down, a traced one keeps the lamp as it is and gives it the strength with the colour: what arrives is both together.
      const strength = () => { const { intensity, color: { r, g, b } } = room.sun; return room.traced ? intensity * Math.max(r, g, b) : intensity; };
      const turn = (from, to) => { room.setPhase(from, 0); room.update(0.1, 1, spot); room.setPhase(to, 6); return Array.from({ length: 62 }, () => { room.update(0.1, 1, spot); const c = SKY.uSun.value; return [...SKY.uSunAt.value.toArray(), c.r + c.g + c.b, ...room.sunDir.toArray(), strength(), SKY.uMoonAt.value.y]; }); };
      const dawn = turn(3, 0); const day = turn(0, 2); const dusk = turn(2, 3);
      return { dawn, day, dusk, plain: SHARED.uOutside.value.w, lens: room.city.frame.lens };
    }""")
    dawn, day, dusk = sky["dawn"], sky["day"], sky["dusk"]
    assert dawn[0][1] < 0 < dawn[-1][1] and dusk[-1][1] < 0 and dusk[-1][3] < 0.01 and dusk[-1][8] > 0.3, (dawn[::10], dusk[::10])
    # The sun crosses the sky in one sweep: it is never seen in one place and then in another.
    # The street shows it through the wide lens of its town, which is taken off again to see how far it really goes.
    def truly(row):
        x, y, z = row[0], row[1], row[2] * sky["lens"]
        size = (x * x + y * y + z * z) ** 0.5
        return x / size, y / size, z / size

    path = [truly(row) for row in day]
    seen = [sum((p - q) ** 2 for p, q in zip(a, b, strict=True)) ** 0.5 for a, b in zip(path, path[1:], strict=False)]
    assert 0 < max(seen) < 0.12 and max(row[1] for row in day) > 0.3, (max(seen), day[::10])
    # So do the shadows; where the lamp goes from the sun to the moon, it is out.
    for path in (dawn, day, dusk):
        for a, b in zip(path, path[1:], strict=False):
            if sum((p - q) ** 2 for p, q in zip(a[4:7], b[4:7], strict=True)) ** 0.5 > 0.25:
                assert min(a[7], b[7]) < 0.35, (a, b)
    # Its light comes from its own side of the street.
    assert all(row[0] * row[4] > 0 for row in (dawn[-1], day[30], day[-1])) and sky["plain"] == 0, sky["plain"]
    print("PASS the sun rises, crosses and sets where it does over Las Vegas, and its light comes from there")

    # The clock on screen and the light in the room are one: both move while the guest stands there, and a held hour is given back.
    follows = page.evaluate("""async () => {
      const { SKY } = await import('../js/gfx/kit.js'); const { scene, session } = __rpg; const { view } = scene; const at = (clock) => { session.worldCycle.clockAnchorMs = Date.now() - clock * 7200000; session.worldCycle.processedDay = 0; scene._tickWorldCycle(); };
      const frames = (n) => new Promise((done) => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); });
      view.room.release(); at(0.54); await frames(3); const before = [view.room.clock, SKY.uSunAt.value.y, document.querySelector('.hud-time').textContent];
      at(0.6); await frames(3); const after = [view.room.clock, SKY.uSunAt.value.y, document.querySelector('.hud-time').textContent];
      return { before, after };
    }""")
    assert abs(follows["before"][0] - 0.54) < 0.004 and abs(follows["after"][0] - 0.6) < 0.004 and follows["before"][1] > 0 > follows["after"][1], follows
    assert "17:5" in follows["before"][2] and "19:2" in follows["after"][2], follows
    print("PASS the sun, the clock on screen and the resort's clock agree")
    assert not errors, errors
    page.close()


def open_guest(browser, base, query, **context):
    """A guest in the lobby who has already met Chip Chandler, with no notices waiting."""
    page = browser.new_context(**context).new_page()
    page.on("pageerror", lambda e: page.problems.append(str(e)))
    page.problems = []
    page.goto(f"{base}?guest=1&archetype=high_roller&{query}", wait_until="load")
    wait_for_overworld(page)
    page.evaluate("""() => { __rpg.saveAdapter.setFlag('tutorial_complete'); __rpg.scene._greet = () => {}; }""")
    settle(page)
    return page


def settle(page):
    """Close whatever is open and wait until the guest can walk."""
    page.evaluate("""() => {
      const { menu, dialogue, terminalHost, rewardsPhone } = __rpg;
      terminalHost.close();
      if (menu.isActive()) menu.close();
      if (rewardsPhone.isOpen()) rewardsPhone.close();
      dialogue._toasts = [];
      if (dialogue.isBlocking()) dialogue.close();
      if (dialogue.isActive()) dialogue._dismissSystem();
    }""")
    page.wait_for_function("!__rpg.scene._blocked()", timeout=10000)
    page.wait_for_timeout(150)


def check_one_tap(browser, base):
    """Whatever opens as the finger lands must not also get the click of that finger."""
    for width in (360, 390):
        page = open_guest(browser, base, "chips=25000", viewport={"width": width, "height": 844}, has_touch=True, is_mobile=True)
        cdp = page.context.new_cdp_session(page)

        def tap(x, y, ms, cdp=cdp, page=page):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            page.wait_for_timeout(ms)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            page.wait_for_timeout(300)

        def middle(selector, page=page):
            box = page.locator(selector).first.bounding_box()
            return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

        for ms in (30, 150, 600):
            settle(page)
            tap(*middle(".touch-btn--menu"), ms)
            state = page.evaluate("[__rpg.menu.isActive() && __rpg.menu._page, __rpg.terminalHost.isActive()]")
            assert state == ["root", False], f"gear held {ms} ms at {width}: {state}"
        tap(*middle("#menu-overlay .menu-panel-list li:nth-child(6) button"), 80)
        assert page.evaluate("__rpg.menu._page") == "bag", "a second tap does not work the menu"

        # A machine you stand beside opens as the finger lands: the stakes are still yours to pick.
        settle(page)
        go_to(page, "main_resort", 15, 24)
        settle(page)
        page.evaluate("""() => { const { scene } = __rpg; const slot = scene.usables.find((u) => u.encounter === 'slots' && !u.dialogue);
          scene.walkTo(Math.floor(slot.x), Math.floor(slot.z), slot); }""")
        page.wait_for_function("__rpg.encounters.isAnyActive()", timeout=30000)
        for ms in (30, 300):
            settle(page)
            at = page.evaluate("""() => { const { scene } = __rpg; const slot = scene.nearbyUse; const box = scene.canvas.getBoundingClientRect();
              __rpg.terminalHost.runtime.stakeTier = null;
              const p = scene.view.project(slot.x, slot.height * 0.5, slot.z); return [p.x + box.x, p.y + box.y]; }""")
            tap(*at, ms)
            state = page.evaluate("[__rpg.terminalHost.isActive(), __rpg.terminalHost.runtime.stakeTier?.id ?? null]")
            assert state == [True, None], f"machine tapped for {ms} ms at {width}: {state}"

        # A tap that finishes the line leaves the answer to you.
        for y in (790, 740, 690, 640):
            settle(page)
            page.evaluate("""() => { const { dialogue } = __rpg; dialogue.setTextSpeed('slow'); window.__picked = null;
              dialogue._pickChoice = (choice) => { window.__picked = choice.label; };
              void dialogue.start('steve_harvey_greet'); }""")
            page.wait_for_timeout(100)
            tap(width / 2, y, 80)
            assert page.locator(".dialogue-choices button").count() == 4
            assert page.evaluate("window.__picked") is None, f"tap at {y}: {page.evaluate('window.__picked')}"
        tap(*middle(".dialogue-choices li:nth-child(2) button"), 80)
        assert page.evaluate("window.__picked") == "Just watching for now."
        page.evaluate("delete __rpg.dialogue._pickChoice")

        # Holding the pad still walks from the first moment.
        settle(page)
        x, y = middle(".touch-btn--left")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
        assert page.evaluate("__rpg.scene.touchPad.state.left")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page.wait_for_function("!__rpg.scene.touchPad.state.left", timeout=2000)
        assert not page.problems, page.problems
        page.context.close()
    print("PASS a tap on a phone acts once: the gear, a machine beside you, and the end of a line")


def check_phone_bars(browser, base):
    page = open_guest(browser, base, "chips=25000", viewport={"width": 360, "height": 780}, has_touch=True, is_mobile=True)
    for width in (360, 390):
        page.set_viewport_size({"width": width, "height": 780})
        for size in ("normal", "large"):
            for chips in (25000, 999999, 1234567, 123481789):
                at = page.evaluate("""async ([size, chips]) => {
                  (await import('../js/settings.js')).setSetting('text', size);
                  __rpg.session.wallet.balance = chips;
                  __rpg.saveAdapter.rpg.worldTime = 23 * 60 + 59;
                  const { renderHud } = await import('./js/systems/WalkHud.js');
                  renderHud(document.getElementById('hud'), __rpg.saveAdapter, __rpg.questManager);
                  const box = (s) => document.querySelector(s).getBoundingClientRect();
                  return { gear: box('.walk-hud__keys button:last-child').right, keys: box('.walk-hud__keys').left, time: box('.hud-time').right,
                    cut: [...document.querySelectorAll('.walk-hud > *')].some((n) => n.scrollWidth > n.clientWidth + 1) };
                }""", [size, chips])
                where = f"{width} px, {size} text, {chips} chips: {at}"
                assert at["gear"] <= width - 8 and at["time"] < at["keys"] and not at["cut"], where
    page.evaluate("async () => { (await import('../js/settings.js')).setSetting('text', 'normal'); __rpg.session.wallet.balance = 9876543210; __rpg.menu.open('dex'); }")
    assert page.locator("[aria-label='Close menu']").bounding_box()["x"] + 40 <= 390 - 8
    settle(page)

    # A notice over a venue or a game leaves its bar, its way out and its choices alone.
    page.evaluate("""async () => { __rpg.session.wallet.balance = 25000; void __rpg.encounters.start('restaurant_aureole', {});
      (await import('../js/ui/dialogs.js')).toast({ title: 'New quest', text: 'Something to do.', ms: 20000 }); }""")
    page.wait_for_selector(".dining-overlay--open .venue__bar", timeout=8000)
    page.wait_for_timeout(600)
    notice, bar = page.locator(".toast").bounding_box(), page.locator(".venue__bar").bounding_box()
    assert notice["y"] > 600 and notice["height"] <= 50 and bar["y"] + bar["height"] < notice["y"], (notice, bar)
    page.evaluate("__rpg.encounters.diningOverlay.close()")
    page.set_viewport_size({"width": 740, "height": 360})
    settle(page)
    page.evaluate("void __rpg.dialogue.start('steve_harvey_greet')")
    page.keyboard.press("Enter")
    page.wait_for_selector(".dialogue-choices button")
    page.wait_for_timeout(400)
    notice, box = page.locator(".toast").bounding_box(), page.locator(".dialogue-text").bounding_box()
    assert notice["y"] + notice["height"] < box["y"], (notice, box)
    assert not page.problems, page.problems
    page.context.close()
    print("PASS the gear stays on a 360 px screen whatever the balance, and notices keep off venues and answers")


def check_menu_and_phone(browser, base):
    page = open_guest(browser, base, "chips=25000", viewport={"width": 1100, "height": 650})
    phone, menu = "__rpg.rewardsPhone.isOpen()", "__rpg.menu.isActive()"
    # P works through a passing notice, and always puts the phone away.
    page.evaluate("__rpg.dialogue.showSystemMessage('A notice.', { durationMs: 60000 })")
    page.keyboard.press("p")
    assert page.evaluate(phone)
    page.keyboard.press("p")
    assert not page.evaluate(phone)
    settle(page)
    # From the menu, P does what the row that prints it does: one thing on screen, and Esc closes that.
    page.keyboard.press("Escape")
    page.wait_for_selector(".menu-root")
    page.keyboard.press("p")
    page.wait_for_function(phone, timeout=3000)
    assert not page.evaluate(menu)
    page.keyboard.press("Escape")
    assert not page.evaluate(phone) and not page.evaluate(menu)
    assert page.evaluate("document.activeElement.tagName") == "CANVAS"
    page.keyboard.press("m")
    page.keyboard.press("p")
    assert page.evaluate(menu) and not page.evaluate(phone)
    page.keyboard.press("Escape")
    page.keyboard.press("m")
    assert page.evaluate("__rpg.menu._page") == "map", "the letter beside a row does not open it"
    settle(page)
    print("PASS P opens the phone in place of the menu, and closes it through a notice")

    # The guest card tells the day, and keeps telling it.
    page.keyboard.press("Escape")
    card = page.inner_text(".menu-summary__when")
    assert re.search(r"member\. Day 1, \w+", card), card
    page.evaluate("() => { __rpg.menu._when = () => 'Later'; __rpg.scene.onHudUpdate(); }")
    assert page.inner_text(".menu-summary__when") == "Later"
    page.evaluate("delete __rpg.menu._when")
    settle(page)

    # Choosing the last quest leaves you at the last quest, and nothing blinks.
    page.evaluate("""() => { const { questManager, menu } = __rpg;
      for (const id of Object.keys(questManager.defs)) questManager.start(id);
      menu.open('quests'); }""")
    state = """() => { const body = document.querySelector('.menu-panel-body');
      return [body.scrollTop, getComputedStyle(document.querySelector('.menu-panel')).animationName]; }"""
    page.wait_for_timeout(300)
    page.locator(".menu-panel-list--quests li:last-child button").click()
    top, animation = page.evaluate(state)
    assert top > 200 and animation == "none", (top, animation)
    assert page.locator(".menu-panel-list--quests li:last-child").get_by_text("Following").is_visible()
    settle(page)
    page.evaluate("void __rpg.dialogue.start('chip_chandler_intro')")
    entrance = "getComputedStyle(document.querySelector('.dialogue-box')).animationName"
    assert page.evaluate(entrance) == "talk-in"
    page.keyboard.press("Enter")
    page.keyboard.press("Enter")
    assert page.evaluate(entrance) == "none"
    settle(page)
    print("PASS the menu keeps its place, tells the day and does not blink")

    # One name for one person: the tag, the map and the quests.
    names = page.evaluate("""async () => {
      const { updateStaffOverride } = await import('../js/staff-manifest.js');
      updateStaffOverride(__rpg.session, 'npcs', 'barkeep_betty', { name: 'Zelda Zap' });
      const { rpg } = __rpg.session;
      rpg.mapVisits = { ...rpg.mapVisits, betty_bar: 1, main_resort: 1 };
      delete rpg.quests?.bar_crawl; delete __rpg.questManager.quests.bar_crawl;
      __rpg.menu.open('map');
      const said = (room) => { document.querySelector(`[data-room="${room}"]`).click(); return document.querySelector('.resort-map__detail').textContent; };
      const [bar, floor] = [said('betty_bar'), said('main_resort')];
      __rpg.menu._go('quests');
      return { bar, floor, dealer: __rpg.scene._dealerForZone('blackjack').name, quests: document.querySelector('.menu-panel-body').textContent };
    }""")
    assert "Zelda Zap" in names["bar"] and "Barkeep Betty" not in names["bar"], names
    assert names["dealer"] in names["floor"] and "Pit" not in names["floor"], names
    assert "Talk to Zelda Zap" in names["quests"], names
    settle(page)

    # Every mention of your room is the room the hotel gave you.
    room = page.evaluate("""async () => {
      const { giveItem, bagContents } = await import('./js/systems/Inventory.js');
      giveItem(__rpg.session, 'room_key');
      return { number: String(__rpg.session.hotel.roomNumber), bag: bagContents(__rpg.session).find((i) => i.id === 'room_key').note };
    }""")
    go_to(page, "guest_corridor", 15, 12)
    settle(page)
    door = page.evaluate("[__rpg.scene.actors.get('hotel_room_door').name, __rpg.scene.usables.map((u) => u.speaker ?? '').join()]")
    page.evaluate("void __rpg.dialogue.start('hotel_room_door')")
    page.keyboard.press("Enter")
    said = [room["bag"], door[0], page.inner_text(".dialogue-text")]
    assert all(room["number"] in text for text in said) and "24-1" not in "".join([*said, door[1]]), (room, door, said)
    settle(page)
    print("PASS the map, the quests, the bag and the doors use the names and numbers in the room")
    assert not page.problems, page.problems
    page.context.close()

    # Chip Chandler waits for the menu to close before he says hello.
    page = browser.new_page()
    page.goto(base + "?guest=1&archetype=high_roller&chips=6000", wait_until="load")
    wait_for_overworld(page)
    # Stepping in and straight out again leaves him, and his welcome, in the lobby.
    page.evaluate("""async () => {
      const { scene } = __rpg;
      scene._transitionMap('registration_lobby', 15, 20, '');
      while (scene.currentMapId !== 'registration_lobby') await new Promise((r) => setTimeout(r, 5));
      scene._transitionMap('strip_sidewalk', 15, 20, '');
    }""")
    page.wait_for_timeout(1500)
    assert page.evaluate("[__rpg.scene.currentMapId, __rpg.dialogue.isBlocking()]") == ["strip_sidewalk", False]
    page.evaluate("__rpg.scene._transitionMap('registration_lobby', 15, 20, '')")
    page.wait_for_function("__rpg.scene.currentMapId === 'registration_lobby' && __rpg.scene.canMove", timeout=20000)
    page.keyboard.press("m")
    page.wait_for_timeout(1500)
    assert page.evaluate("[__rpg.menu.isActive(), __rpg.dialogue.isBlocking()]") == [True, False]
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    page.wait_for_function("__rpg.dialogue.isBlocking()", timeout=5000)
    assert "Chip Chandler" in page.inner_text("#dialogue-overlay")
    page.close()
    print("PASS Chip Chandler waits for the menu to close")


def check_title_back(browser, base):
    page = browser.new_page()
    page.goto(base + "?skipIntro=1", wait_until="load")
    page.locator(".save-card.is-empty button").first.click()
    page.keyboard.press("Escape")
    page.wait_for_selector(".save-grid", timeout=3000)
    page.locator(".save-card.is-empty button").first.click()
    page.fill("#title-name", "Wilhelmina")
    page.fill("#title-chips", "7777")
    page.keyboard.press("Enter")
    page.wait_for_selector(".character-creator", timeout=5000)
    page.keyboard.press("Escape")
    # One step back, with the form as it was, and nothing saved yet.
    assert page.input_value("#title-name") == "Wilhelmina" and page.input_value("#title-chips") == "7777"
    page.keyboard.press("Escape")
    page.wait_for_selector(".save-grid", timeout=3000)
    assert page.locator(".save-card.is-empty").count() == 5
    page.locator(".save-card.is-empty button").first.click()
    page.fill("#title-name", "Wilhelmina")
    page.fill("#title-chips", "7777")
    page.keyboard.press("Enter")
    page.click(".character-creator__archetype[data-archetype='local']")
    page.click(".character-creator__confirm")
    wait_for_overworld(page)
    saved = page.evaluate("""async () => { const core = await import('../js/core.js'); const s = core.loadSlot(1);
      return [s.playerName, s.wallet.balance, s.rpg.archetype, __rpg.session.slotId]; }""")
    assert saved == ["Wilhelmina", 7777, "local", 1], saved
    page.close()
    print("PASS Esc steps back on the title, and a slot is taken only when the look is confirmed")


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
        # The rave stage stands outdoors and follows the clock like every place under the sky.
        assert light == [4, 4, 1, 4], light
        print("PASS outdoor rooms are lit by the hour, rooms without a window are not")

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

        # ── Phone taps, bars, menu and title ──────────────────────────────
        check_one_tap(browser, base)
        check_phone_bars(browser, base)
        check_menu_and_phone(browser, base)
        check_title_back(browser, base)
        browser.close()

        # ── Photo mode: the 3D view, in software if need be ───────────────
        browser = p.chromium.launch()
        check_photo_mode(browser, base)
        check_windows(browser, base)
        check_held_lights(browser, base)
        check_walls_and_signs(browser, base)
        browser.close()
    server.shutdown()
    print("\nAll RPG browser regressions passed.")


if __name__ == "__main__":
    main()
