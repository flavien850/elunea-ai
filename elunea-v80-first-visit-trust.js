/* Elunea V80 — first-visit clarity and data transparency. */
(() => {
  'use strict';

  const copy = Object.freeze({
    accountHint: 'Connecte-toi gratuitement pour envoyer tes demandes aux IA et synchroniser ton espace de travail pris en charge, y compris les conversations du Chat. Sans compte, tes conversations restent uniquement dans ce navigateur.',
    chatStorageTitle: 'Où sont conservées mes conversations ?',
    chatStorageBody: 'Sans compte, l’historique du Chat reste dans le stockage local de ce navigateur. Lorsque tu es connecté, Elunea sauvegarde aussi les conversations dans ton espace Supabase et les recharge avec le même compte sur tes autres appareils. Si la synchronisation échoue, la copie locale est conservée et un message te le signale. Pour archiver ou transférer manuellement tes données, ouvre Réglages → Données → Télécharger une sauvegarde. Effacer les données du navigateur peut supprimer la copie locale ; cela ne supprime pas automatiquement une copie cloud.',
    chatPrivacy: 'Les messages et les fichiers nécessaires à la réponse sont transmis à la passerelle Elunea puis à un fournisseur de la liste blanche zéro dépense (OpenRouter Free, AI Horde, Gemini Free Tier, Groq Free, Cloudflare Workers Free ou Cohere Trial), selon la configuration et la tâche. Consulte la page Données & confidentialité pour connaître les flux et les limites de conservation que nous pouvons confirmer.',
    freeRoutes: 'Le mode Analyse peut consulter jusqu’à huit modèles distincts depuis six sources zéro dépense : OpenRouter Free, AI Horde, Gemini Free Tier, Groq Free, Cloudflare Workers Free et Cohere Trial. Le nombre réel dépend des clés et attestations configurées, de la tâche, des catalogues et des quotas.'
  });

  const $ = selector => document.querySelector(selector);
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  function addStyles() {
    if ($('#v80ExperienceStyles')) return;
    const style = make('style');
    style.id = 'v80ExperienceStyles';
    style.textContent = [
      '.v80-chat-data-note{margin:10px 0 12px;padding:10px 12px;border:1px solid var(--line,#30394d);border-radius:11px;background:var(--panel-soft,rgba(100,120,160,.04));font-size:.82rem;line-height:1.55}',
      '.v80-chat-data-note summary{cursor:pointer;font-weight:650;color:var(--muted,#aab4c8)}',
      '.v80-chat-data-note p{margin:8px 0 0;color:var(--muted,#aab4c8)}',
      '.v80-chat-data-note a{display:inline-block;margin-top:6px;color:var(--accent,#a99aff);text-underline-offset:3px}',
      '.v80-data-link{font-size:.84rem;line-height:1.5}'
    ].join('');
    document.head.append(style);
  }

  function updateAccountHint() {
    const hint = $('#v71AccountHint p');
    if (hint) hint.textContent = copy.accountHint;
  }

  function addChatStorageDisclosure() {
    const chat = $('#screen-chat .chat-layout');
    if (!chat || $('#v80ChatDataNote')) return;

    const details = make('details', 'v80-chat-data-note');
    details.id = 'v80ChatDataNote';
    const summary = make('summary', '', copy.chatStorageTitle);
    const body = make('p', '', copy.chatStorageBody);
    const privacy = make('p', '', copy.chatPrivacy);
    const link = make('a', '', 'Lire les informations sur les données');
    link.href = './donnees.html';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    details.append(summary, body, privacy, link);

    const anchor = $('#chatModeInfo');
    if (anchor) anchor.insertAdjacentElement('afterend', details);
    else {
      const messages = $('#chatMessages');
      if (messages) chat.insertBefore(details, messages);
      else chat.append(details);
    }
  }

  function addAccountDataLink() {
    const panel = $('[data-settings-panel="account"]');
    if (!panel || $('#v80AccountDataLink')) return;
    const line = make('p', 'tiny-note v80-data-link');
    line.id = 'v80AccountDataLink';
    line.append(document.createTextNode('Pour savoir ce qui est conservé sur cet appareil ou synchronisé avec ton compte : '));
    const link = make('a', '', 'Données & confidentialité');
    link.href = './donnees.html';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    line.append(link);
    const status = $('#authStatus');
    if (status) status.insertAdjacentElement('afterend', line);
    else panel.append(line);
  }

  function init() {
    addStyles();
    updateAccountHint();
    addChatStorageDisclosure();
    addAccountDataLink();
  }

  window.EluneaV80Experience = Object.freeze({copy, init});
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
    else init();
  }
})();
