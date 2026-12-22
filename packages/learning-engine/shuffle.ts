// Seeded Fisher–Yates. Adjacent numeric labels sorted by FNV alone were highly correlated.
export function shuffled<T>(values:readonly T[],seed:string):T[]{
 let h=2166136261;
 for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);
 const result=[...values];
 for(let i=result.length-1;i>0;i--){
  h=(h+0x6d2b79f5)|0;
  let x=Math.imul(h^(h>>>15),h|1);
  x^=x+Math.imul(x^(x>>>7),x|61);
  const j=Math.floor(((x^(x>>>14))>>>0)*(i+1)/4294967296);
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}
