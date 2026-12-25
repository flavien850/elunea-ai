/* Elunea V74 — bounded chat context, readable responses, practical controls and simpler Arduino entry. */
(() => {
  'use strict';
  const MAX_HISTORY_MESSAGES = 24;
  const MAX_HISTORY_CHARS = 36000;
  const LATEST_MESSAGE_CHARS = 18000;
  const OLDER_MESSAGE_CHARS = 9000;
  const $ = id => document.getElementById(id);

  function buildHistory(messages) {
    const source = (Array.isArray(messages) ? messages : []).filter(message => {
      if (!message || (message.role !== 'user' && message.role !== 'assistant')) return false;
      const content = String(message.content || '');
      if (message.agentName === 'Elunea · indisponibilité' ||
          content.startsWith('La demande n’a pas pu être terminée.')) return false;
      return true;
    }).slice(-MAX_HISTORY_MESSAGES);
    const selected = [];
    let used = 0;
    for (let index = source.length - 1; index >= 0; index -= 1) {
      const message = source[index];
      let content = String(message.optimizedContent || message.content || '');
      const limit = index === source.length - 1 ? LATEST_MESSAGE_CHARS : OLDER_MESSAGE_CHARS;
      if (content.length > limit) {
        content = '[Début du message abrégé pour préserver le contexte récent.]\n' + content.slice(-limit);
      }
      if (used + content.length > MAX_HISTORY_CHARS) {
        if (selected.length) break;
        content = content.slice(-MAX_HISTORY_CHARS);
      }
      selected.push({role:message.role, content:content});
      used += content.length;
      if (used >= MAX_HISTORY_CHARS) break;
    }
    return selected.reverse();
  }

  function addStyles() {
    if ($('v74Styles')) return;
    const style = document.createElement('style');
    style.id = 'v74Styles';
    style.textContent = [
      '.v74-message-tools{display:flex;justify-content:flex-end;gap:7px;margin:8px 0 0}',
      '.v74-copy{min-height:30px;padding:5px 10px;border:1px solid var(--line,#30394d);border-radius:8px;background:transparent;color:var(--muted,#aab4c8);font:inherit;font-size:.75rem;cursor:pointer}',
      '.v74-copy:hover{border-color:var(--accent,#8b7cff);color:var(--text,#fff)}',
      '.v74-chat-note{margin:8px 0 12px;color:var(--muted,#aab4c8);font-size:.77rem;line-height:1.45}',
      '.v74-arduino-simple{margin:12px 0 16px;padding:clamp(14px,2.4vw,22px);border:1px solid var(--accent,#8b7cff);border-radius:16px;background:linear-gradient(145deg,rgba(139,124,255,.12),rgba(100,120,160,.035))}',
      '.v74-arduino-simple h2{margin:0 0 7px;font-size:clamp(1.2rem,2.4vw,1.55rem)}',
      '.v74-arduino-simple p{margin:6px 0;color:var(--muted,#aab4c8);line-height:1.5;font-size:.9rem}',
      '.v74-arduino-simple textarea{display:block;width:100%;min-height:118px;margin:12px 0;padding:13px;border:1px solid var(--line,#424b60);border-radius:12px;background:var(--panel,#151c2d);color:var(--text,#fff);font:inherit;font-size:16px;line-height:1.5;resize:vertical;box-sizing:border-box}',
      '.v74-arduino-examples{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}',
      '.v74-arduino-example{padding:8px 11px;border:1px solid var(--line,#30394d);border-radius:999px;background:var(--panel,#151c2d);color:inherit;font:inherit;font-size:.8rem;cursor:pointer}',
      '.v74-arduino-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '.v74-arduino-actions .btn{min-height:44px}',
      '.v74-arduino-status{min-height:1.5em;margin-top:10px!important;font-size:.82rem!important}',
      'html.elunea-simple-mode #screen-devices #v45ArduinoWorkspace #v71ArduinoGuide{display:none!important}',
      'html.elunea-simple-mode #screen-devices #v45ArduinoWorkspace.v74-show-advanced #v71ArduinoGuide{display:grid!important}',
      'html.elunea-simple-mode #screen-devices #v45ArduinoWorkspace.v74-show-advanced #v45PromptCard,html.elunea-simple-mode #screen-devices #v45ArduinoWorkspace.v74-show-advanced #v45SetupDetails{display:block!important}',
      '@media(max-width:600px){.v74-arduino-examples{display:grid;grid-template-columns:1fr}.v74-arduino-example{text-align:left}.v74-arduino-actions{display:grid;grid-template-columns:1fr}}'
    ].join('');
    document.head.append(style);
  }

  async function copyText(value) {
    const text = String(value || '');
    if (!text) throw new Error('Cette réponse est vide.');
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    const copied = document.execCommand && document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('La copie automatique est indisponible sur ce navigateur.');
  }

  function enhanceWelcomePrompts() {
    const row = document.querySelector('#chatMessages .suggestion-row');
    if (!row || row.querySelector('[data-v74-prompt]')) return;
    const prompts = [
      ['🧩 Résoudre un problème', 'Aide-moi à résoudre ce problème. Commence par identifier ce qui manque, puis propose une méthode simple et vérifiable.'],
      ['🛠️ Créer un résultat', 'Aide-moi à créer un résultat concret et utilisable. Pose-moi une seule question à la fois, puis prépare le livrable complet.'],
      ['💬 Expliquer simplement', 'Explique-moi ce sujet avec des mots simples, un exemple concret et les erreurs fréquentes à éviter.']
    ];
    prompts.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.prompt = item[1];
      button.dataset.v74Prompt = 'true';
      button.textContent = item[0];
      row.append(button);
    });
  }

  function decorateAssistantMessages() {
    const root = $('chatMessages');
    if (!root) return;
    root.querySelectorAll('.message:not(.user)').forEach(message => {
      if (message.querySelector('.v74-message-tools')) return;
      const body = message.querySelector('.message-body');
      if (!body) return;
      const tools = document.createElement('div');
      tools.className = 'v74-message-tools';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'v74-copy';
      copy.dataset.v74Copy = 'true';
      copy.textContent = 'Copier la réponse';
      tools.append(copy);
      body.insertAdjacentElement('afterend', tools);
    });
  }

  function installChatActions() {
    const root = $('chatMessages');
    if (!root || root.dataset.v74Ready === 'true') return;
    root.dataset.v74Ready = 'true';
    root.addEventListener('click', async event => {
      const button = event.target.closest('[data-v74-copy]');
      if (!button) return;
      const message = button.closest('.message');
      const body = message && message.querySelector('.message-body');
      try {
        await copyText(body ? (body.innerText || body.textContent || '') : '');
        button.textContent = 'Copié ✓';
        const status = $('chatStatus');
        if (status) status.textContent = 'Réponse copiée dans le presse-papiers.';
        window.setTimeout(() => { if (button.isConnected) button.textContent = 'Copier la réponse'; }, 1800);
      } catch (error) {
        const status = $('chatStatus');
        if (status) status.textContent = error.message;
      }
    });
    const status = $('chatStatus');
    if (status) {
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
    }
    const info = $('chatModeInfo');
    if (info && !$('v74ChatNote')) {
      const note = document.createElement('p');
      note.id = 'v74ChatNote';
      note.className = 'v74-chat-note';
      note.textContent = 'Astuce : donne ton objectif, le contexte et le résultat attendu. Elunea conserve les échanges récents pertinents et abrège les anciens messages trop longs pour éviter de noyer la question actuelle.';
      info.insertAdjacentElement('afterend', note);
    }
    enhanceWelcomePrompts();
    decorateAssistantMessages();
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        enhanceWelcomePrompts();
        decorateAssistantMessages();
      });
      observer.observe(root, {childList:true, subtree:true});
      window.addEventListener('pagehide', () => observer.disconnect(), {once:true});
    }
  }

  function buildSimpleArduinoStart() {
    const workspace = $('v45ArduinoWorkspace');
    if (!workspace || $('v74ArduinoSimpleStart')) return;
    $('v73ArduinoIntro')?.remove();
    const panel = document.createElement('section');
    panel.id = 'v74ArduinoSimpleStart';
    panel.className = 'v74-arduino-simple';
    panel.innerHTML = [
      '<span class="eyebrow">ARDUINO · MODE ACCOMPAGNÉ</span>',
      '<h2>Raconte simplement ce que tu veux fabriquer</h2>',
      '<p>Tu n’as pas besoin de connaître la carte, les composants ou les branchements. Décris ton idée comme tu l’expliquerais à un ami : Elunea fera une première proposition et te dira ce qu’il faut vérifier.</p>',
      '<textarea id="v74ArduinoIdea" rows="4" aria-label="Décris ton projet Arduino" placeholder="Exemple : je voudrais un petit robot qui avance, détecte les obstacles et s’arrête avant de les toucher. Je ne sais pas quels composants choisir."></textarea>',
      '<div class="v74-arduino-examples">',
      '<button class="v74-arduino-example" type="button" data-v74-idea="Je veux une lumière qui s’allume automatiquement quand quelqu’un entre dans une pièce.">💡 Lumière automatique</button>',
      '<button class="v74-arduino-example" type="button" data-v74-idea="Je veux fabriquer un robot à deux roues qui évite les obstacles.">🤖 Robot qui évite les obstacles</button>',
      '<button class="v74-arduino-example" type="button" data-v74-idea="Je veux arroser mes plantes automatiquement quand la terre est sèche.">🌱 Arrosage automatique</button>',
      '</div>',
      '<div class="v74-arduino-actions"><button class="btn primary" type="button" id="v74ArduinoBuild">Préparer mon projet avec l’IA</button><button class="btn secondary" type="button" id="v74ArduinoAdvanced" aria-expanded="false">Afficher les options techniques</button></div>',
      '<p class="v74-arduino-status" id="v74ArduinoStatus" role="status" aria-live="polite">La carte et les broches peuvent rester inconnues au départ. Rien ne sera envoyé au matériel pendant la conception.</p>'
    ].join('');
    const heading = workspace.querySelector('.v45-start-heading');
    const oldGuide = $('v71ArduinoGuide');
    if (heading) heading.insertAdjacentElement('afterend', panel);
    else if (oldGuide) oldGuide.insertAdjacentElement('beforebegin', panel);
    else workspace.prepend(panel);

    panel.addEventListener('click', event => {
      const example = event.target.closest('[data-v74-idea]');
      if (example) {
        const input = $('v74ArduinoIdea');
        if (input) { input.value = example.dataset.v74Idea; input.focus(); }
        return;
      }
      const advanced = event.target.closest('#v74ArduinoAdvanced');
      if (advanced) {
        const enabled = workspace.classList.toggle('v74-show-advanced');
        advanced.setAttribute('aria-expanded', String(enabled));
        advanced.textContent = enabled ? 'Masquer les options techniques' : 'Afficher les options techniques';
        return;
      }
      const build = event.target.closest('#v74ArduinoBuild');
      if (!build) return;
      const idea = String($('v74ArduinoIdea')?.value || '').trim();
      const target = $('v45FreeProject');
      const trigger = $('v45AutoFill');
      const visibleStatus = $('v74ArduinoStatus');
      if (!idea) {
        if (visibleStatus) visibleStatus.textContent = 'Décris ton idée ou sélectionne un exemple avant de continuer.';
        $('v74ArduinoIdea')?.focus();
        return;
      }
      if (!target || !trigger) {
        if (visibleStatus) visibleStatus.textContent = 'Le configurateur IA Arduino n’est pas chargé. Recharge la page et réessaie.';
        return;
      }
      target.value = idea + '\n\nConçois ce projet pour un débutant. Recommande la carte et les composants adaptés si je ne les connais pas. Explique les étapes sans jargon et signale les informations à vérifier. N’active aucune sortie physique.';
      target.dispatchEvent(new Event('input', {bubbles:true}));
      build.disabled = true;
      build.textContent = 'Préparation en cours…';
      if (visibleStatus) visibleStatus.textContent = 'Elunea analyse ton idée et prépare une première proposition. Cela peut prendre un moment ; aucune action physique ne sera lancée.';
      const legacyStatus = $('v45AutoFillStatus');
      if (legacyStatus) legacyStatus.textContent = '';
      if (trigger.disabled) {
        build.disabled = false;
        build.textContent = 'Réessayer la préparation';
        if (visibleStatus) visibleStatus.textContent = 'Une préparation est déjà en cours. Attends son résultat avant de relancer.';
        return;
      }
      let lastStatus = '';
      const syncStatus = () => {
        const current = String(legacyStatus?.textContent || '');
        if (current && current !== lastStatus) {
          lastStatus = current;
          if (visibleStatus) visibleStatus.textContent = current;
          if (/^IA\s*:|^Configuration IA impossible/i.test(current)) {
            build.disabled = false;
            build.textContent = 'Préparer mon projet avec l’IA';
          }
        }
      };
      let observer = null;
      if (legacyStatus && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(syncStatus);
        observer.observe(legacyStatus, {childList:true, subtree:true, characterData:true});
      }
      try {
        trigger.click();
        syncStatus();
        window.setTimeout(() => {
          syncStatus();
          if (observer) observer.disconnect();
          if (build.disabled) {
            build.disabled = false;
            build.textContent = 'Réessayer la préparation';
            if (visibleStatus && !/^IA\s*:|^Configuration IA impossible/i.test(visibleStatus.textContent)) {
              visibleStatus.textContent = 'La préparation n’a pas confirmé de résultat. Vérifie ton compte et les IA disponibles avant de relancer.';
            }
          }
        }, 160000);
      } catch (error) {
        if (observer) observer.disconnect();
        build.disabled = false;
        build.textContent = 'Réessayer la préparation';
        if (visibleStatus) visibleStatus.textContent = 'Préparation impossible : ' + error.message;
      }
    });
    const simple = document.documentElement.classList.contains('elunea-simple-mode');
    if (!simple) workspace.classList.add('v74-show-advanced');
  }

  function simplifyVoiceLanding() {
    const voice = $('screen-parler');
    if (!voice) return;
    const status = $('quickStatus');
    if (status) status.textContent = 'Maintiens le bouton rond pour parler, puis relâche pour envoyer. Tu peux aussi choisir « Écrire ».';
    const mic = $('quickMic');
    if (mic) mic.setAttribute('aria-label', 'Maintenir le bouton pour parler, relâcher pour envoyer');
    document.querySelectorAll('.v71-simple-nav [data-view="overview"]').forEach(button => {
      button.dataset.view = 'parler';
      button.textContent = '◉ Parler';
      button.setAttribute('aria-label', 'Ouvrir le chat vocal');
    });
  }

  function init() {
    addStyles();
    installChatActions();
    buildSimpleArduinoStart();
    simplifyVoiceLanding();
  }

  window.EluneaV74Chat = Object.freeze({
    buildHistory:buildHistory,
    limits:Object.freeze({messages:MAX_HISTORY_MESSAGES,characters:MAX_HISTORY_CHARS,latestMessageCharacters:LATEST_MESSAGE_CHARS})
  });

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
    else init();
  }
})();