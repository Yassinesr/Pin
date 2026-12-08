"""Local HTTP-level acceptance for dev rebuild/error recovery, no browser data."""
import os, pathlib, subprocess, sys, time, json, urllib.request, tempfile, shutil
P=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
 root=pathlib.Path(td)
 for n in ('apps','packages','scripts'):shutil.copytree(P/n,root/n)
 shutil.copy2(P/'tsconfig.json',root/'tsconfig.json')
 shutil.copy2(P/'package.json',root/'package.json')
 shutil.copytree(P/'node_modules',root/'node_modules',symlinks=True)
 tsc=os.environ.get('PIN_TSC_PATH') or str(P/'node_modules/typescript/bin/tsc')
 port=os.environ.get('PIN_DEV_TEST_PORT','8000'); url='http://127.0.0.1:'+port
 env={**os.environ,'PIN_TSC_PATH':tsc}
 env.pop('PIN_DEV_PORT',None)
 if 'PIN_DEV_TEST_PORT' in os.environ:env['PIN_DEV_PORT']=port
 server=subprocess.Popen(['node',str(root/'scripts/dev.mjs')],cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 def request(path):
  with urllib.request.urlopen(url+path,timeout=2) as r:return r.read().decode('utf-8'),r.headers
 def status():return json.loads(request('/__pin_dev/status')[0])
 def wait(predicate):
  for _ in range(100):
   try:
    s=status()
    if predicate(s):return s
   except OSError:pass
   time.sleep(.2)
  raise AssertionError('Dev server status did not reach expected state')
 try:
  first=wait(lambda s:s['generation'] and not s['error']);html,headers=request('/apps/web/');assert headers['Cache-Control']=='no-store';assert 'name="pin-dev"' in html and first['generation'] in html
  assert '/__pin_dev/client.js' in html;assert 'location.reload()' in request('/__pin_dev/client.js')[0]
  js,_=request('/build/apps/web/main.js');assert 'meta[name=pin-dev]' in js
  recovery,rh=request('/__pin_dev/recover');assert rh['Cache-Control']=='no-store';assert 'getRegistrations()' in recovery and 'r.scope===scope' in recovery and 'caches.delete(key)' in recovery and 'indexedDB' not in recovery and 'localStorage' not in recovery
  retire,wh=request('/apps/web/sw.js');assert wh['Cache-Control']=='no-store';assert 'skipWaiting()' in retire and 'self.registration.unregister()' in retire and 'indexedDB' not in retire and 'fetch' not in retire
  assert 'Refresh development assets' in recovery
  css=root/'apps/web/style.css';css.write_text(css.read_text(encoding='utf-8')+'\n/* dev-test */\n',encoding='utf-8');second=wait(lambda s:s['generation']!=first['generation'] and not s['error']);assert 'dev-test' in request('/apps/web/style.css')[0]
  ts=root/'apps/web/main.ts';original=ts.read_text(encoding='utf-8');ts.write_text(original+'\nconst devBroken: number = "x";\n',encoding='utf-8');bad=wait(lambda s:s['error']);assert bad['generation']==second['generation'];assert request('/build/apps/web/main.js')[0]==js
  ts.write_text(original+'\n// dev recovery\n',encoding='utf-8');wait(lambda s:s['generation']!=second['generation'] and not s['error']);print('Dev server: initial build, no-store, reload generation, change detection, failed-build retention, recovery passed')
 finally:server.terminate();server.wait(timeout=10)
