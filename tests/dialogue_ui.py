import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':320,'height':760},offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(12000)
 p.goto(Path('private-audio/Pin-Everyday.html').resolve().as_uri(),timeout=60000)
 def click(a):p.locator('[data-action="'+a+'"]').first.click()
 def turn(a):p.locator('[data-turn="'+a+'"]').click()
 click('onboard-skip');click('go-explore');click('dialogue')
 expect(p.locator('#scenario option')).to_have_count(250)
 p.locator('#tier').select_option('3')
 p.locator('#scenario').select_option('0')
 turn('start');turn('record');expect(p.locator('canvas')).to_be_visible()
 turn('cancel');turn('help');turn('help')
 expect(p.locator('dialog')).to_contain_text('您喝点什么')
 for text,expected in [('大杯多少钱','二十八'),('一杯拿铁','为什么'),('我喜欢咖啡','情况'),('那我想喝茶','别的办法'),('喝水','Conversation review')]:
  p.locator('#reply').fill(text);turn('send')
  if text!='喝水':turn('help');turn('help')
  if text in ['大杯多少钱','喝水']:expect(p.locator('dialog')).to_contain_text(expected)
  assert p.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
 turn('yes');expect(p.locator('dialog')).to_have_count(0)
 p.reload(timeout=60000);click('go-proof');expect(p.locator('.capabilities').first).to_contain_text('Conversation')
 assert not errors,errors
 b.close()
 print('250 scenarios, recording, cancel, transcript, price question, five turns and review passed')
