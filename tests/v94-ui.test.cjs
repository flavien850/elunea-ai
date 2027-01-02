'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');
const app=read('elunea-v14.js');
const gateway=read('supabase/functions/ai-gateway-v13/index.ts');
const ui=read('elunea-v95-ui.js');
const css=read('elunea-v95-ui.css');
const oldUi=read('elunea-v94-ui.js');
const sw=read('sw.js');
const wf=read('.github/workflows/elunea-validation.yml');

test('ELUNEA home uses the approved brand, greeting and message composer',()=>{
 assert.ok(ui.includes('<div class="v95-wordmark">ELUNEA</div>'));
 assert.ok(ui.includes('Bonjour, que souhaites-tu faire'));
 assert.ok(ui.includes('id="v95HomeInput"'));
 assert.ok(ui.includes('id="v95SendBtn"'));
 assert.ok(ui.includes('id="v95DeepAnalysis"'));
 assert.ok(!ui.includes('>Lunéa<'));
});

test('home shows exactly the two approved shortcuts: Discuter and Programmer',()=>{
 assert.ok(ui.includes('<strong>Discuter</strong>'));
 assert.ok(ui.includes('<strong>Programmer</strong>'));
 assert.equal((ui.match(/class="v95-shortcut"/g)||[]).length,2);
 assert.ok(ui.includes('data-view="chat"'));
 assert.ok(ui.includes('data-view="studio"'));
 assert.ok(!/data-view="team"|data-view="library"|data-view="projects"|data-view="devices"/.test(ui));
});

test('home message is handed to the persistent Chat send action',()=>{
 assert.ok(ui.includes("chat.value=prompt"));
 assert.ok(ui.includes("send.click()"));
 assert.ok(ui.includes("$('chatMode')"));
 assert.ok(ui.includes("v95DeepAnalysis"));
});

test('voice dictation fills the composer and leaves sending under user control',()=>{
 assert.ok(ui.includes('window.SpeechRecognition||window.webkitSpeechRecognition'));
 assert.ok(ui.includes('navigator.mediaDevices.getUserMedia'));
 assert.ok(ui.includes('recognition.onresult'));
 assert.ok(ui.includes('input.value=transcript'));
 assert.ok(ui.includes('relis ton message puis envoie-le'));
 const start=ui.indexOf('recognition.onend=');
 const end=ui.indexOf('recognition.start()',start);
 assert.ok(start>=0&&end>start);
 assert.ok(!ui.slice(start,end).includes('send.click()'));
});

test('attachments use the existing chat attachment pipeline',()=>{
 assert.ok(ui.includes("$('attachTextBtn')?.click()"));
 assert.ok(ui.includes('chatFileInput'));
 assert.ok(ui.includes('v95FileSummary'));
});

test('top navigation retains Atelier, History drawer and Settings',()=>{
 assert.ok(ui.includes("dataset.view='atelier'"));
 assert.ok(ui.includes("$('sidebarToggle')"));
 assert.ok(ui.includes("$('topSettings')"));
 assert.ok(oldUi.includes('v94HistoryDrawer'));
 assert.ok(oldUi.includes('v94HistorySearch'));
 assert.ok(css.includes('#screen-atelier.active{display:block!important'));
 assert.ok(css.includes('.v95-nav [data-view="atelier"]'));
});

test('Programmer keeps the code editor and connects it to ELUNEA chat',()=>{
 assert.ok(ui.includes('Programmer'));
 assert.ok(ui.includes('studio-files'));
 assert.ok(ui.includes('artifactEditor'));
 assert.ok(ui.includes('v95CodeAsk'));
 assert.ok(ui.includes('Assistant de programmation ELUNEA'));
 assert.ok(ui.includes('sendMessage'));
});

