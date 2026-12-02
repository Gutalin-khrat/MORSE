const CACHE='morse-02fe0159f6101f5d';
const FILES=["./app.js","./assets/apple-touch-icon.png","./assets/icon-192.png","./assets/icon-512.png","./assets/logo.svg","./assets/maskable-512.png","./assets/radar.svg","./audio.js","./core.js","./dashboard.js","./index.html","./manifest.webmanifest","./state.js","./studio.js","./style.css","./training.js","./ui.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('morse-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(e.request);if(hit)return hit;
  if(e.request.mode==='navigate')return (await c.match('./index.html'))||fetch(e.request);
  return fetch(e.request);
 }));
});