/* Elunea V34 — cross-device install + Arduino extension manager. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORE_KEY = 'arduino_extension_designs_v1';
  const modules = [
    {id:'hc-sr04',group:'Capteurs',name:'HC-SR04 · distance ultrason',type:'sensor',ports:['TRIG','ECHO'],notes:'Alimentation et niveau logique à vérifier. Sur une carte 3,3 V, adapter le signal ECHO si le module délivre 5 V.',color:'blue'},
    {id:'dht22',group:'Capteurs',name:'DHT22 · température / humidité',type:'sensor',ports:['DATA'],notes:'Prévoir la résistance de tirage recommandée par la fiche technique si elle n’est pas intégrée au module.',color:'green'},
    {id:'bme280',group:'Capteurs',name:'BME280 · pression / température / humidité',type:'sensor',ports:['SDA','SCL'],notes:'Bus I²C. Vérifier la tension logique et l’adresse du module.',color:'purple'},
    {id:'mpu6050',group:'Capteurs',name:'MPU6050 · accéléromètre / gyroscope',type:'sensor',ports:['SDA','SCL','INT'],notes:'Bus I²C. Vérifier l’alimentation et le niveau logique du breakout.',color:'purple'},
    {id:'ds18b20',group:'Capteurs',name:'DS18B20 · température',type:'sensor',ports:['DQ'],notes:'Bus 1-Wire ; résistance de tirage nécessaire selon le montage et le mode d’alimentation.',color:'green'},
    {id:'pir',group:'Capteurs',name:'HC-SR501 · présence PIR',type:'sensor',ports:['OUT'],notes:'Vérifier la tension de sortie et le délai de stabilisation du capteur.',color:'green'},
    {id:'hx711',group:'Capteurs',name:'HX711 · cellule de pesée',type:'sensor',ports:['DT','SCK'],notes:'Le HX711 doit être associé à une cellule de charge correctement câblée et calibrée.',color:'blue'},
    {id:'joystick',group:'Capteurs',name:'Joystick analogique',type:'sensor',ports:['VRX','VRY','SW'],notes:'Les sorties analogiques doivent rester dans la plage de tension admise par la carte.',color:'blue'},
    {id:'rc522',group:'Communication',name:'MFRC522 · RFID / NFC 13,56 MHz',type:'communication',ports:['SS','SCK','MOSI','MISO','RST'],notes:'Module généralement alimenté en 3,3 V. Ne pas appliquer 5 V aux entrées ; vérifier les adaptations de niveau.',color:'purple'},
    {id:'gps-neo6m',group:'Communication',name:'NEO-6M · GPS UART',type:'communication',ports:['RX','TX'],notes:'UART croisé TX/RX. Vérifier tension d’alimentation, niveau logique et antenne.',color:'blue'},
    {id:'hc05',group:'Communication',name:'HC-05 · Bluetooth série',type:'communication',ports:['RX','TX'],notes:'UART croisé TX/RX. Vérifier la tension logique de RX du module et prévoir un diviseur si requis.',color:'purple'},
    {id:'w5500',group:'Communication',name:'W5500 · Ethernet SPI',type:'communication',ports:['CS','SCK','MOSI','MISO'],notes:'Bus SPI ; alimentation et sélection de broche CS selon la carte et le module.',color:'blue'},
    {id:'lora-sx1278',group:'Communication',name:'SX1278 · LoRa SPI',type:'communication',ports:['CS','SCK','MOSI','MISO','RST','DIO0'],notes:'Respecter la bande de fréquence autorisée, la puissance radio et l’antenne adaptée à la région.',color:'purple'},
    {id:'oled-ssd1306',group:'Affichage',name:'OLED SSD1306 · I²C',type:'display',ports:['SDA','SCL'],notes:'Vérifier l’adresse I²C, la tension du module et le partage du bus avec les autres périphériques.',color:'purple'},
    {id:'lcd1602',group:'Affichage',name:'LCD 1602 · interface I²C',type:'display',ports:['SDA','SCL'],notes:'Vérifier l’adresse du backpack et le contraste. Le convertisseur I²C peut être alimenté en 5 V.',color:'blue'},
    {id:'tft-spi',group:'Affichage',name:'Écran TFT · SPI',type:'display',ports:['CS','DC','MOSI','SCK','RST'],notes:'Vérifier le contrôleur exact, la tension logique et les broches SPI prises en charge.',color:'purple'},
    {id:'sg90',group:'Actionneurs',name:'SG90 · servomoteur',type:'servo',ports:['SIGNAL'],notes:'Alimentation du servo adaptée et masse commune. Ne pas alimenter un servo puissant depuis une broche GPIO.',color:'orange'},
    {id:'neopixel',group:'Actionneurs',name:'WS2812 / NeoPixel · ruban LED',type:'led',ports:['DIN'],notes:'Pour un ruban long : alimentation externe dimensionnée, masse commune, résistance série et condensateur selon les recommandations du fabricant.',color:'orange'},
    {id:'relay-1ch',group:'Actionneurs',name:'Relais 1 canal · module logique',type:'relay',ports:['IN'],notes:'Vérifier la logique active, l’isolation et les caractéristiques du module. Le câblage secteur exige une protection et des compétences adaptées ; ne pas travailler sous tension.',color:'red'},
    {id:'mosfet',group:'Actionneurs',name:'Module MOSFET · charge DC',type:'driver',ports:['SIG'],notes:'Driver adapté au courant et à la tension de la charge, dissipation thermique et alimentation externe à dimensionner.',color:'orange'},
    {id:'a4988',group:'Drivers moteurs',name:'A4988 · driver pas à pas',type:'driver',ports:['STEP','DIR','EN'],notes:'Régler la limite de courant avant utilisation. Alimentation moteur séparée, condensateur près de VMOT et refroidissement selon la charge.',color:'red'},
    {id:'l298n',group:'Drivers moteurs',name:'L298N · double pont en H',type:'driver',ports:['ENA','IN1','IN2'],notes:'Vérifier courant, chute de tension et dissipation thermique. Alimentation moteur séparée et masse commune.',color:'red'},
    {id:'custom-shield',group:'Shields / extensions',name:'Shield ou carte fille personnalisée',type:'shield',ports:['SIG1','SIG2','SIG3'],notes:'Renseigner le brochage exact du shield, sa révision et ses tensions avant de raccorder les signaux.',color:'blue'}
  ];
  let designs = [];
  let activeDesignId = '';
  let installPrompt = null;

  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const safeText = (value, limit=180) => String(value ?? '').replace(/[<>]/g,'').trim().slice(0,limit);
  const localStorageKey = () => 'elunea_arduino_extension_designs:' + safeText(window.eluneaWorkspaceSettings?.scope?.() || 'guest',180);
  const makeId = prefix => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,7);
  const getPlan = () => {
    try { return typeof window.eluneaGetRobotPlan === 'function' ? window.eluneaGetRobotPlan() : null; }
    catch (_) { return null; }
  };
  const getBoardName = () => safeText($('v34BoardName')?.value || $('v27BoardSelect')?.selectedOptions?.[0]?.dataset?.boardName || $('v27BoardSelect')?.selectedOptions?.[0]?.textContent || 'Carte à préciser',64);
  const blankPlan = () => ({board:getBoardName() || 'Carte à préciser',goal:'Montage électronique enregistré dans Elunea.',components:[],connections:[],actions:[],warnings:[],source:'extension'});

  function readStoredState() {
    let remote=null, local=null;
    try {
      const value=window.eluneaWorkspaceSettings?.get?.(STORE_KEY);
      if(value && typeof value==='object' && Array.isArray(value.designs)) remote=value;
    } catch (_) {}
    try {
      const value=JSON.parse(localStorage.getItem(localStorageKey()) || 'null');
      if(value && typeof value==='object' && Array.isArray(value.designs)) local=value;
    } catch (_) {}
    const remoteDesigns=Array.isArray(remote?.designs)?remote.designs:[];
    const localDesigns=Array.isArray(local?.designs)?local.designs:[];
    const merged=new Map();
    for(const item of [...remoteDesigns,...localDesigns]){
      if(!item || !item.id || !item.plan)continue;
      const previous=merged.get(item.id);
      if(!previous || Date.parse(item.updatedAt||0)>=Date.parse(previous.updatedAt||0))merged.set(item.id,item);
    }
    const designs=[...merged.values()].slice(-30);
    const activeId=(local?.activeId && merged.has(local.activeId))?local.activeId:
      (remote?.activeId && merged.has(remote.activeId))?remote.activeId:'';
    const needsSync=localDesigns.some(item=>{
      const cloud=remoteDesigns.find(entry=>entry.id===item.id);
      return !cloud || Date.parse(item.updatedAt||0)>Date.parse(cloud.updatedAt||0);
    });
    return {version:1,designs,activeId,needsSync};
  }
  async function writeStoredState() {
    const payload={version:1,designs:designs.slice(-30),activeId:activeDesignId};
    try { localStorage.setItem(localStorageKey(),JSON.stringify(payload)); }
    catch (_) { status('Stockage local indisponible sur cet appareil.','error'); }
    try {
      if(window.eluneaWorkspaceSettings?.set){
        const result=await window.eluneaWorkspaceSettings.set(STORE_KEY,payload);
        return result?.cloud===true;
      }
    } catch(error) {
      status('Copie locale conservée. Synchronisation du compte à rétablir : '+(error?.message||'erreur inconnue'),'info');
      return false;
    }
    return false;
  }
  function status(message,tone='info') {
    const node=$('v34ExtensionStatus');
    if(node){node.textContent=message;node.dataset.tone=tone;}
  }
  function setPlan(plan) {
    if (typeof window.eluneaSetRobotPlan !== 'function') {
      status('Le module de schéma Elunea n’est pas disponible. Recharge la page.','error');
      return false;
    }
    window.eluneaSetRobotPlan(plan,plan.source || 'extension');
    window.eluneaV28Arduino?.refresh?.();
    renderCurrent();
    return true;
  }
  function syncBoardInput() {
    const selected=$('v27BoardSelect')?.selectedOptions?.[0];
    const input=$('v34BoardName');
    if(input && selected && selected.value) input.value=safeText(selected.dataset.boardName || selected.textContent.split(' — ')[0],64);
  }

  function buildPanel() {
    const root=$('v27ArduinoDesigner');
    if(!root || $('v34ExtensionsPanel')) return;
    const panel=document.createElement('section');
    panel.className='panel v34-extensions-panel';
    panel.id='v34ExtensionsPanel';
    panel.innerHTML=
      '<div class="panel-head"><div><span class="eyebrow">EXTENSIONS MATÉRIELLES · V34</span><h3>Ajouter des modules à une carte</h3><p class="tiny-note">Ajoute des capteurs, écrans, shields, modules radio ou drivers à un montage créé par Elunea ou à une carte déjà existante. Les broches inconnues restent « à définir ».</p></div></div>'+
      '<div class="v34-design-grid">'+
        '<label>Nom du plan / de la carte<input id="v34DesignName" class="text-control" maxlength="70" placeholder="Ex. Robot mobile — version 2"></label>'+
        '<label>Carte utilisée<input id="v34BoardName" class="text-control" maxlength="64" placeholder="Sélectionne une carte ou saisis son nom"></label>'+
      '</div>'+
      '<div class="v34-design-actions">'+
        '<label>Plans enregistrés<select id="v34DesignSelect" class="select-control"><option value="">Aucun plan enregistré</option></select></label>'+
        '<button type="button" class="btn secondary" id="v34LoadDesign">Charger</button>'+
        '<button type="button" class="btn secondary" id="v34NewDesign">Nouvelle carte / plan</button>'+
        '<button type="button" class="btn primary" id="v34SaveDesign">Enregistrer le plan</button>'+
      '</div>'+
      '<div class="v34-module-grid">'+
        '<label>Catalogue d’extensions<select id="v34ModuleSelect" class="select-control"></select></label>'+
        '<div id="v34ModuleInfo" class="v34-module-info"></div>'+
      '</div>'+
      '<div id="v34ModulePorts" class="v34-port-grid"></div>'+
      '<div class="button-row"><button type="button" class="btn primary" id="v34AddModule">＋ Ajouter au schéma de cette carte</button></div>'+
      '<details class="v34-custom-module"><summary>Créer ma propre extension / carte fille</summary>'+
        '<div class="v34-custom-grid">'+
          '<label>Nom du module<input id="v34CustomName" class="text-control" maxlength="52" placeholder="Ex. Carte relais 4 voies"></label>'+
          '<label>Type<select id="v34CustomType" class="select-control"><option value="sensor">Capteur</option><option value="actuator">Actionneur</option><option value="display">Affichage</option><option value="communication">Communication</option><option value="driver">Driver / alimentation</option><option value="shield">Shield / carte fille</option><option value="component">Autre composant</option></select></label>'+
          '<label>Signaux / broches du module<input id="v34CustomPins" class="text-control" maxlength="100" placeholder="Ex. IN1, IN2, EN, OUT"></label>'+
          '<div id="v34CustomPortMappings" class="v34-port-grid v34-custom-map-grid"></div>'+
          '<label class="v34-custom-notes">Tension, alimentation et précautions<textarea id="v34CustomNotes" class="large-textarea" rows="2" maxlength="500" placeholder="Indique la référence, les tensions, les drivers requis et les précautions."></textarea></label>'+
        '</div>'+
        '<button type="button" class="btn secondary" id="v34AddCustom">Ajouter mon extension personnalisée</button>'+
      '</details>'+
      '<div class="v34-existing-head"><b>Extensions déjà présentes dans le plan</b><span id="v34ExtensionCount" class="tiny-note">0 extension</span></div>'+
      '<div id="v34CurrentExtensions" class="v34-current-list"><p class="tiny-note">Aucune extension ajoutée dans ce plan.</p></div>'+
      '<p id="v34ExtensionStatus" class="tiny-note" role="status">Choisis un plan, sélectionne une extension puis indique les broches de ta carte. Connecte-toi pour retrouver ces plans sur tes autres appareils.</p>'+
      '<p class="tiny-note">Le schéma est une aide de conception, pas une validation électrique automatique. Vérifie la fiche technique, les tensions, le courant, les masses et les broches réellement disponibles avant le câblage ou toute mise sous tension.</p>';
    const catalog=root.querySelector('.v32-board-catalog-tools');
    if(catalog) catalog.insertAdjacentElement('afterend',panel);
    else root.prepend(panel);
    const style=document.createElement('style');
    style.textContent=
      '.v34-extensions-panel{margin:18px 0}.v34-design-grid,.v34-module-grid,.v34-custom-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:12px 0}.v34-design-actions{display:flex;align-items:end;gap:8px;flex-wrap:wrap;margin:12px 0}.v34-design-actions label{flex:1;min-width:220px}.v34-module-info{align-self:end;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;color:var(--muted,#aab4c8);font-size:.9rem}.v34-port-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:10px 0}.v34-port-grid label,.v34-design-grid label,.v34-module-grid label,.v34-custom-grid label{display:grid;gap:6px}.v34-custom-module{margin:14px 0;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px}.v34-custom-grid .v34-custom-notes{grid-column:1/-1}.v34-existing-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px}.v34-current-list{display:grid;gap:8px;margin-top:8px}.v34-current-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px;border:1px solid var(--line,#30394d);border-radius:10px}.v34-current-item small{display:block;color:var(--muted,#aab4c8)}.v34-install-dialog{max-width:min(440px,calc(100vw - 28px));border:1px solid #46516a;border-radius:18px;background:#101626;color:#f4f6fb;padding:22px}.v34-install-dialog::backdrop{background:#050814bb}.v34-install-dialog p{line-height:1.55}.v34-install-dialog button{margin-top:12px}';
    document.head.append(style);
  }

  function populateModuleSelect() {
    const select=$('v34ModuleSelect');
    if(!select || select.dataset.ready==='true') return;
    select.replaceChildren();
    const groups=new Map();
    for(const item of modules){
      if(!groups.has(item.group)){
        const group=document.createElement('optgroup');group.label=item.group;groups.set(item.group,group);select.append(group);
      }
      const option=document.createElement('option');option.value=item.id;option.textContent=item.name;groups.get(item.group).append(option);
    }
    select.dataset.ready='true';
    renderModulePorts();
  }
  function selectedModule() { return modules.find(item=>item.id===$('v34ModuleSelect')?.value) || modules[0]; }
  function renderModulePorts() {
    const item=selectedModule(),root=$('v34ModulePorts'),info=$('v34ModuleInfo');
    if(!root || !item) return;
    root.replaceChildren();
    item.ports.forEach(port=>{
      const label=document.createElement('label');
      label.textContent='Broche carte pour '+port;
      const input=document.createElement('input');
      input.className='text-control';input.type='text';input.maxLength=12;input.placeholder='Ex. D5 (facultatif)';
      input.dataset.modulePort=port;input.setAttribute('aria-label','Broche de la carte reliée à '+port);
      label.append(input);root.append(label);
    });
    if(info) info.textContent=item.notes+' · Signaux : '+item.ports.join(', ')+'. Les alimentations 3V3/5V/GND ne sont pas attribuées automatiquement.';
  }
  function validBoardPin(value) {
    return /^(?:D\d{1,3}|GPIO\d{1,3}|A\d{1,2}|SDA|SCL|SCK|MOSI|MISO|RX\d{0,2}|TX\d{0,2}|CS|SS|INT|RST|CLK|DIN|DO|3V3|5V|GND)$/i.test(value);
  }
  function currentOrBlankPlan() {
    const current=getPlan();
    if(current) return clone(current);
    return blankPlan();
  }
  function appendExtension(definition, assignments, custom=false) {
    const plan=currentOrBlankPlan();
    plan.board=getBoardName() || plan.board;
    plan.components=Array.isArray(plan.components)?plan.components:[];
    plan.connections=Array.isArray(plan.connections)?plan.connections:[];
    plan.warnings=Array.isArray(plan.warnings)?plan.warnings:[];
    if(plan.components.length>=24){status('Limite de 24 composants atteinte pour ce schéma.','error');return false;}
    const componentId=makeId('ext');
    const pins={};
    const unresolved=[];
    for(const port of definition.ports){
      const boardPin=safeText(assignments[port]||'',12).toUpperCase();
      if(boardPin && !validBoardPin(boardPin)){
        status('Broche « '+boardPin+' » non reconnue. Utilise D5, GPIO21, A0, SDA, SCL, etc.','error');return false;
      }
      pins[port]=boardPin || 'à définir';
      if(boardPin){
        plan.connections.push({
          from:{component:'BOARD',pin:boardPin},
          to:{component:componentId,pin:port},
          signal:port,
          wireColor:definition.color || 'green',
          note:'Liaison saisie par le propriétaire du montage.'
        });
      }else unresolved.push(port);
    }
    plan.components.push({
      id:componentId,
      type:safeText(definition.type||'component',28).toLowerCase(),
      name:safeText(definition.name||'Extension personnalisée',52),
      pins,
      notes:'[Extension Elunea] '+safeText(definition.notes||'Brochage à vérifier.',180)
    });
    if(unresolved.length) plan.warnings.unshift(definition.name+': broches carte à définir pour '+unresolved.join(', ')+'.');
    if(definition.notes) plan.warnings.unshift(definition.name+' — '+safeText(definition.notes,180));
    plan.warnings=plan.warnings.slice(0,12);
    if(plan.connections.length>96){status('Limite de 96 liaisons atteinte. Retire des liaisons avant d’ajouter ce module.','error');return false;}
    if(!setPlan(plan)) return false;
    status(definition.name+' ajouté au schéma. Les broches « à définir » ne sont pas connectées.','success');
    return true;
  }
  function renderCurrent() {
    const plan=getPlan(),root=$('v34CurrentExtensions');
    if(!root) return;
    const current=plan?.components?.filter(item=>String(item.id||'').startsWith('ext-')) || [];
    const count=$('v34ExtensionCount');if(count)count.textContent=current.length+' extension(s)';
    root.replaceChildren();
    if(!current.length){const empty=document.createElement('p');empty.className='tiny-note';empty.textContent='Aucune extension ajoutée dans ce plan.';root.append(empty);return;}
    current.forEach(item=>{
      const row=document.createElement('div');row.className='v34-current-item';
      const copy=document.createElement('div');
      const name=document.createElement('b');name.textContent=item.name;
      const detail=document.createElement('small');detail.textContent=Object.entries(item.pins||{}).map(([key,value])=>key+': '+value).join(' · ');
      copy.append(name,detail);
      const remove=document.createElement('button');remove.type='button';remove.className='btn secondary';remove.textContent='Retirer';remove.dataset.removeExtension=item.id;
      row.append(copy,remove);root.append(row);
    });
  }
  async function saveActiveDesign() {
    const plan=currentOrBlankPlan();
    const name=safeText($('v34DesignName')?.value||'',70) || 'Plan '+(plan.board||'Elunea');
    const board=safeText($('v34BoardName')?.value||plan.board||'Carte à préciser',64);
    if(!activeDesignId) activeDesignId=makeId('design');
    const entry={
      id:activeDesignId,name,board,
      plan:{board,goal:safeText(plan.goal||'',260),components:clone(plan.components||[]),connections:clone(plan.connections||[]),actions:clone(plan.actions||[]),warnings:clone(plan.warnings||[]),source:plan.source||'extension'},
      updatedAt:new Date().toISOString()
    };
    const index=designs.findIndex(item=>item.id===activeDesignId);
    if(index>=0) designs[index]=entry; else designs.push(entry);
    designs=designs.slice(-30);
    activeDesignId=entry.id;
    const cloud=await writeStoredState();
    renderDesignSelect();
    status(cloud?'Plan enregistré dans le compte Elunea : il sera disponible après connexion sur tes autres appareils.':'Plan enregistré sur cet appareil. Connecte-toi au même compte Elunea pour le synchroniser entre appareils.','success');
  }
  function renderDesignSelect() {
    const select=$('v34DesignSelect');if(!select)return;
    const selected=activeDesignId || select.value;
    select.replaceChildren();
    const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=designs.length?'Choisir un plan enregistré…':'Aucun plan enregistré';select.append(placeholder);
    designs.slice().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))).forEach(item=>{
      const option=document.createElement('option');option.value=item.id;option.textContent=item.name+' · '+(item.board||'Carte');select.append(option);
    });
    if(designs.some(item=>item.id===selected))select.value=selected;
  }
  function loadDesign() {
    const id=$('v34DesignSelect')?.value;
    const design=designs.find(item=>item.id===id);
    if(!design?.plan){status('Sélectionne un plan existant à charger.','error');return;}
    activeDesignId=design.id;
    $('v34DesignName').value=design.name||'';
    $('v34BoardName').value=design.board||design.plan.board||'';
    const boardSelect=$('v27BoardSelect');
    const match=[...(boardSelect?.options||[])].find(option=>String(option.dataset.boardName||option.textContent).toLowerCase().includes(String(design.board||'').toLowerCase()));
    if(match && boardSelect)boardSelect.value=match.value;
    setPlan(clone(design.plan));
    status('Plan « '+design.name+' » chargé. Tu peux ajouter ou retirer des extensions.','success');
  }
  function newDesign() {
    activeDesignId='';
    const name=safeText($('v34DesignName')?.value||'',70);
    const board=getBoardName() || 'Carte à préciser';
    const plan={board,goal:'Nouveau montage électronique : '+(name||board),components:[],connections:[],actions:[],warnings:['Les références, tensions et brochages doivent être vérifiés avant câblage.'],source:'extension'};
    setPlan(plan);
    if($('v34DesignName') && !name)$('v34DesignName').value='Nouveau plan — '+board;
    status('Nouveau plan créé pour '+board+'. Ajoute des extensions puis enregistre-le.','success');
  }
  function renderCustomPortMappings() {
    const root=$('v34CustomPortMappings'),raw=safeText($('v34CustomPins')?.value||'',100);
    if(!root)return;
    const ports=[...new Set(raw.split(',').map(item=>safeText(item,12).toUpperCase()).filter(Boolean))].slice(0,10);
    root.replaceChildren();
    ports.forEach(port=>{
      const label=document.createElement('label');
      label.textContent='Broche carte pour '+port;
      const input=document.createElement('input');
      input.className='text-control';input.type='text';input.maxLength=12;
      input.placeholder='Ex. D5 (laisser vide si inconnu)';
      input.dataset.customModulePort=port;
      label.append(input);root.append(label);
    });
  }
  function bindPanel() {
    $('v34ModuleSelect')?.addEventListener('change',renderModulePorts);
    $('v34CustomPins')?.addEventListener('input',renderCustomPortMappings);
    $('v34AddModule')?.addEventListener('click',async()=>{
      const item=selectedModule();if(!item)return;
      const assignments={};
      $('v34ModulePorts')?.querySelectorAll('[data-module-port]').forEach(input=>assignments[input.dataset.modulePort]=input.value);
      if(appendExtension(item,assignments))await saveActiveDesign();
    });
    $('v34AddCustom')?.addEventListener('click',async()=>{
      const name=safeText($('v34CustomName')?.value||'',52);
      const portsRaw=safeText($('v34CustomPins')?.value||'',100);
      const ports=[...new Set(portsRaw.split(',').map(item=>safeText(item,12).toUpperCase()).filter(Boolean))].slice(0,10);
      if(!name||!ports.length){status('Indique le nom du module et au moins un signal (ex. IN1, OUT, EN).','error');return;}
      if(ports.some(port=>!/^[A-Z][A-Z0-9_]{0,11}$/.test(port))){status('Un nom de signal contient des caractères non autorisés.','error');return;}
      const definition={name,type:$('v34CustomType')?.value||'component',ports,notes:safeText($('v34CustomNotes')?.value||'',180),color:'green'};
      const assignments={};
      $('v34CustomPortMappings')?.querySelectorAll('[data-custom-module-port]').forEach(input=>assignments[input.dataset.customModulePort]=input.value);
      if(appendExtension(definition,assignments,true)){
        $('v34CustomName').value='';$('v34CustomPins').value='';$('v34CustomNotes').value='';
        await saveActiveDesign();
      }
    });
    $('v34SaveDesign')?.addEventListener('click',saveActiveDesign);
    $('v34LoadDesign')?.addEventListener('click',loadDesign);
    $('v34NewDesign')?.addEventListener('click',newDesign);
    $('v34DesignSelect')?.addEventListener('change',event=>{
      const item=designs.find(entry=>entry.id===event.target.value);
      if(item){$('v34DesignName').value=item.name||'';$('v34BoardName').value=item.board||'';}
    });
    $('v34CurrentExtensions')?.addEventListener('click',async event=>{
      const button=event.target.closest('[data-remove-extension]');
      if(!button)return;
      const plan=getPlan();if(!plan)return;
      const id=button.dataset.removeExtension;
      plan.components=(plan.components||[]).filter(item=>item.id!==id);
      plan.connections=(plan.connections||[]).filter(item=>item.from?.component!==id&&item.to?.component!==id);
      setPlan(plan);
      await saveActiveDesign();
      status('Extension retirée du plan et de ses liaisons.','success');
    });
    $('v27BoardSelect')?.addEventListener('change',async()=>{
      syncBoardInput();
      const plan=getPlan();
      if(plan && $('v34BoardName')?.value){
        plan.board=$('v34BoardName').value;
        setPlan(plan);
        if(activeDesignId)await saveActiveDesign();
      }
    });
  }
  function refreshDesigns(sync=false) {
    const state=readStoredState();
    designs=Array.isArray(state.designs)?state.designs.filter(item=>item&&item.id&&item.plan):[];
    renderDesignSelect();
    const plan=getPlan();
    if(plan?.board && plan.board!=='Carte à préciser' && $('v34BoardName') && !$('v34BoardName').value)$('v34BoardName').value=plan.board;
    renderCurrent();
    if(sync && state.needsSync && $('authDot')?.classList.contains('ok'))void writeStoredState();
  }

  function accountShortcut() {
    const host=document.querySelector('.top-actions');
    if(!host || $('v34AccountShortcut')) return;
    const button=document.createElement('button');
    button.type='button';
    button.className='btn secondary';
    button.id='v34AccountShortcut';
    button.setAttribute('aria-label','Ouvrir la connexion et le compte Elunea');
    const syncLabel=()=>{button.textContent=$('authDot')?.classList.contains('ok')?'Mon compte':'Connexion';};
    syncLabel();
    button.addEventListener('click',()=>{
      if(typeof window.showView==='function')window.showView('settings');
      else document.querySelector('[data-view="settings"]')?.click();
      document.querySelector('[data-settings-tab="account"]')?.click();
      $('authEmail')?.focus();
    });
    host.insertBefore(button,$('v34InstallApp')||$('topSettings')||null);
    if(typeof MutationObserver!=='undefined'){
      const observer=new MutationObserver(syncLabel);
      const label=$('userLabel'),dot=$('authDot');
      if(label)observer.observe(label,{childList:true,characterData:true,subtree:true});
      if(dot)observer.observe(dot,{attributes:true,attributeFilter:['class']});
      window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    }
  }
  function isStandalone() {
    return (window.matchMedia?.('(display-mode: standalone)')?.matches) || navigator.standalone === true;
  }
  function installButton() {
    const host=document.querySelector('.top-actions');
    if(!host || $('v34InstallApp'))return;
    const button=document.createElement('button');
    button.type='button';button.className='btn secondary';button.id='v34InstallApp';button.textContent='Installer Elunea';button.setAttribute('aria-label','Installer Elunea sur cet appareil');
    host.insertBefore(button,$('topSettings')||null);
    if(isStandalone())button.hidden=true;
    const dialog=document.createElement('dialog');
    dialog.className='v34-install-dialog';dialog.id='v34InstallDialog';
    dialog.innerHTML='<form method="dialog"><h2>Installer Elunea</h2><p id="v34InstallHelp"></p><button type="submit" class="btn primary">Fermer</button></form>';
    document.body.append(dialog);
    const openHelp=()=>{
      const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
      const help=$('v34InstallHelp');
      if(help)help.textContent=ios
        ? 'Sur iPhone ou iPad : ouvre cette adresse dans Safari, appuie sur Partager, puis choisis « Sur l’écran d’accueil ». Elunea apparaîtra comme une application.'
        : 'Dans le menu du navigateur (⋮ ou Partager), choisis « Installer Elunea » ou « Ajouter à l’écran d’accueil ». Sur ordinateur, Chrome et Edge proposent aussi l’installation depuis la barre d’adresse.';
      if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
    };
    button.addEventListener('click',async()=>{
      if(installPrompt){
        const prompt=installPrompt;installPrompt=null;
        try{
          await prompt.prompt();
          const choice=await prompt.userChoice;
          if(choice?.outcome==='accepted')button.hidden=true;
          else openHelp();
        }catch(_){openHelp();}
      }else openHelp();
    });
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();installPrompt=event;button.hidden=false;
    });
    window.addEventListener('appinstalled',()=>{button.hidden=true;installPrompt=null;});
  }
  function init() {
    buildPanel();
    accountShortcut();
    installButton();
    populateModuleSelect();
    bindPanel();
    refreshDesigns();
    window.addEventListener('elunea:workspace-loaded',refreshDesigns);
    window.addEventListener('elunea:robot-plan-updated',()=>{
      const plan=getPlan();
      if(plan?.board && $('v34BoardName'))$('v34BoardName').value=plan.board;
      renderCurrent();
    });
    window.addEventListener('elunea:workspace-settings-changed',event=>{
      if(event.detail?.key===STORE_KEY)refreshDesigns();
    });
    if($('v34BoardName') && !$('v34BoardName').value)syncBoardInput();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.eluneaArduinoExtensions={list:()=>clone(designs),modules:()=>clone(modules),refresh:refreshDesigns,save:saveActiveDesign,load:loadDesign};
})();