test('V95 assets are linked and included in the offline cache',()=>{
 assert.ok(html.includes('elunea-build-current" content="v95-elunea-approved-home'));
 assert.ok(html.includes('elunea-v95-ui.js?v=95.0'));
 assert.ok(html.includes('elunea-v95-ui.css?v=95.0'));
 assert.ok(sw.includes('elunea-v95-ui.js?v=95.0'));
 assert.ok(sw.includes('elunea-v95-ui.css?v=95.0'));
 assert.ok(sw.includes("const CACHE='elunea-v98-watch-music'"));
});

test('V96 keeps the approved home unchanged and adds no home shortcuts',()=>{
 assert.equal((ui.match(/class="v95-shortcut"/g)||[]).length,2);
 assert.ok(ui.includes('<div class="v95-wordmark">ELUNEA</div>'));
 assert.ok(html.includes('name="elunea-build-v96" content="v96-agent-control"'));
 assert.ok(html.includes('elunea-v96-agent-control.js?v=96.0'));
 assert.ok(html.includes('elunea-v96-agent-control.css?v=96.0'));
 assert.ok(wf.includes('node --check elunea-v96-agent-control.js'));
});

test('V96 exposes only allowlisted, user-confirmed site and device actions',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('function sanitizeAction(raw)'));
 assert.ok(agent.includes('window.eluneaAgentControl'));
 assert.ok(agent.includes('connect_bluetooth'));
 assert.ok(agent.includes('connect_usb'));
 assert.ok(agent.includes('open_camera'));
 assert.ok(agent.includes('stop_device'));
 assert.ok(agent.includes('wifiDeviceAdapter:false'));
 assert.ok(!agent.includes("case 'delete_project'"));
 assert.ok(!agent.includes("case 'connect_wifi'"));
 assert.ok(app.includes('window.eluneaAgentControl.extract(content)'));
 assert.ok(app.includes('window.eluneaAgentControl.executeAction(action)'));
});

test('Simple chat automatically delegates to enabled specialists and returns one controlled Elunea answer',()=>{
 assert.ok(app.includes("const automaticCollectiveMode=requestedMode==='chat'&&simpleGuidedMode&&getSelectedAgents().length>0;"));
 assert.ok(app.includes("const mode=automaticCollectiveMode?'team':autoDeepThinking?'analysis':requestedMode;"));
 assert.ok(app.includes("!hasPendingMultimodal&&!automaticCollectiveMode"));
 assert.ok(app.includes("Elunea · Réponse unique du collectif"));
 assert.ok(app.includes("result.orchestration?.distinctModelsUsed"));
 assert.ok(app.includes("result.orchestration?.successfulRoles"));
 assert.ok(app.includes("Décris simplement ton objectif. Elunea choisit les spécialistes"));
 assert.ok(app.includes("['cross_checked','reviewed_with_caveats'].includes(result.verification?.status)"));
 assert.equal((ui.match(/class="v95-shortcut"/g)||[]).length,2);
});

test('Elunea coordinator automatically selects only relevant specialist roles',()=>{
 assert.ok(gateway.includes('function parseCoordinatorPlan(raw:string,agents:any[])'));
 assert.ok(gateway.includes('parsed.selected_roles'));
 assert.ok(gateway.includes('.slice(0,4)'));
 assert.ok(gateway.includes('Choisis uniquement les spécialistes qui apportent une valeur réelle'));
 assert.ok(gateway.includes('if(coordinatorPlan?.selectedRoles?.length)'));
 assert.ok(gateway.includes('selectedRoleNames:agents.map'));
 assert.ok(gateway.includes('fallbackAgents.length?fallbackAgents:agents.slice(0,Math.min(2,agents.length))'));
});

test('V96 never auto-runs actions and stores their result with the conversation',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('Elunea demande ton autorisation'));
 assert.ok(agent.includes('Autoriser une fois'));
 assert.ok(agent.includes('data-elunea-agent-decision="deny"'));
 assert.ok(app.includes("button.addEventListener('click', async () =>"));
 assert.ok(app.includes("action.status = 'done'"));
 assert.ok(app.includes('saveCurrentChatToCloud(chatId)'));
 assert.ok(app.includes('syncChatIds = [...new Set([targetChat.id, destinationChatId])]'));
});

