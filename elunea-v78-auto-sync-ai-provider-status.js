/* Elunea V78 — guided AI setup aligned with the providers actually enabled in strict-free mode. */
(() => {
  'use strict';

  const SUPABASE_SECRETS_URL = 'https://supabase.com/dashboard/project/hfosegnpsqdpadtsrdcf/functions/secrets';
  const OPENROUTER_KEY_URL = 'https://openrouter.ai/settings/keys';
  const FREE_SERVER_PROVIDERS = Object.freeze(['openrouter', 'aihorde', 'gemini', 'groq', 'cloudflare', 'cohere']);
  const PROVIDERS = Object.freeze([
    Object.freeze({ id: 'openrouter', name: 'OpenRouter Free', purpose: 'Chat, code, modèles dynamiques :free', secret: 'OPENROUTER_API_KEY', requiresKey: true }),
    Object.freeze({ id: 'aihorde', name: 'AI Horde', purpose: 'Chat et images via workers bénévoles', secret: null, requiresKey: false }),
    Object.freeze({ id: 'gemini', name: 'Google Gemini Free', purpose: 'Chat, vision, PDF et audio selon modèle et confirmations Free Tier', secret: 'GEMINI_API_KEY', requiresKey: true }),
    Object.freeze({ id: 'groq', name: 'Groq Free', purpose: 'Chat et code rapides, modèle exact du compte gratuit', secret: 'GROQ_API_KEY', requiresKey: true }),
    Object.freeze({ id: 'cloudflare', name: 'Cloudflare Workers Free', purpose: 'Chat texte sous allocation de 10 000 Neurons/jour, sans compte de facturation', secret: 'CLOUDFLARE_API_TOKEN', requiresKey: true }),
    Object.freeze({ id: 'cohere', name: 'Cohere Trial', purpose: 'Chat texte avec clé Trial et quota mensuel limité', secret: 'COHERE_API_KEY', requiresKey: true }),
    Object.freeze({ id: 'pollinations', name: 'Pollinations Classic', purpose: 'Images dans le Studio, sans clé ; disponibilité tierce non garantie', secret: null, requiresKey: false })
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
      geminiConfigured: providers.gemini === true,
      groqConfigured: providers.groq === true,
      cloudflareConfigured: providers.cloudflare === true,
      cohereTrialConfigured: providers.cohere === true,
      geminiMultimodalAvailable: data?.geminiMultimodal === true,
      geminiTranscriptionReady: data?.geminiFreeMedia?.transcription === true,
      strictFreeMode: data?.freeOnly === true,
      paidFallbacksDisabled: data?.paidFallbacksDisabled === true && data?.paidProvidersDisabled === true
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
      ? 'Connecteur sans clé présent ; les workers et délais sont variables.'
      : 'Connecteur AI Horde non signalé par la passerelle.', state.aihordeConnectorAvailable ? 'present' : 'warning');
    const configured = [
      state.geminiConfigured && 'Gemini Free',
      state.groqConfigured && 'Groq Free',
      state.cloudflareConfigured && 'Cloudflare Workers Free',
      state.cohereTrialConfigured && 'Cohere Trial'
    ].filter(Boolean);
    setProviderStatus('v78AiFreeProvidersState',
      configured.length ? 'Configuration gratuite détectée : ' + configured.join(', ') + '. Cela ne prouve pas encore que la clé répond ; teste chaque fournisseur dans le Centre des IA.'
        : 'Aucune clé gratuite supplémentaire configurée. OpenRouter Free et AI Horde restent utilisables selon leur disponibilité.',
      configured.length ? 'present' : 'neutral');
    setProviderStatus('v78AiModeState', state.strictFreeMode && state.paidFallbacksDisabled
      ? 'Mode zéro dépense confirmé par la passerelle : aucun fallback payant.'
      : 'Attention : les verrous de facturation ne sont pas tous confirmés.', state.strictFreeMode && state.paidFallbacksDisabled ? 'present' : 'warning');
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
      state.openrouterSecretPresent ? 'OpenRouter Free : clé présente, test à faire' : 'OpenRouter Free : clé absente',
      state.aihordeConnectorAvailable ? 'AI Horde : connecteur intégré, workers variables' : 'AI Horde : connecteur indisponible',
      state.geminiConfigured ? 'Gemini Free : configuré' : 'Gemini Free : à configurer',
      state.groqConfigured ? 'Groq Free : configuré' : 'Groq Free : à configurer',
      state.cloudflareConfigured ? 'Cloudflare Workers Free : configuré' : 'Cloudflare Workers Free : à configurer',
      state.cohereTrialConfigured ? 'Cohere Trial : configuré' : 'Cohere Trial : à configurer',
      state.strictFreeMode && state.paidFallbacksDisabled ? 'zéro dépense / fallback payant bloqué' : 'verrou zéro dépense non confirmé'
    ];
    if (state.geminiMultimodalAvailable) pieces.push('Gemini vision/PDF/vidéo activé');
    if (state.geminiTranscriptionReady) pieces.push('Gemini Transcribe 1 activé');
    const explanation = 'Configuration présente ne signifie pas clé testée : utilise « Tester cette IA ». Les quotas gratuits peuvent être épuisés ; Elunea ne bascule pas vers une API payante.';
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

    const additional = make('article', 'v78-ai-card');
    const additionalHead = make('div', 'v78-ai-card-head');
    additionalHead.append(make('h4', '', 'Quatre fournisseurs IA gratuits supplémentaires'), make('span', 'v78-ai-pill', 'Configuration facultative'));
    additional.append(additionalHead,
      make('p', '', 'Gemini Free Tier (texte, vision/PDF/vidéo et transcription si chaque confirmation gratuite est activée), Groq Free (texte/code), Cloudflare Workers Free (texte, 10 000 Neurons par jour) et Cohere Trial (texte, quota d’essai). Ils ne sont utilisés qu’après ajout des secrets côté Supabase et confirmation explicite de l’absence de facturation.'),
      make('p', '', 'Secrets : GEMINI_API_KEY + GEMINI_CHAT_MODEL + GEMINI_FREE_CONFIRMED + GEMINI_NO_BILLING_ACCOUNT_CONFIRMED ; GROQ_API_KEY + GROQ_FREE_MODEL + GROQ_FREE_PLAN_CONFIRMED + GROQ_NO_PAYMENT_METHOD_CONFIRMED ; CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_MODEL + CLOUDFLARE_WORKERS_FREE_CONFIRMED + CLOUDFLARE_NO_BILLING_LINKED_CONFIRMED ; COHERE_API_KEY + COHERE_CHAT_MODEL + COHERE_TRIAL_KEY_CONFIRMED + COHERE_NO_PAYMENT_METHOD_CONFIRMED.'),
      make('p', '', 'N’ajoute aucune carte bancaire et n’active aucun niveau payant. Si la gratuité ou l’absence de facturation ne peut pas être attestée dans le compte du fournisseur, laisse ce connecteur désactivé.'));
    const additionalStatus = make('p', 'v78-ai-provider-status', 'Statuts non vérifiés : connecte-toi puis actualise la configuration.');
    additionalStatus.id = 'v78AiFreeProvidersState';
    additionalStatus.setAttribute('aria-live', 'polite');
    additional.append(additionalStatus);
    const additionalActions = make('div', 'v78-ai-actions');
    additionalActions.append(makeLink('Ouvrir les secrets Supabase', SUPABASE_SECRETS_URL), makeLink('Créer une clé Gemini', 'https://aistudio.google.com/app/apikey'), makeLink('Créer une clé Groq', 'https://console.groq.com/keys'), makeLink('Workers AI', 'https://dash.cloudflare.com/?to=/:account/workers/ai'), makeLink('Cohere Trial', 'https://dashboard.cohere.com/api-keys'));
    additional.append(additionalActions);
    cards.append(additional);

    const images = make('article', 'v78-ai-card');
    const imagesHead = make('div', 'v78-ai-card-head');
    imagesHead.append(make('h4', '', 'Images gratuites'), make('span', 'v78-ai-pill', 'Sans clé · Studio'));
    images.append(imagesHead,
      make('p', '', 'AI Horde génère des images via des workers bénévoles ; les files et modèles changent selon leur disponibilité. Pollinations Classic reste une route tierce sans clé, à disponibilité et limites non garanties. Aucune API payante de génération vidéo ou 3D n’est activée.'));
    cards.append(images);

    const paidProviders = [
      {id:'openai',name:'OpenAI API',secret:'OPENAI_API_KEY',url:'https://platform.openai.com/api-keys'},
      {id:'anthropic',name:'Anthropic Claude',secret:'ANTHROPIC_API_KEY',url:'https://console.anthropic.com/settings/keys'},
      {id:'mistral',name:'Mistral AI',secret:'MISTRAL_API_KEY',url:'https://console.mistral.ai/api-keys/'},
      {id:'deepseek',name:'DeepSeek',secret:'DEEPSEEK_API_KEY',url:'https://platform.deepseek.com/api_keys'},
      {id:'xai',name:'xAI / Grok',secret:'XAI_API_KEY',url:'https://console.x.ai/'},
      {id:'cerebras',name:'Cerebras',secret:'CEREBRAS_API_KEY',url:'https://cloud.cerebras.ai/'},
      {id:'fireworks',name:'Fireworks AI',secret:'FIREWORKS_API_KEY',url:'https://fireworks.ai/account/api-keys'},
      {id:'together',name:'Together AI',secret:'TOGETHER_API_KEY',url:'https://api.together.ai/settings/api-keys'},
      {id:'deepinfra',name:'DeepInfra',secret:'DEEPINFRA_API_KEY',url:'https://deepinfra.com/dash/api_keys'},
      {id:'perplexity',name:'Perplexity API',secret:'PERPLEXITY_API_KEY',url:'https://www.perplexity.ai/account/api'},
      {id:'openrouter_paid',name:'OpenRouter Premium',secret:'OPENROUTER_PAID_API_KEY',url:'https://openrouter.ai/settings/keys'},
      {id:'huggingface',name:'Hugging Face Inference',secret:'HF_TOKEN',url:'https://huggingface.co/settings/tokens'},
      {id:'novita',name:'Novita AI',secret:'NOVITA_API_KEY',url:'https://novita.ai/'},
      {id:'sambanova',name:'SambaNova Cloud',secret:'SAMBANOVA_API_KEY',url:'https://cloud.sambanova.ai/plans'},
      {id:'runway',name:'Runway',secret:'RUNWAY_API_KEY',url:'https://dev.runwayml.com/'},
      {id:'meshy',name:'Meshy 3D',secret:'MESHY_API_KEY',url:'https://www.meshy.ai/'},
      {id:'elevenlabs',name:'ElevenLabs',secret:'ELEVENLABS_API_KEY',url:'https://elevenlabs.io/app/developers'},
      {id:'cartesia',name:'Cartesia',secret:'CARTESIA_API_KEY',url:'https://play.cartesia.ai/'},
      {id:'falai',name:'fal.ai',secret:'FAL_API_KEY',url:'https://fal.ai/dashboard/keys'},
      {id:'replicate',name:'Replicate',secret:'REPLICATE_API_TOKEN',url:'https://replicate.com/account/api-tokens'},
      {id:'tripo',name:'Tripo 3D',secret:'TRIPO_API_KEY',url:'https://platform.tripo3d.ai/'}
    ];
    const paid = make('article', 'v78-ai-card');
    const paidHead = make('div', 'v78-ai-card-head');
    paidHead.append(make('h4', '', 'Installer les IA payantes — une par une'), make('span', 'v78-ai-pill', 'Verrouillées par défaut'));
    paid.append(paidHead,
      make('p', '', 'Cette liste sert à préparer la prochaine activation. Aucun appel payant n’est autorisé par cette sélection. Avant chaque connecteur, il faudra choisir le modèle, lire son tarif, fixer un plafond de dépense sur le compte fournisseur et désactiver l’auto-recharge. Ensuite, la clé sera ajoutée directement dans Supabase Secrets, jamais dans cette page ni dans une conversation.'));
    const paidLabel = make('label', '', 'Fournisseur à installer en premier');
    paidLabel.htmlFor = 'v78PaidProviderChoice';
    const paidSelect = make('select', 'select-control');
    paidSelect.id = 'v78PaidProviderChoice';
    paidSelect.setAttribute('aria-label', 'Choisir une IA payante à préparer');
    const emptyChoice = make('option', '', 'Choisir un fournisseur…');
    emptyChoice.value = '';
    paidSelect.append(emptyChoice);
    paidProviders.forEach(item => {
      const option = make('option', '', item.name);
      option.value = item.id;
      paidSelect.append(option);
    });
    const paidInfo = make('p', 'v78-ai-provider-status', 'Sélectionne un fournisseur pour afficher le nom du secret requis. L’activation serveur reste désactivée.');
    paidInfo.id = 'v78PaidProviderInfo';
    paidInfo.setAttribute('role', 'status');
    paidInfo.setAttribute('aria-live', 'polite');
    const paidActions = make('div', 'v78-ai-actions');
    const paidDashboard = makeLink('Ouvrir le tableau de bord du fournisseur', 'https://platform.openai.com/api-keys');
    paidDashboard.id = 'v78PaidProviderDashboard';
    paidDashboard.hidden = true;
    const paidSecrets = makeLink('Ouvrir les secrets Supabase', SUPABASE_SECRETS_URL);
    const paidGuide = makeLink('Lire le guide d’installation une par une', 'https://github.com/flavien850/elunea-ai/blob/main/docs/INSTALLER_LES_IA_PAYANTES_ELUNEA.md');
    paidActions.append(paidDashboard, paidSecrets, paidGuide);
    paid.append(paidLabel, paidSelect, paidInfo, paidActions);
    paidSelect.addEventListener('change', () => {
      const selected = paidProviders.find(item => item.id === paidSelect.value);
      if (!selected) {
        paidInfo.textContent = 'Sélectionne un fournisseur pour afficher le nom du secret requis. L’activation serveur reste désactivée.';
        paidDashboard.hidden = true;
        return;
      }
      paidDashboard.href = selected.url;
      paidDashboard.hidden = false;
      paidInfo.textContent = selected.name + ' — secret attendu : ' + selected.secret + '. Aucun appel ne sera effectué tant que le connecteur n’aura pas été activé explicitement côté serveur avec un plafond de dépense défini.';
    });
    cards.append(paid);

    panel.append(cards);

    const warning = make('aside', 'v78-ai-note');
    warning.append(
      make('strong', '', 'Règles pour éviter toute dépense'),
      make('p', '', 'SambaNova Free est exclu car le plan demande un moyen de paiement et l’achat de crédits. Puter est désactivé car son mode User-Pays peut consommer des crédits achetés après l’allocation gratuite. NVIDIA NIM, Hugging Face Inference, OpenAI, Claude, Mistral, DeepSeek, xAI, Cerebras, Fireworks, Together, Perplexity, Novita, Runway, Meshy, ElevenLabs, fal.ai, Replicate, Cartesia et Tripo ne sont pas autorisés en mode zéro dépense. N’ajoute aucun secret de facturation.')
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
