"""Run after building the private listening preview. No network or production approvals."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    for width,theme in [(320,'light'),(430,'dark')]:
        page=b.new_page(viewport={'width':width,'height':800},color_scheme=theme)
        page.set_default_timeout(6000)
        page.goto(Path('private-audio/Pin-Listening.html').resolve().as_uri())
        assert page.evaluate("""async()=>{
          const ctx=new AudioContext();
          for(const c of cards){
            if(c.options.length!==4||!c.options[c.answer])return false;
            for(const v of ['A','B']){
              const t=await ctx.decodeAudioData(await (await fetch(c.clips[v])).arrayBuffer());
              if(t.duration<.5||t.duration>6||!t.getChannelData(0).some(x=>Math.abs(x)>.01))return false;
            }
          }
          return cards.length===23;
        }""")
        expect(page.locator('#answers button')).to_have_count(0)
        page.click('#play')
        expect(page.locator('#answers button')).to_have_count(5)
        page.click('#answers button:last-child')
        page.click('summary')
        expect(page.locator('h2')).to_have_text('我想喝茶。')
        page.click('#switch')
        expect(page.locator('#play')).to_contain_text('Voice B')
        page.click('.next')
        page.select_option('#jump','22')
        page.click('#slow')
        expect(page.locator('#answers button')).to_have_count(5)
        page.get_by_text('他卖了水果。',exact=True).click()
        expect(page.locator('strong')).to_have_text('Correct')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.click('.next')
        page.get_by_text('Revisit missed messages').click()
        expect(page.locator('#position')).to_have_text('1 of 1')
        page.close()
    b.close()
print('All 46 clips decoded. Mobile light/dark playback, answers and review passed.')
