import {scenes} from './scene-library.js';

// Reuse one reading when an opening appears in a different scene or review.
// Only remove final punctuation. Internal punctuation can change the meaning.
const key=(text:string)=>text.normalize('NFKC').trim().replace(/[。!？?！.]+$/u,'');
const readings=new Map<string,string>();
for(const s of scenes){
 readings.set(key(s.prompt),s.reading);
 readings.set(key(s.reply),s.sound);
}

// Draft spoken forms. Do not join every 儿 to its preceding syllable
// (compare 女儿 and 这儿). Keep additions scoped to authored phrases.
for(const [text,reading] of Object.entries({
 '哪儿':'nǎr', '这儿':'zhèr', '那儿':'nàr',
 '在这儿喝还是带走':'Zài zhèr hē háishi dàizǒu?',
 '在这儿喝':'Zài zhèr hē.',
 '您想坐哪儿，里面还是外面':'Nín xiǎng zuò nǎr, lǐmian háishi wàimian?',
 '还要点儿什么':'Hái yào diǎnr shénme?',
 '那我们在哪儿见':'Nà wǒmen zài nǎr jiàn?',
 '在哪儿碰头':'Zài nǎr pèngtóu?',
 '咱们在哪儿碰面':'Zánmen zài nǎr pèngmiàn?',
 '你一般去哪儿听':'Nǐ yìbān qù nǎr tīng?',
 '平时你去哪儿听现场':'Píngshí nǐ qù nǎr tīng xiànchǎng?',
 '你在哪儿上学':'Nǐ zài nǎr shàngxué?',
 '你一般去哪儿游泳':'Nǐ yìbān qù nǎr yóuyǒng?',
 '你平时在哪儿游泳':'Nǐ píngshí zài nǎr yóuyǒng?',
 '在哪儿等你':'Zài nǎr děng nǐ?',
 '可以，签在哪儿':'Kěyǐ, qiān zài nǎr?',
 '我们在哪儿碰头':'Wǒmen zài nǎr pèngtóu?',
 '可以，就停那儿':'Kěyǐ, jiù tíng nàr.',
 '坐这儿可以吗':'Zuò zhèr kěyǐ ma?',
 '在这儿坐会儿行吗':'Zài zhèr zuò huìr xíng ma?',
 '那放在哪儿合适':'Nà fàng zài nǎr héshì?',
 '那您希望我放在哪儿':'Nà nín xīwàng wǒ fàng zài nǎr?',
 '为什么选那儿':'Wèishénme xuǎn nàr?',
 '你要去哪儿':'Nǐ yào qù nǎr?',
 '刚才说到哪儿了':'Gāngcái shuō dào nǎr le?',
 '可以，日期在这儿':'Kěyǐ, rìqī zài zhèr.',
 '订不到票的话去哪儿':'Dìng bu dào piào de huà qù nǎr?'
}))readings.set(key(text),reading);

export const sceneReading=(text:string)=>readings.get(key(text));
