"""Offline acceptance of the private self-contained edition, including next-day recall."""
from pathlib import Path
from datetime import datetime
import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    for width in [320,1280]:
        ctx=browser.new_context(viewport={"width":width,"height":800},offline=True,reduced_motion="reduce")
        pg=ctx.new_page()
        pg.set_default_timeout(4500)
        pg.clock.set_fixed_time(datetime(2026,12,1,12))
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(Path('private-audio/Pin-Everyday.html').resolve().as_uri())
        def click(action):
            pg.locator('[data-action="'+action+'"]').first.click()
            expect(pg.locator('#app')).not_to_have_attribute('aria-busy','true')
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),action
        click('onboard-skip')
        click('go-explore')
        click('listen-extra')
        player=pg.frame_locator('iframe')
        player.locator('#play').click()
        expect(player.locator('#answers button')).to_have_count(5)
        pg.locator('dialog>button').click()
        click('go-proof')
        pg.locator('#word-search').fill('shuǐguǒ')
        expect(pg.locator('.word-entry:visible')).to_have_count(1)
        click('go-today')
        click('start')
        pg.locator('[name=answer]').last.check()
        click('confirm')
        click('finish')
        click('close')
        expect(pg.locator('[data-action=recall-start]')).to_have_count(0)
        pg.clock.set_fixed_time(datetime(2026,12,2,13))
        pg.reload()
        click('recall-start')
        click('recall-show')
        click('recall-again')
        click('recall-stop')
        pg.reload()
        expect(pg.locator('.daily-hero')).to_be_visible()
        expect(pg.locator('[data-action=recall-start]')).to_have_count(0)
        pg.clock.set_fixed_time(datetime(2026,12,3,14))
        pg.reload()
        click('recall-start')
        click('recall-show')
        click('recall-yes')
        click('recall-stop')
        assert not errors,errors
        ctx.close()
    browser.close()
print('Offline playback, pinyin search, deferred recall and saved self-ratings passed on mobile and desktop.')
