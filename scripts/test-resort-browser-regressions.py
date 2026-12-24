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

        def guest(setup, view):
            """Open `view` as a saved guest, after `setup` (JavaScript with `session` in reach) has run."""
            # The page that is open saves its own guest as it closes, so close it first.
            page.goto(base.split('?')[0] + '404.html', wait_until='load')
            page.evaluate("""async (setup) => {
              const load = (name) => import(`/js/${name}.js`);
              const { createSlot, saveSlot } = await load('core');
              const session = createSlot(2, { playerName: 'Guest', chips: 5000 });
              (await load('hotel')).ensureHotel(session);
              (await load('world-cycle')).ensureWorldCycle(session);
              await new (Object.getPrototypeOf(async () => {}).constructor)('session', 'load', setup)(session, load);
              saveSlot(session);
            }""", setup)
            page.goto(base.replace('guest=1&chips=5000', 'slot=2') + view, wait_until='load')
            page.wait_for_function('window.__casinoReady === true')

        page.set_viewport_size({'width': 1280, 'height': 800})
        # Five seconds before midday turns to neon dusk.
        guest("""(await load('hotel')).findReservationAtDesk(session);
          session.hotel.reachedRoom = true;
          session.worldCycle.clockAnchorMs = Date.now() - 0.5 * (await load('world-cycle')).MS_PER_GAME_DAY + 5000;""", 'hotel-room')
        still = page.locator('.scene__art > img').first
        assert 'room-standard-1' in still.get_attribute('src')
        page.locator('.scene__art > img[src*="room-standard-2"]:not(.is-turning)').wait_for(timeout=20000)
        assert page.locator('.scene__art > img[src*="room-standard-"]').count() == 1
        assert 'Neon dusk' in text()
        print('PASS the room picture turns with the hour while you stand in it')

        page.evaluate("""() => { const now = Date.now.bind(Date); window.skip = 0; Date.now = () => now() + window.skip; }""")
        page.locator('.scene button', has_text='Balcony').first.click()
        assert page.locator('.balcony-hour').inner_text() == 'The Strip at neon dusk'
        for hour, line in ((3, 'The Strip at night'), (0, 'The Strip at dawn'), (1, 'The Strip at midday')):
            page.evaluate('window.skip += 30 * 60 * 1000')
            page.locator(f'.balcony-view--{hour}').wait_for(timeout=10000)
            assert page.locator('.balcony-hour').inner_text() == line
        # A button pressed while the hour fades in must not leave the guest looking at nothing.
        page.locator('.balcony-scene__view.is-turning').wait_for(timeout=5000)
        page.locator('.choices .menu-btn', has_text='Look').first.click()
        seen = page.evaluate("[...document.querySelectorAll('.balcony-scene__view')].map((view) => getComputedStyle(view).opacity)")
        assert seen == ['1'], seen
        assert 'The beam is off by day' in page.locator('.balcony-words').inner_text()
        page.evaluate('window.skip += 30 * 60 * 1000')
        page.locator('.balcony-view--2').wait_for(timeout=10000)
        assert 'moths live in that beam' in page.locator('.balcony-words').inner_text(), 'the words follow the hour too'
        print('PASS the balcony shows the hour it is, and says so')

        guest("""Object.assign(session.rewards ??= {}, { lifetimeWagered: 1200000, tier: 'chairman' });""", 'bar-select')
        page.evaluate("""() => { const now = Date.now.bind(Date); window.skip = 0; Date.now = () => now() + window.skip; }""")
        page.locator('.bar-card', has_text='Skyfall').click()
        page.locator('.bar-scene__room img[src*="skyfall_lounge-0"]').wait_for()
        page.evaluate('window.skip += 30 * 60 * 1000')
        page.locator('.bar-scene__room img[src*="skyfall_lounge-1"]:not(.is-turning)').wait_for(timeout=20000)
        assert page.locator('.bar-scene__room .set-photo').count() == 1
        print('PASS the windows at Skyfall turn with the hour too')

        guest("""(await load('hotel')).findReservationAtDesk(session);
          session.hotel.nightsRemaining = 3;
          Object.assign(session.worldCycle, { roomEvicted: true, overdueBalance: 109 });
          session.hotel.roomEvicted = true;""", 'hotel-front-desk')
        assert 'Your room is locked until the $109 you owe is paid' in text(), text()
        assert page.locator('.choices .menu-btn', has_text='Locate reservation').is_disabled()
        page.locator('.choices .menu-btn', has_text='Settle overdue').click()
        page.get_by_text('Your key works again').first.wait_for()
        print('PASS the desk says why a room is locked, and paying opens it')

        guest("""(await load('strip-destinations')).unlockLimoService(session);
          (await load('strip-destinations')).travelByLimo(session, 'circa');""", '')
        cards = page.locator('.hub').inner_text()
        assert 'Back to Mandalay Bay' in cards and 'Mandalay Beach' not in cards and 'The Hotel' not in cards, cards
        print('PASS away from home the hub offers the ride back, not our hotel and beach')

        guest("""(await load('bank-account')).fundBankFromOutside(session, 5000);""", 'cashier')
        page.get_by_text('From home, in cash').last.click()
        page.locator('button', has_text='$500 bundle').click()
        assert chips() == 5500 and 'Private Offshore Account' not in page.locator('.cage-side .paper').inner_text(), text()
        page.keyboard.press('3')
        page.locator('.bank-card__balance', has_text='$5,000').wait_for()
        print('PASS the chip bundle is paid for the way you chose')

        for width, height in ((1100, 650), (1300, 850), (390, 844), (844, 390)):
            page.set_viewport_size({'width': width, 'height': height})
            guest("""Object.assign(session.rewards ??= {}, { lifetimeWagered: 1200000, tier: 'chairman' });""", 'stats')
            page.keyboard.press('p')
            page.locator('.rewards-phone button', has_text='Comps').first.click()
            page.locator('.rewards-phone button', has_text='Have it sent over').first.click()
            page.locator('.rewards-toast').first.wait_for()
            page.wait_for_timeout(500)
            reached = page.evaluate("""() => [...document.querySelectorAll('.rewards-lcd-top button')].map((button) => {
              const r = button.getBoundingClientRect();
              return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') === button;
            })""")
            assert reached and all(reached), (width, height, reached)
        print("PASS the phone's messages leave its Back and Close buttons in reach")

        page.set_viewport_size({'width': 390, 'height': 844})
        guest("(await load('hotel')).findReservationAtDesk(session);", 'hotel-lobby')
        scrim = page.evaluate("getComputedStyle(document.querySelector('.resort-hero'), '::before').backgroundImage")
        assert 'gradient' in scrim and '75deg' not in scrim, scrim
        print('PASS the lobby facts stand on a scrim that covers a phone from side to side')

        assert not trouble, trouble
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
