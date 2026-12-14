"""Verify calibration, difficulty, transcript analysis and missing mic recovery."""
from pathlib import Path
import os,base64
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
 p=b.new_page(viewport={'width':390,'height':844},offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(10000)
 p.goto(Path('private-audio/Pin-Everyday.html').resolve().as_uri())
 def click(a):
  p.locator('[data-action="'+a+'"]').first.click()
  expect(p.locator('#app')).not_to_have_attribute('aria-busy','true')
 def pick(a): p.locator('[data-pick="'+a+'"]').click()
 def say(a): p.locator('[data-say="'+a+'"]').click()
 click('placement')
 pick('3')
 for i in range(8):
  if p.locator('[data-pick=play]').count():
   pick('play')
   p.wait_for_timeout(6000)
  pick('0')
 pick('save')
 expect(p.locator('[data-action=placement]')).to_contain_text('Advanced')
 click('mix-start')
 expect(p.locator('body')).to_contain_text('与其')
 click('finish')
 click('close')
 click('go-explore')
 click('talk-read')
 def capture(name):
  assert not p.locator('.speech input[type=file]').count()
  p.evaluate("""data=>{
   const audio=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'audio/mpeg'});
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>new MediaStream()}});
   window.MediaRecorder=class {
    mimeType='audio/mpeg';
    start(){this.state='recording'}
    stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable({data:audio});this.onstop()})}
   };
  }""",base64.b64encode(Path('private-audio/stages/'+name).read_bytes()).decode())
  say('record')
  say('stop')
 capture('lessons-36.mp3')
 say('assess')
 expect(p.locator('.speech')).to_contain_text('Heard',timeout=90000)
 print(p.locator('.speech').inner_text()[-510:],flush=True)
 say('exit')
 click('talk-scene')
 say('show')
 capture('lessons-0.mp3')
 say('assess')
 expect(p.locator('.speech')).to_contain_text('我想喝水',timeout=30000)
 assert not errors,errors
 print('Offline placement, advanced practice, simulated microphone, recognition passed')
 b.close()
