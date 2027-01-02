'use strict';
// Migration from the earlier V17.1 cache: elunea-v17-1-progressive-disclosure\n// Previous cache namespace retained for compatibility checks: elunea-v26-multimodal-creation-studio.
// Previous cache namespace retained for V27 compatibility checks: elunea-v27-natural-voice-ai-tts.
// Previous cache namespace retained for V29 migration.
// Previous cache namespace retained for V31 compatibility checks: elunea-v31-expanded-arduino-board-support.
// Previous cache namespace retained for V70 compatibility checks: elunea-v70-onboarding-seo-multi-ai.
// Previous cache namespace retained for V71 compatibility checks: elunea-v71-simple-guided-assistant.
// Previous cache namespace retained for compatibility history: elunea-v72-guided-multi-ai-files.
// Previous cache namespace retained for V78 compatibility: elunea-v78-auto-sync-ai-provider-status.
// Previous cache namespace retained for V79 compatibility: elunea-v79-simpler-guided-mode.
// Previous cache namespace retained for V80 compatibility: elunea-v80-first-visit-trust.
// Previous cache namespace retained for V81 compatibility: elunea-v81-public-copy-audit.
// Previous cache namespace retained for V82 compatibility: elunea-v82-first-visit-consistency.
// Previous cache namespace retained for V83 compatibility: elunea-v83-chat-routing-clarity.
// Previous cache namespace retained for V84 compatibility: elunea-v84-chat-prompt-refinement.
// Previous cache namespace retained for V85 compatibility: elunea-v85-chat-prompt-integrity.
// V84 adds transparent AI prompt refinement before chat and collective requests.
// V85 rejects refinements that would drop protected links, code, identifiers, quotes or numeric constraints.
// V86 checks repeated values, units, UUIDs, email addresses and exact paths before accepting a rewrite.
// V72 cache includes the collective-chat guidance, extended file readers and V72 client logic.
// Previous cache namespace retained for V75 compatibility: elunea-v75-guided-arduino-vision-upload.
// V87 opens the history-backed chat first and makes sign-in and preview states explicit.
// Previous V86 cache namespace retained: elunea-v86-chat-prompt-fidelity-plus
// Previous V86 app asset retained: './elunea-v14.js?v=86.0'
// Previous V73 voice asset retained: './elunea-v73-voice-first.js?v=73.0'
// V88 adds independent answer review, explicit uncertainty notices and free-quota-aware collective modes.
// V89 applies mandatory independent review gates to all AI-facing workflows.
// Previous cache namespace retained: elunea-v90-zero-cost-ai-router.
// V91 remains available as a migration marker: elunea-v91-collective-creation-workshop.
// V95 approved-home baseline marker retained: elunea-v95-elunea-approved-home.
const CACHE='elunea-v98-watch-music';
const CORE=['./','./index.html','./elunea-v9.css','./elunea-v14.css','./elunea-v15.css','./elunea-v18.css','./elunea-v19.css','./elunea-v20.css','./elunea-v22.css','./elunea-v23.css','./elunea-v24.css','./elunea-v25.css','./elunea-v26.css','./elunea-v27-arduino.css','./elunea-prompt-refinement-guard.js?v=86.0','./elunea-v14.js?v=90.0','./elunea-v14-serial.js','./elunea-v14-voice-camera.js','./elunea-v14-research.js?v=89.0','./elunea-v14-scad-sim.js','./elunea-v14-bindings.js','./elunea-v15.js','./elunea-v18.js?v=18.3','./elunea-v19.js?v=19.4','./elunea-v20.js?v=20.0','./elunea-v22.js?v=72.0','./elunea-v23.js?v=23.0','./elunea-v24.js?v=24.0','./elunea-v25.js?v=25.0','./elunea-v26.js?v=26.0','./elunea-v27-arduino.js?v=28.0','./elunea-v29-arduino-enhancements.js?v=29.0','./elunea-v32-arduino-ide.js?v=32.2','./elunea-v33-live-control.js?v=33.0','./elunea-v34-universal-extensions.js?v=34.5','./elunea-v35-simple-onboarding.js?v=70.0','./elunea-v37-easy-arduino.js?v=37.0','./elunea-v38-free-ai-radar.js?v=38.0','./elunea-v39-first-visit-guide.js?v=39.0','./elunea-v40-ai-install-wizard.js?v=40.0','./elunea-v41-puter-provider.js?v=90.0','./elunea-v42-performance.js?v=42.0','./elunea-v44-model-catalog.js?v=44.1','./elunea-v45-agent-orchestrator.js?v=89.0','./elunea-v46-polish.css','./elunea-v47-accessibility.css','./elunea-v50-chat-workspace.css','./elunea-v87-chat-first.css','./elunea-v50-chat-workspace.js?v=69.1','./elunea-v59-free-only.js?v=59.0','./elunea-v71-guided-mode.js?v=89.0','./elunea-v72-guided-chat.js?v=90.0','./elunea-v73-voice-first.js?v=87.0','./elunea-v74-chat-performance.js?v=84.0','./elunea-v75-arduino-conversation.js?v=89.0','./elunea-v78-auto-sync-ai-provider-status.js?v=90.0','./elunea-v79-simple-mode.js?v=79.0','./elunea-v80-first-visit-trust.js?v=90.0','./elunea-v91-creation-lab.js?v=93.0','./elunea-v91-creation-lab.css?v=93.0','./elunea-v94-ui.css?v=94.0','./elunea-v94-ui.js?v=94.0','./elunea-v95-ui.css?v=95.0','./elunea-v96-agent-control.css?v=96.0','./elunea-v95-ui.js?v=95.0','./elunea-v96-agent-control.js?v=96.0','./elunea-v97-three-screen.css?v=97.0','./elunea-v97-three-screen.js?v=97.0','./elunea-v98-watch-music.css?v=98.0','./elunea-v98-watch-music.js?v=98.0','./aide.html','./amazfit.html','./assistant-ia-gratuit.html','./donnees.html','./robots.txt','./sitemap.xml','./firmware/universal_robot/universal_robot.ino','./manifest.webmanifest','./favicon.ico','./favicon-32.png','./apple-touch-icon.png','./elunea-icon-192.png','./elunea-icon-512.png','./elunea-mark.svg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);await Promise.allSettled(CORE.map(asset=>cache.add(asset)));await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('elunea-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;e.respondWith((async()=>{try{const n=await fetch(r,{cache:'no-store'});if(n.ok){const c=await caches.open(CACHE);await c.put(r,n.clone());}return n;}catch{return await caches.match(r)||(r.mode==='navigate'?await caches.match('./index.html'):Response.error());}})());});
