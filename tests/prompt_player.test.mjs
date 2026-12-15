import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=readFileSync(new URL('../apps/web/speaking.ts',import.meta.url),'utf8');
const js=stripTypeScriptTypes(source);
const factory=new Function('Audio',js.slice(js.indexOf('function promptPlayer()'),js.indexOf('return {prepare,release};')+'return {prepare,release};'.length)+'}\nreturn promptPlayer()');
test('one prompt, retry on error, release on change or missing recording',()=>{
 let count=0;
 class Audio{
  constructor(){count++}
  pause(){this.paused=true}
  removeAttribute(name){delete this[name]}
  load(){this.reset=true}
 }
 const pool=factory(Audio);
 const a=pool.prepare('a');
 assert.equal(a.preload,'auto');
 assert.equal(pool.prepare('a'),a);
 assert.equal(count,1);
 a.error=true;
 const retry=pool.prepare('a');
 assert.notEqual(retry,a);
 assert.ok(a.reset);
 const b=pool.prepare('b');
 assert.ok(retry.paused);
 assert.equal(retry.src,undefined);
 assert.equal(pool.prepare(undefined),undefined);
 assert.ok(b.reset);
 pool.release();
 assert.equal(count,3);
});
