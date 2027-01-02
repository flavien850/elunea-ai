/* Elunea Robotics: USB serial + BLE UART (Nordic UART Service). */
let v14SerialPort = null;
let v14SerialWriter = null;
let v14SerialReader = null;
let v14BleDevice = null;
let v14BleServer = null;
let v14BleRx = null;
let v14BleTx = null;

const V14_NUS_SERVICE = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const V14_NUS_RX = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
const V14_NUS_TX = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
let v14BoardCaps = null;

function v14Log(message) {
  const root = document.getElementById("v14SerialConsole");
  if (root) {
    root.textContent += "\n" + message;
    root.scrollTop = root.scrollHeight;
  }
}

function v14HandleIncomingLine(line) {
  try {
    const packet = JSON.parse(line);
    if (packet && typeof packet === 'object') {
      window.dispatchEvent(new CustomEvent('elunea:device-response', {detail: packet}));
    }
    if (packet && packet.type === "hello" && packet.protocol === "ELUNEA/2") {
      v14BoardCaps = packet;
      window.dispatchEvent(new CustomEvent("elunea:device-capabilities", {detail: packet}));
      const digital = Array.isArray(packet.digitalPins) ? packet.digitalPins.length : null;
      const pwm = Array.isArray(packet.pwmPins) ? packet.pwmPins.length : null;
      const analogCount = Array.isArray(packet.analogPins) ? packet.analogPins.length : null;
      const pins = digital !== null ? digital + " broches de sortie" : (Number.isFinite(packet.digitalPinCount) ? packet.digitalPinCount + " broches numériques" : "brochage fourni par le core");
      const analog = analogCount !== null ? " · " + analogCount + " entrées analogiques" : (Number.isFinite(packet.analogChannels) ? " · " + packet.analogChannels + " canaux analogiques" : "");
      const pwmInfo = pwm !== null ? " · " + pwm + " sorties PWM" : "";
      const info = document.getElementById("v14BoardInfo");
      if (info) info.textContent = (packet.board || "Carte Arduino compatible") +
        " · Architecture " + (packet.architecture || "Arduino API") +
        " · " + pins + analog + pwmInfo + " · " + ((packet.transports || []).join(", ") || "USB/UART");
      v14Log("Carte détectée : " + (packet.board || "Arduino compatible") +
        " · architecture : " + (packet.architecture || "non annoncée") +
        " · transports : " + ((packet.transports || []).join(", ") || "non annoncés"));
      v14UpdateStatus();
      return;
    }
    if (packet && packet.type === "sensor") {
      const mode = packet.mode === "analog" ? "Analogique" : "Numérique";
      const target = document.getElementById("v14SensorStatus");
      if (target) target.textContent = mode + " · broche " + packet.pin + " · valeur " + packet.value;
    }
    if (packet && packet.type === "error") {
      v14Log("Erreur carte : " + (packet.detail || "commande refusée"));
      return;
    }
  } catch (_) {}
  v14Log(line);
}

function v14UpdateStatus() {
  const status = document.getElementById("v14SerialStatus");
  if (!status) return;
  const active = v14SerialWriter ? "USB/UART connecté." :
    (v14BleRx ? "Bluetooth LE connecté (UART/NUS)." : "Aucune carte connectée.");
  const usb = navigator.serial ? "USB série disponible" : "USB série indisponible dans ce navigateur";
  const ble = navigator.bluetooth ? "BLE disponible" : "BLE indisponible dans ce navigateur";
  const board = v14BoardCaps && v14BoardCaps.board ? " Carte : " + v14BoardCaps.board + "." : "";
  status.textContent = active + " " + usb + " · " + ble + "." + board;
  window.dispatchEvent(new CustomEvent("elunea:device-status", {
    detail: {connected: !!(v14SerialWriter || v14BleRx), capabilities: v14BoardCaps}
  }));
}

function v14InstallBleControls() {
  const connectUsb = document.getElementById("v14SerialConnect");
  const row = connectUsb && connectUsb.parentElement;
  if (!row || document.getElementById("v14BleConnect")) return;

  const connect = document.createElement("button");
  connect.type = "button";
  connect.id = "v14BleConnect";
  connect.className = "btn secondary";
  connect.textContent = "Connecter Bluetooth LE";
  connect.disabled = !navigator.bluetooth;
  connect.title = "Nécessite un périphérique BLE qui expose le service UART NUS.";

  const disconnect = document.createElement("button");
  disconnect.type = "button";
  disconnect.id = "v14BleDisconnect";
  disconnect.className = "btn secondary";
  disconnect.textContent = "Déconnecter BLE";
  disconnect.disabled = true;

  connect.addEventListener("click", () => v14ConnectBLE().catch(e => toast(e.message)));
  disconnect.addEventListener("click", () => v14DisconnectBLE());
  row.appendChild(connect);
  row.appendChild(disconnect);
}

