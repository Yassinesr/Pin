"""Amplify access-token verification. Never select a key server from a request."""
import os,json,time,urllib.request
import jwt

_cache={}
def keys():
 now=time.monotonic()
 if _cache.get('until',0)>now:return _cache['keys']
 url=os.environ['BACKEND_ORIGIN']+'/auth/jwks'
 req=urllib.request.Request(url,headers={'apikey':os.environ['PUBLIC_KEY']})
 with urllib.request.urlopen(req,timeout=2) as response:
  if response.geturl()!=url:raise ValueError()
  data=json.loads(response.read(131072))
 result={k['kid']:k for k in data['keys'] if k.get('kid') and k.get('use','sig')=='sig' and k.get('kty') in ('RSA','EC','OKP')}
 if not result:raise ValueError()
 _cache.update(until=now+120,keys=result)
 return result

def verify(token):
 header=jwt.get_unverified_header(token)
 alg=header['alg']
 if alg not in ('RS256','ES256','EdDSA'):raise ValueError()
 jwk=keys()[header['kid']]
 if jwk.get('alg',alg)!=alg or jwk['kty']!={'RS256':'RSA','ES256':'EC','EdDSA':'OKP'}[alg]:raise ValueError()
 key=jwt.PyJWK.from_dict(jwk,algorithm=alg)
 claims=jwt.decode(token,key.key,algorithms=[alg],audience=os.environ['AUDIENCE'],issuer=os.environ['ISSUER'],options={'require':['exp','iat','sub','aud','iss']})
 if claims.get('token_use','access')!='access' or not claims['sub'] or len(claims['sub'])>256:raise ValueError()
 return claims['sub']

def handler(event,context):
 try:
  scheme,token=event['headers']['authorization'].split()
  if scheme.lower()!='bearer' or len(token)>8192:raise ValueError()
  return {'isAuthorized':True,'context':{'sub':verify(token)}}
 except Exception:
  return {'isAuthorized':False}
