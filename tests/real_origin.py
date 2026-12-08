"""Run against locally served build; no storage shim. Requires Chromium + Playwright.
Do not run with existing personal browser profile. No external network requests expected.
"""
import os, sys, pathlib, subprocess, time, json
from playwright.sync_api import sync_playwright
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
  click('start');click('sample-skip');pg.locator('label').last.click();pg.locator('[data-action=confirm]').wait_for();pg.wait_for_function("!document.querySelector('[data-action=confirm]').disabled");before=read();assert before['run']['draft']=='not_sure' and not before['run']['events']
  pg.reload();click('resume');assert pg.locator('input[value=not_sure]').is_checked();click('confirm');pg.wait_for_function("document.querySelector('[role=progressbar]').getAttribute('aria-valuenow')==='1'");assert len(read()['run']['events'])==1
  # Stale tab is opened before current tab changes the revision.
  stale=ctx.new_page();stale.goto(url);click('resume',stale);pg.locator('label').last.click();pg.wait_for_function("!document.querySelector('[data-action=confirm]').disabled");click('confirm');pg.wait_for_function("document.querySelector('[role=progressbar]').getAttribute('aria-valuenow')==='2'");stale.locator('label').last.click();stale.locator('[role=alert]').wait_for();assert len(read()['run']['events'])==2;stale.close()
  pg.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r&&!!r.active)");pg.reload();pg.wait_for_function('navigator.serviceWorker.controller!==null');ctx.set_offline(True);pg.reload();click('resume');assert len(read()['run']['events'])==2;ctx.set_offline(False);ctx.close();b.close()
  print('Real-origin draft resume, atomic commit, stale-tab rejection and offline shell checks passed')
finally:server.terminate()
