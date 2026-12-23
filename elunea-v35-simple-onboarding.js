/* Elunea V35 — beginner-first navigation and Arduino workflow explainer. */
(() => {
  'use strict';
  const MODE_KEY = 'elunea_interface_mode_v35';
  const $ = id => document.getElementById(id);
  const isAdvanced = () => {
    try { return localStorage.getItem(MODE_KEY) === 'advanced'; }
    catch (_) { return false; }
  };
  let mode = isAdvanced() ? 'advanced' : 'simple';
  let modeButton = null;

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
      '.v35-start-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
      '.v35-start-step{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:14px;border:1px solid var(--line,#30394d);border-radius:14px;min-width:0}',
      '.v35-start-step .v35-step-number{font-size:.75rem;letter-spacing:.08em;color:var(--muted,#aab4c8);font-weight:700}',
      '.v35-start-step b{font-size:1rem}',
      '.v35-start-step p{font-size:.88rem;color:var(--muted,#aab4c8);line-height:1.5;margin:0;flex:1}',
      '.v35-start-step button{width:100%;white-space:normal}',
      '.v35-arduino-help{margin:14px 0;padding:16px;border:1px solid var(--line,#30394d);border-radius:14px;background:var(--panel-soft,rgba(100,120,160,.06))}',
      '.v35-arduino-help h3{margin:0 0 8px}',
      '.v35-arduino-help ol{margin:8px 0 0;padding-left:22px}',
      '.v35-arduino-help li{margin:6px 0;line-height:1.45}',
      '.v35-arduino-help details{margin-top:10px}',
      '.v35-arduino-help summary{cursor:pointer;font-weight:600}',
      '.v35-arduino-note{color:var(--muted,#aab4c8);font-size:.87rem;line-height:1.5}',
      '.v35-start-foot{margin-top:14px;color:var(--muted,#aab4c8);font-size:.8rem;line-height:1.5}',
      'html.elunea-simple-mode #nav-group-chat [data-view="team"],html.elunea-simple-mode #nav-group-chat [data-view="studio"],html.elunea-simple-mode #nav-group-chat [data-view="library"],html.elunea-simple-mode #nav-group-chat [data-view="projects"],html.elunea-simple-mode #nav-group-chat [data-view="tasks"],html.elunea-simple-mode #nav-group-arduino [data-view="atelier"],html.elunea-simple-mode #nav-group-settings [data-view="providers"],html.elunea-simple-mode #nav-group-settings [data-view="settings"]{display:none!important}',
      'html.elunea-simple-mode #screen-devices .device-grid>.device-panel:not(:first-child),html.elunea-simple-mode #screen-devices>.device-panel:not(#v27ArduinoDesigner),html.elunea-simple-mode #screen-devices .v27-multi-ai-option,html.elunea-simple-mode #screen-devices .v32-board-catalog-tools details{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v25BridgePanel{display:none!important}',
      'html.elunea-simple-mode #sectionToolbar,html.elunea-simple-mode #screen-chat .chat-advanced-disclosure,html.elunea-simple-mode #screen-parler .quick-extra-options{display:none!important}',
      'html.elunea-simple-mode #screen-overview .hero-actions [data-go="team"],html.elunea-simple-mode #screen-overview .quick-grid [data-go="team"],html.elunea-simple-mode #screen-overview .quick-grid [data-go="studio"],html.elunea-simple-mode #screen-overview .quick-grid [data-go="providers"],html.elunea-simple-mode #screen-overview .v35-advanced-overview,html.elunea-simple-mode #screen-overview .notice-line{display:none!important}',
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
      '<p class="v35-start-lead">Commence par une action simple. Tu pourras activer le mode avancé à tout moment pour retrouver tous les menus, les modèles IA et les réglages techniques.</p>' +
      '<div class="v35-start-grid">' +
        '<article class="v35-start-step"><span class="v35-step-number">01 · DISCUTER</span><b>Poser une question</b><p>Parle à Elunea comme à un assistant. Pas de configuration Arduino ni de réglage technique nécessaire.</p><button type="button" class="btn primary" data-v35-go="chat">Ouvrir le Chat</button></article>' +
        '<article class="v35-start-step"><span class="v35-step-number">02 · CRÉER</span><b>Imaginer un projet</b><p>Décris un montage, sélectionne une carte et demande à Elunea de préparer un schéma avec ses composants.</p><button type="button" class="btn secondary" data-v35-go="devices">Créer un montage</button></article>' +
        '<article class="v35-start-step"><span class="v35-step-number">03 · ENRICHIR</span><b>Ajouter une extension</b><p>Ajoute un capteur, un écran, un module radio ou un driver à un plan existant ou à une nouvelle carte.</p><button type="button" class="btn secondary" data-v35-go="extensions">Voir les extensions</button></article>' +
      '</div>' +
      '<p class="v35-start-foot">Conseil : tu peux commencer sans brancher de carte et sans installer d’outil supplémentaire.</p>';
    const hero = screen.querySelector('.hero-panel');
    if (hero) hero.insertAdjacentElement('afterend', panel);
    else screen.prepend(panel);
    document.querySelector('#homeProviderList')?.closest('article')?.classList.add('v35-advanced-overview');
    panel.addEventListener('click', event => {
      const button = event.target.closest('[data-v35-go]');
      if (!button) return;
      const destination = button.dataset.v35Go;
      if (destination === 'chat') go('chat');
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

  function init() {
    addStyles();
    addModeToggle();
    addStartPanel();
    addParlerGuide();
    addArduinoExplainer();
    setMode(mode, false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  window.eluneaOnboarding = {
    getMode: () => mode,
    setMode: value => setMode(value),
    showAdvanced: () => setMode('advanced'),
    showSimple: () => setMode('simple')
  };
})();