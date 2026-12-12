"""Real IndexedDB, stale tab, offline font-outline practice and blank recall. Fresh browser only."""
import os,sys,pathlib,subprocess,time,json
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1]
medians=json.loads((P/'apps/web/stroke-data/书.json').read_text(encoding='utf-8'))['medians']
recall_paths=[[[x*100/1024,(900-y)*100/1024] for x,y in m] for m in medians]
subprocess.run(['npm','run','build'],cwd=P,check=True,shell=sys.platform=='win32')
port=int(os.environ.get('PIN_RECONSTRUCT_TEST_PORT','8766'))
server=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--bind','127.0.0.1'],cwd=P,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.6)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'));ctx=b.new_context(viewport={'width':390,'height':844});pg=ctx.new_page();pg.set_default_timeout(12000);url=f'http://127.0.0.1:{port}/apps/web/';pg.goto(url)
  def click(a,page=pg):page.locator(f'[data-action="{a}"]').first.click()
  def ready(page=pg):page.wait_for_function("!document.querySelector('#app').hasAttribute('aria-busy')")
  def read(page=pg):return page.evaluate('''async()=>{const req=indexedDB.open('pin-local-draft-v3',1);const db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});try{return await new Promise((resolve,reject)=>{const r=db.transaction('guest','readonly').objectStore('guest').get('snapshot');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}}''')
  def draw(points):
   pad=pg.locator('#reconstruct-pad');pad.scroll_into_view_if_needed()
   xy=pad.evaluate("(p,pts)=>pts.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(p.getScreenCTM());return [q.x,q.y]})",points)
   pg.mouse.move(*xy[0]);pg.mouse.down()
   for q in xy[1:]:pg.mouse.move(*q,steps=2)
   pg.mouse.up();ready()
  def step():
   points=pg.locator('.reconstruct-current').evaluate("(p)=>Array.from({length:25},(_,i)=>{const q=p.getPointAtLength(p.getTotalLength()*i/24);return [q.x,q.y]})")
   draw(points)
  click('onboard-skip');click('go-explore');click('reconstruct-start-book');ready();click('reconstruct-next');ready();step()
  s=read();assert s['reconstruct']['active']['guideVersion']=='font-draft-2' and len(s['reconstruct']['active']['ink'])==1
  stale=ctx.new_page();stale.goto(url);click('reconstruct-resume',stale)
  step();before=read();assert len(before['reconstruct']['active']['ink'])==2
  click('reconstruct-hint',stale);stale.locator('[role=alert]').wait_for();assert read()==before;stale.close()
  pg.reload();click('reconstruct-resume');assert 'Stroke 3 of 4' in pg.locator('#reconstruct-step').inner_text()
  pg.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r&&!!r.active)");pg.reload();pg.wait_for_function('navigator.serviceWorker.controller!==null');ctx.set_offline(True);pg.reload();click('reconstruct-resume');assert 'Stroke 3 of 4' in pg.locator('#reconstruct-step').inner_text()
  assert pg.evaluate("fetch('./stroke-data/ARPHICPL.TXT').then(r=>r.ok)")
  step();step();pg.locator('.reconstruct-printed').wait_for();assert pg.locator('.reconstruct-printed').inner_text()=='书'
  click('reconstruct-next');ready()
  for _ in range(4):step()
  pg.locator('.reconstruct-printed').wait_for();click('reconstruct-next');ready();assert pg.locator('.reconstruct-outline,.reconstruct-printed,.reconstruct-current,[data-action=reconstruct-hint]').count()==0
  draw(recall_paths[1]);assert read()['reconstruct']['active']['recallRetry'] is True;assert pg.locator('.reconstruct-outline').count()==0
  draw(recall_paths[0]);before=read();assert len(before['reconstruct']['active']['ink'])==1
  pg.reload();click('reconstruct-resume');assert pg.locator('.reconstruct-outline.reconstruct-filled').count()==1 and read()['reconstruct']['active']['ink']==before['reconstruct']['active']['ink']
  assert pg.locator('.reconstruct-placeholder,.reconstruct-current,.reconstruct-dot,.reconstruct-arrow,.reconstruct-progress').count()==0
  for points in recall_paths[1:]:draw(points)
  assert pg.locator('.reconstruct-outline.reconstruct-filled').count()==4 and pg.locator('#reconstruct-pad').count()==0
  click('reconstruct-next');ready();click('reconstruct-reflect-not_sure');ready();click('reconstruct-complete');ready()
  s=read();assert s['reconstruct']['active'] is None and s['reconstruct']['history'][0]['status']=='completed';assert s['reconstruct']['history'][0]['recallMatched']==4 and s['reconstruct']['history'][0]['recallRetries']>=1;assert not s['history'] and not s['completedPracticeDates'] and not s['exposures']
  ctx.set_offline(False);ctx.close();b.close()
  print('Real-origin guided stroke resume, stale-tab rejection, offline outline/recall and separate history checks passed')
finally:server.terminate()
