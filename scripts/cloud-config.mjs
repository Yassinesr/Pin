// Build-time classification only. Signature verification belongs to Amplify.
export function publishable(value){
 if(/^hpk_v1\.[A-Za-z0-9_-]+$/.test(value))return true;
 try{
  if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(value))return false;
  const [header,body]=value.split('.').slice(0,2).map(x=>JSON.parse(Buffer.from(x,'base64url').toString()));
  return header.alg==='HS256'&&header.kid==='amplifygen3-apikey-hmac-v1'&&body['https://amplifygen3.aws/claims/apikey_type']==='publishable';
 }catch{return false}
}
