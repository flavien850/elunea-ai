'use strict';

/* Elunea v9 — public browser application. No provider secret belongs here. */
const SUPABASE_URL = 'https://hfosegnpsqdpadtsrdcf.supabase.co';
const SUPABASE_PUBLIC_KEY = 'sb_publishable_AZigMzMr9ikP29gkIs--rw_OWWPDxoo';
const EDGE_URL = `${SUPABASE_URL}/functions/v1/ai-gateway-v13`;
const BUCKET = 'aelys-creations';
const PING_ROUNDS_KEY = 'elunea_pingpong_rounds_v9';
const GATEWAY_TIMEOUT_MS = 155000;
const MAX_CHAT_PROMPT_CHARS = 7000;
const MAX_CHAT_ATTACHMENT_FILES = 5;
const MAX_CHAT_ATTACHMENT_BYTES = 250000;
const MAX_CHAT_ATTACHMENT_CHARS = 9000;
const STORE = {
  chats: 'mr_chats', current: 'mr_current', roles: 'mr_roles', projects: 'mr_projects',
  settings: 'aelys_settings_v2', team: 'aelys_team_v2', creations: 'aelys_creations_local',
  tasks: 'elunea_v8_tasks', zip: 'elunea_v8_zip_queue'
};
const DEFAULT_AGENTS = [
  {id:'nova', name:'Nova', title:'Recherche & analyse', prompt:'Analyse la demande avec méthode. Distingue faits, hypothèses, incertitudes et points à vérifier.', enabled:true},
  {id:'plume', name:'Plume', title:'Rédaction & traduction', prompt:'Rédige avec clarté, adapte le ton et vérifie la cohérence linguistique.', enabled:true},
  {id:'forge', name:'Forge', title:'Programmation & architecture', prompt:'Conçois des solutions techniques, vérifie les dépendances, la sécurité et les cas limites.', enabled:true},
  {id:'pixel', name:'Pixel', title:'Image & direction artistique', prompt:'Définis le concept visuel, la composition, le style, les variantes et les besoins graphiques.', enabled:true},
  {id:'vector', name:'Vector', title:'3D & conception', prompt:'Décompose la conception 3D : formes, géométrie, matériaux, maillage, formats et validation.', enabled:true},
  {id:'motion', name:'Motion', title:'Vidéo & montage', prompt:'Prépare les plans, le storyboard, les transitions, le rythme et le plan de montage.', enabled:false},
  {id:'sonar', name:'Sonar', title:'Audio & voix', prompt:'Prépare la conception sonore, la narration, les bruitages, le mixage et les sous-titres.', enabled:false},
  {id:'critic', name:'Sentinel', title:'Critique & contrôle qualité', prompt:'Recherche les erreurs, contradictions, risques, oublis et moyens de tester le résultat.', enabled:false}
];
const V29_FREE_PROVIDER_IDS = new Set(['nvidia','cloudflare','openrouter','groq','sambanova','gemini','cohere','aihorde','ollama-local']);
const CATALOG_FALLBACK = [
  {id:'openrouter',name:'OpenRouter Free',type:'Texte / multi-modèles',category:'text',status:'pending',detail:'Route openrouter/free pour tester plusieurs modèles gratuits.',note:'Les modèles et quotas gratuits varient. Aucun fallback vers un modèle payant.',integrated:true,requiredSecrets:['OPENROUTER_API_KEY']},
  {id:'groq',name:'Groq',type:'Texte / code / transcription',category:'text',status:'pending',detail:'Modèles rapides avec quota gratuit selon le modèle et le compte.',note:'Limites exactes visibles dans le compte Groq.',integrated:true,requiredSecrets:['GROQ_API_KEY','GROQ_FREE_MODEL','GROQ_FREE_CONFIRMED']},
  {id:'cohere',name:'Cohere',type:'Texte / recherche / traduction',category:'text',status:'pending',detail:'Clé Trial gratuite, limitée à 1 000 appels par mois.',note:'Clé Trial uniquement ; les clés Production peuvent être facturées.',integrated:true,requiredSecrets:['COHERE_API_KEY','COHERE_MODEL','COHERE_FREE_CONFIRMED']},
  {id:'cloudflare',name:'Cloudflare Workers AI',type:'Texte / vision sur modèles compatibles',category:'multimodal',status:'off',detail:'Allocation gratuite de 10 000 Neurons par jour ; cette passerelle utilise le chat, pas la génération d’images ou les embeddings.',note:'Au-delà, la formule Workers Paid facture l’usage ; seuls les modèles éligibles Free sont autorisés.',integrated:true,requiredSecrets:['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_MODEL','CLOUDFLARE_FREE_CONFIRMED']},
  {id:'gemini',name:'Google Gemini',type:'Texte / vision / multimodal',category:'multimodal',status:'off',detail:'API gratuite sur certains modèles explicitement marqués Free Tier.',note:'Un modèle ou un outil absent du Free Tier peut être facturé ; modèle et confirmation nécessaires.',integrated:true,requiredSecrets:['GEMINI_API_KEY','GEMINI_MODEL','GEMINI_FREE_CONFIRMED']},
  {id:'sambanova',name:'SambaNova Cloud',type:'Texte / raisonnement',category:'text',status:'experimental',detail:'Free Tier sans moyen de paiement enregistré sur le compte.',note:'Modèles SambaCloud en Preview, destinés à l’évaluation et à l’expérimentation.',integrated:true,requiredSecrets:['SAMBANOVA_API_KEY','SAMBANOVA_MODEL','SAMBANOVA_FREE_CONFIRMED']},
  {id:'nvidia',name:'NVIDIA NIM',type:'Texte / raisonnement / vision',category:'multimodal',status:'experimental',detail:'Essais gratuits NIM pour évaluation, selon les modèles disponibles.',note:'Essai soumis aux conditions NVIDIA ; ne pas activer de route nécessitant une facturation.',integrated:true,requiredSecrets:['NVIDIA_API_KEY','NVIDIA_FAST_MODEL','NVIDIA_ANALYSIS_MODEL','NVIDIA_FREE_CONFIRMED']},
  {id:'aihorde',name:'AI Horde',type:'Texte / modèles communautaires',category:'community',status:'configured',detail:'Réseau de calcul communautaire gratuit, modèles et workers détectés en direct.',note:'Fonctionne sans clé en mode anonyme ; priorité et délai varient selon les workers bénévoles.',integrated:true,requiredSecrets:[]},
  {id:'huggingface',name:'Hugging Face Inference',type:'Texte / code / modèles open-weight',category:'multimodal',status:'pending',detail:'Route chat compatible OpenAI vers le catalogue Inference Providers ; le modèle et le fournisseur d’exécution sont configurables.',note:'Clé HF_TOKEN, HF_CHAT_MODEL et HF_BILLING_CONFIRMED=true ; facturation selon le fournisseur sélectionné.',integrated:true,requiredSecrets:['HF_TOKEN','HF_CHAT_MODEL','HF_BILLING_CONFIRMED']},
  {id:'elevenlabs',name:'ElevenLabs',type:'Voix / audio / transcription',category:'voice',status:'pending',detail:'Synthèse vocale MP3 et transcription Scribe intégrées au Studio.',note:'Nécessite une clé, un UUID propriétaire, un ID de voix et ELEVENLABS_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['ELEVENLABS_API_KEY','ELEVENLABS_ALLOWED_USER_ID','ELEVENLABS_BILLING_CONFIRMED','ELEVENLABS_VOICE_ID']},
  {id:'cartesia',name:'Cartesia Sonic 3.6',type:'Voix IA française / synthèse vocale',category:'voice',status:'pending',detail:'Synthèse vocale française reliée au mode Parler ; voix Inès (fr-FR) et Étienne (fr-CA).',note:'Nécessite CARTESIA_API_KEY, CARTESIA_ALLOWED_USER_ID et CARTESIA_FREE_TIER_CONFIRMED=true. Le statut réel dépend du compte propriétaire.',integrated:true,requiredSecrets:['CARTESIA_API_KEY','CARTESIA_ALLOWED_USER_ID','CARTESIA_FREE_TIER_CONFIRMED']},
  {id:'deepgram',name:'Deepgram',type:'Transcription / audio',category:'voice',status:'experimental',detail:'Piste de transcription non intégrée à la passerelle actuelle.',note:'À évaluer séparément ; un crédit d’essai n’est pas une réserve permanente.',integrated:false,requiredSecrets:[]},
  {id:'stability',name:'Stability AI',type:'Image / audio',category:'multimodal',status:'off',detail:'Pas de route active dans la passerelle Elunea.',note:'Désactivé pour éviter toute facturation involontaire.',integrated:false,requiredSecrets:[]},
  {id:'cerebras',name:'Cerebras Inference',type:'Texte / raisonnement haute vitesse',category:'text',status:'pending',detail:'Inférence rapide sur modèles ouverts et modèles de raisonnement.',note:'Essais/crédits non permanents ; nécessite CEREBRAS_API_KEY, CEREBRAS_MODEL et CEREBRAS_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['CEREBRAS_API_KEY','CEREBRAS_MODEL','CEREBRAS_BILLING_CONFIRMED']},
  {id:'openai',name:'OpenAI',type:'Texte / code / vision / audio selon modèle',category:'multimodal',status:'pending',detail:'API OpenAI officielle avec sélection du modèle par le propriétaire.',note:'API facturée à l’usage. Aucun appel sans clé, modèle et OPENAI_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['OPENAI_API_KEY','OPENAI_MODEL','OPENAI_BILLING_CONFIRMED']},
  {id:'anthropic',name:'Anthropic Claude',type:'Texte / code / raisonnement',category:'text',status:'pending',detail:'Connecteur natif Messages API pour les modèles Claude.',note:'API facturée à l’usage. Aucun appel sans ANTHROPIC_API_KEY, ANTHROPIC_MODEL et ANTHROPIC_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['ANTHROPIC_API_KEY','ANTHROPIC_MODEL','ANTHROPIC_BILLING_CONFIRMED']},
  {id:'mistral',name:'Mistral AI',type:'Texte / code / vision selon modèle',category:'multimodal',status:'pending',detail:'API Mistral officielle et modèles européens.',note:'API facturée selon modèle. Nécessite MISTRAL_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['MISTRAL_API_KEY','MISTRAL_MODEL','MISTRAL_BILLING_CONFIRMED']},
  {id:'deepseek',name:'DeepSeek',type:'Raisonnement / code',category:'text',status:'pending',detail:'API DeepSeek compatible OpenAI, modèles de raisonnement et de code.',note:'API facturée selon modèle et jetons ; activation explicitement verrouillée.',integrated:true,requiredSecrets:['DEEPSEEK_API_KEY','DEEPSEEK_MODEL','DEEPSEEK_BILLING_CONFIRMED']},
  {id:'xai',name:'xAI Grok',type:'Texte / code / vision selon modèle',category:'multimodal',status:'pending',detail:'API xAI avec modèles Grok et paramètres de raisonnement.',note:'API facturée selon modèle ; aucun appel sans XAI_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['XAI_API_KEY','XAI_MODEL','XAI_BILLING_CONFIRMED']},
  {id:'fireworks',name:'Fireworks AI',type:'Modèles open-weight / vision selon modèle',category:'multimodal',status:'pending',detail:'Inférence hébergée de modèles ouverts, endpoints compatibles OpenAI.',note:'API facturée à l’usage ; clé et confirmation de facturation obligatoires.',integrated:true,requiredSecrets:['FIREWORKS_API_KEY','FIREWORKS_MODEL','FIREWORKS_BILLING_CONFIRMED']},
  {id:'together',name:'Together AI',type:'Catalogue open-source / raisonnement',category:'multimodal',status:'pending',detail:'Grand catalogue de modèles ouverts avec API compatible OpenAI.',note:'API facturée selon le modèle ; clé et confirmation de facturation obligatoires.',integrated:true,requiredSecrets:['TOGETHER_API_KEY','TOGETHER_MODEL','TOGETHER_BILLING_CONFIRMED']},
  {id:'deepinfra',name:'DeepInfra',type:'Modèles open-weight / multimodal selon modèle',category:'multimodal',status:'pending',detail:'Catalogue étendu de modèles ouverts via API compatible OpenAI.',note:'API facturée selon le modèle ; clé et confirmation de facturation obligatoires.',integrated:true,requiredSecrets:['DEEPINFRA_API_KEY','DEEPINFRA_MODEL','DEEPINFRA_BILLING_CONFIRMED']},
  {id:'perplexity',name:'Perplexity',type:'Recherche web / réponses sourcées',category:'text',status:'pending',detail:'API Orchestrator pour modèles routés et cas d’usage de recherche.',note:'Service facturé selon plan et usage ; aucun appel sans PERPLEXITY_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['PERPLEXITY_API_KEY','PERPLEXITY_MODEL','PERPLEXITY_BILLING_CONFIRMED']},
  {id:'openrouter_paid',name:'OpenRouter Premium',type:'Catalogue multi-modèles / raisonnement / code',category:'text',status:'pending',detail:'Accès à un grand catalogue de modèles premium au choix, indépendant de la route gratuite openrouter/free.',note:'OPENROUTER_PAID_API_KEY, OPENROUTER_PAID_MODEL et OPENROUTER_PAID_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['OPENROUTER_PAID_API_KEY','OPENROUTER_PAID_MODEL','OPENROUTER_PAID_BILLING_CONFIRMED']},
  {id:'novita',name:'Novita AI',type:'Texte / code / raisonnement',category:'text',status:'pending',detail:'Catalogue de modèles de langage avec API de chat compatible OpenAI.',note:'NOVITA_API_KEY, NOVITA_MODEL et NOVITA_BILLING_CONFIRMED=true.',integrated:true,requiredSecrets:['NOVITA_API_KEY','NOVITA_MODEL','NOVITA_BILLING_CONFIRMED']},
  {id:'runway',name:'Runway Dev',type:'Image / vidéo / audio / maillage 3D',category:'multimodal',status:'pending',detail:'Passerelle multimodale vers un catalogue de modèles de plusieurs laboratoires : image, vidéo et génération de maillages.',note:'RUNWAY_API_KEY, RUNWAY_ALLOWED_USER_ID et RUNWAY_BILLING_CONFIRMED=true. Compte propriétaire uniquement ; confirmation requise par génération.',integrated:true,requiredSecrets:['RUNWAY_API_KEY','RUNWAY_ALLOWED_USER_ID','RUNWAY_BILLING_CONFIRMED']},
  {id:'meshy',name:'Meshy',type:'Texte / image vers 3D',category:'multimodal',status:'pending',detail:'Génération de maillages 3D, textures et export GLB via API v2.',note:'MESHY_API_KEY, MESHY_ALLOWED_USER_ID et MESHY_BILLING_CONFIRMED=true. Compte propriétaire uniquement.',integrated:true,requiredSecrets:['MESHY_API_KEY','MESHY_ALLOWED_USER_ID','MESHY_BILLING_CONFIRMED']},
  {id:'falai',name:'fal.ai',type:'Image / vidéo / audio / 3D · catalogue de modèles',category:'multimodal',status:'pending',detail:'Passerelle asynchrone intégrée. Configure un modèle fal.ai distinct pour chaque capacité et son objet JSON d’entrée si nécessaire.',note:'FAL_API_KEY, FAL_ALLOWED_USER_ID, FAL_BILLING_CONFIRMED=true et les identifiants FAL_IMAGE_MODEL / FAL_VIDEO_MODEL / FAL_AUDIO_MODEL / FAL_3D_MODEL souhaités.',integrated:true,requiredSecrets:['FAL_API_KEY','FAL_ALLOWED_USER_ID','FAL_BILLING_CONFIRMED']},
  {id:'replicate',name:'Replicate',type:'Image / vidéo / audio / 3D · catalogue de modèles',category:'multimodal',status:'pending',detail:'Prédictions asynchrones intégrées. Configure un identifiant owner/model ou owner/model:version et le schéma d’entrée correspondant.',note:'REPLICATE_API_TOKEN, REPLICATE_ALLOWED_USER_ID, REPLICATE_BILLING_CONFIRMED=true et les identifiants REPLICATE_IMAGE_MODEL / REPLICATE_VIDEO_MODEL / REPLICATE_AUDIO_MODEL / REPLICATE_3D_MODEL souhaités.',integrated:true,requiredSecrets:['REPLICATE_API_TOKEN','REPLICATE_ALLOWED_USER_ID','REPLICATE_BILLING_CONFIRMED']},
  {id:'ollama-local',name:'Ollama Local',type:'Modèles ouverts · sur cet appareil',category:'text',status:'off',detail:'Exécute un modèle téléchargé sur ton ordinateur, sans clé API ni inférence cloud.',note:'Ollama doit tourner sur cet appareil et autoriser https://flavien850.github.io via OLLAMA_ORIGINS. La vitesse dépend du matériel.',integrated:true,requiredSecrets:[]},,
  {id:'tinyfish-tools',name:'TinyFish · Recherche web & Browser',type:'Recherche web / automatisation autorisée',category:'tools',status:'pending',detail:'Connecteur d’outils pour rechercher et lire des pages publiques, puis exécuter des workflows web autorisés.',note:'API REST avec clé X-API-Key côté serveur uniquement. Search/Fetch peuvent être gratuits dans l’allocation quotidienne ; Agent/Browser consomme le wallet et doit avoir un budget plafonné.',integrated:false,requiredSecrets:[]},
  {id:'github-tools',name:'GitHub · Dépôts & pull requests',type:'Code / branches / issues / pull requests',category:'tools',status:'pending',detail:'Connecteur pour que Forge et Sentinel lisent le code, proposent des diffs et ouvrent des pull requests.',note:'Nécessite une GitHub App ou un token finement limité, conservé côté serveur. Lecture seule par défaut ; toute écriture exige une approbation.',integrated:false,requiredSecrets:[]},
  {id:'elunea-qa',name:'Elunea AI Admin & QA',type:'Tests fonctionnels / audit / régression',category:'tools',status:'pending',detail:'Procédure d’assurance qualité pour vérifier les parcours, permissions, erreurs et garde-fous d’Elunea.',note:'Ce n’est pas un fournisseur de modèles : c’est un ensemble de scénarios de test et de contrôles, qui peut utiliser TinyFish pour la navigation.',integrated:false,requiredSecrets:[]},
  {id:'supabase-backend',name:'Supabase · Backend Elunea',type:'Auth / PostgreSQL / Storage / Edge Functions',category:'tools',status:'configured',detail:'Backend déjà utilisé par Elunea pour la connexion, les conversations, les quotas, les fichiers et la passerelle IA.',note:'Déjà intégré. Les clés secret/service role doivent rester côté Edge Functions ; aucune clé privilégiée ne doit apparaître dans le navigateur.',integrated:true,requiredSecrets:[]},
];

const $ = id => document.getElementById(id);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `elunea-${Date.now()}-${Math.random().toString(16).slice(2)}`);
const GUEST_SCOPE_KEY = 'elunea:guest-scope';
let guestScope = localStorage.getItem(GUEST_SCOPE_KEY) || 'guest';
let storageScope = guestScope;
const scopedKey = key => `elunea:${storageScope}:${key}`;
const read = (key, fallback) => { try { const scoped=localStorage.getItem(scopedKey(key)); const raw=scoped===null && storageScope==='guest' ? localStorage.getItem(key) : scoped; if(scoped===null && raw!==null && storageScope==='guest') localStorage.setItem(scopedKey(key),raw); return raw===null ? fallback : (JSON.parse(raw) ?? fallback); } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(scopedKey(key), JSON.stringify(value));
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const safeFilename = value => String(value || 'creation').trim().replace(/[^\p{L}\p{N}._-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,70) || 'creation';
let supa = null, user = null, session = null, providersState = {}, providerUsage = {}, quotaTracking = false, catalog = CATALOG_FALLBACK;
let providerTests = {}, providerFilter = 'all', providerSearch = '';
let chats = [], currentChatId = '', roles = [], projects = [], settings = {}, teamSettings = {}, tasks = [], zipQueue = [];
function normalizeAndExtendRoles(source, disableAddedDefaults=false) {
  const normalized = (Array.isArray(source) ? source : []).filter(agent => agent && typeof agent === 'object').map((agent,index)=>({
    id:agent.id || `legacy-${index}-${String(agent.name||'role').toLowerCase().replace(/[^a-z0-9]+/g,'-')}`,
    name:agent.name || `Spécialiste ${index+1}`,
    title:agent.title || 'Mission personnalisée',
    prompt:agent.prompt || 'Apporte une contribution utile et vérifiable.',
    enabled:agent.enabled !== false
  }));
  for (const defaultAgent of DEFAULT_AGENTS) {
    if (!normalized.some(agent=>agent.id===defaultAgent.id || agent.name.toLowerCase()===defaultAgent.name.toLowerCase())) {
      normalized.push({...defaultAgent,enabled:disableAddedDefaults ? false : defaultAgent.enabled});
    }
  }
  return normalized;
}
function loadScopedState(nextScope) {
  storageScope = nextScope;
  chats = read(STORE.chats, []);
  currentChatId = read(STORE.current, '') || '';
  const storedRolesRaw = read(STORE.roles, null);
  roles = normalizeAndExtendRoles(Array.isArray(storedRolesRaw) ? storedRolesRaw : DEFAULT_AGENTS, Array.isArray(storedRolesRaw));
  projects = read(STORE.projects, []);
  settings = read(STORE.settings, {provider:'auto'});
  teamSettings = read(STORE.team, {synthesis:true});
  tasks = read(STORE.tasks, []);
  zipQueue = read(STORE.zip, []);
}
function switchStorageScope(nextUser) {
  let nextScope;
  if (nextUser?.id) nextScope = `user:${nextUser.id}`;
  else if (storageScope.startsWith('user:')) {
    guestScope = `guest:${uid()}`;
    localStorage.setItem(GUEST_SCOPE_KEY, guestScope);
    nextScope = guestScope;
  } else nextScope = storageScope;
  if (storageScope === nextScope) return false;
  saveLocal();
  loadScopedState(nextScope);
  return true;
}
loadScopedState(guestScope);
let attachments = [], currentModelUrl = null, mediaPreviewUrls = [], libraryPreviewUrls = [];
let isSending = false;

function toast(message) {
  const node = $('toast'); if (!node) return;
  node.textContent = message; node.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => node.classList.remove('show'), 3400);
}
function setStatus(id, message, error=false) {
  const node = $(id); if (!node) return;
  node.textContent = message; node.style.color = error ? 'var(--red)' : '';
}
function currentChat() {
  let chat = chats.find(item => item.id === currentChatId);
  if (!chat) { chat = {id:uid(),title:'Nouvelle conversation',messages:[],createdAt:Date.now(),updatedAt:Date.now()}; chats.unshift(chat); currentChatId=chat.id; }
  return chat;
}
function saveLocal() {
  write(STORE.chats,chats); write(STORE.current,currentChatId);
  renderChats();
  write(STORE.roles,roles); write(STORE.projects,projects); write(STORE.settings,settings);
  write(STORE.team,teamSettings); write(STORE.tasks,tasks); write(STORE.zip,zipQueue);
  updateMetrics();
}
function addTask(title, detail, status='Terminé') {
  tasks.unshift({id:uid(),title,detail,status,at:new Date().toISOString()});
  tasks = tasks.slice(0,100); write(STORE.tasks,tasks); renderTasks(); updateMetrics();
}
function updateMetrics() {
  const active = Object.values(providersState).filter(value => value === true).length;
  const models = catalog.reduce((sum,item) => sum + (item.models?.length || 0), 0);
  if ($('metricProviders')) $('metricProviders').textContent = String(active || '—');
  if ($('metricModels')) $('metricModels').textContent = String(models || '—');
  const localCreations = read(STORE.creations,[]).length;
  if ($('metricCreations')) $('metricCreations').textContent = String(localCreations);
  if ($('metricTasks')) $('metricTasks').textContent = String(tasks.length);
}
function showView(name) {
  if (name!=='devices' && typeof v14StopCamera==='function') v14StopCamera();
  document.querySelectorAll('.screen').forEach(node => node.classList.toggle('active', node.id === 'screen-' + name));
  document.querySelectorAll('[data-view]').forEach(node => node.classList.toggle('active', node.dataset.view === name));
  const groupByView = {parler:'parler',chat:'chat',team:'chat',studio:'chat',library:'chat',projects:'chat',tasks:'chat',devices:'arduino',atelier:'arduino',overview:'settings',providers:'settings',settings:'settings'};
  const activeGroup = groupByView[name];
  document.querySelectorAll('[data-nav-group]').forEach(group => {
    const current = group.dataset.navGroup === activeGroup;
    group.classList.toggle('is-current', current);
    if (current) {
      group.classList.add('is-open');
      const toggle = group.querySelector('[data-nav-toggle]');
      if (toggle) toggle.setAttribute('aria-expanded','true');
    }
  });
  const labels = {parler:'Parler avec Elunea',chat:'Chat intelligent',team:'Équipe & débats',studio:'Studio de création',library:'Bibliothèque',projects:'Projets',tasks:'Tâches & historique',devices:'Cartes & appareils',atelier:'Atelier intelligent',overview:'Vue d’ensemble',providers:'Centre des IA',settings:'Réglages d’Elunea'};
  $('pageTitle').textContent = labels[name] || 'Elunea';
  document.body.classList.remove('sidebar-open');
  if (name==='library') loadLibrary();
  if (name==='projects') renderProjects();
  if (name==='tasks') renderTasks();
  if (name==='providers') renderProviders();
  if (name==='team') renderAgents();
  if (name==='devices') updateV14SerialCapability();
}
function showStudioTab(name) {
  document.querySelectorAll('.studio-tab').forEach(node => node.classList.toggle('active', node.dataset.studio===name));
  document.querySelectorAll('.studio-pane').forEach(node => node.classList.toggle('active', node.id===`studio-${name}`));
}
function markdownToHTML(text) {
  const visibleText = String(text ?? '').replace(/\`\`\`elunea-robot-plan[\s\S]*?```/gi, '');
  let safe = escapeHTML(visibleText);
  safe = safe.replace(/```([\w-]*)\n([\s\S]*?)```/g, (_m, lang, body) => `<pre><code>${body}</code></pre>`);
  safe = safe.replace(/^### (.+)$/gm,'<h4>$1</h4>').replace(/^## (.+)$/gm,'<h3>$1</h3>').replace(/^# (.+)$/gm,'<h2>$1</h2>');
  safe = safe.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');
  safe = safe.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return safe.split(/\n{2,}/).map(part => part.startsWith('<h') || part.startsWith('<pre>') ? part : `<p>${part.replace(/\n/g,'<br>')}</p>`).join('');
}
function renderChats() {
  const root=$('chatList'); if(!root)return;
  const sorted=[...chats].sort((a,b)=>(b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0)).slice(0,30);
  $('chatCount').textContent=String(sorted.length);
  root.innerHTML=sorted.length?sorted.map(chat=>`<div class="chat-list-item ${chat.id===currentChatId?'active':''}"><button class="chat-open" data-open-chat="${escapeHTML(chat.id)}" title="${escapeHTML(chat.title||'Conversation')}">✧ ${escapeHTML(chat.title||'Nouvelle conversation')}</button><button class="chat-remove" data-delete-chat="${escapeHTML(chat.id)}" title="Supprimer cette conversation">×</button></div>`).join(''):'<div class="chat-empty">Aucune conversation.</div>';
}
async function deleteChat(id) {
  const chat=chats.find(item=>item.id===id);
  if(!chat || !confirm(`Supprimer « ${chat.title||'cette conversation'} » ? Cette suppression sera synchronisée dans le compte.`))return;
  if(supa && user) {
    const {error:tombError}=await supa.from('conversation_tombstones').upsert({user_id:user.id,conversation_id:id,deleted_at:new Date().toISOString()},{onConflict:'user_id,conversation_id'});
    if(tombError)return toast(`Suppression cloud non enregistrée : ${tombError.message}`);
    const {error}=await supa.from('conversations').delete().eq('id',id).eq('user_id',user.id);
    if(error)return toast(`Suppression cloud à vérifier : ${error.message}`);
  }
  chats=chats.filter(item=>item.id!==id);
  if(currentChatId===id) { currentChatId=chats[0]?.id || ''; if(!currentChatId)currentChat(); }
  saveLocal();renderMessages();toast('Conversation supprimée.');
}
function renderMessages() {
  const root = $('chatMessages'); if (!root) return;
  const chat = currentChat();
  $('chatTitle').textContent = chat.title || 'Nouvelle conversation';
  if (!chat.messages?.length) {
    root.innerHTML = `<div class="welcome-card"><div class="welcome-symbol"><img src="./elunea-icon-192.png" alt=""></div><h3>Bonjour, que créons-nous ?</h3><p>Posez une question, importez un fichier texte ou demandez à plusieurs modèles de collaborer.</p><div class="suggestion-row"><button data-prompt="Analyse cette idée et propose un plan concret.">Analyser une idée</button><button data-prompt="Aide-moi à concevoir un projet complet.">Concevoir un projet</button><button data-prompt="Compare plusieurs solutions et critique-les.">Comparer des solutions</button></div></div>`;
    return;
  }
  root.innerHTML = chat.messages.map(message => {
    if (message.role==='user') return `<article class="message user"><div class="message-head">Vous <small>${new Date(message.at || Date.now()).toLocaleString('fr-FR')}</small></div><div class="message-body">${markdownToHTML(message.content || '')}</div>${message.attachments?.length ? `<div class="tiny-note">Fichiers joints : ${escapeHTML(message.attachments.join(', '))}</div>`:''}</article>`;
    const title = message.agentName || message.providerLabel || 'Elunea';
    const route = [message.provider,message.model].filter(Boolean).join(' · ');
    return `<article class="message"><div class="message-head">✧ ${escapeHTML(title)} <small>${escapeHTML(route)}</small></div><div class="message-body">${markdownToHTML(message.content || '')}</div></article>`;
  }).join('');
  root.scrollTop = root.scrollHeight;
}
async function saveCurrentChatToCloud() {
  if (!supa || !user) return false;
  const ownerId = user.id;
  const chat = currentChat(); chat.updatedAt = Date.now();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(chat.id)) {
    const oldId=chat.id; chat.id=uid(); if(currentChatId===oldId)currentChatId=chat.id;
  }
  const row = {id:chat.id,user_id:ownerId,title:chat.title || 'Conversation',messages:chat.messages || [],project_id:chat.projectId || null,created_at:new Date(chat.createdAt || Date.now()).toISOString(),updated_at:new Date(chat.updatedAt).toISOString()};
  const {error} = await supa.from('conversations').upsert(row,{onConflict:'id'});
  if (error) throw error;
  return true;
}
async function loadCloudWorkspace() {
  if (!supa || !user) return;
  try {
    const [{data:remote,error},{data:workspace,error:workspaceError},{data:tombstones,error:tombstoneError}] = await Promise.all([
      supa.from('conversations').select('id,title,messages,project_id,created_at,updated_at').eq('user_id',user.id).order('updated_at',{ascending:false}),
      supa.from('user_workspaces').select('roles,projects,settings,team_settings,updated_at').eq('user_id',user.id).maybeSingle(),
      supa.from('conversation_tombstones').select('conversation_id').eq('user_id',user.id)
    ]);
    if (error) throw error; if (workspaceError) throw workspaceError; if (tombstoneError) throw tombstoneError;
    const deletedIds = new Set((tombstones || []).map(item=>item.conversation_id));
    chats = chats.filter(chat=>!deletedIds.has(chat.id));
    const map = new Map(chats.map(chat => [chat.id,chat]));
    for (const row of (remote || []).filter(item=>!deletedIds.has(item.id))) {
      const local = map.get(row.id);
      if (!local || Date.parse(row.updated_at || 0) > Number(local.updatedAt || 0)) {
        map.set(row.id,{id:row.id,title:row.title,messages:row.messages||[],projectId:row.project_id,createdAt:Date.parse(row.created_at),updatedAt:Date.parse(row.updated_at)});
      }
    }
    chats = [...map.values()].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    if (workspace) {
      if (Array.isArray(workspace.roles) && workspace.roles.length) roles=normalizeAndExtendRoles(workspace.roles, true);
      if (Array.isArray(workspace.projects)) projects=workspace.projects;
      if (workspace.settings && typeof workspace.settings==='object') settings={...settings,...workspace.settings};
      if (workspace.team_settings && typeof workspace.team_settings==='object') teamSettings={...teamSettings,...workspace.team_settings};
    }
    if (!chats.some(chat=>chat.id===currentChatId)) currentChatId=chats[0]?.id || '';
    saveLocal(); renderMessages(); renderAgents(); renderProjects(); renderSettingsAgents();
    setStatus('workspaceStatus','Espace synchronisé avec Supabase.');
    $('lastSync').textContent = `Synchronisé · ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}`;
  } catch (error) { console.warn('Workspace sync:',error); toast(`Synchronisation partielle : ${error.message}`); }
}
async function saveWorkspace() {
  saveLocal();
  if (!supa || !user) { setStatus('workspaceStatus','Enregistré sur cet appareil. Connectez-vous pour synchroniser.'); return; }
  const {error} = await supa.from('user_workspaces').upsert({user_id:user.id,roles,projects,settings,team_settings:teamSettings,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if (error) setStatus('workspaceStatus',error.message,true); else setStatus('workspaceStatus','Préférences synchronisées.');
}
async function initSupabase() {
  if (!window.supabase?.createClient) { setStatus('authStatus','La bibliothèque Supabase ne s’est pas chargée.',true); return; }
  supa = window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLIC_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data,error} = await supa.auth.getSession();
  if (error) setStatus('authStatus',error.message,true);
  session = data?.session || null; user = session?.user || null; switchStorageScope(user); updateAccount();
  if (user) { await loadCloudWorkspace(); await refreshProviders(); await loadLibrary(); }
  supa.auth.onAuthStateChange((_event,next) => {
    session=next; const previous=user?.id; user=next?.user || null; const scopeChanged=switchStorageScope(user); updateAccount();
    if (user && (user.id!==previous || scopeChanged)) setTimeout(async()=>{renderMessages();renderAgents();renderProjects();renderSettingsAgents();renderTasks();renderZipQueue();await loadCloudWorkspace();await refreshProviders();await loadLibrary();},0);
    if (!user) { providersState={}; renderProviders(); setTimeout(()=>{renderMessages();renderAgents();renderProjects();renderSettingsAgents();renderTasks();renderZipQueue();loadLibrary();},0); }
  });
}
function updateAccount() {
  const logged = !!user;
  $('userLabel').textContent = logged ? (user.email || 'Compte Elunea') : 'Mode local';
  $('userSub').textContent = logged ? 'Synchronisation active' : 'Connexion non établie';
  $('userAvatar').textContent = logged ? (user.email?.[0] || 'E').toUpperCase() : 'E';
  $('authDot').classList.toggle('ok',logged);
  $('signOut').classList.toggle('hidden',!logged);
  setStatus('authStatus',logged ? `Connecté : ${user.email}` : 'Non connecté. Données locales uniquement.');
}
async function authenticate(mode) {
  if (!supa) return setStatus('authStatus','Supabase n’est pas chargé.',true);
  const email=$('authEmail').value.trim(), password=$('authPassword').value;
  if (!email || password.length<6) return setStatus('authStatus','Saisissez un e-mail et un mot de passe de 6 caractères minimum.',true);
  setStatus('authStatus',mode==='signup'?'Création du compte…':'Connexion…');
  try {
    const result = mode==='signup' ? await supa.auth.signUp({email,password}) : await supa.auth.signInWithPassword({email,password});
    if (result.error) return setStatus('authStatus',result.error.message,true);
    $('authPassword').value='';
    session=result.data.session || null; user=session?.user || null; switchStorageScope(user); updateAccount();
    if (mode==='signup' && !session) return setStatus('authStatus','Compte créé. Confirmez votre adresse e-mail puis connectez-vous.');
    if (user) { await loadCloudWorkspace(); await refreshProviders(); await loadLibrary(); toast('Connexion Elunea réussie.'); }
  } catch(error) {
    setStatus('authStatus',`Connexion impossible : ${error?.message || 'erreur réseau inconnue'}`,true);
  }
}
const OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
let ollamaState = {ready:false,models:[],model:'',message:'Ollama non détecté sur cet appareil.'};

function selectedOllamaModel(){
  const selector=$('ollamaLocalModel');
  const requested=selector?.value||ollamaState.model||'';
  return ollamaState.models.includes(requested)?requested:(ollamaState.models[0]||'');
}
async function refreshOllama(){
  const controller=new AbortController();
  const timeoutId=setTimeout(()=>controller.abort(),3000);
  try{
    const response=await fetch(OLLAMA_BASE_URL+'/api/tags',{headers:{'Accept':'application/json'},signal:controller.signal});
    if(!response.ok)throw new Error('Ollama HTTP '+response.status);
    const data=await response.json();
    const models=Array.isArray(data.models)?data.models.map(item=>String(item.name||item.model||'').trim()).filter(Boolean):[];
    if(!models.length)throw new Error('Ollama répond, mais aucun modèle n’est téléchargé.');
    const selector=$('ollamaLocalModel'),requested=selector?.value||ollamaState.model;
    ollamaState={ready:true,models,model:models.includes(requested)?requested:models[0],message:models.length+' modèle(s) local(aux) disponible(s).'};
    if(selector){
      selector.replaceChildren();
      for(const model of models){const option=document.createElement('option');option.value=model;option.textContent=model;selector.append(option);}
      selector.value=ollamaState.model;
    }
  }catch(error){
    ollamaState={ready:false,models:[],model:'',message:error?.name==='AbortError'?'Ollama ne répond pas sur cet appareil.':(error?.message||'Ollama inaccessible. Vérifie son installation et OLLAMA_ORIGINS.')};
    const selector=$('ollamaLocalModel');
    if(selector){selector.replaceChildren();const option=document.createElement('option');option.value='';option.textContent='Aucun modèle local détecté';selector.append(option);}
  }finally{
    clearTimeout(timeoutId);
    providersState['ollama-local']=ollamaState.ready;
    const local=catalog.find(item=>item.id==='ollama-local');
    if(local)local.status=ollamaState.ready?'configured':'off';
  }
  return ollamaState;
}
async function askOllama(messages,system=''){
  if(!ollamaState.ready)await refreshOllama();
  if(!ollamaState.ready)throw new Error('Ollama Local indisponible : '+ollamaState.message);
  if(!Array.isArray(messages)||!messages.every(message=>typeof message?.content==='string'))throw new Error('Ollama Local prend actuellement en charge les conversations textuelles uniquement.');
  const model=selectedOllamaModel();
  if(!model)throw new Error('Aucun modèle Ollama local n’est sélectionné.');
  const payloadMessages=[];
  if(system)payloadMessages.push({role:'system',content:String(system)});
  for(const message of messages)payloadMessages.push({role:message.role==='assistant'?'assistant':message.role==='system'?'system':'user',content:String(message.content||'')});
  const controller=new AbortController(),timeoutId=setTimeout(()=>controller.abort(),150000);
  try{
    const response=await fetch(OLLAMA_BASE_URL+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({model,messages:payloadMessages,stream:false,options:{temperature:0.6}}),signal:controller.signal});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'Ollama HTTP '+response.status);
    const text=String(data.message?.content||'').trim();
    if(!text)throw new Error('Ollama a retourné une réponse vide.');
    return {text,model:String(data.model||model),provider:'ollama-local',providerLabel:'Ollama Local'};
  }catch(error){
    if(error?.name==='AbortError')throw new Error('Le modèle local a dépassé 150 secondes. Essaie un modèle plus léger.');
    if(error instanceof TypeError)throw new Error('Connexion locale bloquée. Vérifie OLLAMA_ORIGINS et autorise https://flavien850.github.io.');
    throw error;
  }finally{clearTimeout(timeoutId);}
}
async function runOllamaAction(payload){
  const action=payload.action;
  if(action==='test_provider'){
    const result=await askOllama([{role:'user',content:'Réponds uniquement OK pour confirmer le fonctionnement d’Ollama Local.'}],'Tu es le test de connexion d’Elunea. Réponds uniquement OK.');
    return {...result,reply:result.text.slice(0,120),ok:true,testedAt:new Date().toISOString()};
  }
  if(action==='chat')return await askOllama(payload.messages,payload.system||'');
  if(action==='analysis'){
    const result=await askOllama(payload.messages,(payload.system||'')+'\nEffectue une analyse structurée, précise et vérifiable.');
    return {provider:result.provider,providerLabel:result.providerLabel,model:result.model,text:result.text,outputs:[{provider:result.provider,providerLabel:result.providerLabel,model:result.model,text:result.text}],synthesis:null};
  }
  if(action==='team'){
    const members=Array.isArray(payload.team)?payload.team.slice(0,5):[];
    if(!members.length)throw new Error('Aucun spécialiste local sélectionné.');
    const outputs=[];
    for(const member of members){
      const result=await askOllama(payload.messages,(payload.system||'')+'\nRôle : '+String(member.roleName||member.roleKey||'Spécialiste')+'.\nMission : '+String(member.rolePrompt||'Apporte une contribution utile et vérifiable.'));
      outputs.push({...result,roleKey:member.roleKey,roleName:member.roleName||member.roleKey});
    }
    let synthesis='';
    if(payload.synthesize!==false){
      const source=outputs.map(item=>'### '+item.roleName+'\n'+item.text).join('\n\n');
      const final=await askOllama([{role:'user',content:'Synthétise les contributions ci-dessous. Identifie les convergences, désaccords, limites et recommandations.\n\n'+source}],(payload.system||'')+'\nTu es la coordinatrice de l’équipe Elunea.');
      synthesis=final.text;
    }
    return {outputs,synthesis,synthesisProvider:'ollama-local',synthesisModel:selectedOllamaModel(),provider:'ollama-local',providerLabel:'Ollama Local'};
  }
  if(action==='pingpong'){
    const participants=Array.isArray(payload.participants)?payload.participants.slice(0,4):[];
    if(participants.length<2)throw new Error('Le débat local nécessite au moins deux rôles.');
    const rounds=Math.max(2,Math.min(5,Number(payload.rounds)||2)),turns=[],dialogue=[];
    for(let round=1;round<=rounds;round++){
      for(const participant of participants){
        const context=dialogue.slice(-6).map(turn=>turn.roleName+' : '+turn.text).join('\n\n');
        const result=await askOllama([...payload.messages,{role:'user',content:'Échange précédent :\n'+(context||'Début du débat')+'\n\nPropose ta contribution pour ce tour.'}],(payload.system||'')+'\nTu joues le rôle de '+String(participant.roleName||participant.roleKey||'Participant')+'.\n'+String(participant.rolePrompt||'Argumente avec précision et réponds aux autres points de vue.'));
        const turn={...result,roleKey:participant.roleKey,roleName:participant.roleName||participant.roleKey,round};
        turns.push(turn);dialogue.push(turn);
      }
    }
    let synthesis='';
    if(payload.synthesize!==false){
      const source=dialogue.map(turn=>'### '+turn.roleName+' · tour '+turn.round+'\n'+turn.text).join('\n\n');
      const final=await askOllama([{role:'user',content:'Conclue ce débat. Distingue les accords, désaccords et recommandations.\n\n'+source}],(payload.system||'')+'\nTu es le modérateur et le synthétiseur d’Elunea.');
      synthesis=final.text;
    }
    return {turns,synthesis,synthesisProvider:'ollama-local',synthesisModel:selectedOllamaModel(),provider:'ollama-local',providerLabel:'Ollama Local'};
  }
  throw new Error('Cette fonction n’est pas encore prise en charge par Ollama Local.');
}
async function gateway(payload) {
  if (!supa || !user) throw new Error('Connectez-vous à votre compte Elunea pour utiliser les moteurs IA.');
  const {data:{session:currentSession},error} = await supa.auth.getSession();
  if (error || !currentSession?.access_token) throw new Error('Session Supabase absente ou expirée. Reconnectez-vous.');
  const v14Payload = {...payload, providerPreference: payload.providerPreference || document.getElementById('v14ProviderPreference')?.value || 'auto'};
  if(v14Payload.action==='test_provider' && v14Payload.provider==='ollama-local')return await runOllamaAction(v14Payload);
  if(v14Payload.providerPreference==='ollama-local')return await runOllamaAction(v14Payload);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);
  try {
    const response = await fetch(EDGE_URL,{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':`Bearer ${currentSession.access_token}`,'apikey':SUPABASE_PUBLIC_KEY},
      body:JSON.stringify(v14Payload),
      signal:controller.signal
    });
    const raw = await response.text();
    let data = {};
    if (raw) {
      try { data = JSON.parse(raw); }
      catch { throw new Error(response.ok ? 'La passerelle a retourné une réponse illisible.' : `Erreur passerelle HTTP ${response.status}`); }
    }
    if (!response.ok) throw new Error(data.error || `Erreur passerelle HTTP ${response.status}`);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Format de réponse inattendu de la passerelle.');
    return data;
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('La requête a dépassé le délai maximal de 155 secondes. Vérifiez la tâche avant de la relancer.');
    if (error instanceof TypeError) throw new Error('Impossible de joindre la passerelle Elunea. Vérifiez votre connexion puis réessayez.');
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
async function refreshProviders() {
  if (!user) { renderProviders(); return; }
  try {
    const data = await gateway({action:'providers'});
    providersState={...(data.providers || {}),cartesia:data.cartesiaTts?.ready===true,elevenlabs:data.elevenlabsVoice?.ready===true,'supabase-backend':true};
    providerUsage=Object.fromEntries((data.providerUsage||[]).map(row=>[row.provider,row]));
    quotaTracking=data.quotaTracking===true;
    if(Array.isArray(data.catalog)){
      const remote=new Map(data.catalog.map(item=>[item.id,item]));
      catalog=CATALOG_FALLBACK.map(item=>({...item,...(remote.get(item.id)||{})}));
      for(const item of data.catalog)if(!CATALOG_FALLBACK.some(fallback=>fallback.id===item.id))catalog.push(item);
    }
    await refreshOllama();
    renderProviders(); renderHomeProviders(); renderAgents(); updateMetrics();
    $('teamAvailability').textContent = `${data.enabledProviders || 0} fournisseur(s) activé(s) · ${data.freeOnly ? 'routes gratuites uniquement' : 'vérifier la politique'}`;
  } catch (error) { toast(`Statut des fournisseurs : ${error.message}`); }
}
function providerStatus(provider) { return providersState[provider]===true; }
function renderHomeProviders() {
  const root=$('homeProviderList'); if(!root)return;
  const main=['openrouter','groq','aihorde','ollama-local'];
  root.innerHTML=main.map(id=>{
    const item=catalog.find(provider=>provider.id===id) || {name:id};
    const active=providerStatus(id);
    return `<div class="provider-mini"><i class="state-dot ${active?'active':'pending'}"></i><span class="provider-mini-name">${escapeHTML(item.name)}</span><small>${active?'Configuré':'Non actif'}</small></div>`;
  }).join('');
}
function renderProviders() {
  const root=$('providerGrid'); if(!root)return;
  const modelCatalog=catalog.filter(item=>item.category!=='tools');
  const configured=Object.entries(providersState).filter(([id,value])=>value===true&&modelCatalog.some(item=>item.id===id)).length;
  const tested=Object.entries(providerTests).filter(([id,item])=>id!=='ollama-local'&&item?.state==='success').length;
  const pending=modelCatalog.filter(item=>item.integrated!==false).length-configured;
  const notIntegrated=modelCatalog.filter(item=>item.integrated===false).length;
  const toolCatalog=catalog.filter(item=>item.category==='tools');
  const toolsConfigured=toolCatalog.filter(item=>providersState[item.id]===true).length;
  const summary=$('providerSummary');
  if(summary)summary.innerHTML=`<span><b>${configured}</b> moteur(s) configuré(s)</span><span><b>${pending}</b> moteur(s) à connecter</span><span><b>${notIntegrated}</b> moteur(s) à intégrer</span><span><b>${tested}</b> testé(s) OK</span><span><b>${toolsConfigured}/${toolCatalog.length}</b> outil(s) disponible(s)</span>`;
  if($('quotaTrackStatus')) $('quotaTrackStatus').textContent = quotaTracking ? 'Compteur global partagé actif · quotas affichés en UTC.' : (user ? 'Compteur global non vérifié : les appels IA restent bloqués par sécurité.' : 'Connectez-vous pour vérifier le compteur global.');
  const visible=catalog.filter(item=>{
    const connected=providersState[item.id]===true;
    const category=item.category||'text';
    const test=providerTests[item.id];
    const query=(item.name+' '+(item.type||'')+' '+(item.detail||'')+' '+(item.note||'')).toLowerCase();
    if(providerSearch&&!query.includes(providerSearch))return false;
    if(providerFilter==='configured'&&!connected)return false;
    if(providerFilter==='pending'&&connected)return false;
    if(providerFilter==='tested'&&test?.state!=='success')return false;
    if(['text','multimodal','voice','community','tools'].includes(providerFilter)&&category!==providerFilter)return false;
    return true;
  });
  if(!visible.length){root.innerHTML='<div class="empty-state">Aucun fournisseur ne correspond à ce filtre. Essaie une autre catégorie ou efface la recherche.</div>';return;}
  root.innerHTML=visible.map(item=>{
    const connected=providersState[item.id]===true;
    const state=connected?'active':(item.category!=='tools'&&!V29_FREE_PROVIDER_IDS.has(item.id)&&item.id!=='cartesia'?'off':(item.status==='experimental'?'experimental':item.status==='off'?'off':'pending'));
    const integrated=item.integrated!==false;
    const blockedByFreeMode=item.category!=='tools'&&!V29_FREE_PROVIDER_IDS.has(item.id)&&item.id!=='cartesia';
    const label=item.category==='tools'?(connected?'Backend utilisé':'À intégrer'):blockedByFreeMode?'Bloqué · mode gratuit':connected?'Configuré':!integrated?'À intégrer':state==='experimental'?'Expérimental':state==='off'?'Désactivé':'À configurer';
    const usage=providerUsage[item.id];
    const usageLine=usage?`<div class="provider-quota"><b>Quota Elunea</b><span>${usage.used_requests}/${usage.daily_limit} aujourd’hui · ${usage.remaining} restant(s)</span></div>`:'';
    const required=Array.isArray(item.requiredSecrets)?item.requiredSecrets:[];
    const secretLine=item.category==='tools'?'<div class="provider-secrets"><b>Type d’intégration</b><span>'+escapeHTML(item.id==='supabase-backend'?'Backend existant utilisé par Elunea.':item.id==='elunea-qa'?'Scénarios et contrôles qualité, sans API de modèle.':'Connecteur externe futur ; ne place aucune clé dans le navigateur.')+'</span></div>':item.id==='ollama-local'?'<div class="provider-secrets"><b>Configuration locale</b><span>Ollama doit tourner sur cet appareil. Autorise uniquement https://flavien850.github.io avec OLLAMA_ORIGINS, puis télécharge un modèle.</span></div>':!integrated?'<div class="provider-secrets"><b>État</b><span>Connecteur non intégré à la passerelle ; aucune clé ne peut encore l’activer.</span></div>':required.length?`<div class="provider-secrets"><b>Noms des secrets à renseigner dans Supabase</b><div>${required.map(name=>'<code>'+escapeHTML(name)+'</code>').join('')}</div></div>`:'<div class="provider-secrets"><b>Configuration</b><span>Aucune clé nécessaire · mode anonyme gratuit</span></div>';
    const test=providerTests[item.id]||{state:'idle'};
    const testMessage=item.category==='tools'?(connected?'Connecteur utilisé par l’application':'Connexion non activée'):blockedByFreeMode?'Appels payants désactivés dans V29':item.id==='cartesia'?'Test vocal depuis Parler':test.state==='success'?`Test réussi · ${escapeHTML(test.model||'modèle testé')} · ${escapeHTML(test.elapsed||'')}`:test.state==='error'?`Échec du test · ${escapeHTML(test.message||'erreur inconnue')}`:test.state==='loading'?'Test en cours…':'Aucun test lancé';
    const canTest=item.category!=='tools'&&!blockedByFreeMode&&item.id!=='cartesia'&&integrated&&connected&&!!user&&(item.id==='ollama-local'||quotaTracking)&&test.state!=='loading';
    return `<article class="provider-card v20-provider-card" data-provider-card="${escapeHTML(item.id)}">
      <div class="provider-card-head"><span class="provider-logo">${escapeHTML(item.name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase())}</span><b>${escapeHTML(item.name)}</b><span class="state-tag ${state}">${label}</span></div>
      <p>${escapeHTML(item.detail||item.description||'')}</p>
      <div class="provider-meta"><span class="provider-kind">${escapeHTML(item.type||item.category||'Connecteur')}</span><p>${escapeHTML(item.note||'')}</p></div>
      ${secretLine}${item.id==='ollama-local'?'<div class="provider-quota"><b>État local</b><span>'+escapeHTML(ollamaState.message)+'</span></div>':''}${usageLine}
      <div class="provider-test-row"><button type="button" class="btn secondary provider-test-btn" data-test-provider="${escapeHTML(item.id)}" ${canTest?'':'disabled'}>${item.category==='tools'?(connected?'Déjà utilisé':'À intégrer'):blockedByFreeMode?'Bloqué · budget gratuit':item.id==='cartesia'?'Voix dans Parler':test.state==='loading'?'Test en cours…':!integrated?'À intégrer':'Tester cette IA'}</button><span class="provider-test-status ${item.category==='tools'?(connected?'success':'idle'):test.state}" role="status" aria-live="polite">${testMessage}</span></div>
    </article>`;
  }).join('');
  renderHomeProviders(); updateMetrics();
}
async function testProvider(id) {
  if(!user){toast('Connecte-toi dans Paramètres pour tester les fournisseurs IA.');return;}
  if(providersState[id]!==true){toast('Ce fournisseur doit être configuré avant le test.');return;}
  if(id!=='ollama-local'&&!quotaTracking){toast('Le compteur de quotas n’est pas vérifié : test bloqué par sécurité.');return;}
  providerTests[id]={state:'loading'};
  renderProviders();
  const started=Date.now();
  try{
    const result=await gateway({action:'test_provider',provider:id});
    providerTests[id]={state:'success',model:result.model||'modèle sélectionné',elapsed:((Date.now()-started)/1000).toFixed(1)+' s',testedAt:result.testedAt||new Date().toISOString()};
    toast((result.providerLabel||id)+' répond correctement.');
  }catch(error){
    providerTests[id]={state:'error',message:error?.message||'Erreur inconnue'};
    toast('Test '+id+' : '+providerTests[id].message);
  }
  await refreshProviders();
  renderProviders();
}
function renderAgents() {
  const root=$('agentGrid'); if(!root)return;
  root.innerHTML=roles.map(agent=>`<article class="agent-card ${agent.enabled!==false?'selected':''}"><div class="agent-card-head"><span class="agent-avatar">${escapeHTML(agent.name.slice(0,1))}</span><span class="agent-name">${escapeHTML(agent.name)}</span></div><p><b>${escapeHTML(agent.title || 'Spécialiste')}</b></p><p>${escapeHTML(agent.prompt || '')}</p><label><input type="checkbox" data-agent="${escapeHTML(agent.id)}" ${agent.enabled!==false?'checked':''}> Participer aux équipes</label></article>`).join('');
}
function renderSettingsAgents() {
  const root=$('settingsAgents'); if(!root)return;
  root.innerHTML=roles.map(agent=>`<label class="settings-agent"><input type="checkbox" data-setting-agent="${escapeHTML(agent.id)}" ${agent.enabled!==false?'checked':''}><span><b>${escapeHTML(agent.name)}</b> — ${escapeHTML(agent.title)}</span></label>`).join('');
}
function getSelectedAgents() { return roles.filter(agent=>agent.enabled!==false); }
function addMessage(role, content, meta={}) { const chat=currentChat(); chat.messages.push({role,content,at:new Date().toISOString(),...meta}); chat.updatedAt=Date.now(); if(chat.title==='Nouvelle conversation' && role==='user')chat.title=content.slice(0,54); window.eluneaReceiveChatMessage?.(role, content); saveLocal(); renderMessages(); }
async function sendChat() {
  if(isSending)return;
  const input=$('chatInput'), prompt=input.value.trim(); if(!prompt && !attachments.length)return;
  if(prompt.length>MAX_CHAT_PROMPT_CHARS){toast(`Votre message dépasse ${MAX_CHAT_PROMPT_CHARS.toLocaleString('fr-FR')} caractères. Répartissez-le en plusieurs messages.`);input.focus();return;}
  if(!user){showView('settings');toast('Connectez-vous avant d’utiliser les IA.');return;}
  const mode=$('chatMode').value;
  const previousRobotPlan = window.eluneaGetRobotPlan?.() || null;
  const attached=attachments.splice(0); $('attachedFiles').textContent='';
  const fileContext=attached.map(file=>`FICHIER ${file.name}\n${file.content}`).join('\n\n');
  const fullPrompt=prompt || 'Analyse les fichiers joints.';
  addMessage('user',fullPrompt+(fileContext?`\n\nCONTENU DES FICHIERS JOINTS :\n${fileContext}`:''),{attachments:attached.map(file=>file.name)});
  input.value=''; input.style.height='auto'; isSending=true; $('sendMessage').disabled=true;
  setStatus('chatStatus',mode==='team'?'L’équipe travaille…':mode==='pingpong'?'Les IA débattent…':'Elunea consulte les moteurs gratuits…');
  const started=Date.now();
  try {
    const history=currentChat().messages.filter(message=>message.role==='user'||message.role==='assistant').slice(-24).map(message=>({role:message.role,content:message.content||''}));
    const robotContext = Boolean(previousRobotPlan) || currentChat().messages.filter(message=>message.role==='user').slice(-10).some(message=>/\b(arduino|esp32|esp8266|robot|robotique|moteur|servo|capteur|gpio|broche|driver|stepper)\b/i.test(message.content||''));
    const robotPlanSystem = robotContext ? `
Pour cette demande de robotique/électronique, conçois un montage compréhensible, cumulatif et vérifiable. Tu ne connais jamais la carte physique connectée sauf si ses capacités ont été explicitement remontées par l'application. À la fin de ta réponse, ajoute exactement un bloc JSON complet :
\```elunea-robot-plan
{
  "board":"Arduino Uno R3 ou Carte à préciser",
  "goal":"objectif du montage",
  "components":[
    {"id":"led1","type":"led","name":"LED rouge","pins":{"anode":"D9","cathode":"GND"},"notes":"résistance série 220 à 330 ohms"}
  ],
  "connections":[
    {"from":{"component":"board","pin":"D9"},"to":{"component":"led1","pin":"anode"},"signal":"PWM","wireColor":"green","note":"via résistance série"},
    {"from":{"component":"led1","pin":"cathode"},"to":{"component":"board","pin":"GND"},"signal":"GND","wireColor":"black","note":"masse commune"}
  ],
  "actions":[
    {"type":"pwm","target":"LED rouge","description":"allumer à luminosité réduite","command":{"type":"pwm_write","pin":9,"value":80}}
  ],
  "warnings":["Vérifier la résistance et la polarité avant alimentation."]
}
\`\`\`
Règles impératives :
- Mets à jour l'état complet et cumulatif du montage à partir de toute la conversation : conserve les éléments existants sauf demande explicite de retrait et applique les modifications demandées.
- Ne fabrique aucune broche, connexion, mesure ou composant prétendument détecté. Si la carte ou une broche n'est pas certaine, écris "à définir", ajoute un avertissement et ne propose aucune commande correspondante.
- Les connexions sont des liaisons électriques explicites. Une broche de carte doit utiliser component "board" et un nom exact tel que D9, GPIO4, A0, 5V ou GND. Un composant doit utiliser son id déclaré et le nom de sa broche. N'omets pas la résistance LED, le driver moteur, les alimentations adaptées et la masse commune lorsqu'ils sont nécessaires.
- Pour chaque action physique candidate, utilise uniquement ces types de commande : pin_write, pwm_write, servo_write, motor, stepper, digital_read, analog_read, stop. Renseigne tous les paramètres requis. Ajoute requiresConfirmation:true. Il s'agit d'une proposition, pas d'une commande déjà envoyée.
- pin_write : pin entier, value 0 ou 1. pwm_write : pin PWM, value 0 à 255. servo_write : pin, angle 0 à 180. motor : pwmPin, dirPin, speed de -30 à 30, driver externe obligatoire. stepper : stepPin, dirPin, steps 1 à 400, direction 1 ou -1, delayUs 800 à 3000. digital_read : pin. analog_read : channel ou pin. stop : aucun autre paramètre.
- N'utilise pas de commande moteur pour un GPIO seul. Ne recommande jamais de brancher un moteur directement à une broche. Prévois driver, alimentation séparée, masse commune, zone dégagée et arrêt d'urgence matériel indépendant. Une commande moteur doit être brève et prudente.
- La sélection réelle des broches doit être comparée aux capacités annoncées par le firmware de la carte. Ne dis jamais que la commande, la compilation ou le téléversement a réussi sans résultat réel.
État du plan précédent : ${previousRobotPlan ? JSON.stringify(previousRobotPlan) : 'aucun plan précédent connu'}.
Types de composants utiles : stepper_motor, dc_motor, servo, led, sensor, button, driver, relay, buzzer, resistor, power_supply, breadboard, diode.
` : '';
    if(mode==='chat') {
      const result=await gateway({action:'chat',providerPreference:document.getElementById('v14ProviderPreference')?.value || 'auto',system:'Tu es Elunea, un assistant utile, précis et honnête. Réponds en français.'+robotPlanSystem,messages:history,taskType:'chat'});
      addMessage('assistant',result.text || 'Aucune réponse retournée.',{provider:result.provider,model:result.model,providerLabel:result.providerLabel});
    } else if(mode==='analysis') {
      const result=await gateway({action:'analysis',providerPreference:document.getElementById('v14ProviderPreference')?.value || 'auto',freeOnly:window.eluneaArduinoFreeOnly===true,system:'Tu es Elunea. Réalise une analyse structurée en français, avec faits, hypothèses, options, risques et conclusion.'+robotPlanSystem,messages:history});
      for(const output of result.outputs||[]) addMessage('assistant',output.text || output.error || 'Contribution indisponible.',{agentName:output.providerLabel || output.provider,provider:output.provider,model:output.model});
      if(result.synthesis)addMessage('assistant',result.synthesis,{agentName:'Elunea · Synthèse',provider:result.synthesisProvider,model:result.synthesisModel});
      if(!result.outputs?.length && !result.synthesis && result.text)addMessage('assistant',result.text,{provider:result.provider,model:result.model});
    } else if(mode==='team') {
      const selected=getSelectedAgents().slice(0,5); if(!selected.length)throw new Error('Activez au moins un spécialiste dans la page Équipe.');
      const result=await gateway({action:'team',messages:history,system:'Tu es Elunea, coordinatrice d’une équipe de spécialistes. Réponds en français.'+robotPlanSystem,team:selected.map(agent=>({roleKey:agent.id,roleName:agent.name+' — '+agent.title,rolePrompt:agent.prompt,provider:'auto'})),synthesize:true});
      for(const output of result.outputs||[]) addMessage('assistant',output.text || output.error || 'Contribution indisponible.',{agentName:output.roleName,provider:output.provider,model:output.model});
      if(result.synthesis)addMessage('assistant',result.synthesis,{agentName:'Elunea · Synthèse',provider:result.synthesisProvider,model:result.synthesisModel});
      if(!result.outputs?.length && !result.synthesis)throw new Error('Aucun spécialiste n’a pu répondre.');
    } else if(mode==='pingpong') {
      const selected=getSelectedAgents().slice(0,4); if(selected.length<2)throw new Error('Le ping-pong nécessite au moins deux spécialistes activés.');
      const result=await gateway({action:'pingpong',messages:history,system:'Tu es un participant à un débat multi-IA. Réponds en français et fais progresser la réflexion.'+robotPlanSystem,participants:selected.map(agent=>({roleKey:agent.id,roleName:agent.name+' — '+agent.title,rolePrompt:agent.prompt,provider:'auto'})),rounds:Number($('chatPingRounds').value)||4,synthesize:true});
      for(const turn of result.turns||[]) addMessage('assistant',turn.text || turn.error || 'Tour indisponible.',{agentName:`${turn.roleName} · tour ${turn.round}`,provider:turn.provider,model:turn.model});
      if(result.synthesis)addMessage('assistant',result.synthesis,{agentName:'Elunea · Conclusion du débat',provider:result.synthesisProvider,model:result.synthesisModel});
      if(!result.turns?.length && !result.synthesis)throw new Error('Le débat n’a produit aucune contribution.');
    }
    addTask(`Conversation · ${mode}`,`Temps : ${Math.round((Date.now()-started)/1000)} s · mode ${mode}`,'Réussie');
    setStatus('chatStatus','Réponse reçue. Les informations de routage sont affichées sous chaque contribution.');
  } catch(error) {
    addMessage('assistant',`La demande n’a pas pu être terminée.\n\n${error.message}`,{agentName:'Elunea · indisponibilité'});
    setStatus('chatStatus',error.message,true); addTask(`Échec · ${mode}`,error.message,'En attente / échec');
  } finally {
    isSending=false;$('sendMessage').disabled=false;renderMessages();saveLocal();
    saveCurrentChatToCloud().catch(error=>{
      console.warn('Chat sync:',error);
      setStatus('chatStatus',`Réponse conservée sur cet appareil, mais synchronisation cloud impossible : ${error.message}`,true);
      toast('Synchronisation de la conversation impossible. Vos données locales sont conservées.');
    });
  }
}
async function runTeamPage() {
  const prompt=$('teamPrompt').value.trim(); if(!prompt)return toast('Décrivez la mission de l’équipe.');
  if(!user){showView('settings');return toast('Connectez-vous pour lancer les moteurs.');}
  const selected=getSelectedAgents().slice(0,5); if(!selected.length)return toast('Activez au moins un spécialiste.');
  const mode=$('teamMode').value, started=Date.now(); $('runTeam').disabled=true; $('teamResults').innerHTML='<div class="empty-state">Elunea distribue les missions aux fournisseurs gratuits…</div>';
  try {
    let result;
    if(mode==='pingpong') {
      result=await gateway({action:'pingpong',messages:[{role:'user',content:prompt}],system:'Tu es Elunea, modératrice d’un débat entre spécialistes. Tout en français.',participants:selected.slice(0,4).map(agent=>({roleKey:agent.id,roleName:agent.name+' — '+agent.title,rolePrompt:agent.prompt,provider:'auto'})),rounds:Number($('pingRounds').value),synthesize:$('teamSynthesis').checked});
      const cards=(result.turns||[]).map(turn=>({title:`${turn.roleName} · tour ${turn.round} · ${turn.provider} / ${turn.model}`,text:turn.text||turn.error||''}));
      if(result.synthesis)cards.push({title:'Elunea · Conclusion',text:result.synthesis});
      $('teamResults').innerHTML=cards.map(card=>`<article class="result-card"><h4>${escapeHTML(card.title)}</h4><p>${escapeHTML(card.text)}</p></article>`).join('') || '<div class="empty-state">Aucune réponse.</div>';
    } else {
      result=await gateway({action:'team',messages:[{role:'user',content:prompt}],system:'Tu es Elunea, coordinatrice d’une équipe de conception. Tout en français.',team:selected.slice(0,5).map(agent=>({roleKey:agent.id,roleName:agent.name+' — '+agent.title,rolePrompt:agent.prompt,provider:'auto'})),synthesize:$('teamSynthesis').checked});
      const cards=(result.outputs||[]).map(out=>({title:`${out.roleName} · ${out.provider} / ${out.model}`,text:out.text||out.error||''}));
      if(result.synthesis)cards.push({title:'Elunea · Synthèse finale',text:result.synthesis});
      $('teamResults').innerHTML=cards.map(card=>`<article class="result-card"><h4>${escapeHTML(card.title)}</h4><p>${escapeHTML(card.text)}</p></article>`).join('') || '<div class="empty-state">Aucune réponse.</div>';
    }
    addTask(mode==='pingpong'?'Débat ping-pong':'Conception en équipe',`${selected.length} rôles · ${Math.round((Date.now()-started)/1000)} s`,'Réussie');
    const chat=currentChat(); chat.messages.push({role:'user',content:`[${mode==='pingpong'?'Débat ping-pong':'Conception en équipe'}] ${prompt}`,at:new Date().toISOString()});
    for(const entry of (mode==='pingpong'?(result.turns||[]):(result.outputs||[]))) if(entry.text)chat.messages.push({role:'assistant',content:entry.text,provider:entry.provider,model:entry.model,providerLabel:entry.roleName,at:new Date().toISOString()});
    if(result.synthesis)chat.messages.push({role:'assistant',content:result.synthesis,provider:result.synthesisProvider,model:result.synthesisModel,providerLabel:'Elunea · Synthèse',at:new Date().toISOString()});
    saveLocal(); saveCurrentChatToCloud().catch(console.warn);
  } catch(error) { $('teamResults').innerHTML=`<div class="empty-state">La collaboration n’a pas abouti : ${escapeHTML(error.message)}</div>`; addTask('Collaboration indisponible',error.message,'En attente / échec'); }
  finally {$('runTeam').disabled=false;}
}
async function saveCreation({title,kind,blob,content,fileName,mimeType,previewText}) {
  const id=uid(); const metadata={fileName:fileName||'',mimeType:mimeType||blob?.type||'text/plain',previewText:String(previewText||'').slice(0,24000)}; const localItem={id,title,kind,content:content||'',fileName:fileName||'',mimeType:mimeType||blob?.type||'text/plain',metadata,created_at:new Date().toISOString()};
  if(user && supa) {
    let storagePath=null;
    try {
      const payload=blob || new Blob([content||''],{type:mimeType||'text/plain;charset=utf-8'});
      const ext=(fileName||title||'file').split('.').pop().replace(/[^a-z0-9]/gi,'').slice(0,8)||'bin';
      storagePath=`${user.id}/${id}/${id}.${ext}`;
      const {error:uploadError}=await supa.storage.from(BUCKET).upload(storagePath,payload,{contentType:mimeType||payload.type||'application/octet-stream',upsert:false});
      if(uploadError)throw uploadError;
      const {error:insertError}=await supa.from('aelys_creations').insert({id,user_id:user.id,title,kind,storage_path:storagePath,content:null,metadata:{...metadata,mimeType:mimeType||payload.type||''}});
      if(insertError)throw insertError;
      toast('Création enregistrée dans la bibliothèque cloud.');
      return id;
    } catch(error) { toast(`Archivage cloud impossible : ${error.message}`); return null; }
  }
  if(blob) {
    if(blob.size>2500000) { toast('Fichier trop volumineux pour le stockage local ; connectez-vous pour l’archiver.'); return null; }
    localItem.content=await blobToDataURL(blob);
  }
  const items=read(STORE.creations,[]); items.unshift(localItem); write(STORE.creations,items); updateMetrics(); toast('Création enregistrée sur cet appareil.'); return id;
}
function blobToDataURL(blob) { return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('Lecture du fichier impossible.'));reader.readAsDataURL(blob);}); }
async function loadLibrary() {
  const root=$('libraryGrid'); if(!root)return;
  for(const url of libraryPreviewUrls)URL.revokeObjectURL(url);
  libraryPreviewUrls=[];
  root.innerHTML=''; let items=[];
  if(user && supa) {
    const {data,error}=await supa.from('aelys_creations').select('*').eq('user_id',user.id).order('created_at',{ascending:false});
    if(error){root.innerHTML=`<div class="empty-state">Impossible de charger la bibliothèque : ${escapeHTML(error.message)}</div>`;return;} items=data||[];
  } else items=read(STORE.creations,[]);
  const query=($('librarySearch')?.value||'').toLowerCase(); items=items.filter(item=>(item.title||'').toLowerCase().includes(query));
  if(!items.length){root.innerHTML='<div class="empty-state">Aucune création correspondante.</div>';updateMetrics();return;}
  for(const item of items) {
    let url=null;
    if(user&&supa&&item.storage_path){const {data}=await supa.storage.from(BUCKET).createSignedUrl(item.storage_path,3600);url=data?.signedUrl||null;}
    else if(typeof item.content==='string' && (item.content.startsWith('data:')||item.content.startsWith('http')))url=item.content;
    else if(item.content){url=URL.createObjectURL(new Blob([item.content],{type:item.mimeType||'text/plain'}));libraryPreviewUrls.push(url);}
    const card=document.createElement('article');card.className='library-card';card.dataset.previewUrl=url||'';card.dataset.mime=mime;card.dataset.fileName=item.metadata?.fileName||item.fileName||item.title||'fichier';card.dataset.previewText=String(item.metadata?.previewText||'').slice(0,24000);const preview=document.createElement('div');preview.className='library-preview';
    const mime=item.metadata?.mimeType||item.mimeType||'';
    if(url&&mime.startsWith('image/')){const img=document.createElement('img');img.src=url;img.alt=item.title||'Image';preview.append(img);}
    else if(url&&mime.startsWith('video/')){const video=document.createElement('video');video.src=url;video.controls=true;preview.append(video);}
    else if(url&&mime.startsWith('audio/')){const audio=document.createElement('audio');audio.src=url;audio.controls=true;preview.append(audio);}
    else preview.textContent=({pdf:'PDF',html:'HTML',code:'</>',image:'▧',video:'▶',audio:'♫',model:'3D'})[item.kind]||'FICHIER';
    const info=document.createElement('div');info.className='library-info';const title=document.createElement('b');title.textContent=item.title||'Sans titre';const date=document.createElement('small');date.textContent=`${item.kind||'fichier'} · ${new Date(item.created_at||Date.now()).toLocaleDateString('fr-FR')}`;const actions=document.createElement('div');actions.className='button-row';
    if(url||item.metadata?.previewText){const view=document.createElement('button');view.className='btn secondary';view.type='button';view.textContent='Visualiser';view.dataset.eluneaPreview='true';actions.append(view);}
    if(url){const open=document.createElement('button');open.className='btn secondary';open.textContent='Ouvrir';open.onclick=()=>window.open(url,'_blank','noopener');actions.append(open);}
    if(!item.storage_path && item.content){const download=document.createElement('button');download.className='btn secondary';download.textContent='Télécharger';download.onclick=()=>downloadData(item.fileName||item.title||'creation.txt',item.content,mime||'text/plain');actions.append(download);}
    info.append(title,date,actions);card.append(preview,info);root.append(card);
  }
  updateMetrics();
}
function renderProjects() {
  const root=$('projectGrid'); if(!root)return;
  if(!projects.length){root.innerHTML='<div class="empty-state">Aucun projet. Créez votre premier espace de travail.</div>';return;}
  root.innerHTML=projects.map((project,index)=>`<article class="panel"><span class="eyebrow">PROJET ${String(index+1).padStart(2,'0')}</span><h3>${escapeHTML(project.name||'Projet sans titre')}</h3><p>${escapeHTML(project.description||'Espace de travail Elunea.')}</p><div class="button-row"><button class="btn secondary" data-project-rename="${escapeHTML(project.id)}">Renommer</button><button class="btn danger" data-project-delete="${escapeHTML(project.id)}">Supprimer</button></div></article>`).join('');
}
function renderTasks() {
  const root=$('taskList'); if(!root)return;
  root.innerHTML=tasks.length?tasks.map(task=>`<article class="task-row"><span class="task-mark">✓</span><div class="task-info"><b>${escapeHTML(task.title)}</b><p>${escapeHTML(task.detail)} · ${new Date(task.at).toLocaleString('fr-FR')}</p></div><span class="state-tag ${task.status==='Réussie'?'active':'pending'}">${escapeHTML(task.status)}</span></article>`).join(''):'<div class="empty-state">Aucune tâche enregistrée.</div>';
}
function downloadData(filename, data, mime='text/plain;charset=utf-8') {
  const blob=data instanceof Blob?data:new Blob([data],{type:mime});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=safeFilename(filename);document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function currentArtifact() {
  const ext=$('artifactType').value; const title=safeFilename($('artifactTitle').value || 'creation');
  const content=$('artifactEditor').value; const mime={md:'text/markdown',html:'text/html',css:'text/css',js:'text/javascript',ts:'text/plain',py:'text/x-python',json:'application/json',csv:'text/csv',sql:'text/plain',svg:'image/svg+xml'}[ext]||'text/plain';
  return {title,ext,content,mime,filename:`${title}.${ext}`};
}
function previewArtifact() {
  const artifact=currentArtifact(), frame=$('artifactPreview');
  if(artifact.ext==='html') frame.srcdoc=artifact.content;
  else if(artifact.ext==='svg') frame.srcdoc=artifact.content;
  else frame.srcdoc=`<!doctype html><meta charset="utf-8"><style>body{font:14px/1.6 system-ui;padding:20px;color:#182033;white-space:pre-wrap}pre{white-space:pre-wrap}</style><pre>${escapeHTML(artifact.content)}</pre>`;
}
async function saveCurrentArtifact() {
  const file=currentArtifact(); if(!file.content.trim())return toast('L’éditeur est vide.');
  await saveCreation({title:file.title,kind:file.ext==='html'?'html':file.ext==='svg'?'image':'code',content:file.content,fileName:file.filename,mimeType:file.mime});
  setStatus('studioStatus','Fichier sauvegardé ou enregistré en local.');
}
function addCurrentToZip() {
  const file=currentArtifact(); if(!file.content.trim())return toast('Ajoutez du contenu avant de l’ajouter au ZIP.');
  zipQueue.push({name:file.filename,content:file.content}); write(STORE.zip,zipQueue); renderZipQueue(); toast(`${file.filename} ajouté au paquet.`);
}
function renderZipQueue() { $('zipQueue').textContent=zipQueue.length?zipQueue.map(file=>file.name).join(' · '):'Aucun fichier ajouté au paquet.'; }
async function downloadProjectZip() {
  if(!zipQueue.length)return toast('Ajoutez au moins un fichier au paquet.');
  if(!window.JSZip)return toast('Le module ZIP n’a pas chargé. Vérifiez la connexion Internet puis rechargez la page.');
  const zip=new JSZip(); zipQueue.forEach(file=>zip.file(file.name,file.content));
  const blob=await zip.generateAsync({type:'blob'}); downloadData(`${safeFilename($('zipFileName').value||'elunea-projet')}.zip`,blob);
  addTask('Archive de projet créée',`${zipQueue.length} fichier(s)`,'Réussie');
}
async function handleMediaUpload(files) {
  const root=$('mediaPreview');
  for(const url of mediaPreviewUrls)URL.revokeObjectURL(url);
  mediaPreviewUrls=[];
  root.innerHTML='';
  for(const file of files) {
    const kind=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':file.name.toLowerCase().endsWith('.pdf')?'pdf':file.name.toLowerCase().endsWith('.glb')||file.name.toLowerCase().endsWith('.gltf')?'model':'file';
    const id=await saveCreation({title:file.name,kind,blob:file,fileName:file.name,mimeType:file.type||'application/octet-stream'});
    if(kind==='image'||kind==='video'||kind==='audio') {
      const url=URL.createObjectURL(file);mediaPreviewUrls.push(url);
      const node=document.createElement(kind);node.src=url;if(kind!=='image')node.controls=true;else node.alt=file.name;root.append(node);
    } else {const node=document.createElement('div');node.className='media-file';node.textContent=`${file.name} · ${(file.size/1024).toFixed(0)} Ko · ${id?'archivé':'non archivé'}`;root.append(node);}
    if(kind==='model' && file.name.toLowerCase().endsWith('.glb')) loadModelFile(file);
  }
  loadLibrary();
}
function loadModelFile(file) {
  if(currentModelUrl)URL.revokeObjectURL(currentModelUrl);currentModelUrl=URL.createObjectURL(file);
  $('modelViewer').src=currentModelUrl;$('modelStatus').textContent=`Modèle chargé : ${file.name}. Faites glisser pour tourner et utilisez la molette pour zoomer.`;
  showStudioTab('three');
}
function renderConversationExport() {
  const chat=currentChat(); const body=[`# ${chat.title||'Conversation Elunea'}`,'',...(chat.messages||[]).map(message=>`## ${message.role==='user'?'Vous':message.agentName||message.providerLabel||'Elunea'}\n\n${message.content||''}`)].join('\n\n');
  downloadData(`${safeFilename(chat.title||'conversation')}.md`,body,'text/markdown;charset=utf-8');
}
function exportBackup() {
  const payload={app:'Elunea',version:9,exportedAt:new Date().toISOString(),chats,roles,projects,settings,teamSettings,tasks};
  downloadData('elunea-v9-sauvegarde.json',JSON.stringify(payload,null,2),'application/json');
}
async function importBackup(file) {
  try {const data=JSON.parse(await file.text());if(!Array.isArray(data.chats)||!Array.isArray(data.roles)||!Array.isArray(data.projects))throw new Error('Format de sauvegarde Elunea invalide.');
    if(!confirm('Fusionner la sauvegarde avec les données locales de cet appareil ?'))return;
    const map=new Map(chats.map(chat=>[chat.id,chat]));data.chats.forEach(chat=>map.set(chat.id,chat));chats=[...map.values()];roles=data.roles;projects=data.projects;settings={...settings,...(data.settings||{})};teamSettings={...teamSettings,...(data.teamSettings||{})};tasks=[...(data.tasks||[]),...tasks].slice(0,100);currentChatId=data.currentChatId||chats[0]?.id||'';saveLocal();renderMessages();renderAgents();renderProjects();renderSettingsAgents();toast('Sauvegarde importée.');
  } catch(error) {toast(`Import impossible : ${error.message}`);}
}
function bindEvents() {
  document.querySelectorAll('[data-nav-toggle]').forEach(button=>button.addEventListener('click',()=>{
    const group=button.closest('[data-nav-group]');
    if(!group)return;
    const open=!group.classList.contains('is-open');
    group.classList.toggle('is-open',open);
    button.setAttribute('aria-expanded',String(open));
  }));
  const activateSettingsTab = name => {
    document.querySelectorAll('[data-settings-tab]').forEach(button => {
      const active = button.dataset.settingsTab === name;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('[data-settings-panel]').forEach(panel => {
      panel.hidden = panel.dataset.settingsPanel !== name;
    });
  };
  document.querySelectorAll('[data-settings-tab]').forEach(button => {
    button.addEventListener('click', () => activateSettingsTab(button.dataset.settingsTab));
  });
  activateSettingsTab('ai');
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.view)));
  document.querySelectorAll('[data-go]').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.go)));
  $('newChatBtn').onclick=()=>{const chat={id:uid(),title:'Nouvelle conversation',messages:[],createdAt:Date.now(),updatedAt:Date.now()};chats.unshift(chat);currentChatId=chat.id;saveLocal();renderMessages();showView('chat');};
  $('chatList').addEventListener('click',event=>{const open=event.target.closest('[data-open-chat]');const remove=event.target.closest('[data-delete-chat]');if(open){currentChatId=open.dataset.openChat;renderMessages();renderChats();showView('chat');}if(remove)deleteChat(remove.dataset.deleteChat);});
  $('renameConversation').onclick=()=>{const chat=currentChat();const name=prompt('Nom de la conversation :',chat.title||'');if(name?.trim()){chat.title=name.trim().slice(0,90);chat.updatedAt=Date.now();saveLocal();renderMessages();saveCurrentChatToCloud().catch(error=>{console.warn('Rename sync:',error);toast('Nom modifié localement, mais synchronisation cloud impossible.');});}};
  $('sidebarToggle').onclick=()=>document.body.classList.toggle('sidebar-open');$('topSettings').onclick=()=>showView('settings');
  const initialPingRounds=String(Math.max(2,Math.min(5,Number(localStorage.getItem(PING_ROUNDS_KEY))||4)));
  $('chatPingRounds').value=initialPingRounds;$('pingRounds').value=initialPingRounds;
  $('chatPingRoundsWrap').classList.toggle('hidden',$('chatMode').value!=='pingpong');
  const syncPingRounds=value=>{const normalized=String(Math.max(2,Math.min(5,Number(value)||4)));localStorage.setItem(PING_ROUNDS_KEY,normalized);$('chatPingRounds').value=normalized;$('pingRounds').value=normalized;};
  $('chatPingRounds').onchange=()=>syncPingRounds($('chatPingRounds').value);
  $('pingRounds').onchange=()=>syncPingRounds($('pingRounds').value);
  $('chatMode').onchange=()=>{const mode=$('chatMode').value;const hints={chat:'Elunea sélectionne un fournisseur gratuit disponible.',team:'Jusqu’à cinq spécialistes contribuent en parallèle, puis une synthèse est préparée.',pingpong:'Choisissez le nombre de prises de parole ci-dessous. Le débat est limité à cinq tours pour maîtriser les quotas gratuits.',analysis:'Une réponse structurée est demandée au moteur disponible.'};$('chatModeInfo').textContent=hints[mode];$('chatPingRoundsWrap').classList.toggle('hidden',mode!=='pingpong');};
  $('sendMessage').onclick=sendChat;$('chatInput').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendChat();}});$('chatInput').addEventListener('input',event=>{event.target.style.height='auto';event.target.style.height=Math.min(event.target.scrollHeight,160)+'px';});
  $('chatMessages').addEventListener('click',event=>{const button=event.target.closest('[data-prompt]');if(button){$('chatInput').value=button.dataset.prompt;$('chatInput').focus();}});
  $('attachTextBtn').onclick=()=>$('chatFileInput').click();
  $('chatFileInput').onchange=async event=>{
    const skipped=[];
    for(const file of [...event.target.files]){
      if(attachments.length>=MAX_CHAT_ATTACHMENT_FILES){skipped.push(`${file.name} : limite de ${MAX_CHAT_ATTACHMENT_FILES} fichiers`);continue;}
      if(file.size>500000){skipped.push(`${file.name} : dépasse 500 Ko`);continue;}
      const usedBytes=attachments.reduce((sum,item)=>sum+(item.size||0),0);
      if(usedBytes+file.size>MAX_CHAT_ATTACHMENT_BYTES){skipped.push(`${file.name} : limite cumulée de 250 Ko`);continue;}
      try{
        const content=await file.text();
        const usedChars=attachments.reduce((sum,item)=>sum+item.content.length,0);
        const remaining=Math.max(0,MAX_CHAT_ATTACHMENT_CHARS-usedChars);
        if(!remaining){skipped.push(`${file.name} : limite de contexte texte atteinte`);continue;}
        const truncated=content.length>remaining;
        attachments.push({name:file.name,content:truncated?content.slice(0,remaining):content,size:file.size,truncated});
        if(truncated)skipped.push(`${file.name} : extrait limité au contexte restant`);
      }catch(error){skipped.push(`${file.name} : lecture impossible`);console.warn('Attachment read:',error);}
    }
    $('attachedFiles').textContent=attachments.length?attachments.map(file=>file.name+(file.truncated?' (extrait)':'')).join(' · '):'';
    if(skipped.length)toast('Pièces jointes ignorées ou limitées : '+skipped.join(' ; '));
    event.target.value='';
  };
  $('exportConversation').onclick=renderConversationExport;
  $('agentGrid').addEventListener('change',event=>{const id=event.target.dataset.agent;if(!id)return;const agent=roles.find(item=>item.id===id);if(agent){if(event.target.checked && roles.filter(item=>item.enabled!==false).length>=5){event.target.checked=false;return toast('Cinq spécialistes maximum peuvent participer à une même collaboration.');}agent.enabled=event.target.checked;}saveLocal();renderSettingsAgents();saveWorkspace().catch(console.warn);});
  $('settingsAgents').addEventListener('change',event=>{const id=event.target.dataset.settingAgent;if(!id)return;const agent=roles.find(item=>item.id===id);if(agent){if(event.target.checked && roles.filter(item=>item.enabled!==false).length>=5){event.target.checked=false;return toast('Cinq spécialistes maximum peuvent participer à une même collaboration.');}agent.enabled=event.target.checked;}saveLocal();renderAgents();saveWorkspace().catch(console.warn);});
  $('teamMode').onchange=()=>{const ping=$('teamMode').value==='pingpong';$('pingRounds').disabled=!ping;};$('runTeam').onclick=runTeamPage;
  document.querySelectorAll('.studio-tab').forEach(button=>button.onclick=()=>showStudioTab(button.dataset.studio));
  $('previewArtifact').onclick=previewArtifact;$('saveArtifact').onclick=saveCurrentArtifact;$('downloadArtifact').onclick=()=>{const file=currentArtifact();downloadData(file.filename,file.content,file.mime+';charset=utf-8');};
  $('printPreview').onclick=()=>{const frame=$('artifactPreview');if(!frame.srcdoc)previewArtifact();frame.contentWindow?.focus();frame.contentWindow?.print();};
  $('addToZip').onclick=addCurrentToZip;$('downloadZip').onclick=downloadProjectZip;
  $('mediaUpload').onchange=async event=>{await handleMediaUpload([...event.target.files]);event.target.value='';};$('modelUpload').onchange=event=>{const file=event.target.files[0];if(file)loadModelFile(file);event.target.value='';};
  $('refreshLibrary').onclick=loadLibrary;$('librarySearch').oninput=loadLibrary;
  $('createProject').onclick=()=>{const name=$('newProjectName').value.trim();if(!name)return toast('Saisissez un nom de projet.');projects.unshift({id:uid(),name,description:'Espace de travail Elunea',createdAt:new Date().toISOString()});$('newProjectName').value='';saveLocal();renderProjects();saveWorkspace();};
  $('projectGrid').addEventListener('click',event=>{const rename=event.target.closest('[data-project-rename]');const remove=event.target.closest('[data-project-delete]');if(rename){const item=projects.find(project=>project.id===rename.dataset.projectRename);const name=prompt('Nouveau nom du projet :',item?.name||'');if(name?.trim()){item.name=name.trim();saveLocal();renderProjects();saveWorkspace();}}if(remove){const item=projects.find(project=>project.id===remove.dataset.projectDelete);if(item&&confirm(`Supprimer le projet « ${item.name} » ?`)){projects=projects.filter(project=>project.id!==item.id);saveLocal();renderProjects();saveWorkspace();}}});
  $('refreshProviders').onclick=refreshProviders;
  if($('refreshOllama'))$('refreshOllama').onclick=async()=>{await refreshOllama();renderProviders();toast(ollamaState.message);};
  if($('ollamaLocalModel'))$('ollamaLocalModel').addEventListener('change',event=>{ollamaState.model=String(event.target.value||'');});
  $('providerGrid').addEventListener('click',event=>{const button=event.target.closest('[data-test-provider]');if(button)testProvider(button.dataset.testProvider);});
  $('providerSearch').addEventListener('input',event=>{providerSearch=String(event.target.value||'').trim().toLowerCase();renderProviders();});
  document.querySelectorAll('[data-provider-filter]').forEach(button=>button.addEventListener('click',()=>{providerFilter=button.dataset.providerFilter;document.querySelectorAll('[data-provider-filter]').forEach(item=>item.classList.toggle('active',item===button));renderProviders();}));
  $('signIn').onclick=()=>authenticate('signin');$('signUp').onclick=()=>authenticate('signup');$('signOut').onclick=async()=>{if(supa){const {error}=await supa.auth.signOut();if(error)toast(error.message);session=null;user=null;switchStorageScope(null);updateAccount();providersState={};renderProviders();renderMessages();renderAgents();renderProjects();renderSettingsAgents();renderTasks();renderZipQueue();await loadLibrary();}};
  $('saveWorkspace').onclick=saveWorkspace;$('exportBackup').onclick=exportBackup;$('importBackup').onclick=()=>$('importBackupFile').click();$('importBackupFile').onchange=async event=>{if(event.target.files[0])await importBackup(event.target.files[0]);event.target.value='';};
  $('clearTasks').onclick=()=>{if(confirm('Effacer l’historique local des tâches ?')){tasks=[];saveLocal();renderTasks();}};
}
function registerServiceWorker() {
  if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Service worker:',error));
}
window.addEventListener('pagehide',()=>{
  for(const url of [...mediaPreviewUrls,...libraryPreviewUrls])URL.revokeObjectURL(url);
  mediaPreviewUrls=[];libraryPreviewUrls=[];
  if(currentModelUrl){URL.revokeObjectURL(currentModelUrl);currentModelUrl=null;}
});
function initialise() {
  if(!chats.length)currentChat();if(!roles.length)roles=DEFAULT_AGENTS;
  bindEvents();saveLocal();renderMessages();renderAgents();renderSettingsAgents();renderProjects();renderTasks();renderZipQueue();renderProviders();
  $('chatMode').dispatchEvent(new Event('change'));$('teamMode').dispatchEvent(new Event('change'));
  initSupabase();registerServiceWorker();
}
document.addEventListener('DOMContentLoaded',initialise);
