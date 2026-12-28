/* Elunea V41 — Puter personal account provider with a strictly free, live model catalog. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORE_KEY = 'elunea_v41_puter_free_model';
  const MAX_MODELS = 60;
  let freeModels = [];
  let activeModelId = '';
  let loading = false;

  function safeGet() { try { return localStorage.getItem(STORE_KEY) || ''; } catch (_) { return ''; } }
  function safeSet(value) { try { localStorage.setItem(STORE_KEY, value); } catch (_) {} }
  function signedIn() {
    try { return !!(window.puter && window.puter.auth && window.puter.auth.isSignedIn()); }
    catch (_) { return false; }
  }
  function statusText(value) { const status = $('v41PuterStatus'); if (status) status.textContent = value; }
  function detailText(value) { const node = $('v41PuterAccountDetails'); if (node) node.textContent = value; }

  function explicitZero(value) {
    return value !== null && value !== undefined && String(value).trim() !== '' &&
      Number.isFinite(Number(value)) && Number(value) === 0;
  }

  function isVerifiedFreeTextModel(model) {
    if (!model || typeof model !== 'object') return false;
    const ids = [model.id, model.puterId].filter(value => typeof value === 'string' && value.trim());
    if (!ids.some(id => /:free$/i.test(id))) return false;
    const costs = model.costs;
    const inputKey = model.input_cost_key;
    const outputKey = model.output_cost_key;
    if (!costs || typeof costs !== 'object' || !inputKey || !outputKey) return false;
    if (!Object.prototype.hasOwnProperty.call(costs, inputKey) ||
        !Object.prototype.hasOwnProperty.call(costs, outputKey)) return false;
    if (!explicitZero(costs[inputKey]) || !explicitZero(costs[outputKey])) return false;
    const output = model.modalities?.output;
    if (Array.isArray(output) && output.length && !output.map(String).some(value => value.toLowerCase() === 'text')) return false;
    return true;
  }

  function normalizeModel(model) {
    const ids = [model.id, model.puterId].filter(value => typeof value === 'string' && value.trim());
    const freeId = ids.find(id => /:free$/i.test(id));
    return {
      id: String(freeId || ''),
      name: String(model.name || freeId || ''),
      provider: String(model.provider || 'Fournisseur non précisé'),
      context: Number(model.context || 0),
      maxTokens: Number(model.max_tokens || 0)
    };
  }

  function fillModelSelect() {
    const select = $('v41PuterModel');
    if (!select) return;
    select.replaceChildren();
    if (!freeModels.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Aucun modèle :free vérifié disponible';
      select.append(option);
      select.disabled = true;
      activeModelId = '';
      return;
    }
    const saved = safeGet();
    const found = freeModels.some(model => model.id === saved);
    activeModelId = found ? saved : freeModels[0].id;
    freeModels.forEach(model => {
      const option = document.createElement('option');
      option.value = model.id;
      const context = model.context ? ' · contexte ' + model.context.toLocaleString('fr-FR') : '';
      option.textContent = model.name + ' · ' + model.provider + context + ' · gratuit';
      select.append(option);
    });
    select.value = activeModelId;
    select.disabled = false;
    safeSet(activeModelId);
  }

  async function refreshModels() {
    if (!signedIn()) {
      freeModels = [];
      fillModelSelect();
      statusText('Connecte ton compte Puter pour lire le catalogue personnel des modèles.');
      return;
    }
    if (!window.puter?.ai?.listModels) {
      statusText('La liste de modèles Puter n’est pas disponible dans cette version du SDK.');
      return;
    }
    const button = $('v41PuterRefreshModels');
    if (button) { button.disabled = true; button.textContent = 'Lecture du catalogue…'; }
    statusText('Lecture du catalogue Puter. Elunea ne retient que les variantes :free dont les prix entrée et sortie sont explicitement nuls.');
    try {
      const result = await window.puter.ai.listModels();
      if (!Array.isArray(result)) throw new Error('Réponse catalogue invalide.');
      freeModels = result.filter(isVerifiedFreeTextModel).map(normalizeModel)
        .filter(model => model.id)
        .sort((a,b) => b.context - a.context || a.name.localeCompare(b.name))
        .slice(0, MAX_MODELS);
      fillModelSelect();
      if (freeModels.length) {
        statusText(freeModels.length + ' modèle(s) texte vérifié(s) :free · prix entrée/sortie explicitement égaux à zéro. Le catalogue peut évoluer.');
      } else {
        statusText('Aucun modèle Puter :free avec prix entrée/sortie explicitement égaux à zéro dans le catalogue de ton compte. Elunea ne sélectionne aucun modèle payant à sa place.');
      }
    } catch (error) {
      freeModels = [];
      fillModelSelect();
      statusText('Catalogue Puter indisponible : ' + String(error?.msg || error?.message || error?.error || 'erreur inconnue') + '. Aucun modèle payant ne sera choisi automatiquement.');
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Actualiser les modèles gratuits'; }
    }
  }

  function formatUnits(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number).toLocaleString('fr-FR') : 'non disponible';
  }

  async function refreshUsage() {
    if (!signedIn() || !window.puter?.auth?.getMonthlyUsage) {
      detailText('Connecte-toi pour consulter ton allocation mensuelle Puter.');
      return;
    }
    const button = $('v41PuterUsage');
    if (button) { button.disabled = true; button.textContent = 'Lecture…'; }
    try {
      const usage = await window.puter.auth.getMonthlyUsage();
      const info = usage?.allowanceInfo || {};
      const allowance = Number(info.monthUsageAllowance);
      const remaining = Number(info.remaining);
      if (!Number.isFinite(allowance) || !Number.isFinite(remaining)) {
        detailText('Puter n’a pas fourni les chiffres de ton allocation mensuelle.');
      } else {
        const used = Math.max(0, allowance - remaining);
        detailText('Allocation mensuelle Puter : ' + formatUnits(used) + ' / ' + formatUnits(allowance) +
          ' unités utilisées · reste ' + formatUnits(remaining) + ' unités. Données du compte Puter, pouvant évoluer après les appels.');
      }
    } catch (error) {
      detailText('Solde Puter indisponible : ' + String(error?.msg || error?.message || 'erreur inconnue') +
        '. Consulte le tableau de bord Puter.');
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Actualiser mon allocation'; }
    }
  }

  function updateStatus() {
    const connected = signedIn();
    const connect = $('v41PuterConnect');
    const disconnect = $('v41PuterDisconnect');
    const test = $('v41PuterTest');
    const refresh = $('v41PuterRefreshModels');
    const usage = $('v41PuterUsage');
    if (connect) connect.hidden = connected;
    if (disconnect) disconnect.hidden = !connected;
    if (test) test.disabled = !connected || !activeModelId || loading;
    if (refresh) refresh.disabled = !connected || loading;
    if (usage) usage.disabled = !connected || loading;
    if (!connected) {
      freeModels = [];
      fillModelSelect();
      statusText('Compte Puter non connecté. Connecte ton compte pour charger les modèles gratuits disponibles.');
      detailText('Connecte-toi pour consulter ton allocation mensuelle Puter.');
    }
    return connected;
  }

  async function connect() {
    if (!window.puter?.auth?.signIn) {
      statusText('Le service Puter n’est pas chargé. Recharge la page et réessaie.');
      return;
    }
    const button = $('v41PuterConnect');
    if (button) { button.disabled = true; button.textContent = 'Ouverture de Puter…'; }
    try {
      await window.puter.auth.signIn();
      updateStatus();
      await Promise.all([refreshModels(), refreshUsage()]);
      statusText('Connexion Puter réussie. Choisis un modèle explicitement gratuit avant d’utiliser Puter dans le chat.');
    } catch (error) {
      statusText('Connexion non terminée : ' + String(error?.msg || error?.message || error?.error || 'fenêtre fermée ou connexion refusée.'));
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Connecter mon compte Puter'; }
      updateStatus();
    }
  }

  async function disconnect() {
    if (!window.puter?.auth?.signOut) return;
    const button = $('v41PuterDisconnect');
    if (button) { button.disabled = true; button.textContent = 'Déconnexion…'; }
    try {
      await window.puter.auth.signOut();
      freeModels = [];
      activeModelId = '';
      fillModelSelect();
      detailText('Connecte-toi pour consulter ton allocation mensuelle Puter.');
      statusText('Compte Puter déconnecté de cet appareil.');
    } catch (error) {
      statusText('Déconnexion impossible : ' + String(error?.message || 'erreur inconnue.'));
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Déconnecter'; }
      updateStatus();
    }
  }

  function selectedModel() {
    const select = $('v41PuterModel');
    const selected = select?.value || activeModelId;
    return freeModels.find(model => model.id === selected) || null;
  }

  async function test() {
    if (!signedIn()) {
      statusText('Connecte d’abord ton compte Puter.');
      updateStatus();
      return;
    }
    const model = selectedModel();
    if (!model) {
      statusText('Aucun modèle explicitement gratuit vérifié. Actualise le catalogue ou utilise un autre fournisseur.');
      return;
    }
    const button = $('v41PuterTest');
    if (button) { button.disabled = true; button.textContent = 'Test en cours…'; }
    statusText('Test Puter en mode test sur ' + model.name + '. La documentation Puter indique que ce mode ne consomme pas de crédits API.');
    try {
      const result = await window.puter.ai.chat(
        [{ role: 'user', content: 'Réponds uniquement par OK.' }],
        true,
        { model: model.id, normalize: true, max_tokens: 16 }
      );
      const answer = result?.message?.content;
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('Réponse de test vide ou format non reconnu.');
      statusText('Test Puter réussi · ' + model.name + ' · réponse : ' + answer.trim().slice(0, 60));
      await refreshUsage();
    } catch (error) {
      statusText('Test Puter échoué : ' + String(error?.msg || error?.message || error?.error || 'erreur du service.'));
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Tester sans consommer de crédit'; }
      updateStatus();
    }
  }

  async function chat(_payload) {
    throw new Error('Puter est désactivé dans le mode zéro dépense : son offre User-Pays peut utiliser des crédits achetés après l’allocation gratuite. Aucun appel IA n’a été lancé. Choisis Automatique, OpenRouter Free ou un autre moteur strictement gratuit configuré.');
  }

  function addStyles() {
    if ($('v41PuterStyles')) return;
    const style = document.createElement('style');
    style.id = 'v41PuterStyles';
    style.textContent = '.v41-puter-card{margin:16px 0;padding:16px;border:1px solid var(--line,#30394d);border-radius:16px;background:var(--panel,rgba(100,120,160,.06))}.v41-puter-card h3{margin:0 0 7px}.v41-puter-card p{color:var(--muted,#aab4c8);line-height:1.5}.v41-puter-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.v41-puter-status,.v41-puter-account{font-size:.88rem;min-height:1.5em;margin:8px 0}.v41-puter-badge{display:inline-block;border:1px solid var(--line,#30394d);border-radius:999px;padding:4px 8px;font-size:.73rem;margin-bottom:8px}.v41-puter-note{font-size:.82rem}.v41-puter-model{max-width:100%;width:min(100%,520px);margin:8px 0;padding:10px;border:1px solid var(--line,#30394d);border-radius:10px;background:var(--panel-soft,rgba(100,120,160,.06));color:inherit}';
    document.head.append(style);
  }

  function addOption(select) {
    if (!select) return;
    select.querySelectorAll('option[value="puter"]').forEach(option => option.remove());
    if (select.value === 'puter' || !select.value) select.value = 'auto';
  }

  function syncProviderPreference() {
    const chatSelect = $('v14ProviderPreference');
    const settingsSelect = $('settingsDefaultProvider');
    const key = 'elunea_v41_provider_preference';
    let saved = '';
    try { saved = localStorage.getItem(key) || ''; } catch (_) {}
    if (saved && [...(chatSelect?.options || [])].some(option => option.value === saved)) {
      if (chatSelect) chatSelect.value = saved;
      if (settingsSelect && [...settingsSelect.options].some(option => option.value === saved)) settingsSelect.value = saved;
    }
    const persist = value => { try { localStorage.setItem(key, value); } catch (_) {} };
    chatSelect?.addEventListener('change', () => {
      if (settingsSelect) settingsSelect.value = chatSelect.value;
      persist(chatSelect.value);
    });
    settingsSelect?.addEventListener('change', () => {
      if (chatSelect) chatSelect.value = settingsSelect.value;
      persist(settingsSelect.value);
    });
  }

  function init() {
    addOption($('v14ProviderPreference'));
    addOption($('settingsDefaultProvider'));
    syncProviderPreference();
    $('v41PuterCard')?.remove();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  if (typeof window !== 'undefined') {
    window.eluneaPuterChat = chat;
    window.eluneaV41Puter = {
      isSignedIn: signedIn,
      connect,
      disconnect,
      test,
      refreshModels,
      refreshUsage,
      filterFreeModels: models => Array.isArray(models) ? models.filter(isVerifiedFreeTextModel).map(normalizeModel) : [],
      selectedModel: () => activeModelId
    };
  }
})();
