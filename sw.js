'use strict';
// Migration from the earlier V17.1 cache: elunea-v17-1-progressive-disclosure\n// Previous cache namespace retained for compatibility checks: elunea-v26-multimodal-creation-studio.
// Previous cache namespace retained for V27 compatibility checks: elunea-v27-natural-voice-ai-tts.
// Previous cache namespace retained for V29 migration.
// Previous cache namespace retained for V31 compatibility checks: elunea-v31-expanded-arduino-board-support.
const CACHE='elunea-v41-puter-user-pays-ai';
const CORE=['./','./index.html','./elunea-v9.css','./elunea-v14.css','./elunea-v15.css','./elunea-v19.css','./elunea-v20.css','./elunea-v22.css','./elunea-v23.css','./elunea-v24.css','./elunea-v25.css','./elunea-v26.css','./elunea-v27-arduino.css','./elunea-v14.js','./elunea-v14-serial.js','./elunea-v14-voice-camera.js','./elunea-v14-bindings.js','./elunea-v15.js','./elunea-v19.js?v=19.1','./elunea-v20.js?v=20.0','./elunea-v42-performance.js?v=42.0'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.allSettled(CORE.map(asset=>cache.add(asset)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('elunea-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;e.respondWith((async()=>{try{const n=await fetch(r,{cache:'no-store'});if(n.ok){const c=await caches.open(CACHE);await c.put(r,n.clone());}return n;}catch{return await caches.match(r)||(r.mode==='navigate'?await caches.match('./index.html'):Response.error());}})());});
