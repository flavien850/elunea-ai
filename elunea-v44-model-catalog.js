/* Elunea V44 — live, selectable free model catalogue. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const CHAT_KEY = 'elunea.v44.selected-chat-model';
  const IMAGE_KEY = 'elunea.v44.selected-image-model';
  let catalog = { textModels: [], imageModels: [], counts: {} };
  let loading = false;
  let lastRefresh = 0;

  function addStyles() {
    if ($('v44ModelCatalogStyles')) return;
    const style = document.createElement('style');
    style.id = 'v44ModelCatalogStyles';
    style.textContent = `
      .v44-catalog{margin:16px 0;padding:clamp(15px,2.2vw,22px);border:1px solid var(--line,#30394d);border-radius:16px;background:var(--panel,rgba(100,120,160,.06))}
      .v44-catalog h3{margin:0 0 7px}.v44-catalog p{color:var(--muted,#aab4c8);line-height:1.5}
      .v44-catalog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .v44-catalog-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:9px;margin:14px 0}
      .v44-catalog-stat{padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;background:var(--panel-soft,rgba(100,120,160,.06))}
      .v44-catalog-stat strong{display:block;font-size:1.35rem}.v44-catalog-stat small{color:var(--muted,#aab4c8)}
      .v44-catalog-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px;margin-top:12px}
      .v44-catalog label{display:grid;gap:7px;font-weight:650}.v44-catalog select,.v44-chat-select{width:100%;min-height:42px;padding:9px;border:1px solid var(--line,#30394d);border-radius:10px;background:var(--panel-soft,#151d2d);color:inherit}
      .v44-catalog-status{min-height:1.4em;font-size:.86rem;margin-top:12px}.v44-catalog-note{font-size:.8rem}
      .v44-chat-picker{display:grid;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line,#30394d)}
      .v44-chat-picker label{font-size:.82rem;color:var(--muted,#aab4c8)}
      .v44-chat-picker small{font-size:.76rem;color:var(--muted,#aab4c8)}
    `;
    document.head.append(style);
  }

  function selectedChatKey() { return localStorage.getItem(CHAT_KEY) || ''; }
  function selectedImageKey() { return localStorage.getItem(IMAGE_KEY) || ''; }
  function modelKey(model) { return model ? model.provider + '::' + model.id : ''; }

  function getSelectedChat() {
    const key = selectedChatKey();
    if (!key) return null;
    const model = catalog.textModels.find(item => modelKey(item) === key);
    return model && model.ready === true && model.selectable === true ? model : null;
  }

  function getSelectedImage() {
    const key = selectedImageKey();
    if (!key) return null;
    const model = catalog.imageModels.find(item => modelKey(item) === key);
    return model && model.ready === true && model.selectable === true ? model : null;
  }

  function createStat(label, value, note) {
    const card = document.createElement('div'); card.className = 'v44-catalog-stat';
    const number = document.createElement('strong'); number.textContent = String(value ?? 0);
    const caption = document.createElement('small'); caption.textContent = label;
    const detail = document.createElement('small'); detail.textContent = note; detail.style.display = 'block'; detail.style.marginTop = '4px';
    card.append(number, caption, detail); return card;
  }

  function setStatus(message) {
    const status = $('v44CatalogStatus');
    if (status) status.textContent = message;
  }

  function fillSelect(select, models, storedKey, autoLabel, {onlyReady = false} = {}) {
    if (!select) return;
    select.replaceChildren();
    const automatic = document.createElement('option'); automatic.value = ''; automatic.textContent = autoLabel; select.append(automatic);
    const sorted = [...models].sort((a,b) => String(a.providerLabel).localeCompare(String(b.providerLabel)) || String(a.name).localeCompare(String(b.name)));
    for (const model of sorted) {
      const option = document.createElement('option');
      option.value = modelKey(model);
      const context = model.contextLength ? ' · ' + Number(model.contextLength).toLocaleString('fr-FR') + ' tokens' : '';
      const availability = model.ready ? (model.provider === 'aihorde' ? ' · communautaire' : ' · configuré') : ' · clé à configurer';
      option.textContent = model.name + ' · ' + model.providerLabel + context + availability;
      option.disabled = model.selectable !== true || (onlyReady && model.ready !== true);
      select.append(option);
    }
    const selected = sorted.find(model => modelKey(model) === storedKey && model.ready === true && model.selectable === true);
    select.value = selected ? modelKey(selected) : '';
  }

  function updateStats() {
    const root = $('v44CatalogStats'); if (!root) return;
    root.replaceChildren(
      createStat('Modèles de chat', catalog.counts.textTotal || catalog.textModels.length, (catalog.counts.readyText || 0) + ' sélectionnables'),
      createStat('OpenRouter Free', catalog.counts.openrouterFree || 0, '0 $ · clé serveur nécessaire'),
      createStat('AI Horde · texte', catalog.counts.aiHordeText || 0, 'Workers communautaires actifs'),
      createStat('AI Horde · images', catalog.counts.aiHordeImages || 0, 'Workers sûrs · attente ≤ 5 min'),
      createStat('Total des modèles', catalog.counts.total || (catalog.textModels.length + catalog.imageModels.length), 'Catalogue actualisé en direct')
    );
  }

  function updateSelections() {
    const chatSelect = $('v44ChatModel');
    const imageSelect = $('v44ImageModel');
    fillSelect(chatSelect, catalog.textModels, selectedChatKey(), 'Automatique · Elunea choisit le meilleur modèle gratuit');
    fillSelect($('v44ChatModelQuick'), catalog.textModels, selectedChatKey(), 'Automatique · Elunea choisit le meilleur modèle gratuit');
    fillSelect(imageSelect, catalog.imageModels, selectedImageKey(), 'Automatique · choisir le worker image le plus disponible');
    const providerSelect = $('v14ProviderPreference');
    const active = getSelectedChat();
    if (providerSelect && active && ['openrouter','aihorde'].includes(active.provider)) providerSelect.value = active.provider;
    const label = $('v44ChatModelStatus');
    if (label) label.textContent = active ? 'Modèle sélectionné : ' + active.name + ' · ' + active.providerLabel : 'Mode automatique : Elunea utilise les fournisseurs gratuits configurés.';
  }

  function buildPanel() {
    const grid = $('providerGrid'); if (!grid || $('v44ModelCatalog')) return;
    addStyles();
    const panel = document.createElement('section'); panel.className = 'v44-catalog'; panel.id = 'v44ModelCatalog';
    const head = document.createElement('div'); head.className = 'v44-catalog-head';
    const heading = document.createElement('div');
    const title = document.createElement('h3'); title.textContent = 'Catalogue dynamique de modèles IA';
    const intro = document.createElement('p'); intro.textContent = 'Choisis un modèle précis pour le chat ou pour les images. Elunea vérifie à nouveau sa gratuité et sa disponibilité avant chaque appel.';
    heading.append(title,intro);
    const actions = document.createElement('div'); actions.className = 'v44-catalog-actions';
    const refresh = document.createElement('button'); refresh.type = 'button'; refresh.className = 'btn secondary'; refresh.id = 'v44RefreshCatalog'; refresh.textContent = 'Actualiser le catalogue';
    actions.append(refresh); head.append(heading,actions);
    const stats = document.createElement('div'); stats.className = 'v44-catalog-stats'; stats.id = 'v44CatalogStats';
    const controls = document.createElement('div'); controls.className = 'v44-catalog-controls';
    const chatLabel = document.createElement('label'); chatLabel.textContent = 'Modèle pour le chat';
    const chatSelect = document.createElement('select'); chatSelect.id = 'v44ChatModel'; chatSelect.className = 'v44-chat-select';
    chatLabel.append(chatSelect);
    const imageLabel = document.createElement('label'); imageLabel.textContent = 'Modèle pour la génération d’images';
    const imageSelect = document.createElement('select'); imageSelect.id = 'v44ImageModel'; imageSelect.className = 'v44-chat-select';
    imageLabel.append(imageSelect);
    controls.append(chatLabel,imageLabel);
    const status = document.createElement('div'); status.id = 'v44CatalogStatus'; status.className = 'v44-catalog-status'; status.setAttribute('role','status'); status.setAttribute('aria-live','polite'); status.textContent = 'Connecte-toi puis actualise pour lire les modèles disponibles.';
    const note = document.createElement('p'); note.className = 'v44-catalog-note';
    note.textContent = 'Les modèles OpenRouter :free coûtent 0 $ selon le catalogue mais demandent une clé OPENROUTER_API_KEY dans les secrets Supabase. AI Horde est un réseau communautaire sans clé obligatoire : vitesse, workers et files d’attente changent en permanence. Les nombres affichés sont des modèles, pas des fournisseurs.';
    panel.append(head,stats,controls,status,note);
    const radar = $('v38FreeAiRadar');
    (radar || grid).insertAdjacentElement('afterend',panel);

    refresh.addEventListener('click', () => refreshCatalog(true));
    chatSelect.addEventListener('change', () => {
      if (chatSelect.value) localStorage.setItem(CHAT_KEY,chatSelect.value);
      else localStorage.removeItem(CHAT_KEY);
      const provider = getSelectedChat()?.provider;
      const providerSelect = $('v14ProviderPreference');
      if (providerSelect) providerSelect.value = provider || 'auto';
      updateSelections();
    });
    imageSelect.addEventListener('change', () => {
      if (imageSelect.value) localStorage.setItem(IMAGE_KEY,imageSelect.value);
      else localStorage.removeItem(IMAGE_KEY);
      updateSelections();
    });
    const advanced = document.querySelector('.chat-advanced-panel');
    if (advanced && !$('v44ChatPicker')) {
      const wrap = document.createElement('div'); wrap.className = 'v44-chat-picker'; wrap.id = 'v44ChatPicker';
      const label = document.createElement('label'); label.htmlFor = 'v44ChatModelQuick'; label.textContent = 'Modèle précis (facultatif)';
      const select = document.createElement('select'); select.id = 'v44ChatModelQuick'; select.className = 'v44-chat-select';
      const info = document.createElement('small'); info.id = 'v44ChatModelStatus'; info.textContent = 'Mode automatique par défaut.';
      const refreshChat = document.createElement('button'); refreshChat.type = 'button'; refreshChat.id = 'v44RefreshChatModels'; refreshChat.className = 'tool-btn'; refreshChat.textContent = 'Actualiser les modèles gratuits';
      wrap.append(label,select,refreshChat,info); advanced.append(wrap);
      refreshChat.addEventListener('click', async () => {
        refreshChat.disabled = true;
        const previousLabel = refreshChat.textContent;
        refreshChat.textContent = 'Actualisation…';
        try { await refreshCatalog(true); }
        finally { refreshChat.disabled = false; refreshChat.textContent = previousLabel; }
      });
      select.addEventListener('change', () => {
        const main = $('v44ChatModel'); if (main) main.value = select.value;
        if (select.value) localStorage.setItem(CHAT_KEY,select.value); else localStorage.removeItem(CHAT_KEY);
        const provider = getSelectedChat()?.provider, pref = $('v14ProviderPreference');
        if (pref) pref.value = provider || 'auto';
        updateSelections();
      });
    }
  }

  async function refreshCatalog(force = false) {
    if (loading) return;
    if (!force && Date.now() - lastRefresh < 30000 && catalog.textModels.length + catalog.imageModels.length) return;
    const gateway = window.eluneaV44Gateway;
    if (typeof gateway !== 'function') { setStatus('La passerelle Elunea n’est pas encore initialisée. Recharge la page.'); return; }
    loading = true;
    const button = $('v44RefreshCatalog');
    if (button) { button.disabled = true; button.textContent = 'Actualisation…'; }
    setStatus('Lecture des catalogues OpenRouter et AI Horde…');
    try {
      const result = await gateway({action:'model_catalog'});
      catalog = {
        textModels: Array.isArray(result.textModels) ? result.textModels : [],
        imageModels: Array.isArray(result.imageModels) ? result.imageModels : [],
        counts: result.counts || {}
      };
      lastRefresh = Date.now();
      updateStats(); updateSelections();
      const errors = Array.isArray(result.errors) ? result.errors : [];
      const date = result.updatedAt ? new Date(result.updatedAt).toLocaleTimeString('fr-FR') : '';
      setStatus((result.counts?.total || catalog.textModels.length + catalog.imageModels.length) + ' modèles distincts repérés · ' +
        (result.counts?.readyText || 0) + ' modèles de chat sélectionnables · ' +
        (result.counts?.readyImages || 0) + ' modèles image disponibles' +
        (date ? ' · actualisé à ' + date : '') +
        (errors.length ? ' · Catalogue partiel : ' + errors.join(' | ') : '') + '.');
    } catch (error) {
      setStatus('Actualisation impossible : ' + String(error?.message || 'erreur inconnue') + '. Vérifie que tu es connecté à Elunea puis réessaie.');
    } finally {
      loading = false;
      if (button) { button.disabled = false; button.textContent = 'Actualiser le catalogue'; }
    }
  }

  function init() {
    buildPanel();
    const quick = $('v44ChatModelQuick');
    if (quick) quick.value = selectedChatKey();
    window.eluneaV44ModelCatalog = {
      refresh: () => refreshCatalog(false),
      getSelectedChat,
      getSelectedImage,
      clearChat: () => { localStorage.removeItem(CHAT_KEY); updateSelections(); },
      clearImage: () => { localStorage.removeItem(IMAGE_KEY); updateSelections(); }
    };
    updateSelections();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
    else init();
  }
})();
