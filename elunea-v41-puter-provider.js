/* Elunea V41 — Puter user-pays provider. No shared API key or server-side secret. */
(() => {
  'use strict';
  const MODEL = 'gpt-6-luna';
  const $ = id => document.getElementById(id);

  function statusText(value) {
    const status = $('v41PuterStatus');
    if (status) status.textContent = value;
  }

  function signedIn() {
    try {
      return !!(window.puter && window.puter.auth && window.puter.auth.isSignedIn());
    } catch (_) {
      return false;
    }
  }

  function updateStatus() {
    const connected = signedIn();
    const status = $('v41PuterStatus');
    const connect = $('v41PuterConnect');
    const disconnect = $('v41PuterDisconnect');
    const test = $('v41PuterTest');
    if (status) status.textContent = connected
      ? 'Compte Puter connecté sur cet appareil. Tu peux choisir Puter dans les options du chat.'
      : (window.puter ? 'Compte Puter non connecté. Connecte ton compte pour utiliser ce fournisseur.' : 'Chargement du service Puter impossible. Vérifie ta connexion puis actualise la page.');
    if (connect) connect.hidden = connected;
    if (disconnect) disconnect.hidden = !connected;
    if (test) test.disabled = !connected;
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
      // signIn is intentionally called directly from this click handler to allow its popup.
      const pending = window.puter.auth.signIn();
      await pending;
      updateStatus();
      statusText('Connexion Puter réussie. Sélectionne « Puter » dans les options du chat.');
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
      statusText('Compte Puter déconnecté de cet appareil.');
    } catch (error) {
      statusText('Déconnexion impossible : ' + String(error?.message || 'erreur inconnue.'));
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Déconnecter'; }
      updateStatus();
    }
  }

  async function test() {
    if (!signedIn()) {
      statusText('Connecte d’abord ton compte Puter.');
      updateStatus();
      return;
    }
    const button = $('v41PuterTest');
    if (button) { button.disabled = true; button.textContent = 'Test en cours…'; }
    statusText('Test de connexion en mode test Puter. Ce test ne doit pas consommer ton allocation IA.');
    try {
      const result = await window.puter.ai.chat(
        [{ role: 'user', content: 'Réponds uniquement par OK.' }],
        true,
        { model: MODEL, normalize: true, max_tokens: 16, fallback: false }
      );
      const answer = result?.message?.content;
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('Réponse de test vide ou format non reconnu.');
      statusText('Test Puter réussi · modèle ' + MODEL + ' · réponse : ' + answer.trim().slice(0, 60));
    } catch (error) {
      statusText('Test Puter échoué : ' + String(error?.msg || error?.message || error?.error || 'erreur du service.'));
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Tester sans consommer de crédit'; }
      updateStatus();
    }
  }

  async function chat(payload) {
    if (!window.puter?.ai?.chat) throw new Error('Le SDK Puter n’est pas chargé. Actualise Elunea puis réessaie.');
    if (!signedIn()) throw new Error('Connecte ton compte Puter dans le Centre des IA avant de sélectionner ce fournisseur.');
    const messages = [];
    if (payload?.system) messages.push({ role: 'system', content: String(payload.system).slice(0, 12000) });
    (Array.isArray(payload?.messages) ? payload.messages : []).slice(-24).forEach(message => {
      const role = ['user', 'assistant'].includes(message?.role) ? message.role : 'user';
      messages.push({ role, content: String(message?.content || '').slice(0, 18000) });
    });
    if (!messages.some(message => message.role === 'user')) throw new Error('Aucun message utilisateur à envoyer à Puter.');
    const result = await window.puter.ai.chat(messages, false, {
      model: MODEL,
      temperature: 0.6,
      max_tokens: 1800,
      normalize: true,
      fallback: false
    });
    const text = result?.message?.content;
    if (typeof text !== 'string' || !text.trim()) throw new Error('Puter a retourné une réponse vide ou non textuelle.');
    return {
      provider: 'puter',
      providerLabel: 'Puter · compte utilisateur',
      model: result?.model || MODEL,
      text
    };
  }

  function addStyles() {
    if ($('v41PuterStyles')) return;
    const style = document.createElement('style');
    style.id = 'v41PuterStyles';
    style.textContent = '.v41-puter-card{margin:16px 0;padding:16px;border:1px solid var(--line,#30394d);border-radius:16px;background:var(--panel,rgba(100,120,160,.06))}.v41-puter-card h3{margin:0 0 7px}.v41-puter-card p{color:var(--muted,#aab4c8);line-height:1.5}.v41-puter-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.v41-puter-status{font-size:.88rem;min-height:1.5em}.v41-puter-badge{display:inline-block;border:1px solid var(--line,#30394d);border-radius:999px;padding:4px 8px;font-size:.73rem;margin-bottom:8px}.v41-puter-note{font-size:.82rem}';
    document.head.append(style);
  }

  function addOption(select) {
    if (!select || [...select.options].some(option => option.value === 'puter')) return;
    const option = document.createElement('option');
    option.value = 'puter';
    option.textContent = 'Puter · allocation gratuite mensuelle';
    select.add(option);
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
    const persist = value => {
      try { localStorage.setItem(key, value); } catch (_) {}
    };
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
    const grid = $('providerGrid');
    if (!grid || $('v41PuterCard')) return;
    addStyles();
    addOption($('v14ProviderPreference'));
    addOption($('settingsDefaultProvider'));
    syncProviderPreference();

    const card = document.createElement('article');
    card.className = 'v41-puter-card';
    card.id = 'v41PuterCard';

    const badge = document.createElement('span');
    badge.className = 'v41-puter-badge';
    badge.textContent = 'Allocation gratuite mensuelle · compte personnel';
    const title = document.createElement('h3');
    title.textContent = 'Puter — des centaines de modèles avec ton propre compte';
    const description = document.createElement('p');
    description.textContent = 'Puter donne accès à un grand catalogue de modèles IA sans clé API à saisir dans Elunea. Tu te connectes avec ton compte Puter ; les appels sont imputés à ce compte, pas au compte Supabase d’Elunea.';
    const actions = document.createElement('div');
    actions.className = 'v41-puter-actions';
    const connectButton = document.createElement('button');
    connectButton.id = 'v41PuterConnect';
    connectButton.type = 'button';
    connectButton.className = 'btn primary';
    connectButton.textContent = 'Connecter mon compte Puter';
    const disconnectButton = document.createElement('button');
    disconnectButton.id = 'v41PuterDisconnect';
    disconnectButton.type = 'button';
    disconnectButton.className = 'btn secondary';
    disconnectButton.textContent = 'Déconnecter';
    disconnectButton.hidden = true;
    const testButton = document.createElement('button');
    testButton.id = 'v41PuterTest';
    testButton.type = 'button';
    testButton.className = 'btn secondary';
    testButton.textContent = 'Tester sans consommer de crédit';
    testButton.disabled = true;
    const dashboard = document.createElement('a');
    dashboard.className = 'btn secondary';
    dashboard.href = 'https://puter.com/dashboard';
    dashboard.target = '_blank';
    dashboard.rel = 'noopener noreferrer';
    dashboard.textContent = 'Voir mon compte et mon usage';

    actions.append(connectButton, disconnectButton, testButton, dashboard);
    const status = document.createElement('div');
    status.id = 'v41PuterStatus';
    status.className = 'v41-puter-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    const note = document.createElement('p');
    note.className = 'v41-puter-note';
    note.textContent = 'Important : Puter fournit une allocation gratuite mensuelle, pas un accès illimité. Quand elle est épuisée, Puter peut te proposer de passer à une offre payante ; vérifie le prix et accepte toi-même avant de continuer. Elunea utilise le modèle gpt-6-luna en vitesse standard, sans bascule automatique vers un autre fournisseur. Les messages du chat sont envoyés directement à Puter lorsque tu sélectionnes ce fournisseur.';

    const docLink = document.createElement('a');
    docLink.href = 'https://docs.puter.com/user-pays-model/';
    docLink.target = '_blank';
    docLink.rel = 'noopener noreferrer';
    docLink.textContent = 'Comprendre le modèle de facturation Puter';
    docLink.className = 'text-btn';

    card.append(badge, title, description, actions, status, note, docLink);
    grid.parentNode.insertBefore(card, grid);
    connectButton.addEventListener('click', connect);
    disconnectButton.addEventListener('click', disconnect);
    testButton.addEventListener('click', test);
    updateStatus();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  if (typeof window !== 'undefined') {
    window.eluneaPuterChat = chat;
    window.eluneaV41Puter = { isSignedIn: signedIn, connect, disconnect, test, model: MODEL };
  }
})();
