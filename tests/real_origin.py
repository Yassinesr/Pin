"""Run against locally served build; no storage shim. Requires Chromium + Playwright.
Do not run with existing personal browser profile. No external network requests expected.
"""
import os, sys, pathlib, subprocess, time, json
from playwright.sync_api import sync_playwright, expect
P=pathlib.Path(__file__).resolve().parents[1]
subprocess.run(['npm','run','build'],cwd=P,check=True,shell=sys.platform=='win32')
port=int(os.environ.get('PIN_TEST_PORT','8765'));server=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--bind','127.0.0.1'],cwd=P,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.6)
 with sync_playwright() as p:
  args={'headless':True}
  if os.environ.get('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
  b=p.chromium.launch(**args);ctx=b.new_context(viewport={'width':390,'height':844});pg=ctx.new_page();pg.set_default_timeout(10000);url=f'http://127.0.0.1:{port}/apps/web/';pg.goto(url)
  def click(action,page=pg):page.locator(f'[data-action="{action}"]').first.click()
  def read(page=pg):return page.evaluate('''async()=>{const req=indexedDB.open('pin-local-draft-v3',1);const db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});try{return await new Promise((resolve,reject)=>{const r=db.transaction('guest','readonly').objectStore('guest').get('snapshot');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}}''')
  # Seed an explicitly obsolete test snapshot in the real default IndexedDB store.
  # The reset must be atomic, keep monotonic revisions, and never import old evidence.
  click('onboard-skip');pg.locator('[data-action=start]').wait_for()
  before=read();assert before['catalogId']=='local-adaptive-starter-draft-2'
  pg.evaluate('''async()=>{const req=indexedDB.open('pin-local-draft-v3',1);const db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});try{await new Promise((resolve,reject)=>{const tx=db.transaction('guest','readwrite');const store=tx.objectStore('guest'),get=store.get('snapshot');get.onsuccess=()=>store.put({...get.result,catalogId:'local-draft-3',lineageId:'local-context-v2',revision:50,exposures:['obsolete-test-family'],completedPracticeDates:['2026-12-01T00:00:00Z'],sampleSeen:true},'snapshot');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})}finally{db.close()}}''')
  pg.reload();pg.locator('[data-action=onboard-focus]').wait_for();reset=read()
  assert reset['catalogId']=='local-adaptive-starter-draft-2' and reset['revision']>50
  assert not reset['history'] and not reset['exposures'] and not reset['completedPracticeDates'] and not reset.get('sampleSeen')
  def choose_unsure():
   # A checked radio from the old feedback screen can survive until the async commit
   # redraws the page. Wait for the new question and its real confirmation control.
   expect(pg.locator('#feedback')).to_have_count(0)
   confirm_button=pg.locator('[data-action=confirm]')
   expect(confirm_button).to_be_visible()
   expect(pg.locator('#app')).not_to_have_attribute('aria-busy','true')
   unsure=pg.locator('input[name=answer][value=not_sure]')
   expect(unsure).to_be_enabled();expect(unsure).not_to_be_checked()
   unsure.check();expect(confirm_button).to_be_enabled()
   assert read()['run']['draft']=='not_sure'
  click('onboard-skip');click('start');choose_unsure()
  before=read();assert before['run']['draft']=='not_sure' and not before['run']['events']
  pg.reload();click('resume');expect(pg.locator('input[value=not_sure]')).to_be_checked();click('confirm');pg.locator('#feedback').wait_for();assert len(read()['run']['events'])==1
  # Open the stale tab before advancing; the old cursor/revision must not overwrite progress.
  stale=ctx.new_page();stale.goto(url);click('resume',stale);stale.locator('#feedback').wait_for()
  previous=read()['run'];click('next');expect(pg.locator('#feedback')).to_have_count(0);expect(pg.locator('[data-action=confirm]')).to_be_visible()
  advanced=read()['run'];assert advanced['cursor']==previous['cursor']+1 and len(advanced['events'])==1 and advanced['draft'] is None
  choose_unsure();click('confirm');pg.locator('#feedback').wait_for();assert len(read()['run']['events'])==2
  click('next',stale);stale.locator('[role=alert]').wait_for();assert len(read()['run']['events'])==2;stale.close()
  pg.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r&&!!r.active)");pg.reload();pg.wait_for_function('navigator.serviceWorker.controller!==null');ctx.set_offline(True);pg.reload();click('resume');assert len(read()['run']['events'])==2;ctx.set_offline(False);ctx.close();b.close()
  print('Real-origin corpus draft reset, resume, atomic commit, stale-tab rejection and offline shell checks passed')
finally:server.terminate()
