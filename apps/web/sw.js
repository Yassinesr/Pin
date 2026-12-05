/* Local development shell only. No private data, external services or draft audio cached. */
const CACHE='pin-local-draft-3-shell-fsrs-v1';
const files=['./','./index.html','./style.css','./manifest.webmanifest','./icon.svg','../../build/apps/web/main.js','../../build/packages/learning-engine/content.js','../../build/packages/learning-engine/identity.js','../../build/packages/learning-engine/index.js','../../build/packages/learning-engine/session.js','../../build/packages/learning-engine/scheduler.js','../../build/packages/learning-engine/fsrs.js','../../build/packages/learning-engine/probes.js','../../build/packages/learning-engine/preferences.js','../../build/packages/local-storage/index.js','../../build/packages/local-storage/backup.js'];
const urls=new Set(files.map(x=>new URL(x,self.location.href).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...urls]))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pin-local-draft-3-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||!urls.has(event.request.url))return;event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request).then(hit=>hit||fetch(event.request))));});
