'use strict';

/* Elunea V25 — intégration du pont Arduino CLI local.
 * Le jeton reste uniquement en mémoire et n'est jamais conservé dans le navigateur.
 */
(() => {
  const BRIDGE = 'http://127.0.0.1:8765';
  let token = '';
  let lastBoards = [];
  let lastPorts = [];

  const byId = id => document.getElementById(id);
  const setStatus = (message, tone = 'info') => {
    const node = byId('v25BridgeStatus');
    if (!node) return;
    node.textContent = message;
    node.dataset.tone = tone;
  };

  async function bridgeRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (token) headers.set('Authorization', 'Bearer ' + token);
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const response = await fetch(BRIDGE + path, {
      ...options,
      headers,
      mode: 'cors',
      cache: 'no-store',
      credentials: 'omit'
    });
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error('Réponse invalide du pont local (HTTP ' + response.status + ').'); }
    if (!response.ok) {
      const detail = [payload.error, payload.output].filter(Boolean).join('\n');
      throw new Error(detail || ('Pont local : HTTP ' + response.status));
    }
    return payload;
  }

  function collectFqbns(value, out = new Set()) {
    if (!value) return out;
    if (Array.isArray(value)) {
      value.forEach(item => collectFqbns(item, out));
      return out;
    }
    if (typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (key.toLowerCase() === 'fqbn' && typeof item === 'string' &&
            /^[A-Za-z0-9._+-]+:[A-Za-z0-9._+-]+:[A-Za-z0-9._:+-]+(?:=[A-Za-z0-9._,+-]+)*$/.test(item)) {
          out.add(item);
        } else {
          collectFqbns(item, out);
        }
      }
    }
    return out;
  }

  function normalizePorts(value) {
    const list = Array.isArray(value) ? value :
      (Array.isArray(value?.detected_ports) ? value.detected_ports :
       (Array.isArray(value?.ports) ? value.ports : []));
    return list.map(item => {
      const port = item?.port || item;
      const address = port?.address || item?.address || item?.port?.address || '';
      const matches = item?.matching_boards || item?.boards || port?.matching_boards || [];
      return {
        address: String(address || ''),
        name: String(item?.label || item?.protocol_label || port?.protocol_label || ''),
        fqbns: [...collectFqbns(matches)]
      };
    }).filter(item => item.address);
  }

  function showDetections(boardPayload, portPayload) {
    const boards = Array.isArray(boardPayload.boards) ? boardPayload.boards : [];
    lastBoards = boards;
    lastPorts = normalizePorts(portPayload.ports);
    const datalist = byId('v25BoardOptions');
    if (datalist) {
      datalist.replaceChildren();
      const fqbns = [...collectFqbns(boards)];
      fqbns.forEach(fqbn => {
        const option = document.createElement('option');
        option.value = fqbn;
        datalist.appendChild(option);
      });
    }
    const portInput = byId('v25BridgePort');
    if (portInput && !portInput.value.trim() && lastPorts.length === 1) {
      portInput.value = lastPorts[0].address;
    }
    const fqbnInput = byId('v25BridgeFqbn');
    if (fqbnInput && !fqbnInput.value.trim()) {
      const matching = lastPorts.find(item => item.fqbns.length === 1);
      if (matching) fqbnInput.value = matching.fqbns[0];
    }
    const view = byId('v25BridgeDetected');
    if (view) {
      const boardLines = boards.map(item =>
        (item.name || 'Carte') + ' — ' + (item.fqbn || 'FQBN non communiqué') +
        (item.platform?.installed ? ' · core ' + item.platform.installed : '')
      );
      const portLines = lastPorts.map(item =>
        item.address + (item.name ? ' — ' + item.name : '') +
        (item.fqbns.length ? '\n  ' + item.fqbns.join('\n  ') : '')
      );
      view.textContent = 'CARTES CONNUES DES CORES INSTALLÉS\n' +
        (boardLines.join('\n') || 'Aucune carte disponible dans les cores installés.') +
        '\n\nPORTS DÉTECTÉS\n' +
        (portLines.join('\n') || 'Aucun port détecté. Branche la carte avec un câble USB de données.');
    }
    window.dispatchEvent(new CustomEvent('elunea:boards-detected', {detail:{boards:lastBoards,ports:lastPorts}}));
  }

  async function refreshBridge() {
    const refresh = byId('v25BridgeRefresh');
    if (refresh) refresh.disabled = true;
    setStatus('Interrogation d’Arduino CLI…');
    try {
      const [boards, ports] = await Promise.all([
        bridgeRequest('/api/boards'),
        bridgeRequest('/api/ports')
      ]);
      showDetections(boards, ports);
      const boardCount = Array.isArray(boards.boards) ? boards.boards.length : 0;
      setStatus('Pont relié. ' + boardCount + ' cartes connues des cores installés · ' +
        lastPorts.length + ' port(s) détecté(s).', 'success');
    } finally {
      if (refresh) refresh.disabled = false;
    }
  }

  async function connectBridge() {
    const connect = byId('v25BridgeConnect');
    const refresh = byId('v25BridgeRefresh');
    const upload = byId('v25BridgeUpload');
    const entered = byId('v25BridgeToken')?.value.trim();
    if (!entered) throw new Error('Saisis le jeton affiché au lancement du pont local.');
    if (connect) connect.disabled = true;
    token = entered;
    try {
      const health = await bridgeRequest('/api/health');
      if (!health.ok) throw new Error('Le pont local ne répond pas correctement.');
      await refreshBridge();
      if (refresh) refresh.disabled = false;
      if (upload) upload.disabled = false;
    } catch (error) {
      token = '';
      if (refresh) refresh.disabled = true;
      if (upload) upload.disabled = true;
      throw error;
    } finally {
      if (connect) connect.disabled = false;
    }
  }

  function configureFirmwareTransport(source, selection) {
    const settings = {
      serial: {macro: null, library: null, label: 'USB / UART'},
      nimble: {macro: 'ELUNEA_ENABLE_BLE_NUS', library: 'NimBLE-Arduino', label: 'Bluetooth LE NUS · NimBLE (ESP32)'},
      'arduino-ble': {macro: 'ELUNEA_ENABLE_ARDUINO_BLE_NUS', library: 'ArduinoBLE', label: 'Bluetooth LE NUS · ArduinoBLE'},
      classic: {macro: 'ELUNEA_ENABLE_BT_CLASSIC', library: null, label: 'Bluetooth Classic SPP · ESP32 classique'}
    };
    const selected = settings[selection] || settings.serial;
    let sketch = source;
    const libraries = [];
    if (selected.macro) {
      const disabledLine = '//#define ' + selected.macro + ' 1';
      const enabledLine = '#define ' + selected.macro + ' 1';
      if (!sketch.includes(disabledLine)) {
        throw new Error('Le point de configuration ' + selected.macro + ' est introuvable dans le firmware.');
      }
      sketch = sketch.replace(disabledLine, enabledLine);
    }
    if (selected.library) libraries.push(selected.library);
    return {sketch, libraries, label: selected.label};
  }

  async function compileUniversalFirmware() {
    const fqbn = byId('v25BridgeFqbn')?.value.trim();
    const transportChoice = byId('v25FirmwareTransport')?.value || 'serial';
    const compile = byId('v27FirmwareCompile');
    if (!token) throw new Error('Relie d’abord le pont Arduino CLI.');
    if (!fqbn) throw new Error('Sélectionne le FQBN exact de la carte.');
    const firmwareResponse = await fetch('./firmware/universal_robot/universal_robot.ino', {
      cache: 'no-store',
      credentials: 'same-origin'
    });
    if (!firmwareResponse.ok) throw new Error('Firmware introuvable sur le site (HTTP ' + firmwareResponse.status + ').');
    const source = await firmwareResponse.text();
    const configured = configureFirmwareTransport(source, transportChoice);
    if (compile) { compile.disabled = true; compile.textContent = 'Compilation en cours…'; }
    setStatus('Compilation de vérification · ' + configured.label + '…');
    try {
      const result = await bridgeRequest('/api/compile', {
        method: 'POST',
        body: JSON.stringify({
          fqbn,
          sketch: configured.sketch,
          libraries: configured.libraries,
          filename: 'EluneaUniversalRobot'
        })
      });
      const view = byId('v25BridgeDetected');
      if (view) view.textContent = String(result.output || 'Compilation terminée.');
      if (!result.ok || result.compiled !== true) throw new Error('La compilation n’a pas abouti. Consulte le journal.');
      setStatus('Compilation réussie pour ' + fqbn + '. Aucun téléversement n’a été effectué.', 'success');
      if (typeof toast === 'function') toast('Firmware compilé. La carte n’a pas été modifiée.');
      return result;
    } finally {
      if (compile) { compile.disabled = !token; compile.textContent = 'Compiler et vérifier'; }
    }
  }

  async function uploadUniversalFirmware() {
    const fqbn = byId('v25BridgeFqbn')?.value.trim();
    const port = byId('v25BridgePort')?.value.trim();
    const transportChoice = byId('v25FirmwareTransport')?.value || 'serial';
    const upload = byId('v25BridgeUpload');
    if (!token) throw new Error('Relie d’abord le pont Arduino CLI.');
    if (!fqbn || !port) throw new Error('Renseigne le FQBN exact et le port série.');
    const firmwareResponse = await fetch('./firmware/universal_robot/universal_robot.ino', {
      cache: 'no-store',
      credentials: 'same-origin'
    });
    if (!firmwareResponse.ok) throw new Error('Firmware introuvable sur le site (HTTP ' + firmwareResponse.status + ').');
    const source = await firmwareResponse.text();
    const configured = configureFirmwareTransport(source, transportChoice);
    const libraryText = configured.libraries.length
      ? ' Bibliothèque à installer localement : ' + configured.libraries.join(', ') + '.'
      : '';
    const confirmText = 'Elunea va compiler puis téléverser le firmware universel sur ' +
      fqbn + ' via ' + port + '. Transport : ' + configured.label + '.' + libraryText +
      ' Coupe l’alimentation des moteurs et vérifie le câblage avant de continuer.';
    if (!confirm(confirmText)) return;
    if (upload) { upload.disabled = true; upload.textContent = 'Préparation, compilation et téléversement…'; }
    setStatus('Préparation du firmware · ' + configured.label + '…');
    try {
      const result = await bridgeRequest('/api/upload', {
        method: 'POST',
        body: JSON.stringify({
          fqbn,
          port,
          sketch: configured.sketch,
          libraries: configured.libraries,
          filename: 'EluneaUniversalRobot'
        })
      });
      const view = byId('v25BridgeDetected');
      if (view) view.textContent = String(result.output || 'Téléversement terminé.');
      if (!result.ok) throw new Error('Le téléversement n’a pas abouti. Consulte le journal.');
      setStatus('Firmware téléversé. Transport configuré : ' + configured.label +
        '. Reconnecte la carte dans le bloc USB/BLE pour lire ses capacités.', 'success');
      if (typeof toast === 'function') toast('Firmware Elunea téléversé avec succès.');
    } finally {
      if (upload) { upload.disabled = !token; upload.textContent = 'Téléverser le firmware universel'; }
    }
  }

  async function compileCustomSketch(options = {}) {
    if (!token) throw new Error('Relie d’abord le pont Arduino local.');
    const fqbn = String(options.fqbn || '').trim();
    const sketch = String(options.sketch || '');
    const filename = String(options.filename || 'EluneaProject').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48) || 'EluneaProject';
    const libraries = Array.isArray(options.libraries) ? options.libraries.filter(item => typeof item === 'string').slice(0, 30) : [];
    if (!/^[A-Za-z0-9._+-]+:[A-Za-z0-9._+-]+:[A-Za-z0-9._:+-]+(?:=[A-Za-z0-9._,+-]+)*$/.test(fqbn)) throw new Error('FQBN de carte invalide.');
    if (sketch.length < 80 || sketch.length > 180000 || !/void\\s+setup\\s*\\(/.test(sketch) || !/void\\s+loop\\s*\\(/.test(sketch)) throw new Error('Le sketch doit contenir setup() et loop() et rester sous 180 000 caractères.');
    if (libraries.some(item => item.length > 120 || /[<>\\r\\n]/.test(item))) throw new Error('Nom de bibliothèque invalide.');
    const result = await bridgeRequest('/api/compile', {
      method: 'POST',
      body: JSON.stringify({fqbn, sketch, libraries, filename})
    });
    if (!result || result.compiled !== true) throw new Error(String(result && result.output || 'La compilation du sketch personnalisé a échoué.'));
    return result;
  }

  async function uploadCustomSketch(options = {}) {
    if (!token) throw new Error('Relie d’abord le pont Arduino local.');
    const fqbn = String(options.fqbn || '').trim();
    const port = String(options.port || '').trim();
    const sketch = String(options.sketch || '');
    const filename = String(options.filename || 'EluneaProject').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48) || 'EluneaProject';
    const libraries = Array.isArray(options.libraries) ? options.libraries.filter(item => typeof item === 'string').slice(0, 30) : [];
    if (!/^[A-Za-z0-9._+-]+:[A-Za-z0-9._+-]+:[A-Za-z0-9._:+-]+(?:=[A-Za-z0-9._,+-]+)*$/.test(fqbn)) throw new Error('FQBN de carte invalide.');
    if (!port || port.length > 240 || /[\\r\\n]/.test(port)) throw new Error('Port série invalide.');
    if (sketch.length < 80 || sketch.length > 180000 || !/void\\s+setup\\s*\\(/.test(sketch) || !/void\\s+loop\\s*\\(/.test(sketch)) throw new Error('Le sketch doit contenir setup() et loop() et rester sous 180 000 caractères.');
    if (libraries.some(item => item.length > 120 || /[<>\\r\\n]/.test(item))) throw new Error('Nom de bibliothèque invalide.');
    return bridgeRequest('/api/upload', {
      method: 'POST',
      body: JSON.stringify({fqbn, port, sketch, libraries, filename})
    });
  }

  window.eluneaBridge = {
    isConnected: () => !!token,
    refresh: refreshBridge,
    getBoards: () => lastBoards.slice(),
    getPorts: () => lastPorts.map(item => ({...item})),
    compileSketch: compileCustomSketch,
    uploadSketch: uploadCustomSketch
  };

  document.addEventListener('DOMContentLoaded', () => {
    const fqbn = byId('v25BridgeFqbn');
    if (fqbn && !byId('v25BoardOptions')) {
      const list = document.createElement('datalist');
      list.id = 'v25BoardOptions';
      fqbn.setAttribute('list', list.id);
      fqbn.parentElement.appendChild(list);
    }
    const connect = byId('v25BridgeConnect');
    const refresh = byId('v25BridgeRefresh');
    const upload = byId('v25BridgeUpload');
    if (connect) connect.addEventListener('click', () =>
      connectBridge().catch(error => setStatus(error.message, 'error')));
    if (refresh) refresh.addEventListener('click', () =>
      refreshBridge().catch(error => setStatus(error.message, 'error')));
    if (upload) upload.addEventListener('click', () =>
      uploadUniversalFirmware().catch(error => setStatus(error.message, 'error')));
    const compile = byId('v27FirmwareCompile');
    if (compile) compile.addEventListener('click', () =>
      compileUniversalFirmware().catch(error => setStatus(error.message, 'error')));
    const tokenInput = byId('v25BridgeToken');
    if (tokenInput) tokenInput.addEventListener('input', () => {
      token = '';
      if (refresh) refresh.disabled = true;
      if (upload) upload.disabled = true;
    });
  });
})();
