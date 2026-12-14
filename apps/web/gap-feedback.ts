import {pinyin} from 'pinyin-pro';
import {escapeText as esc} from './onboarding.js';

// Resolve readings in sentence context, including polyphones like 行 in 银行.
export function gapFeedback(prompt:string,answer:string,enabled:boolean){
 const [before,after]=prompt.split('＿＿');
 if(after===undefined||!answer)return '';
 const text=before+answer+after;
 const readings=enabled?pinyin(text,{type:'array',segmentit:2,nonZh:'spaced'}):[];
 let index=0;
 function render(part:string){
  return Array.from(part,char=>{
   const reading=readings[index++];
   if(!reading||! /\p{Script=Han}/u.test(char))return esc(char);
   return '<span class="gap-char" tabindex="0" aria-label="'+esc(char+' '+reading)+'" data-reading="'+esc(reading)+'">'+esc(char)+'</span>';
  }).join('');
 }
 return '<div class="gap-line" lang="zh-Hans">'+render(before)+'<mark>'+render(answer)+'</mark>'+render(after)+'</div>';
}