test('V96 capability context distinguishes browser support from Wi-Fi device access',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('navigator.mediaDevices?.getUserMedia'));
 assert.ok(agent.includes('navigator.bluetooth?.requestDevice'));
 assert.ok(agent.includes('navigator.serial?.requestPort'));
 assert.ok(agent.includes('aucun adaptateur générique'));
 assert.ok(sw.includes("'./elunea-v96-agent-control.js?v=96.0'"));
});

test('V96 camera opens in chat, captures locally and only analyzes after an explicit click',()=>{
 const agent=read('elunea-v96-agent-control.js');
 const css=read('elunea-v96-agent-control.css');
 assert.ok(agent.includes('function openCameraPanel()'));
 assert.ok(agent.includes("navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})"));
 assert.ok(agent.includes("eluneaAgentCameraCapture"));
 assert.ok(agent.includes("eluneaAgentCameraAnalyze"));
 assert.ok(agent.includes("window.eluneaV44Gateway"));
 assert.ok(agent.includes("Aucune image n’est envoyée avant ton clic sur"));
 assert.ok(agent.includes("window.addEventListener('pagehide',closeCameraPanel)"));
 assert.ok(agent.includes("['cross_checked','reviewed_with_caveats'].includes(result.verification?.status)"));
 assert.ok(agent.includes("event.key==='Escape'"));
 assert.ok(css.includes('.elunea-agent-camera-backdrop'));
 assert.ok(!agent.includes("window.showView?.('devices');await window.v14StartCamera()"));
});

test('Bluetooth AI context identifies only the active authorized UART/NUS device',()=>{
 const serial=read('elunea-v14-serial.js');
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(serial.includes('getConnectionInfo: () =>'));
 assert.ok(serial.includes('v14BleDevice?.name'));
 assert.ok(serial.includes('Bluetooth LE · UART/NUS'));
 assert.ok(agent.includes('recentDeviceTelemetry'));
 assert.ok(agent.includes('getConnectionInfo?.()'));
 assert.ok(agent.includes('digitalPins:pinList(hardware?.digitalPins)'));
 assert.ok(agent.includes('analogPins:pinList(hardware?.analogPins,48)'));
 assert.ok(agent.includes('tous les rôles IA reçoivent le même état matériel'));
 assert.ok(agent.includes('Le BLE pris en charge est le profil UART/NUS configuré'));
});

test('The default ELUNEA collective exposes eight enabled specialist roles',()=>{
 const defaults=app.slice(app.indexOf('const DEFAULT_AGENTS = ['),app.indexOf('];',app.indexOf('const DEFAULT_AGENTS = ['))+2);
 for(const role of ["Nova","Plume","Forge","Pixel","Vector","Motion","Sonar","Sentinel"])assert.ok(defaults.includes("name:'"+role+"'"));
 assert.equal((defaults.match(/enabled:true/g)||[]).length,8);
 assert.ok(defaults.includes('objets connectés'));
 assert.ok(defaults.includes('mesures de capteurs'));
 assert.ok(defaults.includes('véritable maillage généré'));
});

test('Bluetooth sensor context keeps numeric readings only and drops device text payloads',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('/^-?\\d+(?:\\.\\d+)?$/'));
 assert.ok(agent.includes('Number.isFinite(numericValue)'));
 assert.ok(!agent.includes("type==='error'"));
 assert.ok(agent.includes('.slice(-12):[]'));
 assert.ok(agent.includes('recentDeviceTelemetry:freshTelemetry'));
});

