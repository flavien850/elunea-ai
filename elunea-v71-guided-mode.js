/* Elunea V71 — flat simple navigation and conversational guided workspaces. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const state = {
    board: '',
    boardValue: '',
    boardKind: '',
    project: '',
    projectLabel: '',
    history: [],
    questions: 0,
    busy: false,
    ready: false,
    started: false,
    guidedStudioReady: false,
    authObserver: null
  };
  const maxQuestions = 3;
  let boardSelectorPlacement = null;

  const navItems = [
    {view:'overview',icon:'⌂',label:'Accueil'},
    {view:'chat',icon:'✧',label:'Assistant IA'},
    {view:'studio',icon:'▧',label:'Créer'},
    {view:'devices',icon:'⌘',label:'Arduino'},
    {view:'projects',icon:'◇',label:'Mes projets'},
    {view:'settings',icon:'⚙',label:'Mon compte'}
  ];

  const guidedSections = [
    {
      id:'screen-studio', anchor:'.studio-tabs', title:'Qu’aimerais-tu créer ?',
      copy:'Un document, un site, un programme ou une idée à transformer en fichier. Elunea t’aide à préciser le résultat, une question à la fois.',
      prompt:'Je veux utiliser le Studio de création. Agis comme mon assistant de création. Commence par me demander ce que je souhaite obtenir, puis pose une seule question simple à la fois. Propose des choix concrets, ne me demande pas de remplir un formulaire et aide-moi à obtenir un livrable prêt à prévisualiser et à télécharger. Quand tu as assez d’informations, produis le contenu complet et indique comment l’enregistrer.'
    },
    {
      id:'screen-team', anchor:'.screen-intro', title:'Faire réfléchir plusieurs IA ensemble',
      copy:'Décris ton objectif avec tes mots. Elunea organisera les regards complémentaires et te guidera dans les décisions.',
      prompt:'Je souhaite utiliser le collectif multi-IA d’Elunea. Agis comme un coordinateur : demande-moi mon objectif, puis guide-moi avec une seule question à la fois. Ne me demande pas de choisir les modèles ni les rôles techniques. Lance une analyse approfondie avec raisonnement comparatif et perspectives indépendantes, fais travailler les angles utiles, confronte les désaccords et termine par une synthèse avec les prochaines actions.'
    },
    {
      id:'screen-projects', anchor:'.create-project-row', title:'Organiser une nouvelle idée',
      copy:'Tu peux commencer par expliquer ce que tu veux construire ou suivre. Elunea t’aide à transformer cette idée en étapes et en espace de projet.',
      prompt:'Je veux organiser un projet dans Elunea. Aide-moi à définir le résultat attendu, les grandes étapes et les fichiers utiles. Pose une seule question à la fois, avec des exemples simples. Ne me demande pas de remplir une fiche technique.'
    },
    {
      id:'screen-library', anchor:'.library-toolbar', title:'Retrouver ou réutiliser une création',
      copy:'Dis simplement ce que tu cherches ou ce que tu souhaites reprendre. L’assistant t’aidera à retrouver la bonne prochaine étape.',
      prompt:'Aide-moi à retrouver, comprendre ou réutiliser une création dans ma bibliothèque Elunea. Demande-moi ce que je cherche en premier, une question à la fois, avec des choix faciles si possible.'
    },
    {
      id:'screen-tasks', anchor:'.task-toolbar', title:'Comprendre ce qui a été fait',
      copy:'L’assistant peut t’aider à interpréter une tâche, comprendre un résultat ou décider de la suite.',
      prompt:'Aide-moi à comprendre l’historique et les tâches de mon espace Elunea. Demande-moi ce que je cherche à vérifier, puis guide-moi avec une seule question à la fois. Ne prétends pas voir des données qui ne sont pas présentes dans la conversation.'
    },
    {
      id:'screen-atelier', anchor:'.screen-intro', title:'Que souhaites-tu accomplir ?',
      copy:'Recherche, analyse, document, fichier ou idée technique : commence par le résultat que tu veux obtenir. Les outils spécialisés restent en arrière-plan.',
      prompt:'Je souhaite utiliser les outils avancés d’Elunea mais je veux être guidé simplement. Demande-moi ce que je veux accomplir, puis pose une seule question à la fois. Choisis toi-même l’outil adapté lorsque c’est possible et explique les limites avant toute opération.'
    }
  ];

  function simpleMode() {
    return document.documentElement.classList.contains('elunea-simple-mode');
  }

  function go(view) {
    if (typeof window.showView === 'function') window.showView(view);
    else document.querySelector('[data-view="' + view + '"]')?.click();
  }

  function addStyles() {
    if ($('v71Styles')) return;
    const style = document.createElement('style');
    style.id = 'v71Styles';
    style.textContent = [
      '.v71-simple-nav{display:none;gap:5px;padding:8px 10px 16px}',
      '.v71-simple-nav .nav-item{width:100%;display:flex;align-items:center;gap:12px;min-height:44px;padding:10px 12px;border:0;border-radius:12px;background:transparent;color:var(--muted,#aab4c8);text-align:left;font:inherit;font-size:.92rem}',
      '.v71-simple-nav .nav-item>span{width:22px;text-align:center;font-size:1.05rem}',
      '.v71-simple-nav .nav-item.active{background:rgba(139,124,255,.16);color:var(--text,#fff);font-weight:700}',
      'html.elunea-simple-mode .main-nav>.home-nav-item,html.elunea-simple-mode .main-nav>.nav-group{display:none!important}',
      'html.elunea-simple-mode .v71-simple-nav{display:grid!important}',
      'html.elunea-simple-mode .settings-subnav{display:none!important}',
      'html.elunea-simple-mode .settings-panel:not([data-settings-panel="account"]){display:none!important}',
      'html.elunea-simple-mode .provider-filters,html.elunea-simple-mode .provider-lab-tools .provider-lab-search{display:none!important}',
      'html.elunea-simple-mode #screen-studio>.screen-intro,html.elunea-simple-mode #screen-team>.screen-intro,html.elunea-simple-mode #screen-projects>.screen-intro,html.elunea-simple-mode #screen-library>.screen-intro,html.elunea-simple-mode #screen-tasks>.screen-intro,html.elunea-simple-mode #screen-atelier>.screen-intro,html.elunea-simple-mode #screen-devices>.screen-intro{display:none!important}',
      'html.elunea-simple-mode #screen-studio .studio-tabs,html.elunea-simple-mode #screen-studio #studio-media,html.elunea-simple-mode #screen-studio #studio-three,html.elunea-simple-mode #screen-studio #studio-generate3d{display:none!important}',
      'html.elunea-simple-mode #screen-studio:not(.v71-studio-unlocked) .studio-editor-grid,html.elunea-simple-mode #screen-studio:not(.v71-studio-unlocked) .project-export{display:none!important}',
      'html.elunea-simple-mode #screen-team .team-controls,html.elunea-simple-mode #screen-team #agentGrid,html.elunea-simple-mode #screen-team .team-prompt-panel{display:none!important}',
      'html.elunea-simple-mode #screen-tasks .task-toolbar{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v45PromptCard,html.elunea-simple-mode #screen-devices #v45SetupDetails,html.elunea-simple-mode #screen-devices #v45Tasks,html.elunea-simple-mode #screen-devices #v45Modules,html.elunea-simple-mode #screen-devices #v45LiveControls,html.elunea-simple-mode #screen-devices #v45HardwareDetails{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v45ArduinoWorkspace>.v45-start-heading{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v45ArduinoWorkspace>.v45-safety-note{margin-top:14px}',
      'html.elunea-simple-mode #screen-atelier #v45StudioTools{display:none!important}',
      'html.elunea-simple-mode #screen-atelier .v14-module-grid,html.elunea-simple-mode #screen-atelier .v14-workbench-grid{display:none!important}',
      '.v71-guide{margin:0 0 18px;padding:clamp(16px,2.4vw,24px);border:1px solid var(--line,#30394d);border-radius:18px;background:linear-gradient(145deg,rgba(139,124,255,.10),rgba(100,120,160,.035))}',
      '.v71-guide h2{margin:4px 0 7px;font-size:clamp(1.25rem,2vw,1.65rem)}',
      '.v71-guide p{max-width:780px;color:var(--muted,#aab4c8);line-height:1.55}',
      '.v71-guide-action{display:flex;gap:9px;flex-wrap:wrap;margin-top:12px}',
      '.v71-guide-action .btn{min-height:46px}',
      '.v71-account-hint{margin-top:12px;padding:12px 14px;border:1px solid var(--line,#30394d);border-radius:13px;background:rgba(100,120,160,.06)}',
      '.v71-account-hint p{margin:0 0 9px;font-size:.84rem;line-height:1.5}',
      '.v71-account-hint .btn{min-height:40px}',
      'html.elunea-simple-mode #screen-overview .hero-actions,html.elunea-simple-mode #screen-overview .hero-copy>.text-btn{display:none!important}',
      'html.elunea-simple-mode #screen-overview>.section-heading,html.elunea-simple-mode #screen-overview>.metric-grid,html.elunea-simple-mode #screen-overview>.notice-line,html.elunea-simple-mode #screen-overview .v71-technical-home{display:none!important}',
      'html.elunea-simple-mode #screen-overview .quick-grid [data-go="chat"]{display:none!important}',
      'html.elunea-simple-mode #screen-overview .v35-start-grid .v35-start-step:nth-child(3){display:none!important}',
      '.v71-arduino{display:grid;gap:16px}',
      '.v71-step{padding:15px;border:1px solid var(--line,#30394d);border-radius:15px;background:var(--panel-soft,rgba(100,120,160,.045))}',
      '.v71-step h3{margin:2px 0 6px;font-size:1.06rem}',
      '.v71-kicker{display:block;color:var(--accent,#a99aff);font-size:.72rem;font-weight:800;letter-spacing:.08em}',
      '.v71-choice-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;margin-top:12px}',
      '.v71-choice{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-height:83px;padding:12px;border:1px solid var(--line,#30394d);border-radius:13px;background:rgba(255,255,255,.025);color:inherit;text-align:left;cursor:pointer}',
      '.v71-choice[aria-pressed="true"]{border-color:var(--accent,#8b7cff);box-shadow:0 0 0 1px var(--accent,#8b7cff) inset;background:rgba(139,124,255,.10)}',
      '.v71-choice b{font-size:.9rem}.v71-choice small{font-size:.76rem;line-height:1.4;color:var(--muted,#aab4c8)}',
      '.v71-board-other{margin-top:12px;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px}',
      '.v71-board-other label{display:grid;gap:7px;font-size:.85rem}',
      '.v71-conversation{display:grid;gap:10px;margin-top:12px}',
      '.v71-bubble{max-width:min(780px,94%);padding:12px 14px;border:1px solid var(--line,#30394d);border-radius:14px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.v71-bubble.assistant{justify-self:start;background:rgba(139,124,255,.10)}',
      '.v71-bubble.user{justify-self:end;background:rgba(100,160,220,.10)}',
      '.v71-answer{display:grid;gap:9px;margin-top:12px}',
      '.v71-answer textarea{width:100%;min-height:68px;resize:vertical}',
      '.v71-answer .v71-choice-grid{margin-top:0}',
      '.v71-summary{padding:13px;border:1px solid rgba(112,205,158,.35);border-radius:13px;background:rgba(112,205,158,.07);line-height:1.55}',
      '.v71-muted{font-size:.82rem;color:var(--muted,#aab4c8);line-height:1.5}',
      '.v71-progress{height:5px;border-radius:9px;background:var(--line,#30394d);overflow:hidden;margin-top:10px}',
      '.v71-progress span{display:block;height:100%;width:0;background:var(--accent,#8b7cff);transition:width .2s}',
      '#v71MobileNav{display:none}',
      '@media(max-width:760px){.v71-simple-nav{display:none!important}html.elunea-simple-mode #v45MobileNav{display:none!important}html.elunea-simple-mode #v71MobileNav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;position:fixed;left:0;right:0;bottom:0;z-index:10001;padding:6px 6px calc(7px + env(safe-area-inset-bottom));background:rgba(15,20,32,.97);border-top:1px solid var(--line,#30394d);backdrop-filter:blur(12px)}#v71MobileNav .nav-item{display:flex;min-width:0;min-height:52px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:10px;background:transparent;color:var(--muted,#aab4c8);font-size:.72rem}#v71MobileNav .nav-item span{font-size:1.1rem}#v71MobileNav .nav-item.active{background:rgba(130,120,255,.16);color:var(--text,#fff)}.v71-choice-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.v71-choice{min-height:74px;padding:10px}.v71-guide{padding:14px;margin-bottom:12px}}'
    ].join('');
    document.head.append(style);
  }

  function createNav() {
    const host = document.querySelector('.main-nav');
    if (!host || $('v71SimpleNav')) return;
    const nav = document.createElement('div');
    nav.id = 'v71SimpleNav';
    nav.className = 'v71-simple-nav';
    nav.setAttribute('aria-label','Rubriques principales');
    navItems.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nav-item';
      button.dataset.view = item.view;
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden','true');
      icon.textContent = item.icon;
      const label = document.createElement('b');
      label.textContent = item.label;
      button.append(icon,label);
      nav.append(button);
    });
    const home = host.querySelector('.home-nav-item');
    if (home) home.insertAdjacentElement('afterend',nav);
    else host.prepend(nav);
    const mobile = document.createElement('nav');
    mobile.id = 'v71MobileNav';
    mobile.setAttribute('aria-label','Navigation simplifiée');
    navItems.filter(item => ['overview','chat','studio','devices','projects'].includes(item.view)).forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nav-item';
      button.dataset.view = item.view;
      const icon = document.createElement('span');
      icon.textContent = item.icon;
      const label = document.createElement('b');
      label.textContent = item.view === 'studio' ? 'Créer' : item.view === 'projects' ? 'Projets' : item.view === 'overview' ? 'Accueil' : item.label;
      button.append(icon,label);
      mobile.append(button);
    });
    document.body.append(mobile);
  }

  function setNavActive(view) {
    document.querySelectorAll('#v71SimpleNav [data-view],#v71MobileNav [data-view]').forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle('active',active);
      if (active) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  }

  function syncBoardSelector(simple) {
    const placement = boardSelectorPlacement;
    if (!placement || !placement.node || !placement.parent) return;
    const host = $('v71BoardSelectHost');
    if (simple) {
      if (host && placement.node.parentNode !== host) host.append(placement.node);
      return;
    }
    if (placement.node.parentNode !== placement.parent) {
      const next = placement.next && placement.next.parentNode === placement.parent ? placement.next : null;
      placement.parent.insertBefore(placement.node,next);
    }
  }

  function syncMode() {
    const simple = simpleMode();
    syncBoardSelector(simple);
    const nav = $('v71SimpleNav'),mobile = $('v71MobileNav');
    if (nav) nav.hidden = !simple;
    if (mobile) mobile.hidden = !simple;
    document.querySelectorAll('.v71-guide[data-v71-simple-only]:not(.v71-account-hint)').forEach(node => { node.hidden = !simple; });
    const accountHint = $('v71AccountHint');
    if (accountHint) accountHint.hidden = !simple || !!$('authDot')?.classList.contains('ok');
    const active = document.querySelector('.screen.active')?.id || '';
    setNavActive(active.replace(/^screen-/,''));
  }

  function launchChat(prompt) {
    go('chat');
    const input = $('chatInput'),send = $('sendMessage');
    if (!input || !send) return;
    window.setTimeout(() => {
      input.value = prompt;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      send.click();
    },120);
  }

  function addGenericGuides() {
    guidedSections.forEach(section => {
      const screen = $(section.id);
      if (!screen || screen.querySelector('[data-v71-guide="' + section.id + '"]')) return;
      const panel = document.createElement('section');
      panel.className = 'v71-guide';
      panel.dataset.v71Guide = section.id;
      panel.dataset.v71SimpleOnly = 'true';
      panel.innerHTML = '<span class="v71-kicker">ELUNEA · ASSISTANT PERSONNEL</span><h2>' + section.title + '</h2><p>' + section.copy + '</p><div class="v71-guide-action"><button type="button" class="btn primary" data-v71-launch="' + section.id + '">Me guider pas à pas <span aria-hidden="true">→</span></button>' + (section.id === 'screen-studio' ? '<button type="button" class="btn secondary" data-v71-open-studio>Ouvrir l’éditeur</button>' : '') + '</div><p class="v71-muted">Tu peux répondre avec tes mots. L’assistant te posera une seule question à la fois et choisira les outils adaptés.</p>';
      const anchor = screen.querySelector(section.anchor);
      if (anchor) anchor.insertAdjacentElement('beforebegin',panel);
      else screen.prepend(panel);
    });
  }

  function addSimpleHome() {
    const panel = $('v35StartPanel');
    const providerList = $('homeProviderList');
    providerList?.closest('article')?.classList.add('v71-technical-home');
    if (!panel || $('v71AccountHint')) return;
    const hint = document.createElement('section');
    hint.id = 'v71AccountHint';
    hint.className = 'v71-guide v71-account-hint';
    hint.dataset.v71SimpleOnly = 'true';
    hint.innerHTML = '<p>Connecte-toi gratuitement pour envoyer tes demandes aux IA et synchroniser ton espace de travail pris en charge, y compris les conversations du Chat. Sans compte, tes conversations restent dans ce navigateur.</p>';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn secondary';
    button.textContent = 'Se connecter à mon compte';
    button.addEventListener('click',() => {
      go('settings');
      document.querySelector('[data-settings-tab="account"]')?.click();
      $('authEmail')?.focus();
    });
    hint.append(button);
    panel.append(hint);
    const dot = $('authDot');
    const update = () => { hint.hidden = !simpleMode() || !!dot?.classList.contains('ok'); };
    update();
    if (dot && typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(update);
      observer.observe(dot,{attributes:true,attributeFilter:['class']});
      window.addEventListener('pagehide',() => observer.disconnect(),{once:true});
    }
  }

  function addArduinoGuide() {
    const workspace = $('v45ArduinoWorkspace');
    if (!workspace || $('v71ArduinoGuide')) return;
    const guide = document.createElement('section');
    guide.id = 'v71ArduinoGuide';
    guide.className = 'v71-guide v71-arduino';
    guide.dataset.v71SimpleOnly = 'true';
    guide.innerHTML = [
      '<div><span class="v71-kicker">ARDUINO · ACCOMPAGNEMENT PAS À PAS</span><h2>On va construire ton projet ensemble.</h2><p>Tu n’as pas besoin de connaître les composants ou les broches. Réponds simplement aux questions ; Elunea préparera le schéma et le programme. Rien ne sera envoyé à la carte pendant la conception.</p></div>',
      '<section class="v71-step" id="v71BoardStep"><span class="v71-kicker">ÉTAPE 1 SUR 3 · TA CARTE</span><h3>Quelle carte souhaites-tu utiliser ?</h3><p class="v71-muted">Choisis un modèle connu ou laisse Elunea te recommander une carte adaptée à ton projet.</p><div class="v71-choice-grid" id="v71BoardChoices"></div><div class="v71-board-other" id="v71BoardOther" hidden><label>Choisir précisément ma carte <span id="v71BoardSelectHost"></span></label><p class="v71-muted">Le catalogue est chargé automatiquement. Tu peux aussi garder le choix automatique.</p><button type="button" class="btn primary" id="v71ConfirmOtherBoard">Continuer avec cette carte</button></div></section>',
      '<section class="v71-step" id="v71ProjectStep" hidden><span class="v71-kicker">ÉTAPE 2 SUR 3 · TON IDÉE</span><h3>Quel projet aimerais-tu réaliser ?</h3><p class="v71-muted">Pas besoin du nom technique. Choisis ce qui se rapproche le plus de ton idée.</p><div class="v71-choice-grid" id="v71ProjectChoices"></div><div id="v71CustomProject" hidden class="v71-answer"><textarea id="v71CustomProjectText" class="text-control" rows="3" placeholder="Explique ton idée comme tu la raconterais à un ami…"></textarea><button type="button" class="btn primary" id="v71CustomProjectNext">Continuer</button></div></section>',
      '<section class="v71-step" id="v71ConversationStep" hidden><span class="v71-kicker">ÉTAPE 3 SUR 3 · ON PRÉCISE ENSEMBLE</span><h3>Quelques questions simples</h3><p class="v71-muted">Elunea va demander uniquement les précisions vraiment utiles. Tu peux répondre en quelques mots ou choisir une proposition.</p><div class="v71-progress" aria-hidden="true"><span id="v71ProgressBar"></span></div><div class="v71-conversation" id="v71Conversation" aria-live="polite"></div><div id="v71AssistantQuestion"></div><p class="v71-muted" id="v71AssistantStatus" role="status">En attente de ton projet.</p></section>',
      '<section class="v71-step" id="v71ReadyStep" hidden><span class="v71-kicker">TON PROJET EST PRÊT À ÊTRE PRÉPARÉ</span><h3>Elunea a compris ce que tu veux faire.</h3><div class="v71-summary" id="v71ReadySummary"></div><p class="v71-muted">L’IA va choisir les composants, proposer les branchements et vérifier les limites connues de ta carte. Tu pourras relire le plan avant de générer le programme.</p><div class="v71-guide-action"><button type="button" class="btn primary" id="v71BuildPlan">Préparer mon schéma avec l’IA</button><button type="button" class="btn secondary" id="v71Restart">Recommencer</button></div><p class="v71-muted" id="v71BuildStatus" role="status"></p></section>'
    ].join('');
    const heading = workspace.querySelector('.v45-start-heading');
    if (heading) heading.insertAdjacentElement('afterend',guide);
    else workspace.prepend(guide);

    const boardLabel = $('v27BoardSelect')?.closest('label');
    if (boardLabel && boardLabel.parentNode) {
      boardSelectorPlacement = {node:boardLabel,parent:boardLabel.parentNode,next:boardLabel.nextSibling};
    }
    renderBoardChoices();
    renderProjectChoices();
    bindArduinoGuide();
    watchBoardCatalog();
  }

  function normalize(value) {
    return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  }

  function boardOptions() {
    const select = $('v27BoardSelect');
    return select ? Array.from(select.options || []).filter(option => option.value) : [];
  }

  function matchBoard(kind) {
    const rows = boardOptions();
    const patterns = {
      uno: [/arduino uno r3/,/uno r3/,/\buno\b/],
      nano: [/arduino nano/,/nano classic/,/nano classique/,/\bnano\b/],
      mega: [/mega 2560/,/arduino mega/],
      esp32: [/esp32 dev module/,/esp32 devkit/,/\besp32\b/],
      esp8266: [/nodemcu/,/esp8266/],
      pico: [/raspberry pi pico\b/,/\bpico\b/]
    };
    const tests = patterns[kind] || [];
    const ranked = rows.map((option,index) => {
      const name = String(option.dataset.boardName || option.textContent || '');
      const normalized = normalize(name);
      const score = tests.reduce((sum,re,rank) => sum + (re.test(normalized) ? 100-rank*12 : 0),0);
      return {option,score,index};
    }).filter(row => row.score > 0).sort((a,b) => b.score-a.score || a.index-b.index);
    return ranked[0]?.option || null;
  }

  function selectBoard(option) {
    const select = $('v27BoardSelect');
    if (!select) return false;
    select.value = option ? option.value : '';
    select.dispatchEvent(new Event('change',{bubbles:true}));
    state.boardValue = option ? option.value : '';
    state.board = option ? String(option.dataset.boardName || option.textContent || '').trim() : 'Elunea peut recommander la carte la mieux adaptée';
    return true;
  }

  function choiceButton(item,active,handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'v71-choice';
    button.setAttribute('aria-pressed',String(!!active));
    const title = document.createElement('b');
    title.textContent = item.title;
    button.append(title);
    if (item.note) {
      const note = document.createElement('small');
      note.textContent = item.note;
      button.append(note);
    }
    button.addEventListener('click',handler);
    return button;
  }

  const boardChoices = [
    {id:'uno',title:'Arduino Uno',note:'Idéal pour débuter'},
    {id:'nano',title:'Arduino Nano',note:'Petit format'},
    {id:'mega',title:'Arduino Mega',note:'Beaucoup de connexions'},
    {id:'esp32',title:'ESP32',note:'Wi-Fi et Bluetooth selon le modèle'},
    {id:'esp8266',title:'ESP8266',note:'Objet connecté Wi-Fi'},
    {id:'pico',title:'Raspberry Pi Pico',note:'Compact et polyvalent'},
    {id:'auto',title:'Je ne sais pas',note:'Elunea me conseillera'},
    {id:'other',title:'Une autre carte',note:'Je choisirai dans le catalogue'}
  ];

  const projectChoices = [
    {id:'robot',title:'Un robot',note:'Se déplacer, éviter des obstacles, suivre une ligne'},
    {id:'connected',title:'Un objet connecté',note:'Wi-Fi, Bluetooth, téléphone ou tableau de bord'},
    {id:'garden',title:'Un projet pour la maison ou le jardin',note:'Arrosage, température, lumière, sécurité'},
    {id:'sensors',title:'Mesurer quelque chose',note:'Distance, mouvement, température, énergie'},
    {id:'lights',title:'Des lumières ou un écran',note:'LED, affichage, boutons, animations'},
    {id:'custom',title:'Une autre idée',note:'Même si elle est encore floue'}
  ];

  function renderBoardChoices() {
    const root = $('v71BoardChoices');
    if (!root) return;
    root.replaceChildren();
    boardChoices.forEach(item => {
      const button = choiceButton(item,state.boardKind === item.id,() => {
        if (item.id === 'other') {
          state.boardKind = 'other';
          renderBoardChoices();
          $('v71BoardOther').hidden = false;
          $('v71BoardOther').scrollIntoView({behavior:'smooth',block:'nearest'});
          return;
        }
        const option = item.id === 'auto' ? null : matchBoard(item.id);
        state.boardKind = item.id;
        selectBoard(option);
        state.board = item.id === 'auto' ? 'Je ne connais pas encore la carte : recommande le modèle le mieux adapté.' : (option ? item.title + ' · ' + (option.dataset.boardName || option.textContent) : item.title + ' · modèle à confirmer dans le catalogue');
        $('v71ProjectStep').hidden = false;
        $('v71ProjectStep').scrollIntoView({behavior:'smooth',block:'start'});
        renderBoardChoices();
      });
      root.append(button);
    });
  }

  function watchBoardCatalog() {
    const select = $('v27BoardSelect');
    if (!select || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      if ($('v71BoardChoices')) renderBoardChoices();
      if (state.boardKind && !['auto','other'].includes(state.boardKind) && !state.boardValue) {
        const candidate = matchBoard(state.boardKind);
        if (candidate) {
          selectBoard(candidate);
          state.board = String(candidate.dataset.boardName || candidate.textContent || state.board);
        }
      }
    });
    observer.observe(select,{childList:true,subtree:true});
    window.addEventListener('pagehide',() => observer.disconnect(),{once:true});
  }

  function renderProjectChoices() {
    const root = $('v71ProjectChoices');
    if (!root) return;
    root.replaceChildren();
    projectChoices.forEach(item => {
      const button = choiceButton(item,state.project === item.id,() => {
        state.project = item.id;
        state.projectLabel = item.id === 'custom' ? '' : item.title;
        renderProjectChoices();
        if (item.id === 'custom') {
          state.projectLabel = 'J’ai une autre idée et je souhaite être aidé pour la préciser.';
          beginConversation();
          return;
        }
        const descriptions = {
          robot:'Je veux construire un robot. Aide-moi à définir ce qu’il doit faire, son déplacement et les capteurs utiles.',
          connected:'Je veux construire un objet connecté. Aide-moi à choisir les fonctions et la manière de communiquer.',
          garden:'Je veux réaliser un projet pour la maison ou le jardin. Aide-moi à définir ce qu’il doit mesurer ou commander.',
          sensors:'Je veux mesurer une grandeur avec des capteurs et afficher ou enregistrer les résultats.',
          lights:'Je veux créer un projet avec des lumières, des boutons ou un écran.'
        };
        state.projectLabel = descriptions[item.id] || item.title;
        beginConversation();
      });
      root.append(button);
    });
  }

  function addBubble(role,value) {
    const root = $('v71Conversation');
    if (!root) return;
    const bubble = document.createElement('div');
    bubble.className = 'v71-bubble ' + role;
    bubble.textContent = String(value || '');
    root.append(bubble);
  }

  function renderAnswer(question,choices) {
    const host = $('v71AssistantQuestion');
    if (!host) return;
    host.replaceChildren();
    if (question) {
      const prompt = document.createElement('p');
      prompt.textContent = question;
      prompt.style.fontWeight = '700';
      host.append(prompt);
    }
    const answer = document.createElement('div');
    answer.className = 'v71-answer';
    const input = document.createElement('textarea');
    input.className = 'text-control';
    input.rows = 2;
    input.id = 'v71AnswerText';
    input.placeholder = 'Ta réponse (facultatif si tu choisis une proposition)…';
    answer.append(input);
    const grid = document.createElement('div');
    grid.className = 'v71-choice-grid';
    (Array.isArray(choices) ? choices : []).slice(0,4).forEach(choice => {
      grid.append(choiceButton({title:String(choice)},false,() => submitAnswer(String(choice))));
    });
    answer.append(grid);
    const actions = document.createElement('div');
    actions.className = 'v71-guide-action';
    const send = document.createElement('button');
    send.type = 'button';
    send.className = 'btn primary';
    send.textContent = 'Envoyer ma réponse';
    send.addEventListener('click',() => submitAnswer(input.value));
    const unsure = document.createElement('button');
    unsure.type = 'button';
    unsure.className = 'btn secondary';
    unsure.textContent = 'Je ne sais pas, conseille-moi';
    unsure.addEventListener('click',() => submitAnswer('Je ne sais pas. Choisis une solution simple et explique ton choix.'));
    actions.append(send,unsure);
    answer.append(actions);
    host.append(answer);
    input.focus();
  }

  function parseJson(raw) {
    const value = String(raw || '').trim();
    try { return JSON.parse(value); } catch (_) {}
    const start = value.indexOf('{'),end = value.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(value.slice(start,end+1)); } catch (_) {}
    }
    return null;
  }

  function addStatus(text) {
    const node = $('v71AssistantStatus');
    if (node) node.textContent = text;
  }

  async function askNext() {
    if (state.busy) return;
    const api = window.eluneaV44Gateway;
    if (typeof api !== 'function') {
      addStatus('Le service IA n’est pas chargé. Recharge Elunea puis recommence.');
      renderAnswer('Tu peux préciser ton besoin ici, puis relancer.', ['Je préfère une solution très simple']);
      return;
    }
    state.busy = true;
    $('v71AssistantQuestion').replaceChildren();
    addStatus('Elunea réfléchit à la prochaine question…');
    $('v71ProgressBar').style.width = Math.min(100,(state.questions / maxQuestions) * 100) + '%';
    try {
      const payload = {
        board:state.board,
        project:state.projectLabel,
        history:state.history,
        questionsAsked:state.questions,
        maxQuestions:maxQuestions
      };
      const result = await api({
        action:'chat',
        providerPreference:'auto',
        freeOnly:true,
        system:'Tu es Elunea, un guide Arduino patient pour débutants. Pose UNE seule question à la fois, courte, en français courant. Ne demande jamais de broches, de références électriques ou de jargon que la personne ne connaît pas. Tu as déjà la carte et le type général de projet : ne les redemande pas. Si la personne a choisi une autre idée, commence par lui demander simplement ce qu’elle aimerait obtenir, sans jargon. Demande seulement les informations fonctionnelles qui changent réellement la conception (par exemple : intérieur/extérieur, autonome ou piloté, distance, taille, alimentation, fonctions souhaitées). Si la réponse est déjà suffisante, ou après trois réponses au maximum, considère que tu as assez d’informations et propose une solution simple avec des hypothèses clairement signalées. Ne bloque jamais le débutant sur un détail secondaire. Retourne UNIQUEMENT un JSON valide avec les champs {"question":"texte ou vide","choices":["choix 1","choix 2"],"ready":true|false,"summary":"résumé très simple"}. Si ready=true, question doit être vide et summary doit résumer le projet. Si ready=false, pose une seule question et propose au maximum quatre choix courts. Ne promets pas de tests non effectués.',
        messages:[{role:'user',content:JSON.stringify(payload)}]
      });
      const verificationReady = ['cross_checked','reviewed_with_caveats'].includes(result?.verification?.status);
      if (!verificationReady) throw new Error(result?.verification?.note || 'Contrôle qualité incomplet : aucune réponse non vérifiée ne peut piloter la conception Arduino.');
      const raw = String(result?.text || '').trim();
      if (!raw) throw new Error('Contrôle terminé mais aucune réponse exploitable n’a été renvoyée.');
      const data = parseJson(raw);
      if (!data) {
        const fallback = raw || 'Je te propose de partir sur la solution la plus simple.';
        state.history.push({role:'assistant',content:fallback});
        addBubble('assistant',fallback);
         addStatus(result?.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.');
        if (state.questions >= maxQuestions) {
          state.ready = true;
          $('v71ReadySummary').textContent = 'Je pars sur la solution la plus simple compatible avec ta carte. Les détails non précisés seront signalés comme hypothèses.';
          $('v71ReadyStep').hidden = false;
          $('v71AssistantQuestion').replaceChildren();
          $('v71ProgressBar').style.width = '100%';
          return;
        }
        renderAnswer('', ['Je préfère la solution la plus simple','Je ne sais pas, conseille-moi']);
        state.questions += 1;
        return;
      }
      const finished = data.ready === true || state.questions >= maxQuestions;
      const userDetails = state.history.filter(item => item.role === 'user').slice(1).map(item => item.content).filter(Boolean).join(' · ');
      const fallbackSummary = 'Carte souhaitée : ' + state.board + '. Projet : ' + state.projectLabel + '.' + (userDetails ? ' Précisions : ' + userDetails + '.' : '') + ' Les éléments non précisés seront proposés comme hypothèses simples à vérifier.';
      const message = String(finished ? (data.summary || fallbackSummary) : (data.question || data.summary || 'Je t’accompagne pour préparer ce projet.')).trim();
      state.history.push({role:'assistant',content:message});
      addBubble('assistant',message);
      if (finished) {
        state.ready = true;
        $('v71AssistantQuestion').replaceChildren();
        $('v71ReadySummary').textContent = message;
        $('v71ReadyStep').hidden = false;
        $('v71ProgressBar').style.width = '100%';
        addStatus('Parfait. Tu peux maintenant demander à Elunea de préparer le schéma. '+(result?.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.'));
      } else {
        state.questions += 1;
        renderAnswer(String(data.question || message),Array.isArray(data.choices)?data.choices:[]);
        addStatus('Question ' + state.questions + ' sur ' + maxQuestions + ' · réponds simplement, sans jargon. '+(result?.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.'));
        $('v71ProgressBar').style.width = Math.min(100,(state.questions / maxQuestions) * 100) + '%';
      }
    } catch (error) {
      const message = String(error?.message || error);
      addStatus(message + ' Tu peux continuer avec des hypothèses simples.');
      $('v71AssistantQuestion').replaceChildren();
      if (/session|connecte|authentif/i.test(message)) {
        const login = document.createElement('button');
        login.type = 'button'; login.className = 'btn primary'; login.textContent = 'Se connecter à Elunea';
        login.addEventListener('click',() => {
          go('settings');
          document.querySelector('[data-settings-tab="account"]')?.click();
          $('authEmail')?.focus();
          const authDot = $('authDot');
          if (authDot && typeof MutationObserver !== 'undefined') {
            if (state.authObserver) state.authObserver.disconnect();
            state.authObserver = new MutationObserver(() => {
              if (authDot.classList.contains('ok')) {
                state.authObserver.disconnect(); state.authObserver = null;
                go('devices'); askNext();
              }
            });
            state.authObserver.observe(authDot,{attributes:true,attributeFilter:['class']});
            if (authDot.classList.contains('ok')) {
              state.authObserver.disconnect(); state.authObserver = null;
              go('devices'); askNext();
            }
          }
        });
        $('v71AssistantQuestion').append(login);
      } else {
        renderAnswer('Souhaites-tu que je parte sur la solution la plus simple ?', ['Oui, choisis pour moi','Je préfère préciser mon besoin']);
      }
    } finally {
      state.busy = false;
    }
  }

  function beginConversation() {
    if (!state.board) return;
    $('v71ConversationStep').hidden = false;
    $('v71Conversation').replaceChildren();
    state.history = [];
    state.questions = 0;
    state.ready = false;
    state.started = true;
    $('v71ReadyStep').hidden = true;
    const userSummary = 'Carte : ' + state.board + '. Projet : ' + state.projectLabel + '.';
    addBubble('user',userSummary);
    state.history.push({role:'user',content:userSummary});
    askNext();
    $('v71ConversationStep').scrollIntoView({behavior:'smooth',block:'start'});
  }

  function submitAnswer(value) {
    const answer = String(value || '').trim();
    if (!answer || state.busy || state.ready) return;
    state.history.push({role:'user',content:answer});
    addBubble('user',answer);
    askNext();
  }

  function chooseCustomProject() {
    const text = String($('v71CustomProjectText')?.value || '').trim();
    if (!text) {
      $('v71CustomProjectText')?.focus();
      return;
    }
    state.project = 'custom';
    state.projectLabel = text;
    beginConversation();
  }

  function buildPlan() {
    const target = $('v45FreeProject');
    const trigger = $('v45AutoFill');
    if (!target || !trigger) {
      $('v71BuildStatus').textContent = 'Le configurateur Arduino est indisponible. Recharge la page puis réessaie.';
      return;
    }
    const exchanges = state.history.map(item => (item.role === 'user' ? 'Utilisateur : ' : 'Elunea : ') + item.content).join('\n');
    const board = state.board || 'Carte à recommander';
    target.value = [
      'Projet demandé en mode guidé Elunea.',
      'Carte souhaitée : ' + board + '.',
      'Objectif : ' + state.projectLabel + '.',
      'Échange guidé :\n' + exchanges,
      'Prépare un schéma clair et modifiable, la liste des composants et les connexions. Choisis les composants nécessaires sans imposer de référence obscure. Propose les broches seulement comme hypothèses si la carte n’est pas connectée. Indique les niveaux logiques, les alimentations, les drivers et les résistances nécessaires. Signale les éléments à vérifier et les étapes de test.',
      'N’envoie aucune commande physique. Ne lance ni moteur ni actionneur. Termine par une solution adaptée à un débutant et explique la prochaine étape.'
    ].join('\n\n');
    target.dispatchEvent(new Event('input',{bubbles:true}));
    const status = $('v71BuildStatus');
    status.textContent = 'Elunea prépare maintenant le schéma et les composants…';
    $('v71BuildPlan').disabled = true;
    const statusNode = $('v45AutoFillStatus');
    let completed = false;
    let observer = null;
    const finish = current => {
      if (completed) return;
      if (current.startsWith('IA :')) {
        completed = true;
        observer?.disconnect();
        status.textContent = 'Le plan est prêt. Vérifie le schéma et les composants affichés ci-dessous avant de générer le programme.';
        const firmware = $('v45GenerateFirmware');
        if (firmware && !$('v71GenerateFirmware')) {
          const button = document.createElement('button');
          button.id = 'v71GenerateFirmware';
          button.type = 'button';
          button.className = 'btn secondary';
          button.textContent = 'Générer le programme Arduino';
          button.addEventListener('click',() => firmware.click());
          $('v71BuildStatus').insertAdjacentElement('afterend',button);
        }
      } else if (current.startsWith('Configuration IA impossible')) {
        completed = true;
        observer?.disconnect();
        status.textContent = current;
        $('v71BuildPlan').disabled = false;
      }
    };
    observer = new MutationObserver(() => finish(String(statusNode?.textContent || '')));
    if (statusNode) observer.observe(statusNode,{childList:true,subtree:true,characterData:true});
    // Observe before click: the legacy configurator writes its initial status synchronously.
    trigger.click();
    finish(String(statusNode?.textContent || ''));
    window.setTimeout(() => {
      if (!completed) observer.disconnect();
      if (!completed && $('v71BuildPlan') && !$('v71GenerateFirmware')) $('v71BuildPlan').disabled = false;
    },120000);
  }

  function resetArduino() {
    Object.assign(state,{board:'',boardValue:'',boardKind:'',project:'',projectLabel:'',history:[],questions:0,busy:false,ready:false,started:false});
    selectBoard(null);
    state.board = '';
    if (state.authObserver) { state.authObserver.disconnect(); state.authObserver = null; }
    $('v71BoardOther').hidden = true;
    $('v71ProjectStep').hidden = true;
    $('v71CustomProject').hidden = true;
    $('v71ConversationStep').hidden = true;
    $('v71ReadyStep').hidden = true;
    $('v71Conversation').replaceChildren();
    $('v71AssistantQuestion').replaceChildren();
    $('v71BuildStatus').textContent = '';
    $('v71BuildPlan').disabled = false;
    $('v71ProgressBar').style.width = '0%';
    renderBoardChoices();
    renderProjectChoices();
    $('v71BoardStep').scrollIntoView({behavior:'smooth',block:'start'});
  }

  function bindArduinoGuide() {
    $('v71ConfirmOtherBoard').addEventListener('click',() => {
      const select = $('v27BoardSelect'), option = select?.selectedOptions?.[0];
      if (!option || !option.value) { $('v71AssistantStatus').textContent = 'Le catalogue des cartes est encore en chargement. Choisis une autre carte ou attends quelques secondes.'; return; }
      state.boardKind = 'other';
      state.board = String(option.dataset.boardName || option.textContent || 'Carte personnalisée');
      selectBoard(option);
      $('v71ProjectStep').hidden = false;
      $('v71ProjectStep').scrollIntoView({behavior:'smooth',block:'start'});
      renderBoardChoices();
    });
    $('v27BoardSelect')?.addEventListener('change',() => {
      const option = $('v27BoardSelect').selectedOptions?.[0];
      state.boardValue = option && option.value ? option.value : '';
      if (option && option.value) state.board = String(option.dataset.boardName || option.textContent || 'Carte personnalisée');
    });
    $('v71CustomProjectNext').addEventListener('click',chooseCustomProject);
    $('v71CustomProjectText').addEventListener('keydown',event => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') chooseCustomProject();
    });
    $('v71BuildPlan').addEventListener('click',buildPlan);
    $('v71Restart').addEventListener('click',resetArduino);
  }

  function bindGenericGuides() {
    document.addEventListener('click',event => {
      const openStudio = event.target.closest('[data-v71-open-studio]');
      if (openStudio) {
        $('screen-studio')?.classList.add('v71-studio-unlocked');
        $('studio-files')?.classList.add('active');
        $('studio-files')?.scrollIntoView({behavior:'smooth',block:'start'});
        return;
      }
      const launch = event.target.closest('[data-v71-launch]');
      if (!launch) return;
      const section = guidedSections.find(item => item.id === launch.dataset.v71Launch);
      if (section) launchChat(section.prompt);
    });
    document.addEventListener('click',event => {
      const viewButton = event.target.closest('[data-view],[data-go]');
      if (!viewButton) return;
      window.setTimeout(() => {
        const active = document.querySelector('.screen.active')?.id || '';
        setNavActive(active.replace(/^screen-/,''));
      },40);
    },true);
  }

  function updateChatWelcome() {
    const welcome = document.querySelector('#screen-chat .welcome-card');
    if (!welcome) return;
    const heading = welcome.querySelector('h3');
    const paragraph = welcome.querySelector('p');
    if (heading) heading.textContent = 'Bonjour ! Que souhaites-tu faire ?';
    if (paragraph) paragraph.textContent = 'Explique ton besoin comme tu le dirais à quelqu’un. Elunea te posera les bonnes questions et avancera avec toi, étape par étape.';
    const buttons = welcome.querySelectorAll('[data-prompt]');
    if (buttons[0]) { buttons[0].textContent = 'M’aider à démarrer'; buttons[0].dataset.prompt = 'Je ne sais pas exactement par où commencer. Guide-moi avec une seule question à la fois et propose-moi des choix simples.'; }
    if (buttons[1]) { buttons[1].textContent = 'Créer quelque chose'; buttons[1].dataset.prompt = 'Je veux créer quelque chose. Demande-moi ce que je souhaite obtenir, puis guide-moi une question à la fois jusqu’au résultat.'; }
    if (buttons[2]) { buttons[2].textContent = 'Comprendre un problème'; buttons[2].dataset.prompt = 'Aide-moi à comprendre et résoudre mon problème. Pose une seule question à la fois, avec des choix faciles si possible.'; }
  }

  function init() {
    addStyles();
    createNav();
    addGenericGuides();
    addSimpleHome();
    addArduinoGuide();
    bindGenericGuides();
    updateChatWelcome();
    syncMode();
    const observer = new MutationObserver(syncMode);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    const navObserver = new MutationObserver(() => setNavActive((document.querySelector('.screen.active')?.id || '').replace(/^screen-/,'')));
    const main = document.querySelector('.main-area');
    if (main) navObserver.observe(main,{attributes:true,subtree:true,attributeFilter:['class']});
    window.addEventListener('pagehide',() => {observer.disconnect();navObserver.disconnect();},{once:true});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();

  window.eluneaGuidedMode = {
    isSimple:simpleMode,
    resetArduino:resetArduino,
    startArduino:beginConversation,
    launchChat:launchChat
  };
})();