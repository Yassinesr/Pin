"""Deploy an immutable Git revision to an explicitly selected AWS environment."""
import tarfile,json,os,re,subprocess,tempfile,sys,urllib.request,urllib.error,time
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
def run(*args,cwd=ROOT):
 return subprocess.check_output(args,cwd=cwd,text=True).strip()
def need(key):
 value=os.getenv(key)
 if not value or any(c.isspace() for c in value):raise SystemExit('Missing or malformed '+key)
 return value
def origin(key):
 value=need(key)
 if not re.fullmatch(r'https://[A-Za-z0-9.-]+',value):raise SystemExit('Expected HTTPS origin in '+key)
 return value

def extract_revision(dest,sha,paths):
 with subprocess.Popen(['git','-c','core.autocrlf=false','archive','--format=tar',sha,*paths],cwd=ROOT,stdout=subprocess.PIPE) as src:
  with src.stdout, tarfile.open(fileobj=src.stdout,mode='r|',encoding='utf-8') as archive:
   archive.extractall(dest,filter='data')
   # Drain Git's trailing padding before closing the pipe on Windows.
   src.stdout.read()
  if src.wait():raise SystemExit('Archive failed')

def stage(dest,sha,coach=None):
 paths=['package.json','package-lock.json','tsconfig.json','amplify.jsonc','.amplifyignore','migrations','packages','resources','apps/web','scripts']
 extract_revision(dest,sha,paths)
 cfg=dest/'amplify.jsonc'
 config=json.loads(cfg.read_text())
 if coach and not re.fullmatch(r'https://[a-z0-9-]+\.execute-api\.[a-z0-9-]+\.amazonaws\.com/coach',coach):raise ValueError('Unexpected endpoint')
 config['deploy']['build']='PIN_RELEASE='+sha+' PIN_COACH_URL='+(coach or '')+' npm run build:amplify'
 cfg.write_text(json.dumps(config))

class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
def request(url,headers=None,data=None):
 req=urllib.request.Request(url,data=json.dumps(data).encode() if data else None,headers=headers or {})
 try:
  with urllib.request.build_opener(NoRedirect).open(req,timeout=20) as resp:
   return resp.status,json.loads(resp.read(65536)),resp.headers
 except urllib.error.HTTPError as error:return error.code,None,error.headers

def smoke(url,site):
 payload={'n':1,'id':0,'history':[{'q':'您喝点什么？','a':'我想喝茶，有绿茶吗？'}]}
 headers={'Content-Type':'application/json','Origin':site}
 if request(url,headers,payload)[0] not in (401,403):raise SystemExit('Anonymous denial not confirmed')
 headers['Authorization']='Bearer '+need('PIN_TEST_ACCESS_TOKEN')
 status,body,h=request(url,headers,payload)
 if status!=200 or h.get('Access-Control-Allow-Origin')!=site or not isinstance(body,dict) or not re.search('[一-龥]',body.get('reply','')) or type(body.get('resolved'))!=bool or not isinstance(body.get('tip'),str):raise SystemExit('Authenticated Mandarin smoke check failed, HTTP '+str(status))
 print('Verified authenticated coach, CORS and Mandarin reply')

def main():
 if len(sys.argv)!=3 or sys.argv[1] not in ('preview','production') or sys.argv[2] not in ('bootstrap','release','guided','verify'):raise SystemExit('Use preview|production bootstrap|release|guided|verify')
 env,action=sys.argv[1:]
 app=need('PIN_APP')
 region=need('AWS_REGION')
 account=need('PIN_AWS_ACCOUNT')
 if not re.fullmatch('[a-z0-9-]+',app) or not re.fullmatch('[0-9]{12}',account):raise SystemExit('Check app and account')
 os.environ['AWS_PAGER']=''
 if run('aws','sts','get-caller-identity','--query','Account','--output','text')!=account:raise SystemExit('Wrong AWS account')
 sha=run('git','rev-parse','HEAD')
 if run('git','status','--porcelain','--untracked-files=no'):raise SystemExit('Commit tracked changes first')
 site=origin('PIN_SITE_ORIGIN') if action!='bootstrap' else None
 stack=app+'-'+env+'-coach'
 def endpoint():
  value=run('aws','cloudformation','describe-stacks','--stack-name',stack,'--region',region,'--query',"Stacks[0].Outputs[?OutputKey=='CoachUrl'].OutputValue | [0]",'--output','text')
  if not re.fullmatch(r'https://[a-z0-9-]+\.execute-api\.'+re.escape(region)+r'\.amazonaws\.com/coach',value):raise SystemExit('Unexpected stack output')
  return value
 if env=='production' and action=='release' and need('PIN_VERIFIED_PREVIEW_SHA')!=sha:raise SystemExit('Preview revision does not match')
 if action=='verify':
  smoke(endpoint(),site)
  if request(site+'/release.json')[1]!={'release':sha,'coach':True}:raise SystemExit('Unexpected release')
  return
 with tempfile.TemporaryDirectory() as tmp:
  dest=Path(tmp)/'web';dest.mkdir()
  url=None
  if action=='release':
   backend=origin('AMPLIFY_BACKEND_URL')
   key=need('AMPLIFY_BACKEND_PUBLISHABLE_KEY')
   run('node','--input-type=module','-e',"import {publishable} from './scripts/cloud-config.mjs';if(!publishable(process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY))process.exit(1)")
   model=need('PIN_MODEL_ID')
   if not re.fullmatch('[A-Za-z0-9.:-]+',model):raise SystemExit('Expected regional foundation model ID')
   status,data,_=request(backend+'/auth/jwks',{'apikey':key})
   if status!=200 or not data.get('keys'):raise SystemExit('Signing keys not available')
   need('PIN_TEST_ACCESS_TOKEN')
   params=dict(Issuer=need('PIN_ISSUER'),Audience=need('PIN_AUDIENCE'),ModelId=model,BackendOrigin=backend,PublishableKey=key,SiteOrigin=site)
   if env=='production' or os.getenv('PIN_ALARM_TOPIC'):params['AlarmTopicArn']=need('PIN_ALARM_TOPIC')
   infra=Path(tmp)/'infra';infra.mkdir()
   extract_revision(infra,sha,['services'])
   subprocess.run(['sam','build','--use-container','-t','services/template.yaml'],cwd=infra,check=True)
   subprocess.run(['sam','deploy','--resolve-s3','--stack-name',stack,'--region',region,'--capabilities','CAPABILITY_IAM','--no-fail-on-empty-changeset','--no-confirm-changeset','--parameter-overrides',*[k+'='+v for k,v in params.items()]],cwd=infra,check=True)
   url=endpoint()
   smoke(url,site)
  stage(dest,sha,url)
  subprocess.run(['aws','amplifygen3','deploy','--app',app,'--env',env,'--region',region],cwd=dest,check=True)
  if site:
   for _ in range(24):
    if request(site+'/release.json?revision='+sha)[1]=={'release':sha,'coach':bool(url)}:break
    time.sleep(5)
   else:raise SystemExit('Hosted revision not verified')
   print('Verified',env,sha)
if __name__=='__main__':main()
