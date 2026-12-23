from pathlib import Path
import tempfile,subprocess,runpy,json,os
root=Path(__file__).resolve().parents[1]
mod=runpy.run_path(str(root/'scripts/release-cloud.py'))
sha=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
with tempfile.TemporaryDirectory() as directory:
 dest=Path(directory)
 endpoint='https://test.execute-api.us-east-1.amazonaws.com/coach'
 mod['stage'](dest,sha,endpoint)
 assert not any((dest/name).exists() for name in ('private-audio','.secrets','.git','.env','services','build'))
 for path in ['apps/web/stroke-data/听.json','apps/web/stroke-data/她.json','scripts/build.mjs']:
  assert (dest/path).read_bytes()==subprocess.check_output(['git','show',sha+':'+path],cwd=root),path
 with tempfile.TemporaryDirectory() as infra:
  mod['extract_revision'](Path(infra),sha,['services'])
  path='services/template.yaml'
  assert (Path(infra)/path).read_bytes()==subprocess.check_output(['git','show',sha+':'+path],cwd=root)
 cfg=json.loads((dest/'amplify.jsonc').read_text())
 assert sha in cfg['deploy']['build'] and endpoint in cfg['deploy']['build']
 if os.getenv('PIN_TEST_BUILD')=='1':
  subprocess.run(['npm','ci','--no-audit','--no-fund'],cwd=dest,check=True)
  subprocess.run(['sh','-ec',cfg['deploy']['build']],cwd=dest,env={**os.environ,'AMPLIFY_BACKEND_URL':'https://preview.example.org','AMPLIFY_BACKEND_PUBLISHABLE_KEY':'hpk_v1.fixture'},check=True)
  output=dest/cfg['deploy']['output_directory']
  assert json.loads((output/'release.json').read_text())==dict(release=sha,coach=True)
  assert not list(output.rglob('*.mp3'))
  assert endpoint in (output/'build/apps/web/main.js').read_text()
print('Isolated Amplify deployment archive passed')
