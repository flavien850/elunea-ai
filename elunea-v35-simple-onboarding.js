/* Elunea V35 — beginner-first navigation and Arduino workflow explainer. */
(() => {
  'use strict';
  const MODE_KEY = 'elunea_interface_mode_v56';
  const $ = id => document.getElementById(id);
  const isAdvanced = () => {
    try { return localStorage.getItem(MODE_KEY) === 'advanced'; }
    catch (_) { return false; }
  };
  let mode = isAdvanced() ? 'advanced' : 'simple';
  let modeButton = null;
  let planDownloadUrl = null;

  function setMode(next, announce=true) {
    mode = next === 'advanced' ? 'advanced' : 'simple';
    document.documentElement.classList.toggle('elunea-simple-mode', mode === 'simple');
    if (modeButton) {
      modeButton.textContent = mode === 'simple' ? 'Mode simple · afficher les outils avancés' : 'Mode avancé · revenir au mode simple';
      modeButton.setAttribute('aria-pressed', String(mode === 'advanced'));
      modeButton.setAttribute('aria-label', mode === 'simple' ? 'Afficher tous les menus et réglages avancés' : 'Revenir à la navigation simplifiée');
    }
    try { localStorage.setItem(MODE_KEY, mode); } catch (_) {}
    const status = $('v35ModeStatus');
    if (status) status.textContent = mode === 'simple'
      ? 'Les fonctions principales sont visibles ; les autres restent disponibles en mode avancé.'
      : 'Tous les modules, réglages et options techniques sont accessibles.';
    if (mode === 'simple') {
      const active = document.querySelector('.screen.active')?.id || '';
      if (['screen-team','screen-studio','screen-library','screen-projects','screen-tasks','screen-atelier','screen-providers'].includes(active)) {
        if (typeof window.showView === 'function') window.showView('overview');
      }
    }
  }

  function addStyles() {
    if ($('v35OnboardingStyles')) return;
    const style = document.createElement('style');
    style.id = 'v35OnboardingStyles';
    style.textContent = [
      '.v35-mode-tools{padding:8px 14px 12px}',
      '.v35-mode-tools button{width:100%;white-space:normal;line-height:1.35;min-height:40px;font-size:.82rem}',
      '.v35-mode-status{display:block;color:var(--muted,#aab4c8);font-size:.72rem;line-height:1.4;margin-top:6px}',
      '.v35-start-panel{margin:0 0 18px;padding:clamp(16px,2.4vw,24px)}',
      '.v35-start-panel h2{margin:0 0 6px;font-size:clamp(1.15rem,2vw,1.45rem)}',
      '.v35-start-lead{margin:0 0 16px;color:var(--muted,#aab4c8);max-width:760px;line-height:1.55}',
      '.v35-start-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}',
      '.v35-start-step{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:14px;border:1px solid var(--line,#30394d);border-radius:14px;min-width:0}',
      '.v35-start-step .v35-step-number{font-size:.75rem;letter-spacing:.08em;color:var(--muted,#aab4c8);font-weight:700}',
      '.v35-start-step b{font-size:1rem}',
      '.v35-start-step p{font-size:.88rem;color:var(--muted,#aab4c8);line-height:1.5;margin:0;flex:1}',
      '.v35-start-step button{width:100%;white-space:normal}',
      '.v35-start-discover{display:inline-flex;margin-top:14px;color:var(--accent,#a99aff);font-weight:650;text-underline-offset:3px}',
      '.v35-arduino-help{margin:14px 0;padding:16px;border:1px solid var(--line,#30394d);border-radius:14px;background:var(--panel-soft,rgba(100,120,160,.06))}',
      '.v35-arduino-help h3{margin:0 0 8px}',
      '.v35-arduino-help ol{margin:8px 0 0;padding-left:22px}',
      '.v35-arduino-help li{margin:6px 0;line-height:1.45}',
      '.v35-arduino-help details{margin-top:10px}',
      '.v35-arduino-help summary{cursor:pointer;font-weight:600}',
      '.v35-arduino-note{color:var(--muted,#aab4c8);font-size:.87rem;line-height:1.5}',
      '.v35-start-foot{margin-top:14px;color:var(--muted,#aab4c8);font-size:.8rem;line-height:1.5}',
      '.v36-arduino-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}',
      '.v36-arduino-actions button{flex:1;min-width:190px;white-space:normal}',
      '.v36-ai-note{margin:10px 0;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;line-height:1.5}',
      '#v36PlanDownloadLink{margin:8px 8px 8px 0}',
      'html.elunea-simple-mode #screen-devices .device-grid>.device-panel:not(:first-child),html.elunea-simple-mode #screen-devices>.device-panel:not(#v27ArduinoDesigner),html.elunea-simple-mode #screen-devices .v27-multi-ai-option,html.elunea-simple-mode #screen-devices .v32-board-catalog-tools details{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v25BridgePanel{display:none!important}',
      'html.elunea-simple-mode #sectionToolbar,html.elunea-simple-mode #screen-chat .chat-advanced-disclosure{display:none!important}',
      'html.elunea-simple-mode #screen-overview .hero-actions [data-go="team"],html.elunea-simple-mode #screen-overview .quick-grid [data-go="team"],html.elunea-simple-mode #screen-overview .quick-grid [data-go="studio"],html.elunea-simple-mode #screen-overview .quick-grid [data-go="providers"],html.elunea-simple-mode #screen-overview .v35-advanced-overview,html.elunea-simple-mode #screen-overview .notice-line{display:none!important}',
      'html.elunea-simple-mode [data-nav-group="create"] [data-view="team"],html.elunea-simple-mode [data-nav-group="create"] [data-view="tasks"],html.elunea-simple-mode [data-nav-group="more"] [data-view="providers"],html.elunea-simple-mode [data-nav-group="more"] [data-view="overview"]{display:none!important}',
      '.v35-parler-guide{max-width:980px;margin:10px auto 18px;padding:12px 16px;border:1px solid var(--line,#30394d);border-radius:14px}',
      '.v35-parler-guide summary{cursor:pointer;font-weight:650;line-height:1.45}',
      '.v35-parler-guide-content{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding-top:12px}',
      '.v35-parler-guide-content p{flex-basis:100%;margin:0;color:var(--muted,#aab4c8);font-size:.87rem;line-height:1.5}',
      '.v35-parler-guide-content button{flex:1;min-width:145px;white-space:normal}',
      '@media(max-width:760px){.v35-start-grid{grid-template-columns:1fr}.v35-start-step{padding:13px}.v35-mode-tools{padding:8px 10px 12px}.v35-parler-guide{margin:8px 0 14px}.v35-parler-guide-content{display:grid;grid-template-columns:1fr}}'
    ].join('');
    document.head.append(style);
  }

  function addModeToggle() {
    const host = document.querySelector('.sidebar-bottom');
    if (!host || $('v35ModeTools')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'v35-mode-tools';
    wrapper.id = 'v35ModeTools';
    modeButton = document.createElement('button');
    modeButton.type = 'button';
    modeButton.className = 'btn secondary';
    modeButton.id = 'v35ModeToggle';
    modeButton.addEventListener('click', () => setMode(mode === 'simple' ? 'advanced' : 'simple'));
    const status = document.createElement('small');
    status.className = 'v35-mode-status';
    status.id = 'v35ModeStatus';
    status.setAttribute('role','status');
    wrapper.append(modeButton, status);
    host.prepend(wrapper);
    setMode(mode, false);
  }

  function go(view) {
    if (typeof window.showView === 'function') window.showView(view);
    else document.querySelector('[data-view="' + view + '"]')?.click();
  }

  function addStartPanel() {
    const screen = $('screen-overview');
    if (!screen || $('v35StartPanel')) return;
    const panel = document.createElement('section');
    panel.className = 'panel v35-start-panel';
    panel.id = 'v35StartPanel';
    panel.innerHTML =
      '<span class="eyebrow">BIENVENUE · PARCOURS DÉBUTANT</span>' +
      '<h2>Que souhaites-tu faire ?</h2>' +
      '<p class="v35-start-lead">Commence par une question, un fichier ou un projet. Les outils avancés restent disponibles dans le menu et le mode avancé.</p>' +
      '<div class="v35-start-grid">' +
        '<article class="v35-start-step"><span class="v35-step-number">01 · DISCUTER</span><b>Poser une question</b><p>Parle à Elunea comme à un assistant. Pas de configuration Arduino ni de réglage technique nécessaire.</p><button type="button" class="btn primary" data-v35-go="chat">Ouvrir le Chat</button></article>' +
        '<article class="v35-start-step"><span class="v35-step-number">02 · CRÉER</span><b>Imaginer un projet</b><p>Décris un montage, sélectionne une carte et demande à Elunea de préparer un schéma avec ses composants.</p><button type="button" class="btn secondary" data-v35-go="devices">Créer un montage</button></article>' +
        '<article class="v35-start-step"><span class="v35-step-number">03 · ENRICHIR</span><b>Ajouter une extension</b><p>Ajoute un capteur, un écran, un module radio ou un driver à un plan existant ou à une nouvelle carte.</p><button type="button" class="btn secondary" data-v35-go="extensions">Voir les extensions</button></article>' +
        '<article class="v35-start-step"><span class="v35-step-number">04 · PRODUIRE</span><b>Créer un fichier</b><p>Prépare du texte, du code, un document ou un petit projet exportable.</p><button type="button" class="btn secondary" data-v35-go="studio">Créer un fichier</button></article>' +
      '</div>' +
      '<a class="v35-start-discover" href="./assistant-ia-gratuit.html">Découvrir comment fonctionne le collectif multi-IA →</a>' +
      '<p class="v35-start-foot">Tu peux commencer sans brancher de carte ni installer d’outil supplémentaire. Le mode avancé déverrouille les réglages et collaborations experts.</p>';
    const hero = screen.querySelector('.hero-panel');
    if (hero) hero.insertAdjacentElement('afterend', panel);
    else screen.prepend(panel);
    document.querySelector('#homeProviderList')?.closest('article')?.classList.add('v35-advanced-overview');
    panel.addEventListener('click', event => {
      const button = event.target.closest('[data-v35-go]');
      if (!button) return;
      const destination = button.dataset.v35Go;
      if (destination === 'chat' || destination === 'studio') go(destination);
      else go('devices');
      if (destination === 'extensions') {
        window.setTimeout(() => $('v34ExtensionsPanel')?.scrollIntoView({behavior:'smooth',block:'start'}), 120);
      }
    });
  }

  function addParlerGuide() {
    const screen=$('screen-parler');
    if(!screen || $('v35ParlerGuide')) return;
    const guide=document.createElement('details');
    guide.className='v35-parler-guide';
    guide.id='v35ParlerGuide';
    guide.innerHTML=
      '<summary>Nouveau sur Elunea ? Voir les 3 parcours de démarrage</summary>'+
      '<div class="v35-parler-guide-content">'+
        '<p>Tu peux commencer sans installer d’outil et sans connecter de carte. Choisis simplement ce que tu veux faire.</p>'+
        '<button type="button" class="btn primary" data-v35-go="chat">Discuter avec Elunea</button>'+
        '<button type="button" class="btn secondary" data-v35-go="devices">Concevoir un montage Arduino</button>'+
        '<button type="button" class="btn secondary" data-v35-go="extensions">Ajouter une extension</button>'+
      '</div>';
    const voice=screen.querySelector('.parler-minimal');
    if(voice)voice.insertAdjacentElement('beforebegin',guide);
    else screen.prepend(guide);
    guide.addEventListener('click',event=>{
      const button=event.target.closest('[data-v35-go]');
      if(!button)return;
      const destination=button.dataset.v35Go;
      if(destination==='chat')go('chat');else go('devices');
      if(destination==='extensions'){
        window.setTimeout(()=>$('v34ExtensionsPanel')?.scrollIntoView({behavior:'smooth',block:'start'}),120);
      }
    });
  }

  function addArduinoExplainer() {
    const designer = $('v27ArduinoDesigner');
    if (!designer || $('v35ArduinoHelp')) return;
    const section = document.createElement('section');
    section.className = 'v35-arduino-help';
    section.id = 'v35ArduinoHelp';
    section.innerHTML =
      '<span class="eyebrow">ARDUINO · DÉMARRER SANS INSTALLATION SUPPLÉMENTAIRE</span>' +
      '<h3>Tu n’as pas besoin du pont local pour commencer</h3>' +
      '<p class="v35-arduino-note">Elunea peut préparer ton montage dans le navigateur. Pour les cartes compatibles et déjà équipées du firmware universel Elunea, les commandes habituelles passent directement par USB ou Bluetooth LE, avec validation avant exécution.</p>' +
      '<ol>' +
        '<li><b>Conçois ton montage :</b> décris le projet, choisis la carte et ajoute les extensions nécessaires.</li>' +
        '<li><b>Programme la carte une première fois :</b> ouvre le firmware universel dans l’Arduino IDE que tu possèdes déjà, puis compile et téléverse-le.</li>' +
        '<li><b>Utilise Elunea :</b> reconnecte la carte en USB ou Bluetooth LE. Les commandes prises en charge n’exigent pas de recompiler entre chaque action.</li>' +
      '</ol>' +
      '<div class="v36-arduino-actions">' +
        '<button type="button" class="btn secondary" id="v36OpenAccount">Connexion / compte Elunea</button>' +
        '<button type="button" class="btn secondary" id="v36OpenProviders">Voir les IA disponibles</button>' +
        '<button type="button" class="btn secondary" id="v36ExportPlan">Télécharger le plan IA (.json)</button>' +
      '</div>' +
      '<p class="v36-ai-note" id="v36AiStatus" role="status">Pour utiliser la conception IA, connecte-toi à ton compte Elunea et vérifie qu’au moins un fournisseur est actif dans le Centre des IA.</p>' +
      '<details><summary>IA et téléchargements : quelle est la différence ?</summary>' +
        '<p class="v35-arduino-note">Les IA affichées dans Elunea sont des services hébergés appelés par Internet. Dans cette version, Elunea ne télécharge pas les poids d’un modèle IA sur ton ordinateur ou ton téléphone et ne l’installe pas localement. Un modèle local nécessiterait un moteur local installé et configuré, ce qui n’est pas inclus dans la version web actuelle.</p>' +
        '<p class="v35-arduino-note">Le bouton « Préparer le firmware pour Arduino IDE » télécharge le firmware universel Elunea (ZIP ou fichier .ino). Ce fichier n’est pas le modèle IA et ne constitue pas un sketch personnalisé complet pour chaque capteur. Le schéma SVG, la nomenclature CSV et le plan IA JSON sont des exports distincts.</p>' +
        '<p class="v35-arduino-note">Le bouton « Concevoir et faire vérifier par plusieurs IA » envoie ta description au Chat. Le résultat revient dans la conversation et met à jour le schéma lorsqu’il contient un plan Elunea valide.</p>' +
      '</details>' +
      '<details><summary>Pourquoi existe-t-il un pont local Arduino ?</summary>' +
        '<p class="v35-arduino-note">Le pont local est facultatif. Il sert uniquement à demander depuis Elunea la compilation ou le téléversement sur cet ordinateur. Il nécessite un programme local et Arduino CLI configuré. Tu peux l’ignorer et utiliser l’Arduino IDE manuellement, sans installer ce pont.</p>' +
      '</details>' +
      '<details><summary>Quand faut-il reprogrammer la carte ?</summary>' +
        '<p class="v35-arduino-note">Un nouveau téléversement est nécessaire si tu remplaces le firmware embarqué, ajoutes un pilote logiciel absent du firmware ou modifies le programme qui tourne sur la carte. Changer une consigne déjà prise en charge par le firmware ne demande pas de nouveau flash.</p>' +
      '</details>' +
      '<p class="v35-start-foot">La connexion USB/BLE dépend des fonctions prises en charge par le navigateur, le système et la carte. Vérifie toujours les tensions, alimentations et drivers avant le câblage. L’arrêt logiciel ne remplace pas un arrêt d’urgence matériel.</p>';
    const panel = $('arduinoPlanPanel');
    if (panel) panel.insertAdjacentElement('afterend', section);
    else designer.prepend(section);
  }

  function bindArduinoActions() {
    const accountButton=$('v36OpenAccount');
    const providersButton=$('v36OpenProviders');
    const planButton=$('v36ExportPlan');
    const status=$('v36AiStatus');
    const refreshStatus=()=>{
      const connected=$('authDot')?.classList.contains('ok')===true;
      if(accountButton)accountButton.textContent=connected?'Gérer mon compte Elunea':'Se connecter pour utiliser l’IA';
      if(status)status.textContent=connected
        ? 'Compte Elunea connecté. Ouvre le Centre des IA et vérifie qu’au moins un fournisseur est marqué comme configuré et disponible.'
        : 'Connexion requise : les demandes IA ne fonctionnent pas en mode invité. Connecte-toi, puis vérifie qu’au moins un fournisseur est configuré dans le Centre des IA.';
    };
    accountButton?.addEventListener('click',()=>{
      setMode('advanced');
      if(typeof window.showView==='function')window.showView('settings');
      else document.querySelector('[data-view="settings"]')?.click();
      document.querySelector('[data-settings-tab="account"]')?.click();
      $('authEmail')?.focus();
    });
    providersButton?.addEventListener('click',()=>{
      setMode('advanced');
      if(typeof window.showView==='function')window.showView('providers');
      else document.querySelector('[data-view="providers"]')?.click();
    });
    planButton?.addEventListener('click',()=>{
      let plan=null;
      try{plan=typeof window.eluneaGetRobotPlan==='function'?window.eluneaGetRobotPlan():null;}catch(_){}
      const hasContent=plan&&(
        (Array.isArray(plan.components)&&plan.components.length>0)||
        (Array.isArray(plan.connections)&&plan.connections.length>0)||
        (Array.isArray(plan.actions)&&plan.actions.length>0)
      );
      if(!hasContent){if(status)status.textContent='Aucun plan IA à télécharger pour le moment. Choisis une carte, décris ton montage puis lance « Concevoir et faire vérifier par plusieurs IA ». ';return;}
      if(planDownloadUrl)URL.revokeObjectURL(planDownloadUrl);
      const blob=new Blob([JSON.stringify(plan,null,2)],{type:'application/json;charset=utf-8'});
      planDownloadUrl=URL.createObjectURL(blob);
      let link=$('v36PlanDownloadLink');
      if(!link){
        link=document.createElement('a');
        link.id='v36PlanDownloadLink';
        link.className='btn secondary';
        link.style.display='inline-flex';
        $('v36AiStatus')?.insertAdjacentElement('afterend',link);
      }
      const board=String(plan.board||'elunea').replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'')||'elunea';
      link.href=planDownloadUrl;
      link.download='plan-arduino-'+board+'.json';
      link.textContent='Télécharger le plan JSON';
      link.hidden=false;
      try{link.click();}catch(_){}
      if(status)status.textContent='Plan JSON préparé. Si le téléchargement ne démarre pas, utilise le lien « Télécharger le plan JSON » qui reste affiché.';
    });
    const resetPlanLink=()=>{
      if(planDownloadUrl)URL.revokeObjectURL(planDownloadUrl);
      planDownloadUrl=null;
      $('v36PlanDownloadLink')?.remove();
    };
    window.addEventListener('elunea:robot-plan-updated',resetPlanLink);
    window.addEventListener('elunea:workspace-loaded',refreshStatus);
    const authDot=$('authDot');
    if(authDot&&typeof MutationObserver!=='undefined'){
      const observer=new MutationObserver(refreshStatus);
      observer.observe(authDot,{attributes:true,attributeFilter:['class']});
      window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    }
    window.addEventListener('pagehide',()=>{if(planDownloadUrl)URL.revokeObjectURL(planDownloadUrl);},{once:true});
    refreshStatus();
  }

  function init() {
    addStyles();
    addModeToggle();
    addStartPanel();
    addParlerGuide();
    addArduinoExplainer();
    bindArduinoActions();
    setMode(mode, false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  window.eluneaOnboarding = {
    getMode: () => mode,
    setMode: value => setMode(value),
    showAdvanced: () => setMode('advanced'),
    showSimple: () => setMode('simple'),
    openProviders: () => {setMode('advanced'); if(typeof window.showView==='function')window.showView('providers');},
    openAccount: () => {setMode('advanced'); if(typeof window.showView==='function')window.showView('settings'); document.querySelector('[data-settings-tab="account"]')?.click();}

  };
})();