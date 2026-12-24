/* Elunea V57 — verrouillage de l'interface en mode strictement gratuit. */
(() => {
  'use strict';
  const allowedProviders = new Set([
    'auto', 'nvidia', 'cloudflare', 'openrouter', 'groq',
    'sambanova', 'gemini', 'cohere', 'aihorde', 'puter'
  ]);
  const paidLabels = /\b(runway|meshy|fal\.ai|replicate|tripo|elevenlabs|cartesia|openai|anthropic|mistral|deepseek|grok|cerebras|fireworks|together|deepinfra|perplexity|novita|hugging.?face|openrouter premium)\b/i;
  const paidValues = new Set([
    'openrouter_paid','huggingface','novita','openai','anthropic','mistral',
    'deepseek','xai','cerebras','fireworks','together','deepinfra','perplexity',
    'runway','meshy','elevenlabs','falai','replicate','tripo','cartesia'
  ]);
  function enforceFreeChoices() {
    document.querySelectorAll('select option').forEach(option => {
      const value = String(option.value || '').trim().toLowerCase();
      const label = String(option.textContent || '').trim();
      if (!paidValues.has(value) && !paidLabels.test(label)) return;
      option.disabled = true;
      option.dataset.eluneaFreeLocked = 'true';
      if (!option.dataset.eluneaOriginalLabel) option.dataset.eluneaOriginalLabel = label;
      option.textContent = option.dataset.eluneaOriginalLabel + ' — désactivé (mode gratuit)';
    });
    ['v14ProviderPreference', 'settingsDefaultProvider'].forEach(id => {
      const select = document.getElementById(id);
      if (!select) return;
      Array.from(select.options).forEach(option => {
        if (option.value && !allowedProviders.has(option.value)) {
          option.disabled = true;
          option.dataset.eluneaFreeLocked = 'true';
          if (!option.dataset.eluneaOriginalLabel) option.dataset.eluneaOriginalLabel = option.textContent;
          option.textContent = option.dataset.eluneaOriginalLabel + ' — désactivé (mode gratuit)';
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
      note.textContent = 'Mode gratuit strict activé : aucune API payante, génération à crédits ou synthèse vocale facturable ne peut être lancée. Les routes gratuites restent soumises à leurs quotas et à leur disponibilité.';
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
