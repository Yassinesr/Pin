from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
P=Path(__file__).resolve().parent
html=(P.parent/'Pin_UI_Modern.html').read_text(encoding='utf-8')
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
  for theme in ['light','dark']:
   pg=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
   pg.set_default_timeout(3000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.evaluate('''() => {const data={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v)}})}''')
   def click(s): pg.locator(s).click()
   def read(): return pg.evaluate('JSON.parse(localStorage.getItem("pin-selected-v1"))')
   def no_overflow(): assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
   pg.set_content(html,wait_until='domcontentloaded')
   if theme=='dark':click('[data-act=theme]')
   no_overflow();click('[data-act=start]');no_overflow()
   assert pg.locator('input[type=radio]').count()==5
   assert pg.locator('[data-act=answer]').is_disabled()
   click('label.response:nth-of-type(1)');assert read()['events']==[]
   assert pg.evaluate('document.activeElement.matches("input[name=response]")')
   pg.keyboard.press('ArrowDown');assert read()['run']['choice']==1 and read()['events']==[]
   assert pg.evaluate('document.activeElement.value')=='1'
   click('[data-act=hint]');assert read()['run']['hint']==1
   click('label.response:nth-of-type(3)');click('[data-act=answer]')
   assert read()['events'][0]['correct'] and read()['events'][0]['hint']==1
   assert pg.evaluate('document.activeElement.id')=='feedback'
   assert 'Correct with help' in pg.locator('#announcer').inner_text()
   no_overflow()
   click('[data-act=pause]');click('[data-act=start]');assert len(read()['events'])==1 and pg.locator('#feedback').count()==1
   click('[data-act=next]');assert pg.locator('[data-act=hint]').count()==0
   click('label.response:nth-of-type(5)');assert len(read()['events'])==1
   click('[data-act=answer]');assert read()['events'][-1]['choice']=='unsure' and not read()['events'][-1]['correct']
   click('[data-act=next]');assert pg.locator('[data-act=answer]').is_disabled()
   click('[data-act=skip]');assert read()['events'][-1]['skipped']
   click('label.response:nth-of-type(1)');click('[data-act=answer]');click('[data-act=next]')
   assert pg.locator('[data-tile="不"]').count()==1
   for t in ['今天','我','没','去','医院']:click(f'[data-tile="{t}"]')
   click('[data-act=answer]');assert read()['events'][-1]['correct'];click('[data-act=next]')
   click('label.response:nth-of-type(5)');click('[data-act=answer]');click('[data-act=next]');assert read()['sessions']==1
   click('[data-act=home]');click('[data-go=explore]');click('[data-act=check]');no_overflow();assert pg.locator('[data-act=hint]').count()==0
   click('label.response:nth-of-type(5)');click('[data-act=answer]');assert read()['run']['i']==1
   assert read()['events'][-1]['check'] and read()['checks'][0]['status']=='in_progress' and pg.locator('.feedback').count()==0
   click('[data-act=pause]');click('[data-go=proof]');assert 'Completed sample checks\n—' in pg.locator('.proof').inner_text()
   click('[data-go=today]');click('[data-act=start]');assert 'Check 2 of 2' in pg.locator('.counter').inner_text()
   click('[data-act=pause]');pg.once('dialog',lambda d:d.accept());click('[data-act=end]');assert read()['checks'][0]['status']=='abandoned'
   click('[data-go=explore]');click('[data-act=check]');click('label.response:nth-of-type(5)');click('[data-act=answer]');assert pg.locator('.feedback').count()==0
   click('label.response:nth-of-type(1)');click('[data-act=answer]');assert read()['checks'][1]['status']=='complete'
   assert pg.locator('.check-results .feedback').count()==2
   click('[data-act=home]');click('[data-go=proof]');no_overflow();assert 'Completed sample checks\n0/2' in pg.locator('.proof').inner_text() or 'Completed sample checks\n1/2' in pg.locator('.proof').inner_text()
   assert not errors,errors
   results.append({'width':width,'theme':theme,'pass':True,'errors':errors,'storage':'in-memory substitute','audio':'skip path only','interaction':'pointer clicks and keyboard'})
   pg.close()
 b.close()
(P/'UI_TEST_RESULTS.json').write_text(json.dumps(results,indent=2),encoding='utf-8');print('Passed',len(results),'flows')
