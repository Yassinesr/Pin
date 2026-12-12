import {escapeText,pronunciation} from './onboarding.js';
import {feedbackText} from '../../packages/learning-engine/content.js';
import type {Rehearsal} from '../../packages/learning-engine/rehearsal.js';

const glyph:Record<string,string>={
 today:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
 explore:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 8l-2 6-6 2 2-6Z',
 proof:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 settings:'M4 7h4m5 0h7M4 17h8m5 0h3M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm4 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 recognition:'M4 4h16v16H4zM8 12h8m-4-4v8',
 sentence:'M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5',
 grammar:'M3 8h18l-4-4m4 12H3l4 4',
 construction:'M3 5h7v6H3zM14 5h7v6h-7zM3 15h18v5H3z',
 listening:'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
};
export const icon=(key:string)=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${glyph[key]}"/></svg>`;

export const landscape=`<svg class="landscape" viewBox="0 0 360 94" aria-hidden="true" fill="currentColor">
<circle class="sun" cx="259" cy="43" r="32" fill="var(--accent)"/>
<path opacity=".11" d="M0 45 27 31 42 34 74 23 103 39 135 44 150 54 186 57 233 42 250 51 306 30 330 41 360 36V70H0Z"/>
<path opacity=".25" d="M0 31Q27 45 37 41T80 51L96 53Q130 68 164 67H0ZM360 19 342 29 331 28 298 47 280 48 261 57 207 68H360Z"/>
<path d="M0 48 19 51 25 49 53 60 113 69H0ZM360 37 339 49 329 48 293 63 245 70H360Z"/>
<g stroke="currentColor" fill="none" stroke-linecap="round"><path opacity=".38" d="M0 74h74m13 4h45m97-4h78m21 0h30M55 85h31m170-4h40m-113 7h26M13 79h16"/>
<path d="M131 24q5-1 8 4 2-7 9-8m10 13q4-2 6 1 1-4 6-5"/></g>
<g class="boat"><path d="M163 73q18 4 36-1l-6 6h-24Zm18-28v26h-13q10-12 13-26Zm2 6q3 12 10 19h-10Z"/></g></svg>`;

export function recallView(card:Rehearsal,index:number,total:number,shown:boolean,pinyin:boolean){
 const q=card.question;
 return `<main class="training recall-screen"><header class="taskbar"><b>Pīn</b><span>Recall · ${index+1} / ${total}</span><button class="secondary" data-action="recall-stop">Close</button></header>
 <div class="progress">${Array.from({length:total},(_,i)=>`<i class="${i<index?'past':i===index?'current':''}"></i>`).join('')}</div>
 <h1 tabindex="-1">What does this mean?</h1>
 <div class="hanzi" lang="zh-Hans">${escapeText(q.stimulus)}</div>
 ${shown?`<article id="feedback" tabindex="-1">${pronunciation(q.stimulus,pinyin)}<p>${escapeText(feedbackText(q))}</p></article>
 <p>How did it feel before you saw the answer?</p>
 <div class="actions"><button class="primary" data-action="recall-yes">I remembered</button><button class="secondary" data-action="recall-again">Try again tomorrow</button></div>`:
 `<p>Say the meaning to yourself before you check. This won’t change your score.</p>
 <div class="actions"><button class="primary" data-action="recall-show">Show meaning</button></div>`}
 </main>`;
}
