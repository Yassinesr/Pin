import {readFileSync as read,writeFileSync as write,copyFileSync} from 'node:fs';
import {pinyin} from 'pinyin-pro';
import {adaptiveCompleteRelease as r} from '../build/packages/learning-engine/adaptive-complete-release.js';
// Run after building, with the directory of hanzi-writer-data@2.0.1.
const dir=process.argv[2],base='packages/learning-engine/',data={},rows=[];
const chars=new Set((JSON.stringify(r)+read(base+"speaking.ts","utf8")+read('apps/web/onboarding.ts','utf8')).match(/\p{Script=Han}/gu));
for(const c of chars){
 const file=dir+'/'+c+'.json';
 const {strokes,medians}=JSON.parse(read(file));
 if(strokes.length>24||!strokes.length||medians.length!==strokes.length)throw Error(c);
 data[c]={strokes,medians};
 copyFileSync(file,'apps/web/stroke-data/'+c+'.json');
 if('他她书听到'.includes(c))continue;
 const word=Object.values({...r.vocabulary,...r.introductions}).filter(x=>x.hanzi.includes(c)).sort((a,b)=>a.hanzi.length-b.hanzi.length)[0];
 const q=r.items.find(x=>x.bank==='practice'&&x.kind==='sentence'&&x.stimulus.includes(c));
 const context=word?.example?.includes(c)?word.example:q?.stimulus??word?.hanzi??c;
 rows.push({id:'hz-'+c.codePointAt(0),hanzi:c,pinyin:pinyin(context,{type:'array'})[context.indexOf(c)]??pinyin(c),meaning:word?(word.hanzi===c?'':word.hanzi+' · ')+word.meaning:'In context',context,translation:context===word?.example?word.translation:q?.options[q.answer]??word?.meaning??''});
}
const file=base+'stroke-data.ts';
write(file,read(file,'utf8').split('>>=')[0]+'>>='+JSON.stringify(data)+';\n');
write(base+'trace-catalog.ts','export const traceCatalog='+JSON.stringify(rows,null,1)+';\n');
console.log(chars.size);
