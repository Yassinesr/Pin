/** Constrained dictation normalization. Only explicitly reviewed answer variants are accepted.
 * Input uses one syllable per whitespace/apostrophe/hyphen-separated token; tone 5/0 or
 * an unmarked syllable means neutral tone. No inferred sandhi, spelling correction or speech grading. */
export function normalizePinyin(input:string):string|null{
 const s=input.trim().toLowerCase().replace(/u:/g,'ü').replace(/v/g,'ü').replace(/[’']/g,' ').replace(/-/g,' ');
 if(!s)return null;
 const tones:Record<string,number>={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
 const result:string[]=[];
 for(const token of s.split(/\s+/u)){
  const numeric=token.match(/[0-5]$/)?.[0];const chars=(numeric?token.slice(0,-1):token).normalize('NFD');let letters='',marked=0;
  for(const c of chars){if(tones[c]){if(marked||!/[aeiouü]$/u.test(letters))return null;marked=tones[c];}else if(c==='\u0308'){if(!letters.endsWith('u'))return null;letters=letters.slice(0,-1)+'ü';}else if(/^[a-z]$/u.test(c))letters+=c;else return null;}
  if(!letters||!/[aeiouü]/u.test(letters)||numeric!==undefined&&marked)return null;
  const tone=numeric===undefined?(marked||5):(Number(numeric)||5);result.push(letters+tone);
 }
 return result.join(' ');
}
export function matchesReviewedPinyin(input:string,accepted:readonly string[]):boolean{
 if(!accepted.length)throw Error('No reviewed dictation answers');
 const keys=accepted.map(normalizePinyin);if(keys.some(x=>x===null))throw Error('Invalid reviewed dictation answer');
 const key=normalizePinyin(input);return key!==null&&keys.includes(key);
}
