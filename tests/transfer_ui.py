from playwright.sync_api import sync_playwright,expect
import subprocess,os
from pathlib import Path
server=subprocess.Popen(['python','-m','http.server','8853','--bind','127.0.0.1'],cwd=Path(__file__).resolve().parents[1],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
  p=b.new_page(viewport={'width':390,'height':844},service_workers='block',reduced_motion='reduce')
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(8000)
  p.goto('http://127.0.0.1:8853/apps/web/')
  def click(a):
   p.locator('[data-action="'+a+'"]').first.click()
   expect(p.locator('#app')).not_to_have_attribute('aria-busy','true')
  def pick(a):p.locator('[data-pick="'+a+'"]').click()
  def memory(a):p.locator('[data-memory="'+a+'"]').first.click()
  click('placement');pick('0')
  for i in range(6):pick('pass')
  pick('build');pick('skip');pick('save')
  click('sound-quiet');click('mix-start')
  print(p.locator('#app').inner_text()[:180],flush=True)
  word=p.locator('.hanzi').first.inner_text()
  meaning=p.locator('h2').first.inner_text()
  click('intro-next')
  p.locator('label').filter(has_text=meaning).first.click()
  click('confirm');click('finish')
  click('memory-start')
  p.locator('dialog input').fill(word)
  p.locator('dialog form button').click()
  expect(p.locator('dialog')).to_contain_text('You remembered it')
  memory('next');memory('close');click('close')
  p.reload();click('memory-map')
  p.locator('#mem-list summary').first.click()
  expect(p.locator('#mem-list')).to_contain_text('Recall · Matched')
  assert not errors,errors
  print('Placement, neutral skips, production, review and reload passed')
  b.close()
finally:server.terminate()
