#!/usr/bin/env python3
"""Exercise real terminal wagers and keyboard isolation against a local static server."""
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'docs')))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/?guest=1&chips=250000&view='
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        def go(view):
            page.goto(base + view, wait_until='load')
            page.wait_for_function('window.__casinoReady === true')
        def text():
            return page.locator('#app').inner_text()
        def click(label):
            page.get_by_role('button', name=label, exact=False).first.click()

        go('save-create')
        assert 'Slot undefined' not in text(), text()
        assert 'SAVE LIBRARY' in text().upper(), text()
        print('PASS bare save-create deep link lands on the save library')

        go('floor&floor=Equestrian%20Arena')
        page.wait_for_function('window.__casinoReady === true')
        assert 'Equestrian Arena' in text(), text()
        print('PASS non-default floor deep link renders the requested floor')

        # A small bankroll, so the tray offers chips below the table minimum.
        page.goto(base.replace('chips=250000', 'chips=500') + 'roulette', wait_until='load')
        page.wait_for_function('window.__casinoReady === true')
        def readout():
            return page.locator('.wd-readout').inner_text()
        def news():
            return page.locator('.game__result').inner_text()
        full = page.locator('#hud').inner_text()
        page.locator('.wd-go').click()
        assert 'Put a chip on the layout first.' in news() and page.locator('.is-refused').count(), news()
        page.locator('.chip-tray [data-value="1"]').first.click()
        page.locator('[data-spot="straight:7"]').click()
        page.locator('.wd-go').click()
        assert 'need at least' in news(), news()
        assert 'spin' not in readout() and page.locator('#hud').inner_text() == full, (news(), readout())
        for _ in range(4):
            page.locator('[data-spot="straight:7"]').click()
        page.locator('.wd-go').click()
        page.locator('.roulette:not(.is-spinning) .wd-readout', has_text='over 1 spin').wait_for(timeout=15000)
        assert re.match(r'\d+( (red|black))?\. You (win|lose) \$', news()), news()
        assert page.locator('.rl-recent .rl-pocket').count() == 1
        print('PASS roulette refuses layouts under the minimum before settling a valid spin')

        # Naturals and dealer blackjack finish without a decision; retry until there is one.
        def button(name):
            return page.get_by_role('button', name=name, exact=True)
        for _ in range(20):
            go('blackjack-menu')
            click('Quick hand')
            button('Deal').click()
            button('Deal').wait_for(state='hidden')
            # The buttons stay off until the cards are down.
            my_turn = page.locator('button[aria-label="Stand (S)"]:enabled')
            my_turn.or_(button('Decline')).or_(button('Deal')).first.wait_for()
            if button('Decline').count():
                button('Decline').click()
                my_turn.or_(button('Deal')).first.wait_for()
            if my_turn.count():
                break
        else:
            raise AssertionError('Could not obtain a playable blackjack hand')
        page.locator('.rewards-phone-fab').click()
        page.keyboard.press('s')
        assert page.get_by_role('button', name='Stand (S)', exact=True).count() == 1
        page.get_by_role('button', name='Close', exact=True).click()
        # Focused editable target: the document handler must ignore the key press.
        page.evaluate("""() => {
          const probe = document.createElement('input');
          probe.id = 'keyboard-isolation-probe';
          document.body.appendChild(probe);
          probe.focus();
        }""")
        page.keyboard.press('s')
        assert page.get_by_role('button', name='Stand (S)', exact=True).count() == 1
        page.evaluate("() => document.getElementById('keyboard-isolation-probe').remove()")
        # Modified shortcut: Control+s must not trigger the blackjack action either.
        page.keyboard.press('Control+s')
        assert page.get_by_role('button', name='Stand (S)', exact=True).count() == 1
        page.keyboard.press('s')
        button('Deal').wait_for()
        assert button('Leave table').count() == 1 and button('Stand (S)').count() == 0
        assert re.search(r'You (win|lose|break even|push|get)|Push|Dealer', page.locator('.game__result').inner_text())
        print('PASS blackjack ignores shortcuts while phone is open and settles after closing')

        go('sportsbook')
        page.locator('.board .odds').first.click()
        stake = int(re.sub(r'\D', '', page.locator('.stake__sum strong').inner_text()))
        click('Place ticket')
        assert 'Your tickets (1)' in text() and f'${250000 - stake:,}' in page.locator('#hud').inner_text()
        click('Your tickets')
        click('Settle everything now')
        assert re.search(r'You (win \$|lose \$|break even)', text()) and 'Your tickets (1)' not in text()
        print('PASS sportsbook places and settles a ticket')

        def chips():
            return int(re.search(r'Floor chips: \$([\d,]+)', page.locator('#hud').inner_text()).group(1).replace(',', ''))
        def back_two():
            page.locator('.runner [data-bet="win"]').first.click()
            page.locator('.runner [data-bet="show"]').nth(2).click()
            assert page.locator('.book-slip .ticket').count() == 2
            page.locator('.tote-window .wd-go').click()
            page.locator('.tote-window[data-phase="run"]').wait_for()

        # Tickets are settled before the class is ridden. The top bar's clock moves on
        # every 15 seconds, and must not show the payout while the first pair is out.
        go('dressage')
        for runner in page.locator('.runner [data-bet="show"]').all():
            runner.click()
        page.locator('.tote-window .wd-go').click()
        page.locator('.tote-window[data-phase="run"]').wait_for()
        staked = chips()
        page.wait_for_timeout(16000)
        assert page.locator('.tote-window').get_attribute('data-phase') == 'run'
        assert chips() == staked, (staked, chips())
        page.locator('.race-skip').click(timeout=30000)
        page.locator('.tote-window[data-phase="result"]').wait_for(timeout=60000)
        assert chips() > staked, (staked, chips())
        print('PASS a payout stays out of the top bar until the result is shown')

        go('horse-racing')
        for _ in range(2):
            before = chips()
            back_two()
            page.locator('.race-skip').click(timeout=30000)
            page.locator('.tote-window[data-phase="result"] .finish li').nth(5).wait_for(timeout=60000)
            verdict = page.locator('.game__result').inner_text()
            change = re.search(r'(win|lose|down) \$([\d,]+)\.', verdict)
            net = int(change.group(2).replace(',', '')) * (1 if change.group(1) == 'win' else -1) if change else 0
            assert change or 'break even' in verdict, verdict
            assert chips() == before + net, (verdict, before, chips())
            assert page.locator('.book-result .ticket.is-won, .book-result .ticket.is-lost').count() == 2
            page.locator('.tote-window .wd-go').click()
            page.locator('.tote-window[data-phase="bet"] .runner').nth(5).wait_for()
        print('PASS horse racing settles two races back to back at the prices shown')

        before = chips()
        back_two()
        staked = before - chips()
        assert staked > 0
        page.locator('.tote-window .wd-leave').click()
        page.locator('.tote-window').wait_for(state='detached')
        # The race was settled when it started: walking out pays what the tickets
        # won, and the race still running behind the screen adds nothing later.
        left = chips()
        assert left >= before - staked, (before, staked, left)
        page.wait_for_timeout(1500)
        assert chips() == left, (left, chips())
        print('PASS leaving a race in progress keeps the settled result')

        # Down to the last chips with a trade open, the way back to the desk stays open.
        def shown():
            return page.locator('#app').get_attribute('class')
        def press(*keys):
            for key in keys:
                page.keyboard.press(key)
                page.wait_for_timeout(400)
        page.goto(base.replace('chips=250000', 'chips=40') + 'hub', wait_until='load')
        page.wait_for_function('window.__casinoReady === true')
        press('5', '1', 'b')
        assert 'Positions (1)' in text() and chips() < 25, (text(), chips())
        page.locator('.wd-leave').click()
        page.wait_for_timeout(400)
        for _ in range(3):
            if 'view-hub' not in shown():
                press('Escape')
        press('5')
        assert 'your trades are open' in text(), text()
        press('1')
        assert 'Positions (1)' in text(), text()
        press('Escape', 'Escape')
        print('PASS an open trade can be reached without the chips for a new one')

        # The table's main button has the keyboard from the start, so Space never stands up.
        for keys, view in ((('1', '3', '1'), 'roulette'), (('1', '4', '1'), 'craps'), (('7', '1'), 'horse-racing')):
            go('hub')
            press(*keys)
            assert f'view-{view}' in shown(), (view, shown())
            assert page.evaluate("document.activeElement.classList.contains('wd-go')"), view
            press('Space')
            assert f'view-{view}' in shown(), (view, shown())
        go('hub')
        press('1', '2', '1')
        assert 'view-holdem-menu' in shown() and page.evaluate("document.activeElement.textContent") == 'Sit down', shown()
        press('Space')
        assert 'view-holdem-play' in shown(), shown()
        print('PASS the space bar on arrival never leaves the table')

        # After a click on a tool the space bar means the main button again; after Tab, the button in focus.
        page.emulate_media(reduced_motion='reduce')
        go('roulette')
        page.locator('[data-spot="straight:7"]').click()
        page.locator('button[aria-label^="Double"]').click()
        before = chips()
        press('Space')
        page.locator('.roulette:not(.is-spinning) .wd-readout', has_text='over 1 spin').wait_for(timeout=15000)
        page.locator('.chip-tray .chip').nth(1).click()
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement === document.querySelectorAll('.chip-tray .chip')[2]")
        press('Space')
        assert page.locator('.chip-tray .chip').nth(2).get_attribute('aria-pressed') == 'true'
        assert 'over 1 spin' in readout(), readout()
        go('slots-menu')
        page.locator('.slot-machine-card').first.click()
        page.locator('.betstep button').last.click()
        bet = page.locator('.slot-spin-btn').inner_text()
        press('Space')
        # One spin is in the book, whatever it paid, and the bet is as it was.
        page.locator('.slotlast li').first.wait_for(timeout=10000)
        assert page.locator('.slot-spin-btn').inner_text() == bet, (bet, page.locator('.slot-spin-btn').inner_text())
        print('PASS the space bar plays after a mouse click and presses the focused button after Tab')

        # Options take hold on the table in play.
        def option(name, value):
            page.evaluate("async ([name, value]) => (await import(new URL('js/settings.js', location.href))).setSetting(name, value)", [name, value])
        go('blackjack-menu')
        press('1')
        cloth, book, odds = page.locator('[data-felt]').first, page.locator('.bj-book'), page.locator('.odds-note--card')
        assert cloth.get_attribute('data-felt') == 'green' and book.is_visible() and odds.is_visible()
        option('felt', 'navy'); option('hints', False); option('odds', False)
        assert cloth.get_attribute('data-felt') == 'navy' and not book.is_visible() and not odds.is_visible()
        option('hints', True); option('odds', True)
        assert book.is_visible() and odds.is_visible()
        go('craps')
        guide = page.locator('.cr-guide')
        assert page.locator('[data-felt]').first.get_attribute('data-felt') == 'navy' and guide.is_visible()
        option('hints', False)
        assert not guide.is_visible()
        option('hints', True); option('felt', 'green')
        assert guide.is_visible()
        print('PASS felt, hints and odds change while seated')

        # Scrolled options stay hidden above the tabs and at their round ends.
        page.set_viewport_size({'width': 1100, 'height': 650})
        go('hub')
        page.locator('#hud button[aria-label*="ption"]').click()
        page.locator('.modal__body').evaluate('(body) => { body.scrollTop = 0; }')
        band = page.locator('.modal .tabs').bounding_box()
        edge = {'x': band['x'] - 4, 'y': band['y'] - 6, 'width': band['width'] + 8, 'height': 6}
        page.wait_for_timeout(500)
        clean = page.screenshot(clip=edge)
        for down in (40, 65, 90, 115, 140):
            page.locator('.modal__body').evaluate('(body, down) => { body.scrollTop = down; }', down)
            assert page.screenshot(clip=edge) == clean, f'content shows above the tabs, scrolled by {down}'
        print('PASS nothing shows above the tabs of a scrolled dialog')
        page.keyboard.press('Escape')

        # The narrowest phones, with either text size: the way out and the main button stay on the screen.
        page.set_viewport_size({'width': 360, 'height': 780})
        for size in ('normal', 'large'):
            option('text', size)
            for view in ('horse-racing', 'jumper', 'roulette', 'craps', 'sportsbook', 'trading-desk'):
                go(view)
                wide, apart = page.evaluate("""() => {
                  const box = (node) => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect(); };
                  const name = box(document.querySelector('.game__top h1')), odds = document.querySelector('.odds-note--card').getBoundingClientRect();
                  return [document.documentElement.scrollWidth, name.right <= odds.left || name.bottom <= odds.top];
                }""")
                assert wide == 360 and apart, (view, size, wide, apart)
        option('text', 'normal')
        print('PASS table screens fit a 360 pixel phone')
        assert not errors, errors
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
