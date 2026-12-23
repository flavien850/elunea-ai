/* Elunea V32 — Arduino IDE sans pont local ni installation additionnelle.
 * Le catalogue est lu depuis les index publics Arduino Boards Manager.
 * Le firmware est exporté en sketch .ino/.zip ; compilation et téléversement restent dans Arduino IDE.
 */
(() => {
  'use strict';

  const SOURCES = [
    {label:'Arduino officiel',url:'https://downloads.arduino.cc/packages/package_index.json'},
    {label:'Espressif ESP32',url:'https://espressif.github.io/arduino-esp32/package_esp32_index.json'},
    {label:'ESP8266',url:'https://arduino.esp8266.com/stable/package_esp8266com_index.json'},
    {label:'Raspberry Pi Pico · Earle Philhower',url:'https://cdn.jsdelivr.net/gh/earlephilhower/arduino-pico@master/package/package_pico_index.template.json'},
    {label:'STM32duino',url:'https://cdn.jsdelivr.net/gh/stm32duino/BoardManagerFiles@main/package_stmicroelectronics_index.json'},
    {label:'Adafruit',url:'https://adafruit.github.io/arduino-board-index/package_adafruit_index.json'},
    {label:'Seeed Studio',url:'https://files.seeedstudio.com/arduino/package_seeeduino_boards_index.json'},
    {label:'SparkFun',url:'https://raw.githubusercontent.com/sparkfun/Arduino_Boards/main/IDE_Board_Manager/package_sparkfun_index.json'}
  ];

  const FALLBACK = [
    ['Arduino Uno R3','arduino','avr','Arduino AVR Boards'],
    ['Arduino Nano classique','arduino','avr','Arduino AVR Boards'],
    ['Arduino Mega 2560','arduino','avr','Arduino AVR Boards'],
    ['Arduino Nano Every','arduino','megaavr','Arduino megaAVR Boards'],
    ['Arduino Due','arduino','sam','Arduino SAM Boards'],
    ['Arduino UNO R4 Minima','arduino','renesas_uno','Arduino UNO R4 Boards'],
    ['Arduino UNO R4 WiFi','arduino','renesas_uno','Arduino UNO R4 Boards'],
    ['Arduino Nano 33 BLE','arduino','mbed_nano','Arduino Mbed OS Nano Boards'],
    ['Arduino Nano RP2040 Connect','arduino','mbed_nano','Arduino Mbed OS Nano Boards'],
    ['Arduino GIGA R1 WiFi','arduino','mbed_giga','Arduino Mbed OS GIGA Boards'],
    ['Arduino Nano 33 IoT','arduino','samd','Arduino SAMD Boards'],
    ['Raspberry Pi Pico','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['Raspberry Pi Pico W','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['Raspberry Pi Pico 2','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['Raspberry Pi Pico 2W','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['Adafruit Feather RP2040','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['Adafruit Feather RP2040 SCORPIO','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['SparkFun Pro Micro RP2040','rp2040','rp2040','Raspberry Pi Pico/RP2040/RP2350'],
    ['Nucleo-144','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Nucleo-64','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Nucleo-32','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Discovery','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Eval','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32F0 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32F1 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32F2 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32F3 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32F4 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32F7 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32G0 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32G4 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32H7 Series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32L0 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32L1 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32L4 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32L5 series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['Generic STM32WB series','STMicroelectronics','stm32','STM32 MCU based boards'],
    ['NodeMCU 1.0 ESP-12E','esp8266','esp8266','ESP8266 Boards'],
    ['ESP32 Dev Module','esp32','esp32','esp32'],
    ['ESP32-C3 Dev Module','esp32','esp32','esp32'],
    ['ESP32-S3 Dev Module','esp32','esp32','esp32'],
    ['ESP32-C6 Dev Module','esp32','esp32','esp32']
  ].map(([name,packageName,architecture,platformName]) => ({
    id:[packageName,architecture,platformName,name].join('|'),
    name,packageName,architecture,platformName,maintainer:packageName,
    version:'catalogue de secours',source:'Catalogue intégré'
  }));

  const byId = id => document.getElementById(id);
  const select = () => byId('v27BoardSelect');
  let catalogue = [];
  let sourcesLoaded = [];
  let loading = false;
  let preparedDownloadUrl = null;

  function status(message,tone='info') {
    const node=byId('v32BoardCatalogStatus');
    if(node){node.textContent=message;node.dataset.tone=tone;}
  }

  function compareVersion(a,b) {
    const left=String(a||'0').split(/[+-]/)[0].split('.').map(x=>Number.parseInt(x,10)||0);
    const right=String(b||'0').split(/[+-]/)[0].split('.').map(x=>Number.parseInt(x,10)||0);
    for(let i=0;i<Math.max(left.length,right.length);i++){
      const delta=(left[i]||0)-(right[i]||0);
      if(delta)return delta;
    }
    return String(a).localeCompare(String(b));
  }

  function boardsFromIndex(data,sourceLabel) {
    const packages=Array.isArray(data?.packages)?data.packages:[];
    const latest=new Map();
    for(const pkg of packages){
      if(!pkg||!Array.isArray(pkg.platforms))continue;
      for(const platform of pkg.platforms){
        if(!platform||!platform.architecture||!Array.isArray(platform.boards))continue;
        const key=[pkg.name,platform.architecture,platform.name].join('|');
        const candidate={pkg,platform};
        const previous=latest.get(key);
        if(!previous||compareVersion(platform.version,previous.platform.version)>0)latest.set(key,candidate);
      }
    }
    const items=[];
    for(const {pkg,platform} of latest.values()){
      for(const board of platform.boards){
        const name=typeof board==='string'?board:String(board?.name||'').trim();
        if(!name)continue;
        const item={
          id:[pkg.name,platform.architecture,platform.name,name].join('|'),
          name,
          packageName:String(pkg.name||''),
          architecture:String(platform.architecture||''),
          platformName:String(platform.name||'Plateforme Arduino'),
          maintainer:String(pkg.maintainer||pkg.name||sourceLabel),
          version:String(platform.version||''),
          source:sourceLabel
        };
        items.push(item);
      }
    }
    return items;
  }

  async function fetchIndex(source) {
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try {
      const response=await fetch(source.url,{method:'GET',mode:'cors',cache:'no-store',credentials:'omit',signal:controller.signal});
      if(!response.ok)throw new Error('HTTP '+response.status);
      const data=await response.json();
      const boards=boardsFromIndex(data,source.label);
      if(!boards.length)throw new Error('aucune carte décrite dans cet index');
      return boards;
    } catch(error) {
      if(error?.name==='AbortError')throw new Error('délai dépassé après 12 secondes');
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  function mergeBoards(groups) {
    const map=new Map();
    for(const group of groups){
      for(const board of group){
        const key=board.id.toLowerCase();
        if(!map.has(key))map.set(key,board);
      }
    }
    return [...map.values()].sort((a,b)=>
      (a.maintainer+' '+a.platformName+' '+a.name).localeCompare(
        b.maintainer+' '+b.platformName+' '+b.name,'fr',{sensitivity:'base'}
      )
    );
  }

  function selectedId() {
    return select()?.value||'';
  }

  function renderBoards() {
    const node=select();
    if(!node)return;
    const previous=selectedId();
    const query=(byId('v32BoardSearch')?.value||'').trim().toLocaleLowerCase('fr');
    const filtered=catalogue.filter(board=>{
      if(!query)return true;
      return [board.name,board.maintainer,board.platformName,board.architecture,board.packageName]
        .join(' ').toLocaleLowerCase('fr').includes(query);
    });
    const first=document.createElement('option');
    first.value='';
    first.textContent=query?'Choisir parmi les résultats…':'Choisir une carte du catalogue Arduino IDE…';
    const options=[first];
    const groups=new Map();
    for(const board of filtered){
      const label=board.maintainer||board.packageName||'Autres fabricants';
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label).push(board);
    }
    for(const [label,boards] of groups){
      const group=document.createElement('optgroup');
      group.label=label;
      for(const board of boards){
        const option=document.createElement('option');
        option.value=board.id;
        option.textContent=board.name+' — '+board.platformName+' · '+board.architecture;
        option.dataset.boardName=board.name;
        option.dataset.package=board.packageName;
        option.dataset.architecture=board.architecture;
        option.dataset.platform=board.platformName;
        option.dataset.maintainer=board.maintainer;
        option.dataset.version=board.version;
        options.push(option);
        group.appendChild(option);
      }
      if(group.childElementCount)options.push(group);
    }
    node.replaceChildren(...options);
    if(previous&&catalogue.some(board=>board.id===previous)&&filtered.some(board=>board.id===previous)){
      node.value=previous;
    }
    const detail=byId('v32BoardCount');
    if(detail)detail.textContent=filtered.length.toLocaleString('fr-FR')+' carte(s) affichée(s) sur '+catalogue.length.toLocaleString('fr-FR')+' dans le catalogue chargé.';
    updateExportButton();
  }

  function updateExportButton() {
    const button=byId('v32ExportFirmware');
    if(button)button.disabled=!selectedId();
    const hiddenFqbn=byId('v25BridgeFqbn');
    if(hiddenFqbn)hiddenFqbn.value='';
  }

  function selectedBoard() {
    const node=select();
    const option=node?.selectedOptions?.[0];
    if(!option||!option.value)return null;
    return {
      name:option.dataset.boardName||option.textContent.split(' — ')[0],
      packageName:option.dataset.package||'',
      architecture:option.dataset.architecture||'',
      platformName:option.dataset.platform||'',
      maintainer:option.dataset.maintainer||'',
      version:option.dataset.version||''
    };
  }

  async function loadCatalog(extraSources=[]) {
    if(loading)return;
    loading=true;
    const search=byId('v32BoardSearch');
    const refresh=byId('v32RefreshCatalog');
    if(refresh)refresh.disabled=true;
    if(search)search.disabled=false;
    catalogue=mergeBoards([FALLBACK]);
    renderBoards();
    status('Catalogue de base prêt ('+catalogue.length+' cartes). Chargement des catalogues fabricants en arrière-plan…');
    const sources=[...SOURCES,...extraSources];
    const results=await Promise.allSettled(sources.map(fetchIndex));
    const groups=[];
    const ok=[];
    const failed=[];
    results.forEach((result,index)=>{
      if(result.status==='fulfilled'){
        groups.push(result.value);
        ok.push(sources[index].label);
      }else{
        failed.push(sources[index].label+': '+String(result.reason?.message||result.reason||'échec'));
      }
    });
    groups.push(FALLBACK);
    catalogue=mergeBoards(groups);
    sourcesLoaded=ok;
    renderBoards();
    const fallbackOnly=ok.length===0;
    const message=fallbackOnly
      ? 'Les index en ligne sont inaccessibles depuis ce navigateur. Catalogue de secours chargé ('+catalogue.length+' entrées) ; ajoute un index accessible en HTTPS pour compléter.'
      : catalogue.length+' cartes chargées depuis '+ok.length+' index. '+(failed.length?failed.length+' index non accessibles (voir le détail).':'Tous les index configurés ont répondu.');
    status(message,fallbackOnly?'warning':'success');
    const detail=byId('v32BoardSources');
    if(detail)detail.textContent='Index chargés :\n'+(ok.join('\n')||'Aucun')+'\n\nIndex non accessibles :\n'+(failed.join('\n')||'Aucun');
    if(refresh)refresh.disabled=false;
    if(search)search.disabled=false;
    loading=false;
  }

  function readCustomSources() {
    try{
      const saved=JSON.parse(localStorage.getItem('eluneaV32BoardIndexes')||'[]');
      return Array.isArray(saved)?saved.filter(item=>item&&typeof item.url==='string'&&item.url.startsWith('https://')):[];
    }catch(_){return [];}
  }

  async function addCustomIndex() {
    const input=byId('v32BoardIndexUrl');
    const raw=input?.value.trim();
    if(!raw)return status('Colle d’abord l’URL HTTPS de l’index Boards Manager.','warning');
    let url;
    try{url=new URL(raw);}catch(_){return status('URL invalide.','error');}
    if(url.protocol!=='https:')return status('Pour la sécurité, seuls les index HTTPS sont acceptés.','error');
    const source={label:'Catalogue ajouté · '+url.hostname,url:url.href};
    status('Lecture du catalogue '+url.hostname+'…');
    try{
      const boards=await fetchIndex(source);
      const old=readCustomSources().filter(item=>item.url!==url.href);
      old.push(source);
      try{localStorage.setItem('eluneaV32BoardIndexes',JSON.stringify(old));}catch(_){}
      catalogue=mergeBoards([catalogue,boards]);
      renderBoards();
      const detail=byId('v32BoardSources');
      if(detail)detail.textContent+=' \n'+source.label+' : '+boards.length+' carte(s).';
      status(boards.length+' carte(s) ajoutée(s) depuis '+url.hostname+'.','success');
      if(input)input.value='';
    }catch(error){
      status('Impossible de lire cet index dans le navigateur : '+String(error.message||error)+'. Vérifie son URL et ses autorisations CORS.','error');
    }
  }

  function downloadBlob(blob,filename,output) {
    if(preparedDownloadUrl)URL.revokeObjectURL(preparedDownloadUrl);
    preparedDownloadUrl=URL.createObjectURL(blob);
    let anchor=byId('v32ExportDownloadLink');
    if(!anchor) {
      anchor=document.createElement('a');
      anchor.id='v32ExportDownloadLink';
      anchor.className='btn secondary';
      anchor.style.display='inline-flex';
      if(output)output.insertAdjacentElement('afterend',anchor);
      else byId('v32ExportFirmware')?.insertAdjacentElement('afterend',anchor);
    }
    anchor.href=preparedDownloadUrl;
    anchor.download=filename;
    anchor.textContent='Télécharger le fichier préparé';
    anchor.hidden=false;
    try{anchor.click();}catch(_){}
    return anchor;
  }

  async function exportFirmware() {
    const board=selectedBoard();
    if(!board)throw new Error('Choisis d’abord une carte dans le catalogue.');
    const button=byId('v32ExportFirmware');
    const output=byId('v32ExportStatus');
    if(button){button.disabled=true;button.textContent='Préparation du sketch…';}
    try{
      const response=await fetch('./firmware/universal_robot/universal_robot.ino',{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)throw new Error('Firmware indisponible (HTTP '+response.status+').');
      const original=await response.text();
      const header=[
        '// Firmware universel Elunea — export Arduino IDE',
        '// Carte sélectionnée dans Elunea : '+board.name,
        '// Fabricant : '+board.maintainer,
        '// Plateforme : '+board.platformName+' ('+board.packageName+':'+board.architecture+')',
        '// Version du catalogue : '+board.version,
        '// Dans Arduino IDE, sélectionne la carte cible et le port dans la barre supérieure.',
        '// Elunea ne lance aucun installateur et ne modifie pas les fichiers de ton ordinateur.',
        ''
      ].join('\n');
      const sketch=header+original;
      const readme=[
        'ELUNEA — SKETCH ARDUINO IDE',
        '',
        'Carte choisie dans Elunea : '+board.name,
        'Fabricant : '+board.maintainer,
        'Plateforme : '+board.platformName+' ('+board.packageName+':'+board.architecture+')',
        '',
        'UTILISATION',
        '1. Extrais le dossier EluneaUniversalRobot.',
        '2. Ouvre EluneaUniversalRobot.ino avec Arduino IDE.',
        '3. Dans Arduino IDE, choisis la carte cible '+board.name+' et le port USB approprié.',
        '4. Clique sur Vérifier pour compiler, puis sur Téléverser pour programmer la carte.',
        '',
        'AUCUN OUTIL SUPPLÉMENTAIRE',
        'Elunea n’installe ni Python, ni Arduino CLI séparé, ni pont local, ni bibliothèque.',
        'La compilation dans Arduino IDE nécessite toutefois que le cœur de carte correspondant soit déjà disponible dans ton IDE.',
        'Le firmware exporté utilise le transport USB/UART par défaut. Les options BLE demandent leurs bibliothèques respectives si tu les actives manuellement.',
        '',
        'IMPORTANT',
        'Débranche les moteurs et leurs alimentations pendant le premier téléversement.',
        'Les commandes moteur restent limitées à ±30 % et nécessitent un driver externe et un arrêt d’urgence matériel.'
      ].join('\n');
      if(window.JSZip){
        try {
          const zip=new window.JSZip();
          const folder=zip.folder('EluneaUniversalRobot');
          folder.file('EluneaUniversalRobot.ino',sketch);
          folder.file('LISEZ-MOI.txt',readme);
          const blob=await zip.generateAsync({type:'blob'});
          downloadBlob(blob,'EluneaUniversalRobot-'+board.name.replace(/[^A-Za-z0-9_-]+/g,'-')+'.zip',output);
          if(output)output.textContent='Archive ZIP prête pour '+board.name+'. Si le téléchargement ne démarre pas automatiquement, utilise le lien « Télécharger le fichier préparé » ci-dessous.';
        } catch(zipError) {
          downloadBlob(new Blob([sketch],{type:'text/plain;charset=utf-8'}),'EluneaUniversalRobot.ino',output);
          if(output)output.textContent='La création du ZIP a échoué. Le fichier .ino simple est prêt ; utilise le lien « Télécharger le fichier préparé » ci-dessous.';
        }
      }else{
        downloadBlob(new Blob([sketch],{type:'text/plain;charset=utf-8'}),'EluneaUniversalRobot.ino',output);
        if(output)output.textContent='Fichier .ino prêt pour '+board.name+'. Si le téléchargement ne démarre pas automatiquement, utilise le lien « Télécharger le fichier préparé » ci-dessous.';
      }
      status('Firmware exporté pour '+board.name+'. La compilation et le téléversement se font directement dans Arduino IDE.','success');
    }finally{
      if(button){button.disabled=!selectedId();button.textContent='Préparer le firmware pour Arduino IDE';}
    }
  }

  function init() {
    const search=byId('v32BoardSearch');
    search?.addEventListener('input',renderBoards);
    byId('v32RefreshCatalog')?.addEventListener('click',()=>loadCatalog(readCustomSources()));
    byId('v32AddBoardIndex')?.addEventListener('click',addCustomIndex);
    byId('v32ExportFirmware')?.addEventListener('click',()=>exportFirmware().catch(error=>{
      const output=byId('v32ExportStatus');
      if(output)output.textContent=error.message;
      status(error.message,'error');
    }));
    select()?.addEventListener('change',()=>{
      if(preparedDownloadUrl){URL.revokeObjectURL(preparedDownloadUrl);preparedDownloadUrl=null;}
      byId('v32ExportDownloadLink')?.remove();
      updateExportButton();
      const board=selectedBoard();
      const output=byId('v32ExportStatus');
      if(output)output.textContent=board
        ? 'Carte cible : '+board.name+'. Le programme sera exporté pour ouverture dans Arduino IDE.'
        : 'Choisis une carte avant de préparer le firmware.';
    });
    loadCatalog(readCustomSources());
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();

  window.eluneaBoardCatalog={refresh:()=>loadCatalog(readCustomSources()),getBoards:()=>catalogue.slice()};
})();