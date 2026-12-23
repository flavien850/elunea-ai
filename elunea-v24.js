/* Elunea V24 — choix des voix IA françaises et contrôle du mode vocal. */
(() => {
  'use strict';
  let cartesiaReady = false;
  let elevenLabsReady = false;
  const $ = id => document.getElementById(id);
  const preferenceKey = 'elunea.quick.voice-character';
  const typePreferenceKey = 'elunea.quick.voice-type';

  function savedCharacter() {
    try { return localStorage.getItem(preferenceKey) || 'ines'; }
    catch { return 'ines'; }
  }
  function savedVoiceType() {
    try { return localStorage.getItem(typePreferenceKey) || ''; }
    catch { return ''; }
  }

  function updateVoiceUI() {
    const select = $('quickVoiceType');
    const cartesiaOption = select?.querySelector('option[value="cartesia"]');
    const elevenOption = select?.querySelector('option[value="elevenlabs"]');
    const choices = $('cartesiaVoiceChoices');
    const character = $('quickVoiceCharacter');
    const status = $('quickVoiceStatus');
    if (cartesiaOption) cartesiaOption.disabled = !cartesiaReady;
    if (elevenOption) elevenOption.disabled = !elevenLabsReady;

    const savedType = savedVoiceType();
    if (select) {
      if (select.value === 'cartesia' && !cartesiaReady) {
        select.value = elevenLabsReady && savedType !== 'cartesia' ? 'elevenlabs' : 'browser';
      } else if (select.value === 'elevenlabs' && !elevenLabsReady) {
        select.value = cartesiaReady && savedType !== 'elevenlabs' ? 'cartesia' : 'browser';
      }
      if (!savedType) {
        select.value = cartesiaReady ? 'cartesia' : elevenLabsReady ? 'elevenlabs' : 'browser';
      }
    }
    if (character && character.value !== savedCharacter()) character.value = savedCharacter();
    if (choices) choices.hidden = !cartesiaReady || select?.value !== 'cartesia';

    if (status) {
      const mode = select?.value || 'browser';
      status.textContent = mode === 'cartesia'
        ? 'Cartesia activé · Inès (français) ou Étienne (français canadien). Le quota dépend du compte Cartesia.'
        : mode === 'elevenlabs'
          ? 'ElevenLabs activé · voix définie par ELEVENLABS_VOICE_ID dans Supabase. L’usage peut consommer les crédits du compte.'
          : 'Voix de cet appareil sélectionnée. La qualité et les voix françaises proposées dépendent de votre navigateur et de votre système.';
    }

    window.eluneaCartesiaTtsReady = cartesiaReady;
    window.eluneaElevenLabsTtsReady = elevenLabsReady;
  }

  function installGateway() {
    if (typeof window.gateway !== 'function' || window.gateway.__v24) return false;
    const base = window.gateway;
    const wrapped = async payload => {
      const result = await base(payload);
      if (payload?.action === 'providers') {
        cartesiaReady = result?.cartesiaTts?.ready === true && result?.cartesiaTts?.freeTierConfirmed === true;
        elevenLabsReady = result?.elevenlabsVoice?.ready === true;
        updateVoiceUI();
      }
      return result;
    };
    wrapped.__v24 = true;
    window.gateway = wrapped;
    return true;
  }

  function init() {
    installGateway();
    const select = $('quickVoiceType');
    const character = $('quickVoiceCharacter');
    if (character) {
      character.value = savedCharacter();
      character.addEventListener('change', () => {
        const value = ['ines', 'etienne'].includes(character.value) ? character.value : 'ines';
        character.value = value;
        try { localStorage.setItem(preferenceKey, value); } catch {}
      });
    }
    if (select) select.addEventListener('change', updateVoiceUI);
    updateVoiceUI();

    let attempts = 0;
    const timer = setInterval(() => {
      attempts++;
      if (installGateway() || attempts > 40) clearInterval(timer);
    }, 100);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') updateVoiceUI();
    });
    window.addEventListener('pagehide', () => {
      cartesiaReady = false;
      elevenLabsReady = false;
      window.eluneaCartesiaTtsReady = false;
      window.eluneaElevenLabsTtsReady = false;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  window.eluneaV24 = {updateVoiceUI};
})();
