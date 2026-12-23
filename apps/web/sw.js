/* Versioned offline shell. Leave open lessons intact until the next navigation. */
const CACHE='pin-local-draft-3-shell-learning-v14-exchange-7';
const files=['./mandarin/asr.js','./','./index.html','./style.css','./art/lakeside.webp','./art/cafe.svg','./art/lunch.svg','./art/friends.svg','./art/taxi.webp','./art/market.webp','./art/class.webp','./art/parcel.webp','./art/calendar.webp','./art/hotel.webp','./art/phone.webp','./art/kitchen.webp','./art/music.webp','./art/shop.webp','./art/office.webp','./art/park.webp','./art/gym.webp','./art/train.webp','./art/study.webp','./art/cat.webp','./art/cinema.webp','./art/city.webp','./art/travel.webp','./fonts/Inter_400Regular.ttf','./fonts/Inter_700Bold.ttf','./manifest.webmanifest','./icon.svg','./art/touch.png','../../build/apps/web/main.js','../../build/apps/web/reconstruct.js','../../build/packages/learning-engine/reconstruct.js','../../build/packages/learning-engine/stroke-guide.js','../../build/packages/learning-engine/stroke-data.js','./stroke-data/ARPHICPL.TXT','./stroke-data/NOTICE.txt','./stroke-data/他.json','./stroke-data/她.json','./stroke-data/书.json','./stroke-data/听.json','./stroke-data/到.json','../../build/packages/learning-engine/content.js','../../build/packages/learning-engine/identity.js','../../build/packages/learning-engine/index.js','../../build/packages/learning-engine/session.js','../../build/packages/learning-engine/scheduler.js','../../build/packages/learning-engine/fsrs.js','../../build/packages/learning-engine/probes.js','../../build/packages/learning-engine/preferences.js','../../build/packages/local-storage/index.js','../../build/packages/local-storage/backup.js'];
const urls=new Set(files.map(x=>new URL(x,self.location.href).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('pin-local-draft-3-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
})()));
// Retain only previously requested, immutable reviewed audio. A range
// request gets a fresh network response unless the complete file is cached.
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!/^\/apps\/web\/voices\/[0-9a-f]{64}\.mp3$/.test(url.pathname)||url.search)return;
 event.respondWith((async()=>{
  const cache=await caches.open('pin-heard-v1');
  const cached=await cache.match(url.href);
  if(cached)return cached;
  const response=await fetch(new Request(url.href,{credentials:'same-origin'}));
  if(response.status===200){
   try{
    await cache.put(url.href,response.clone());
    const list=await cache.keys();
    for(const old of list.slice(0,Math.max(0,list.length-48)))await cache.delete(old);
   }catch{/* Playback still works when offline storage is full. */}
  }
  return response;
 })());
});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||!urls.has(event.request.url))return;event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request).then(hit=>hit||fetch(event.request))));});
