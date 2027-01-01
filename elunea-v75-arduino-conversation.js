/* Elunea V75 — guided Arduino conversation, opt-in camera observation and custom sketch upload. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const state = {
    started:false, busy:false, turns:[], plan:null, code:'', libraries:[],
    genericDeliverable:false, downloadName:'elunea-projet-arduino.ino',
    cameraStream:null, cameraTimer:null, cameraBusy:false, compiled:false
  };
  const MAX_TURNS = 18;
  const MAX_CONTEXT = 26000;

  function parsePayload(value) {
    if (value && typeof value === 'object') return value;
    const raw = String(value || '').trim();
    try { return JSON.parse(raw); } catch (_) {}
    const first = raw.indexOf('{'), last = raw.lastIndexOf('}');
    if (first >= 0 && last > first) {
      try { return JSON.parse(raw.slice(first, last + 1)); } catch (_) {}
    }
    return null;
  }

  function responseText(result) {
    if (result && typeof result.synthesis === 'string' && result.synthesis.trim()) return result.synthesis;
    if (result && result.synthesis && typeof result.synthesis === 'object') return JSON.stringify(result.synthesis);
    const outputs = result && Array.isArray(result.outputs) ? result.outputs : [];
    const texts = outputs.filter(item => item && typeof item.text === 'string' && item.text.trim()).map(item => item.text);
    return texts.join('\n\n') || String(result && result.text || '');
  }

  function verifiedResponseText(result, purpose) {
    const status = result && result.verification && result.verification.status;
    const accepted = status === 'cross_checked' || status === 'reviewed_with_caveats';
    const synthesis = result && result.synthesis;
    if (!accepted || !synthesis || (typeof synthesis !== 'string' && typeof synthesis !== 'object')) {
      throw new Error((result && result.verification && result.verification.note) || 'Contrôle qualité incomplet : aucune réponse Arduino non vérifiée ne sera utilisée pour ' + purpose + '.');
    }
    return typeof synthesis === 'string' ? synthesis.trim() : JSON.stringify(synthesis);
  }

  function extractSketch(value) {
    const raw = String(value || '');
    const parsed = parsePayload(raw);
    if (parsed && typeof parsed.code === 'string') {
      return {code:parsed.code.trim(),libraries:Array.isArray(parsed.libraries)?parsed.libraries.filter(x=>typeof x==='string').slice(0,30):[],notes:Array.isArray(parsed.notes)?parsed.notes.filter(x=>typeof x==='string').slice(0,20):[]};
    }
    const fence = String.fromCharCode(96).repeat(3);
    const match = raw.match(new RegExp(fence + '(?:cpp|c\\+\\+|ino|arduino)?\\s*([\\s\\S]*?)' + fence, 'i'));
    return {code:match?match[1].trim():'',libraries:[],notes:[]};
  }

  function validateSketch(code) {
    const source = String(code || '').trim();
    if (source.length < 80 || source.length > 180000) return false;
    return /void\s+setup\s*\(/.test(source) && /void\s+loop\s*\(/.test(source);
  }

  function modeIsSimple() {
    if (window.eluneaGuidedMode && typeof window.eluneaGuidedMode.isSimple === 'function') return window.eluneaGuidedMode.isSimple() === true;
    return document.documentElement.classList.contains('elunea-simple-mode');
  }

  function gateway() {
    if (typeof window.eluneaV44Gateway !== 'function') throw new Error('La passerelle IA est indisponible. Vérifie les fournisseurs configurés puis réessaie.');
    return window.eluneaV44Gateway;
  }

  function boardContext() {
    const select = $('v27BoardSelect');
    const options = select ? Array.from(select.options || []).filter(option => option.value).slice(0,100).map(option => ({
      id:option.value,name:option.dataset.boardName || option.textContent || option.value,
      platform:option.dataset.platform || '',architecture:option.dataset.architecture || ''
    })) : [];
    const connected = !!(window.eluneaHardware && window.eluneaHardware.isConnected && window.eluneaHardware.isConnected());
    let capabilities = null;
    if (connected) {
      try { capabilities = window.eluneaHardware.getCapabilities(); } catch (_) {}
    }
    return {
      selectedBoard:select && select.selectedOptions && select.selectedOptions[0] ? {
        id:select.value,name:select.selectedOptions[0].dataset.boardName || select.selectedOptions[0].textContent
      } : null,
      connectedBoard:connected && capabilities ? capabilities : null,
      boardCatalogue:options,
      knownModules:window.eluneaArduinoExtensions && typeof window.eluneaArduinoExtensions.modules === 'function'
        ? window.eluneaArduinoExtensions.modules().slice(0,100).map(item=>({id:item.id,name:item.name,type:item.type,ports:item.ports||[],notes:item.notes||''}))
        : []
    };
  }

  function contextMessages() {
    let used = 0;
    const chosen = [];
    for (let i=state.turns.length-1;i>=0;i--) {
      const item=state.turns[i];
      const text=String(item.content||'').slice(-9000);
      if (used+text.length>MAX_CONTEXT && chosen.length) break;
      chosen.push({role:item.role,content:text});
      used+=text.length;
      if(chosen.length>=MAX_TURNS*2)break;
    }
    return chosen.reverse();
  }

  function ensureUi() {
    const panel=$('v74ArduinoSimpleStart');
    if(!panel || $('v75ArduinoConversation')) return false;
    const ui=document.createElement('section');
    ui.id='v75ArduinoConversation';
    ui.className='v75-arduino-conversation';
    ui.innerHTML=[
      '<div class="v75-conversation-head"><span class="eyebrow">ATELIER DE PROJETS</span><h3>On le construit ensemble</h3><p>Décris ton idée : site web, application, logiciel, projet électronique ou robot. Elunea te pose une seule question à la fois, puis prépare le livrable adapté.</p></div>',
      '<div id="v75ArduinoTranscript" class="v75-transcript" role="log" aria-live="polite" aria-relevant="additions"></div>',
      '<label class="v75-input-label" for="v75ArduinoInput" id="v75ArduinoQuestionLabel">Ton idée ou ta réponse</label>',
      '<div class="v75-input-row"><textarea id="v75ArduinoInput" rows="3" aria-label="Ton idée ou ta réponse" placeholder="Exemple : je veux créer un site web, une application ou un robot."></textarea>',
      '<button class="btn primary" type="button" id="v75SendTurn">Envoyer à Elunea</button></div>',
      '<p id="v75ArduinoStatus" class="v75-status" role="status" aria-live="polite">Décris ton idée pour commencer. Site web, application, logiciel ou projet matériel : tout commence par une conversation. Tu n’as pas besoin de remplir de formulaire ni de connaître la technique.</p>',
      '<div id="v75ArduinoNextActions" class="v75-actions" hidden>',
      '<button class="btn primary" type="button" id="v75GenerateCode">Générer le livrable</button>',
      '<button class="btn secondary" type="button" id="v75Restart">Recommencer</button></div>',
      '<section class="v75-code-panel" id="v75CodePanel" hidden><h4 id="v75DeliverableTitle">Ton livrable</h4><p id="v75CodeStatus" class="v75-status" role="status"></p><pre id="v75CodeOutput" class="v75-code"></pre>',
      '<div class="v75-actions"><button class="btn secondary" type="button" id="v75DownloadCode">Télécharger le fichier</button><button class="btn secondary" type="button" id="v75CopyCode">Copier le contenu</button></div>',
      '<div id="v75UploadActions" class="v75-actions" hidden><button class="btn secondary" type="button" id="v75CompileCode">Vérifier la compilation</button><button class="btn primary" type="button" id="v75UploadCode" disabled>Téléverser sur ma carte</button></div>',
      '<p id="v75UploadStatus" class="v75-status" role="status"></p></section>',
      '<section class="v75-camera-panel"><h4>Observer le résultat avec la caméra</h4><p>La caméra reste éteinte tant que tu ne l’actives pas. Tu peux demander une analyse ponctuelle ou autoriser une capture envoyée aux IA toutes les 10 secondes. Ce n’est pas un flux vidéo continu.</p>',
      '<div class="v75-actions"><button class="btn secondary" type="button" id="v75CameraStart">Autoriser et activer la caméra</button><button class="btn secondary" type="button" id="v75CameraAnalyze" disabled>Analyser une image maintenant</button><button class="btn secondary" type="button" id="v75CameraStop" disabled>Arrêter la caméra</button></div>',
      '<label class="v75-camera-consent"><input type="checkbox" id="v75CameraContinuous" disabled><span>J’autorise l’envoi automatique d’une image aux IA configurées toutes les 10 secondes pour suivre le résultat.</span></label>',
      '<video id="v75CameraPreview" autoplay playsinline muted hidden></video><p id="v75CameraStatus" class="v75-status" role="status" aria-live="polite">Caméra inactive. Aucune image n’est envoyée.</p><pre id="v75CameraResult" class="v75-code" hidden></pre></section>'
    ].join('');
    panel.insertAdjacentElement('afterend',ui);
    $('v74ArduinoIdea')?.closest('label')?.remove();
    $('v74ArduinoBuild')?.remove();
    $('v74ArduinoStatus')?.remove();
    const oldInput=$('v75ArduinoInput');
    const examples=panel.querySelector('.v74-arduino-examples');
    if(examples)examples.addEventListener('click',event=>{
      const button=event.target.closest('[data-v74-idea]');
      if(button && oldInput){oldInput.value=button.dataset.v74Idea;oldInput.focus();}
    });
    panel.hidden=false;
    const advanced=$('v74ArduinoAdvanced');
    if(advanced)advanced.hidden=modeIsSimple();
    applyDisclosureMode();
    return true;
  }

  function addStyles() {
    if($('v75ArduinoStyles'))return;
    const style=document.createElement('style');style.id='v75ArduinoStyles';
    style.textContent=[
      '.v75-arduino-conversation{margin:14px 0;padding:clamp(14px,2.4vw,22px);border:1px solid var(--accent,#8b7cff);border-radius:16px;background:var(--panel-soft,rgba(100,120,160,.06))}',
      '.v75-conversation-head h3{margin:4px 0}.v75-conversation-head p,.v75-camera-panel p{color:var(--muted,#aab4c8);line-height:1.55}',
      '.v75-transcript{display:grid;gap:9px;margin:12px 0;max-height:360px;overflow:auto}',
      '.v75-turn{padding:10px 12px;border:1px solid var(--line,#30394d);border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}',
      '.v75-turn.user{background:rgba(139,124,255,.1);margin-left:8%}.v75-turn.assistant{background:var(--panel,#151c2d);margin-right:8%}',
      '.v75-input-label{display:block;font-weight:700;margin:12px 0 6px}',
      '.v75-input-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end}',
      '.v75-input-row textarea{width:100%;min-height:76px;padding:12px;border:1px solid var(--line,#424b60);border-radius:12px;background:var(--panel,#151c2d);color:var(--text,#fff);font:inherit;font-size:16px;box-sizing:border-box}',
      '.v75-input-row button{min-height:48px}',
      '.v75-status{color:var(--muted,#aab4c8);font-size:.86rem;line-height:1.5;overflow-wrap:anywhere}',
      '.v75-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
      '.v75-code-panel,.v75-camera-panel{margin-top:16px;padding:13px;border:1px solid var(--line,#30394d);border-radius:13px}',
      '.v75-code{max-height:420px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;border-radius:10px;background:rgba(0,0,0,.2);font-size:.78rem;line-height:1.5}',
      '.v75-camera-consent{display:flex;gap:9px;align-items:flex-start;margin:12px 0;line-height:1.5;font-size:.86rem}',
      '#v75CameraPreview{display:block;width:100%;max-height:320px;object-fit:contain;background:#05070d;border-radius:12px;margin:10px 0}',
      'html.elunea-simple-mode #screen-devices #v74ArduinoAdvanced{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v45SetupDetails,html.elunea-simple-mode #screen-devices #v45LiveControls,html.elunea-simple-mode #screen-devices #v45HardwareDetails,html.elunea-simple-mode #screen-devices #v45LegacyHost{display:none!important}',
      'html.elunea-simple-mode #screen-devices .v45-board-label,html.elunea-simple-mode #screen-devices #v45PromptCard,html.elunea-simple-mode #screen-devices #v45Tasks,html.elunea-simple-mode #screen-devices #v45Modules{display:none!important}',
      '@media(max-width:640px){.v75-input-row{grid-template-columns:1fr}.v75-input-row button{width:100%}.v75-actions{display:grid;grid-template-columns:1fr}.v75-actions button{width:100%}.v75-turn.user{margin-left:3%}.v75-turn.assistant{margin-right:3%}}'
    ].join('');
    document.head.append(style);
  }

  function applyDisclosureMode() {
    const simple=modeIsSimple();
    const workspace=$('v45ArduinoWorkspace');
    const advanced=$('v74ArduinoAdvanced');
    if(advanced)advanced.hidden=simple;
    if(workspace){
      if(simple)workspace.classList.remove('v74-show-advanced');
      else workspace.classList.add('v74-show-advanced');
    }
    if(simple){
      ['v45SetupDetails','v45LiveControls','v45HardwareDetails'].forEach(id=>{const node=$(id);if(node)node.open=false;});
    }
  }

  function renderTranscript() {
    const root=$('v75ArduinoTranscript');if(!root)return;
    root.replaceChildren();
    state.turns.forEach(turn=>{
      const node=document.createElement('div');node.className='v75-turn '+turn.role;
      const label=document.createElement('strong');label.textContent=turn.role==='user'?'Toi':'Elunea';
      const text=document.createElement('div');text.textContent=turn.content;
      node.append(label,text);root.append(node);
    });
    root.scrollTop=root.scrollHeight;
  }

  function isHardwarePlan(data=state.plan) {
    const type=String(data?.projectType||'arduino').toLowerCase();
    return ['arduino','electronics','robotics','iot','embedded'].includes(type);
  }

  function applyPlan(data) {
    state.plan=data;
    if(!isHardwarePlan(data))return;
    const select=$('v27BoardSelect');
    const connected=!!(window.eluneaHardware&&window.eluneaHardware.isConnected&&window.eluneaHardware.isConnected());
    if(!connected && select && data.boardId){
      const option=Array.from(select.options||[]).find(item=>item.value===String(data.boardId));
      if(option){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));}
    }
    if(connected && window.eluneaV45Orchestrator && typeof window.eluneaV45Orchestrator.applyHardwareSettings==='function'){
      const applied=[],waiting=[];
      let caps=null;try{caps=window.eluneaHardware.getCapabilities();}catch(_){}
      window.eluneaV45Orchestrator.applyHardwareSettings(data.settings||{},caps,applied,waiting);
      data.appliedSettings=applied;data.settingsWaiting=waiting;
    }
    if(Array.isArray(data.moduleIds) && window.eluneaArduinoExtensions && typeof window.eluneaArduinoExtensions.modules==='function'){
      const valid=new Set(window.eluneaArduinoExtensions.modules().map(item=>item.id));
      document.querySelectorAll('[data-v45-module]').forEach(input=>{input.checked=valid.has(input.dataset.v45Module)&&data.moduleIds.includes(input.dataset.v45Module);});
    }
    if(typeof window.eluneaSetRobotPlan==='function' && (Array.isArray(data.components)||Array.isArray(data.connections))){
      window.eluneaSetRobotPlan({
        board:connected?(window.eluneaHardware.getCapabilities()?.board||'Carte connectée'):String(data.boardName||'Carte recommandée à confirmer'),
        goal:String(data.projectSummary||'Projet Arduino guidé').slice(0,300),
        components:(data.components||[]).slice(0,24),
        connections:(data.connections||[]).slice(0,96),
        actions:[],
        warnings:(data.warnings||[]).concat(data.missingInfo||[]).map(String).slice(0,20)
      },'assistant');
      window.eluneaV28Arduino?.refresh?.();
    }
    if($('v45PlanCard'))$('v45PlanCard').hidden=false;
    if($('arduinoPlanPanel'))$('arduinoPlanPanel').hidden=false;
    if($('v45FirmwareCard'))$('v45FirmwareCard').hidden=true;
  }

  function appendAssistant(data) {
    const message=String(data.assistantMessage||data.question||'J’ai compris. Je prépare la suite.').trim();
    state.turns.push({role:'assistant',content:message});
    renderTranscript();
    const input=$('v75ArduinoInput');
    if(input){
      input.value='';
      input.placeholder=data.question ? 'Réponds simplement à la question d’Elunea…' : 'Tu peux ajouter une précision ou demander une modification…';
      input.focus();
    }
    const label=$('v75ArduinoQuestionLabel');
    if(label)label.textContent=data.question?'La question d’Elunea':'Une précision (facultatif)';
    const status=$('v75ArduinoStatus');
    if(status)status.textContent=data.question?'Elunea a besoin de cette précision pour continuer.':'Elunea a assez d’informations pour préparer le livrable.';
    const next=$('v75ArduinoNextActions');
    if(next)next.hidden=!data.readyForCode;
    if(data.readyForCode&&isHardwarePlan(data))applyPlan(data);
  }

  async function askElunea(userText) {
    if(state.busy)return;
    const text=String(userText||'').trim();
    if(!text)return;
    if(state.turns.length/2>=MAX_TURNS)throw new Error('Cette session contient déjà beaucoup d’échanges. Tu peux recommencer en gardant le résumé du projet.');
    state.turns.push({role:'user',content:text});
    state.started=true;state.busy=true;
    renderTranscript();
    const send=$('v75SendTurn');if(send){send.disabled=true;send.textContent='Elunea réfléchit…';}
    const status=$('v75ArduinoStatus');if(status)status.textContent='Elunea analyse ton idée et vérifie ce qu’il faut encore savoir…';
    try{
      const context=boardContext();
      const system=[
        'Tu es Elunea, cheffe de projet et ingénieure généraliste : tu accompagnes une personne débutante pour concevoir un site web, une application, un logiciel, un outil numérique, un projet électronique, Arduino, robotique, IoT ou une autre création.',
        'Tu conduis un entretien de conception. Pose UNE SEULE question à la fois, très courte, avec des exemples ou choix simples quand utile. Ne donne jamais de formulaire à remplir.',
        'Détecte d’abord le type de projet : projectType doit être exactement un de ces identifiants : arduino, electronics, robotics, iot, embedded, website, webapp, mobileapp, software, game, automation, data, other. Ne suppose pas qu’un projet est Arduino simplement parce que le contexte matériel est fourni.',
        'Pour website, webapp, mobileapp, software, game, automation, data ou other : ignore le catalogue de cartes et de broches, conduis un entretien adapté au livrable (objectif, public/utilisateur, fonctions essentielles, plateforme, contraintes et style), puis prépare un livrable numérique. Ne renseigne aucun boardId, moduleIds ou composant matériel inventé.',
        'Pour arduino, electronics, robotics, iot ou embedded : utilise le catalogue matériel fourni, pose les questions de sécurité nécessaires et ne propose aucune action physique.',
        'Ne demande jamais à la personne de connaître une carte, une broche, une résistance ou une bibliothèque. Si elle ne sait pas, recommande toi-même un choix raisonnable et explique-le.',
        'Demande seulement les informations indispensables qui ne peuvent pas être déduites : ce que le système doit faire, environnement, alimentation/charge dangereuse, matériel déjà possédé, contraintes importantes.',
        'Ne demande pas la carte si le catalogue permet de recommander une carte adaptée. Si elle a déjà une carte connectée, garde-la.',
        'N’invente pas les capacités de carte, broches, tensions ou courants. Tant que la carte n’est pas connectée, les broches sont des propositions à vérifier.',
        'Si une charge secteur, un chauffage puissant, une pompe ou un moteur est concerné, clarifie les conditions de sécurité et propose une alimentation/driver adaptés. Ne fournis pas de câblage secteur dangereux.',
        'Quand les détails non dangereux peuvent être décidés avec des valeurs prudentes, choisis-les sans interroger inutilement. Si la personne dit « je ne sais pas », fais une recommandation explicite.',
        'readyForCode=true seulement lorsque tu peux préparer un livrable cohérent et complet pour le type de projet détecté. Pour un projet matériel, cela exige un sketch ou plan complet avec hypothèses claires et sans valeur électrique critique inventée. Sinon, question contient exactement la prochaine question.',
        'Ne déclenche jamais une action physique, ne connecte pas la carte, ne téléverse rien et ne prétends pas avoir testé le matériel.',
        'Réponds UNIQUEMENT avec un JSON valide, sans Markdown, de schéma : {"assistantMessage":string,"question":string|null,"readyForCode":boolean,"projectType":string,"projectSummary":string,"boardId":string|null,"boardName":string,"moduleIds":string[],"components":[{"id":string,"type":string,"name":string,"pins":object,"notes":string}],"connections":[{"from":{"component":string,"pin":string},"to":{"component":string,"pin":string},"signal":string,"wireColor":string,"note":string}],"settings":object,"missingInfo":string[],"warnings":string[],"codeRequirements":string[]}.',
        'boardId doit être exactement un identifiant du catalogue fourni ou null. settings ne doit contenir que des valeurs compatibles prouvées. Si une broche est inconnue, laisse-la absente ou null. Limite composants à 24 et connexions à 96.'
      ].join(' ');
      const result=await gateway()({
        action:'analysis',providerPreference:'auto',freeOnly:true,
        system:system,
        messages:[
          {role:'user',content:'Contexte matériel réel et catalogue de cartes/modules disponibles :\n'+JSON.stringify(context)},
          ...contextMessages()
        ]
      });
      const data=parsePayload(verifiedResponseText(result,'la conception matérielle'));
      if(!data || typeof data!=='object' || typeof data.readyForCode!=='boolean')throw new Error('La réponse IA n’a pas respecté le format de conception. Réessaie ou reformule ta dernière réponse.');
      const allowedTypes=['arduino','electronics','robotics','iot','embedded','website','webapp','mobileapp','software','game','automation','data','other'];
      const originalBrief=state.turns.filter(item=>item.role==='user').map(item=>item.content).join(' ').toLowerCase();
      data.projectType=allowedTypes.includes(String(data.projectType||'').toLowerCase())
        ?String(data.projectType).toLowerCase()
        :(/arduino|esp32|esp8266|robot qui|robot physique|robot mobile|moteur|capteur|microcontr[oô]leur|circuit|led|servo|gpio/.test(originalBrief)?'arduino':'other');
      const hardwareProject=isHardwarePlan(data);
      data.moduleIds=Array.isArray(data.moduleIds)?data.moduleIds.filter(item=>typeof item==='string').slice(0,100):[];
      if(!hardwareProject){data.boardId=null;data.boardName='Sans objet';data.moduleIds=[];data.components=[];data.connections=[];data.settings={};}
      data.components=Array.isArray(data.components)?data.components.slice(0,24):[];
      data.connections=Array.isArray(data.connections)?data.connections.slice(0,96):[];
      data.warnings=Array.isArray(data.warnings)?data.warnings.filter(item=>typeof item==='string').slice(0,20):[];
      data.missingInfo=Array.isArray(data.missingInfo)?data.missingInfo.filter(item=>typeof item==='string').slice(0,20):[];
      data.codeRequirements=Array.isArray(data.codeRequirements)?data.codeRequirements.filter(item=>typeof item==='string').slice(0,30):[];
      data.settings=data.settings&&typeof data.settings==='object'?data.settings:{};
      data.warnings.unshift(result.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité non confirmé : le statut du contrôle final est indisponible. Considère le plan comme provisoire.');
      if(data.question && data.readyForCode)data.readyForCode=false;
      if(!data.readyForCode && !data.question){
        data.question='Pour choisir la solution la plus adaptée, qu’est-ce qui est le plus important pour toi : simplicité, petit budget ou autonomie ?';
        data.assistantMessage=data.question;
      }
      if(data.readyForCode && !String(data.projectSummary||'').trim())throw new Error('Elunea doit d’abord résumer clairement le projet avant de générer le code.');
      state.turns.push({role:'assistant',content:String(data.assistantMessage||data.question||'Je continue la préparation.')});
      state.code='';state.libraries=[];state.genericDeliverable=false;state.compiled=false;state.downloadName='elunea-projet-arduino.ino';
      if($('v75CodePanel'))$('v75CodePanel').hidden=true;
      state.plan=data;
      renderTranscript();
      const input=$('v75ArduinoInput');
      if(input){input.value='';input.placeholder=data.question?'Réponds à la question d’Elunea…':'Ajoute une précision si tu le souhaites…';}
      const label=$('v75ArduinoQuestionLabel');if(label)label.textContent=data.question?'La question d’Elunea':'Une précision (facultatif)';
      if(status)status.textContent=data.readyForCode?(isHardwarePlan(data)?'Projet matériel défini. Tu peux demander le code Arduino ; les hypothèses et points à vérifier resteront affichés.':'Projet numérique défini. Tu peux créer le livrable principal et le télécharger.')+(result.verification?.note?' Contrôle qualité : '+result.verification.note:' Contrôle qualité final non confirmé.'):'Elunea a besoin de cette précision pour continuer.';
      if($('v75ArduinoNextActions'))$('v75ArduinoNextActions').hidden=!data.readyForCode;
      if(data.readyForCode&&isHardwarePlan(data))applyPlan(data);
      if($('v75GenerateCode'))$('v75GenerateCode').textContent=isHardwarePlan(data)?'Générer le code Arduino':'Créer le livrable';
      if($('v75DeliverableTitle'))$('v75DeliverableTitle').textContent=isHardwarePlan(data)?'Ton programme Arduino':'Ton livrable';
    } finally {
      state.busy=false;
      if(send){send.disabled=false;send.textContent=state.started?'Envoyer ma réponse':'Envoyer à Elunea';}
    }
  }

  function fullProjectBrief() {
    const plan=state.plan||{};
    return [
      'TYPE DE PROJET : '+String(plan.projectType||'arduino'),
      'PROJET : '+String(plan.projectSummary||'Projet Elunea'),
      'CARTE RECOMMANDÉE : '+(isHardwarePlan(plan)?String(plan.boardName||'À choisir dans le catalogue'):'Sans objet — projet non matériel'),
      'ÉCHANGES AVEC L’UTILISATEUR :',
      state.turns.map(item=>(item.role==='user'?'Utilisateur : ':'Elunea : ')+item.content).join('\n'),
      'COMPOSANTS : '+JSON.stringify(plan.components||[]),
      'CONNEXIONS : '+JSON.stringify(plan.connections||[]),
      'RÉGLAGES : '+JSON.stringify(plan.settings||{}),
      'CONTRAINTES : '+JSON.stringify(plan.codeRequirements||[]),
      'AVERTISSEMENTS : '+JSON.stringify(plan.warnings||[]),
      'INFORMATIONS MANQUANTES : '+JSON.stringify(plan.missingInfo||[])
    ].join('\n\n').slice(0,MAX_CONTEXT+9000);
  }

  async function generateGenericDeliverable() {
    const result=await gateway()({
      action:'analysis',providerPreference:'auto',freeOnly:true,
      system:[
        'Tu es une équipe gratuite de conception et de développement Elunea.',
        'Crée un livrable principal complet adapté au type de projet : pour un site web, un fichier HTML autonome avec CSS/JS intégrés si possible ; pour du logiciel, le fichier source principal et les instructions indispensables ; pour un jeu, un prototype ou une spécification exécutable adaptée ; sinon un document de conception précis et actionnable.',
        'Ne renvoie pas une maquette vague si un vrai fichier peut être produit. Le contenu doit être cohérent, autonome autant que possible, commenté, sans secret, sans clé API et sans dépendance payante.',
        'Ne prétends jamais que le livrable a été exécuté, compilé, testé, publié ou déployé. Indique les étapes de vérification encore nécessaires.',
        'Retourne uniquement un JSON valide : {"filename":string,"content":string,"notes":string[]}. filename doit être un nom de fichier simple sans chemin ni caractère spécial. content contient le livrable complet.'
      ].join(' '),
      messages:[{role:'user',content:fullProjectBrief()+'\n\nCrée le livrable principal complet adapté à ce projet.'}]
    });
    const parsed=parsePayload(verifiedResponseText(result,'la création du livrable'));
    if(!parsed||typeof parsed.content!=='string'||!parsed.content.trim())throw new Error('Le livrable généré est vide ou invalide.');
    const requested=String(parsed.filename||'elunea-projet.md').split(/[\\/]/).pop().replace(/[^A-Za-z0-9._-]/g,'-').slice(0,90);
    state.code=parsed.content.slice(0,50000);
    state.genericDeliverable=true;
    state.downloadName=requested.includes('.')?requested:'elunea-projet.md';
    state.libraries=[];
    $('v75CodeOutput').textContent=state.code;
    $('v75CodePanel').hidden=false;
    $('v75DeliverableTitle').textContent='Ton livrable — '+state.downloadName;
    $('v75DownloadCode').textContent='Télécharger '+state.downloadName;
    $('v75CopyCode').textContent='Copier le contenu';
    $('v75UploadActions').hidden=true;
    $('v75CodeStatus').textContent='Livrable prêt. Il n’a pas été exécuté ni déployé.'+(Array.isArray(parsed.notes)&&parsed.notes.length?'\n\nÀ faire : '+parsed.notes.slice(0,8).join(' · '):'')+(result.verification?.note?'\n\nContrôle qualité : '+result.verification.note:'');
    if($('v75UploadStatus'))$('v75UploadStatus').textContent='Aucune commande matérielle n’est associée à ce livrable.';
  }

  async function generateCode() {
    if(state.busy || !state.plan || !state.plan.readyForCode)return;
    if(!isHardwarePlan(state.plan)){
      state.busy=true;
      const button=$('v75GenerateCode');if(button){button.disabled=true;button.textContent='Les IA préparent le livrable…';}
      const status=$('v75CodeStatus');if(status)status.textContent='Elunea prépare le livrable adapté à ton projet…';
      try { await generateGenericDeliverable(); }
      finally { state.busy=false;if(button){button.disabled=false;button.textContent='Régénérer le livrable';} }
      return;
    }
    state.genericDeliverable=false;
    state.downloadName='elunea-projet-arduino.ino';
    state.busy=true;state.compiled=false;
    const button=$('v75GenerateCode');if(button){button.disabled=true;button.textContent='Les IA écrivent le programme…';}
    const status=$('v75CodeStatus');if(status)status.textContent='Génération du sketch complet et vérification de sa structure…';
    try{
      const result=await gateway()({
        action:'analysis',providerPreference:'auto',freeOnly:true,
        system:[
          'Tu es une équipe de développeurs firmware Arduino/C++ expérimentés. Génère un sketch complet adapté au projet et à la carte indiquée.',
          'Retourne UNIQUEMENT un JSON valide : {"code":string,"libraries":string[],"notes":string[]}. Le champ code contient le programme .ino complet avec setup() et loop().',
          'N’invente pas de broches ou de références matérielles non confirmées. Utilise des constantes clairement nommées pour les broches proposées et signale les vérifications dans notes.',
          'Moteurs, pompes et actionneurs : driver externe, alimentation dimensionnée, masse commune quand nécessaire, limites prudentes, watchdog et arrêt sûr. Aucun démarrage automatique à la mise sous tension.',
          'Pour les fonctions critiques temps réel, boucle locale sur le microcontrôleur ; ne dépends pas du cloud, du navigateur ni de la caméra.',
          'N’inclus aucun secret, mot de passe Wi-Fi, jeton API ni donnée personnelle en dur. Les identifiants réseau doivent être fournis localement.',
          'Le code doit être compilable avec la carte et les bibliothèques annoncées ; si une inconnue matérielle empêche un code sûr, refuse de deviner et explique-la dans notes.',
          'Ne prétends pas que le code a été compilé ou testé physiquement.'
        ].join(' '),
        messages:[{role:'user',content:fullProjectBrief()+'\n\nÉcris le sketch final et les bibliothèques requises.'}]
      });
      const raw=verifiedResponseText(result,'la génération du firmware'),sketch=extractSketch(raw);
      if(!validateSketch(sketch.code))throw new Error('Le résultat ne contient pas un sketch .ino complet avec setup() et loop(). Demande une correction ou précise le matériel.');
      state.code=sketch.code;state.libraries=sketch.libraries;
      state.genericDeliverable=false;state.downloadName='elunea-projet-arduino.ino';
      $('v75DeliverableTitle').textContent='Ton programme Arduino';
      $('v75DownloadCode').textContent='Télécharger le fichier .ino';
      $('v75CopyCode').textContent='Copier le code';
      $('v75CodeOutput').textContent=state.code;
      $('v75CodePanel').hidden=false;
      if(status)status.textContent='Code prêt. Il n’a pas encore été compilé ni testé sur une carte.'+(result.verification?.note?' Contrôle qualité : '+result.verification.note:' Contrôle qualité final non confirmé.');
      const notes=sketch.notes.length?'\n\nÀ vérifier :\n'+sketch.notes.join('\n'):'';
      if($('v75UploadStatus'))$('v75UploadStatus').textContent='Bibliothèques : '+(state.libraries.join(', ')||'aucune bibliothèque externe déclarée')+'.'+notes+(result.verification?.note?'\n\nContrôle qualité : '+result.verification.note:'\n\nContrôle qualité final non confirmé.')
      syncUploadActions();
    } finally {
      state.busy=false;
      if(button){button.disabled=false;button.textContent='Régénérer le code';}
    }
  }

  function syncUploadActions() {
    const actions=$('v75UploadActions'),bridge=window.eluneaBridge;
    if(state.genericDeliverable){if(actions)actions.hidden=true;return;}
    const available=!!(bridge&&bridge.isConnected&&bridge.isConnected());
    if(actions)actions.hidden=!available;
    const fqbn=$('v25BridgeFqbn'),port=$('v25BridgePort');
    const compile=$('v75CompileCode'),upload=$('v75UploadCode');
    if(compile)compile.disabled=!available||!state.code||!fqbn||!fqbn.value.trim();
    if(upload)upload.disabled=!state.compiled||!available||!port||!port.value.trim();
    if(!available && $('v75UploadStatus') && state.code && !modeIsSimple()){
      $('v75UploadStatus').textContent='Pour téléverser ce sketch personnalisé, relie le pont Arduino local dans « Configuration avancée » puis détecte la carte et le port.';
    } else if(!available && $('v75UploadStatus') && state.code && modeIsSimple()){
      $('v75UploadStatus').textContent='Le code est prêt. Le téléversement personnalisé nécessite le pont Arduino local, disponible dans le mode avancé. Les paramètres restent masqués en mode simple.';
    }
  }

  async function compileCustomSketch() {
    const bridge=window.eluneaBridge;
    if(!bridge||typeof bridge.compileSketch!=='function'||!bridge.isConnected())throw new Error('Relie d’abord le pont Arduino local en mode avancé.');
    const fqbn=$('v25BridgeFqbn')?.value.trim();
    if(!fqbn)throw new Error('Sélectionne la carte cible dans le pont local.');
    const button=$('v75CompileCode');if(button){button.disabled=true;button.textContent='Compilation…';}
    try{
      const result=await bridge.compileSketch({sketch:state.code,fqbn:fqbn,libraries:state.libraries,filename:'EluneaProjet'});
      if(!result || result.compiled!==true)throw new Error('La compilation n’a pas été confirmée par Arduino CLI.');
      state.compiled=true;
      if($('v75CodeStatus'))$('v75CodeStatus').textContent='Compilation réussie pour '+fqbn+'. Aucun programme n’a encore été téléversé.';
      if($('v75UploadStatus'))$('v75UploadStatus').textContent=String(result.output||'Compilation réussie. Vérifie le câblage avant le téléversement.');
      syncUploadActions();
    } finally {if(button){button.disabled=false;button.textContent='Recompiler le programme';}}
  }

  async function uploadCustomSketch() {
    const bridge=window.eluneaBridge;
    if(!state.compiled)throw new Error('Compile d’abord le sketch.');
    if(!bridge||typeof bridge.uploadSketch!=='function'||!bridge.isConnected())throw new Error('Le pont Arduino local n’est pas relié.');
    const fqbn=$('v25BridgeFqbn')?.value.trim(),port=$('v25BridgePort')?.value.trim();
    if(!fqbn||!port)throw new Error('Sélectionne une carte et un port série dans la configuration avancée.');
    const confirmed=window.confirm('Téléverser le programme personnalisé sur '+fqbn+' via '+port+' ? Débranche les moteurs et les charges, vérifie le câblage et garde un arrêt d’urgence matériel. Le programme embarqué va être remplacé.');
    if(!confirmed)return;
    const button=$('v75UploadCode');if(button){button.disabled=true;button.textContent='Téléversement…';}
    try{
      const result=await bridge.uploadSketch({sketch:state.code,fqbn:fqbn,port:port,libraries:state.libraries,filename:'EluneaProjet'});
      if(!result || result.ok!==true)throw new Error('Le pont n’a pas confirmé le téléversement.');
      if($('v75UploadStatus'))$('v75UploadStatus').textContent='Téléversement terminé. Débranche les actionneurs avant le premier essai et reconnecte la carte pour vérifier ses capacités.';
      state.compiled=false;
    } finally {if(button){button.disabled=false;button.textContent='Téléverser à nouveau';}syncUploadActions();}
  }

  async function startCamera() {
    if(!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!=='function')throw new Error('La caméra nécessite un navigateur compatible et une page HTTPS.');
    stopCamera();
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    state.cameraStream=stream;
    const video=$('v75CameraPreview');video.srcObject=stream;video.hidden=false;await video.play();
    $('v75CameraAnalyze').disabled=false;$('v75CameraStop').disabled=false;$('v75CameraContinuous').disabled=false;
    $('v75CameraStatus').textContent='Caméra active sur cet appareil. Rien n’est envoyé aux IA tant que tu ne demandes pas une analyse ou n’actives pas le suivi périodique.';
    stream.getVideoTracks().forEach(track=>track.addEventListener('ended',stopCamera,{once:true}));
  }

  function stopCamera() {
    if(state.cameraTimer){window.clearInterval(state.cameraTimer);state.cameraTimer=null;}
    const consent=$('v75CameraContinuous');if(consent)consent.checked=false;
    if(state.cameraStream){state.cameraStream.getTracks().forEach(track=>track.stop());state.cameraStream=null;}
    const video=$('v75CameraPreview');if(video){video.pause();video.srcObject=null;video.hidden=true;}
    if($('v75CameraAnalyze'))$('v75CameraAnalyze').disabled=true;
    if($('v75CameraStop'))$('v75CameraStop').disabled=true;
    if($('v75CameraContinuous'))$('v75CameraContinuous').disabled=true;
    if($('v75CameraStatus'))$('v75CameraStatus').textContent='Caméra arrêtée. Aucune image n’est envoyée.';
  }

  async function analyzeCamera() {
    if(state.cameraBusy)return;
    const video=$('v75CameraPreview');
    if(!state.cameraStream||!video||video.readyState<2||!video.videoWidth)throw new Error('Active la caméra et attends son image.');
    state.cameraBusy=true;
    const status=$('v75CameraStatus');if(status)status.textContent='Capture locale et analyse IA en cours…';
    try{
      const canvas=document.createElement('canvas'),scale=Math.min(1,1280/video.videoWidth);
      canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
      canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
      const image=canvas.toDataURL('image/jpeg',.68);
      const result=await gateway()({
        action:'analysis',providerPreference:'auto',freeOnly:true,
        system:'Tu es l’assistant de vision du projet Elunea. Décris uniquement ce qui est réellement visible sur cette image et relie tes observations au type de projet '+String(state.plan?.projectType||'autre')+'. Distingue observation certaine, incertitude et suggestion de correction. Ne prétends pas lire des mesures internes, valeurs électriques, performances ou états invisibles. Ne propose aucune commande physique et ne déclenche rien. Réponds en français, brièvement et concrètement.',
        messages:[{role:'user',content:[{type:'text',text:'Voici une image de la caméra du projet. Compare-la au résumé : '+String(state.plan?.projectSummary||'projet Arduino')+'. Dis-moi ce qui semble fonctionner et ce qui mérite une vérification.'},{type:'image_url',image_url:{url:image}}]}]
      });
      const text=verifiedResponseText(result,'l’analyse visuelle').trim();
      if(!text)throw new Error('Aucune analyse visuelle exploitable retournée.');
      const output=$('v75CameraResult');if(output){output.hidden=false;output.textContent=text.slice(0,7000)+(result.verification?.note?'\n\nContrôle qualité : '+result.verification.note:'\n\nContrôle qualité final non confirmé.');}
      if(status)status.textContent='Image analysée. Prochaine observation selon ton choix.'+(result.verification?.note?' Contrôle qualité : '+result.verification.note:' Contrôle qualité final non confirmé.');
    } finally {state.cameraBusy=false;}
  }

  function toggleCameraMonitoring(enabled) {
    if(state.cameraTimer){window.clearInterval(state.cameraTimer);state.cameraTimer=null;}
    if(!enabled)return;
    if(!state.cameraStream){
      $('v75CameraContinuous').checked=false;
      $('v75CameraStatus').textContent='Active d’abord la caméra, puis autorise le suivi périodique.';
      return;
    }
    $('v75CameraStatus').textContent='Suivi autorisé : une image sera envoyée aux IA toutes les 10 secondes. Tu peux arrêter à tout moment.';
    analyzeCamera().catch(error=>{if($('v75CameraStatus'))$('v75CameraStatus').textContent='Analyse : '+error.message;});
    state.cameraTimer=window.setInterval(()=>{
      if(!state.cameraStream||!$('v75CameraContinuous')?.checked)return;
      if(!state.cameraBusy)analyzeCamera().catch(error=>{if($('v75CameraStatus'))$('v75CameraStatus').textContent='Analyse : '+error.message;});
    },10000);
  }

  function downloadCode() {
    if(!state.code)throw new Error('Génère d’abord le livrable.');
    const name=state.downloadName||'elunea-projet.md';
    const mime=state.genericDeliverable?'text/plain; charset=utf-8':'text/x-arduino; charset=utf-8';
    const blob=new Blob([state.code+'\n'],{type:mime});
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  async function copyCode() {
    if(!state.code)throw new Error('Génère d’abord le livrable.');
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(state.code);
    else throw new Error('Copie indisponible dans ce navigateur. Télécharge le fichier généré.');
    if($('v75CodeStatus'))$('v75CodeStatus').textContent='Code copié.';
  }

  function bindUi() {
    const panel=$('v74ArduinoSimpleStart');if(!panel)return;
    $('v75SendTurn')?.addEventListener('click',()=>{
      const input=$('v75ArduinoInput'),value=String(input?.value||'').trim();
      if(!value){if($('v75ArduinoStatus'))$('v75ArduinoStatus').textContent='Écris ton idée ou ta réponse avant de l’envoyer.';input?.focus();return;}
      askElunea(value).catch(error=>{if($('v75ArduinoStatus'))$('v75ArduinoStatus').textContent='Impossible de continuer : '+error.message;});
    });
    $('v75ArduinoInput')?.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();$('v75SendTurn')?.click();}});
    $('v75GenerateCode')?.addEventListener('click',()=>generateCode().catch(error=>{if($('v75CodeStatus'))$('v75CodeStatus').textContent=error.message;}));
    $('v75Restart')?.addEventListener('click',()=>{
      state.started=false;state.turns=[];state.plan=null;state.code='';state.libraries=[];state.compiled=false;state.genericDeliverable=false;state.downloadName='elunea-projet-arduino.ino';
      renderTranscript();$('v75ArduinoNextActions').hidden=true;$('v75CodePanel').hidden=true;
      $('v75GenerateCode').textContent='Générer le livrable';$('v75DeliverableTitle').textContent='Ton livrable';$('v75DownloadCode').textContent='Télécharger le fichier';$('v75CopyCode').textContent='Copier le contenu';
      $('v75ArduinoInput').value='';$('v75ArduinoInput').placeholder='Exemple : je veux créer un site web, une application ou un robot qui évite les obstacles.';
      $('v75ArduinoQuestionLabel').textContent='Ton idée ou ta réponse';$('v75ArduinoStatus').textContent='Décris ton idée pour commencer.';
      if($('v75SendTurn'))$('v75SendTurn').textContent='Envoyer à Elunea';
    });
    $('v75DownloadCode')?.addEventListener('click',()=>{try{downloadCode();}catch(e){$('v75CodeStatus').textContent=e.message;}});
    $('v75CopyCode')?.addEventListener('click',()=>copyCode().catch(e=>{$('v75CodeStatus').textContent=e.message;}));
    $('v75CompileCode')?.addEventListener('click',()=>compileCustomSketch().catch(e=>{$('v75UploadStatus').textContent=e.message;}));
    $('v75UploadCode')?.addEventListener('click',()=>uploadCustomSketch().catch(e=>{$('v75UploadStatus').textContent=e.message;}));
    $('v75CameraStart')?.addEventListener('click',()=>startCamera().catch(e=>{$('v75CameraStatus').textContent='Caméra indisponible : '+e.message;}));
    $('v75CameraStop')?.addEventListener('click',stopCamera);
    $('v75CameraAnalyze')?.addEventListener('click',()=>analyzeCamera().catch(e=>{$('v75CameraStatus').textContent='Analyse impossible : '+e.message;}));
    $('v75CameraContinuous')?.addEventListener('change',event=>toggleCameraMonitoring(event.target.checked));
    window.addEventListener('elunea:boards-detected',syncUploadActions);
    $('v25BridgeFqbn')?.addEventListener('input',syncUploadActions);
    $('v25BridgePort')?.addEventListener('input',syncUploadActions);
    window.addEventListener('pagehide',stopCamera,{once:true});
    const observer=new MutationObserver(applyDisclosureMode);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    syncUploadActions();
  }

  function init() {
    addStyles();
    if(!ensureUi())return;
    bindUi();
  }

  window.EluneaV75Arduino=Object.freeze({
    parsePayload:parsePayload,
    extractSketch:extractSketch,
    validateSketch:validateSketch,
    limits:Object.freeze({turns:MAX_TURNS,contextCharacters:MAX_CONTEXT,visionIntervalMs:10000})
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();