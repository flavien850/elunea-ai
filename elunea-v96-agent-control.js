/* ELUNEA V96 — permission-based site and device actions from chat. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const views = {
    overview:'Accueil',chat:'Conversation',team:'Équipe',studio:'Programmation',
    library:'Bibliothèque',projects:'Projets',tasks:'Tâches',devices:'Cartes et appareils',
    atelier:'Atelier',providers:'IA disponibles',settings:'Réglages',parler:'Mode vocal'
  };
  const labels = {
    navigate:'Ouvrir',create_project:'Créer le projet',create_task:'Ajouter la tâche',
    new_chat:'Nouvelle conversation',save_current_file:'Enregistrer le fichier actuel',
    add_current_file_to_zip:'Ajouter le fichier à une archive',open_camera:'Ouvrir la caméra',
    connect_bluetooth:'Choisir un appareil Bluetooth LE',connect_usb:'Choisir une carte USB / série',
    disconnect_device:'Déconnecter l’appareil',stop_device:'Envoyer STOP à la carte'
  };
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[char]);
  }
  function text(value,max=500) {
    return typeof value === 'string' ? value.trim().slice(0,max) : '';
  }
  function safeLabel(value,max=100) {
    return text(value,max).replace(/[^A-Za-zÀ-ÿ0-9 ._:/+-]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
  }
  const recentDeviceTelemetry=[];
  window.addEventListener('elunea:device-capabilities',()=>{
    // A new ELUNEA/2 handshake identifies a new active device session.
    recentDeviceTelemetry.length=0;
  });
  window.addEventListener('elunea:device-response',event=>{
    const packet=event?.detail;
    if(!packet||typeof packet!=='object')return;
    if(packet.type==='sensor'){
      const mode=packet.mode==='analog'?'analog':packet.mode==='digital'?'digital':null;
      const pin=String(packet.pin??'').trim();
      const rawValue=String(packet.value??'').trim();
      const numericValue=Number(rawValue);
      if(!mode||!/^[A-Za-z0-9._-]{1,24}$/.test(pin)||!rawValue||
         !/^-?\d+(?:\.\d+)?$/.test(rawValue)||!Number.isFinite(numericValue))return;
      recentDeviceTelemetry.push({type:'sensor',mode,pin,value:numericValue,receivedAt:new Date().toISOString()});
      if(recentDeviceTelemetry.length>12)recentDeviceTelemetry.splice(0,recentDeviceTelemetry.length-12);
    }
  });
  function pinList(value,limit=96){
    if(!Array.isArray(value))return [];
    return value.slice(0,limit).map(item=>{
      if(typeof item==='number'&&Number.isFinite(item))return item;
      if(typeof item==='string')return safeLabel(item,24);
      if(item&&typeof item==='object'){
        const result={};
        if(typeof item.channel==='number'&&Number.isFinite(item.channel))result.channel=item.channel;
        if(typeof item.pin==='number'&&Number.isFinite(item.pin))result.pin=item.pin;
        else if(typeof item.pin==='string')result.pin=safeLabel(item.pin,24);
        if(typeof item.name==='string')result.name=safeLabel(item.name,48);
        return result;
      }
      return null;
    }).filter(Boolean);
  }
  function snapshot() {
    let hardware=null,connection=null,bridge=false;
    try { hardware=window.eluneaHardware?.getCapabilities?.() || null; } catch (_) {}
    try { connection=window.eluneaHardware?.getConnectionInfo?.() || null; } catch (_) {}
    try { bridge=window.eluneaBridge?.isConnected?.() === true; } catch (_) {}
    const connected=window.eluneaHardware?.isConnected?.()===true;
    const now=Date.now();
    const freshTelemetry=connected?recentDeviceTelemetry.filter(item=>{
      const receivedAt=Date.parse(item.receivedAt);
      return Number.isFinite(receivedAt)&&now>=receivedAt&&now-receivedAt<=5*60*1000;
    }).slice(-12):[];
    return {
      secureContext:window.isSecureContext===true,
      browserApis:{
        camera:typeof navigator.mediaDevices?.getUserMedia==='function',
        microphone:typeof navigator.mediaDevices?.getUserMedia==='function',
        bluetoothLE:typeof navigator.bluetooth?.requestDevice==='function',
        usbSerial:typeof navigator.serial?.requestPort==='function'
      },
      connectedBoard:connected?{
        board:safeLabel(connection?.board||hardware?.board||'Carte connectée',100),
        deviceName:safeLabel(connection?.deviceName||'',100)||null,
        transport:safeLabel(connection?.transport||'',48)||'Transport non identifié',
        protocol:safeLabel(hardware?.protocol||connection?.protocol||'',32),
        architecture:safeLabel(hardware?.architecture||'',64)||null,
        commands:Array.isArray(hardware?.commands)?hardware.commands.slice(0,32).map(item=>safeLabel(String(item),32).replace(/[^A-Za-z0-9_+-]/g,'')) : [],
        digitalPins:pinList(hardware?.digitalPins),
        pwmPins:pinList(hardware?.pwmPins),
        analogPins:pinList(hardware?.analogPins,48),
        transports:Array.isArray(hardware?.transports)?hardware.transports.slice(0,8).map(item=>safeLabel(String(item),32)):[]
      }:null,
      recentDeviceTelemetry:freshTelemetry,
      deviceAccessNote:'Les mesures ci-dessus proviennent uniquement des messages reçus du périphérique ELUNEA actuellement connecté. Le BLE pris en charge est le profil UART/NUS configuré ; les autres appareils Bluetooth ne sont pas automatiquement accessibles.',
      arduinoLocalBridge:bridge,
      wifiDeviceAdapter:false,
      siteAreas:Object.keys(views)
    };
  }
  function systemPrompt(context) {
    const fence=String.fromCharCode(96).repeat(3);
    const lastUserMessage=Array.isArray(context)?context.filter(message=>message?.role==='user').slice(-1)[0]:null;
    const userContext=lastUserMessage
      ?String(lastUserMessage.content||'').slice(0,2400)
      :text(context,2400);
    // Only the latest user request may authorize sharing hardware context.
    // Generic words such as "carte", "appareil" or "mesure" are intentionally insufficient.
    const deviceIntent=/\b(bluetooth|ble|usb|uart|arduino|esp32|esp8266|robot(?:ique)?|moteur|servo|capteur|sonde|gpio|broche|stepper|wi-?fi|iot|relais|led|driver|pwm|analogique|numérique)\b/i.test(userContext)||
      /\b(?:carte|appareil|périphérique|objet)\s+(?:électronique|electronique|connecté|connectée|arduino|esp32|esp8266|bluetooth|usb|iot)\b/i.test(userContext);
    const state=snapshot();
    if(!deviceIntent){
      state.connectedBoard=state.connectedBoard?{
        connectionAvailable:true,
        transport:state.connectedBoard.transport
      }:null;
      state.recentDeviceTelemetry=[];
      state.deviceDataSharing='Les informations détaillées de l’appareil et les dernières mesures ne sont pas incluses dans cette requête, car elle ne concerne pas le matériel.';
    }else{
      state.deviceDataSharing='Pour cette demande liée au matériel, l’état de la carte et jusqu’à douze mesures numériques des cinq dernières minutes sont transmis aux fournisseurs IA sollicités avec cette requête. Il ne s’agit pas d’une surveillance continue.';
    }
    return [
      '',
      'CAPACITÉS RÉELLES DE CETTE SESSION ELUNEA (état instantané) :',
      JSON.stringify(state),
      'Tu peux proposer des actions d’interface via un bloc JSON nommé elunea-actions, uniquement lorsque la personne demande explicitement une opération.',
      'Chaque action sera présentée dans la conversation avec deux choix : autoriser une fois ou refuser. Aucun accès durable ni autorisation générale ne peut être déduit d’un clic. Si la personne refuse, l’action ne doit pas être exécutée.',
      'Avant de proposer une action, explique brièvement ce qu’elle fera, quelles données ou quel appareil seront utilisés et pourquoi c’est nécessaire. Ne demande que l’accès strictement utile à cette action.',
      'Ne prétends jamais avoir accès à tous les fichiers, comptes, applications, appareils ou services. Décris l’accès réel disponible dans ce contexte et demande l’autorisation quand une permission du navigateur ou une connexion manque.',
      'La publication en ligne n’est pas encore un type d’action disponible : ne prétends pas pouvoir publier sur GitHub ou une autre plateforme sans connecteur et compte explicitement configurés.',
      'Format exact :',
      fence+'elunea-actions',
      '{"actions":[{"type":"navigate","view":"atelier","label":"Ouvrir l’Atelier"}]}',
      fence,
      'Types autorisés : navigate(view), create_project(name), create_task(title,detail,status), new_chat, save_current_file, add_current_file_to_zip, open_camera, connect_bluetooth, connect_usb, disconnect_device, stop_device.',
      'open_camera ouvre un panneau caméra dans la conversation. La personne choisit elle-même Capturer puis Analyser dans ce panneau ; n’envoie aucune image avant le clic sur Analyser.',
      'N’ajoute pas plus de trois actions à la fois. Ne crée aucune action pour une simple question ou une demande de conseil.',
      'Les mesures récentes, si présentes, sont des observations numériques du périphérique connecté, horodatées à la réception. Exploite-les pour expliquer l’état, détecter une anomalie ou préparer une lecture complémentaire ; ne les présente pas comme des données garanties si elles sont anciennes ou manquantes.',
      'Lorsqu’une demande concerne un appareil, tous les rôles IA reçoivent le même état matériel et les mêmes mesures incluses dans le contexte. Ils peuvent comparer ces observations et proposer une commande compatible ; ils ne peuvent pas lire un appareil non connecté ni un protocole BLE non pris en charge.',
      'Pour les commandes physiques autres que STOP, utilise exclusivement le plan robotique ELUNEA existant et ses contrôles de broches/firmware. Ne contourne jamais sa confirmation.',
      'Caméra et micro : une permission du navigateur est nécessaire. Bluetooth LE et USB série : la personne choisit elle-même l’appareil dans la fenêtre du navigateur. Le Bluetooth pris en charge par ELUNEA est le profil BLE UART/NUS configuré, pas n’importe quel appareil Bluetooth.',
      'Réseau Wi‑Fi : aucun adaptateur générique de découverte ou de commande n’est actuellement connecté. Le pont local existant sert à Arduino CLI ; il ne donne pas accès à tous les objets du réseau. Ne prétends jamais détecter ou contrôler un appareil Wi‑Fi sans adaptateur dédié et autorisé.',
      'N’invente jamais une permission, une connexion, un appareil, un état, une exécution ou une réussite.',
      'Ne propose aucune action de suppression, de changement de compte, de secret, de clé API, de permission de sécurité, de partage ou d’export de données privées.'
    ].join('\n');
  }
  function sanitizeAction(raw) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const type=text(raw.type,50);
    const action={type,label:text(raw.label,80),status:'pending'};
    switch(type) {
      case 'navigate':
        if(!Object.prototype.hasOwnProperty.call(views,raw.view))return null;
        action.view=raw.view;break;
      case 'create_project':
        action.name=text(raw.name,80);if(!action.name)return null;break;
      case 'create_task':
        action.title=text(raw.title,100);
        action.detail=text(raw.detail,500);
        action.taskStatus=['À faire','En cours','En attente','Terminé','Réussie'].includes(raw.status)?raw.status:'À faire';
        if(!action.title)return null;break;
      case 'new_chat':
      case 'save_current_file':
      case 'add_current_file_to_zip':
      case 'open_camera':
      case 'connect_bluetooth':
      case 'connect_usb':
      case 'disconnect_device':
      case 'stop_device':
        break;
      default:return null;
    }
    if(!action.label) {
      action.label=type==='navigate'?labels[type]+' '+views[action.view]
        :type==='create_project'?labels[type]+' : '+action.name
        :type==='create_task'?labels[type]+' : '+action.title
        :labels[type]||'Exécuter';
    }
    return action;
  }
  function extract(content) {
    const source=String(content??'');
    const fence=String.fromCharCode(96).repeat(3);
    const opening=fence+'elunea-actions';
    const start=source.indexOf(opening);
    if(start<0)return {content:source,actions:[]};
    const bodyStart=source.indexOf('\n',start+opening.length);
    const end=source.indexOf(fence,bodyStart+1);
    if(bodyStart<0||end<0)return {content:source,actions:[]};
    const block=source.slice(bodyStart+1,end).trim();
    let actions=[];
    try {
      const parsed=JSON.parse(block);
      if(Array.isArray(parsed?.actions))actions=parsed.actions.map(sanitizeAction).filter(Boolean).slice(0,3);
    } catch (_) {}
    const cleaned=(source.slice(0,start)+source.slice(end+fence.length)).replace(/\n{3,}/g,'\n\n').trim();
    return {content:cleaned,actions};
  }
  function renderActions(actions,messageIndex) {
    if(!Array.isArray(actions)||!actions.length)return '';
    const rows=actions.map((action,actionIndex)=>{
      const done=action.status==='done',rejected=action.status==='rejected',running=action.status==='running',failed=action.status==='error';
      const disabled=done||rejected||running;
      const buttonText=done?'Effectué':rejected?'Refusée':running?'En cours…':failed?'Réessayer':'Autoriser une fois';
      const result=action.result?'<small class="elunea-agent-action-result">'+escapeHtml(action.result)+'</small>':'';
      const key=messageIndex+':'+actionIndex;
      return '<div class="elunea-agent-action-row"><div class="elunea-agent-action-copy"><b>'+
        escapeHtml(action.label||labels[action.type]||'Action')+'</b>'+result+
        '</div><div class="elunea-agent-action-decisions"><button type="button" class="elunea-agent-action-button" data-elunea-agent-action="'+
        key+'"'+(disabled?' disabled':'')+'>'+buttonText+'</button>'+
        (!disabled?'<button type="button" class="elunea-agent-action-decline" data-elunea-agent-action="'+key+'" data-elunea-agent-decision="deny">Refuser</button>':'')+
        '</div></div>';
    }).join('');
    return '<section class="elunea-agent-actions" aria-label="Actions proposées par Elunea">'+
      '<div class="elunea-agent-actions-head"><b>Elunea demande ton autorisation</b><span>Chaque action est ponctuelle. Tu peux la refuser.</span></div>'+
      rows+'</section>';
  }
  async function executeAction(action) {
    if(!action||typeof action!=='object')throw new Error('Action absente ou invalide.');
    switch(action.type) {
      case 'navigate':
        if(!Object.prototype.hasOwnProperty.call(views,action.view))throw new Error('Espace non autorisé.');
        if(typeof window.showView!=='function')throw new Error('Navigation ELUNEA indisponible.');
        window.showView(action.view);return 'Espace « '+views[action.view]+' » ouvert.';
      case 'create_project': {
        const input=$('newProjectName'),button=$('createProject');
        if(!input||!button)throw new Error('Le formulaire de projets est indisponible.');
        input.value=text(action.name,80);button.click();
        if(input.value)throw new Error('Le projet n’a pas été créé.');
        return 'Projet « '+action.name+' » créé.';
      }
      case 'create_task':
        if(typeof window.addTask!=='function')throw new Error('La gestion des tâches est indisponible.');
        window.addTask(text(action.title,100),text(action.detail,500),action.taskStatus||'À faire');
        return 'Tâche « '+action.title+' » ajoutée à l’historique.';
      case 'new_chat': {
        const button=$('newChatBtn');if(!button)throw new Error('La création de conversation est indisponible.');
        button.click();return 'Nouvelle conversation créée.';
      }
      case 'save_current_file': {
        if(typeof window.currentArtifact!=='function'||typeof window.saveCurrentArtifact!=='function')
          throw new Error('L’éditeur de fichiers est indisponible.');
        const file=window.currentArtifact();
        if(!String(file?.content||'').trim())throw new Error('Le fichier actuel est vide.');
        await window.saveCurrentArtifact();
        return 'Fichier « '+text(file.title||file.filename||'sans nom',100)+' » enregistré dans la bibliothèque.';
      }
      case 'add_current_file_to_zip': {
        if(typeof window.currentArtifact!=='function'||typeof window.addCurrentToZip!=='function')
          throw new Error('La préparation d’archive est indisponible.');
        const file=window.currentArtifact();
        if(!String(file?.content||'').trim())throw new Error('Le fichier actuel est vide.');
        window.addCurrentToZip();return 'Fichier ajouté à la file de préparation ZIP.';
      }
      case 'open_camera':
        await openCameraPanel();
        return 'Caméra ouverte dans le panneau de la conversation. Choisis « Capturer », puis « Analyser » lorsque tu es prêt.';
      case 'connect_bluetooth':
        if(typeof navigator.bluetooth?.requestDevice!=='function'||typeof window.v14ConnectBLE!=='function')
          throw new Error('Bluetooth LE non pris en charge par ce navigateur.');
        window.showView?.('devices');await window.v14ConnectBLE();
        return 'Connexion Bluetooth LE établie avec le périphérique choisi.';
      case 'connect_usb':
        if(typeof navigator.serial?.requestPort!=='function'||typeof window.v14Connect!=='function')
          throw new Error('USB série non pris en charge par ce navigateur.');
        window.showView?.('devices');await window.v14Connect();
        return 'Connexion USB / série établie avec la carte choisie.';
      case 'disconnect_device':
        if(typeof window.v14Disconnect==='function')await window.v14Disconnect();
        if(typeof window.v14DisconnectBLE==='function')window.v14DisconnectBLE();
        return 'Demande de déconnexion envoyée.';
      case 'stop_device':
        if(window.eluneaHardware?.isConnected?.()!==true)throw new Error('Aucune carte ELUNEA connectée.');
        await window.eluneaHardware.stop();return 'Commande STOP envoyée à la carte connectée.';
      default:throw new Error('Cette action n’est pas autorisée par ELUNEA.');
    }
  }
  let agentCameraStream=null;
  let agentCameraImage='';
  function closeCameraPanel() {
    if(agentCameraStream){agentCameraStream.getTracks().forEach(track=>track.stop());agentCameraStream=null;}
    agentCameraImage='';
    $('eluneaAgentCamera')?.remove();
  }
  function ensureCameraPanel() {
    let root=$('eluneaAgentCamera');
    if(root)return root;
    root=document.createElement('section');
    root.id='eluneaAgentCamera';
    root.className='elunea-agent-camera-backdrop';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-labelledby','eluneaAgentCameraTitle');
    root.innerHTML=[
      '<div class="elunea-agent-camera-panel">',
      '<header class="elunea-agent-camera-head"><div><span>VISION ELUNEA</span><h2 id="eluneaAgentCameraTitle">Caméra</h2></div><button type="button" class="elunea-agent-camera-close" id="eluneaAgentCameraClose" aria-label="Fermer la caméra">×</button></header>',
      '<video id="eluneaAgentCameraVideo" autoplay playsinline muted></video>',
      '<canvas id="eluneaAgentCameraCanvas" hidden></canvas>',
      '<img id="eluneaAgentCameraPreview" alt="Capture prête à être analysée" hidden>',
      '<div class="elunea-agent-camera-actions"><button type="button" class="elunea-agent-camera-button" id="eluneaAgentCameraCapture">Capturer</button><button type="button" class="elunea-agent-camera-button primary" id="eluneaAgentCameraAnalyze" disabled>Analyser avec Elunea</button></div>',
      '<label class="elunea-agent-camera-prompt" for="eluneaAgentCameraPrompt">Que souhaites-tu vérifier ?</label><textarea id="eluneaAgentCameraPrompt" rows="2" placeholder="Décris ce que tu veux observer…"></textarea>',
      '<p id="eluneaAgentCameraStatus" role="status">La caméra attend ton autorisation.</p>',
      '<div id="eluneaAgentCameraResult" class="elunea-agent-camera-result" hidden></div>',
      '<p class="elunea-agent-camera-note">Aucune image n’est envoyée avant ton clic sur « Analyser avec Elunea ».</p>',
      '</div>'
    ].join('');
    document.body.appendChild(root);
    $('eluneaAgentCameraClose').addEventListener('click',closeCameraPanel);
    $('eluneaAgentCameraCapture').addEventListener('click',()=>{
      try{
        const video=$('eluneaAgentCameraVideo'),canvas=$('eluneaAgentCameraCanvas');
        if(!video?.videoWidth)throw new Error('La vidéo n’est pas encore prête.');
        canvas.width=video.videoWidth;canvas.height=video.videoHeight;
        canvas.getContext('2d').drawImage(video,0,0);
        agentCameraImage=canvas.toDataURL('image/jpeg',.82);
        const preview=$('eluneaAgentCameraPreview');
        preview.src=agentCameraImage;preview.hidden=false;
        $('eluneaAgentCameraAnalyze').disabled=false;
        $('eluneaAgentCameraStatus').textContent='Capture prête. Vérifie l’image puis lance l’analyse.';
      }catch(error){$('eluneaAgentCameraStatus').textContent=error.message;}
    });
    $('eluneaAgentCameraAnalyze').addEventListener('click',async()=>{
      const button=$('eluneaAgentCameraAnalyze'),status=$('eluneaAgentCameraStatus'),resultNode=$('eluneaAgentCameraResult');
      if(!agentCameraImage){status.textContent='Capture une image avant de lancer l’analyse.';return;}
      if(typeof window.eluneaV44Gateway!=='function'){status.textContent='La passerelle IA est indisponible.';return;}
      button.disabled=true;button.textContent='Analyse en cours…';status.textContent='Elunea analyse la capture…';
      try{
        const prompt=text($('eluneaAgentCameraPrompt')?.value,400)||'Décris les éléments visibles et les points à vérifier.';
        const result=await window.eluneaV44Gateway({
          action:'analysis',providerPreference:'auto',freeOnly:true,
          system:'Tu es Elunea, un assistant de vision prudent. Décris uniquement ce qui est visible, distingue les faits des hypothèses et signale les limites de l’image. Réponds en français.',
          messages:[{role:'user',content:[
            {type:'text',text:prompt},
            {type:'image_url',image_url:{url:agentCameraImage}}
          ]}]
        });
        const verified=['cross_checked','reviewed_with_caveats'].includes(result.verification?.status);
        if(!verified)throw new Error(result.verification?.note||'Analyse suspendue : le contrôle indépendant est incomplet. Aucune conclusion non vérifiée ne sera affichée.');
        const outputs=(result.outputs||[]).filter(item=>text(item.text,6000));
        const answer=text(result.synthesis||result.text||outputs.map(item=>item.text).join('\n\n'),6000);
        if(!answer)throw new Error('Aucun résultat d’analyse exploitable n’a été reçu.');
        resultNode.textContent=answer;resultNode.hidden=false;
        status.textContent='Analyse terminée et contrôlée. La réponse a été ajoutée à cette conversation.';
        if(typeof window.addMessage==='function'){
          window.addMessage('assistant',answer,{agentName:'Elunea · analyse caméra relue',provider:result.synthesisProvider||result.provider||'vision',verificationNote:result.verification?.note||''});
          if(typeof window.saveCurrentChatToCloud==='function')window.saveCurrentChatToCloud().catch(error=>console.warn('Camera analysis sync:',error));
        }
      }catch(error){status.textContent='Analyse impossible : '+String(error?.message||error).slice(0,350);}
      finally{button.disabled=!agentCameraImage;button.textContent='Analyser avec Elunea';}
    });
    root.addEventListener('click',event=>{if(event.target===root)closeCameraPanel();});
    root.addEventListener('keydown',event=>{if(event.key==='Escape')closeCameraPanel();});
    return root;
  }
  async function openCameraPanel() {
    if(!window.isSecureContext||typeof navigator.mediaDevices?.getUserMedia!=='function')
      throw new Error('La caméra nécessite HTTPS et un navigateur compatible.');
    closeCameraPanel();
    ensureCameraPanel();
    try{
      agentCameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      const video=$('eluneaAgentCameraVideo');video.srcObject=agentCameraStream;
      await video.play();
      $('eluneaAgentCameraStatus').textContent='Caméra active sur cet appareil. Fais une capture quand tu es prêt.';
      return true;
    }catch(error){
      closeCameraPanel();
      throw new Error('Accès à la caméra refusé ou indisponible : '+String(error?.message||error));
    }
  }
  window.addEventListener('pagehide',closeCameraPanel);

  window.eluneaAgentControl=Object.freeze({snapshot,systemPrompt,extract,renderActions,executeAction});
})();
