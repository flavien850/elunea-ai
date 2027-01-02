(() => {
'use strict';
const $=id=>document.getElementById(id);
let recognition=null,listening=false,sendAfterStop=false,finalText='',stream=null,ctx=null,analyser=null,meter=0,pulse=0,responseWatch=null,replyTimer=0;
function visual(s){const o=$('v94LuneaOrb');if(o)o.dataset.state=s;const p=$('v94VoiceStatus');if(p){const labels={idle:'Prête à t’écouter. Touche le logo pour parler.',listening:'ELUNEA t’écoute.',thinking:'ELUNEA prépare sa réponse.',speaking:'ELUNEA te répond.'};p.textContent=labels[s]||'';}}
function mountHome(){
 const screen=$('screen-overview');if(!screen)return;
 screen.innerHTML='<div class="v94-home" id="v94Home"><button class="v94-lunea-orb" id="v94LuneaOrb" type="button" data-state="idle" aria-label="Toucher le logo ELUNEA pour parler" aria-pressed="false"><span class="v94-orb-aura"></span><span class="v94-orbit orbit-a"></span><span class="v94-orbit orbit-b"></span><span class="v94-orbit orbit-c"></span><span class="v94-orb-glass"></span><span class="v94-orb-stars"></span><span class="v94-core-star"><svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M50 3C56 32 68 44 97 50C68 56 56 68 50 97C44 68 32 56 3 50C32 44 44 32 50 3Z" fill="url(#s)" stroke="#fff" stroke-opacity=".8"/><defs><linearGradient id="s" x1="20" y1="14" x2="80" y2="88"><stop stop-color="#fff"/><stop offset=".4" stop-color="#d9cbff"/><stop offset="1" stop-color="#83e7f2"/></linearGradient></defs></svg></span></button><h1 class="v94-home-label">ELUNEA</h1><p class="v94-home-status" id="v94VoiceStatus" aria-live="polite"></p></div>';
 $('v94LuneaOrb').addEventListener('click',toggleVoice);
}
function mountHeader(){
 const h=document.querySelector('.topbar');if(!h||h.dataset.v94)return;
 const toggle=$('sidebarToggle'),title=$('pageTitle'),toolbar=$('sectionToolbar'),settings=$('topSettings');h.innerHTML='';
 const brand=document.createElement('a');brand.className='v94-brand';brand.href='#screen-overview';brand.dataset.go='overview';brand.innerHTML='<span class="v94-brand-mark"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" stroke="#BCA8FF" stroke-opacity=".5"/><path d="M20 5L24 16L35 20L24 24L20 35L16 24L5 20L16 16Z" fill="#D9CEFF"/></svg></span><span>ELUNEA</span>';
 const nav=document.createElement('nav');nav.className='v94-nav';nav.setAttribute('aria-label','Navigation principale');
 [['chat','Discussion'],['studio','Programmer']].forEach(x=>{const b=document.createElement('button');b.type='button';b.dataset.view=x[0];b.textContent=x[1];nav.append(b);});
 if(settings){settings.textContent='Paramètres';settings.dataset.view='settings';nav.append(settings);}
 const hidden=document.createElement('div');hidden.hidden=true;hidden.append(title,toolbar);h.append(brand);if(toggle){toggle.textContent='Historique';h.append(toggle);}h.append(nav,hidden);h.dataset.v94='1';
}
function closeHistory(){document.body.classList.remove('sidebar-open');const d=$('v94HistoryDrawer');if(d)d.setAttribute('aria-hidden','true');}
function mountHistory(){
 const side=$('sidebar');if(!side||$('v94HistoryDrawer'))return;
 const newBtn=$('newChatBtn'),section=side.querySelector('.history-section'),d=document.createElement('aside');d.id='v94HistoryDrawer';d.className='v94-history-drawer';d.setAttribute('aria-label','Historique');
 d.innerHTML='<div class="v94-history-head"><strong>Historique</strong><button class="v94-history-close" id="v94CloseHistory" aria-label="Fermer">×</button></div><input id="v94HistorySearch" class="v94-history-search" type="search" placeholder="Rechercher une conversation…"><div id="v94NewChatSlot"></div><div class="v94-history-list" id="v94ChatSlot"></div>';document.body.append(d);
 if(newBtn){$('v94NewChatSlot').append(newBtn);newBtn.className='v94-history-new';newBtn.innerHTML='＋ Nouvelle discussion';}if(section)$('v94ChatSlot').append(section);
 $('v94CloseHistory').onclick=closeHistory;$('v94HistorySearch').oninput=()=>{const q=$('v94HistorySearch').value.toLowerCase();document.querySelectorAll('#chatList .chat-list-item').forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(q));};
 $('sidebarToggle').addEventListener('click',()=>d.setAttribute('aria-hidden',document.body.classList.contains('sidebar-open')?'false':'true'));$('sidebarOverlay').addEventListener('click',closeHistory);side.setAttribute('aria-hidden','true');
}
function setupProgrammer(){
 const s=$('screen-studio');if(!s)return;const h=s.querySelector('.screen-intro h1'),p=s.querySelector('.screen-intro p');if(h)h.textContent='Programmer';if(p)p.textContent='Un espace de développement pour écrire, relire, prévisualiser et assembler tes fichiers de code.';
 s.querySelectorAll('.studio-tab').forEach(n=>n.hidden=true);s.querySelectorAll('.studio-pane').forEach(n=>n.classList.toggle('active',n.id==='studio-files'));const f=$('studio-files');if(!f||$('v94CodePanel'))return;
 const panel=document.createElement('section');panel.id='v94CodePanel';panel.className='v94-code-assistant';panel.innerHTML='<strong>✧ Demander de l’aide à ELUNEA sur ce code</strong><p>Le contenu de l’éditeur sera joint à ta conversation de programmation.</p><div class="v94-code-assistant-row"><input id="v94CodeQuestion" placeholder="Ex. Explique ce code et corrige les erreurs…"><button id="v94CodeAsk" type="button">Demander à ELUNEA →</button></div>';f.prepend(panel);
 const ask=()=>{const q=$('v94CodeQuestion').value||'Analyse ce code et propose des améliorations.',type=$('artifactType').value||'txt',code=$('artifactEditor').value.slice(0,20000),prompt=q+(code?'\n\nCode ('+type+') :\n'+code:'');$('chatInput').value=prompt;$('chatInput').dispatchEvent(new Event('input',{bubbles:true}));window.showView('chat');$('sendMessage').click();};
 $('v94CodeAsk').onclick=ask;$('v94CodeQuestion').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ask();}};
}
function setupAnalysis(){
 const send=$('sendMessage');if(!send||$('v94AnalyseButton'))return;const b=document.createElement('button');b.type='button';b.id='v94AnalyseButton';b.textContent='✧ Analyse';b.onclick=()=>{const m=$('chatMode'),old=m.value;if(!$('chatInput').value.trim()&&!document.querySelector('#attachedFiles>*'))return;m.value='analysis';send.click();setTimeout(()=>m.value=old,0);};send.before(b);
}
function meterStop(){if(meter)cancelAnimationFrame(meter);meter=0;analyser=null;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}if(ctx){ctx.close().catch(()=>{});ctx=null;}const o=$('v94LuneaOrb');if(o){o.style.setProperty('--v94-level','.1');o.style.setProperty('--v94-speed','1');o.style.setProperty('--v94-glow','.3');}}
function meterStart(){
 meterStop();if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return;navigator.mediaDevices.getUserMedia({audio:true}).then(s=>{
 if(!listening){s.getTracks().forEach(t=>t.stop());return;}stream=s;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();const src=ctx.createMediaStreamSource(s);analyser=ctx.createAnalyser();analyser.fftSize=256;src.connect(analyser);const data=new Uint8Array(analyser.fftSize);
 const tick=()=>{if(!listening||!analyser)return;analyser.getByteTimeDomainData(data);let sum=0;for(let i=0;i<data.length;i++){const v=(data[i]-128)/128;sum+=v*v;}const l=Math.min(1,Math.max(.05,Math.sqrt(sum/data.length)*6)),o=$('v94LuneaOrb');if(o){o.style.setProperty('--v94-level',l);o.style.setProperty('--v94-speed',.75+l*2.7);o.style.setProperty('--v94-glow',.25+l*.7);}meter=requestAnimationFrame(tick);};meter=requestAnimationFrame(tick);
 }).catch(()=>{});
}
function pulseStop(){if(pulse)cancelAnimationFrame(pulse);pulse=0;}
function speak(t){
 const fence=String.fromCharCode(96).repeat(3),clean=String(t||'').replace(new RegExp(fence+'[\\s\\S]*?'+fence,'g'),' bloc de code ').replace(/[*_#>]/g,' ').replace(/\s+/g,' ').trim();
 if(!clean||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;if($('quickVoiceReplyDefault')&&$('quickVoiceReplyDefault').checked===false)return;
 speechSynthesis.cancel();const v=speechSynthesis.getVoices().find(x=>/^fr/i.test(x.lang)),u=new SpeechSynthesisUtterance(clean.slice(0,3800));u.lang=v?v.lang:'fr-FR';if(v)u.voice=v;u.rate=.98;u.onstart=()=>{visual('speaking');const start=performance.now();const tick=n=>{const o=$('v94LuneaOrb');if(!o)return;const l=.25+.45*Math.abs(Math.sin((n-start)/170));o.style.setProperty('--v94-level',l);o.style.setProperty('--v94-speed',1+l*1.5);pulse=requestAnimationFrame(tick);};pulse=requestAnimationFrame(tick);};u.onend=()=>{pulseStop();visual('idle');};u.onerror=()=>{pulseStop();visual('idle');};speechSynthesis.speak(u);
}
function watchReply(){
 const root=$('chatMessages');if(!root)return;if(responseWatch)responseWatch.disconnect();const before=root.querySelectorAll('.message:not(.user)').length;
 responseWatch=new MutationObserver(()=>{const a=root.querySelectorAll('.message:not(.user)');if(a.length<=before)return;responseWatch.disconnect();responseWatch=null;clearTimeout(replyTimer);const body=a[a.length-1].querySelector('.message-body');if(body)speak(body.innerText||body.textContent);});
 responseWatch.observe(root,{childList:true,subtree:true,characterData:true});replyTimer=setTimeout(()=>{if(responseWatch)responseWatch.disconnect();responseWatch=null;},165000);
}
function stopVoice(send){sendAfterStop=!!send;if(!recognition){listening=false;visual('idle');return;}listening=false;visual('thinking');meterStop();try{recognition.stop();}catch(e){recognition=null;visual('idle');}}
function toggleVoice(){if(listening){stopVoice(true);return;}startVoice();}
function startVoice(){
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;if(!API){window.showView('chat');if(window.toast)window.toast('La dictée vocale n’est pas prise en charge par ce navigateur.');return;}if(!window.isSecureContext){if(window.toast)window.toast('Le microphone nécessite HTTPS.');return;}if(window.speechSynthesis){speechSynthesis.cancel();pulseStop();}
 const r=new API();recognition=r;finalText='';sendAfterStop=false;listening=true;r.lang='fr-FR';r.continuous=true;r.interimResults=true;
 r.onresult=e=>{const a=[];for(let i=0;i<e.results.length;i++)if(e.results[i].isFinal)a.push(e.results[i][0].transcript);finalText=a.join(' ').trim();};
 r.onerror=e=>{recognition=null;listening=false;sendAfterStop=false;meterStop();visual('idle');$('v94LuneaOrb').setAttribute('aria-pressed','false');if(window.toast&&e.error!=='no-speech')window.toast('Vérifie les autorisations du microphone puis réessaie.');};
 r.onend=()=>{const text=finalText.trim(),send=sendAfterStop&&!!text;recognition=null;listening=false;sendAfterStop=false;meterStop();$('v94LuneaOrb').setAttribute('aria-pressed','false');if(send){$('chatInput').value=text;$('chatInput').dispatchEvent(new Event('input',{bubbles:true}));watchReply();visual('thinking');$('sendMessage').click();}else{visual('idle');if(!text&&window.toast)window.toast('Je n’ai rien entendu. Touche le logo ELUNEA puis parle.');}};
 try{r.start();$('v94LuneaOrb').setAttribute('aria-pressed','true');visual('listening');meterStart();}catch(e){recognition=null;listening=false;visual('idle');if(window.toast)window.toast('Microphone indisponible : '+e.message);}
}
function init(){
 mountHome();mountHeader();mountHistory();setupProgrammer();setupAnalysis();
 document.addEventListener('click',e=>{const n=e.target.closest('[data-view],[data-go]');if(!n)return;const dest=n.dataset.view||n.dataset.go;if(dest!=='overview'&&listening)stopVoice(false);if(dest!=='overview'&&window.speechSynthesis){speechSynthesis.cancel();pulseStop();visual('idle');}if(dest==='chat'||dest==='studio'||dest==='settings')closeHistory();});
 window.showView('overview');window.EluneaV94={version:'94.0',openHistory:()=>document.body.classList.add('sidebar-open')};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();