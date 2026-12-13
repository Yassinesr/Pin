import {publishable} from '../scripts/cloud-config.mjs';
import assert from 'node:assert/strict';
const part=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const key=kind=>[part({alg:'HS256',kid:'amplifygen3-apikey-hmac-v1'}),part({'https://amplifygen3.aws/claims/apikey_type':kind}),'fixture'].join('.');
assert.ok(publishable('hpk_v1.fixture'));
assert.ok(publishable(key('publishable')));
for(const v of [key('secret'),'secret','hpk_v1.','abc.def.ghi',''])assert.equal(publishable(v),false);
console.log('Hosted public key checks passed');
