/* Elunea V38 — live radar for genuinely free OpenRouter chat models. */
(() => {
  'use strict';
  const ENDPOINT = 'https://openrouter.ai/api/v1/models';
  const FREE_URL = 'https://openrouter.ai/collections/free-models';
  const KEY_URL = 'https://openrouter.ai/settings/keys';
  const $ = id => document.getElementById(id);

  function filterModels(payload) {
    const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
    return rows.filter(item => {
      const id = String(item?.id || '').toLowerCase();
      const promptRaw = item?.pricing?.prompt;
      const completionRaw = item?.pricing?.completion;
      const hasExplicitPrices = promptRaw !== null && promptRaw !== undefined && String(promptRaw).trim() !== '' &&
        completionRaw !== null && completionRaw !== undefined && String(completionRaw).trim() !== '';
      const prompt = Number(promptRaw);
      const completion = Number(completionRaw);
      const outputRaw = item?.architecture?.output_modalities;
      const output = Array.isArray(outputRaw) ? outputRaw.map(String).join(',').toLowerCase() : String(outputRaw || '').toLowerCase();
      const inputRaw = item?.architecture?.input_modalities;
      const input = Array.isArray(inputRaw) ? inputRaw.map(String).join(',').toLowerCase() : String(inputRaw || '').toLowerCase();
      const parameters = Array.isArray(item?.supported_parameters) ? item.supported_parameters.map(String) : [];
      const chatCompatible = parameters.includes('temperature') && (parameters.includes('max_tokens') || parameters.includes('max_completion_tokens'));
      const requestPrice = item?.pricing?.request;
      return id.endsWith(':free') && hasExplicitPrices && prompt === 0 && completion === 0 &&
        (requestPrice === null || requestPrice === undefined || Number(requestPrice) === 0) &&
        input.includes('text') && output.includes('text') && chatCompatible;
    }).map(item => ({
      id: String(item.id),
      name: String(item.name || item.id),
      context: Number(item.context_length || 0),
      description: String(item.description || '').slice(0, 240),
      modalities: Array.isArray(item.architecture?.input_modalities) ? item.architecture.input_modalities.map(String) : ['text']
    })).sort((a,b) => b.context - a.context || a.name.localeCompare(b.name)).slice(0, 24);
  }

  function addStyles() {
    if ($('v38FreeAiStyles')) return;
    const style = document.createElement('style');
    style.id = 'v38FreeAiStyles';
    style.textContent = '.v38-radar{margin:16px 0;padding:clamp(15px,2.2vw,22px);border:1px solid var(--line,#30394d);border-radius:16px;background:var(--panel,rgba(100,120,160,.06))}.v38-radar h3{margin:0 0 6px}.v38-radar p{color:var(--muted,#aab4c8);line-height:1.5}.v38-radar-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.v38-radar-actions{display:flex;gap:8px;flex-wrap:wrap}.v38-model-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:9px;margin-top:12px}.v38-model{min-width:0;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;background:var(--panel-soft,rgba(100,120,160,.06))}.v38-model b{display:block;overflow-wrap:anywhere}.v38-model small{display:block;color:var(--muted,#aab4c8);margin:5px 0;line-height:1.4}.v38-model code{display:block;overflow-wrap:anywhere;font-size:.75rem;color:var(--muted,#aab4c8);margin:6px 0}.v38-radar-status{font-size:.84rem;margin-top:10px}.v38-free-tag{display:inline-block;font-size:.7rem;font-weight:750;border:1px solid var(--line,#30394d);border-radius:999px;padding:3px 7px;margin-bottom:7px}.v38-radar button{cursor:pointer}';
    document.head.append(style);
  }

  function renderModel(model, host) {
    const card = document.createElement('article');
    card.className = 'v38-model';
    const tag = document.createElement('span'); tag.className = 'v38-free-tag'; tag.textContent = '0 $ · variante :free';
    const name = document.createElement('b'); name.textContent = model.name;
    const meta = document.createElement('small');
    meta.textContent = (model.context ? 'Contexte annoncé : ' + model.context.toLocaleString('fr-FR') + ' tokens' : 'Contexte non précisé') + ' · Entrée : ' + model.modalities.join(', ');
    const id = document.createElement('code'); id.textContent = model.id;
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'btn secondary'; copy.textContent = 'Copier l’identifiant';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(model.id); copy.textContent = 'Identifiant copié'; }
      catch (_) { id.focus?.(); const range = document.createRange(); range.selectNodeContents(id); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); copy.textContent = 'Identifiant sélectionné'; }
    });
    card.append(tag,name,meta,id,copy); host.append(card);
  }

  async function refresh(root) {
    const status = $('v38RadarStatus'), list = $('v38ModelList'), button = $('v38RefreshModels');
    if (!status || !list || !button) return;
    button.disabled = true; button.textContent = 'Recherche…';
    status.textContent = 'Lecture du catalogue public OpenRouter. Aucun appel de génération n’est lancé.';
    list.replaceChildren();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let response;
      try { response = await fetch(ENDPOINT, { method:'GET', cache:'no-store', headers:{'Accept':'application/json'}, signal:controller.signal }); }
      finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error('Catalogue indisponible (HTTP ' + response.status + ').');
      const data = await response.json();
      const models = filterModels(data);
      if (!models.length) throw new Error('Aucun modèle conversationnel :free vérifié dans la réponse du catalogue.');
      models.forEach(model => renderModel(model,list));
      status.textContent = models.length + ' modèles conversationnels repérés avec prix entrée/sortie à 0 $ et identifiant :free. Catalogue consulté le ' + new Date().toLocaleString('fr-FR') + '.';
    } catch (error) {
      status.textContent = 'Actualisation impossible : ' + (error?.name === 'AbortError' ? 'délai dépassé.' : String(error?.message || 'erreur réseau ou CORS.')) + ' Le catalogue officiel reste accessible ci-dessous.';
      const fallback = document.createElement('p'); fallback.textContent = 'Le chat Elunea conserve ses fournisseurs déjà configurés ; cette panne de catalogue ne désactive pas les IA.';
      list.append(fallback);
    } finally {
      button.disabled = false; button.textContent = 'Actualiser les modèles gratuits';
    }
  }

  function init() {
    const grid = $('providerGrid');
    if (!grid || $('v38FreeAiRadar')) return;
    addStyles();
    const panel = document.createElement('section');
    panel.className = 'v38-radar';
    panel.id = 'v38FreeAiRadar';
    const title = document.createElement('h3'); title.textContent = 'Radar des nouvelles IA gratuites';
    const intro = document.createElement('p');
    intro.textContent = 'Elunea vérifie en direct les variantes conversationnelles OpenRouter dont les identifiants finissent par :free et dont les tarifs d’entrée et de sortie sont à 0 $. La liste évolue avec le catalogue du fournisseur.';
    const head = document.createElement('div'); head.className = 'v38-radar-head';
    const actions = document.createElement('div'); actions.className = 'v38-radar-actions';
    const refreshButton = document.createElement('button'); refreshButton.type = 'button'; refreshButton.className = 'btn secondary'; refreshButton.id = 'v38RefreshModels'; refreshButton.textContent = 'Actualiser les modèles gratuits';
    const freeLink = document.createElement('a'); freeLink.href = FREE_URL; freeLink.target = '_blank'; freeLink.rel = 'noopener noreferrer'; freeLink.className = 'btn secondary'; freeLink.textContent = 'Voir tout le catalogue';
    const keyLink = document.createElement('a'); keyLink.href = KEY_URL; keyLink.target = '_blank'; keyLink.rel = 'noopener noreferrer'; keyLink.className = 'btn secondary'; keyLink.textContent = 'Clé API OpenRouter';
    actions.append(refreshButton,freeLink,keyLink); head.append(title,actions);
    const status = document.createElement('div'); status.id = 'v38RadarStatus'; status.className = 'v38-radar-status'; status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
    const list = document.createElement('div'); list.id = 'v38ModelList'; list.className = 'v38-model-list';
    const note = document.createElement('p');
    note.textContent = 'Important : voir un modèle à 0 $ ne configure pas son accès dans Elunea. OpenRouter demande une clé API pour la route gratuite ; l’administrateur doit la configurer côté serveur. Les quotas, disponibilités et conditions peuvent changer. Elunea utilise openrouter/free et ne bascule pas vers une route payante.';
    panel.append(head,intro,status,list,note);
    grid.insertAdjacentElement('afterend',panel);
    refreshButton.addEventListener('click',()=>refresh(panel));
    refresh(panel);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
    else init();
  }
  if (typeof window !== 'undefined') window.eluneaV38FreeAiRadar = { filterModels };
})();
