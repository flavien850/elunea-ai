/* Elunea V72 — guidance clarity, collective chat defaults and transparent file capabilities. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const capabilities = Object.freeze({
    documents: Object.freeze({
      title: 'Documents et données',
      formats: 'PDF textuels, DOCX, XLSX, PPTX, ODT, ODS, ODP, EPUB, RTF, CSV, TSV, JSON, JSONL, XML, YAML, Markdown, HTML et texte.',
      method: 'Extraction locale du texte et des cellules, puis analyse par IA. Les documents longs compatibles sont résumés par segments.'
    }),
    code: Object.freeze({
      title: 'Code et fichiers techniques',
      formats: 'JS, TS, JSX, TSX, Python, Java, C/C++, C#, Rust, Go, PHP, Ruby, Swift, Kotlin, Dart, SQL, SCAD, G-code, notebooks JSON et fichiers de configuration connus.',
      method: 'Lecture du texte, avec conservation du nom et du type du fichier.'
    }),
    images: Object.freeze({
      title: 'Images',
      formats: 'PNG, JPG, JPEG, WebP, GIF et autres images décodables par le navigateur.',
      method: 'Compression locale puis envoi aux modèles qui déclarent réellement accepter les images. Les formats exotiques dépendent du navigateur.'
    }),
    audio: Object.freeze({
      title: 'Audio',
      formats: 'MP3, WAV, M4A, AAC, OGG, FLAC et autres fichiers audio reconnus.',
      method: 'Transcription uniquement si Gemini Transcribe 1 et les confirmations Free Tier sont actifs dans Supabase. Aucun service payant de secours.'
    }),
    video: Object.freeze({
      title: 'Vidéo',
      formats: 'MP4, WebM, MOV et autres codecs lisibles par le navigateur.',
      method: 'Jusqu’à cinq images-clés sont extraites pour l’analyse visuelle. La piste audio n’est pas transcrite par ce parcours.'
    }),
    models: Object.freeze({
      title: 'Modèles 3D et CAO',
      formats: 'GLB, GLTF, OBJ, STL, PLY, FBX, 3MF, STEP, STP, IGES et IGS.',
      method: 'Analyse de structure, de métadonnées et de certaines dimensions. Ce n’est pas une validation complète du maillage ni une simulation CAO.'
    }),
    archives: Object.freeze({
      title: 'Archives',
      formats: 'ZIP et EPUB.',
      method: 'Extraction limitée des fichiers textuels reconnus. Les archives imbriquées, chiffrées ou trop volumineuses peuvent être refusées.'
    })
  });

  const guideSteps = {
    'screen-studio': [
      'Décris le résultat voulu et le format attendu.',
      'Réponds aux questions sur le contenu et le style.',
      'Prévisualise, corrige puis télécharge le livrable.'
    ],
    'screen-team': [
      'Explique l’objectif et ce qui compte le plus.',
      'Les IA disponibles travaillent en parallèle avec des angles différents.',
      'Elunea compare les réponses et présente une synthèse avec les désaccords.'
    ],
    'screen-projects': [
      'Décris ton idée avec tes mots.',
      'Elunea prépare les étapes, les besoins et les livrables.',
      'Tu valides le plan avant de créer l’espace de projet.'
    ],
    'screen-library': [
      'Indique le nom, le type ou le contenu recherché.',
      'Utilise la recherche de la bibliothèque pour retrouver le fichier.',
      'Ouvre ou télécharge le fichier avant de décider comment le réutiliser.'
    ],
    'screen-tasks': [
      'Choisis la tâche ou le résultat que tu veux comprendre.',
      'Partage son statut ou son message si l’assistant ne l’a pas sous les yeux.',
      'Elunea t’aide à comprendre le résultat et à choisir la suite.'
    ],
    'screen-atelier': [
      'Explique ce que tu souhaites obtenir, pas le nom de l’outil.',
      'Elunea propose le parcours et vérifie les prérequis.',
      'Tu confirmes avant toute action externe, coûteuse ou irréversible.'
    ]
  };

  const guidePrompts = Object.freeze({
    'screen-studio': 'Je veux créer un livrable dans le Studio Elunea. Agis comme un accompagnateur de création : commence par me demander le résultat que je souhaite obtenir, puis pose une seule question à la fois sur son usage, son format et son contenu. Reformule le besoin avec des mots simples avant de produire. Quand le brief est suffisant, demande une confirmation courte, puis crée le contenu complet. Termine en m’indiquant comment le prévisualiser, le corriger et le télécharger. Ne prétends pas avoir enregistré un fichier si aucune sauvegarde réelle n’a été confirmée.',
    'screen-team': 'Je veux faire travailler le collectif multi-IA d’Elunea sur un objectif. Commence par demander mon objectif, une seule question à la fois, puis les contraintes réellement utiles. Ne me demande pas de choisir les modèles ou les rôles techniques. Utilise le collectif gratuit disponible, indique le nombre réel de modèles qui ont répondu, distingue les désaccords et les réponses manquantes, puis fournis une synthèse exploitable avec les prochaines actions. N’invente jamais un fournisseur actif.',
    'screen-projects': 'Je veux construire un projet dans Elunea. Guide-moi une question à la fois pour définir le résultat, les utilisateurs concernés, les contraintes et les grandes étapes. Quand tu as assez d’informations, propose un plan avec étapes, priorités, livrables, risques et critères de réussite. Demande-moi de valider ce plan, puis indique exactement comment créer l’espace et y organiser les éléments. Ne dis pas que le projet a été créé si tu ne l’as pas réellement créé.',
    'screen-library': 'Je veux retrouver ou réutiliser un élément de ma bibliothèque Elunea. Demande-moi d’abord ce que je cherche, puis le nom, le type ou quelques mots du contenu, une seule question à la fois. Rappelle-moi où utiliser la recherche et les filtres de la bibliothèque. Tu n’as pas accès automatiquement à mes fichiers privés : ne prétends jamais avoir trouvé, ouvert ou lu un document tant que je ne t’ai pas fourni son contenu ou un extrait. Une fois le bon élément ouvert, aide-moi à le comprendre ou à le transformer.',
    'screen-tasks': 'Je veux comprendre une tâche ou une opération dans Elunea. Demande-moi d’abord laquelle, puis son statut ou le message affiché si nécessaire, une question à la fois. Explique ce qui est terminé, ce qui a échoué et ce qui reste à faire à partir des informations que je fournis. Tu ne peux pas lire tout mon historique privé automatiquement : demande-moi de partager le détail manquant et ne fabrique jamais un état de tâche.',
    'screen-atelier': 'Je veux réaliser une opération dans l’Atelier Elunea mais je ne connais pas les outils. Demande-moi le résultat recherché, une seule question à la fois, identifie le module approprié et guide-moi vers lui. Explique les prérequis, les limites et le résultat attendu avant de commencer. Demande une confirmation claire avant toute opération externe, coûteuse, destructive ou irréversible. Ne prétends pas qu’une action a été exécutée sans retour réel de l’outil.'
  });

  function addStyles() {
    if ($('v72Styles')) return;
    const style = document.createElement('style');
    style.id = 'v72Styles';
    style.textContent = [
      '.v72-guide-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:12px 0 14px;padding:0;list-style:none;counter-reset:v72step}',
      '.v72-guide-steps li{position:relative;min-height:54px;padding:10px 11px 10px 38px;border:1px solid var(--line,#30394d);border-radius:11px;background:rgba(100,120,160,.045);font-size:.84rem;line-height:1.45;color:var(--text,#e8edf7);counter-increment:v72step}',
      '.v72-guide-steps li:before{content:counter(v72step);position:absolute;left:11px;top:10px;width:19px;height:19px;display:grid;place-items:center;border-radius:50%;background:rgba(139,124,255,.2);font-weight:750;font-size:.75rem}',
      '.v72-file-guide{margin:8px 0 12px;border:1px solid var(--line,#30394d);border-radius:12px;background:rgba(100,120,160,.045);color:var(--text,#e8edf7)}',
      '.v72-file-guide summary{padding:10px 12px;cursor:pointer;font-size:.85rem;font-weight:650}',
      '.v72-file-guide-body{padding:0 12px 12px;display:grid;gap:10px}',
      '.v72-file-guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:9px}',
      '.v72-file-guide-card{padding:10px;border:1px solid var(--line,#30394d);border-radius:10px}',
      '.v72-file-guide-card b{display:block;font-size:.83rem;margin-bottom:4px}',
      '.v72-file-guide-card p{margin:0 0 5px;font-size:.78rem;line-height:1.45;color:var(--muted,#aab4c8)}',
      '.v72-file-guide-card small{font-size:.74rem;line-height:1.4;color:var(--muted,#aab4c8)}',
      '.v72-file-limit{font-size:.78rem;color:var(--muted,#aab4c8);line-height:1.5;margin:0}',
      '.v72-chat-mode-note{margin-top:7px;font-size:.8rem;color:var(--muted,#aab4c8)}',
      '@media(max-width:600px){.v72-guide-steps{grid-template-columns:1fr}.v72-file-guide-grid{grid-template-columns:1fr}}'
    ].join('');
    document.head.append(style);
  }

  function enhanceGuides() {
    Object.entries(guideSteps).forEach(([id, steps]) => {
      const panel = document.querySelector('[data-v71-guide="screen-' + id.replace(/^screen-/, '') + '"]');
      if (!panel || panel.querySelector('.v72-guide-steps')) return;
      const list = document.createElement('ol');
      list.className = 'v72-guide-steps';
      steps.forEach(label => {
        const item = document.createElement('li');
        item.textContent = label;
        list.append(item);
      });
      const action = panel.querySelector('.v71-guide-action');
      if (action) action.before(list);
      else panel.append(list);
    });
  }

  function installFileGuide() {
    const host = document.querySelector('#screen-chat .composer-wrap');
    if (!host || $('v72FileGuide')) return;
    const panel = document.createElement('details');
    panel.id = 'v72FileGuide';
    panel.className = 'v72-file-guide';
    const summary = document.createElement('summary');
    summary.textContent = 'Quels fichiers puis-je joindre et que peut faire Elunea avec eux ?';
    const body = document.createElement('div');
    body.className = 'v72-file-guide-body';
    const grid = document.createElement('div');
    grid.className = 'v72-file-guide-grid';
    Object.values(capabilities).forEach(item => {
      const card = document.createElement('section');
      card.className = 'v72-file-guide-card';
      const title = document.createElement('b');
      title.textContent = item.title;
      const formats = document.createElement('p');
      formats.textContent = item.formats;
      const method = document.createElement('small');
      method.textContent = item.method;
      card.append(title, formats, method);
      grid.append(card);
    });
    const limit = document.createElement('p');
    limit.className = 'v72-file-limit';
    limit.textContent = 'Limites actuelles : 5 fichiers par message, 30 Mo par fichier et 50 Mo cumulés. Le contenu n’est envoyé qu’aux moteurs compatibles. Les fichiers chiffrés, propriétaires ou non décodables peuvent être conservés sans être analysés. Elunea ne doit jamais prétendre avoir lu un fichier qu’elle n’a pas pu décoder.';
    body.append(grid, limit);
    panel.append(summary, body);
    const attached = $('attachedFiles');
    if (attached) attached.insertAdjacentElement('afterend', panel);
    else host.prepend(panel);
  }

  function syncChatModeHint() {
    const mode = $('chatMode');
    const info = $('chatModeInfo');
    if (!mode || !info) return;
    const simple = window.eluneaGuidedMode?.isSimple?.() === true;
    if (simple) {
      info.textContent = 'Mode simple : le collectif peut consulter jusqu’à huit modèles distincts depuis six sources zéro dépense — OpenRouter Free, AI Horde, Gemini Free, Groq Free, Cloudflare Workers Free et Cohere Trial — si leurs clés et quotas sont disponibles. Le nombre réel de modèles consultés est indiqué après chaque envoi.';
    } else if (mode.value === 'analysis') {
      info.textContent = 'Collectif recommandé : jusqu’à huit modèles distincts peuvent analyser la demande depuis les six sources zéro dépense autorisées. Huit rôles spécialisés étudient le besoin, la solution, les objections, les faits, les calculs, la compatibilité technique, les alternatives et la sécurité. Elunea compare ensuite les convergences et les désaccords puis demande une relecture indépendante. Ce maximum dépend des fournisseurs configurés, de la tâche et des quotas ; le nombre réel est indiqué après chaque envoi.';
    } else if (mode.value === 'chat') {
      info.textContent = 'Mode Solo express : un seul modèle gratuit répond. Pour comparer plusieurs avis indépendants, utilise le Collectif multi-IA.';
    } else if (mode.value === 'team') {
      info.textContent = 'Jusqu’à huit rôles spécialisés peuvent contribuer. Ils s’appuient sur les moteurs gratuits réellement disponibles ; cela ne signifie pas que huit modèles indépendants répondent.';
    } else if (mode.value === 'pingpong') {
      info.textContent = 'Les spécialistes débattent tour à tour. Cette méthode est plus longue et consomme davantage de quotas ; le nombre de tours est réglable.';
    }
  }

  function installChatHints() {
    const mode = $('chatMode');
    if (!mode) return;
    const solo = Array.from(mode.options).find(option => option.value === 'chat');
    if (solo) solo.textContent = 'Solo IA · 1 modèle (option avancée)';
    mode.addEventListener('change', syncChatModeHint);
    syncChatModeHint();
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(syncChatModeHint);
      observer.observe(document.documentElement, {attributes:true, attributeFilter:['class']});
      window.addEventListener('pagehide', () => observer.disconnect(), {once:true});
    }
  }

  function bindDetailedGuides() {
    document.addEventListener('click', event => {
      const button = event.target?.closest?.('[data-v71-launch]');
      if (!button) return;
      const prompt = guidePrompts[button.dataset.v71Launch];
      if (!prompt) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.eluneaGuidedMode?.launchChat?.(prompt);
    }, true);
  }

  function init() {
    addStyles();
    enhanceGuides();
    bindDetailedGuides();
    installFileGuide();
    installChatHints();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();

  window.EluneaV72 = Object.freeze({capabilities, guideSteps, guidePrompts, syncChatModeHint});
})();
