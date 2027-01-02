const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = path => fs.readFileSync(path, 'utf8');
const html = read('index.html');
const ui = read('elunea-v94-redesign.js');
const css = read('elunea-v94-redesign.css');
const app = read('elunea-v14.js');
const voice = read('elunea-v14-voice-camera.js');
const gateway = read('supabase/functions/ai-gateway-v13/index.ts');
const worker = read('sw.js');

test('V94 exposes a search-first home and only discreet Atelier/Settings destinations', () => {
  assert.ok(ui.includes("atelier.dataset.view='devices'"), 'missing Atelier destination');
  assert.ok(ui.includes("settings.dataset.view='settings'"), 'missing Settings destination');
  assert.ok(html.includes('id="screen-chat"'));
  assert.ok(html.includes('id="screen-devices"'));
  assert.ok(html.includes('id="screen-settings"'));
  assert.ok(ui.includes("go('chat')"), 'chat must be the landing workspace');
  assert.ok(ui.includes("brand.setAttribute('aria-label', 'Elunea — accueil')"));
});

test('V94 keeps speech dictation in the existing chat composer', () => {
  assert.ok(ui.includes("checkbox.id='chatDeepAnalysis'"));
  assert.ok(ui.includes("voice.textContent='Parler'"));
  assert.ok(ui.includes("input.placeholder='Pose une question ou écris ce que tu recherches…'"));
  assert.ok(voice.includes("input.dispatchEvent(new Event('input',{bubbles:true}))"), 'dictation must update the visible composer');
});

test('V94 matches the minimal search page and treats tabs as capability-aware hints', () => {
  for (const item of ['Tous','Vidéos','Images','Actualités','Fichiers','Plus']) assert.ok(ui.includes("label:'" + item + "'") || ui.includes("textContent='" + item + "'") || ui.includes("label:'" + item + "'"));
  assert.ok(ui.includes("modeLabel.textContent='Mode IA'"));
  assert.ok(ui.includes("hero.className='e94-search-hero'"));
  assert.ok(ui.includes("composerWrap.classList.add('e94-search-composer')"));
  assert.ok(app.includes("const searchModeSystem=({"));
  assert.ok(app.includes("Ne fabrique aucun titre, lien ou contenu vidéo"));
  assert.ok(app.includes("Ne présente pas une information non vérifiée comme une actualité en temps réel"));
  assert.ok(css.includes('.e94-search-hero'));
  assert.ok(css.includes('.e94-search-tabs'));
  assert.ok(css.includes('.elunea-redesign .sidebar{display:none!important}'));
});
test('V94 separates normal multi-AI work from deeper analysis', () => {
  assert.ok(app.includes("const deepAnalysis=$('chatDeepAnalysis')?.checked===true"));
  assert.ok(app.includes("deepAnalysis,searchMode:window.EluneaV94SearchMode||'all',system:"));
  assert.ok(app.includes("payload.deepAnalysis === true ? GATEWAY_TIMEOUT_MS : 118000"));
  assert.ok(gateway.includes("const perspectiveLimit=deepAnalysis?8:3"));
  assert.ok(gateway.includes("targets=allTargets.slice(0,perspectiveLimit)"));
  assert.ok(gateway.includes("ids.slice(0,perspectiveLimit)"));
  assert.ok(gateway.includes('analysisDepth:deepAnalysis?"deep":"fast"'));
});

test('V94 guides both digital and hardware projects through one question at a time', () => {
  assert.ok(ui.includes("const panel = document.querySelector('#v75ArduinoConversation .v75-camera-panel')"));
  assert.ok(ui.includes("details.id = 'e94CameraDisclosure'"));
  assert.ok(ui.includes("recognition.start()"));
  const workshop = read('elunea-v75-arduino-conversation.js');
  assert.ok(workshop.includes('Tu conduis un entretien de conception. Pose UNE SEULE question à la fois'));
  assert.ok(workshop.includes("projectType doit être exactement un de ces identifiants"));
  assert.ok(workshop.includes("Crée un livrable principal complet adapté au type de projet"));
  assert.ok(workshop.includes("if(!isHardwarePlan(state.plan))"));
  assert.ok(workshop.includes("if(data.readyForCode&&isHardwarePlan(data))applyPlan(data)"));
  assert.ok(workshop.includes("const stream=await navigator.mediaDevices.getUserMedia"));
  assert.ok(workshop.includes('J’autorise l’envoi automatique d’une image'));
  assert.ok(workshop.includes("if(state.genericDeliverable){if(actions)actions.hidden=true;return;}"));
});

test('V94 offers session preferences and hardware safety guidance', () => {
  for (const item of ['appearance','session','hardware','e94Theme','e94Accent','e94Text','e94Motion','e94DeepDefault']) assert.ok(ui.includes(item));
  assert.ok(ui.includes('Une action physique doit correspondre à une commande explicitement validée'));
  assert.ok(ui.includes('boucle PID doit tourner localement'));
  assert.ok(ui.includes("const legacyHardware = $('v45HardwareDetails')"));
  assert.ok(css.includes('#screen-settings #v45HardwareDetails'));
});

test('V94 stylesheet and offline cache are linked', () => {
  assert.ok(html.includes('elunea-v94-redesign.css?v=95.0'));
  assert.ok(html.includes('elunea-v94-redesign.js?v=95.0'));
  assert.ok(html.includes('elunea-v14.js?v=95.0'));
  assert.ok(html.includes('elunea-v14-voice-camera.js?v=94.0'));
  assert.ok(html.includes('elunea-v75-arduino-conversation.js?v=94.0'));
  assert.ok(worker.includes('elunea-v95-search-connected'));
  assert.ok(worker.includes('./elunea-v14.js?v=95.0'));
  assert.ok(worker.includes('./elunea-v14-voice-camera.js?v=94.0'));
  assert.ok(worker.includes('./elunea-v75-arduino-conversation.js?v=94.0'));
  assert.ok(worker.includes('./elunea-v94-redesign.css?v=95.0'));
  assert.ok(worker.includes('./elunea-v94-redesign.js?v=95.0'));
  assert.ok(css.includes('.elunea-v94-splash'));
  assert.ok(css.includes('@media(max-width:700px)'));
});

test('V95 search tabs retrieve real images and render verified web-source references', () => {
  assert.ok(ui.includes("https://api.openverse.org/v1/images/"));
  assert.ok(ui.includes("https://commons.wikimedia.org/w/api.php"));
  assert.ok(ui.includes("submitImageSearch"));
  assert.ok(ui.includes("Aucun fournisseur de recherche vidéo"));
  assert.ok(app.includes("Sources consultées"));
  assert.ok(app.includes("webSources:(result.webResearch?.sources||[])"));
  assert.ok(app.includes("searchMode:window.EluneaV94SearchMode||'all'"));
  assert.ok(gateway.includes('searchWebSources(userId,messages,body.searchMode==="news")'));
  assert.ok(gateway.includes("forceNews=false"));
  assert.ok(css.includes(".e94-image-results"));
  assert.ok(css.includes(".e94-web-sources"));
});
