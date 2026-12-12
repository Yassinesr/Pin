"""Offline end-to-end check using Chromium's fake microphone, no speech service."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 for width in (320,1280):
  ctx=b.new_context(viewport={'width':width,'height':780},offline=True)
  p=ctx.new_page()
  p.set_default_timeout(5000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('private-audio/Pin-Everyday.html').resolve().as_uri())
  def act(a):
   p.locator('[data-action="'+a+'"]').first.click()
   expect(p.locator('#app')).not_to_have_attribute('aria-busy','true')
  def say(a):
   p.locator('[data-say="'+a+'"]').click()
   assert p.evaluate('!document.querySelector("dialog")||document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
  act('onboard-skip')
  act('sound-quiet')
  p.locator('.mix-preview summary').click()
  assert 'Listening 0' in ' '.join(p.locator('.mix-grid').inner_text().split())
  act('sound-speak')
  act('go-explore')
  act('talk-read')
  say('record')
  p.locator('[data-say=stop]').wait_for()
  p.wait_for_timeout(700)
  say('stop')
  say('mine')
  say('compare')
  say('easy')
  p.locator('.speech').wait_for(state='detached')
  act('talk-reply')
  say('play')
  say('compare')
  say('hard')
  p.locator('.speech').wait_for(state='detached')
  act('talk-scene')
  say('show')
  say('compare')
  say('branch1')
  p.locator('[data-say=compare]').wait_for()
  say('compare')
  say('easy')
  p.locator('.speech').wait_for(state='detached')
  p.reload()
  act('go-proof')
  expect(p.locator('.capabilities')).to_contain_text('1 / 1')
  assert not errors,errors
  ctx.close()
  print('Speaking passed',width)
 b.close()
