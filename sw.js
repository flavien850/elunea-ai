'use strict';
// Migration from the earlier V17.1 cache: elunea-v17-1-progressive-disclosure
const CACHE='elunea-v19-responsive-round-logo';
const FILES=['./','./index.html','./elunea-v14.css','./elunea-v14.js','./elunea-v14-serial.js','./elunea-v14-voice-camera.js','./elunea-v14-research.js','./elunea-v14-scad-sim.js','./elunea-v14-bindings.js','./elunea-v15.css','./elunea-v15.js','./elunea-v18.css','./elunea-v19.css','./elunea-v18.js?v=18.3','./elunea-v19.js?v=19.0','./manifest.webmanifest','./favicon.ico','./favicon-32.png','./apple-touch-icon.png','./elunea-icon-192.png','./elunea-icon-512.png','./elunea-mark.svg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES);await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('elunea-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;e.respondWith((async()=>{try{const n=await fetch(r,{cache:'no-store'});if(n.ok){const c=await caches.open(CACHE);await c.put(r,n.clone());}return n;}catch{return await caches.match(r)||(r.mode==='navigate'?await caches.match('./index.html'):Response.error());}})());});
