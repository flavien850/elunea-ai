/* Elunea V79 — a calmer, simpler default experience. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const originals = new WeakMap();
  const SIMPLE_CLASS = 'elunea-simple-mode';

  function isSimple() {
    return document.documentElement.classList.contains(SIMPLE_CLASS);
  }

  function replaceCopy(node, value, simple) {
    if (!node) return;
    if (!originals.has(node)) originals.set(node, node.innerHTML);
    if (simple) node.textContent = value;
    else node.innerHTML = originals.get(node);
  }

  function syncHome(simple) {
    const panel = $('v35StartPanel');
    if (!panel) return;

    replaceCopy(panel.querySelector('h2'), 'Que veux-tu faire ?', simple);
    replaceCopy(
      panel.querySelector('.v35-start-lead'),
      'Choisis une action. Tu peux expliquer ton idée avec tes mots : Elunea te guide.',
      simple
    );

    const cards = Array.from(panel.querySelectorAll('.v35-start-step'));
    const copy = {
      0: {
        title: 'Poser une question',
        description: 'Demande de l’aide, une explication ou une idée.',
        action: 'Discuter'
      },
      1: {
        title: 'Construire un projet',
        description: 'Décris ce que tu veux construire. Elunea t’accompagne.',
        action: 'Créer mon projet'
      },
      3: {
        title: 'Créer un fichier',
        description: 'Prépare un texte, un document ou du code.',
        action: 'Créer un fichier'
      }
    };
    cards.forEach((card, index) => {
      const item = copy[index];
      if (!item) return;
      replaceCopy(card.querySelector('b'), item.title, simple);
      replaceCopy(card.querySelector('p'), item.description, simple);
      replaceCopy(card.querySelector('button'), item.action, simple);
    });

    replaceCopy(panel.querySelector('.v35-start-discover'), '', simple);
    replaceCopy(panel.querySelector('.v35-start-foot'), '', simple);
  }

  function syncMobileNav() {
    const nav = $('v71MobileNav');
    if (!nav) return;

    nav.querySelector('[data-view="projects"]')?.remove();
    let account = $('v79MobileAccount');
    if (!account) {
      account = document.createElement('button');
      account.id = 'v79MobileAccount';
      account.type = 'button';
      account.className = 'nav-item';
      account.dataset.view = 'settings';
      account.setAttribute('aria-label', 'Ouvrir mon compte');
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '⚙';
      const label = document.createElement('b');
      label.textContent = 'Compte';
      account.append(icon, label);
      account.addEventListener('click', () => {
        if (typeof window.showView === 'function') window.showView('settings');
        else document.querySelector('.main-nav [data-view="settings"]')?.click();
      });
      nav.append(account);
    }
  }

  function syncChat(simple) {
    const note = $('v79ChatNote');
    const input = $('chatInput');
    const attach = $('attachTextBtn');
    const guideSummary = $('v72FileGuide')?.querySelector('summary');

    if (note) note.hidden = !simple;

    if (input) {
      if (!input.dataset.v79OriginalPlaceholder) {
        input.dataset.v79OriginalPlaceholder = input.placeholder || '';
      }
      input.placeholder = simple
        ? 'Écris simplement ce que tu veux faire…'
        : input.dataset.v79OriginalPlaceholder;
    }

    replaceCopy(attach, '＋ Ajouter un fichier', simple);
    replaceCopy(guideSummary, 'Aide sur les fichiers', simple);
  }

  function addChatNote() {
    if ($('v79ChatNote')) return;
    const chat = document.querySelector('#screen-chat .chat-layout');
    const messages = $('chatMessages');
    if (!chat || !messages) return;

    const note = document.createElement('p');
    note.id = 'v79ChatNote';
    note.className = 'v79-chat-note';
    note.textContent = 'Écris ta demande comme tu la formulerais à quelqu’un. Elunea choisit automatiquement le parcours IA gratuit disponible.';
    note.hidden = true;
    messages.insertAdjacentElement('beforebegin', note);
  }

  function syncMode() {
    const simple = isSimple();
    document.documentElement.classList.toggle('elunea-v79-simple-mode', simple);

    const toggle = $('v35ModeToggle');
    const status = $('v35ModeStatus');
    if (toggle) {
      toggle.textContent = simple ? 'Voir les options avancées' : 'Revenir au mode simple';
      toggle.setAttribute('aria-label', simple ? 'Afficher les options avancées' : 'Revenir au mode simple');
    }
    if (status) {
      status.textContent = simple
        ? 'Tu peux commencer sans rien configurer.'
        : 'Tous les menus et réglages sont affichés.';
    }

    syncHome(simple);
    syncMobileNav();
    syncChat(simple);
  }

  function addStyles() {
    if ($('v79Styles')) return;
    const style = document.createElement('style');
    style.id = 'v79Styles';
    style.textContent = [
      'html.elunea-simple-mode #screen-overview>.hero-panel{display:none!important}',
      'html.elunea-simple-mode #screen-overview #v35StartPanel{margin-top:0}',
      'html.elunea-simple-mode #screen-overview #v35StartPanel .v35-step-number{display:none!important}',
      'html.elunea-simple-mode #screen-overview #v35StartPanel .v35-start-discover,html.elunea-simple-mode #screen-overview #v35StartPanel .v35-start-foot{display:none!important}',
      'html.elunea-simple-mode #screen-overview #v35StartPanel .v35-start-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}',
      'html.elunea-simple-mode #v71SimpleNav [data-view="projects"]{display:none!important}',
      'html.elunea-simple-mode #v71MobileNav{grid-template-columns:repeat(5,minmax(0,1fr))}',
      'html.elunea-simple-mode #screen-chat #chatModeInfo{display:none!important}',
      'html.elunea-simple-mode #screen-chat .v79-chat-note{display:block!important;margin:0 0 12px;color:var(--muted,#aab4c8);font-size:.88rem;line-height:1.5}',
      'html.elunea-simple-mode #v71BoardChoices .v71-choice:nth-child(2),html.elunea-simple-mode #v71BoardChoices .v71-choice:nth-child(3),html.elunea-simple-mode #v71BoardChoices .v71-choice:nth-child(5),html.elunea-simple-mode #v71BoardChoices .v71-choice:nth-child(6){display:none!important}',
      'html.elunea-simple-mode #v71ProjectChoices .v71-choice:nth-child(4),html.elunea-simple-mode #v71ProjectChoices .v71-choice:nth-child(5){display:none!important}',
      'html.elunea-simple-mode .v71-choice-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))}',
      '@media(max-width:760px){html.elunea-simple-mode #screen-overview #v35StartPanel .v35-start-grid{grid-template-columns:1fr}html.elunea-simple-mode #v71MobileNav{grid-template-columns:repeat(5,minmax(0,1fr))}}'
    ].join('');
    document.head.append(style);
  }

  function init() {
    addStyles();
    addChatNote();
    syncMode();

    const observer = new MutationObserver(syncMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
    window.addEventListener('pagehide', () => observer.disconnect(), {once: true});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, {once: true});
  } else {
    init();
  }

  window.EluneaV79SimpleMode = Object.freeze({isSimple, syncMode});
})();
