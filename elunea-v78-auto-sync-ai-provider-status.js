/* Elunea V78 — guided AI setup aligned with the providers actually enabled in strict-free mode. */
(() => {
  'use strict';

  const SUPABASE_SECRETS_URL = 'https://supabase.com/dashboard/project/hfosegnpsqdpadtsrdcf/functions/secrets';
  const OPENROUTER_KEY_URL = 'https://openrouter.ai/settings/keys';
  const FREE_SERVER_PROVIDERS = Object.freeze(['openrouter', 'aihorde']);
  const PROVIDERS = Object.freeze([
    Object.freeze({ id: 'openrouter', name: 'OpenRouter Free', purpose: 'Chat, code et comparaison de modèles', secret: 'OPENROUTER_API_KEY', requiresKey: true }),
    Object.freeze({ id: 'aihorde', name: 'AI Horde', purpose: 'Chat et images via des workers communautaires', secret: null, requiresKey: false }),
    Object.freeze({ id: 'puter', name: 'Puter', purpose: 'Chat facultatif avec ton compte personnel et des modèles :free vérifiés', secret: null, requiresKey: false }),
    Object.freeze({ id: 'pollinations', name: 'Pollinations Classic', purpose: 'Images dans le Studio, sans clé', secret: null, requiresKey: false })
  ]);

  const $ = id => document.getElementById(id);
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  function connectionSummary(data) {
    const providers = data && data.providers && typeof data.providers === 'object' ? data.providers : {};
    return Object.freeze({
      openrouterSecretPresent: providers.openrouter === true,
      aihordeConnectorAvailable: providers.aihorde === true,
      strictFreeMode: data?.freeOnly === true,
      geminiTranscriptionReady: data?.geminiFreeMedia?.transcription === true
    });
  }

  function setProviderStatus(id, message, state) {
    const node = $(id);
    if (!node) return;
    node.textContent = message;
    node.dataset.state = state || 'neutral';
  }

  function renderConnectionSummary(state) {
    setProviderStatus('v78AiOpenRouterState', state.openrouterSecretPresent
      ? 'Secret OPENROUTER_API_KEY détecté côté serveur. La clé n’a pas encore été testée auprès d’OpenRouter.'
      : 'Secret absent : ajoute OPENROUTER_API_KEY dans les secrets Supabase.', state.openrouterSecretPresent ? 'present' : 'missing');
    setProviderStatus('v78AiHordeState', state.aihordeConnectorAvailable
      ? 'Connecteur intégré sans clé. Les workers et les délais sont variables et doivent être vérifiés au moment de la requête.'
      : 'Connecteur AI Horde non signalé par la passerelle.', state.aihordeConnectorAvailable ? 'present' : 'warning');
    setProviderStatus('v78AiModeState', state.strictFreeMode
      ? 'Mode gratuit strict confirmé par la passerelle.'
      : 'Attention : le mode gratuit strict n’est pas confirmé. Vérifie la configuration avant toute utilisation.', state.strictFreeMode ? 'present' : 'warning');
  }

  function openAccountSettings() {
    document.querySelector('[data-view="settings"]')?.click();
    document.querySelector('[data-settings-tab="account"]')?.click();
    $('authEmail')?.focus({ preventScroll: true });
  }

  function showSignInAction(status) {
    let button = $('v78AiSignInButton');
    if (!button) {
      button = make('button', 'btn primary', 'Ouvrir la connexion Elunea');
      button.id = 'v78AiSignInButton';
      button.type = 'button';
      button.addEventListener('click', openAccountSettings);
      status.insertAdjacentElement('afterend', button);
    }
  }

  function hideSignInAction() {
    $('v78AiSignInButton')?.remove();
  }

  function connectionStatusMessage(state, heading = '') {
    const pieces = [
      state.openrouterSecretPresent ? 'OpenRouter : secret présent (clé non testée)' : 'OpenRouter : secret absent',
      state.aihordeConnectorAvailable ? 'AI Horde : connecteur intégré (workers variables)' : 'AI Horde : connecteur indisponible',
      state.strictFreeMode ? 'mode gratuit strict confirmé' : 'mode gratuit strict non confirmé'
    ];
    if (state.geminiTranscriptionReady) pieces.push('Gemini : transcription audio uniquement, pas de chat');
    const explanation = 'La présence du secret ne garantit pas sa validité. Pour tester une vraie réponse, ouvre le Centre des IA et lance volontairement « Tester cette IA ».';
    return (heading ? heading + ' — ' : '') + pieces.join(' · ') + '. ' + explanation;
  }

  function handleProvidersUpdated(event) {
    const data = event && event.detail;
    if (!data || typeof data !== 'object') return;
    const state = connectionSummary(data);
    renderConnectionSummary(state);
    const status = $('v78AiInstallStatus');
    if (status) {
      status.textContent = connectionStatusMessage(state, 'Statut actualisé automatiquement après connexion');
      hideSignInAction();
    }
  }

  function handleProvidersCleared() {
    setProviderStatus('v78AiOpenRouterState', 'Connecte-toi pour vérifier la présence du secret serveur.', 'neutral');
    setProviderStatus('v78AiHordeState', 'Connecte-toi pour lire le statut du connecteur.', 'neutral');
    setProviderStatus('v78AiModeState', 'Mode gratuit strict : état non vérifié.', 'neutral');
    const status = $('v78AiInstallStatus');
    if (status) status.textContent = 'Déconnecté : reconnecte-toi à Elunea pour actualiser les statuts des moteurs IA.';
    hideSignInAction();
  }

  function copyText(value, status) {
    const done = () => { if (status) status.textContent = 'Nom du secret copié : OPENROUTER_API_KEY. Aucune clé API n’a été copiée.'; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(done).catch(() => fallbackCopy(value, done, status));
      return;
    }
    fallbackCopy(value, done, status);
  }

  function fallbackCopy(value, done, status) {
    const area = make('textarea', 'v78-copy-buffer');
    area.value = value;
    area.setAttribute('readonly', '');
    document.body.append(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) {}
    area.remove();
    if (copied) done();
    else if (status) status.textContent = 'Copie indisponible : sélectionne manuellement OPENROUTER_API_KEY.';
  }

  function openProviderCenter() {
    if (typeof window.showView === 'function') {
      window.showView('providers');
      return;
    }
    document.querySelector('[data-view="providers"]')?.click();
  }

  function showPuterCard() {
    openProviderCenter();
    const card = $('v41PuterCard');
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('v41PuterConnect')?.focus({ preventScroll: true });
    }
  }

  function addStyles() {
    if ($('v78AiInstallStyles')) return;
    const style = make('style');
    style.id = 'v78AiInstallStyles';
    style.textContent = [
      '.v78-ai-install{margin:18px 0 20px;padding:clamp(16px,2.4vw,24px);border:1px solid var(--line,#30394d);border-radius:18px;background:var(--panel,rgba(100,120,160,.06))}',
      '.v78-ai-install h2,.v78-ai-install h3{margin-top:0}.v78-ai-lead{max-width:850px;line-height:1.55;color:var(--muted,#aab4c8)}',
      '.v78-ai-flow{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin:16px 0}',
      '.v78-ai-step,.v78-ai-card{min-width:0;padding:13px;border:1px solid var(--line,#30394d);border-radius:13px;background:var(--panel-soft,rgba(100,120,160,.05))}',
      '.v78-ai-step strong,.v78-ai-card h4{display:block;margin:0 0 6px}.v78-ai-step p,.v78-ai-card p{margin:0;color:var(--muted,#aab4c8);font-size:.9rem;line-height:1.5}',
      '.v78-ai-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}',
      '.v78-ai-pill{border:1px solid var(--line,#30394d);border-radius:999px;padding:4px 8px;font-size:.72rem}',
      '.v78-ai-card-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:10px;margin:12px 0}',
      '.v78-ai-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}',
      '.v78-ai-note{margin-top:14px;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;font-size:.88rem;line-height:1.5}',
      '.v78-ai-note p{margin:5px 0}.v78-ai-status{min-height:1.5em;margin:12px 0 0;font-size:.88rem}',
      '.v78-ai-provider-status{margin:10px 0 0;padding:9px 10px;border:1px solid var(--line,#30394d);border-radius:9px;font-size:.82rem;line-height:1.45;color:var(--muted,#aab4c8)}',
      '.v78-ai-provider-status[data-state="present"]{border-color:rgba(55,180,130,.45)}',
      '.v78-ai-provider-status[data-state="missing"]{border-color:rgba(210,160,80,.5)}',
      '.v78-ai-provider-status[data-state="warning"]{border-color:rgba(210,130,80,.55)}',
      '.v78-copy-buffer{position:fixed;left:-10000px;top:0;width:1px;height:1px}'
    ].join('');
    document.head.append(style);
  }

  function makeLink(label, url, primary = false) {
    const link = make('a', 'btn ' + (primary ? 'primary' : 'secondary'), label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function buildPanel() {
    const grid = $('providerGrid');
    if (!grid || $('v78AiInstallPanel')) return;

    $('v40AiInstallPanel')?.remove();
    addStyles();

    const panel = make('section', 'v78-ai-install');
    panel.id = 'v78AiInstallPanel';
    panel.setAttribute('aria-labelledby', 'v78AiInstallTitle');

    const title = make('h2', '', 'Connecter les IA à Elunea');
    title.id = 'v78AiInstallTitle';
    const intro = make('p', 'v78-ai-lead',
      'Voici le parcours réellement compatible avec le mode gratuit strict actuel. Commence par OpenRouter : c’est la clé qui manque pour activer le chat multi-modèles. Les autres moteurs gratuits déjà intégrés ne demandent pas tous une clé.');
    panel.append(title, intro);

    const flow = make('div', 'v78-ai-flow');
    [
      ['1 · Créer la clé', 'Ouvre le compte officiel OpenRouter et crée une clé nommée Elunea. Ne l’envoie jamais dans le chat.'],
      ['2 · La garder côté serveur', 'Dans Supabase → Edge Functions → Secrets, ajoute OPENROUTER_API_KEY avec la valeur de ta clé. Ne la colle pas dans Elunea ni dans le code.'],
      ['3 · Vérifier puis tester', 'Connecte-toi à Elunea, vérifie la configuration ci-dessous, puis utilise « Tester cette IA » dans le Centre des IA.']
    ].forEach(([heading, description]) => {
      const step = make('article', 'v78-ai-step');
      step.append(make('strong', '', heading), make('p', '', description));
      flow.append(step);
    });
    panel.append(flow);

    const heading = make('h3', '', 'Moteurs disponibles maintenant');
    panel.append(heading);
    const cards = make('div', 'v78-ai-card-grid');

    const openrouter = make('article', 'v78-ai-card');
    const openrouterHead = make('div', 'v78-ai-card-head');
    openrouterHead.append(make('h4', '', 'OpenRouter Free'), make('span', 'v78-ai-pill', 'Route gratuite · secret serveur'));
    openrouter.append(openrouterHead,
      make('p', '', 'Alimente le chat, le code et les analyses. Le serveur utilise la route openrouter/free et ne bascule pas vers une route payante.'));
    const openrouterStatus = make('p', 'v78-ai-provider-status', 'État non vérifié : connecte-toi puis lance la vérification.');
    openrouterStatus.id = 'v78AiOpenRouterState';
    openrouterStatus.setAttribute('aria-live', 'polite');
    openrouter.append(openrouterStatus);
    const openrouterActions = make('div', 'v78-ai-actions');
    const copy = make('button', 'btn secondary', 'Copier le nom du secret');
    copy.type = 'button';
    copy.addEventListener('click', () => copyText('OPENROUTER_API_KEY', $('v78AiInstallStatus')));
    openrouterActions.append(makeLink('Créer ma clé OpenRouter', OPENROUTER_KEY_URL, true),
      makeLink('Ouvrir les secrets Supabase', SUPABASE_SECRETS_URL), copy);
    openrouter.append(openrouterActions);
    cards.append(openrouter);

    const horde = make('article', 'v78-ai-card');
    const hordeHead = make('div', 'v78-ai-card-head');
    hordeHead.append(make('h4', '', 'AI Horde'), make('span', 'v78-ai-pill', 'Sans clé · route communautaire'));
    horde.append(hordeHead,
      make('p', '', 'Le chat et les images passent par des workers communautaires. Le service ne demande pas de clé, mais les modèles, les files d’attente et les délais varient.'));
    const hordeStatus = make('p', 'v78-ai-provider-status', 'État non vérifié : connecte-toi puis lance la vérification.');
    hordeStatus.id = 'v78AiHordeState';
    hordeStatus.setAttribute('aria-live', 'polite');
    horde.append(hordeStatus);
    const hordeActions = make('div', 'v78-ai-actions');
    hordeActions.append(makeLink('Voir AI Horde', 'https://aihorde.net'), make('button', 'btn secondary', 'Ouvrir le Centre des IA'));
    hordeActions.lastChild.addEventListener('click', openProviderCenter);
    horde.append(hordeActions);
    cards.append(horde);

    const puter = make('article', 'v78-ai-card');
    const puterHead = make('div', 'v78-ai-card-head');
    puterHead.append(make('h4', '', 'Puter'), make('span', 'v78-ai-pill', 'Optionnel · compte personnel'));
    puter.append(puterHead,
      make('p', '', 'Puter se connecte séparément. Elunea ne retient que les variantes :free dont les coûts entrée et sortie sont explicitement nuls. Les quotas restent ceux de ton compte et les messages sont envoyés directement à Puter.'));
    const puterActions = make('div', 'v78-ai-actions');
    const puterButton = make('button', 'btn secondary', 'Accéder à la connexion Puter');
    puterButton.type = 'button';
    puterButton.addEventListener('click', showPuterCard);
    puterActions.append(puterButton);
    puter.append(puterActions);
    cards.append(puter);

    const images = make('article', 'v78-ai-card');
    const imagesHead = make('div', 'v78-ai-card-head');
    imagesHead.append(make('h4', '', 'Images gratuites'), make('span', 'v78-ai-pill', 'Sans clé · Studio'));
    images.append(imagesHead,
      make('p', '', 'Pollinations Classic et AI Horde sont les routes image proposées en mode gratuit strict. Ouvre le Studio pour les utiliser ; aucune clé supplémentaire n’est à créer ici.'));
    cards.append(images);

    panel.append(cards);

    const warning = make('aside', 'v78-ai-note');
    warning.append(
      make('strong', '', 'Ce qu’il ne faut pas configurer maintenant'),
      make('p', '', 'Groq, Cloudflare, SambaNova, Cohere et Gemini ne sont pas activés pour le chat dans le mode gratuit strict actuel. Gemini dispose uniquement d’un chemin de transcription audio séparé, soumis à plusieurs confirmations du compte Google. Ne crée pas ces clés pour l’instant : elles ne rendraient pas ces moteurs disponibles dans le chat.')
    );
    panel.append(warning);

    const tools = make('div', 'v78-ai-actions');
    const check = make('button', 'btn primary', 'Vérifier la configuration');
    check.type = 'button';
    const center = make('button', 'btn secondary', 'Ouvrir le Centre des IA');
    center.type = 'button';
    center.addEventListener('click', openProviderCenter);
    tools.append(check, center);
    panel.append(tools);

    const modeStatus = make('p', 'v78-ai-provider-status', 'Mode gratuit strict : état non vérifié.');
    modeStatus.id = 'v78AiModeState';
    modeStatus.setAttribute('role', 'status');
    panel.append(modeStatus);

    const status = make('p', 'v78-ai-status');
    status.id = 'v78AiInstallStatus';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = 'Connecte-toi à Elunea pour vérifier les secrets côté serveur. Ce contrôle ne teste pas les réponses des modèles et n’envoie aucun message à une IA.';
    panel.append(status);

    check.addEventListener('click', async () => {
      if (check.disabled) return;
      const gateway = window.eluneaV44Gateway;
      if (typeof gateway !== 'function') {
        status.textContent = 'La passerelle Elunea n’est pas prête. Actualise la page puis réessaie.';
        return;
      }
      check.disabled = true;
      check.textContent = 'Vérification…';
      status.textContent = 'Vérification de la configuration côté serveur…';
      try {
        const data = await gateway({ action: 'providers' });
        const state = connectionSummary(data);
        renderConnectionSummary(state);
        handleProvidersUpdated({ detail: data });
        status.textContent = connectionStatusMessage(state, 'Vérification manuelle');
      } catch (error) {
        const message = String(error?.message || 'erreur inconnue').slice(0, 240);
        if (/session|connecte|authentif/i.test(message)) {
          status.textContent = 'Connecte-toi à ton compte Elunea pour lire le statut des secrets. Aucune clé ne sera affichée.';
          showSignInAction(status);
        } else {
          status.textContent = 'Vérification impossible : ' + message + '. Réessaie depuis le Centre des IA.';
        }
      } finally {
        check.disabled = false;
        check.textContent = 'Vérifier la configuration';
      }
    });

    const insertBefore = $('v41PuterCard') || grid;
    insertBefore.parentNode.insertBefore(panel, insertBefore);
  }

  function init() {
    if (!document || !document.body) return;
    buildPanel();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('elunea:providers-updated', handleProvidersUpdated);
    window.addEventListener('elunea:providers-cleared', handleProvidersCleared);
    window.EluneaV78AiSetup = Object.freeze({
      freeServerProviders: FREE_SERVER_PROVIDERS,
      providers: PROVIDERS,
      connectionSummary,
      connectionStatusMessage
    });
  }
})();
