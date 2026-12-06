export function verify(s,b,graph,learner,needs,plan,contentDemand,defaults){
 let passed=0;const check=(x,m)=>{if(!x)throw Error(m);passed++};
 const g=graph(s,b),at="2026-12-05T12:00:00Z",zero=learner(g),p=plan(g,zero,{at});
 check(p.activities.some(a=>a.kind==="encounter"),"Zero knowledge");check(p.scoredItems===0&&p.activities.every(a=>!a.scored),"Draft no scoring");
 const e=(kind,id,i,extra={})=>({kind,id,eventId:kind+id+i,at:"2026-12-0"+i+"T12:00:00Z",family:"f"+i,mode:"practice",outcome:"correct",firstAttempt:true,hintLevel:0,...extra});
 const pair=(kind,id)=>[e(kind,id,1),e(kind,id,2)];
 const l=learner(g,[...pair("character-recognition","han:咖"),...pair("character-recognition","han:啡"),...pair("written-sense","want")]);
 check(l.known("character-recognition","han:咖")&&!l.known("written-sense","coffee"),"Characters not words");
 check(!l.known("spoken-sense","want")&&!l.known("written-sense","think"),"Separate modality and senses");
 check(learner(g,[e("written-sense","want",1,{mode:"check",completedEligibleSet:false})]).get("written-sense","want").correct===0,"Partial check excluded");
 check(learner(g,[e("written-sense","want",1,{hintLevel:1})]).get("written-sense","want").correct===0,"Hints excluded");
 check(learner(g,[e("character-reconstruction","han:咖",1)]).get("character-reconstruction","han:咖").correct===0,"Reconstruction not mastery");
 check(learner(g,[...pair("written-sense","want"),e("written-sense","want",3,{outcome:"not_sure"})]).get("written-sense","want").uncertain===1,"Uncertainty");
 check(!learner(g,[e("written-sense","want",1),e("written-sense","want",2,{family:"f1"})]).known("written-sense","want"),"Independent families");
 const full=learner(g,[...g.chars.flatMap(c=>pair("character-recognition",c.id)),...[...g.senses.keys()].flatMap(id=>pair("written-sense",id))]);
 check(plan(g,full,{at}).reason==="grammar","Grammar challenge with familiar words");
 check(needs(g.contexts[0],zero,"spoken").characters.length===0,"No written prerequisite for audio");
 check(plan(g,zero,{at,policy:{...defaults,senses:0,characters:0,grammar:0}}).demand.some(x=>x.kind==="reachable-context"),"No forced content");
 check(plan(g,zero,{at,due:[{kind:"spoken-sense",id:"want",dueAt:at}]}).demand.some(x=>x.kind==="audio"&&x.target==="want"),"Missing audio gate");
 check(contentDemand(g).some(x=>x.groups===0),"Missing target");
 check(JSON.stringify(p)===JSON.stringify(plan(g,zero,{at})),"Deterministic");
 return {passed,characters:g.chars.length,senses:g.senses.size,grammar:g.grammar.size,contexts:g.contexts.length,dialogues:g.dialogues.length,beginner:p.activities.map(x=>x.kind)};
}
