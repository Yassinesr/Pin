from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':320,'height':760},offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(10000)
 p.goto(Path('private-audio/Pin-Everyday.html').resolve().as_uri())
 def click(a):p.locator('[data-action="'+a+'"]').first.click()
 def step(a):
  p.locator('[data-step="'+a+'"]').click()
  assert p.evaluate('!document.querySelector("dialog")||document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
 click('onboard-skip')
 click('contexts')
 for mode in ['sentence','listening','grammar','construction','speaking']:
  step(mode)
  if mode=='listening':step('play')
  if mode=='construction':
   while p.locator('.chips button').count():p.locator('.chips button').first.click()
   step('check')
  elif mode=='speaking':
   step('record');expect(p.locator('[data-step=end]')).to_be_visible()
   p.wait_for_timeout(550);step('end');step('mine');step('compare');step('easy')
  else:step('choice0')
  expect(p.locator('[data-step=next]')).to_be_visible()
  assert 'Could not save' not in p.locator('dialog').inner_text()
  step('play');step('menu')
 step('auto')
 for i in range(5):
  step('skip');step('next')
 expect(p.locator('dialog')).to_contain_text('Session complete')
 step('close');p.reload();click('go-proof')
 expect(p.locator('.capabilities').first).to_contain_text('/ 5')
 assert not errors, errors
 b.close()
 print('All five activities, offline audio controls, simulated mic, summary and persistence passed')
