/* Elunea V95 — approved ELUNEA home and navigation, persistent chat handoff */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const state={recognition:null,listening:false,stream:null,audioContext:null,analyser:null,meterFrame:0};

function setVoiceState(name,message){
 const orb=$('v95Orb');if(orb)orb.dataset.state=name;
 const status=$('v95VoiceStatus');if(status)status.textContent=message||({idle:'Prête à t’écouter',listening:'ELUNEA t’écoute…'}[name]||'');
 const mic=$('v95VoiceBtn');if(mic){mic.setAttribute('aria-pressed',String(name==='listening'));mic.textContent=name==='listening'?'■ Terminer':'🎙 Dicter';}
}
function buildHome(){
 const screen=$('screen-overview');if(!screen||$('v95Home')||$('v94Home'))return;
 screen.innerHTML=[
 '<section class="v95-home" id="v95Home" aria-labelledby="v95Greeting">',
 '<div class="v95-brand-hero"><div class="v95-orb" id="v95Orb" data-state="idle" aria-hidden="true">',
 '<span class="v95-orb-aura"></span><span class="v95-orbit v95-orbit-a"></span><span class="v95-orbit v95-orbit-b"></span><span class="v95-orbit v95-orbit-c"></span>',
 '<span class="v95-orb-core"><img src="./elunea-icon-192.png" alt=""></span></div><div class="v95-wordmark">ELUNEA</div>',
 '<div class="v95-tagline">Ton espace d’intelligence et de création</div></div>',
 '<div class="v95-welcome"><span class="v95-eyebrow">BIENVENUE</span><h1 id="v95Greeting">Bonjour, que souhaites-tu faire ?</h1>',
 '<p>Pose une question, partage un fichier ou dicte simplement ton message. ELUNEA t’accompagne dans tes idées et tes projets.</p></div>',
 '<div class="v95-composer" aria-label="Écrire un message à ELUNEA"><textarea id="v95HomeInput" rows="2" maxlength="16000" placeholder="Écris ton message à ELUNEA…" aria-label="Message à ELUNEA"></textarea>',
 '<div class="v95-file-summary" id="v95FileSummary" aria-live="polite"></div><div class="v95-composer-bottom"><div class="v95-composer-tools">',
 '<button class="v95-tool-btn" id="v95AttachBtn" type="button" aria-label="Joindre un fichier">＋ Joindre</button><button class="v95-tool-btn" id="v95VoiceBtn" type="button" aria-pressed="false">🎙 Dicter</button></div>',
 '<button class="v95-send-btn" id="v95SendBtn" type="button"><span>Envoyer</span><span aria-hidden="true">↑</span></button></div></div>',
 '<label class="v95-analysis-option" for="v95DeepAnalysis"><input id="v95DeepAnalysis" type="checkbox"><span class="v95-checkmark" aria-hidden="true"></span>',
 '<span><strong>Analyse approfondie</strong><small>Demander une analyse collective et une synthèse plus poussée.</small></span></label>',
 '<p class="v95-voice-status" id="v95VoiceStatus" role="status" aria-live="polite">Prête à t’écouter</p>',
 '<div class="v95-shortcuts" aria-label="Accès rapide">',
 '<button class="v95-shortcut" type="button" data-view="chat"><span class="v95-shortcut-icon" aria-hidden="true">✧</span><span class="v95-shortcut-copy"><strong>Discuter</strong><small>Retrouver tes échanges avec ELUNEA</small></span><span class="v95-shortcut-arrow" aria-hidden="true">→</span></button>',
 '<button class="v95-shortcut" type="button" data-view="studio"><span class="v95-shortcut-icon" aria-hidden="true">⌘</span><span class="v95-shortcut-copy"><strong>Programmer</strong><small>Écrire, tester et prévisualiser du code</small></span><span class="v95-shortcut-arrow" aria-hidden="true">→</span></button>',
 '</div></section>'
 ].join('');
 $('v95AttachBtn')?.addEventListener('click',()=>$('attachTextBtn')?.click());
 $('v95VoiceBtn')?.addEventListener('click',toggleVoice);
 $('v95SendBtn')?.addEventListener('click',sendHomeMessage);
 $('v95HomeInput')?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendHomeMessage();}});
 $('chatFileInput')?.addEventListener('change',updateFileSummary);
}
function updateFileSummary(){
 const target=$('v95FileSummary'),input=$('chatFileInput');if(!target||!input)return;
 target.textContent=Array.from(input.files||[]).map(file=>file.name).join(' · ');
}
function sendHomeMessage(){
 const home=$('v95HomeInput'),chat=$('chatInput'),send=$('sendMessage');if(!home||!chat||!send)return;
 const prompt=home.value.trim(),files=!!($('chatFileInput')?.files?.length||$('attachedFiles')?.children?.length);
 if(!prompt&&!files){home.focus();return;}
 if(state.listening)stopVoice();
 chat.value=prompt;chat.dispatchEvent(new Event('input',{bubbles:true}));
 const mode=$('chatMode');if(mode)mode.value=$('v95DeepAnalysis')?.checked?'analysis':'chat';
 window.showView?.('chat');send.click();home.value='';
 if($('v95DeepAnalysis'))$('v95DeepAnalysis').checked=false;updateFileSummary();
}
function mountHeader(){
 const header=document.querySelector('.topbar');if(!header||header.dataset.v95Mounted==='true')return;
 const history=$('sidebarToggle'),settings=$('topSettings'),title=$('pageTitle'),toolbar=$('sectionToolbar');
 header.replaceChildren();
 const brand=document.createElement('a');brand.className='v95-header-brand';brand.href='#screen-overview';brand.dataset.go='overview';
 brand.setAttribute('aria-label','Accueil ELUNEA');brand.innerHTML='<img src="./elunea-icon-192.png" alt=""><span>ELUNEA</span>';
 const nav=document.createElement('nav');nav.className='v95-nav';nav.setAttribute('aria-label','Navigation principale');
 const atelier=document.createElement('button');atelier.type='button';atelier.dataset.view='atelier';atelier.textContent='Atelier';nav.append(atelier);
 if(history){history.type='button';history.textContent='Historique';history.title='Ouvrir l’historique des conversations';history.setAttribute('aria-label','Ouvrir l’historique des conversations');history.classList.add('v95-history-button');nav.append(history);}
 if(settings){settings.type='button';settings.textContent='Paramètres';settings.dataset.view='settings';settings.title='Ouvrir les paramètres';settings.setAttribute('aria-label','Ouvrir les paramètres');settings.classList.add('v95-settings-button');nav.append(settings);}
 const hidden=document.createElement('div');hidden.hidden=true;if(title)hidden.append(title);if(toolbar)hidden.append(toolbar);
 header.append(brand,nav,hidden);header.dataset.v95Mounted='true';
}
function prepareProgrammer(){
 const screen=$('screen-studio');if(!screen)return;
 const title=screen.querySelector('.screen-intro h1'),desc=screen.querySelector('.screen-intro p');
 if(title)title.textContent='Programmer';
 if(desc)desc.textContent='Un espace de développement pour écrire, relire, prévisualiser et organiser tes fichiers de code.';
 screen.querySelectorAll('.studio-tab').forEach(tab=>tab.hidden=true);
 screen.querySelectorAll('.studio-pane').forEach(pane=>pane.classList.toggle('active',pane.id==='studio-files'));
 $('v94CodePanel')?.remove();
 const files=$('studio-files');if(!files||$('v95CodeAssistant'))return;
 const panel=document.createElement('section');panel.className='v95-code-assistant';panel.id='v95CodeAssistant';
 panel.innerHTML='<div class="v95-code-heading"><span aria-hidden="true">⌘</span><strong>Assistant de programmation ELUNEA</strong></div><p>Pose une question sur ton code. Le contenu de l’éditeur sera transmis à ta conversation de programmation.</p><div class="v95-code-row"><input id="v95CodeQuestion" type="text" maxlength="700" placeholder="Ex. Explique ce code et corrige les erreurs…"><button id="v95CodeAsk" type="button">Envoyer à ELUNEA →</button></div>';
 files.prepend(panel);
 const ask=()=>{
  const question=String($('v95CodeQuestion')?.value||'').trim()||'Analyse ce code, explique son fonctionnement et propose les améliorations utiles.';
  const code=String($('artifactEditor')?.value||'').slice(0,22000),type=$('artifactType')?.value||'txt';
  const ticks=String.fromCharCode(96).repeat(3);
  const prompt=question+(code?'\n\nContenu du fichier ('+type+') :\n'+ticks+type+'\n'+code+'\n'+ticks:'\n\nJe n’ai pas encore de code dans l’éditeur. Aide-moi à commencer.');
  const input=$('chatInput');if(!input||!$('sendMessage'))return;
  input.value=prompt;input.dispatchEvent(new Event('input',{bubbles:true}));window.showView?.('chat');$('sendMessage').click();
 };
 $('v95CodeAsk')?.addEventListener('click',ask);
 $('v95CodeQuestion')?.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();ask();}});
}
function stopMeter(){
 if(state.meterFrame)cancelAnimationFrame(state.meterFrame);state.meterFrame=0;state.analyser=null;
 if(state.stream){state.stream.getTracks().forEach(track=>track.stop());state.stream=null;}
 if(state.audioContext){state.audioContext.close().catch(()=>{});state.audioContext=null;}
 const orb=$('v95Orb');if(orb){orb.style.setProperty('--v95-level','.12');orb.style.setProperty('--v95-speed','1');}
}
function startMeter(){
 if(state.meterFrame)cancelAnimationFrame(state.meterFrame);state.meterFrame=0;
 if(state.audioContext){state.audioContext.close().catch(()=>{});state.audioContext=null;}state.analyser=null;
 if(!state.stream)return;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{
  state.audioContext=new AC();const source=state.audioContext.createMediaStreamSource(state.stream);
  state.analyser=state.audioContext.createAnalyser();state.analyser.fftSize=512;state.analyser.smoothingTimeConstant=.72;source.connect(state.analyser);
  const samples=new Uint8Array(state.analyser.fftSize);
  const tick=()=>{if(!state.listening||!state.analyser||!$('v95Orb'))return;
   state.analyser.getByteTimeDomainData(samples);let sum=0;
   for(let i=0;i<samples.length;i++){const value=(samples[i]-128)/128;sum+=value*value;}
   const level=Math.min(1,Math.max(.05,Math.sqrt(sum/samples.length)*6)),orb=$('v95Orb');
   orb.style.setProperty('--v95-level',level.toFixed(3));orb.style.setProperty('--v95-speed',(0.8+level*2.2).toFixed(2));
   state.meterFrame=requestAnimationFrame(tick);
  };state.meterFrame=requestAnimationFrame(tick);
 }catch(error){console.info('ELUNEA audio visualizer unavailable:',error?.message||error);}
}
async function toggleVoice(){
 if(state.listening){stopVoice();return;}
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!API){window.toast?.('La dictée vocale n’est pas prise en charge par ce navigateur. Tu peux écrire ton message.');return;}
 if(!window.isSecureContext){window.toast?.('Le microphone nécessite une connexion HTTPS.');return;}
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Le navigateur ne permet pas l’accès au microphone.');
  state.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  const recognition=new API();state.recognition=recognition;state.listening=true;
  recognition.lang='fr-FR';recognition.continuous=true;recognition.interimResults=true;recognition.maxAlternatives=1;
  const input=$('v95HomeInput'),status=$('v95VoiceStatus'),orb=$('v95Orb');
  recognition.onresult=event=>{
   const parts=[];for(let i=0;i<event.results.length;i++)parts.push(event.results[i][0]?.transcript||'');
   const transcript=parts.join(' ').trim();if(input)input.value=transcript;
   if(status)status.textContent=transcript||'ELUNEA t’écoute…';if(orb)orb.dataset.state='listening';
  };
  recognition.onerror=event=>{if(event.error!=='no-speech')window.toast?.(event.error==='not-allowed'?'Autorise le microphone pour dicter ton message.':'La dictée a été interrompue. Réessaie.');};
  recognition.onend=()=>{state.listening=false;state.recognition=null;stopMeter();setVoiceState('idle',input?.value.trim()?'Dictée terminée · relis ton message puis envoie-le.':'Prête à t’écouter');};
  recognition.start();setVoiceState('listening','ELUNEA t’écoute…');startMeter();
 }catch(error){state.listening=false;state.recognition=null;stopMeter();setVoiceState('idle','Prête à t’écouter');window.toast?.(error?.message||'Impossible de démarrer la dictée vocale.');}
}
function stopVoice(){
 if(state.recognition){try{state.recognition.stop();}catch{}}
 state.listening=false;stopMeter();
 setVoiceState('idle',$('v95HomeInput')?.value.trim()?'Dictée terminée · relis ton message puis envoie-le.':'Prête à t’écouter');
}
function init(){
 buildHome();mountHeader();prepareProgrammer();updateFileSummary();
 window.EluneaV95=Object.freeze({version:'95.0',openHistory:()=>document.body.classList.add('sidebar-open'),sendHomeMessage});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();