/* Elunea V97 — three clear spaces: voice home, AI workspace, complete settings. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ROOT_VIEWS = new Set(['overview','chat','settings']);
  const WORK_VIEWS = ['team','studio','atelier','library','projects','tasks','music'];
  const SETTINGS_VIEWS = ['providers','devices'];
  const WORK_LABELS = {
    team:'Équipe IA',studio:'Création & programmation',atelier:'Atelier intelligent',
    library:'Mes fichiers',projects:'Projets',tasks:'Tâches et suivi',music:'Musique & montre'
  };
  const legacyShowView = typeof window.showView === 'function' ? window.showView.bind(window) : null;
  let activeWorkView = '';
  let lastSettingsTab = 'ai';
  let historyButton = null;
  let modelViewerBound = false;

  function moveLegacyScreens() {
    const chat=$('screen-chat'),settings=$('screen-settings'),layout=chat?.querySelector('.chat-layout');
    const host=document.createElement('div');
    host.id='v97WorkspacePanels';host.className='v97-workspace-panels';host.hidden=true;
    if(chat&&layout&&!$('v97WorkspacePanels'))layout.insertAdjacentElement('afterend',host);
    for(const name of WORK_VIEWS){
      const section=$('screen-'+name);
      if(!section||section.dataset.v97Moved==='true')continue;
      section.classList.remove('screen','active');section.classList.add('v97-work-panel');
      section.hidden=true;section.dataset.v97Moved='true';host.append(section);
    }
    const grid=settings?.querySelector('.settings-grid');
    for(const name of SETTINGS_VIEWS){
      const section=$('screen-'+name);
      if(!section||section.dataset.v97Moved==='true')continue;
      section.classList.remove('screen','active');section.classList.add('settings-panel','v97-settings-full-panel');
      section.dataset.settingsPanel=name==='providers'?'ai':'devices';
      section.hidden=true;section.dataset.v97Moved='true';grid?.append(section);
    }
    $('screen-parler')?.remove();
  }

  function buildSettingsTabs() {
    const nav=document.querySelector('#screen-settings .settings-subnav');
    const grid=document.querySelector('#screen-settings .settings-grid');
    if(!nav||!grid)return;
    const label=(key,value)=>{const n=nav.querySelector('[data-settings-tab="'+key+'"]');if(n)n.textContent=value;};
    label('ai','IA & modèles');label('agents','Spécialistes');label('policy','Sécurité & coûts');
    const addTab=(name,text)=>{
      if(nav.querySelector('[data-settings-tab="'+name+'"]'))return;
      const button=document.createElement('button');button.type='button';button.className='settings-subnav-item';
      button.dataset.settingsTab=name;button.setAttribute('role','tab');button.setAttribute('aria-selected','false');
      button.textContent=text;nav.append(button);
    };
    addTab('devices','Appareils');addTab('permissions','Autorisations');
    if(!$('v97PermissionsPanel')){
      const panel=document.createElement('article');
      panel.id='v97PermissionsPanel';panel.className='panel settings-panel v97-permissions-panel';
      panel.dataset.settingsPanel='permissions';panel.hidden=true;
      panel.innerHTML=[
        '<span class="eyebrow">ACCÈS SOUS TON CONTRÔLE</span><h3>Autorisations d’Elunea</h3>',
        '<p>Elunea ne reçoit pas un accès général à ton appareil. Lorsqu’une action a besoin d’une permission, elle t’explique pourquoi et te demande ton accord pour cette action. Tu peux toujours refuser.</p>',
        '<div class="v97-permission-grid">',
        '<section><b>🎙 Microphone</b><p>Utilisé quand tu touches le logo vocal ou le bouton de dictée. La permission est demandée par le navigateur.</p><span class="v97-permission-tag">À la demande</span></section>',
        '<section><b>📷 Caméra</b><p>Ouverture après confirmation. L’image n’est transmise à l’IA qu’après ton clic sur « Analyser ».</p><span class="v97-permission-tag">Capture confirmée</span></section>',
        '<section><b>📁 Fichiers</b><p>Elunea lit les fichiers que tu sélectionnes ou joins. Elle ne parcourt pas le disque de manière autonome.</p><span class="v97-permission-tag">Sélection manuelle</span></section>',
        '<section><b>🔵 Bluetooth & montre</b><p>Pour la GEKO WATCH 2 PRO, active le Bluetooth et associe la montre dans GloryFIT. Elunea transmet les commandes du lecteur du téléphone ; le site ne peut pas allumer seul la radio Bluetooth. Le BLE UART/NUS reste réservé aux appareils compatibles ELUNEA.</p><span class="v97-permission-tag">Accord dans le système et GloryFIT</span></section>',
        '<section><b>🔌 USB / série</b><p>Tu sélectionnes le port dans le navigateur. Les commandes matérielles sensibles gardent leur confirmation.</p><span class="v97-permission-tag">Port choisi par toi</span></section>',
        '<section><b>🌐 Publication en ligne</b><p>GitHub et les plateformes de déploiement nécessitent une connexion dédiée et une autorisation séparée. Aucun compte de publication n’est connecté ici.</p><span class="v97-permission-tag pending">Connexion à configurer</span></section>',
        '</div><p class="tiny-note">« Autoriser une fois » ne signifie jamais « accès permanent ». Tu peux aussi révoquer les permissions dans les paramètres de ton navigateur.</p>',
        '<p class="tiny-note" id="v97DevicePermissionStatus" role="status">État des appareils : non vérifié dans cette session.</p>'
      ].join('');
      grid.append(panel);
    }
  }

  function selectSettingsTab(name) {
    const allowed=['account','ai','policy','agents','data','devices','permissions'];
    const target=allowed.includes(name)?name:'ai';lastSettingsTab=target;
    document.querySelectorAll('[data-settings-tab]').forEach(button=>{
      const active=button.dataset.settingsTab===target;
      button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));
    });
    document.querySelectorAll('#screen-settings [data-settings-panel]').forEach(panel=>{panel.hidden=panel.dataset.settingsPanel!==target;});
    if(target==='devices'){try{window.updateV14SerialCapability?.();}catch(_){}updateDevicePermissionStatus();}
    if(target==='ai'){try{window.renderProviders?.();}catch(_){}}
  }

  function updateDevicePermissionStatus() {
    const node=$('v97DevicePermissionStatus');if(!node)return;
    let connection=null;try{connection=window.eluneaHardware?.getConnectionInfo?.()||null;}catch(_){}
    node.textContent=connection?.connected
      ?'Appareil connecté : '+String(connection.deviceName||connection.board||'appareil ELUNEA')+' · '+String(connection.transport||'connexion active')+'.'
      :'Aucun appareil ELUNEA connecté actuellement. Les autorisations sont demandées seulement lorsque tu choisis de connecter un appareil.';
  }

  function buildChatTools() {
    const chat=$('screen-chat'),layout=chat?.querySelector('.chat-layout'),head=chat?.querySelector('.chat-head');
    if(!chat||!layout||!head)return;
    let tools=$('v97WorkspaceTools');
    if(!tools){
      tools=document.createElement('div');tools.id='v97WorkspaceTools';tools.className='v97-workspace-tools';
      tools.setAttribute('aria-label','Outils de l’espace de travail');
      tools.innerHTML=[
        '<span class="v97-tools-label">OUTILS</span><strong id="v97WorkTitle" class="v97-work-title" hidden></strong>',
        '<button type="button" data-view="studio">⌘ Programmation & fichiers</button>',
        '<button type="button" data-view="atelier">✧ Création & 3D</button>',
        '<button type="button" data-view="devices">⌁ Arduino & appareils</button>',
        '<button type="button" data-view="projects">◇ Projets</button>',
        '<button type="button" data-view="music">♫ Musique & montre</button>',
        '<button type="button" data-view="team">◈ Équipe IA</button>'
      ].join('');
      layout.insertAdjacentElement('beforebegin',tools);
    }
    if(!tools)return;
    if(!$('v97ChatAnalysisMode')){
      const mode=document.createElement('label');mode.id='v97ChatAnalysisMode';mode.className='v97-analysis-mode';
      mode.innerHTML='<input id="v97AnalysisToggle" type="checkbox"><span><b>Analyse approfondie</b><small>Plus de vérifications, de confrontations et de détails.</small></span>';
      chat.querySelector('.chat-head-actions')?.prepend(mode);
      const select=$('chatMode');
      const collectiveReady=typeof window.getSelectedAgents==='function'?window.getSelectedAgents().length>0:typeof getSelectedAgents==='function'&&getSelectedAgents().length>0;
      const analysis=$('settingsDefaultChatMode')?.value==='analysis'||!collectiveReady;
      if(select)select.value=analysis?'analysis':'team';
      $('v97AnalysisToggle').checked=analysis;
      $('v97AnalysisToggle').addEventListener('change',()=>{
        if(select)select.value=$('v97AnalysisToggle').checked?'analysis':'team';updateModeHint();
      });
      select?.addEventListener('change',()=>{$('v97AnalysisToggle').checked=select.value==='analysis';updateModeHint();});
      updateModeHint();
    }
    if(historyButton&&historyButton.parentElement!==tools){
      historyButton.textContent='Historique';historyButton.title='Afficher les conversations précédentes';
      historyButton.setAttribute('aria-label','Afficher les conversations précédentes');
      historyButton.classList.add('v97-history-access');tools.append(historyButton);
    }
    if(!$('v97NewConversation')){
      const button=document.createElement('button');button.id='v97NewConversation';button.type='button';
      button.className='v97-new-conversation';button.textContent='+ Nouvelle discussion';
      button.addEventListener('click',()=>$('newChatBtn')?.click());tools.append(button);
    }
    if(!$('v97ReturnToChat')){
      const button=document.createElement('button');button.id='v97ReturnToChat';button.type='button';
      button.className='v97-return-chat';button.textContent='← Retour au chat';button.hidden=true;
      button.addEventListener('click',()=>window.showView('chat'));tools.append(button);
    }
  }

  function updateModeHint() {
    const select=$('chatMode'),hint=$('chatModeInfo');if(!select||!hint)return;
    hint.textContent=select.value==='analysis'
      ?'Analyse approfondie : Elunea élargit la comparaison multi-IA, recherche les contradictions et exige une relecture avant de présenter la synthèse.'
      :'Mode collectif : Elunea choisit les spécialistes utiles, répartit la mission, rassemble leurs résultats et te présente une seule réponse.';
  }

  function buildNavigation() {
    const header=document.querySelector('.topbar');if(!header||header.dataset.v97Mounted==='true')return;
    historyButton=$('sidebarToggle');
    const title=$('pageTitle'),toolbar=$('sectionToolbar');
    header.replaceChildren();header.classList.add('v97-topbar');
    const brand=document.createElement('a');brand.className='v97-brand';brand.href='#screen-overview';
    brand.dataset.go='overview';brand.setAttribute('aria-label','Accueil ELUNEA');
    brand.innerHTML='<span class="v97-brand-mark"><img src="./elunea-icon-192.png" alt=""></span><span>ELUNEA</span>';
    const nav=document.createElement('nav');nav.className='v97-main-nav';nav.setAttribute('aria-label','Trois espaces principaux');
    [['overview','Accueil'],['chat','Discuter'],['settings','Paramètres']].forEach(([view,label])=>{
      const button=document.createElement('button');button.type='button';button.dataset.view=view;
      button.textContent=label;button.className='v97-main-nav-item';nav.append(button);
    });
    const hidden=document.createElement('div');hidden.hidden=true;if(title)hidden.append(title);if(toolbar)hidden.append(toolbar);
    header.append(brand,nav,hidden);header.dataset.v97Mounted='true';
    $('topSettings')?.remove();
  }

  function syncNavigation(name) {
    document.querySelectorAll('.v97-main-nav [data-view]').forEach(button=>{
      const active=button.dataset.view===name;button.classList.toggle('active',active);
      if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
    if(name!=='chat'&&$('v97ReturnToChat'))$('v97ReturnToChat').hidden=true;
  }

  function showMain(name) {
    activeWorkView='';
    const layout=$('screen-chat')?.querySelector('.chat-layout'),host=$('v97WorkspacePanels');
    if(layout)layout.hidden=false;
    if(host){host.hidden=true;host.querySelectorAll('.v97-work-panel').forEach(panel=>{panel.hidden=true;});}
    if($('v97ReturnToChat'))$('v97ReturnToChat').hidden=true;
    if(legacyShowView)legacyShowView(name);else document.querySelectorAll('.screen').forEach(node=>node.classList.toggle('active',node.id==='screen-'+name));
    if(name==='settings')selectSettingsTab(lastSettingsTab);
    if($('v97WorkTitle')){$('v97WorkTitle').hidden=true;$('v97WorkTitle').textContent='';}
    syncNavigation(name);
  }

  function showWorkPanel(name) {
    const section=$('screen-'+name),host=$('v97WorkspacePanels'),layout=$('screen-chat')?.querySelector('.chat-layout');
    if(!section||!host||!WORK_VIEWS.includes(name)){showMain('chat');return;}
    showMain('chat');if(layout)layout.hidden=true;host.hidden=false;section.hidden=false;
    activeWorkView=name;if($('pageTitle'))$('pageTitle').textContent=WORK_LABELS[name]||'Espace de travail';
    if($('v97WorkTitle')){$('v97WorkTitle').textContent=WORK_LABELS[name]||'Espace de travail';$('v97WorkTitle').hidden=false;}
    if($('v97ReturnToChat'))$('v97ReturnToChat').hidden=false;
    document.querySelectorAll('#v97WorkspaceTools [data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view===name));
  }

  function routeView(name) {
    if(name==='parler')return showMain('overview');
    if(ROOT_VIEWS.has(name))return showMain(name);
    if(SETTINGS_VIEWS.includes(name)){showMain('settings');selectSettingsTab(name==='devices'?'devices':'ai');return;}
    if(WORK_VIEWS.includes(name))return showWorkPanel(name);
    if(legacyShowView)return legacyShowView(name);
    showMain('chat');
  }

  function prepareHomeReply() {
    const home=$('v94Home');if(!home||$('v97HomeReply'))return;
    const reply=document.createElement('div');reply.id='v97HomeReply';reply.className='v97-home-reply';
    reply.setAttribute('aria-live','polite');reply.hidden=true;home.append(reply);
    const root=$('chatMessages');if(!root||home.dataset.v97ReplyObserver==='true')return;
    home.dataset.v97ReplyObserver='true';
    const update=()=>{
      const messages=root.querySelectorAll('.message:not(.user) .message-body'),last=messages[messages.length-1];
      if(!last){reply.textContent='';reply.hidden=true;return;}
      const value=String(last.innerText||last.textContent||'').trim();
      if(!value){reply.textContent='';reply.hidden=true;return;}
      reply.textContent=value.length>2400?value.slice(0,2397)+'…':value;reply.hidden=false;
    };
    const observer=new MutationObserver(update);observer.observe(root,{childList:true,subtree:true,characterData:true});
    update();window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
  }

  function bindSettingsTabs() {
    document.querySelectorAll('[data-settings-tab]').forEach(button=>{
      button.addEventListener('click',()=>selectSettingsTab(button.dataset.settingsTab));
    });
  }

  function enhance3DPreview() {
    const panel=$('eluneaChatPreview'),stage=panel?.querySelector('.elunea-chat-preview-stage');
    const tabs=panel?.querySelector('.elunea-chat-preview-tabs'),selector=panel?.querySelector('[data-artifact-select]');
    if(!panel||!stage||!tabs||!selector||modelViewerBound)return;modelViewerBound=true;
    const button=document.createElement('button');button.type='button';button.id='v97Preview3DButton';
    button.textContent='3D';button.hidden=true;button.setAttribute('aria-pressed','false');tabs.append(button);
    const modelStage=document.createElement('div');modelStage.id='v97ModelStage';modelStage.className='v97-model-stage';
    modelStage.hidden=true;modelStage.innerHTML='<p class="v97-model-status" role="status">Préparation du modèle 3D…</p><div class="v97-model-canvas" id="v97ModelCanvas"></div>';
    stage.append(modelStage);
    const sourceView=panel.querySelector('[data-preview-view]'),codeView=panel.querySelector('[data-code-view]');
    let signature='';
    function selectedArtifact(){
      const chat=typeof window.currentChat==='function'?window.currentChat():null;
      const last=[...(chat?.messages||[])].reverse().find(item=>item.role==='assistant');
      if(!last||!window.eluneaV50ChatWorkspace?.extractArtifacts)return null;
      const files=window.eluneaV50ChatWorkspace.extractArtifacts(last.content||'');
      return files[Math.max(0,Math.min(files.length-1,Number(selector.value)||0))]||null;
    }
    function is3D(file){return !!file&&['glb','gltf','stl','obj','ply','fbx','3mf'].includes(String(file.ext||'').toLowerCase());}
    function hide3D(){
      modelStage.hidden=true;sourceView.hidden=false;
      if(codeView?.dataset.v50HiddenBy3D==='true'){codeView.hidden=false;delete codeView.dataset.v50HiddenBy3D;}
      button.setAttribute('aria-pressed','false');
    }
    function decodeBase64(value){
      const raw=String(value||'').replace(/^data:[^,]*;base64,/i,'').replace(/\s+/g,'');
      if(!raw||raw.length>12000000||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(raw))
        throw new Error('Données 3D Base64 invalides ou supérieures à 9 Mo.');
      const binary=atob(raw),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;
    }
    async function show3D(){
      const file=selectedArtifact();if(!is3D(file))return;
      sourceView.hidden=true;if(codeView){codeView.hidden=true;codeView.dataset.v50HiddenBy3D='true';}
      modelStage.hidden=false;button.setAttribute('aria-pressed','true');
      const status=modelStage.querySelector('.v97-model-status'),canvas=$('v97ModelCanvas');
      const nextSignature=file.filename+':'+file.content.length+':'+file.content.slice(0,60);
      if(nextSignature===signature)return;signature=nextSignature;status.textContent='Chargement de '+file.filename+'…';canvas.replaceChildren();
      try{
        if(!window.eluneaV42Performance?.ensureUniversalViewer)throw new Error('Visualiseur 3D indisponible.');
        const viewer=await window.eluneaV42Performance.ensureUniversalViewer();
        if(typeof viewer.clear==='function')await viewer.clear(canvas);
        const value=String(file.content||'').trim();
        if(/^https:\/\//i.test(value))await viewer.loadUrl(value,canvas);
        else{
          const ext=String(file.ext||'bin').toLowerCase();
          const isBase64=String(file.language||'').toLowerCase()==='base64'||/^data:[^,]+;base64,/i.test(value);
          const bytes=isBase64?decodeBase64(value):new TextEncoder().encode(value);
          const binaryFile=new File([bytes],file.filename||('modele.'+ext),{type:'application/octet-stream'});
          await viewer.loadFile(binaryFile,canvas);
        }
        status.textContent=file.filename+' · aperçu 3D chargé.';
      }catch(error){status.textContent='Aperçu 3D impossible : '+String(error?.message||error);}
    }
    function sync(){
      const file=selectedArtifact();button.hidden=!is3D(file);
      if(button.hidden&&!modelStage.hidden)hide3D();
      if(is3D(file))show3D();
    }
    button.addEventListener('click',show3D);
    selector.addEventListener('change',()=>{hide3D();sync();});
    tabs.querySelectorAll('button[data-tab]').forEach(tab=>tab.addEventListener('click',hide3D));
    panel.querySelector('[data-action="close"]')?.addEventListener('click',hide3D);
    const observer=new MutationObserver(sync);observer.observe(selector,{childList:true,subtree:true});sync();
  }

  function init() {
    historyButton=$('sidebarToggle');
    moveLegacyScreens();buildSettingsTabs();buildChatTools();buildNavigation();bindSettingsTabs();
    prepareHomeReply();enhance3DPreview();
    document.querySelectorAll('[data-settings-tab]').forEach(button=>button.addEventListener('click',()=>selectSettingsTab(button.dataset.settingsTab)));
    window.showView=routeView;
    if(typeof window.handleNavigationClick==='function')document.removeEventListener('click',window.handleNavigationClick,true);
    document.addEventListener('click',event=>{
      const target=event.target?.closest?.('[data-view],[data-go],a.brand');if(!target)return;
      const name=target.dataset.view||target.dataset.go||(target.matches('a.brand')?'overview':'');
      if(!name)return;event.preventDefault();routeView(name);
    },true);
    $('screen-chat')?.classList.add('v97-three-screen-chat');
    showMain('overview');
    if($('chatMode'))$('chatMode').value=$('v97AnalysisToggle')?.checked?'analysis':'team';
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.EluneaV97=Object.freeze({version:'97.0',show:routeView,openChat:()=>routeView('chat'),openSettings:(tab='ai')=>{routeView('settings');selectSettingsTab(tab);}});
})();