test('Settings can enable all eight collaborating specialists without changing the home',()=>{
 assert.ok(html.includes('id="enableAllAgents"'));
 assert.ok(app.includes("$('enableAllAgents').onclick"));
 assert.ok(app.includes("roles.forEach(agent=>{agent.enabled=true;})"));
 assert.ok(app.includes("renderAgents();renderSettingsAgents();"));
 assert.equal((ui.match(/class="v95-shortcut"/g)||[]).length,2);
});

test('Hardware details and sensor telemetry are sent only for hardware-related requests',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('function systemPrompt(context)'));
 assert.ok(agent.includes('const deviceIntent='));
 assert.ok(agent.includes('state.recentDeviceTelemetry=[]'));
 assert.ok(agent.includes('state.deviceDataSharing='));
 assert.ok(app.includes("const agentControlSystem = window.eluneaAgentControl?.systemPrompt?.(requestHistory) || ''"));
 assert.equal(app.split('+agentControlSystem+robotPlanSystem').length-1,4);
});

test('V96 shares hardware context only for the latest explicit request and fresh connected telemetry',()=>{
 const source=read('elunea-v96-agent-control.js');
 let now=Date.now();
 class FakeDate extends Date {
  constructor(...args){super(...(args.length?args:[now]));}
  static now(){return now;}
 }
 let connected=true;
 const listeners={};
 const windowMock={
  isSecureContext:true,
  addEventListener(name,handler){listeners[name]=handler;},
  eluneaHardware:{
   isConnected(){return connected;},
   getCapabilities(){return {board:'Test board',protocol:'ELUNEA/2',commands:['READ']};},
   getConnectionInfo(){return {connected,transport:'USB/UART',board:'Test board'};}
  },
  eluneaBridge:{isConnected(){return false;}}
 };
 vm.runInNewContext(source,{
  window:windowMock,
  document:{getElementById(){return null;}},
  navigator:{mediaDevices:{getUserMedia(){}},bluetooth:{requestDevice(){}},serial:{requestPort(){}}},
  Date:FakeDate,
  console
 },{timeout:1000});
 const api=windowMock.eluneaAgentControl;
 const readState=prompt=>{
  const marker='CAPACITÉS RÉELLES DE CETTE SESSION ELUNEA (état instantané) :\n';
  const start=prompt.indexOf(marker);
  assert.notEqual(start,-1);
  const jsonStart=start+marker.length;
  const end=prompt.indexOf('\nTu peux proposer des actions',jsonStart);
  return JSON.parse(prompt.slice(jsonStart,end));
 };
 listeners['elunea:device-response']({detail:{type:'sensor',mode:'analog',pin:'A0',value:'512'}});
 const mixed=api.systemPrompt([
  {role:'user',content:'Lis le capteur A0 et donne sa valeur.'},
  {role:'assistant',content:'Mesure reçue.'},
  {role:'user',content:'Que penses-tu de ma carte bancaire ?'}
 ]);
 const mixedState=readState(mixed);
 assert.equal(mixedState.recentDeviceTelemetry.length,0);
 assert.equal(mixedState.connectedBoard.connectionAvailable,true);
 assert.equal(mixedState.connectedBoard.board,undefined);
 const hardware=readState(api.systemPrompt([{role:'user',content:'Lis le capteur A0.'}]));
 assert.equal(hardware.recentDeviceTelemetry.length,1);
 assert.equal(hardware.recentDeviceTelemetry[0].value,512);
 now+=6*60*1000;
 const stale=readState(api.systemPrompt([{role:'user',content:'Lis le capteur A0.'}]));
 assert.equal(stale.recentDeviceTelemetry.length,0);
 listeners['elunea:device-response']({detail:{type:'sensor',mode:'digital',pin:'D2',value:'1'}});
 listeners['elunea:device-capabilities']();
 const reset=readState(api.systemPrompt([{role:'user',content:'Lis le capteur D2.'}]));
 assert.equal(reset.recentDeviceTelemetry.length,0);
 connected=false;
 const disconnected=readState(api.systemPrompt([{role:'user',content:'Lis le capteur D2.'}]));
 assert.equal(disconnected.connectedBoard,null);
 assert.equal(disconnected.recentDeviceTelemetry.length,0);
});

