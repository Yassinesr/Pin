from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    page=b.new_page(viewport={'width':320,'height':740},offline=True)
    page.set_default_timeout(4000)
    page.goto(Path('private-audio/Pin-Everyday.html').resolve().as_uri())
    def click(action):
        page.locator(f'[data-action="{action}"]').first.click()
        expect(page.locator('#app')).not_to_have_attribute('aria-busy','true')
    def step(action):
        page.locator(f'[data-round="{action}"]').click()
    click('onboard-skip')
    click('go-explore')
    click('focus-recognition')
    words=[]
    for _ in range(14):
        if page.locator('[data-action=close]').count():break
        if page.locator('[data-action=intro-next]').count():
            words.append(page.locator('.hanzi').first.inner_text())
            click('intro-next')
        elif page.locator('[data-action=next]').count():click('next')
        else:
            page.locator('[name=answer]').last.check()
            expect(page.locator('[data-action=confirm]')).to_be_enabled()
            click('confirm')
    assert len(set(words))==len(words)==2,words
    click('word-review')
    first=page.locator('dialog h1').inner_text()
    assert first in words
    step('show')
    step('again')
    assert page.locator('dialog h1').inner_text() in set(words)-{first}
    step('show')
    step('next')
    step('repeat')
    expect(page.locator('dialog h1')).to_have_text(first)
    step('show')
    step('next')
    step('done')
    click('close')
    page.reload()
    click('go-explore')
    click('word-review')
    assert page.locator('dialog h1').inner_text() in words
    b.close()
print('Two new words, repeat only the flagged one, and reopen familiar words after reload passed.')
