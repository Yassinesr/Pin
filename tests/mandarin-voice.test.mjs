import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordingFor,registerVoices,deviceVoice} from '../build/apps/web/mandarin-voice.js';
test('use matching recordings only and prefer a natural Mandarin fallback',()=>{
 registerVoices(text=>text==='我想喝水'?'water.mp3':undefined);
 assert.equal(recordingFor('我想喝水。'),'water.mp3');
 assert.equal(recordingFor('我想喝茶。'),undefined);
 globalThis.SpeechSynthesisUtterance=class{};
 globalThis.speechSynthesis={getVoices:()=>['compact','natural'].map(name=>({name,lang:'zh-CN'}))};
 assert.equal(deviceVoice('我想喝茶。').voice.name,'natural');
});
