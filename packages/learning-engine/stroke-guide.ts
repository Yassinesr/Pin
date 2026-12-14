/** Guided practice only: experimental path tolerances, not objective handwriting grading. */
import type {Point} from './reconstruct.js';
export type StrokeCue='order'|'direction'|'start'|'length'|'shape'|'manual';
function distance(a:Point,b:Point){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
function lengthOf(points:readonly Point[]){return points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0);}
export function pathPoints(path:string):Point[]{
 const tokens=path.match(/[MLQ]|-?\d+(?:\.\d+)?/g)??[],points:Point[]=[];let i=0;
 while(i<tokens.length){const cmd=tokens[i++];if(cmd==="M"||cmd==="L"){points.push([Number(tokens[i++]),Number(tokens[i++])]);}else if(cmd==="Q"&&points.length){const a=points.at(-1)!,c=[Number(tokens[i++]),Number(tokens[i++])],z=[Number(tokens[i++]),Number(tokens[i++])];for(let k=1;k<=16;k++){const t=k/16,u=1-t;points.push([u*u*a[0]+2*u*t*c[0]+t*t*z[0],u*u*a[1]+2*u*t*c[1]+t*t*z[1]]);}}else throw Error("Unsupported stroke path");}
 if(points.length<2||points.some(p=>p.some(x=>!Number.isFinite(x)||x<0||x>100)))throw Error("Invalid guide geometry");return points;
}
function resample(points:readonly Point[],count=24):Point[]{
 const total=lengthOf(points);if(!total)return Array.from({length:count},()=>points[0]);
 const out=[points[0]];let segment=1,passed=0;
 for(let k=1;k<count-1;k++){const target=total*k/(count-1);while(segment<points.length-1&&passed+distance(points[segment-1],points[segment])<target){passed+=distance(points[segment-1],points[segment]);segment++;}const a=points[segment-1],b=points[segment],l=distance(a,b),t=l?Math.max(0,Math.min(1,(target-passed)/l)):0;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}out.push(points.at(-1)!);return out;
}
function compareStroke(ink:readonly Point[],ref:readonly Point[],guided:boolean){
 const a=resample(ink),b=resample(ref),targetLength=lengthOf(b),inkLength=lengthOf(a),ratio=inkLength/targetLength;
 const start=distance(a[0],b[0]),end=distance(a.at(-1)!,b.at(-1)!),limit=Math.min(12,Math.max(5.5,targetLength*.22+2));
 const mean=a.reduce((n,p,i)=>n+distance(p,b[i]),0)/a.length;
 const ax=a.at(-1)![0]-a[0][0],ay=a.at(-1)![1]-a[0][1],bx=b.at(-1)![0]-b[0][0],by=b.at(-1)![1]-b[0][1];
 const directed=ax*bx+ay*by>0;
 const original=directed&&ratio>=.45&&ratio<=2.4&&start<=limit&&end<=limit&&mean<=Math.min(9,Math.max(5,targetLength*.17+2));
 if(!guided)return {ok:original,start,end,limit,ratio,mean};
 // Fingers obscure the guide. Remove a bounded translation on the 100-unit
 // pad, without rotating the stroke or stretching a partial swipe to fit.
 const dx=a.reduce((sum,p,i)=>sum+p[0]-b[i][0],0)/a.length;
 const dy=a.reduce((sum,p,i)=>sum+p[1]-b[i][1],0)/a.length;
 const residual=a.map((p,i)=>Math.hypot(p[0]-b[i][0]-dx,p[1]-b[i][1]-dy));
 const shape=residual.reduce((sum,d)=>sum+d,0)/a.length;
 const tolerance=Math.min(6,1.6+targetLength*.075);
 const nearby=Math.hypot(dx,dy)<=Math.min(16,10+targetLength*.14);
 const aligned=ax*bx+ay*by>.65*Math.hypot(ax,ay)*Math.hypot(bx,by);
 const flexible=nearby&&aligned&&ratio>=.62&&ratio<=1.65&&shape<=tolerance&&Math.max(...residual)<=tolerance*2.6;
 return {ok:original||flexible,start,end,limit,ratio,mean};
}
export function strokeCue(ink:readonly Point[],paths:readonly string[],index:number,mode:'trace'|'recall'='trace'):StrokeCue|'accepted'{
 const guided=mode==='trace',ref=pathPoints(paths[index]),score=compareStroke(ink,ref,guided);
 if(score.ok){
  // An unmistakable match for a different bar in e.g. 三 still counts as out of order.
  if(guided&&score.mean>3&&paths.some((p,i)=>{
   if(i===index)return false;
   const other=compareStroke(ink,pathPoints(p),false);
   return other.ok&&other.mean<3&&other.mean<score.mean*.4;
  }))return "order";
  return "accepted";
 }
 if(compareStroke([...ink].reverse(),ref,guided).ok)return "direction";
 if(paths.slice(index+1).some(p=>compareStroke(ink,pathPoints(p),guided).ok))return "order";
 if(score.start>score.limit)return "start";
 if(score.ratio<.45||score.end>score.limit)return "length";
 return "shape";
}
export const cueText:Record<StrokeCue,string>={order:'Try the highlighted stroke first. The later strokes will follow.',direction:'Start at the dot and follow the direction of this stroke.',start:'Begin at the highlighted dot.',length:'Follow the highlighted stroke all the way to its end.',shape:'Follow the highlighted path. A rough shape is enough.',manual:'Watch the highlighted stroke, then start at the dot.'};

/** Bounded capture preserves start and latest point instead of truncating a slow stroke. */
export function appendInk(points:readonly Point[],p:Point,max:number):readonly Point[]{
 if(!Number.isInteger(max)||max<4)throw Error('Invalid capture bound');
 if(points.length===0)return [p];
 const last=points.at(-1)!;
 if(last[0]===p[0]&&last[1]===p[1])return points;
 const compact=points.length>=max?points.filter((_,i)=>i===0||i===points.length-1||i%2===0):points;
 return [...compact,p];
}
