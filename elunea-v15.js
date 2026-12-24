'use strict';

/* Elunea V15 — chat rapide vocal, réutilise la passerelle Elunea existante. */
(() => {
  let recognition = null;
  let shouldSendAfterVoice = false;
  let quickSending = false;
  let quickFinalText = '';
  let lastQuickReply = '';
  // Parler is volatile by design: no conversation object is ever written to local storage or Supabase.
  const quickSessionMessages = [];
  let privateSessionVersion = 0;
  let quickAudio = null;
  let quickAudioUrl = null;

  const QUICK_PREFS = {
    length: 'elunea.quick.response-length',
    voice: 'elunea.quick.voice-reply',
    sound: 'elunea.quick.send-sound',
    provider: 'elunea.settings.default-provider',
    chatMode: 'elunea.settings.default-chat-mode',
    voiceType: 'elunea.quick.voice-type',
    voiceName: 'elunea.quick.voice-name',
    voiceRate: 'elunea.quick.voice-rate'
  };

  function readQuickPreference(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch { return fallback; }
  }

  function saveQuickPreference(key, value) {
    try { localStorage.setItem(key, String(value)); }
    catch { /* Les préférences restent utilisables pour la session courante. */ }
  }

  function refreshFrenchVoiceOptions() {
    const select = document.getElementById('quickVoiceName');
    if (!select || !('speechSynthesis' in window)) return;
    const preferred = select.value || readQuickPreference(QUICK_PREFS.voiceName, '');
    const voices = window.speechSynthesis.getVoices()
      .filter(voice => /^fr(?:-|_)/i.test(voice.lang))
      .sort((a, b) => {
        const aRank = (/^fr-FR$/i.test(a.lang) ? 0 : 1) +
          (/premium|enhanced|natural|neural|google|microsoft/i.test(a.name) ? 0 : 2) +
          (a.localService ? 0 : 1);
        const bRank = (/^fr-FR$/i.test(b.lang) ? 0 : 1) +
          (/premium|enhanced|natural|neural|google|microsoft/i.test(b.name) ? 0 : 2) +
          (b.localService ? 0 : 1);
        return aRank - bRank || a.name.localeCompare(b.name);
      });
    const options = [new Option('Sélection automatique', '')];
    for (const voice of voices) {
      const key = voice.voiceURI || (voice.name + '|' + voice.lang);
      options.push(new Option(voice.name + ' · ' + voice.lang, key));
    }
    select.replaceChildren(...options);
    select.value = options.some(option => option.value === preferred) ? preferred : '';
    const status = document.getElementById('quickVoiceStatus');
    if (status) status.textContent = voices.length
      ? voices.length + ' voix françaises disponibles sur cet appareil.'
      : 'Aucune voix française listée : Elunea utilisera la voix par défaut du navigateur.';
  }

  function selectedFrenchVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    const select = document.getElementById('quickVoiceName');
    const chosen = select?.value || readQuickPreference(QUICK_PREFS.voiceName, '');
    if (chosen) {
      const match = voices.find(voice =>
        (voice.voiceURI || (voice.name + '|' + voice.lang)) === chosen);
      if (match) return match;
    }
    return voices.find(voice => /^fr-FR$/i.test(voice.lang) &&
      /premium|enhanced|natural|neural|google|microsoft|audrey|hortense|thomas|amelie|amélie|denise|marie/i.test(voice.name))
      || voices.find(voice => /^fr-FR$/i.test(voice.lang) && !voice.localService)
      || voices.find(voice => /^fr-FR$/i.test(voice.lang))
      || voices.find(voice => /^fr(-|_)/i.test(voice.lang));
  }

  function splitSpeechText(text, limit = 850) {
    const sentences = String(text || '').match(/[^.!?…]+[.!?…]*/g) || [String(text || '')];
    const chunks = [];
    let current = '';
    for (const sentence of sentences) {
      const part = sentence.trim();
      if (!part) continue;
      if ((current + ' ' + part).trim().length <= limit) {
        current = (current ? current + ' ' : '') + part;
      } else {
        if (current) chunks.push(current);
        if (part.length <= limit) {
          current = part;
        } else {
          const words = part.split(/\s+/);
          current = '';
          for (const word of words) {
            if ((current + ' ' + word).trim().length > limit && current) {
              chunks.push(current);
              current = word;
            } else {
              current = (current ? current + ' ' : '') + word;
            }
          }
        }
      }
    }
    if (current) chunks.push(current);
    return chunks.length ? chunks : [String(text || '')];
  }

  function stopQuickSpeech() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (quickAudio) {
      quickAudio.onended = null;
      quickAudio.onerror = null;
      quickAudio.onplay = null;
      quickAudio.pause();
      quickAudio.src = '';
      quickAudio = null;
    }
    if (quickAudioUrl) {
      URL.revokeObjectURL(quickAudioUrl);
      quickAudioUrl = null;
    }
    const stop = document.getElementById('quickVoiceStop');
    if (stop) stop.disabled = true;
    setVoiceState('idle', 'Lecture vocale arrêtée.');
  }

  function quickResponseInstruction() {
    const selector = document.getElementById('quickResponseLength');
    const mode = selector?.value || readQuickPreference(QUICK_PREFS.length, 'short');
    const instructions = {
      short: 'Réponds très brièvement en une à trois phrases, idéalement moins de 45 mots. Donne directement la réponse utile, sans introduction ni conclusion superflue.',
      normal: 'Réponds de façon équilibrée, avec les explications nécessaires, sans allonger inutilement.',
      detailed: 'Réponds de façon détaillée et structurée, avec les étapes, les précautions et les exemples utiles.'
    };
    return instructions[mode] || instructions.short;
  }

  function playQuickSendTone() {
    if (readQuickPreference(QUICK_PREFS.sound, 'true') !== 'true') return;
    const AudioContextAPI = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextAPI) return;
    try {
      const context = new AudioContextAPI();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(660, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.075);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.14);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.15);
      oscillator.onended = () => context.close().catch(() => {});
      context.resume().catch(() => {});
    } catch { /* Certains navigateurs ou appareils bloquent le son automatique. */ }
  }

  function configureQuickPreferences() {
    const length = document.getElementById('quickResponseLength');
    const sound = document.getElementById('quickSendSound');
    const voiceDefault = document.getElementById('quickVoiceReplyDefault');
    const voiceToggle = document.getElementById('quickVoiceReply');
    const voiceType = document.getElementById('quickVoiceType');
    const voiceName = document.getElementById('quickVoiceName');
    const voiceRate = document.getElementById('quickVoiceRate');
    const providerSetting = document.getElementById('settingsDefaultProvider');
    const chatModeSetting = document.getElementById('settingsDefaultChatMode');
    const providerControl = document.getElementById('v14ProviderPreference');
    const chatModeControl = document.getElementById('chatMode');

    const validValue = (select, value, fallback) =>
      select && Array.from(select.options).some(option => option.value === value) ? value : fallback;

    if (length) length.value = readQuickPreference(QUICK_PREFS.length, 'short');
    const voiceEnabled = readQuickPreference(QUICK_PREFS.voice, 'true') === 'true';
    const soundEnabled = readQuickPreference(QUICK_PREFS.sound, 'true') === 'true';
    if (voiceDefault) voiceDefault.checked = voiceEnabled;
    if (voiceToggle) voiceToggle.checked = voiceEnabled;
    if (voiceType) voiceType.value = readQuickPreference(QUICK_PREFS.voiceType, 'browser');
    if (voiceName) voiceName.value = readQuickPreference(QUICK_PREFS.voiceName, '');
    if (voiceRate) voiceRate.value = readQuickPreference(QUICK_PREFS.voiceRate, '0.97');
    if (sound) sound.checked = soundEnabled;
    refreshFrenchVoiceOptions();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshFrenchVoiceOptions);
    }

    const defaultProvider = validValue(providerControl, readQuickPreference(QUICK_PREFS.provider, 'auto'), 'auto');
    const defaultChatMode = validValue(chatModeControl, readQuickPreference(QUICK_PREFS.chatMode, 'chat'), 'chat');
    if (providerSetting) providerSetting.value = defaultProvider;
    if (providerControl) providerControl.value = defaultProvider;
    if (chatModeSetting) chatModeSetting.value = defaultChatMode;
    if (chatModeControl) {
      chatModeControl.value = defaultChatMode;
      chatModeControl.dispatchEvent(new Event('change'));
    }

    if (length) length.addEventListener('change', () => saveQuickPreference(QUICK_PREFS.length, length.value));
    if (sound) sound.addEventListener('change', () => saveQuickPreference(QUICK_PREFS.sound, sound.checked));
    const syncVoice = checked => {
      saveQuickPreference(QUICK_PREFS.voice, checked);
      if (voiceDefault) voiceDefault.checked = checked;
      if (voiceToggle) voiceToggle.checked = checked;
    };
    if (voiceDefault) voiceDefault.addEventListener('change', () => syncVoice(voiceDefault.checked));
    if (voiceToggle) voiceToggle.addEventListener('change', () => syncVoice(voiceToggle.checked));
    if (voiceType) voiceType.addEventListener('change', () => {
      saveQuickPreference(QUICK_PREFS.voiceType, voiceType.value);
      if (typeof window.eluneaSetVoiceMode === 'function') window.eluneaSetVoiceMode(voiceType.value);
    });
    if (voiceName) voiceName.addEventListener('change', () =>
      saveQuickPreference(QUICK_PREFS.voiceName, voiceName.value));
    if (voiceRate) {
      const rateLabel = document.getElementById('quickVoiceRateValue');
      const updateRateLabel = () => {
        if (rateLabel) rateLabel.textContent = Number(voiceRate.value).toFixed(2).replace('.', ',') + '×';
        saveQuickPreference(QUICK_PREFS.voiceRate, voiceRate.value);
      };
      voiceRate.addEventListener('input', updateRateLabel);
      updateRateLabel();
    }

    const syncProvider = value => {
      const selected = validValue(providerControl, value, 'auto');
      saveQuickPreference(QUICK_PREFS.provider, selected);
      if (providerSetting) providerSetting.value = selected;
      if (providerControl) providerControl.value = selected;
    };
    if (providerSetting) providerSetting.addEventListener('change', () => syncProvider(providerSetting.value));
    if (providerControl) providerControl.addEventListener('change', () => syncProvider(providerControl.value));

    const syncChatMode = value => {
      const selected = validValue(chatModeControl, value, 'chat');
      saveQuickPreference(QUICK_PREFS.chatMode, selected);
      if (chatModeSetting) chatModeSetting.value = selected;
      if (chatModeControl && chatModeControl.value !== selected) {
        chatModeControl.value = selected;
        chatModeControl.dispatchEvent(new Event('change'));
      }
    };
    if (chatModeSetting) chatModeSetting.addEventListener('change', () => syncChatMode(chatModeSetting.value));
    if (chatModeControl) chatModeControl.addEventListener('change', () => syncChatMode(chatModeControl.value));
  }

  const setVoiceState = (state, message) => {
    const card = document.getElementById('quickVoiceCard');
    if (card) card.dataset.state = state;
    const status = document.getElementById('quickStatus');
    if (status && message) status.textContent = message;
  };

  function renderQuickHistory() {
    const root = document.getElementById('quickMessages');
    if (!root) return;
    const messages = quickSessionMessages.slice(-14);
    lastQuickReply = [...messages].reverse().find(item => item.role === 'assistant')?.content || '';
    const replayButton = document.getElementById('quickReplay');
    if (replayButton) replayButton.disabled = !lastQuickReply;
    root.replaceChildren();
    if (!messages.length) { root.hidden = true; return; }
    root.hidden = false;
    for (const message of messages) {
      const line = document.createElement('article');
      line.className = 'quick-line ' + (message.role === 'user' ? 'user' : 'assistant');
      const label = document.createElement('span');
      label.className = 'quick-line-label';
      label.textContent = message.role === 'user' ? 'Toi' : 'Elunea';
      const content = document.createElement('div');
      content.className = 'quick-line-content';
      content.textContent = String(message.content || '');
      line.append(label, content);
      root.appendChild(line);
    }
    root.scrollTop = root.scrollHeight;
  }

  function showTranscript(text) {
    const target = document.getElementById('quickTranscript');
    const input = document.getElementById('quickInput');
    if (target) target.textContent = text || 'Je t’écoute…';
    if (input) {
      input.value = text || '';
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 130) + 'px';
    }
  }

  function stopQuickVoice(sendTranscript = true) {
    if (!recognition) {
      shouldSendAfterVoice = false;
      setVoiceState('idle', 'Prête à t’écouter');
      const mic = document.getElementById('quickMic');
      const stop = document.getElementById('quickStop');
      if (mic) { mic.disabled = false; mic.setAttribute('aria-pressed', 'false'); }
      if (stop) stop.disabled = true;
      return;
    }
    shouldSendAfterVoice = sendTranscript;
    const stop = document.getElementById('quickStop');
    if (stop) stop.disabled = true;
    setVoiceState('thinking', 'Finalisation de ton message…');
    try { recognition.stop(); }
    catch {
      recognition = null;
      shouldSendAfterVoice = false;
      setVoiceState('idle', 'Micro arrêté');
    }
  }

  async function sendQuickMessage(rawText) {
    const prompt = String(rawText || '').trim();
    if (!prompt || quickSending) return;
    if (!user) {
      const input = document.getElementById('quickInput');
      if (input) input.value = prompt;
      showView('settings');
      toast('Connecte-toi pour recevoir des réponses des IA. Tes brouillons restent sur cet appareil.');
      return;
    }
    playQuickSendTone();
    const requestVersion = privateSessionVersion;
    quickSending = true;
    const send = document.getElementById('quickSend');
    if (send) send.disabled = true;
    setVoiceState('thinking', 'Elunea prépare ta réponse…');
    const input = document.getElementById('quickInput');
    if (input) { input.value = ''; input.style.height = 'auto'; }
    quickSessionMessages.push({role:'user',content:prompt});
    renderQuickHistory();
    try {
      const simpleMode = window.eluneaGuidedMode?.isSimple?.() === true;
      const preferredMode = readQuickPreference(QUICK_PREFS.chatMode, 'chat');
      const useCollective = simpleMode || preferredMode === 'analysis';
      const history = window.EluneaV74Chat?.buildHistory?.(quickSessionMessages) || quickSessionMessages.slice(-24).map(message => ({role:message.role,content:message.content||''}));
      const result = await gateway({
        action: useCollective ? 'analysis' : 'chat',
        providerPreference: 'auto',
        freeOnly: useCollective,
        system: 'Tu es Elunea, une interlocutrice attentive, naturelle, précise et honnête. Réponds en français comme dans une conversation orale réelle : ton chaleureux et calme, phrases fluides, rythme légèrement varié, pauses naturelles avec la ponctuation. Évite les titres, le Markdown, les emojis, les longues listes, les parenthèses et les URL brutes lorsque la réponse est destinée à être écoutée. Garde une émotion mesurée, naturelle et sans emphase artificielle. ' + quickResponseInstruction(),
        messages: history,
        taskType: 'chat'
      });
      if (requestVersion !== privateSessionVersion) return;
      const successfulModels = (result.outputs || []).filter(output => String(output.text || '').trim());
      const usableSynthesis = result.synthesis && !/synthèse automatique indisponible/i.test(result.synthesis) ? result.synthesis : '';
      const reply = useCollective
        ? (usableSynthesis || successfulModels.map(output => output.text).join('\n\n') || String(result.text || '').trim())
        : String(result.text || '').trim();
      if (!reply) throw new Error('Aucune IA n’a renvoyé de réponse exploitable. Vérifie les IA disponibles ou réessaie plus tard.');
      if (useCollective) {
        const contributors = Number(result.modelsConsulted) || successfulModels.length;
        setVoiceState('thinking', contributors ? 'Synthèse de ' + contributors + ' IA…' : 'Synthèse collective…');
      }
      quickSessionMessages.push({role:'assistant',content:reply});
      lastQuickReply = reply;
      renderQuickHistory();
      const transcript = document.getElementById('quickTranscript');
      if (transcript) transcript.textContent = reply;
      if (document.getElementById('quickVoiceReply')?.checked) await speakQuickReply(reply, requestVersion);
      else setVoiceState('idle', 'Réponse prête · conversation privée');
    } catch (error) {
      if (requestVersion !== privateSessionVersion) return;
      const message = 'La demande n’a pas pu être terminée. ' + (error?.message || 'Erreur inconnue.');
      quickSessionMessages.push({role:'assistant',content:message});
      renderQuickHistory();
      setVoiceState('idle', 'La réponse n’a pas abouti');
      toast('Chat rapide : ' + (error?.message || 'Erreur inconnue.'));
    } finally {
      quickSending = false;
      if (send) send.disabled = false;
      // Keep this transcript volatile; persistent chat storage is handled by the separate Chat screen.
    }
  }

  async function speakQuickReply(text, sessionVersion = privateSessionVersion) {
    const rawSpoken = String(text || '')
      .replace(/[\x60]{3}[\s\S]*?[\x60]{3}/g, ' bloc de code omis ')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '')
      .replace(/[\x60]/g, '')
      .replace(/[>*_#]/g, '')
      .replace(/\s+([,;:!?])/g, '$1')
      .replace(/\n{3,}/g, '\n\n').trim();
    const mode = document.getElementById('quickResponseLength')?.value || readQuickPreference(QUICK_PREFS.length, 'short');
    const spokenLimit = mode === 'short' ? 1100 : mode === 'normal' ? 2200 : 3200;
    const spoken = rawSpoken.length > spokenLimit
      ? rawSpoken.slice(0, spokenLimit).replace(/\s+\S*$/, '') + '…'
      : rawSpoken;
    const voiceType = document.getElementById('quickVoiceType')?.value || readQuickPreference(QUICK_PREFS.voiceType, 'browser');

    if (quickAudio) {
      quickAudio.onended = null; quickAudio.onerror = null; quickAudio.onplay = null;
      quickAudio.pause(); quickAudio.src = ''; quickAudio = null;
    }
    if (quickAudioUrl) { URL.revokeObjectURL(quickAudioUrl); quickAudioUrl = null; }

    const playRemoteAudio = async (result, label) => {
      if (sessionVersion !== privateSessionVersion) return;
      if (!result?.audioBase64) throw new Error('Le fournisseur vocal n’a pas retourné de fichier audio.');
      const bytes = Uint8Array.from(atob(result.audioBase64), char => char.charCodeAt(0));
      quickAudioUrl = URL.createObjectURL(new Blob([bytes], {type: result.contentType || 'audio/mpeg'}));
      quickAudio = new Audio(quickAudioUrl);
      quickAudio.preload = 'auto';
      quickAudio.onplay = () => setVoiceState('speaking', 'Elunea te répond avec la voix IA ' + label);
      quickAudio.onended = () => {
        if (sessionVersion === privateSessionVersion) setVoiceState('idle', 'Réponse terminée · conversation privée');
        const stop = document.getElementById('quickVoiceStop');
        if (stop) stop.disabled = true;
      };
      quickAudio.onerror = () => setVoiceState('idle', 'Lecture audio interrompue');
      const stop = document.getElementById('quickVoiceStop');
      if (stop) stop.disabled = false;
      await quickAudio.play();
    };

    if (voiceType === 'cartesia' && window.eluneaCartesiaTtsReady && typeof gateway === 'function') {
      try {
        setVoiceState('thinking', 'Cartesia prépare une voix française naturelle…');
        const character = document.getElementById('quickVoiceCharacter')?.value || 'ines';
        const result = await gateway({action: 'voice_tts', text: spoken, voice: character});
        await playRemoteAudio(result, 'Cartesia');
        return;
      } catch (error) {
        if (sessionVersion !== privateSessionVersion) return;
        console.warn('Voix Cartesia indisponible, retour à la voix de l’appareil :', error);
        if (quickAudio) { quickAudio.pause(); quickAudio.src = ''; quickAudio = null; }
        if (quickAudioUrl) { URL.revokeObjectURL(quickAudioUrl); quickAudioUrl = null; }
      }
    }

    if (voiceType === 'elevenlabs' && window.eluneaElevenLabsTtsReady && typeof gateway === 'function') {
      try {
        setVoiceState('thinking', 'ElevenLabs prépare une voix IA naturelle…');
        const result = await gateway({action: 'elevenlabs_tts', text: spoken, confirmCost: true});
        await playRemoteAudio(result, 'ElevenLabs');
        return;
      } catch (error) {
        if (sessionVersion !== privateSessionVersion) return;
        console.warn('Voix ElevenLabs indisponible, retour à la voix de l’appareil :', error);
        if (quickAudio) { quickAudio.pause(); quickAudio.src = ''; quickAudio = null; }
        if (quickAudioUrl) { URL.revokeObjectURL(quickAudioUrl); quickAudioUrl = null; }
      }
    }

    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setVoiceState('idle', 'Voix indisponible sur ce navigateur');
      return;
    }
    window.speechSynthesis.cancel();
    if (sessionVersion !== privateSessionVersion) return;

    if (!window.speechSynthesis.getVoices().length && 'onvoiceschanged' in window.speechSynthesis) {
      await new Promise(resolve => {
        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          clearTimeout(timeout);
          window.speechSynthesis.removeEventListener('voiceschanged', done);
          resolve();
        };
        const timeout = setTimeout(done, 900);
        window.speechSynthesis.addEventListener('voiceschanged', done, {once:true});
      });
    }
    if (sessionVersion !== privateSessionVersion) return;

    const voice = selectedFrenchVoice();
    const rateInput = document.getElementById('quickVoiceRate');
    const rate = Math.min(1.15, Math.max(0.85, Number(rateInput?.value || readQuickPreference(QUICK_PREFS.voiceRate, '0.97')) || 0.97));
    const chunks = splitSpeechText(spoken);
    let chunkIndex = 0;
    const stop = document.getElementById('quickVoiceStop');
    if (stop) stop.disabled = false;

    const speakNext = () => {
      if (sessionVersion !== privateSessionVersion) return;
      if (chunkIndex >= chunks.length) {
        if (stop) stop.disabled = true;
        setVoiceState('idle', 'Réponse terminée · conversation privée');
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex++]);
      utterance.lang = voice?.lang || 'fr-FR';
      if (voice) utterance.voice = voice;
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.volume = 1;
      utterance.onstart = () => setVoiceState('speaking', 'Elunea te répond à voix haute');
      utterance.onend = speakNext;
      utterance.onerror = event => {
        if (sessionVersion !== privateSessionVersion) return;
        if (event.error === 'canceled' || event.error === 'interrupted') return;
        if (stop) stop.disabled = true;
        setVoiceState('idle', 'Lecture vocale interrompue');
      };
      window.speechSynthesis.speak(utterance);
    };
    speakNext();
  }

  function startQuickVoice() {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (quickSending) return;
    if (!SpeechRecognitionAPI) {
      setVoiceState('idle', 'Dictée non disponible · utilisez le clavier');
      toast('La dictée vocale n’est pas prise en charge par ce navigateur. Essayez Chrome ou Safari à jour.');
      return;
    }
    if (!window.isSecureContext) {
      toast('Le micro nécessite une connexion HTTPS.');
      return;
    }
    if (recognition) stopQuickVoice(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    quickFinalText = '';
    shouldSendAfterVoice = true;
    showTranscript('');
    const transcript = document.getElementById('quickTranscript');
    if (transcript) transcript.textContent = 'Je t’écoute… ton texte apparaîtra ici.';
    try {
      recognition = new SpeechRecognitionAPI();
      recognition.lang = 'fr-FR';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onresult = event => {
        const finalParts = [];
        const interimParts = [];
        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          const value = result[0]?.transcript || '';
          if (result.isFinal) finalParts.push(value);
          else interimParts.push(value);
        }
        quickFinalText = finalParts.join(' ').trim();
        const combined = [quickFinalText, interimParts.join(' ').trim()].filter(Boolean).join(' ');
        showTranscript(combined);
      };
      recognition.onerror = event => {
        shouldSendAfterVoice = false;
        const message = event.error === 'not-allowed' ? 'Autorisation micro refusée'
          : event.error === 'no-speech' ? 'Aucune voix détectée'
          : 'Reconnaissance vocale interrompue';
        setVoiceState('idle', message);
        if (event.error !== 'no-speech') toast(message + '. Vérifie les autorisations du navigateur.');
      };
      recognition.onend = () => {
        const finalText = quickFinalText.trim();
        recognition = null;
        const mic = document.getElementById('quickMic');
        const stop = document.getElementById('quickStop');
        if (mic) { mic.disabled = false; mic.setAttribute('aria-pressed', 'false'); }
        if (stop) stop.disabled = true;
        const submit = shouldSendAfterVoice && finalText.length > 0;
        shouldSendAfterVoice = false;
        if (submit) {
          showTranscript(finalText);
          sendQuickMessage(finalText);
        } else {
          if (!finalText) {
            const target = document.getElementById('quickTranscript');
            if (target) target.textContent = 'Je n’ai rien entendu. Tu peux réessayer ou écrire ton message.';
          }
          setVoiceState('idle', finalText ? 'Message vocal prêt' : 'Prête à t’écouter');
        }
      };
      recognition.start();
      const mic = document.getElementById('quickMic');
      const stop = document.getElementById('quickStop');
      if (mic) { mic.disabled = false; mic.setAttribute('aria-pressed', 'true'); }
      if (stop) stop.disabled = false;
      setVoiceState('listening', 'Je t’écoute · parle naturellement');
    } catch (error) {
      recognition = null;
      shouldSendAfterVoice = false;
      setVoiceState('idle', 'Micro indisponible');
      toast('Impossible de démarrer la dictée : ' + (error?.message || 'vérifie les autorisations.'));
    }
  }

  const originalShowView = showView;
  showView = function(name) {
    if (name !== 'parler') {
      if (recognition) stopQuickVoice(false);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    }
    originalShowView(name);
    if (name === 'parler') {
      document.getElementById('pageTitle').textContent = 'Parler avec Elunea';
      renderQuickHistory();
      const input = document.getElementById('quickInput');
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 40);
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const mic = document.getElementById('quickMic');
    const stop = document.getElementById('quickStop');
    const send = document.getElementById('quickSend');
    const input = document.getElementById('quickInput');
    const replay = document.getElementById('quickReplay');
    const voiceStop = document.getElementById('quickVoiceStop');
    const clearSession = document.getElementById('quickClearSession');
    if (mic) {
      // Appui maintenu = écoute ; relâchement = envoi immédiat de la transcription.
      let micPressActive = false;
      const beginPress = event => {
        if (event.type === 'pointerdown' && event.button !== 0) return;
        if (micPressActive) return;
        micPressActive = true;
        event.preventDefault();
        if (event.type === 'pointerdown') {
          try { mic.setPointerCapture(event.pointerId); } catch { /* capture non disponible */ }
        }
        startQuickVoice();
      };
      const endPress = event => {
        if (!micPressActive) return;
        micPressActive = false;
        event.preventDefault();
        stopQuickVoice(true);
      };
      mic.addEventListener('pointerdown', beginPress);
      mic.addEventListener('pointerup', endPress);
      mic.addEventListener('pointercancel', endPress);
      mic.addEventListener('lostpointercapture', event => {
        if (micPressActive) endPress(event);
      });
      mic.addEventListener('keydown', event => {
        if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) beginPress(event);
      });
      mic.addEventListener('keyup', event => {
        if (event.code === 'Space' || event.code === 'Enter') endPress(event);
      });
      mic.addEventListener('contextmenu', event => event.preventDefault());
    }
    if (stop) stop.addEventListener('click', () => stopQuickVoice(true));
    if (send) send.addEventListener('click', () => sendQuickMessage(input?.value || ''));
    if (input) {
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          sendQuickMessage(input.value);
        }
      });
      input.addEventListener('input', () => {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 130) + 'px';
      });
    }
    document.querySelectorAll('[data-quick-prompt]').forEach(button => button.addEventListener('click', () => {
      if (input) { input.value = button.dataset.quickPrompt || ''; input.focus(); }
    }));
    const overlay = document.getElementById('sidebarOverlay');
    if (overlay) overlay.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
    const newChat = document.getElementById('newChatBtn');
    if (newChat) newChat.addEventListener('click', () => setTimeout(renderQuickHistory, 0));
    const list = document.getElementById('chatList');
    if (list) list.addEventListener('click', () => setTimeout(renderQuickHistory, 0));
    const fullChat = document.querySelector('.quick-full-chat');
    if (fullChat) fullChat.addEventListener('click', () => showView('chat'));
    if (replay) replay.addEventListener('click', () => speakQuickReply(lastQuickReply));
    if (voiceStop) voiceStop.addEventListener('click', stopQuickSpeech);
    if (clearSession) clearSession.addEventListener('click', () => { clearPrivateSession(); setVoiceState('idle','Conversation effacée de cet appareil.'); });
    configureQuickPreferences();
    renderQuickHistory();
  });

  function clearPrivateSession() {
    if (recognition) {
      const activeRecognition = recognition;
      recognition = null;
      try { activeRecognition.abort(); } catch { try { activeRecognition.stop(); } catch { /* Micro déjà arrêté. */ } }
    }
    privateSessionVersion += 1;
    quickSessionMessages.length = 0;
    quickFinalText = '';
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    lastQuickReply = '';
    shouldSendAfterVoice = false;
    quickSending = false;
    if (quickAudio) { quickAudio.pause(); quickAudio.src=''; quickAudio=null; }
    if (quickAudioUrl) { URL.revokeObjectURL(quickAudioUrl); quickAudioUrl=null; }
    const root=document.getElementById('quickMessages'); if(root){root.replaceChildren();root.hidden=true;}
    const transcript=document.getElementById('quickTranscript'); if(transcript)transcript.textContent='';
    const input=document.getElementById('quickInput'); if(input){input.value='';input.style.height='auto';}
    const replay=document.getElementById('quickReplay'); if(replay)replay.disabled=true;
    setVoiceState('idle','Conversation privée effacée automatiquement.');
  }
  // Parler is an in-memory session only. Locking the phone/backgrounding the page clears it.
  window.eluneaClearPrivateSession = clearPrivateSession;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') clearPrivateSession();
  });
  window.addEventListener('freeze', clearPrivateSession);
  window.addEventListener('pagehide', clearPrivateSession);
  window.addEventListener('beforeunload', clearPrivateSession);

})();
