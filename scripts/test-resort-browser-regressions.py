#!/usr/bin/env python3
"""The hotel, cashier, stats, guide and Strip screens in a real browser: money, keys and small screens."""
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VIEWS = [
    'cashier', 'cashier-cashout', 'cashier-ledger', 'bank-account', 'bank-deposit', 'bank-expense-groups', 'bank-expense',
    'bank-resort', 'bank-rename', 'bank-ledger', 'stats', 'staff-manifest', 'strip-limo', 'hotel-lobby', 'hotel-front-desk',
    'hotel-dining', 'hotel-guest-directory', 'casino-floor', 'mall-lobby', 'mall-bag', 'bar-select', 'spa-menu',
]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT / 'docs')))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/?guest=1&chips=5000&view='
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        trouble = []
        page.on('pageerror', lambda e: trouble.append(str(e)))
        page.on('dialog', lambda d: (trouble.append(f'native dialog: {d.message}'), d.dismiss()))

        def go(view):
            page.goto(base + view, wait_until='load')
            page.wait_for_function('window.__casinoReady === true')

        def chips():
            spoken = page.locator('#hud .hud__chips').text_content()
            return int(re.search(r'Floor chips: \$([\d,]+)', spoken)[1].replace(',', ''))

        def text():
            return page.locator('#app').inner_text()

        go('cashier')
        amount = page.locator('.counter input[type=number]')
        main_button = page.locator('.cage-window .btn.primary')
        start = chips()
        for bad in ['', '0', '-5', '12.5', '49', '1000001']:
            amount.fill(bad)
            assert main_button.is_disabled(), f'{bad!r} can be bought'
            assert 'Enter a whole amount from $50 to $1,000,000' in text(), bad
        assert chips() == start
        amount.fill('1550')
        page.locator('.counter .chip[aria-label="Add $100"]').click()
        assert amount.input_value() == '1650'
        assert '1 of $1,000, 1 of $500, 1 of $100, 2 of $25' in page.locator('.stacks').get_attribute('aria-label')
        main_button.click()
        assert 'Purchased $1,650' in text() and chips() == start + 1650
        page.get_by_role('tab', name='Cash out').click()
        amount.fill('650')
        main_button.click()
        assert chips() == start + 1000 and 'on its way' in text(), text()
        page.get_by_role('tab', name='Buy chips').click()
        amount.fill('500')
        page.get_by_text('Private Offshore Account').last.click()
        main_button.click()
        assert '$150 left there' in text(), text()
        print('PASS the cashier refuses empty and odd amounts, and its slips add up')

        page.keyboard.press('3')
        page.locator('.bank-card__balance', has_text='$150').wait_for()
        page.keyboard.press('1')
        page.locator('.counter input[type=number]').fill('5000')
        page.locator('.cage-window .btn.primary').click()
        assert 'Your account holds $5,150' in text()
        page.keyboard.press('4')
        before = chips()
        page.get_by_role('button', name='Buy: Lucky rail money', exact=False).click()
        page.locator('dialog.modal .btn.primary').click()
        page.get_by_text('done. Your account holds $4,900').wait_for()
        assert chips() == before + 250
        print('PASS the offshore account takes deposits and pays for privileges behind a dialog')

        go('roulette')
        page.locator('.chip-tray [data-value="25"]').first.click()
        page.locator('[data-spot="straight:7"]').click()
        page.locator('.wd-go').click()
        page.locator('.roulette:not(.is-spinning) .wd-readout', has_text='over 1 spin').wait_for(timeout=15000)
        page.keyboard.press('Escape')
        page.locator('.roulette').wait_for(state='detached')
        for _ in range(4):
            if page.locator('.hub').count():
                break
            page.keyboard.press('Escape')
            page.wait_for_timeout(200)
        page.locator('.menu-btn', has_text='Player Stats').click()
        page.locator('.results__mark').wait_for(timeout=15000)
        assert '1 bet, $25 wagered' in text() and 'On average that bet loses less than $1' in text(), text()
        print('PASS player stats set a real spin against the odds')

        page.keyboard.press('Escape')
        page.locator('.menu-btn', has_text='Casino Guide').click()
        page.keyboard.press('5')
        page.locator('#guide-roulette .odds-table').wait_for()
        assert '2.70%' in page.locator('#guide-roulette').inner_text()
        assert page.locator('.guide-section:visible').count() == 1
        page.locator('.guide-turn .btn').last.click()
        assert page.locator('#guide-craps').is_visible()
        page.keyboard.press('0')
        page.locator('.hub').wait_for()
        print('PASS the guide opens chapters by number and prices roulette from the engine')

        go('strip-limo')
        assert 'No car yet' in text()
        page.evaluate("""async () => {
          const [{ createSlot, saveSlot }, { unlockLimoService }] = await Promise.all([import('/js/core.js'), import('/js/strip-destinations.js')]);
          const session = createSlot(1, { playerName: 'Rider', chips: 1000 });
          unlockLimoService(session);
          saveSlot(session);
        }""")
        page.goto(base.replace('guest=1&chips=5000', 'slot=1') + 'strip-limo', wait_until='load')
        page.wait_for_function('window.__casinoReady === true')
        page.locator('.strip-dest-card--excalibur').click()
        page.get_by_role('button', name='Skip the ride').click()
        assert chips() == 930 and page.locator('html.dest-excalibur').count()
        page.locator('.strip-pick[data-pick="Red"]').click()
        page.locator('.strip-show', has_text='One show a day').wait_for()
        won = 'You backed him' in text()
        assert chips() == (1080 if won else 930), text()
        assert page.locator('.strip-pick').count() == 0
        page.reload(wait_until='load')
        page.wait_for_function('window.__casinoReady === true')
        assert chips() == (1080 if won else 930) and page.locator('.strip-pick').count() == 0, 'the joust can be replayed by reloading'
        page.locator('.strip-dest-card--mandalay_bay').click()
        page.locator('.strip-order').wait_for(timeout=6000)
        assert not page.locator('html.dest-excalibur').count()
        print('PASS a ride costs its fare once, the joust pays once a day, and home is free')

        page.set_viewport_size({'width': 390, 'height': 844})
        for view in VIEWS:
            go(view)
            wide = page.evaluate('document.documentElement.scrollWidth - innerWidth')
            assert wide <= 0, f'{view} is {wide}px too wide for a phone'
            assert page.locator('.menu-btn .num', has_text=re.compile(r'^0$')).count(), f'{view} has no way back'
            assert len(text()) > 40, view
        go('cashier')
        box = page.locator('.cage-window .btn.primary').bounding_box()
        assert box['y'] + box['height'] <= 844, box
        print(f'PASS {len(VIEWS)} screens fit a phone and lead back')

        for width, height in ((1280, 720), (390, 844), (844, 390)):
            page.set_viewport_size({'width': width, 'height': height})
            go('hotel-front-desk')
            for step in ('Locate reservation', 'Skip hallway', 'balcony'):
                page.locator('.choices .menu-btn', has_text=step).first.click()
            page.locator('.balcony-scene').wait_for()
            view = page.locator('.balcony-scene').bounding_box()
            assert view['width'] > 300 and view['y'] + view['height'] <= height, (width, view)
        page.locator('.balcony-sight').first.click()
        assert '1 of 6 sights' in page.locator('.venue--balcony').inner_text()
        print('PASS the balcony view fills its frame on a desk, a phone and a phone on its side')

        assert not trouble, trouble
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
