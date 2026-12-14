import test from 'node:test';
import assert from 'node:assert/strict';
import {orderFeedback} from '../build/apps/web/order-feedback.js';
const target=['我','今天','去','学校'];
const marks=(words,orders=[target])=>[...orderFeedback(words,orders).matchAll(/class="order-(fix|ok)"/g)].map(m=>m[1]);
test('mark swapped words inline and keep the surrounding words correct',()=>{
 assert.deepEqual(marks(['我','去','今天','学校']),['ok','fix','fix','ok']);
 assert.deepEqual(marks(['我','去','学校']),['ok','fix','ok','ok']);
 assert.deepEqual(marks(['我','也','今天','去','学校']),['ok','fix','ok','ok','ok']);
});
test('choose the closest valid order and escape learner text',()=>{
 assert.deepEqual(marks(['今天','我','去','家'],[target,['今天','我','去','学校']]),['ok','ok','ok','fix']);
 assert.ok(!orderFeedback(['<b>'],[target]).includes('<b>'));
});
