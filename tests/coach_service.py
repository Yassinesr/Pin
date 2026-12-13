import json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'services/coach'))
from handler import validate,coach,handler
valid={'id':0,'n':2,'history':[{'q':'喝什么？','a':'不喝咖啡，有茶吗？'}]}
assert handler({},None)['statusCode']==401
assert handler({'requestContext':{'authorizer':{'jwt':{'claims':{'sub':'test'}}}},'body':'{}'},None)['statusCode']==400
for bad in [dict(valid,id=250),dict(valid,n=-1),dict(valid,audio='private'),dict(valid,history=[]),dict(valid,history=valid['history']*8)]:
 try:validate(bad)
 except ValueError:continue
 raise AssertionError('Bad payload accepted')
class Model:
 def converse(self,**args):
  assert json.loads(args['messages'][0]['content'][0]['text'])==valid
  return {'output':{'message':{'content':[{'text':json.dumps(self.result)}]}}}
m=Model()
m.result={'reply':'有，您想喝什么茶？','tip':'','resolved':False}
assert coach(m,'test',validate(valid))==m.result
m.result={'reply':'','tip':'','resolved':True}
try:coach(m,'test',valid)
except ValueError:print('Coach validation, auth boundary, mock model and malformed responses passed')
else:raise AssertionError('Malformed response accepted')
