import {escapeText as esc} from './onboarding.js';

// Keep the learner's words visible. Align gaps so omitting one tile doesn't
// turn every following word into a mistake. Only used after grading.
export function orderFeedback(words:readonly string[],orders:readonly (readonly string[])[],reading?:(s:string)=>string){
 function compare(goal:readonly string[]){
  const n=words.length,m=goal.length;
  const cost=Array.from({length:n+1},()=>Array<number>(m+1).fill(0));
  for(let i=n;i>=0;i--)for(let j=m;j>=0;j--){
   cost[i][j]=i===n?m-j:j===m?n-i:words[i]===goal[j]?cost[i+1][j+1]:
    1+Math.min(cost[i+1][j+1],cost[i+1][j],cost[i][j+1]);
  }
  const parts:string[]=[];
  let i=0,j=0,errors=0;
  while(i<n||j<m){
   const same=i<n&&j<m&&words[i]===goal[j];
   const pair=i<n&&j<m&&(same||n===m||cost[i][j]===1+cost[i+1][j+1]);
   const missing=!pair&&(i===n||(j<m&&cost[i][j]===1+cost[i][j+1]));
   if(!same)errors++;
   const label=same?'Correct':missing?'Missing word':!pair?'Extra word':'Check this word';
   const word=missing?'＿':words[i++];
   parts.push('<span class="order-'+(same?'ok':'fix')+'"><span class="visually-hidden">'+label+' </span><span lang="zh-Hans">'+esc(word)+'</span></span>');
   if(pair||missing)j++;
  }
  return {goal,parts,errors};
 }
 const best=orders.map(compare).sort((a,b)=>a.errors-b.errors)[0];
 return '<div class="order-review"><strong>Your sentence</strong><div class="order-line">'+best.parts.join('')+
  '</div><strong>Example order</strong><div class="order-line">'+best.goal.map(w=>'<span lang="zh-Hans">'+esc(w)+'</span>').join('')+'</div>'+(reading?.(best.goal.join(''))??'')+'</div>';
}
