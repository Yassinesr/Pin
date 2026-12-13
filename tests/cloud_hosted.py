"""Local hosted build smoke. Use fixture origins only. No real identity or audio is sent."""
import os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'build/amplify-site'
assert 'https://preview.example.org' in (root/'build/apps/web/main.js').read_text()
server=subprocess.Popen(['python','-m','http.server','8884','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
  p=browser.new_page(viewport={'width':390,'height':844})
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('https://**',lambda r:r.abort())
  p.goto('http://127.0.0.1:8884/apps/web/')
  p.wait_for_function('document.querySelector("#app").innerText.length>25',timeout=20000)
  print(p.locator('#app').inner_text()[:150],flush=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert p.evaluate('''async()=>{const reg=await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;return !!reg.active}''')
  urls=p.evaluate('''async()=>{const list=await caches.keys();const items=await (await caches.open(list[0])).keys();return items.map(i=>i.url)}''')
  assert any(i.endswith('main.js') for i in urls)
  assert all(i.startswith('http://127.0.0.1:8884/') and 'private-audio' not in i and '/auth/' not in i for i in urls)
  browser.close()
  print('Hosted shell and cache allowlist passed')
finally:server.terminate()
