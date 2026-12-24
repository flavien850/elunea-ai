/* Elunea V59 — strict free UI, local-first tools and safe disabled paid panels. */
(() => {
  'use strict';
  const allowedProviders = new Set(['auto', 'openrouter', 'aihorde', 'puter']);
  const blockedLabels = /\b(runway|meshy|fal\.ai|replicate|tripo|elevenlabs|cartesia|openai|anthropic|mistral|deepseek|grok|cerebras|fireworks|together|deepinfra|perplexity|novita|hugging.?face|openrouter premium|nvidia|cloudflare|groq|sambanova|gemini|cohere)\b/i;
  const blockedValues = new Set([
    'openrouter_paid','huggingface','novita','openai','anthropic','mistral',
    'deepseek','xai','cerebras','fireworks','together','deepinfra','perplexity',
    'runway','meshy','elevenlabs','falai','replicate','tripo','cartesia',
    'nvidia','cloudflare','groq','sambanova','gemini','cohere','gemini_stt'
  ]);
  const $ = id => document.getElementById(id);
  function lockSelectOptions() {
    document.querySelectorAll('select option').forEach(option => {
      const value = String(option.value || '').trim().toLowerCase();
      const label = String(option.textContent || '').trim();
      if (!blockedValues.has(value) && !blockedLabels.test(label)) return;
      option.disabled = true;
      option.dataset.eluneaFreeLocked = 'true';
      if (!option.dataset.eluneaOriginalLabel) option.dataset.eluneaOriginalLabel = label;
      option.textContent = option.dataset.eluneaOriginalLabel + ' — désactivé (gratuit strict)';
    });
    ['v14ProviderPreference', 'settingsDefaultProvider'].forEach(id => {
      const select = $(id);
      if (!select) return;
      Array.from(select.options).forEach(option => {
        if (option.value && !allowedProviders.has(option.value)) {
          option.disabled = true;
          option.dataset.eluneaFreeLocked = 'true';
          if (!option.dataset.eluneaOriginalLabel) option.dataset.eluneaOriginalLabel = option.textContent;
          option.textContent = option.dataset.eluneaOriginalLabel + ' — désactivé (gratuit strict)';
        }
      });
      if (select.selectedOptions[0]?.disabled) select.value = 'auto';
    });
  }
  function status(node, message) {
    if (!node) return;
    node.textContent = message;
    node.classList.remove('pending');
    node.classList.add('off');
  }
  function applyFreeOnlyInterface() {
    lockSelectOptions();

    const generate3dPane = $('studio-generate3d');
    const generate3dTab = document.querySelector('[data-studio="generate3d"]');
    if (generate3dPane) generate3dPane.hidden = true;
    if (generate3dTab) {
      generate3dTab.hidden = true;
      generate3dTab.disabled = true;
    }

    const mediaKind = $('mediaKind');
    if (mediaKind) {
      ['video', 'audio', 'mesh'].forEach(value => {
        const option = Array.from(mediaKind.options).find(item => item.value === value);
        if (option) option.disabled = true;
      });
      if (mediaKind.selectedOptions[0]?.disabled) mediaKind.value = 'image';
    }
    const mediaCards = document.querySelectorAll('.media-grid .media-card');
    mediaCards.forEach((card, index) => {
      if (index > 0) card.hidden = true;
    });
    status($('mediaImageStatus'), 'Image : routes gratuites communautaires');
    if ($('mediaImageStatus')) $('mediaImageStatus').classList.add('ready');
    status($('mediaVideoStatus'), 'Indisponible en mode gratuit strict');
    status($('mediaMeshStatus'), 'Indisponible en mode gratuit strict');
    const mediaNote = document.querySelector('#studio-media .v26-media-panel .tiny-note');
    if (mediaNote) mediaNote.textContent =
      'Mode gratuit strict : seules les images via Pollinations ou AI Horde sont proposées. Vidéo, audio et génération 3D hébergée sont désactivés pour éviter tout service à crédits.';
    const mediaProgress = $('mediaGenerationProgress');
    if (mediaProgress) mediaProgress.textContent =
      'Images uniquement : Pollinations ou AI Horde communautaire. La disponibilité, les files d’attente et les quotas dépendent du service gratuit choisi.';
    status($('mediaGatewayStatus'), 'Mode gratuit strict');

    const tts = $('elevenTtsGenerate');
    const ttsPanel = tts?.closest('article');
    if (ttsPanel) ttsPanel.hidden = true;
    const stt = $('v43SttProvider');
    const sttPanel = stt?.closest('article');
    if (sttPanel) sttPanel.hidden = true;
    if (stt) stt.disabled = true;
    if ($('elevenSttFile')) $('elevenSttFile').disabled = true;
    if ($('elevenSttRun')) $('elevenSttRun').disabled = true;
    if ($('tripo3dGenerate')) $('tripo3dGenerate').disabled = true;

    const voiceType = $('quickVoiceType');
    if (voiceType) {
      Array.from(voiceType.options).forEach(option => {
        if (option.value !== 'browser') option.disabled = true;
      });
      voiceType.value = 'browser';
      voiceType.disabled = true;
    }
    const cartesiaChoices = $('cartesiaVoiceChoices');
    if (cartesiaChoices) cartesiaChoices.hidden = true;
    const privateNote = document.querySelector('.quick-private-note');
    if (privateNote) privateNote.textContent =
      'Conversation éphémère. Le texte est transmis uniquement au moteur gratuit sélectionné. La lecture vocale utilise la voix disponible sur cet appareil ; aucune API de synthèse vocale payante n’est appelée.';

    const policy = document.querySelector('[data-settings-panel="policy"]');
    if (policy && !$('eluneaFreeOnlyNotice')) {
      const note = document.createElement('p');
      note.id = 'eluneaFreeOnlyNotice';
      note.className = 'tiny-note';
      note.setAttribute('role', 'status');
      note.textContent =
        'Gratuit strict : seules OpenRouter Free et AI Horde sont autorisées côté serveur. Puter est limité aux modèles explicitement à coût zéro. Images : Pollinations ou AI Horde. Voix : navigateur uniquement. Toutes les API payantes, fonctions à crédits et anciennes passerelles sont bloquées. Les quotas et la disponibilité des services communautaires restent limités.';
      policy.append(note);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyFreeOnlyInterface, { once: true });
  } else {
    applyFreeOnlyInterface();
  }
  window.addEventListener('pageshow', applyFreeOnlyInterface);
  const observer = new MutationObserver(records => {
    const hasNewOptions = records.some(record => Array.from(record.addedNodes).some(node =>
      node.nodeType === 1 && (node.matches?.('option,select') || node.querySelector?.('option,select'))
    ));
    if (hasNewOptions) applyFreeOnlyInterface();
  });
  const startObserver = () => observer.observe(document.documentElement, { childList: true, subtree: true });
  if (document.documentElement) startObserver();
  else document.addEventListener('DOMContentLoaded', startObserver, { once: true });
})();
