// Learning audit 2026-12-11 (C5): one unhinted correct answer can be a 25% guess on four options.
// "On your own" is shown only after unhinted correct answers on two separate local days (successive relearning;
// two independent guesses ≈ 6%). Display rule only: stored evidence and scheduling are unchanged.
import type {Event} from './session.js';
import {localDate} from './preferences.js';
export type Independence='independent'|'once'|'with-help'|'none';
export function independence(events:readonly Event[]):{status:Independence;days:number;assisted:number}{
 const own=events.filter(e=>(e.mode==='practice'||e.mode==='check')&&e.firstAttempt&&e.outcome==='correct');
 const days=new Set(own.filter(e=>!e.hintLevel).map(e=>localDate(new Date(e.occurredAt)))).size,assisted=own.filter(e=>e.hintLevel>0).length;
 return {status:days>=2?'independent':days===1?'once':assisted?'with-help':'none',days,assisted};
}
export const independenceText:Record<Independence,string>={
 independent:'On your own, on separate days',
 once:'Once on your own. Another day will confirm it.',
 'with-help':'With help so far',
 none:'Not yet answered'
};
