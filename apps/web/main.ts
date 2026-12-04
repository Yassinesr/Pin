// Local development harness, not the approved production UI or content release.
import { append, classify, summarize, type Observation } from '../../packages/learning-engine/index.js';
const root = document.querySelector<HTMLElement>('#app')!;
let events: readonly Observation[] = [];
const sessionId = crypto.randomUUID();
const options = ['To prepare', 'To finish', 'To wait', 'To decide'];
root.innerHTML = `<h1>Pīn — development harness</h1><p>Draft content · no persistent learning record</p><h2 lang="zh-Hans">准备</h2><form><fieldset><legend>Choose the meaning.</legend>${[...options,'Not sure'].map((o,i)=>`<label><input type="radio" name="answer" value="${i}" required> ${o}</label>`).join('')}</fieldset><button>Check answer</button></form><p role="status"></p>`;
root.querySelector('form')!.addEventListener('submit', event => {
  event.preventDefault();
  if (events.length) return;
  const selected = Number(new FormData(event.currentTarget as HTMLFormElement).get('answer'));
  const outcome = classify(selected === 4 ? 'not_sure' : selected, 0);
  events = append(events, {id:crypto.randomUUID(),sessionId,itemId:'draft-1',targetId:'draft-prepare',modality:'written',mode:'practice',outcome,firstAttempt:true,hintLevel:0});
  root.querySelector('[role=status]')!.textContent = (outcome==='correct'?'✓ Correct':outcome==='not_sure'?"Here's the answer":'Here it is:')+' — To prepare. Responses: '+Object.values(summarize(events)).reduce((a,b)=>a+b,0);
  root.querySelectorAll<HTMLInputElement|HTMLButtonElement>('input,button').forEach(el=>el.disabled=true);
});