test('Hardware identifiers are sanitized before being shared with remote AI providers',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('function safeLabel(value,max=100)'));
 assert.ok(agent.includes('deviceName:safeLabel(connection?.deviceName||\'\',100)||null'));
 assert.ok(agent.includes('board:safeLabel(connection?.board||hardware?.board||\'Carte connectée\',100)'));
 assert.ok(agent.includes('commands.slice(0,32).map(item=>safeLabel(String(item),32)'));
});


test('V96 actions require one-time approval or an explicit refusal',()=>{
 const agent=read('elunea-v96-agent-control.js');
 assert.ok(agent.includes('Autoriser une fois'));
 assert.ok(agent.includes('data-elunea-agent-decision="deny"'));
 assert.ok(agent.includes('Elunea demande ton autorisation'));
 assert.ok(agent.includes("action.status==='rejected'"));
 assert.ok(app.includes("button.dataset.eluneaAgentDecision === 'deny'"));
 assert.ok(app.includes("Action refusée. Rien n’a été exécuté."));
 assert.ok(app.includes("['done','rejected','running'].includes(action.status)"));
 assert.ok(!app.includes("action.status === 'done') return;"));
});

test('V97 exposes exactly three main spaces and nests work panels and providers under them',()=>{
 const ui97=read('elunea-v97-three-screen.js');
 const css97=read('elunea-v97-three-screen.css');
 const buildTools=ui97.slice(ui97.indexOf('function buildChatTools'),ui97.indexOf('function updateModeHint'));
 assert.ok(buildTools.includes("let tools=$('v97WorkspaceTools')"));
 assert.ok(buildTools.includes('if(historyButton&&historyButton.parentElement!==tools)'));
 assert.ok(html.includes('name="elunea-build-v97" content="v97-three-screen-workspace"'));
 assert.ok(html.includes('elunea-v97-three-screen.css?v=97.0'));
 assert.ok(html.includes('elunea-v97-three-screen.js?v=97.0'));
 assert.ok(sw.includes('elunea-v97-three-screen.css?v=97.0'));
 assert.ok(sw.includes('elunea-v97-three-screen.js?v=97.0'));
 assert.ok(ui97.includes("const ROOT_VIEWS = new Set(['overview','chat','settings'])"));
 assert.ok(ui97.includes("const WORK_VIEWS = ['team','studio','atelier','library','projects','tasks','music']"));
 assert.ok(ui97.includes("const SETTINGS_VIEWS = ['providers','devices']"));
 assert.ok(ui97.includes("['overview','Accueil'],['chat','Discuter'],['settings','Paramètres']"));
 assert.ok(ui97.includes("section.classList.remove('screen','active')"));
 assert.ok(ui97.includes("section.classList.add('v97-work-panel')"));
 assert.ok(ui97.includes("section.dataset.settingsPanel=name==='providers'?'ai':'devices'"));
 assert.ok(ui97.includes("addTab('permissions','Autorisations')"));
 assert.ok(ui97.includes("function routeView(name)"));
 assert.ok(ui97.includes("if($('v97ReturnToChat'))$('v97ReturnToChat').hidden=true;"));
 assert.ok(ui97.includes("if($('v97ReturnToChat'))$('v97ReturnToChat').hidden=false;"));
 assert.ok(css97.includes('.v97-main-nav'));
 assert.ok(css97.includes('.v97-workspace-tools'));
 assert.ok(css97.includes('.v97-permission-grid'));
});

