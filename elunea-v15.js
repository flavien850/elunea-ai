'use strict';

/* Elunea V15 — chat rapide vocal, réutilise la passerelle Elunea existante. */
(() => {
  let recognition = null;
  let shouldSendAfterVoice = false;
  let quickSending = false;
  let quickFinalText = '';
  let lastQuickReply = '';

  const QUICK_PREFS = {
    length: 'elunea.quick.response-length',
    voice: 'elunea.quick.voice-reply',
    sound: 'elunea.quick.send-sound',
    provider: 'elunea.settings.default-provider',
    chatMode: 'elunea.settings.default-chat-mode'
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
    if (sound) sound.checked = soundEnabled;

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
    if (!root || typeof currentChat !== 'function') return;
    const messages = (currentChat()?.messages || []).filter(item => item.role === 'user' || item.role === 'assistant').slice(-14);
    lastQuickReply = [...messages].reverse().find(item => item.role === 'assistant')?.content || '';
    const replayButton = document.getElementById('quickReplay');
    if (replayButton) replayButton.disabled = !lastQuickReply;
    root.replaceChildren();
    if (!messages.length) {
      const empty = document.createElement('div');
      empty.className = 'quick-empty';
      empty.innerHTML = '<span>✧</span><b>Votre espace est prêt.</b><small>Votre échange apparaîtra ici et restera accessible dans le Chat intelligent.</small>';
      root.appendChild(empty);
      return;
    }
    for (const message of messages) {
      const line = document.createElement('article');
      line.className = 'quick-line ' + (message.role === 'user' ? 'user' : 'assistant');
      const label = document.createElement('span');
      label.className = 'quick-line-label';
      label.textContent = message.role === 'user' ? 'Vous' : (message.agentName || message.providerLabel || 'Elunea');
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
    if (target) target.textContent = text || 'Je vous écoute…';
    if (input) {
      input.value = text || '';
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 130) + 'px';
    }
  }

  function stopQuickVoice(sendTranscript = true) {
    if (!recognition) {
      shouldSendAfterVoice = false;
      setVoiceState('idle', 'Prête à vous écouter');
      const mic = document.getElementById('quickMic');
      const stop = document.getElementById('quickStop');
      if (mic) { mic.disabled = false; mic.setAttribute('aria-pressed', 'false'); }
      if (stop) stop.disabled = true;
      return;
    }
    shouldSendAfterVoice = sendTranscript;
    const stop = document.getElementById('quickStop');
    if (stop) stop.disabled = true;
    setVoiceState('thinking', 'Finalisation de votre message…');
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
      toast('Connectez-vous avant d’utiliser les IA.');
      return;
    }
    playQuickSendTone();
    quickSending = true;
    const started = Date.now();
    const send = document.getElementById('quickSend');
    if (send) send.disabled = true;
    setVoiceState('thinking', 'Elunea prépare votre réponse…');
    const input = document.getElementById('quickInput');
    if (input) { input.value = ''; input.style.height = 'auto'; }
    try {
      addMessage('user', prompt);
      renderQuickHistory();
      const history = currentChat().messages
        .filter(message => message.role === 'user' || message.role === 'assistant')
        .slice(-24)
        .map(message => ({ role: message.role, content: message.content || '' }));
      const result = await gateway({
        action: 'chat',
        providerPreference: 'auto',
        system: 'Tu es Elunea, un assistant utile, naturel, précis et honnête. Réponds en français dans un style clair, vivant et facile à écouter à voix haute. Évite les tableaux et les formulations inutilement longues. ' + quickResponseInstruction(),
        messages: history,
        taskType: 'chat'
      });
      const reply = result.text || 'Aucune réponse retournée.';
      addMessage('assistant', reply, { provider: result.provider, model: result.model, providerLabel: result.providerLabel });
      lastQuickReply = reply;
      const replayButton = document.getElementById('quickReplay');
      if (replayButton) replayButton.disabled = false;
      renderQuickHistory();
      const transcript = document.getElementById('quickTranscript');
      if (transcript) transcript.textContent = reply;
      addTask('Conversation · chat rapide', 'Temps : ' + Math.round((Date.now() - started) / 1000) + ' s · mode vocal / texte', 'Réussie');
      if (document.getElementById('quickVoiceReply')?.checked) speakQuickReply(reply);
      else setVoiceState('idle', 'Réponse prête · à vous de jouer');
    } catch (error) {
      addMessage('assistant', 'La demande n’a pas pu être terminée.\\n\\n' + (error?.message || 'Erreur inconnue.'), { agentName: 'Elunea · indisponibilité' });
      addTask('Échec · chat rapide', error?.message || 'Erreur inconnue.', 'En attente / échec');
      renderQuickHistory();
      setVoiceState('idle', 'La réponse n’a pas abouti');
      toast('Chat rapide : ' + (error?.message || 'Erreur inconnue.'));
    } finally {
      quickSending = false;
      if (send) send.disabled = false;
      saveLocal();
      saveCurrentChatToCloud().catch(error => {
      console.warn('Chat rapide sync:', error);
      setVoiceState('idle', 'Réponse locale · synchronisation cloud indisponible');
      toast('Réponse conservée sur cet appareil, mais synchronisation cloud impossible.');
    });
    }
  }

  function speakQuickReply(text) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setVoiceState('idle', 'Voix de lecture indisponible sur ce navigateur');
      return;
    }
    window.speechSynthesis.cancel();
    const mode = document.getElementById('quickResponseLength')?.value || readQuickPreference(QUICK_PREFS.length, 'short');
    const spokenLimit = mode === 'short' ? 1100 : mode === 'normal' ? 2200 : 3200;
    const rawSpoken = String(text || '');
    const spoken = rawSpoken.length > spokenLimit ? rawSpoken.slice(0, spokenLimit).replace(/\s+\S*$/, '') + '…' : rawSpoken;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = 'fr-FR';
    utterance.rate = 1;
    utterance.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices();
    const frenchVoice = voices.find(voice => /^fr(-|_)/i.test(voice.lang) && /français|french|google|thomas|audrey|hortense|marie/i.test(voice.name))
      || voices.find(voice => /^fr(-|_)/i.test(voice.lang));
    if (frenchVoice) utterance.voice = frenchVoice;
    utterance.onstart = () => setVoiceState('speaking', 'Elunea vous répond à voix haute');
    utterance.onend = () => setVoiceState('idle', 'Réponse terminée · je suis là');
    utterance.onerror = () => setVoiceState('idle', 'Lecture vocale interrompue');
    window.speechSynthesis.speak(utterance);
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
    if (transcript) transcript.textContent = 'Je vous écoute… votre texte apparaîtra ici.';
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
        if (event.error !== 'no-speech') toast(message + '. Vérifiez les autorisations du navigateur.');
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
            if (target) target.textContent = 'Je n’ai rien entendu. Vous pouvez réessayer ou écrire votre message.';
          }
          setVoiceState('idle', finalText ? 'Message vocal prêt' : 'Prête à vous écouter');
        }
      };
      recognition.start();
      const mic = document.getElementById('quickMic');
      const stop = document.getElementById('quickStop');
      if (mic) { mic.disabled = false; mic.setAttribute('aria-pressed', 'true'); }
      if (stop) stop.disabled = false;
      setVoiceState('listening', 'Je vous écoute · parlez naturellement');
    } catch (error) {
      recognition = null;
      shouldSendAfterVoice = false;
      setVoiceState('idle', 'Micro indisponible');
      toast('Impossible de démarrer la dictée : ' + (error?.message || 'vérifiez les autorisations.'));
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
    configureQuickPreferences();
    renderQuickHistory();
  });

  window.addEventListener('pagehide', () => {
    if (recognition) stopQuickVoice(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });
})();
