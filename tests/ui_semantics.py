from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
P=Path(__file__).resolve().parent
html=(P.parent/'Pin_UI_Modern.html').read_text(encoding='utf-8')
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,740),(390,844),(768,1024),(1440,900)]:
  for theme in ['light','dark']:
   page=b.new_page(viewport={'width':w,'height':h});page.set_default_timeout(3000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   # Browser navigation is restricted here; use real input with a storage shim.
   page.evaluate('''() => {const data={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v)}})}''')
   page.set_content(html,wait_until='domcontentloaded')
   def click(s):page.locator(s).click()
   def read():return page.evaluate('JSON.parse(localStorage.getItem("pin-selected-v1"))')
   def fits():assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   def select(i):click(f'label.response:nth-of-type({i})')
   if theme=='dark':click('[data-act=theme]')
   click('[data-act=start]');select(5);assert read()['events']==[];click('[data-act=answer]')
   e=read()['events'][-1];assert e['outcome']=='not_sure' and e['correct'] is None
   assert page.locator('.response.neutral').count()==1 and page.locator('.response.bad').count()==0 and page.locator('.response.good').count()==1
   assert page.locator('#feedback.outcome-neutral').count()==1 and "Here's the answer" in page.locator('#announcer').inner_text()
   assert page.evaluate('document.activeElement.id')=='feedback'
   assert page.locator('#feedback').evaluate('(e)=>getComputedStyle(e).outlineStyle')=='none';fits()
   click('[data-act=next]');select(1);page.locator('[data-act=answer]').focus();page.keyboard.press('Enter')
   assert read()['events'][-1]['outcome']=='incorrect';assert page.locator('.response.bad').count()==1;assert page.locator('#feedback.outcome-bad').count()==1
   assert page.locator('#feedback').evaluate('(e)=>getComputedStyle(e).outlineStyle')!='none';fits()
   click('[data-act=finish]');assert read()['sessions']==1 and read()['last']['finishedEarly'];assert len(read()['events'])==2
   assert 'Not sure\n1' in page.locator('.proof').inner_text();click('[data-act=home]');click('[data-go=explore]');click('[data-act=check]')
   select(5);click('[data-act=answer]');assert read()['events'][-1]['outcome']=='not_sure' and page.locator('.feedback,.response.good,.response.bad').count()==0
   click('[data-act=finish]');assert read()['checks'][0]['status']=='in_progress';click('[data-act=start]');assert 'Check 2 of 2' in page.locator('.counter').inner_text()
   select(4);click('[data-act=answer]');assert page.locator('.check-results .outcome-neutral').count()==1 and page.locator('.check-results .outcome-good').count()==1
   assert 'Not sure\n1' in page.locator('.proof').inner_text();fits();assert not errors,errors
   results.append({'width':w,'theme':theme,'pass':True,'storage':'storage shim; reload not verified','errors':errors});page.close()
 b.close()
(P/'UI_SEMANTICS_RESULTS.json').write_text(json.dumps(results,indent=2)+'\n');print('Passed',len(results),'flows')