async function v14Write(line) {
  const value = String(line || '').trim();
  if (typeof v28ValidateHardwareLine === 'function') v28ValidateHardwareLine(value);
  const bytes = new TextEncoder().encode(value+'\n');

  if (v14SerialWriter) {
    await v14SerialWriter.write(bytes);
  } else if (v14BleRx) {
    // Default ATT payload is 20 bytes (MTU 23); chunk commands for broad BLE support.
    for (let offset = 0; offset < bytes.length; offset += 20) {
      const chunk = bytes.slice(offset, offset + 20);
      if (typeof v14BleRx.writeValueWithResponse === "function") {
        await v14BleRx.writeValueWithResponse(chunk);
      } else if (typeof v14BleRx.writeValueWithoutResponse === "function") {
        await v14BleRx.writeValueWithoutResponse(chunk);
      } else {
        await v14BleRx.writeValue(chunk);
      }
    }
  } else {
    throw new Error("Connecte une carte en USB/UART ou en Bluetooth LE.");
  }

  v14Log("Envoyé : " + line);
}

async function v14Connect() {
  v14BoardCaps = null;
  v14UpdateStatus();
  if (!navigator.serial) throw new Error("Web Serial indisponible. Essaie Chrome ou Edge sur HTTPS.");
  if (v14BleRx) throw new Error("Déconnecte d'abord le Bluetooth LE.");
  v14SerialPort = await navigator.serial.requestPort();
  await v14SerialPort.open({
    baudRate: Number(document.getElementById("v14Baud").value) || 115200
  });
  v14SerialWriter = v14SerialPort.writable.getWriter();
  document.getElementById("v14SerialConnect").disabled = true;
  document.getElementById("v14SerialDisconnect").disabled = false;
  v14Log("Port USB/UART connecté.");
  v14UpdateStatus();
  await v14Write("PING");

  const reader = v14SerialPort.readable.getReader();
  v14SerialReader = reader;
  (async () => {
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const item = await reader.read();
        if (item.done) break;
        buffer += decoder.decode(item.value, {stream: true});
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";
        lines.filter(line => line.trim()).forEach(v14HandleIncomingLine);
      }
    } catch (e) {
      v14Log("USB/UART : " + e.message);
    } finally {
      try { reader.releaseLock(); } catch (_) {}
      v14SerialReader = null;
    }
  })();
}

