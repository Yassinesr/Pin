from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import os
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'Pin_UI_Modern.html').read_text(encoding='utf-8')
SNAP=Path(os.environ.get('PIN_SCREENSHOTS','/tmp/pin-ui-screenshots')); SNAP.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),args=['--no-sandbox'])
  for width,height in [(1440,1000),(768,1024),(390,844),(320,720)]:
    context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1)
    page=context.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.set_content(HTML.replace('<script>','<script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>window.__stored||null,setItem:(k,v)=>window.__stored=v}});</script><script>',1))
    assert page.locator('h1').inner_text()=='Ready to practice?'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if width==1440:page.screenshot(path=str(SNAP/'Pin_Modern_Desktop.png'),full_page=True)
    if width==390:page.screenshot(path=str(SNAP/'Pin_Modern_Phone.png'),full_page=True)
    page.get_by_role('button',name='Start practice',exact=True).click()
    assert page.locator('.stimulus').inner_text()=='准备'
    page.get_by_role('button',name='Reveal a hint').click()
    assert page.locator('.reveal').is_visible()
    page.locator('[data-choice="0"]').click()
    assert 'Correct with help' in page.locator('#feedback').inner_text()
    page.get_by_role('button',name='Continue',exact=True).click()
    assert page.locator('.stimulus').inner_text()=='我今天没去学校。'
    if width==390:page.screenshot(path=str(SNAP/'Pin_Modern_Training.png'),full_page=True)
    page.get_by_role('button',name='Reveal a hint').click()
    page.get_by_role('button',name='Reveal structure').click()
    if width==390:page.screenshot(path=str(SNAP/'Pin_Modern_Reveal.png'),full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.get_by_role('button',name='×',exact=True).click()
    # In-page pause/resume; browser policy prevents real-origin reload.
    page.get_by_role('button',name='Resume practice',exact=True).click()
    assert 'REVEAL 2/3' in page.locator('.reveal').inner_text()
    page.locator('[data-choice="1"]').click();page.get_by_role('button',name='Continue',exact=True).click()
    # Audio is unavailable in headless; skip without recording an error.
    page.get_by_role('button',name='Skip audio',exact=True).click();page.get_by_role('button',name='Continue',exact=True).click()
    page.locator('[data-choice="1"]').click();page.get_by_role('button',name='Continue',exact=True).click()
    page.locator('[data-choice="0"]').click();page.get_by_role('button',name='Continue',exact=True).click()
    page.locator('[data-choice="2"]').click();page.get_by_role('button',name='Continue',exact=True).click()
    assert page.locator('h1').inner_text()=='Nice work.'
    page.get_by_role('button',name='Done',exact=True).click()
    page.get_by_role('button',name='My Chinese',exact=True).click()
    assert '5' == page.locator('.stat strong').first.inner_text()
    assert '3/5' == page.locator('.stat strong').nth(1).inner_text()
    page.get_by_role('textbox',name='Search practice material').fill('准备')
    assert page.locator('.word').count()==1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    results.append({'viewport':f'{width}x{height}','flow':'pass','overflow':'none','page_errors':len(errors),'attempts':5,'unaided_correct':3})
    context.close()
  browser.close()
print(json.dumps(results,indent=2))
(ROOT/'tests'/'UI_TEST_RESULTS.json').write_text(json.dumps({'test':'Chromium set_content smoke test with injected in-memory storage; in-page resume only; audio skipped; real localStorage/reload not verified','results':results},indent=2)+'\n')
