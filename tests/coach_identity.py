import time,sys,os,json
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import rsa,ed25519,ec
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'services/identity'))
import authorizer,jwt
os.environ.update(ISSUER='https://issuer.example.org',AUDIENCE='test-app')
for alg,key in [('EdDSA',ed25519.Ed25519PrivateKey.generate()),('RS256',rsa.generate_private_key(65537,2048)),('ES256',ec.generate_private_key(ec.SECP256R1()))]:
 jwk=json.loads(jwt.algorithms.get_default_algorithms()[alg].to_jwk(key.public_key()))
 authorizer.keys=lambda:{'test':jwk}
 def check(kid='test',**patch):
  t=int(time.time())
  claims=dict(iss=os.environ['ISSUER'],aud='test-app',iat=t,exp=t+60,sub='sample')
  token=jwt.encode({**claims,**patch},key,algorithm=alg,headers={'kid':kid})
  return authorizer.handler({'headers':{'authorization':'Bearer '+token}},None)
 assert check()=={'isAuthorized':True,'context':{'sub':'sample'}}
 for change in [{'kid':'missing'},{'iss':'another'},{'exp':0},{'aud':'wrong'},{'token_use':'id'},{'sub':''}]:
  assert check(**change)=={'isAuthorized':False}
assert not authorizer.handler({},None)['isAuthorized']
print('Verified three signature types, expiry, issuer, intended audience and missing identity.')