function v14ReadBleProfile() {
  const values = {
    service: document.getElementById("v14BleServiceUuid")?.value.trim().toLowerCase() || V14_NUS_SERVICE,
    rx: document.getElementById("v14BleRxUuid")?.value.trim().toLowerCase() || V14_NUS_RX,
    tx: document.getElementById("v14BleTxUuid")?.value.trim().toLowerCase() || V14_NUS_TX
  };
  const validUuid = value => /^(?:[0-9a-f]{4}|[0-9a-f]{8}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(value);
  if (!validUuid(values.service) || !validUuid(values.rx) || !validUuid(values.tx)) {
    throw new Error("Un UUID Bluetooth invalide. Utilise un UUID 16 bits, 32 bits ou 128 bits.");
  }
  if (values.rx === values.tx) throw new Error("Les caractéristiques RX et TX doivent être différentes.");
  return values;
}

async function v14ConnectBLE() {
  v14BoardCaps = null;
  v14UpdateStatus();
  if (!navigator.bluetooth) throw new Error("Web Bluetooth indisponible. Essaie un navigateur compatible sur HTTPS.");
  if (v14SerialWriter) throw new Error("Déconnecte d'abord l'USB/UART.");
  const profile = v14ReadBleProfile();
  const acceptAll = !!document.getElementById("v14BleAcceptAll")?.checked;
  const request = acceptAll
    ? {acceptAllDevices: true, optionalServices: [profile.service]}
    : {filters: [{services: [profile.service]}], optionalServices: [profile.service]};
  const device = await navigator.bluetooth.requestDevice(request);
  v14BleDevice = device;
  device.addEventListener("gattserverdisconnected", v14OnBleDisconnected);

  try {
    v14BleServer = await device.gatt.connect();
    const service = await v14BleServer.getPrimaryService(profile.service);
    v14BleRx = await service.getCharacteristic(profile.rx);
    v14BleTx = await service.getCharacteristic(profile.tx);
    const rxProperties = v14BleRx.properties || {};
    const txProperties = v14BleTx.properties || {};
    if (!rxProperties.write && !rxProperties.writeWithoutResponse) {
      throw new Error("La caractéristique RX n’autorise pas l’écriture.");
    }
    if (!txProperties.notify && !txProperties.indicate) {
      throw new Error("La caractéristique TX n’autorise ni notifications ni indications.");
    }
    await v14BleTx.startNotifications();
    v14BleTx.addEventListener("characteristicvaluechanged", v14OnBleData);

    const connect = document.getElementById("v14BleConnect");
    const disconnect = document.getElementById("v14BleDisconnect");
    if (connect) connect.disabled = true;
    if (disconnect) disconnect.disabled = false;
    v14Log("Bluetooth LE connecté : " + (device.name || "Appareil BLE") + ".");
    v14Log("Profil GATT : " + profile.service + " · RX " + profile.rx + " · TX " + profile.tx);
    v14UpdateStatus();
    await v14Write("PING");
  } catch (error) {
    try { if (device.gatt && device.gatt.connected) device.gatt.disconnect(); } catch (_) {}
    v14BleDevice = null;
    v14BleServer = null;
    v14BleRx = null;
    v14BleTx = null;
    v14UpdateStatus();
    throw new Error("Connexion BLE UART impossible : " + error.message);
  }
}

function v14OnBleData(event) {
  const value = event.target.value;
  const bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  const text = new TextDecoder().decode(bytes);
  if (!v14OnBleData.buffer) v14OnBleData.buffer = "";
  v14OnBleData.buffer += text;
  const lines = v14OnBleData.buffer.split(/\r?\n/);
  v14OnBleData.buffer = lines.pop() || "";
  lines.filter(line => line.trim()).forEach(v14HandleIncomingLine);
}

function v14OnBleDisconnected() {
  v14BoardCaps = null;
  v14BleDevice = null;
  v14BleServer = null;
  v14BleRx = null;
  v14BleTx = null;
  const connect = document.getElementById("v14BleConnect");
  const disconnect = document.getElementById("v14BleDisconnect");
  if (connect) connect.disabled = !navigator.bluetooth;
  if (disconnect) disconnect.disabled = true;
  const boardInfo = document.getElementById("v14BoardInfo");
  if (boardInfo) boardInfo.textContent = "Les capacités seront lues directement dans le firmware connecté.";
  v14Log("Bluetooth LE déconnecté.");
  v14UpdateStatus();
}

function v14DisconnectBLE() {
  try {
    if (v14BleTx) v14BleTx.removeEventListener("characteristicvaluechanged", v14OnBleData);
    if (v14BleDevice && v14BleDevice.gatt && v14BleDevice.gatt.connected) {
      v14BleDevice.gatt.disconnect();
    } else {
      v14OnBleDisconnected();
    }
  } catch (e) {
    v14Log("Déconnexion BLE : " + e.message);
  }
}

async function v14Disconnect() {
  try { if (v14SerialReader) await v14SerialReader.cancel(); } catch (_) {}
  try {
    if (v14SerialWriter) {
      await v14SerialWriter.close();
      v14SerialWriter.releaseLock();
    }
  } catch (_) {}
  try { if (v14SerialPort) await v14SerialPort.close(); } catch (_) {}
  v14SerialPort = null;
  v14SerialWriter = null;
  v14BoardCaps = null;
  const connect = document.getElementById("v14SerialConnect");
  const disconnect = document.getElementById("v14SerialDisconnect");
  if (connect) connect.disabled = !navigator.serial;
  if (disconnect) disconnect.disabled = true;
  const boardInfo = document.getElementById("v14BoardInfo");
  if (boardInfo) boardInfo.textContent = "Les capacités seront lues directement dans le firmware connecté.";
  v14Log("USB/UART déconnecté.");
  v14UpdateStatus();
}

function v14Confirm(line) {
  return confirm("Envoyer cette commande ?\n" + line + "\nVérifie les connexions et la zone de mouvement.");
}

function v14RequireCommand(command) {
  if (v14BoardCaps && Array.isArray(v14BoardCaps.commands) &&
      !v14BoardCaps.commands.includes(command)) {
    throw new Error("Cette carte n’annonce pas la commande " + command + ".");
  }
}

function v14ValidateOutputPin(pin, label) {
  if (!Number.isInteger(pin) || pin < 2 || pin > 255) {
    throw new Error(label + " invalide. Saisis une broche entre 2 et 255.");
  }
  const count = v14BoardCaps && Number(v14BoardCaps.digitalPinCount);
  if (Number.isFinite(count) && count > 0 && pin >= count) {
    throw new Error(label + " hors plage : cette carte annonce " + count + " broches numériques.");
  }
}

async function v14PinSend() {
  const p = Number(document.getElementById("v14Pin").value);
  const v = Number(document.getElementById("v14PinValue").value);
  if (!Number.isInteger(p)) throw new Error("Broche numérique invalide.");
  v14ValidateOutputPin(p, "Broche");
  if (![0, 1].includes(v)) throw new Error("Valeur HIGH/LOW invalide.");
  v14RequireCommand("PIN");
  const line = "PIN:" + p + ":" + v;
  if (v14Confirm(line)) await v14Write(line);
}

async function v14PwmSend() {
  const pin = Number(document.getElementById("v14PwmPin").value);
  const value = Number(document.getElementById("v14PwmValue").value);
  v14ValidateOutputPin(pin, "Broche PWM");
  if (!Number.isInteger(value) || value < 0 || value > 255) {
    throw new Error("La valeur PWM doit être comprise entre 0 et 255.");
  }
  v14RequireCommand("PWM");
  const line = "PWM:" + pin + ":" + value;
  if (v14Confirm(line + " (la carte refusera une broche sans PWM)")) await v14Write(line);
}

async function v14ServoSend() {
  const pin = Number(document.getElementById("v14ServoPin").value);
  const angle = Number(document.getElementById("v14ServoAngle").value);
  v14ValidateOutputPin(pin, "Broche servo");
  if (!Number.isInteger(angle) || angle < 0 || angle > 180) {
    throw new Error("L’angle du servo doit être compris entre 0 et 180 degrés.");
  }
  v14RequireCommand("SERVO");
  if (v14BoardCaps && v14BoardCaps.servo === false) {
    throw new Error("Le firmware n’a pas trouvé de bibliothèque Servo compatible pour ce core.");
  }
  const line = "SERVO:" + pin + ":" + angle;
  if (v14Confirm(line + " (alimente le servo avec une source adaptée)")) await v14Write(line);
}

async function v14MotorSend() {
  const pwm = Number(document.getElementById("v14MotorPwm").value);
  const dir = Number(document.getElementById("v14MotorDir").value);
  const speed = Number(document.getElementById("v14MotorSpeed").value);
  v14ValidateOutputPin(pwm, "Broche PWM moteur");
  v14ValidateOutputPin(dir, "Broche DIR moteur");
  if (pwm === dir) throw new Error("Les broches PWM et DIR doivent être différentes.");
  if (!Number.isInteger(speed) || speed < -30 || speed > 30) {
    throw new Error("La vitesse est limitée à −30…30 pour une première commande prudente.");
  }
  v14RequireCommand("MOTOR");
  const line = "MOTOR:" + pwm + ":" + dir + ":" + speed;
  if (v14Confirm(line + " · arrêt automatique après 2,5 s maximum. Driver externe et arrêt d’urgence requis.")) {
    await v14Write(line);
  }
}

async function v14StepperSend() {
  const a = Number(document.getElementById("v14StepPin").value);
  const b = Number(document.getElementById("v14DirPin").value);
  const n = Number(document.getElementById("v14Steps").value);
  const d = Number(document.getElementById("v14Delay").value);
  v14ValidateOutputPin(a, "Broche STEP");
  v14ValidateOutputPin(b, "Broche DIR");
  if (a === b || !Number.isInteger(n) || n < 1 || n > 400 ||
      !Number.isInteger(d) || d < 800 || d > 3000) {
    throw new Error("Paramètres STEP/DIR hors limites.");
  }
  v14RequireCommand("STEPPER");
  const line = "STEPPER:" + a + ":" + b + ":" + n + ":1:" + d;
  if (v14Confirm(line)) await v14Write(line);
}

async function v14Sensor(analog) {
  const input = document.getElementById("v14SensorPin").value.trim().toUpperCase();
  let pin;
  let command;
  if (analog) {
    const alias = input.match(/^A(\d+)$/);
    const universal = v14BoardCaps && v14BoardCaps.protocol === "ELUNEA/2";
    if (alias && universal) {
      // The firmware resolves A0..A15 using the active board core's pin variant.
      command = "ADC:" + input;
    } else {
      if (alias) {
        const board = v14BoardCaps && v14BoardCaps.board ? v14BoardCaps.board : "";
        const channel = Number(alias[1]);
        if (/Arduino (Uno|Nano)/i.test(board) && channel <= 5) pin = 14 + channel;
        else if (/Mega 2560/i.test(board) && channel <= 15) pin = 54 + channel;
        else throw new Error("L’alias " + input + " n’est pas annoncé par l’ancien firmware. Saisis le numéro réel de broche selon le schéma de la carte.");
      } else {
        pin = Number(input);
      }
      if (!Number.isInteger(pin) || pin < 0 || pin > 255) {
        throw new Error("Entre A0, A1… ou un numéro de broche analogique valide.");
      }
      command = "ADC:" + pin;
    }
  } else {
    const s = input;
    let m;
    m=s.match(/^(?:D)?(\d+)$/);
    if (!m) throw new Error("Entre une broche numérique, par exemple D2.");
    pin = Number(m[1]);
    if (!Number.isInteger(pin) || pin < 2 || pin > 255) {
      throw new Error("Broche numérique invalide pour cette carte.");
    }
    command = "READ:" + pin;
  }
  await v14Write(command);
  document.getElementById("v14SensorStatus").textContent =
    "Lecture demandée pour " + input + ". Résultat attendu dans la console.";
}

function v28ValidateHardwareLine(line) {
  const values=String(line||'').trim().split(':');
  const integer=(value,min,max)=>/^-?\d+$/.test(value)&&Number(value)>=min&&Number(value)<=max;
  const pinOk=pin=>integer(String(pin),2,255);
  const supported=command=>Array.isArray(v14BoardCaps?.commands)&&v14BoardCaps.commands.includes(command);
  const digital=pin=>Array.isArray(v14BoardCaps?.digitalPins)&&v14BoardCaps.digitalPins.includes(Number(pin));
  const pwm=pin=>Array.isArray(v14BoardCaps?.pwmPins)&&v14BoardCaps.pwmPins.includes(Number(pin));
  const analog=pin=>{
    if(!Array.isArray(v14BoardCaps?.analogPins))return false;
    const value=String(pin).toUpperCase();
    const m=value.match(/^A(\d{1,2})$/);
    return m
      ? v14BoardCaps.analogPins.some(item=>Number(item.channel)===Number(m[1]))
      : v14BoardCaps.analogPins.some(item=>Number(item.pin)===Number(value));
  };
  if(line==='STOP')return;
  if(line==='PING'||line==='CAPS')return;
  if(!v14BoardCaps||v14BoardCaps.protocol!=='ELUNEA/2'||
     !Array.isArray(v14BoardCaps.digitalPins)||!Array.isArray(v14BoardCaps.pwmPins)||
     !Array.isArray(v14BoardCaps.analogPins)) {
    throw new Error('Firmware V28 requis : les broches réelles de la carte ne sont pas connues.');
  }
  if(values[0]==='PIN'&&values.length===3&&pinOk(values[1])&&integer(values[2],0,1)&&supported('PIN')&&digital(values[1]))return;
  if(values[0]==='PWM'&&values.length===3&&pinOk(values[1])&&integer(values[2],0,255)&&supported('PWM')&&pwm(values[1]))return;
  if(values[0]==='SERVO'&&values.length===3&&pinOk(values[1])&&integer(values[2],0,180)&&supported('SERVO')&&v14BoardCaps.servo===true&&digital(values[1]))return;
  if(values[0]==='MOTOR'&&values.length===4&&pinOk(values[1])&&pinOk(values[2])&&values[1]!==values[2]&&integer(values[3],-30,30)&&supported('MOTOR')&&pwm(values[1])&&digital(values[2]))return;
  if(values[0]==='STEPPER'&&values.length===6&&pinOk(values[1])&&pinOk(values[2])&&values[1]!==values[2]&&integer(values[3],1,400)&&integer(values[4],-1,1)&&[-1,1].includes(Number(values[4]))&&integer(values[5],800,3000)&&supported('STEPPER')&&digital(values[1])&&digital(values[2]))return;
  if(values[0]==='READ'&&values.length===2&&pinOk(values[1])&&supported('READ')&&digital(values[1]))return;
  if(values[0]==='ADC'&&values.length===2&&supported('ADC')&&analog(values[1]))return;
  if(line==='STREAM:OFF'&&supported('STREAM'))return;
  if(values[0]==='STREAM'&&values.length===4&&supported('STREAM')&&
     integer(values[3],50,2000)&&
     ((values[2]==='D'&&digital(values[1]))||(values[2]==='A'&&analog(values[1]))))return;
  if(values[0]==='STEPPER_V'&&values.length===4&&
     pinOk(values[1])&&pinOk(values[2])&&values[1]!==values[2]&&
     integer(values[3],-200,200)&&supported('STEPPER_V')&&
     digital(values[1])&&digital(values[2]))return;
  throw new Error('Commande refusée : paramètres ou broches non pris en charge par le firmware de cette carte.');
}
window.eluneaHardware = {
  isConnected: () => !!(v14SerialWriter || v14BleRx),
  getConnectionInfo: () => ({
    connected: !!(v14SerialWriter || v14BleRx),
    transport: v14SerialWriter ? "USB/UART" : (v14BleRx ? "Bluetooth LE · UART/NUS" : null),
    deviceName: v14BleRx ? String(v14BleDevice?.name || "Périphérique BLE sélectionné").slice(0, 100) : null,
    board: v14BoardCaps?.board ? String(v14BoardCaps.board).slice(0, 100) : null,
    protocol: v14BoardCaps?.protocol === "ELUNEA/2" ? "ELUNEA/2" : null,
    capabilitiesReady: !!(v14BoardCaps?.protocol === "ELUNEA/2" && Array.isArray(v14BoardCaps.commands))
  }),
  getCapabilities: () => v14BoardCaps ? JSON.parse(JSON.stringify(v14BoardCaps)) : null,
  write: async line => {
    if (!(v14SerialWriter || v14BleRx)) throw new Error("Connecte d’abord la carte en USB ou Bluetooth LE.");
    const value = String(line || '').trim();
    v28ValidateHardwareLine(value);
    await v14Write(value);
  },
  streamSensor: async (pin, mode, intervalMs = 100) => {
    const source = String(mode || '').toUpperCase();
    const line = "STREAM:" + Number(pin) + ":" + source + ":" + Number(intervalMs);
    if (!(v14SerialWriter || v14BleRx)) throw new Error("Aucune carte connectée.");
    v28ValidateHardwareLine(line);
    await v14Write(line);
  },
  stopSensorStream: async () => {
    if (!(v14SerialWriter || v14BleRx)) throw new Error("Aucune carte connectée.");
    v28ValidateHardwareLine("STREAM:OFF");
    await v14Write("STREAM:OFF");
  },
  setStepperVelocity: async (stepPin, dirPin, speed) => {
    const line = "STEPPER_V:" + Number(stepPin) + ":" + Number(dirPin) + ":" + Number(speed);
    if (!(v14SerialWriter || v14BleRx)) throw new Error("Aucune carte connectée.");
    v28ValidateHardwareLine(line);
    await v14Write(line);
  },
  stop: async () => {
    if (!(v14SerialWriter || v14BleRx)) throw new Error("Aucune carte connectée.");
    await v14Write("STOP");
  }
};

window.addEventListener("DOMContentLoaded", () => {
  const bind = (id, fn) => {
    const element = document.getElementById(id);
    if (element) element.addEventListener("click", () => Promise.resolve(fn()).catch(error => toast(error.message)));
  };
  v14InstallBleControls();
  bind("v14SerialConnect", v14Connect);
  bind("v14SerialDisconnect", v14Disconnect);
  bind("v14PinSend", v14PinSend);
  bind("v14PwmSend", v14PwmSend);
  bind("v14ServoSend", v14ServoSend);
  bind("v14MotorSend", v14MotorSend);
  bind("v14StepperSend", v14StepperSend);
  bind("v14Stop", () => v14Write("STOP"));
  bind("v14ReadDigital", () => v14Sensor(false));
  bind("v14ReadAnalog", () => v14Sensor(true));
  v14UpdateStatus();
});
