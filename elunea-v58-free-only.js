/* Elunea V58 — only zero-priced/community APIs and local tools. */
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
  function enforceFreeChoices() {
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
      const select = document.getElementById(id);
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
    const policy = document.querySelector('[data-settings-panel="policy"]');
    if (policy && !document.getElementById('eluneaFreeOnlyNotice')) {
      const note = document.createElement('p');
      note.id = 'eluneaFreeOnlyNotice';
      note.className = 'tiny-note';
      note.setAttribute('role', 'status');
      note.textContent = 'Gratuit strict : seules les routes OpenRouter Free et AI Horde sont autorisées côté serveur. Puter est limité aux modèles :free. Les autres fournisseurs et les générations à crédits sont bloqués. Les quotas gratuits et la disponibilité des modèles restent limités.';
      policy.append(note);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enforceFreeChoices, { once: true });
  } else {
    enforceFreeChoices();
  }
  window.addEventListener('pageshow', enforceFreeChoices);
})();
