// Cache ONLY the static entry page and its icon/manifest assets.
// Do not intercept or store scanner requests, Google Apps Script requests,
// session credentials, attendance information, face data or GPS data.
'use strict';
const CACHE='bg-attendance-launcher-v1';
const CACHE_PREFIX='bg-attendance-launcher-';
const SCOPE=new URL(self.registration.scope);
const FILES=['index.html','manifest.json','logo.png','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
const URLS=new Set(FILES.map(file=>new URL(file,SCOPE).href));
const START=new URL('index.html',SCOPE).href;
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...URLS])).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(url.origin!==SCOPE.origin)return;
 const isRoot=url.pathname===SCOPE.pathname&&event.request.mode==='navigate';
 const isKnown=URLS.has(url.href);
 if(!isRoot&&!isKnown)return;
 const key=isRoot?START:url.href;
 // Fetch first so updated launcher links and branding are used immediately;
 // fall back only to these public, static files when offline.
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(event.request);
   if(response.ok)await cache.put(key,response.clone());
   return response;
  }catch(error){
   const cached=await cache.match(key);
   if(cached)return cached;
   return new Response('กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อเปิดระบบ BG Garage',{status:503,headers:{'Content-Type':'text/plain; charset=UTF-8'}});
  }
 })());
});
