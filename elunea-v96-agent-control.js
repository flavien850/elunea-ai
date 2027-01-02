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
    capture_camera:'Capturer une image',analyze_camera:'Analyser l’image',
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
  function snapshot() {
    let hardware=null,bridge=false;
    try { hardware=window.eluneaHardware?.getCapabilities?.() || null; } catch (_) {}
    try { bridge=window.eluneaBridge?.isConnected?.() === true; } catch (_) {}
    return {
      secureContext:window.isSecureContext===true,
      browserApis:{
        camera:typeof navigator.mediaDevices?.getUserMedia==='function',
        microphone:typeof navigator.mediaDevices?.getUserMedia==='function',
        bluetoothLE:typeof navigator.bluetooth?.requestDevice==='function',
        usbSerial:typeof navigator.serial?.requestPort==='function'
      },
      connectedBoard:window.eluneaHardware?.isConnected?.()===true?{
        board:text(hardware?.board||'Carte connectée',100),
        protocol:text(hardware?.protocol||'',32),
        commands:Array.isArray(hardware?.commands)?hardware.commands.slice(0,30):[]
      }:null,
      arduinoLocalBridge:bridge,
      wifiDeviceAdapter:false,
      siteAreas:Object.keys(views)
    };
  }
  function systemPrompt() {
    const fence=String.fromCharCode(96).repeat(3);
    return [
      '',
      'CAPACITÉS RÉELLES DE CETTE SESSION ELUNEA (état instantané) :',
      JSON.stringify(snapshot()),
      'Tu peux proposer des actions d’interface via un bloc JSON nommé elunea-actions, uniquement lorsque la personne demande explicitement une opération.',
      'Chaque action sera présentée dans la conversation et attendra un clic de validation. Ne dis jamais qu’elle est effectuée avant le résultat réel.',
      'Format exact :',
      fence+'elunea-actions',
      '{"actions":[{"type":"navigate","view":"atelier","label":"Ouvrir l’Atelier"}]}',
      fence,
      'Types autorisés : navigate(view), create_project(name), create_task(title,detail,status), new_chat, save_current_file, add_current_file_to_zip, open_camera, capture_camera, analyze_camera(prompt), connect_bluetooth, connect_usb, disconnect_device, stop_device.',
      'N’ajoute pas plus de trois actions à la fois. Ne crée aucune action pour une simple question ou une demande de conseil.',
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
      case 'capture_camera':
      case 'connect_bluetooth':
      case 'connect_usb':
      case 'disconnect_device':
      case 'stop_device':
        break;
      case 'analyze_camera':
        action.prompt=text(raw.prompt,400)||'Décris les éléments visibles et les points à vérifier.';break;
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
      const done=action.status==='done',failed=action.status==='error';
      const buttonText=done?'Effectué':failed?'Réessayer':'Confirmer';
      const result=action.result?'<small class="elunea-agent-action-result">'+escapeHtml(action.result)+'</small>':'';
      return '<div class="elunea-agent-action-row"><div class="elunea-agent-action-copy"><b>'+
        escapeHtml(action.label||labels[action.type]||'Action')+'</b>'+result+
        '</div><button type="button" class="elunea-agent-action-button" data-elunea-agent-action="'+
        messageIndex+':'+actionIndex+'"'+(done?' disabled':'')+'>'+buttonText+'</button></div>';
    }).join('');
    return '<section class="elunea-agent-actions" aria-label="Actions proposées par Elunea">'+
      '<div class="elunea-agent-actions-head"><b>Action proposée</b><span>Rien ne se lance sans ton clic.</span></div>'+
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
        if(typeof window.v14StartCamera!=='function')throw new Error('La caméra ELUNEA est indisponible.');
        window.showView?.('devices');await window.v14StartCamera();
        return 'Caméra ouverte. Le navigateur a accordé l’accès.';
      case 'capture_camera':
        if(typeof window.v14CaptureCamera!=='function')throw new Error('La capture caméra est indisponible.');
        window.v14CaptureCamera();return 'Image capturée et affichée dans l’espace Appareils.';
      case 'analyze_camera': {
        if(typeof window.v14AnalyzeImage!=='function')throw new Error('L’analyse d’image ELUNEA est indisponible.');
        if(action.prompt&&$('v14VisionPrompt'))$('v14VisionPrompt').value=action.prompt;
        await window.v14AnalyzeImage();
        const result=text($('v14VisionResult')?.textContent||'',6000);
        if(!result||result==='Aucune analyse.')throw new Error('Aucun résultat d’analyse n’a été reçu.');
        return 'Analyse de la caméra terminée :\n'+result;
      }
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
  window.eluneaAgentControl=Object.freeze({snapshot,systemPrompt,extract,renderActions,executeAction});
})();
