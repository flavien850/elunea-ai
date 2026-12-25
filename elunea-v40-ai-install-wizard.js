/* Elunea V40 — assistant sécurisé pour connecter les fournisseurs IA gratuits. */
(() => {
  'use strict';

  const SUPABASE_SECRETS_URL = 'https://supabase.com/dashboard/project/hfosegnpsqdpadtsrdcf/functions/secrets';
  const providers = [
    {
      id: 'openrouter', name: 'OpenRouter Free', label: 'Route gratuite', kind: 'Modèles texte',
      description: 'Une seule clé donne accès à la route openrouter/free. Elunea ne bascule pas vers une route payante.',
      keyUrl: 'https://openrouter.ai/settings/keys', keyLabel: 'Créer une clé OpenRouter',
      secrets: ['OPENROUTER_API_KEY'],
      extra: 'Aucun identifiant de modèle à saisir : Elunea utilise openrouter/free. Les modèles disponibles et les limites changent.'
    },
    {
      id: 'gemini', name: 'Google Gemini', label: 'Free Tier selon le modèle', kind: 'Texte et vision',
      description: 'Certains modèles Gemini sont disponibles dans le niveau gratuit. Sélectionne un modèle explicitement indiqué Free Tier dans AI Studio.',
      keyUrl: 'https://aistudio.google.com/app/apikey', keyLabel: 'Créer une clé Gemini',
      secrets: ['GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_FREE_CONFIRMED', 'GEMINI_MULTIMODAL_CONFIRMED', 'GEMINI_FREE_AUDIO_CONFIRMED'],
      extra: 'GEMINI_MULTIMODAL_CONFIRMED=true débloque la vision/PDF/vidéo du modèle de chat après vérification de son prix. Pour la transcription audio, Elunea utilise le modèle fixe gemini-transcribe-1, dont les entrées/sorties sont gratuites sur le Free Tier : ajoute GEMINI_FREE_AUDIO_CONFIRMED=true uniquement si le projet est bien éligible au Free Tier. Aucun fallback vers GEMINI_MODEL. Les fichiers sont envoyés à Google puis supprimés après la transcription ; les données du Free Tier peuvent être utilisées pour améliorer les produits Google.'
    },
    {
      id: 'groq', name: 'Groq', label: 'Free Developer', kind: 'Texte et code',
      description: 'Connecteur rapide compatible OpenAI. Les plafonds dépendent du modèle et de l’organisation ; consulte la page des limites de ton compte.',
      keyUrl: 'https://console.groq.com/keys', keyLabel: 'Créer une clé Groq',
      secrets: ['GROQ_API_KEY', 'GROQ_FREE_MODEL', 'GROQ_FREE_CONFIRMED'],
      extra: 'GROQ_FREE_MODEL doit être un identifiant exact d’un modèle autorisé par le quota gratuit de ton compte. La transcription Whisper Groq a un tarif horaire distinct et n’est pas incluse dans les options gratuites Elunea.'
    },
    {
      id: 'cloudflare', name: 'Cloudflare Workers AI', label: 'Allocation gratuite limitée', kind: 'Texte et modèles compatibles vision',
      description: 'Le forfait Workers Free comprend une allocation de 10 000 Neurons par jour. Choisis un modèle admissible au niveau gratuit.',
      keyUrl: 'https://dash.cloudflare.com/?to=/:account/workers/ai', keyLabel: 'Ouvrir Workers AI',
      secrets: ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_MODEL', 'CLOUDFLARE_FREE_CONFIRMED'],
      extra: 'Le plan Free et ses 10 000 Neurons/jour dépendent de l’éligibilité du modèle et du compte. Les modèles multimédias Cloudflare ont des tarifs propres ; Elunea ne les active pas comme routes gratuites. Vérifie le prix courant du modèle dans ton tableau de bord avant toute utilisation.'
    },
    {
      id: 'sambanova', name: 'SambaNova Cloud', label: 'Free Tier / Preview selon le compte', kind: 'Texte et raisonnement',
      description: 'Connecteur chat compatible OpenAI. Les modèles et l’accès gratuit dépendent de l’éligibilité et des conditions affichées dans ton compte.',
      keyUrl: 'https://cloud.sambanova.ai', keyLabel: 'Ouvrir SambaCloud',
      secrets: ['SAMBANOVA_API_KEY', 'SAMBANOVA_MODEL', 'SAMBANOVA_FREE_CONFIRMED'],
      extra: 'Vérifie que le modèle choisi est bien couvert par le Free Tier/Preview avant d’ajouter le drapeau de confirmation.'
    },
    {
      id: 'cohere', name: 'Cohere Trial', label: 'Essai gratuit limité', kind: 'Texte et recherche',
      description: 'Le niveau Trial a des plafonds propres à chaque endpoint. Pour Chat, la limite documentée est de 20 appels par minute ; les autres endpoints ont des limites différentes.',
      keyUrl: 'https://dashboard.cohere.com/api-keys', keyLabel: 'Créer une clé Cohere',
      secrets: ['COHERE_API_KEY', 'COHERE_MODEL', 'COHERE_FREE_CONFIRMED'],
      extra: 'Utilise une clé Trial, pas une clé Production : cette dernière est facturée selon les tarifs du compte.'
    },
    {
      id: 'aihorde', name: 'AI Horde', label: 'Gratuit · sans clé', kind: 'Réseau communautaire',
      description: 'Chat et génération d’images par des workers bénévoles, sans clé en mode anonyme. La disponibilité varie selon la file et les workers en ligne.',
      keyUrl: 'https://aihorde.net', keyLabel: 'Voir AI Horde',
      secrets: [],
      extra: 'Aucune clé à ajouter. Les temps d’attente, la priorité et les modèles disponibles dépendent des workers en ligne. Les images se lancent dans le Studio multimédia.'
    },
    {
      id: 'pollinations', name: 'Pollinations Classic', label: 'Sans clé · images', kind: 'Image · modèle Sana',
      description: 'Génération d’images depuis le Studio Elunea sans compte, sans clé API et sans solde à configurer.',
      keyUrl: 'https://image.pollinations.ai', keyLabel: 'Voir le service Pollinations', secrets: [],
      extra: 'Résolution 768×768, attente d’environ 45 secondes entre les demandes par adresse IP. Un filigrane peut apparaître et le service peut être temporairement saturé.'
    }
  ];

  const $ = id => document.getElementById(id);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function copyText(value, button, status) {
    const done = () => { button.textContent = 'Noms copiés'; status.textContent = 'Les noms des secrets sont copiés (aucune clé API).'; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(done).catch(() => fallbackCopy(value, done, status));
    } else fallbackCopy(value, done, status);
  }

  function fallbackCopy(value, done, status) {
    const area = make('textarea', 'v40-copy-buffer');
    area.value = value;
    area.setAttribute('readonly', '');
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    area.remove();
    if (ok) done();
    else status.textContent = 'Copie automatique indisponible : sélectionne les noms des secrets affichés.';
  }

  function providerCard(provider) {
    const card = make('article', 'v40-ai-card');
    const head = make('div', 'v40-ai-card-head');
    const name = make('h4', '', provider.name);
    const label = make('span', 'v40-ai-label', provider.label);
    head.append(name, label);
    card.append(head, make('p', '', provider.description), make('small', 'v40-ai-kind', provider.kind));

    const secretTitle = make('b', 'v40-ai-secret-title', provider.secrets.length ? 'Noms à créer dans Supabase Secrets' : 'Configuration requise');
    card.append(secretTitle);
    if (provider.secrets.length) {
      const list = make('div', 'v40-ai-secret-list');
      provider.secrets.forEach(secret => list.append(make('code', '', secret)));
      card.append(list);
    } else {
      card.append(make('p', 'v40-ai-no-secret', 'Aucune clé ni secret obligatoire.'));
    }

    card.append(make('p', 'v40-ai-extra', provider.extra));
    const actions = make('div', 'v40-ai-actions');
    const keyLink = make('a', 'btn secondary', provider.keyLabel);
    keyLink.href = provider.keyUrl;
    keyLink.target = '_blank';
    keyLink.rel = 'noopener noreferrer';
    actions.append(keyLink);

    if (provider.secrets.length) {
      const copy = make('button', 'btn secondary', 'Copier les noms');
      copy.type = 'button';
      copy.addEventListener('click', () => copyText(provider.secrets.join('\n'), copy, statusNode));
      actions.append(copy);
    }
    card.append(actions);
    return card;
  }

  let statusNode;

  function addStyles() {
    if ($('v40AiInstallStyles')) return;
    const style = make('style');
    style.id = 'v40AiInstallStyles';
    style.textContent = [
      '.v40-ai-install{margin:18px 0 20px;padding:clamp(15px,2.4vw,22px);border:1px solid var(--line,#30394d);border-radius:16px;background:var(--panel,rgba(100,120,160,.06))}',
      '.v40-ai-install h3{margin:0 0 7px}.v40-ai-install p{line-height:1.5;color:var(--muted,#aab4c8)}',
      '.v40-ai-install-summary{cursor:pointer;font-weight:750}.v40-ai-install-intro{margin:9px 0 15px}',
      '.v40-ai-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;margin:12px 0 18px}',
      '.v40-ai-step{padding:12px;border:1px solid var(--line,#30394d);border-radius:12px}',
      '.v40-ai-step b{display:block;margin-bottom:5px}.v40-ai-step p{font-size:.9rem;margin:0}',
      '.v40-ai-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:10px;margin-top:12px}',
      '.v40-ai-card{min-width:0;padding:13px;border:1px solid var(--line,#30394d);border-radius:12px;background:var(--panel-soft,rgba(100,120,160,.05))}',
      '.v40-ai-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap}.v40-ai-card h4{margin:0;font-size:1rem}',
      '.v40-ai-label{font-size:.72rem;border:1px solid var(--line,#30394d);border-radius:999px;padding:4px 8px}',
      '.v40-ai-kind{display:block;color:var(--muted,#aab4c8);margin:0 0 8px}',
      '.v40-ai-secret-title{display:block;font-size:.82rem;margin:10px 0 7px}',
      '.v40-ai-secret-list{display:flex;flex-wrap:wrap;gap:5px}.v40-ai-secret-list code{font-size:.72rem;overflow-wrap:anywhere;padding:4px 6px;border:1px solid var(--line,#30394d);border-radius:6px}',
      '.v40-ai-extra{font-size:.84rem;margin:10px 0}.v40-ai-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}',
      '.v40-ai-install-foot{font-size:.86rem;margin-top:14px}.v40-ai-status{min-height:1.4em;font-size:.84rem}',
      '.v40-copy-buffer{position:fixed;left:-10000px;top:0;width:1px;height:1px}'
    ].join('');
    document.head.append(style);
  }

  function init() {
    const grid = $('providerGrid');
    if (!grid || $('v40AiInstallPanel')) return;
    addStyles();

    const panel = make('section', 'v40-ai-install');
    panel.id = 'v40AiInstallPanel';
    const details = make('details', 'v40-ai-install-details');
    details.open = false;
    const summary = make('summary', 'v40-ai-install-summary', 'Guide d’installation des IA (facultatif, pour utilisateurs avancés)');
    details.append(summary);
    details.append(make('p', 'v40-ai-install-intro', 'Choisis une IA ci-dessous. Elunea ne peut pas créer la clé à ta place : ouvre le compte officiel du fournisseur, puis enregistre la clé dans les secrets Supabase. Ne colle jamais une clé dans cette page, dans le code ou dans une conversation.'));

    const steps = make('div', 'v40-ai-steps');
    [
      ['1. Créer la clé', 'Utilise le lien officiel de chaque fournisseur. Choisis un modèle explicitement inclus dans son offre gratuite.'],
      ['2. Ajouter les secrets', 'Dans Supabase, ouvre Edge Functions → Secrets. Ajoute les noms affichés, avec la clé et le modèle demandés.'],
      ['3. Confirmer et tester', 'Pour les offres gratuites, ajoute le drapeau *_FREE_CONFIRMED=true. Dans Elunea, actualise le Centre des IA puis lance « Tester cette IA ».']
    ].forEach(([title,description]) => {
      const step = make('article', 'v40-ai-step');
      step.append(make('b', '', title), make('p', '', description));
      steps.append(step);
    });
    details.append(steps);

    const actions = make('div', 'v40-ai-actions');
    const supa = make('a', 'btn primary', 'Ouvrir les secrets Supabase');
    supa.href = SUPABASE_SECRETS_URL;
    supa.target = '_blank';
    supa.rel = 'noopener noreferrer';
    actions.append(supa, make('span', 'v40-ai-kind', 'Les clés restent côté serveur.'));
    details.append(actions);

    const heading = make('h3', '', 'Fournisseurs à connecter');
    details.append(heading);
    const cards = make('div', 'v40-ai-grid');
    providers.forEach(provider => cards.append(providerCard(provider)));
    details.append(cards);

    statusNode = make('div', 'v40-ai-status');
    statusNode.setAttribute('role', 'status');
    statusNode.setAttribute('aria-live', 'polite');
    details.append(statusNode);

    details.append(make('p', 'v40-ai-install-foot', 'Important : les plafonds affichés dans Elunea sont des quotas de requêtes, pas des plafonds de dépense en euros. N’active aucun fournisseur payant et n’ajoute aucun drapeau *_BILLING_CONFIRMED pour rester sur les offres gratuites. Les quotas, modèles, politiques de données et conditions peuvent changer. AI Horde est le seul de cette liste qui ne demande aucune clé.'));

    panel.append(details);
    grid.parentNode.insertBefore(panel, grid);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  if (typeof window !== 'undefined') window.eluneaV40AiInstall = {
    providers: providers.map(({id,name,secrets}) => ({id,name,secrets}))
  };
})();
