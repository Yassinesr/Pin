"""Browser pointer/step/hint/printed-glyph/blank-recall regression with memory storage."""
import os,pathlib,subprocess,json
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1]
medians=json.loads((P/'apps/web/stroke-data/书.json').read_text(encoding='utf-8'))['medians']
recall_paths=[[[x*100/1024,(900-y)*100/1024] for x,y in m] for m in medians]
script=subprocess.check_output(['node','scripts/build-ui-fixture.mjs'],cwd=P,encoding='utf-8')
html=(P/'apps/web/index.html').read_text(encoding='utf-8').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="stylesheet" href="style.css">','<style>'+(P/'apps/web/style.css').read_text(encoding='utf-8')+'</style>').replace('<script type="module" src="../../build/apps/web/main.js"></script>','')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
 count=0
 for width in [320,390,768,1440]:
  for theme in ['light','dark']:
   pg=b.new_page(viewport={'width':width,'height':900});pg.set_default_timeout(8000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.set_content(html);pg.add_script_tag(content=script,type='module')
   def click(a):pg.locator('[data-action="'+a+'"]').first.click()
   def phase(a):pg.wait_for_function("(phase)=>window.__snapshot.reconstruct.active.phase===phase && !document.querySelector('#app').hasAttribute('aria-busy')",arg=a)
   def draw(points):
    pad=pg.locator('#reconstruct-pad');pad.scroll_into_view_if_needed()
    coords=pad.evaluate("(p,points)=>points.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(p.getScreenCTM());return [q.x,q.y]})",points)
    pg.mouse.move(*coords[0]);pg.mouse.down()
    for p in coords[1:]:pg.mouse.move(*p,steps=2)
    pg.mouse.up()
    pg.wait_for_function("!document.querySelector('#app').hasAttribute('aria-busy')")
   def guided():
    points=pg.locator('.reconstruct-current').evaluate("(p)=>Array.from({length:25},(_,i)=>{const q=p.getPointAtLength(i*p.getTotalLength()/24);return [q.x,q.y]})")
    draw(points)
   pg.locator('[data-action=start]').wait_for()
   if theme=='dark':click('go-settings');click('theme');pg.wait_for_function("document.documentElement.dataset.theme==='dark' && !document.querySelector('#app').hasAttribute('aria-busy')")
   click('go-explore');click('reconstruct-start-book');phase('observe');click('reconstruct-next');phase('trace')
   draw([[45.41015625,9.86328125],[48.73046875,12.40234375],[49.90234375,14.0625],[50,15.8203125],[48.33984375,92.1875]]);pg.wait_for_function("window.__snapshot.reconstruct.active.cue==='order'");assert 'highlighted stroke first' in pg.locator('#reconstruct-cue').inner_text()
   assert 'Stroke 1 of 4' in pg.locator('#reconstruct-step').inner_text()
   guided();pg.wait_for_function("window.__snapshot.reconstruct.active.ink.length===1");assert 'Stroke 2 of 4' in pg.locator('#reconstruct-step').inner_text()
   assert pg.locator('.reconstruct-outline.reconstruct-filled').count()==1 and pg.locator('.reconstruct-ink polyline').count()==0
   assert pg.locator('.reconstruct-placeholder').count()==2 and pg.locator('.reconstruct-current-shape').count()==1
   click('reconstruct-pause');pg.locator('[data-action=reconstruct-resume]').wait_for();click('reconstruct-resume');assert 'Stroke 2 of 4' in pg.locator('#reconstruct-step').inner_text()
   click('reconstruct-hint');pg.wait_for_function("window.__snapshot.reconstruct.active.cue==='manual' && !document.querySelector('#app').hasAttribute('aria-busy')")
   for _ in range(3):guided()
   phase('trace_complete');assert pg.locator('.reconstruct-printed').inner_text()=='书';click('reconstruct-next');phase('trace')
   for _ in range(4):guided()
   phase('trace_complete');assert pg.locator('.reconstruct-printed').inner_text()=='书';click('reconstruct-next');phase('recall')
   assert pg.locator('.reconstruct-ghost,.reconstruct-model,.reconstruct-animate,.reconstruct-current,.reconstruct-dot,.reconstruct-arrow,.reconstruct-progress,.reconstruct-printed,.reconstruct-outline,.reconstruct-placeholder,[data-action=reconstruct-hint]').count()==0
   assert '书' not in pg.locator('.reconstruct').inner_text()
   draw(recall_paths[1]);pg.wait_for_function("window.__snapshot.reconstruct.active.recallRetry===true");assert pg.locator('.reconstruct-outline').count()==0
   draw(recall_paths[0]);pg.wait_for_function("window.__snapshot.reconstruct.active.ink.length===1");assert pg.locator('.reconstruct-outline.reconstruct-filled').count()==1;assert pg.locator('.reconstruct-placeholder,.reconstruct-current,.reconstruct-dot,.reconstruct-arrow,.reconstruct-progress,.reconstruct-ink polyline').count()==0
   click('reconstruct-pause');pg.locator('[data-action=reconstruct-resume]').wait_for();click('reconstruct-resume');assert pg.locator('.reconstruct-outline.reconstruct-filled').count()==1
   for points in recall_paths[1:]:draw(points)
   assert pg.locator('.reconstruct-outline.reconstruct-filled').count()==4 and pg.locator('#reconstruct-pad').count()==0
   click('reconstruct-next');phase('compare');assert pg.locator('.reconstruct-pair svg').count()==1 and pg.locator('.reconstruct-pair .reconstruct-printed').inner_text()=='书';click('reconstruct-reflect-not_sure');phase('context');click('reconstruct-complete')
   pg.wait_for_function("window.__snapshot.reconstruct.active===null && !document.querySelector('#app').hasAttribute('aria-busy')")
   snap=pg.evaluate('window.__snapshot');assert not snap['history'] and not snap['completedPracticeDates'];assert snap['reconstruct']['history'][0]['reflection']=='not_sure';assert snap['reconstruct']['history'][0]['guidedHints']>=2;assert snap['reconstruct']['history'][0]['recallMatched']==4;assert snap['reconstruct']['history'][0]['recallRetries']>=1
   assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
   pg.close();count+=1
 b.close()
 print(f'{count}/{count} reconstruction browser flows passed (memory adapter)')
