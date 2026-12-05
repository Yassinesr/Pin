"""Actual browser drawing interactions and memory adapter; local test only."""
import os, pathlib, subprocess
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1]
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
   def phase(a):pg.wait_for_function("(phase)=>window.__snapshot.reconstruct.active.phase===phase",arg=a)
   def draw():
    pad=pg.locator('#reconstruct-pad');pad.scroll_into_view_if_needed();x=pad.bounding_box()
    pg.mouse.move(x['x']+x['width']*.25,x['y']+x['height']*.25);pg.mouse.down();pg.mouse.move(x['x']+x['width']*.7,x['y']+x['height']*.7,steps=12);pg.mouse.up()
    pg.wait_for_function("window.__snapshot.reconstruct.active.ink.length===1 && !document.querySelector('#app').hasAttribute('aria-busy')")
   pg.locator('[data-action=start]').wait_for()
   if theme=='dark':click('go-settings');click('theme');pg.wait_for_function("document.documentElement.dataset.theme==='dark'")
   click('go-explore');click('reconstruct-start-book');phase('observe');click('reconstruct-next');phase('trace')
   draw();click('reconstruct-next');pg.wait_for_function("window.__snapshot.reconstruct.active.traces===1")
   draw();click('reconstruct-next');phase('choice');click('reconstruct-next');phase('recall')
   assert pg.locator('.reconstruct-ghost,.reconstruct-model,.reconstruct-animate').count()==0
   assert '书' not in pg.locator('.reconstruct').inner_text()
   draw();click('reconstruct-pause');pg.locator('[data-action=reconstruct-resume]').wait_for();click('reconstruct-resume');assert pg.locator('.reconstruct-ink polyline').count()==1
   click('reconstruct-next');phase('compare');assert pg.locator('.reconstruct-pair svg').count()==2;click('reconstruct-reflect-not_sure');phase('context');click('reconstruct-complete')
   pg.wait_for_function("window.__snapshot.reconstruct.active===null")
   snap=pg.evaluate('window.__snapshot');assert not snap['history'] and not snap['completedPracticeDates'];assert snap['reconstruct']['history'][0]['reflection']=='not_sure'
   assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
   pg.close();count+=1
 b.close()
 print(f'{count}/{count} reconstruction browser flows passed (memory adapter)')
