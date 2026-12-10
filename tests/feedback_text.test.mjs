// Governing criterion: does this make something the learner previously couldn't understand or use become genuinely accessible?
// Feedback should state the answer once and read cleanly, so the learner can take in the explanation rather than a duplicated line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {joinAnswerExplanation, feedbackText, answerText, displayHint} from '../build/packages/learning-engine/content.js';
import {expandedPracticalRelease,experienceRelease} from '../build/packages/learning-engine/contextual-release.js';
import {identityRelease} from '../build/packages/learning-engine/content.js';

test('explanation that repeats the answer is shown once', () => {
  assert.equal(joinAnswerExplanation('He / him', '他 — He / him.'), '他 — He / him.');
  assert.equal(joinAnswerExplanation('Would you like some water?', 'Would you like some water?'), 'Would you like some water?');
  assert.equal(joinAnswerExplanation('Hello!', 'Hello!'), 'Hello!');
  assert.equal(joinAnswerExplanation('我想喝水', '我想喝水。 — I’d like some water.'), '我想喝水。 — I’d like some water.');
});

test('no stray full stop after terminal punctuation', () => {
  assert.equal(joinAnswerExplanation('她今天没看书。', '没看 describes the action not occurring in this context.'), '她今天没看书。 没看 describes the action not occurring in this context.');
  assert.equal(joinAnswerExplanation('Are you hungry?', '饿 means hungry.'), 'Are you hungry? 饿 means hungry.');
});

test('separators for answers without terminal punctuation', () => {
  assert.equal(joinAnswerExplanation('I am reading a book', '看书 means read a book.'), 'I am reading a book. 看书 means read a book.');
  assert.equal(joinAnswerExplanation('她今天没看书 / 今天她没看书', 'Both orders work.'), '她今天没看书 / 今天她没看书。 Both orders work.');
  assert.equal(joinAnswerExplanation('他', '他是老师。'), '他。他是老师。');
});

test('missing explanation leaves the answer alone', () => {
  assert.equal(joinAnswerExplanation('Okay.', ''), 'Okay.');
  assert.equal(joinAnswerExplanation('Okay.', undefined), 'Okay.');
});

test('no released item renders a duplicated answer or ".." / "?." / "。."', () => {
  for (const release of [expandedPracticalRelease, experienceRelease, identityRelease]) {
    for (const q of release.items) {
      const text = feedbackText(q);
      assert.doesNotMatch(text, /[.?!。？！]\.(\s|$)/u, `${release.id} ${q.id}: ${text}`);
      const a = answerText(q).trim();
      if (a.length > 3) assert.ok(text.indexOf(a) === text.lastIndexOf(a), `${release.id} ${q.id} repeats the answer: ${text}`);
    }
  }
});

test('word gloss display removes nested outer brackets but does not alter meaning',()=>{
 const raw='两 (two (with measure words)) · 水 (water)';
 assert.equal(displayHint(raw,0),'两 — two (with measure words) · 水 — water');
 assert.equal(displayHint(raw,1),raw);
 assert.equal(displayHint('水 = water',0),'水 = water');
});
