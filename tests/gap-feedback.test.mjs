import test from 'node:test';
import assert from 'node:assert/strict';
import {gapFeedback} from '../build/apps/web/gap-feedback.js';
test('correct only the missing span and keep pinyin optional and contextual',()=>{
 const html=gapFeedback('我去银＿＿。','行',true);
 assert.match(html,/<mark><span [^>]*data-reading="háng">行<\/span><\/mark>/);
 assert.equal(html.match(/data-reading/g).length,4);
 assert.equal(gapFeedback('＿＿去学校。','今天',false),'<div class="gap-line" lang="zh-Hans"><mark>今天</mark>去学校。</div>');
 assert.equal(gapFeedback('Choose a reply','我',true),'');
});
