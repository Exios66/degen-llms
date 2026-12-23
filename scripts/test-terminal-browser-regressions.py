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
        assert not errors, errors
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
