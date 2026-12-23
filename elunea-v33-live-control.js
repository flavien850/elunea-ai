/* Elunea V33 — direct AI command execution over the already-installed Elunea firmware.
 * A sketch is uploaded once from Arduino IDE. Subsequent validated actions use Web Serial/BLE,
 * never invoke a compiler or flash the board, and remain behind a clear user confirmation.
 */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const ROOT_ID = 'v27ArduinoActions';
  const PANEL_ID = 'v33LiveControlPanel';
  const MAX_ACTIONS = 12;
  let running = false;
  let stopRequested = false;
  let lastReply = '';
  let observer = null;

  function getCapabilities() {
    try { return window.eluneaHardware?.getCapabilities?.() || null; }
    catch (_) { return null; }
  }

  function isReady() {
    const caps = getCapabilities();
    return !!(
      window.eluneaHardware?.isConnected?.() &&
      caps?.protocol === 'ELUNEA/2' &&
      Array.isArray(caps.digitalPins) &&
      Array.isArray(caps.pwmPins) &&
      Array.isArray(caps.analogPins) &&
      Array.isArray(caps.commands)
    );
  }

  function getPlan() {
    try {
      return typeof window.eluneaGetRobotPlan === 'function'
        ? window.eluneaGetRobotPlan()
        : null;
    } catch (_) {
      return null;
    }
  }

  function commandReason(command) {
    try {
      if (typeof window.eluneaV28Arduino?.commandReason !== 'function') {
        return 'Le validateur matériel Elunea n’est pas disponible.';
      }
      return window.eluneaV28Arduino.commandReason(command);
    } catch (error) {
      return error?.message || 'Validation de la commande impossible.';
    }
  }

  function commandLine(command) {
    if (!command || typeof command !== 'object') throw new Error('Commande absente.');
    switch (command.type) {
      case 'stop': return 'STOP';
      case 'pin_write':
        if (!Number.isInteger(command.pin) || ![0, 1].includes(command.value)) throw new Error('Commande PIN invalide.');
        return 'PIN:' + command.pin + ':' + command.value;
      case 'pwm_write':
        if (!Number.isInteger(command.pin) || !Number.isInteger(command.value)) throw new Error('Commande PWM invalide.');
        return 'PWM:' + command.pin + ':' + command.value;
      case 'servo_write':
        if (!Number.isInteger(command.pin) || !Number.isInteger(command.angle)) throw new Error('Commande servo invalide.');
        return 'SERVO:' + command.pin + ':' + command.angle;
      case 'motor':
        if (![command.pwmPin, command.dirPin, command.speed].every(Number.isInteger)) throw new Error('Commande moteur invalide.');
        return 'MOTOR:' + command.pwmPin + ':' + command.dirPin + ':' + command.speed;
      case 'stepper':
        if (![command.stepPin, command.dirPin, command.steps, command.direction, command.delayUs].every(Number.isInteger)) throw new Error('Commande STEP/DIR invalide.');
        return 'STEPPER:' + command.stepPin + ':' + command.dirPin + ':' + command.steps + ':' + command.direction + ':' + command.delayUs;
      case 'digital_read':
        if (!Number.isInteger(command.pin)) throw new Error('Lecture numérique invalide.');
        return 'READ:' + command.pin;
      case 'analog_read':
        if (command.channel !== undefined) return 'ADC:A' + Number(command.channel);
        if (command.pin !== undefined) return 'ADC:' + command.pin;
        throw new Error('Lecture analogique sans canal.');
      default:
        throw new Error('Type de commande non autorisé : ' + String(command.type));
    }
  }

  function getPlanActions() {
    const actions = getPlan()?.actions;
    return Array.isArray(actions) ? actions.slice(0, MAX_ACTIONS) : [];
  }

  function getRunnableActions() {
    return getPlanActions().map(action => ({
      action,
      command: action?.command,
      reason: commandReason(action?.command)
    })).filter(item =>
      item.command &&
      item.command.type !== 'stop' &&
      !item.reason
    );
  }

  function lineDescription(item) {
    const target = String(item.action?.target || item.action?.type || 'Action').slice(0, 60);
    return target + ' — ' + commandLine(item.command);
  }

  function outputWarnings(items) {
    const warnings = [];
    if (items.some(item => item.command.type === 'motor')) {
      warnings.push('Moteur DC : vitesse firmware limitée à ±30 %, arrêt automatique après 2,5 s. Driver externe, alimentation séparée, masse commune et arrêt d’urgence matériel obligatoires.');
    }
    if (items.some(item => item.command.type === 'stepper')) {
      warnings.push('Moteur pas à pas : driver STEP/DIR dédié, alimentation dimensionnée, zone dégagée ; séquence limitée à 400 pas.');
    }
    if (items.some(item => item.command.type === 'servo_write')) {
      warnings.push('Servo : alimentation adaptée et masse commune.');
    }
    return warnings;
  }

  function setStatus(message, tone = 'info') {
    const node = $('v33LiveStatus');
    if (node) {
      if (node.textContent !== message) node.textContent = message;
      node.dataset.tone = tone;
    }
    const legacy = $('v27ArduinoStatus');
    if (legacy && tone !== 'info') {
      legacy.textContent = message;
      legacy.dataset.tone = tone;
    }
  }

  function ensurePanel() {
    const root = $(ROOT_ID);
    if (!root) return null;
    let panel = $(PANEL_ID);
    if (panel && panel.parentElement !== root) panel = null;
    if (panel) return panel;

    panel = document.createElement('section');
    panel.id = PANEL_ID;
    panel.className = 'v27-command-item v33-live-control';
    panel.innerHTML = [
      '<div class="v33-live-copy">',
      '<b>Commande IA en temps réel · sans re-téléversement</b>',
      '<p class="tiny-note">Après le premier téléversement du firmware universel Elunea depuis Arduino IDE, les actions validées sont envoyées directement sur USB/BLE. Pas de compilation ni de flash entre les commandes.</p>',
      '<p id="v33LiveStatus" class="tiny-note" role="status">Connecte la carte en USB ou Bluetooth LE pour activer le contrôle direct.</p>',
      '<p id="v33LiveReply" class="tiny-note" aria-live="polite">Aucune réponse récente de la carte.</p>',
      '</div>',
      '<div class="v33-live-actions button-row">',
      '<button type="button" class="btn primary" id="v33RunPlan" disabled>Exécuter les actions IA validées</button>',
      '<button type="button" class="btn danger" id="v33StopPlan" disabled>■ STOP / annuler la séquence</button>',
      '</div>'
    ].join('');
    root.prepend(panel);
    $('v33RunPlan')?.addEventListener('click', runPlan);
    $('v33StopPlan')?.addEventListener('click', stopPlan);
    return panel;
  }

  function render() {
    const panel = ensurePanel();
    if (!panel) return;
    const run = $('v33RunPlan');
    const stop = $('v33StopPlan');
    const caps = getCapabilities();
    const ready = isReady();
    const allActions = getPlanActions();
    const runnable = getRunnableActions();
    const blockedCount = allActions.filter(item => item?.command && item.command.type !== 'stop' && commandReason(item.command)).length;

    if (!ready) {
      const connected = !!window.eluneaHardware?.isConnected?.();
      setStatus(
        connected
          ? 'Carte connectée, mais capacités ELUNEA/2 incomplètes. Téléverse une seule fois le firmware universel Elunea avec Arduino IDE, puis reconnecte.'
          : 'Aucune carte connectée. Connecte-la en USB ou Bluetooth LE. Le firmware Elunea doit avoir été téléversé une première fois.',
        'warning'
      );
    } else {
      const digital = caps.digitalPins.length;
      const pwm = caps.pwmPins.length;
      const analog = caps.analogPins.length;
      setStatus(
        'Prêt · ' + (caps.board || 'Carte Elunea') + ' · ' + digital + ' broches numériques · ' + pwm + ' PWM · ' + analog + ' analogiques. Les commandes partent en direct, sans reflash.',
        'success'
      );
    }

    const enabled = ready && runnable.length > 0 && !running;
    if (run) {
      run.disabled = !enabled;
      const suffix = blockedCount ? ' · ' + blockedCount + ' bloquée(s)' : '';
      const label = running ? 'Séquence en cours…' :
        runnable.length ? 'Exécuter ' + runnable.length + ' action(s) IA en direct' + suffix :
        'Exécuter les actions IA validées';
      if (run.textContent !== label) run.textContent = label;
    }
    if (stop) {
      stop.disabled = !ready;
      const label = running ? '■ STOP / arrêter maintenant' : '■ STOP immédiat';
      if (stop.textContent !== label) stop.textContent = label;
    }
  }

  async function runPlan() {
    if (running) return;
    if (!isReady()) {
      setStatus('Connexion ou firmware ELUNEA/2 manquant.', 'error');
      render();
      return;
    }
    const actions = getRunnableActions();
    if (!actions.length) {
      setStatus('Aucune action IA ne passe la vérification des capacités réelles de cette carte.', 'warning');
      return;
    }
    const caps = getCapabilities();
    const lines = actions.map(lineDescription);
    const warnings = outputWarnings(actions);
    const prompt = [
      'Elunea va envoyer ' + actions.length + ' commande(s) à ' + (caps?.board || 'la carte connectée') + '.',
      '',
      ...lines,
      '',
      'Les commandes bloquées par le validateur sont exclues. Aucune compilation et aucun téléversement ne seront effectués.',
      ...warnings,
      '',
      'Confirmer l’envoi de cette séquence ?'
    ].join('\n');
    if (!window.confirm(prompt)) return;

    running = true;
    stopRequested = false;
    render();
    let sent = 0;
    try {
      for (const item of actions) {
        if (stopRequested) break;
        const reason = commandReason(item.command);
        if (reason) throw new Error('Séquence interrompue : ' + reason);
        await window.eluneaHardware.write(commandLine(item.command));
        sent++;
        setStatus('Commande ' + sent + '/' + actions.length + ' envoyée en direct : ' + lineDescription(item), 'success');
        await new Promise(resolve => window.setTimeout(resolve, 90));
      }
      if (stopRequested) {
        setStatus('Séquence interrompue. STOP envoyé à la carte.', 'warning');
      } else {
        setStatus(sent + ' commande(s) envoyée(s) en direct. Les réponses et lectures apparaissent dans la console série.', 'success');
      }
    } catch (error) {
      try { await window.eluneaHardware.stop(); } catch (_) {}
      setStatus((error?.message || 'Erreur pendant la séquence.') + ' STOP demandé par sécurité.', 'error');
    } finally {
      running = false;
      stopRequested = false;
      render();
    }
  }

  async function stopPlan() {
    stopRequested = true;
    try {
      if (!window.eluneaHardware?.isConnected?.()) throw new Error('Aucune carte connectée.');
      await window.eluneaHardware.stop();
      setStatus('STOP envoyé. La séquence en cours est annulée ; vérifie aussi l’arrêt d’urgence matériel.', 'warning');
    } catch (error) {
      setStatus(error?.message || 'Impossible d’envoyer STOP.', 'error');
    }
    render();
  }

  function handleResponse(event) {
    const packet = event?.detail;
    if (!packet || typeof packet !== 'object') return;
    let message = '';
    if (packet.type === 'sensor') {
      message = (packet.mode === 'analog' ? 'Analogique' : 'Numérique') +
        ' · broche ' + packet.pin + ' · valeur ' + packet.value;
    } else if (packet.type === 'error' || packet.ok === false) {
      message = 'Carte : ' + String(packet.detail || 'commande refusée');
    } else if (packet.type) {
      message = 'Carte : ' + String(packet.type) + (packet.detail ? ' · ' + String(packet.detail) : ' · OK');
    }
    if (!message) return;
    lastReply = message;
    const node = $('v33LiveReply');
    if (node) node.textContent = 'Dernière réponse : ' + message;
    window.dispatchEvent(new CustomEvent('elunea:live-telemetry', {detail:packet}));
  }

  function init() {
    const root = $(ROOT_ID);
    if (!root) return;
    ensurePanel();
    render();
    if (observer) observer.disconnect();
    observer = new MutationObserver(() => {
      if (!$(PANEL_ID) || !$(PANEL_ID).isConnected) ensurePanel();
      render();
    });
    observer.observe(root, {childList:true, subtree:true});
    window.addEventListener('elunea:device-capabilities', render);
    window.addEventListener('elunea:device-status', render);
    window.addEventListener('elunea:device-response', handleResponse);
    window.addEventListener('elunea:device-response', render);
    window.addEventListener('elunea:live-telemetry', render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, {once:true});
  } else {
    init();
  }

  window.eluneaLiveControl = {
    refresh: render,
    execute: runPlan,
    stop: stopPlan,
    get ready() { return isReady(); }
  };
})();