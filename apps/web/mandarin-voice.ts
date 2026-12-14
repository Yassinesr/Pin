// Prefer exact recordings across activities. Never guess a recording by position
// for a dynamic conversation reply.
let lookup:(text:string)=>string|undefined=()=>undefined;
export function registerVoices(find:typeof lookup){lookup=find}
export function recordingFor(text:string){
 return lookup(text)??lookup(text.replace(/[。！？!?]+$/u,''));
}
export function deviceVoice(text:string,rate=1){
 const utterance=new SpeechSynthesisUtterance(text);
 utterance.lang='zh-CN';
 utterance.rate=rate;
 const voices=speechSynthesis.getVoices().filter(v=>/^zh[-_]CN/i.test(v.lang));
 const quality=(v:SpeechSynthesisVoice)=>/natural|neural|premium|enhanced|精品|高质量/i.test(v.name)?2:/compact|espeak/i.test(v.name)?0:1;
 const voice=voices.sort((a,b)=>quality(b)-quality(a))[0];
 if(voice)utterance.voice=voice;
 return utterance;
}
