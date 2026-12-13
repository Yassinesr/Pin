import {readFileSync,writeFileSync} from 'node:fs';
const lines=[...new Set([...readFileSync('packages/learning-engine/dialogue.ts','utf8').matchAll(/'([^'\n]+？)'/gu)].map(m=>m[1]).filter(s=>/^[\p{Script=Han}，。？]+$/u.test(s)))];
writeFileSync('resources/course/follow.json',JSON.stringify(lines));
console.log(lines.length);