test('V97 voice home keeps the animated ELUNEA orb and displays the latest assistant reply',()=>{
 const voice=read('elunea-v94-ui.js');
 const ui97=read('elunea-v97-three-screen.js');
 const css97=read('elunea-v97-three-screen.css');
 assert.ok(voice.includes('id="v94LuneaOrb"'));
 assert.ok(voice.includes('<h1 class="v94-home-label">ELUNEA</h1>'));
 assert.ok(voice.includes("labels={idle:'Prête à t’écouter. Touche le logo pour parler.',listening:'ELUNEA t’écoute.'"));
 assert.ok(ui97.includes("const home=$('v94Home')"));
 assert.ok(ui97.includes("id='v97HomeReply'"));
 assert.ok(ui97.includes("messages[messages.length-1]"));
 assert.ok(css97.includes('#screen-overview .v94-lunea-orb'));
 assert.ok(css97.includes('.v97-home-reply'));
});

test('The chat side viewer previews text and structured documents without exposing binary payloads as text',()=>{
 const workspace=read('elunea-v50-chat-workspace.js');
 assert.ok(workspace.includes("new Set(['html','svg','txt','md','csv','tsv','json','jsonc','xml','yaml','yml','sql','scad','pdf','docx','xlsx','pptx'"));
 assert.ok(workspace.includes("if (String(selected.language || '').toLowerCase() === 'base64' && !BINARY_PREVIEWABLE.has(ext))"));
 assert.ok(workspace.includes('Ce fichier binaire ne peut pas être prévisualisé comme du texte.'));
 assert.ok(workspace.includes('Télécharger pour l’ouvrir dans une application adaptée.'));
});

test('V97 adds a 3D option to the generated-file side viewer',()=>{
 const ui97=read('elunea-v97-three-screen.js');
 const workspace=read('elunea-v50-chat-workspace.js');
 assert.ok(ui97.includes('v97Preview3DButton'));
 assert.ok(ui97.includes('eluneaV50ChatWorkspace?.extractArtifacts'));
 assert.ok(ui97.includes("['glb','gltf','stl','obj','ply','fbx','3mf']"));
 assert.ok(ui97.includes('ensureUniversalViewer'));
 assert.ok(ui97.includes('viewer.loadFile'));
 assert.ok(ui97.includes('viewer.loadUrl'));
 assert.ok(workspace.includes('id: \'eluneaChatPreview\''));
 assert.ok(workspace.includes('buildPreviewDocument'));
});

test('V98 local music player exposes phone media controls and the correct GEKO GloryFIT setup',()=>{
 const music=read('elunea-v98-watch-music.js');
 const musicCss=read('elunea-v98-watch-music.css');
 const ui97=read('elunea-v97-three-screen.js');
 assert.ok(html.includes('name="elunea-build-v98" content="v98-local-music-gloryfit-media-session"'));
 assert.ok(html.includes('elunea-v98-watch-music.css?v=98.0'));
 assert.ok(html.includes('elunea-v98-watch-music.js?v=98.0'));
 assert.ok(sw.includes('elunea-v98-watch-music.css?v=98.0'));
 assert.ok(sw.includes('elunea-v98-watch-music.js?v=98.0'));
 assert.ok(ui97.includes("'music'"));
 assert.ok(ui97.includes('data-view="music"'));
 assert.ok(music.includes('navigator.mediaSession'));
 assert.ok(music.includes('setActionHandler(name,handler)'));
 assert.ok(music.includes('nexttrack'));
 assert.ok(music.includes('previoustrack'));
 assert.ok(music.includes('URL.createObjectURL(file)'));
 assert.ok(music.includes('URL.revokeObjectURL(url)'));
 assert.ok(music.includes('GEKO WATCH 2 PRO'));
 assert.ok(music.includes('GloryFIT'));
 assert.ok(!music.includes('navigator.bluetooth.requestDevice'));
 assert.ok(!music.includes('fetch('));
 assert.ok(music.includes('v98OpenChat'));
 assert.ok(music.includes('Un site web ne peut pas allumer la radio Bluetooth à ta place.'));
 assert.ok(music.includes('Les fichiers restent sur cet appareil et ne sont pas envoyés à Elunea.'));
 assert.ok(musicCss.includes('.v98-music-layout'));
});
