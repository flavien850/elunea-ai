/* Elunea V94 — three clear spaces, conversational defaults and personal session controls. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const STORE = Object.freeze({
    deep: 'elunea_v94_deep_analysis',
    theme: 'elunea_v94_theme',
    accent: 'elunea_v94_accent',
    text: 'elunea_v94_text',
    motion: 'elunea_v94_motion',
    voiceReply: 'elunea_v94_voice_reply',
    sendSound: 'elunea_v94_send_sound'
  });
  const read = (key, fallback = '') => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch (_) { return fallback; }
  };
  const write = (key, value) => { try { localStorage.setItem(key, String(value)); } catch (_) {} };
  const once = fn => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
    else fn();
  };
  function go(view) {
    const button = document.querySelector('.main-nav [data-view="' + view + '"],.elunea-mobile-nav [data-view="' + view + '"]') || document.querySelector('[data-view="' + view + '"]');
    if (button) button.click();
  }

  function applyPreferences() {
    const root = document.documentElement;
    const body = document.body;
    root.classList.add('elunea-redesign');
    body.classList.add('elunea-redesign');
    root.classList.toggle('elunea-light', read(STORE.theme, 'dark') === 'light');
    root.classList.toggle('elunea-accent-blue', read(STORE.accent, 'violet') === 'blue');
    root.classList.toggle('elunea-accent-mint', read(STORE.accent, 'violet') === 'mint');
    root.classList.toggle('elunea-text-large', read(STORE.text, 'normal') === 'large');
    root.classList.toggle('elunea-reduce-motion', read(STORE.motion, 'normal') === 'reduce');
  }

  function buildNavigation() {
    const host = document.querySelector('.main-nav');
    if (!host) return;
    const newChat = $('newChatBtn');
    const history = document.querySelector('.history-section');
    host.replaceChildren();

    const navItems = [
      {view:'chat',icon:'✧',label:'Chat'},
      {view:'devices',icon:'⌘',label:'Atelier de projets'},
      {view:'settings',icon:'⚙',label:'Paramètres'}
    ];
    navItems.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nav-item';
      button.dataset.view = item.view;
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = item.icon;
      const label = document.createElement('b');
      label.textContent = item.label;
      button.append(icon, label);
      host.append(button);
    });

    if (history) {
      const details = document.createElement('details');
      details.className = 'elunea-history';
      details.open = true;
      const summary = document.createElement('summary');
      summary.textContent = 'Conversations';
      details.append(summary);
      if (newChat) {
        newChat.textContent = '＋ Nouvelle discussion';
        details.append(newChat);
      }
      details.append(history);
      host.append(details);
    }

    document.querySelectorAll('#v71SimpleNav,#v45MobileNav').forEach(node => node.remove());
    const mobile = document.createElement('nav');
    mobile.className = 'elunea-mobile-nav';
    mobile.setAttribute('aria-label', 'Navigation principale');
    navItems.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.view = item.view;
      const icon = document.createElement('span');
      icon.textContent = item.icon;
      const label = document.createElement('b');
      label.textContent = item.label === 'Atelier de projets' ? 'Projets' : item.label;
      button.append(icon, label);
      mobile.append(button);
    });
    document.body.append(mobile);

    const brand = document.querySelector('.brand');
    if (brand) {
      brand.href = '#screen-chat';
      brand.dataset.go = 'chat';
      brand.setAttribute('aria-label', 'Elunea — ouvrir le chat');
    }
    const home = document.querySelector('.home-nav-item');
    if (home) home.remove();
    syncNavigation();
  }

  function syncNavigation() {
    const active = document.querySelector('.screen.active')?.id?.replace('screen-', '') || 'chat';
    document.querySelectorAll('.main-nav [data-view],.elunea-mobile-nav [data-view]').forEach(button => {
      const selected = button.dataset.view === active;
      button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const titles = {chat:'Elunea',devices:'Atelier de projets',settings:'Paramètres'};
    if ($('pageTitle') && titles[active]) $('pageTitle').textContent = titles[active];
  }

  function buildChat() {
    const layout = document.querySelector('#screen-chat .chat-layout');
    const composer = document.querySelector('#screen-chat .composer');
    const tools = composer?.querySelector('.composer-tools');
    if (!layout || !composer || !tools) return;

    const mode = $('chatMode');
    if (mode) {
      mode.value = 'analysis';
      mode.dispatchEvent(new Event('change', {bubbles:true}));
    }
    const provider = $('v14ProviderPreference');
    if (provider) provider.value = 'auto';

    const disclosure = document.querySelector('.chat-advanced-disclosure');
    if (disclosure) disclosure.hidden = true;

    const deepRow = document.createElement('label');
    deepRow.className = 'elunea-deep-toggle';
    deepRow.htmlFor = 'chatDeepAnalysis';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = 'chatDeepAnalysis';
    checkbox.checked = read(STORE.deep, 'false') === 'true';
    const text = document.createElement('span');
    const title = document.createElement('b');
    title.textContent = 'Analyse approfondie';
    const note = document.createElement('small');
    note.textContent = 'Plus de regards et de vérifications';
    text.append(title);
    deepRow.append(checkbox, text, note);
    const existing = $('chatDeepAnalysis');
    if (existing) existing.closest('.elunea-deep-toggle')?.remove();
    tools.insertAdjacentElement('beforebegin', deepRow);

    checkbox.addEventListener('change', () => {
      write(STORE.deep, checkbox.checked);
      const hint = $('chatModeInfo');
      if (hint) hint.textContent = checkbox.checked
        ? 'Analyse approfondie activée : Elunea mobilise davantage de perspectives et de vérifications, selon les IA gratuites disponibles.'
        : 'Mode rapide : Elunea choisit les IA gratuites disponibles, répartit les analyses utiles et vérifie la synthèse.';
    });

    const hint = $('chatModeInfo');
    if (hint) hint.textContent = checkbox.checked
      ? 'Analyse approfondie activée : Elunea mobilise davantage de perspectives et de vérifications, selon les IA gratuites disponibles.'
      : 'Mode rapide : Elunea choisit les IA gratuites disponibles, répartit les analyses utiles et vérifie la synthèse.';

    const voice = $('v14VoiceStart');
    if (voice) {
      voice.textContent = 'Dicter';
      voice.title = 'Autoriser le micro et transcrire ta voix dans le champ de message';
      voice.setAttribute('aria-label', 'Dicter un message avec le micro');
    }
    const stop = $('v14VoiceStop');
    if (stop) {
      stop.textContent = 'Arrêter le micro';
      stop.title = 'Arrêter la dictée vocale';
    }
    const send = $('sendMessage');
    if (send) {
      send.title = 'Envoyer à Elunea';
      send.setAttribute('aria-label', 'Envoyer le message');
    }
    const input = $('chatInput');
    if (input) input.placeholder = 'Écris à Elunea… ou utilise Dicter pour parler.';
    const status = $('chatProviderAvailability');
    if (status) status.textContent = 'Elunea choisit automatiquement les IA gratuites disponibles et indique celles qui ont réellement participé.';
  }

  function wrapProjectCamera() {
    const panel = document.querySelector('#v75ArduinoConversation .v75-camera-panel');
    if (!panel || $('e94CameraDisclosure')) return;
    const details = document.createElement('details');
    details.id = 'e94CameraDisclosure';
    details.className = 'v75-camera-details';
    const summary = document.createElement('summary');
    summary.textContent = 'Autoriser la caméra pour observer le projet';
    details.append(summary);
    panel.parentNode.insertBefore(details, panel);
    details.append(panel);
  }

  function addProjectVoice() {
    const row = document.querySelector('#v75ArduinoConversation .v75-input-row');
    const input = $('v75ArduinoInput');
    if (!row || !input || $('e94ProjectMic')) return;
    const button = document.createElement('button');
    button.id = 'e94ProjectMic';
    button.type = 'button';
    button.className = 'btn secondary';
    button.textContent = '🎙 Dicter';
    button.title = 'Dicter une réponse à la question d’Elunea';
    row.append(button);

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    button.addEventListener('click', () => {
      if (recognition) {
        try { recognition.stop(); } catch (_) {}
        recognition = null;
        button.textContent = '🎙 Dicter';
        return;
      }
      if (!Recognition) {
        const status = $('v75ArduinoStatus');
        if (status) status.textContent = 'La dictée vocale n’est pas prise en charge par ce navigateur. Tu peux écrire ta réponse.';
        return;
      }
      recognition = new Recognition();
      recognition.lang = 'fr-FR';
      recognition.continuous = false;
      recognition.interimResults = true;
      button.textContent = '■ Arrêter';
      const original = input.value;
      recognition.onresult = event => {
        const transcript = Array.from(event.results).map(result => result[0]?.transcript || '').join(' ');
        input.value = (original ? original + ' ' : '') + transcript;
        input.dispatchEvent(new Event('input', {bubbles:true}));
      };
      recognition.onerror = () => {
        const status = $('v75ArduinoStatus');
        if (status) status.textContent = 'La dictée a été interrompue. Vérifie l’autorisation du micro.';
      };
      recognition.onend = () => {
        recognition = null;
        button.textContent = '🎙 Dicter';
        input.focus();
      };
      try { recognition.start(); }
      catch (_) {
        recognition = null;
        button.textContent = '🎙 Dicter';
      }
    });
  }

  function addProjectSafety() {
    const head = document.querySelector('#v75ArduinoConversation .v75-conversation-head');
    if (!head || $('e94ProjectSafety')) return;
    const note = document.createElement('p');
    note.id = 'e94ProjectSafety';
    note.className = 'elunea-safety-note';
    note.textContent = 'Les propositions matérielles restent des plans jusqu’à validation. Les moteurs nécessitent un driver adapté, une alimentation protégée, un arrêt d’urgence matériel et des limites vérifiées. La caméra ne s’active qu’après ton autorisation.';
    head.insertAdjacentElement('afterend', note);
  }

  function buildSettings() {
    const host = document.querySelector('#screen-settings .settings-subnav');
    const grid = document.querySelector('#screen-settings .settings-grid');
    if (!host || !grid) return;

    const originals = Array.from(host.querySelectorAll('[data-settings-tab]'));
    const labels = {
      account:'Compte',
      ai:'IA',
      policy:'Fonctionnement',
      agents:'Équipe',
      data:'Données'
    };
    originals.forEach(button => { if (labels[button.dataset.settingsTab]) button.textContent = labels[button.dataset.settingsTab]; });

    const addTab = (name, label) => {
      if (host.querySelector('[data-settings-tab="' + name + '"]')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'settings-subnav-item';
      button.dataset.settingsTab = name;
      button.setAttribute('role','tab');
      button.setAttribute('aria-selected','false');
      button.textContent = label;
      host.append(button);
      button.addEventListener('click', () => activateSettings(name));
    };
    addTab('appearance','Apparence');
    addTab('session','Conversation');
    addTab('hardware','Matériel & caméra');

    const appearance = document.createElement('article');
    appearance.className = 'panel settings-panel';
    appearance.dataset.settingsPanel = 'appearance';
    appearance.hidden = true;
    appearance.innerHTML = [
      '<h3>Apparence de ta session</h3>',
      '<p>Ces préférences sont enregistrées sur cet appareil.</p>',
      '<div class="elunea-session-controls">',
      '<label class="elunea-setting-row"><span><b>Thème</b><small>Choisis un affichage sombre ou clair.</small></span><select id="e94Theme" class="select-control"><option value="dark">Sombre</option><option value="light">Clair</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Couleur d’accent</b><small>Change la couleur des éléments principaux.</small></span><select id="e94Accent" class="select-control"><option value="violet">Violet</option><option value="blue">Bleu</option><option value="mint">Menthe</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Taille du texte</b><small>Augmente la lisibilité des conversations.</small></span><select id="e94Text" class="select-control"><option value="normal">Normale</option><option value="large">Plus grande</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Animations</b><small>Réduis les mouvements si tu préfères une interface calme.</small></span><select id="e94Motion" class="select-control"><option value="normal">Animations normales</option><option value="reduce">Réduire les animations</option></select></label>',
      '</div>',
      '<p class="tiny-note" id="e94AppearanceStatus" role="status">Préférences enregistrées localement.</p>'
    ].join('');
    grid.append(appearance);

    const session = document.createElement('article');
    session.className = 'panel settings-panel';
    session.dataset.settingsPanel = 'session';
    session.hidden = true;
    session.innerHTML = [
      '<h3>Comportement du chat</h3>',
      '<p>Elunea choisit les IA gratuites automatiquement. Tu n’as pas à sélectionner les modèles.</p>',
      '<div class="elunea-session-controls">',
      '<label class="elunea-setting-row"><span><b>Longueur des réponses vocales</b><small>Réglage repris par l’assistant vocal lorsque disponible.</small></span><select id="e94VoiceLength" class="select-control"><option value="short">Courte</option><option value="normal">Équilibrée</option><option value="detailed">Détaillée</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Lire les réponses à voix haute</b><small>Utilise la synthèse vocale disponible dans le navigateur ou l’application.</small></span><input id="e94VoiceReply" type="checkbox"></label>',
      '<label class="elunea-setting-row"><span><b>Son discret à l’envoi</b><small>Active ou coupe le signal de confirmation.</small></span><input id="e94SendSound" type="checkbox"></label>',
      '<label class="elunea-setting-row"><span><b>Analyse approfondie par défaut</b><small>Plus de perspectives et de vérifications ; les traitements restent soumis aux limites gratuites.</small></span><input id="e94DeepDefault" type="checkbox"></label>',
      '</div>',
      '<p class="tiny-note" id="e94SessionStatus" role="status">Les préférences de cette session sont enregistrées sur cet appareil.</p>'
    ].join('');
    grid.append(session);

    const hardware = document.createElement('article');
    hardware.className = 'panel settings-panel';
    hardware.dataset.settingsPanel = 'hardware';
    hardware.hidden = true;
    hardware.innerHTML = [
      '<h3>Matériel, caméra et autorisations</h3>',
      '<p>Tu peux demander à Elunea d’observer un projet avec la caméra ou de préparer une action sur une carte Arduino. Les autorisations du navigateur restent nécessaires.</p>',
      '<div class="elunea-safety-note"><b>Protection matérielle obligatoire</b><br>Elunea ne doit jamais envoyer une commande GPIO arbitraire. Une action physique doit correspondre à une commande explicitement validée, à des broches réellement annoncées par le firmware, à une limite de durée/vitesse et à un arrêt d’urgence indépendant. Pour équilibrer un bâton, la boucle PID doit tourner localement sur la carte, pas dans le navigateur ou une IA distante.</div>',
      '<div class="button-row" style="margin-top:14px"><button class="btn primary" type="button" id="e94OpenProjects">Ouvrir l’atelier de projets</button><button class="btn secondary" type="button" id="e94OpenCamera">Ouvrir les options caméra</button></div>',
      '<p class="tiny-note">L’observation caméra est désactivée par défaut. Les images ne sont envoyées aux IA que lorsque tu demandes une analyse ou actives explicitement le suivi.</p>',
      '<p class="tiny-note">Les commandes préautorisées par scénario ne sont pas encore un système d’autorisation autonome complet : les commandes existantes restent confirmées et contrôlées par le firmware connecté.</p>'
    ].join('');
    const legacyHardware = $('v45HardwareDetails');
    if (legacyHardware) {
      const summary = legacyHardware.querySelector('summary');
      if (summary) summary.textContent = 'Options techniques : connexion, carte, diagnostic et commandes manuelles';
      hardware.append(legacyHardware);
    }
    grid.append(hardware);

    $('e94Theme').value = read(STORE.theme, 'dark');
    $('e94Accent').value = read(STORE.accent, 'violet');
    $('e94Text').value = read(STORE.text, 'normal');
    $('e94Motion').value = read(STORE.motion, 'normal');
    $('e94VoiceLength').value = $('quickResponseLength')?.value || 'short';
    $('e94VoiceReply').checked = read(STORE.voiceReply, $('quickVoiceReplyDefault')?.checked ? 'true' : 'false') === 'true';
    $('e94SendSound').checked = read(STORE.sendSound, $('quickSendSound')?.checked ? 'true' : 'false') === 'true';
    $('e94DeepDefault').checked = read(STORE.deep, $('chatDeepAnalysis')?.checked ? 'true' : 'false') === 'true';

    $('e94Theme').addEventListener('change', event => { write(STORE.theme,event.target.value);applyPreferences(); });
    $('e94Accent').addEventListener('change', event => { write(STORE.accent,event.target.value);applyPreferences(); });
    $('e94Text').addEventListener('change', event => { write(STORE.text,event.target.value);applyPreferences(); });
    $('e94Motion').addEventListener('change', event => { write(STORE.motion,event.target.value);applyPreferences(); });
    $('e94VoiceLength').addEventListener('change', event => {
      write('elunea_v94_voice_length', event.target.value);
      if ($('quickResponseLength')) { $('quickResponseLength').value = event.target.value; $('quickResponseLength').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94VoiceReply').addEventListener('change', event => {
      write(STORE.voiceReply,event.target.checked);
      if ($('quickVoiceReplyDefault')) { $('quickVoiceReplyDefault').checked = event.target.checked; $('quickVoiceReplyDefault').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94SendSound').addEventListener('change', event => {
      write(STORE.sendSound,event.target.checked);
      if ($('quickSendSound')) { $('quickSendSound').checked = event.target.checked; $('quickSendSound').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94DeepDefault').addEventListener('change', event => {
      write(STORE.deep,event.target.checked);
      if ($('chatDeepAnalysis')) { $('chatDeepAnalysis').checked = event.target.checked; $('chatDeepAnalysis').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94OpenProjects')?.addEventListener('click', () => go('devices'));
    $('e94OpenCamera')?.addEventListener('click', () => {
      go('devices');
      $('e94CameraDisclosure')?.setAttribute('open','');
      $('e94CameraDisclosure')?.scrollIntoView({behavior:'smooth',block:'center'});
    });
  }

  function activateSettings(name) {
    document.querySelectorAll('#screen-settings [data-settings-tab]').forEach(button => {
      const active = button.dataset.settingsTab === name;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('#screen-settings [data-settings-panel]').forEach(panel => {
      panel.hidden = panel.dataset.settingsPanel !== name;
    });
  }

  function addSplash() {
    try {
      if (sessionStorage.getItem('elunea_v94_splash_seen') === '1') return;
      sessionStorage.setItem('elunea_v94_splash_seen','1');
    } catch (_) {}
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const splash = document.createElement('div');
    splash.className = 'elunea-v94-splash';
    splash.setAttribute('role','status');
    splash.setAttribute('aria-label','Elunea démarre');
    splash.innerHTML = '<div class="elunea-v94-splash-mark"><span></span><img src="./elunea-icon-192.png" alt=""></div><strong>ELUNEA</strong><small>À ton écoute.</small>';
    document.body.append(splash);
    window.setTimeout(() => {
      splash.classList.add('is-leaving');
      window.setTimeout(() => splash.remove(), 520);
    }, 1120);
  }

  function simplifySettingsDefaults() {
    const provider = $('settingsDefaultProvider');
    if (provider) provider.value = 'auto';
    const mode = $('settingsDefaultChatMode');
    if (mode) mode.value = 'analysis';
    document.querySelectorAll('#settings-panel [data-settings-tab]').forEach(() => {});
    const ai = document.querySelector('[data-settings-panel="ai"]');
    if (ai) {
      const legacyControls = ['settingsDefaultProvider','settingsDefaultChatMode','quickResponseLength','quickVoiceReplyDefault','quickSendSound'];
      legacyControls.forEach(id => {
        const label = $(id)?.closest('label');
        if (label) label.hidden = true;
      });
    }
  }

  function init() {
    applyPreferences();
    buildNavigation();
    buildChat();
    wrapProjectCamera();
    addProjectVoice();
    addProjectSafety();
    buildSettings();
    simplifySettingsDefaults();
    const observer = new MutationObserver(syncNavigation);
    const title = $('pageTitle');
    if (title) observer.observe(title,{childList:true,subtree:true,characterData:true});
    window.addEventListener('pagehide',() => observer.disconnect(),{once:true});
    go('chat');
    syncNavigation();
    addSplash();
  }

  once(init);
  window.EluneaV94 = Object.freeze({version:'v94-three-space-redesign',activateSettings});
})();
