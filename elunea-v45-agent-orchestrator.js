/* Elunea V45.2 — clear Arduino-first prompt and AI-guided setup. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);},state={task:null,vision:false,timer:null,fileBusy:false,stopFile:false,improved:'',telemetry:{active:false,pin:null,mode:'A',interval:100,history:[],lastAt:0},rule:{armed:false,running:false,busy:false,lastSent:0,watchdog:null},drive:{armed:false,held:null,timer:null,busy:false,lastVector:{left:0,right:0}}};
var tasks=[
{id:'obstacle',icon:'🤖',title:'Robot éviteur d’obstacles',desc:'Ultrason, moteurs, arrêt',mods:['hc-sr04','l298n'],prompt:'Conçois un robot mobile avec ultrason, évitement progressif, driver moteur externe, alimentation moteur séparée, masse commune, limites prudentes, arrêt d’urgence matériel et tests.'},
{id:'line',icon:'〰️',title:'Robot suiveur de ligne',desc:'Capteurs infrarouges',mods:['l298n'],prompt:'Conçois un robot suiveur de ligne avec capteurs IR, calibration, correction moteurs, détection de perte de ligne et arrêt sûr.'},
{id:'vision',icon:'📷',title:'Robot guidé par vision',desc:'Caméra et actions proposées',mods:['l298n','sg90'],prompt:'Conçois un robot assisté par caméra. Distingue observations, incertitudes et recommandations. Propose des actions compatibles avec le firmware ; toute action physique exige une confirmation.'},
{id:'greenhouse',icon:'🌱',title:'Serre intelligente',desc:'Température, humidité, arrosage',mods:['dht22','bme280','mosfet'],prompt:'Crée une serre intelligente : température, humidité, humidité du sol, seuils réglables, durée d’arrosage limitée, anti-cycles et arrêt manuel. La pompe exige un driver externe.'},
{id:'home',icon:'🏠',title:'Maison connectée',desc:'Présence et éclairage basse tension',mods:['pir','relay-1ch'],prompt:'Conçois une automatisation de présence et d’éclairage basse tension. Précise isolation et limites du relais ; pas de câblage secteur sous tension.'},
{id:'bluetooth',icon:'📱',title:'Commande Bluetooth',desc:'Téléphone, BLE ou série',mods:['hc05'],prompt:'Crée la commande Bluetooth depuis un téléphone. Identifie si le module est BLE ou Bluetooth classique, son profil, ses niveaux logiques, les accusés de réception et STOP.'},
{id:'iot',icon:'🌐',title:'Objet connecté Wi-Fi',desc:'ESP32 / ESP8266 et télémétrie',mods:['bme280','oled-ssd1306'],prompt:'Conçois un objet connecté Wi-Fi avec télémétrie, tableau de bord, reconnexion, sécurité réseau et consommation maîtrisée.'},
{id:'gps',icon:'🛰️',title:'Suivi GPS',desc:'UART, position et journal',mods:['gps-neo6m','oled-ssd1306'],prompt:'Crée un enregistreur GPS avec lecture UART, validation NMEA, affichage, sauvegarde et horodatage si disponible.'},
{id:'rfid',icon:'🪪',title:'Lecteur RFID / NFC',desc:'Badges et contrôle local',mods:['rc522','oled-ssd1306'],prompt:'Crée un lecteur RFID/NFC avec affichage, liste locale et journal. Explique pourquoi un UID seul ne constitue pas une authentification forte.'},
{id:'display',icon:'🖥️',title:'Écran et interface',desc:'OLED, LCD, TFT et menus',mods:['oled-ssd1306','lcd1602'],prompt:'Crée une interface embarquée avec menus, boutons, affichage capteurs, gestion des erreurs et identification du bus/contrôleur.'},
{id:'servo',icon:'🎯',title:'Tourelle / caméra orientable',desc:'Servos et limites mécaniques',mods:['sg90'],prompt:'Crée un support orientable avec servomoteurs, alimentation séparée adaptée, masse commune, mouvements lents et limites mécaniques.'},
{id:'stepper',icon:'⚙️',title:'Axe motorisé pas à pas',desc:'Driver STEP/DIR',mods:['a4988'],prompt:'Crée un axe pas à pas avec driver STEP/DIR, réglage courant, butées, homing prudent, limite de course et arrêt d’urgence matériel.'},
{id:'logger',icon:'📈',title:'Enregistreur de données',desc:'Capteurs et historique',mods:['bme280','oled-ssd1306'],prompt:'Crée un enregistreur qui mesure les capteurs, filtre les valeurs aberrantes, horodate les relevés si possible et gère le stockage.'},
{id:'led',icon:'🌈',title:'Éclairage LED intelligent',desc:'NeoPixel et animations',mods:['neopixel'],prompt:'Crée un éclairage NeoPixel non bloquant, limite la luminosité, estime la consommation et dimensionne une alimentation externe.'},
{id:'energy',icon:'🔋',title:'Suivi énergétique',desc:'Tension, courant et alertes',mods:['oled-ssd1306'],prompt:'Conçois un suivi de tension et courant avec capteur spécifié et isolé. Ne jamais connecter directement le secteur à l’Arduino.'},
{id:'voice',icon:'🎙️',title:'Robot commandé à la voix',desc:'Voix, retours et contrôle',mods:['hc05','oled-ssd1306'],prompt:'Crée un robot commandé par la voix via Elunea avec liste blanche, retour d’état, délai d’expiration et confirmation pour les mouvements.'},
{id:'balance-stick',icon:'⚖️',title:'Équilibrer un bâton sur un axe',desc:'Pendule inversé · IMU et pas à pas',mods:['mpu6050','a4988'],prompt:'Je veux faire tenir un bâton en équilibre sur un axe motorisé. Conçois un pendule inversé supervisé par Elunea. Propose un IMU MPU6050 fixé au bâton (ou un encodeur adapté) pour mesurer angle et vitesse angulaire, un moteur pas à pas avec driver A4988/DRV8825, butées, arrêt d’urgence et procédure de calibration. La boucle PD/PID doit tourner localement dans le microcontrôleur à période fixe ; la caméra du navigateur sert uniquement à observer et superviser, jamais à calculer chaque impulsion du moteur. Donne le câblage, les hypothèses, les bibliothèques et un firmware .ino complet avec vitesse limitée, watchdog, arrêt si capteur débranché ou inclinaison excessive, et procédure de réglage progressive.'},
{id:'robot-control',icon:'🎮',title:'Télécommander un robot',desc:'Deux moteurs, télémétrie et arrêt',mods:['custom-shield'],prompt:'Je veux télécommander un robot mobile en direct depuis un téléphone. Identifie le driver exact et son schéma d’entrées (PWM/DIR ou pont en H à deux entrées par moteur), les broches disponibles, la vitesse, le sens, les capteurs, la caméra, le retour de télémétrie, le watchdog et le STOP. Génère le firmware adapté au driver choisi et une interface de commande qui s’arrête au relâchement.'},
{id:'custom',icon:'🧩',title:'Projet personnalisé',desc:'Décris librement ton idée',mods:[],prompt:'Aide-moi à concevoir mon propre projet. Identifie carte, modules, tensions, broches, risques, tests et informations manquantes.'}
];
function api(){if(typeof window.eluneaV44Gateway!=='function')throw new Error('Passerelle IA indisponible.');return window.eluneaV44Gateway;}
function modules(){try{var m=window.eluneaArduinoExtensions&&window.eluneaArduinoExtensions.modules();return Array.isArray(m)?m:[];}catch(e){return [];}}
function board(){var s=$('v27BoardSelect'),o=s&&s.selectedOptions[0],connected=!!(window.eluneaHardware&&window.eluneaHardware.isConnected());return {name:o?(o.dataset.boardName||o.textContent):'Carte à préciser',connected:connected,caps:connected?window.eluneaHardware.getCapabilities():null};}
function styles(){
 if($('v45Styles'))return;
 var style=document.createElement('style');style.id='v45Styles';
 style.textContent='.v45-panel{margin:14px 0;padding:clamp(12px,2vw,20px);min-width:0}.v45-note,.v45-lead,.v45-status{color:var(--muted,#aab4c8);font-size:.9rem;line-height:1.55}.v45-lead{max-width:900px}.v45-start-heading h2{font-size:clamp(1.55rem,4vw,2.1rem);margin:.35rem 0}.v45-start-heading{margin-bottom:14px}.v45-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;min-width:0}.v45-top-grid{margin:12px 0}.v45-subpanel{min-width:0;padding:13px;border:1px solid var(--line,#30394d);border-radius:13px;background:var(--panel-soft,rgba(100,120,160,.04))}.v45-prompt-card{padding:clamp(14px,3vw,24px);border:2px solid var(--accent,#8b7cff);border-radius:18px;background:linear-gradient(145deg,rgba(139,124,255,.13),rgba(100,120,160,.035));box-shadow:0 10px 28px rgba(0,0,0,.12)}.v45-project-label{display:grid;gap:12px;margin:0;font-weight:700}.v45-step-label{display:inline-flex;align-items:center;gap:8px;color:var(--accent,#a99aff);font-size:.8rem;font-weight:800;letter-spacing:.07em}.v45-primary-input textarea#v45FreeProject{display:block;width:100%;min-height:180px;padding:16px;border:2px solid var(--line,#424b60);border-radius:14px;background:var(--panel,#151c2d);color:var(--text,#fff);font:inherit;font-size:1.05rem;line-height:1.6;resize:vertical;box-sizing:border-box}.v45-primary-input textarea#v45FreeProject:focus{outline:3px solid rgba(139,124,255,.22);border-color:var(--accent,#8b7cff)}.v45-primary-input textarea#v45FreeProject::placeholder{color:var(--muted,#aab4c8);opacity:.85}.v45-prompt-help{margin:10px 0 14px;color:var(--muted,#aab4c8);font-size:.9rem;line-height:1.5}.v45-primary-action{margin:0}.v45-primary-action #v45AutoFill{display:flex;width:100%;min-height:56px;align-items:center;justify-content:center;font-size:1.04rem;font-weight:800;white-space:normal}.v45-prompt-card #v45AutoFillStatus{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.12)}.v45-prompt-card #v45ArduinoStatus{margin:8px 0 0}.v45-board-label{display:grid;gap:7px;margin:8px 0}.v45-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.v45-actions .btn{min-height:42px}.v45-grid,.v45-modules,.v45-providers{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px;margin:12px 0}.v45-task{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:82px;padding:11px;border:1px solid var(--line,#30394d);border-radius:12px;background:var(--panel-soft,rgba(100,120,160,.06));color:inherit;text-align:left;cursor:pointer}.v45-task[aria-pressed=true]{border-color:var(--accent,#8b7cff);box-shadow:0 0 0 1px var(--accent,#8b7cff) inset}.v45-task small,.v45-module small,.v45-provider small{display:block;color:var(--muted,#aab4c8);line-height:1.4;margin-top:3px}.v45-module,.v45-provider{display:flex;gap:8px;align-items:flex-start;padding:9px;border:1px solid var(--line,#30394d);border-radius:10px;font-size:.86rem}.v45-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.v45-fields label{min-width:0;display:grid;gap:5px;font-size:.85rem}.v45-reading{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:12px 0}.v45-reading strong{font-size:clamp(1.7rem,5vw,2.4rem);font-variant-numeric:tabular-nums}.v45-reading span{font-size:.82rem;color:var(--muted,#aab4c8)}#v45TelemetryChart{display:block;width:100%;height:130px;border:1px solid var(--line,#30394d);border-radius:10px;background:rgba(0,0,0,.12)}.v45-dpad{display:grid;grid-template-columns:repeat(3,minmax(50px,72px));grid-template-rows:repeat(3,56px);gap:7px;justify-content:center;align-items:center;margin:15px auto}.v45-dpad button{width:100%;height:100%;min-height:48px;border:1px solid var(--line,#30394d);border-radius:13px;background:var(--panel-soft,rgba(100,120,160,.1));color:inherit;font-size:1.35rem;touch-action:none;user-select:none}.v45-dpad #v45DriveStop{font-size:.78rem;color:#fff;background:#a33232}.v45-camera-preview{display:block;width:100%;max-height:220px;object-fit:contain;background:#05070d;border-radius:10px;margin:8px 0}.v45-disclosure{margin:12px 0;border:1px solid var(--line,#30394d);border-radius:12px;padding:10px 12px}.v45-disclosure>summary{cursor:pointer;font-weight:650;padding:9px 2px;line-height:1.4}.v45-out{max-height:300px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:10px;border-radius:10px;background:rgba(0,0,0,.16);font-size:.82rem;line-height:1.5}.v45-command{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;padding:9px;border:1px solid var(--line,#30394d);border-radius:10px;margin:7px 0}.v45-progress{height:6px;background:var(--line,#30394d);border-radius:99px;overflow:hidden}.v45-progress i{display:block;height:100%;width:0;background:var(--accent,#8b7cff)}.v45-plan-card{margin:16px 0;padding:14px;border:1px solid var(--line,#424b60);border-radius:16px;background:var(--panel-soft,rgba(100,120,160,.04))}.v45-plan-heading h3,.v45-firmware-card h3{margin:.35rem 0}.v45-plan-card .arduino-visual-panel{margin:12px 0 0}.v45-plan-card .arduino-schematic-wrap{overflow-x:auto}.v45-firmware-card{margin:14px 0;padding:14px;border:1px solid var(--line,#424b60);border-radius:14px}.v45-firmware-card[hidden]{display:none!important}.nav-item[hidden]{display:none!important}#v45MobileNav{display:none}@media(max-width:760px){.main-area{padding-bottom:calc(76px + env(safe-area-inset-bottom))}.topbar{min-height:54px;padding:8px 10px}.top-title{font-size:.92rem}.screen{padding-left:10px;padding-right:10px}.screen-intro{margin:8px 0 12px}.screen-intro h1{font-size:clamp(1.4rem,6vw,2rem)}.v45-panel{padding:11px;margin:8px 0}.v45-prompt-card{padding:13px;border-radius:14px}.v45-primary-input textarea#v45FreeProject{min-height:190px;padding:13px;font-size:16px}.v45-primary-action #v45AutoFill{min-height:58px}.v45-cols,.v45-top-grid,.v45-control-grid{grid-template-columns:minmax(0,1fr);gap:9px}.v45-subpanel{padding:11px}.v45-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.v45-task{min-height:82px;padding:8px}.v45-task b{font-size:.82rem}.v45-task small{font-size:.74rem}.v45-modules{grid-template-columns:minmax(0,1fr)}.v45-fields{grid-template-columns:repeat(2,minmax(0,1fr))}.v45-fields input,.v45-fields select,.v45-panel input,.v45-panel select{min-width:0;max-width:100%;font-size:16px;min-height:42px}.v45-panel .btn{min-height:44px}.v45-actions{gap:7px}.v45-actions .btn{flex:1 1 145px}.v45-dpad{grid-template-columns:repeat(3,minmax(62px,80px));grid-template-rows:repeat(3,58px)}#v45MobileNav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;position:fixed;left:0;right:0;bottom:0;z-index:10000;padding:6px 6px calc(7px + env(safe-area-inset-bottom));background:rgba(15,20,32,.97);border-top:1px solid var(--line,#30394d);backdrop-filter:blur(12px)}#v45MobileNav .nav-item{display:flex;min-width:0;min-height:52px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:10px;background:transparent;color:var(--muted,#aab4c8);font-size:.76rem}#v45MobileNav .nav-item span{font-size:1.15rem}#v45MobileNav .nav-item.active{background:rgba(130,120,255,.16);color:var(--text,#fff)}.v45-status,.v45-note{overflow-wrap:anywhere}.device-panel label{font-size:.85rem!important}.device-video{max-height:220px}.chat-head{gap:8px}.chat-head-actions{flex-wrap:wrap}.chat-advanced-disclosure>summary{min-height:40px;display:flex;align-items:center}}@media(max-width:380px){.v45-grid,.v45-fields{grid-template-columns:minmax(0,1fr)}.v45-dpad{grid-template-columns:repeat(3,62px);grid-template-rows:repeat(3,54px)}}';
 document.head.append(style);
}function renderModules(selected){var root=$('v45Modules');if(!root)return;root.replaceChildren();modules().forEach(function(m){var l=document.createElement('label');l.className='v45-module';var c=document.createElement('input');c.type='checkbox';c.dataset.v45Module=m.id;c.checked=(selected||[]).indexOf(m.id)>=0;var box=document.createElement('span'),b=document.createElement('b'),n=document.createElement('small');b.textContent=m.name;n.textContent=(m.ports||[]).join(', ')+' — '+String(m.notes||'').slice(0,135);box.append(b,n);l.append(c,box);root.append(l);});if(!root.children.length)root.textContent='Catalogue d’extensions V34 indisponible.';}
function selectedModules(){var ids=Array.from(document.querySelectorAll('[data-v45-module]:checked')).map(function(x){return x.dataset.v45Module;});return modules().filter(function(x){return ids.indexOf(x.id)>=0;});}
function addModules(items){if(!items.length)return 0;if(typeof window.eluneaGetRobotPlan!=='function'||typeof window.eluneaSetRobotPlan!=='function')throw new Error('Gestionnaire de schéma Elunea indisponible.');var b=board(),p=window.eluneaGetRobotPlan()||{board:b.name,goal:'Montage enrichi dans V45.',components:[],connections:[],actions:[],warnings:[],source:'extension'};p.board=b.name||p.board;p.components=Array.isArray(p.components)?p.components:[];p.connections=Array.isArray(p.connections)?p.connections:[];p.actions=Array.isArray(p.actions)?p.actions:[];p.warnings=Array.isArray(p.warnings)?p.warnings:[];var count=0;items.forEach(function(m,i){if(p.components.length>=24||p.components.some(function(x){return x.name===m.name;}))return;var pins={};(m.ports||[]).forEach(function(port){pins[port]='à définir';});p.components.push({id:'ext-v45-'+m.id+'-'+(Date.now()+i),type:m.type||'component',name:m.name,pins:pins,notes:'Extension ajoutée dans V45. '+String(m.notes||'Brochage à vérifier.')});p.warnings.unshift(m.name+': vérifier brochage, tension et courant avant câblage.');count++;});p.warnings=p.warnings.slice(0,20);p.source='extension';window.eluneaSetRobotPlan(p,'extension');if(window.eluneaV28Arduino)window.eluneaV28Arduino.refresh();if(window.eluneaArduinoExtensions){window.eluneaArduinoExtensions.refresh();if(window.eluneaArduinoExtensions.save)Promise.resolve(window.eluneaArduinoExtensions.save()).catch(function(){});}window.dispatchEvent(new CustomEvent('elunea:robot-plan-updated',{detail:p}));return count;}
function designArduino(){
 var task=tasks.find(function(x){return x.id===state.task;}),items=selectedModules(),b=board();
 var objective=String(($('v45FreeProject')&&$('v45FreeProject').value)||'').trim()||(task&&task.prompt)||'';
 if(!objective)throw new Error('Décris ton projet en langage naturel, même s’il est complètement nouveau.');
 if(items.length)addModules(items);
 var caps=b.caps?JSON.stringify({board:b.caps.board,architecture:b.caps.architecture,digitalPins:b.caps.digitalPins,pwmPins:b.caps.pwmPins,analogPins:b.caps.analogPins,commands:b.caps.commands,transports:b.caps.transports}):'aucune capacité matérielle vérifiée';
 var prompt=[objective,'Carte cible exacte : '+b.name+'. Carte connectée en direct : '+b.connected+'.','Capacités réellement annoncées par le firmware : '+caps+'.','Extensions sélectionnées : '+(items.length?items.map(function(x){return x.name+' ('+(x.ports||[]).join(', ')+') — '+x.notes;}).join('\n'):'aucune ; demande à l’IA de signaler les modules nécessaires')+'.','Le plan doit rester ouvert et modifiable : l’utilisateur peut ajouter n’importe quel composant, capteur, caméra, shield, actionneur ou contrainte en langage naturel. Ne te limite pas aux scénarios prédéfinis.','Conçois le schéma cumulatif, les composants, les liaisons, résistances, niveaux logiques, drivers et alimentations. Les broches inconnues restent « à définir ». Donne les étapes de fabrication, les tests, les bibliothèques et le dépannage.','Pour toute stabilisation rapide (équilibre, robot auto-stable), le calcul de commande doit tourner localement dans le microcontrôleur avec capteur adapté (IMU/encodeur) et boucle fixe ; une caméra/cloud/Bluetooth ne doit pas calculer les impulsions critiques. La caméra IA sert de supervision.','Ne commande rien pendant la conception. Toute sortie physique demande confirmation. Moteurs et pompes exigent driver et alimentation adaptés, plus un arrêt d’urgence matériel. Réponds en français et ajoute le bloc elunea-robot-plan.'].join('\n\n');
 var field=$('arduinoAiBrief'),button=$('arduinoAiDesign');
 if(!field||!button)throw new Error('Le moteur de conception IA Arduino n’est pas chargé.');
 field.value=prompt;field.dispatchEvent(new Event('input',{bubbles:true}));
 if(window.showView)window.showView('chat');
 button.click();
 $('v45ArduinoStatus').textContent='Plan transmis à Elunea. Les projets sont libres : aucun catalogue fermé ne limite ce que tu peux décrire. Aucune commande physique n’a été envoyée.';
}
function buildArduino(){
 var screen=$('screen-devices');
 if(!screen||$('v45ArduinoWorkspace'))return;
 var panel=document.createElement('section');panel.id='v45ArduinoWorkspace';panel.className='panel v45-panel';
 panel.innerHTML=[
 '<div class="v45-start-heading"><span class="eyebrow">ARDUINO · ROBOTIQUE · IOT</span><h2>Qu’est-ce que tu veux construire ?</h2><p class="v45-lead">Décris ton idée avec tes mots. Elunea préparera le schéma et le programme. Tu peux commencer sans connecter de carte.</p></div>',
 '<aside class="device-warning v45-safety-note"><b>⚠ Sécurité :</b> utilise un driver adapté pour les moteurs, une alimentation dimensionnée et un arrêt d’urgence matériel indépendant.</aside>',
 '<section id="v45PromptCard" class="v45-prompt-card">',
 '<label class="v45-project-label v45-primary-input"><span class="v45-step-label">ÉTAPE 1 · ÉCRIS TON IDÉE ICI</span><textarea id="v45FreeProject" rows="5" aria-label="Décris ici le projet Arduino que tu veux construire" placeholder="Par exemple : Je veux fabriquer un robot à deux roues qui évite les obstacles. Choisis les composants, la carte, les branchements et les réglages nécessaires. Je veux pouvoir le commander depuis mon téléphone."></textarea></label>',
 '<p class="v45-prompt-help">Écris comme tu parlerais à quelqu’un. Tu peux dire ce que l’objet doit faire, ce que tu possèdes déjà et ce que tu veux voir à l’écran. Même si tu ne connais pas les noms techniques, ce n’est pas grave.</p>',
 '<div class="v45-actions v45-primary-action"><button class="btn primary" type="button" id="v45AutoFill">✨ Configurer mon projet avec l’IA</button><button class="btn secondary" type="button" id="v45ShowExample">Voir un exemple</button></div>',
 '<p class="v45-status" id="v45AutoFillStatus" role="status">Commence par écrire ton idée, puis lance la préparation. Aucun mouvement physique ne sera envoyé.</p>',
 '<p class="v45-status" id="v45ArduinoStatus" role="status">L’IA prépare les champs et le schéma. Rien n’est envoyé aux moteurs automatiquement.</p></section>',
 '<details class="v45-disclosure" id="v45SetupDetails"><summary>Options facultatives · choisir ou connecter une carte</summary><p class="v45-note">Tu peux laisser Elunea choisir la carte. Ouvre cette section seulement si tu connais déjà ton modèle ou si tu veux connecter ta carte maintenant.</p><div class="v45-cols v45-top-grid"><section class="v45-subpanel"><b>Carte cible</b><div id="v45BoardSlot"></div><p class="v45-note" id="v45BoardStatus">Carte non connectée. Elunea peut tout de même préparer un schéma et recommander un modèle.</p></section><section class="v45-subpanel"><b>Connexion USB ou Bluetooth LE</b><div id="v45ConnectSlot"></div></section></div></details>',
 '<section id="v45PlanCard" class="v45-plan-card" hidden><div class="v45-plan-heading"><span class="v45-step-label">ÉTAPE 2 · RÉSULTAT DE L’IA</span><h3>Ton schéma et tes composants</h3><p id="v45PlanHint" class="v45-note">Après avoir décrit ton idée et lancé l’IA, ton schéma apparaîtra ici.</p></div><div id="v45PlanSlot"></div></section>',
 '<section id="v45FirmwareCard" class="v45-firmware-card" hidden><span class="v45-step-label">ÉTAPE 3 · PROGRAMME</span><h3>Préparer le programme Arduino</h3><p class="v45-note">Quand le schéma te convient, demande à Elunea de générer le fichier .ino adapté à ta carte.</p><div class="v45-actions"><button class="btn secondary" type="button" id="v45GenerateFirmware">Générer le programme Arduino (.ino)</button></div><p class="v45-status" id="v45FirmwareStatus" role="status"></p><pre id="v45FirmwareResult" class="v45-out" hidden></pre></section>',
 '<details class="v45-disclosure"><summary>Voir des exemples de projets (facultatif)</summary><p class="v45-note">Choisis un exemple pour remplir automatiquement la zone de description, puis modifie-le comme tu veux.</p><div id="v45Tasks" class="v45-grid"></div></details>',
 '<details class="v45-disclosure"><summary>Ajouter des composants ou extensions (facultatif)</summary><p class="v45-note">Sélectionne les modules que tu possèdes déjà. Tu peux aussi simplement les écrire dans ta description.</p><div id="v45Modules" class="v45-modules"></div><button class="btn secondary" id="v45AddModules" type="button">Ajouter les modules sélectionnés au schéma</button></details>',
 '<details class="v45-disclosure" id="v45LiveControls"><summary>Commandes, capteurs et caméra (options avancées)</summary>',
 '<div class="v45-cols v45-control-grid">',
 '<section class="v45-subpanel"><h3>Signaux de la carte en direct</h3><p class="v45-note">Flux capteur fourni par le firmware Elunea. Période sélectionnable de 50 à 2 000 ms ; la latence réelle dépend du port USB/BLE, du navigateur et de la carte.</p>',
 '<div class="v45-fields"><label>Type<select id="v45TelemetryMode" class="select-control"><option value="A">Analogique</option><option value="D">Numérique</option></select></label><label>Entrée<select id="v45TelemetryPin" class="select-control"></select></label><label>Période<select id="v45TelemetryRate" class="select-control"><option value="50">50 ms</option><option value="100" selected>100 ms</option><option value="250">250 ms</option><option value="500">500 ms</option><option value="1000">1 000 ms</option></select></label></div>',
 '<div class="v45-actions"><button id="v45TelemetryStart" class="btn primary" type="button">Démarrer le flux</button><button id="v45TelemetryStop" class="btn secondary" type="button" disabled>Arrêter</button></div>',
 '<div class="v45-reading"><strong id="v45TelemetryValue">—</strong><span id="v45TelemetryMeta">Aucune mesure reçue.</span></div><canvas id="v45TelemetryChart" aria-label="Historique des mesures en direct"></canvas><p class="v45-status" id="v45TelemetryStatus" role="status">Connecte une carte avec firmware ELUNEA/2 pour lire ses entrées.</p></section>',
 '<section class="v45-subpanel"><h3>Réagir à un signal</h3><p class="v45-note">Une règle locale peut activer un axe quand une mesure passe un seuil. Elle ne demande pas une requête IA à chaque échantillon ; le microcontrôleur garde son watchdog. Ne pas utiliser cette règle de navigateur pour équilibrer un pendule.</p>',
 '<div class="v45-fields"><label>Condition<select id="v45RuleCondition" class="select-control"><option value="above">Valeur supérieure au seuil</option><option value="below">Valeur inférieure au seuil</option></select></label><label>Seuil<input id="v45RuleThreshold" class="text-control" type="number" value="500" step="1"></label><label>Vitesse axe (pas/s)<input id="v45RuleSpeed" class="text-control" type="number" min="-200" max="200" value="80"></label><label>STEP<select id="v45RuleStep" class="select-control"></select></label><label>DIR<select id="v45RuleDir" class="select-control"></select></label></div>',
 '<label class="v45-module"><input id="v45RuleEnable" type="checkbox"><span><b>Armer cette réaction</b><small>La mesure doit déjà être en flux. Confirmation obligatoire avant la première action.</small></span></label><p class="v45-status" id="v45RuleStatus" role="status">Règle désarmée.</p><button id="v45RuleStop" class="btn danger" type="button">Désarmer et arrêter l’axe</button></section>',
 '</div>',
 '<div class="v45-cols v45-control-grid">',
 '<section class="v45-subpanel"><h3>Télécommande robot (maintenir pour avancer)</h3><p class="v45-note">Contrôle de deux voies moteur via des drivers acceptant une entrée PWM + DIR. Les moteurs sont limités à 30 % par le firmware et coupés par watchdog. Un L298N câblé en pont-H à deux entrées par moteur nécessite un firmware adapté.</p>',
 '<div class="v45-fields"><label>Gauche PWM<select id="v45LeftPwm" class="select-control"></select></label><label>Gauche DIR<select id="v45LeftDir" class="select-control"></select></label><label>Droite PWM<select id="v45RightPwm" class="select-control"></select></label><label>Droite DIR<select id="v45RightDir" class="select-control"></select></label><label>Vitesse max (0–30 %)<input id="v45DriveSpeed" class="text-control" type="range" min="5" max="30" value="15"></label></div>',
 '<div class="v45-dpad" aria-label="Télécommande directionnelle"><span></span><button type="button" data-drive="forward" aria-label="Avancer">▲</button><span></span><button type="button" data-drive="left" aria-label="Tourner à gauche">◀</button><button type="button" id="v45DriveStop" class="danger" aria-label="Arrêt">STOP</button><button type="button" data-drive="right" aria-label="Tourner à droite">▶</button><span></span><button type="button" data-drive="backward" aria-label="Reculer">▼</button><span></span></div>',
 '<p class="v45-status" id="v45DriveStatus" role="status">Carte déconnectée. Les commandes partent uniquement pendant que tu maintiens une direction.</p></section>',
 '<section class="v45-subpanel"><h3>Vision et observation IA</h3><p class="v45-note">La caméra doit être autorisée par le navigateur ; l’Arduino se connecte séparément par USB ou BLE. La vision IA observe et recommande, elle ne calcule pas la boucle moteur rapide.</p>',
 '<div class="v45-actions"><button type="button" class="btn secondary" id="v45CamStart">Activer caméra</button><button type="button" class="btn secondary" id="v45CamStop">Arrêter caméra</button><button type="button" class="btn primary" id="v45Vision">Analyser la scène</button><button type="button" class="btn secondary" id="v45RefreshAI">Actualiser les moteurs IA</button></div>',
 '<div id="v45CameraSlot"></div><label class="v45-module"><input type="checkbox" id="v45Monitor"><span><b>Analyser périodiquement</b><small>Une image toutes les 20 secondes ; aucune commande physique automatique.</small></span></label><p class="v45-status" id="v45VisionStatus">Caméra inactive.</p><div id="v45Commands"></div><pre id="v45VisionOutput" class="v45-out">Aucune analyse.</pre><div id="v45AIProviders" class="v45-providers"></div></section>',
 '</div></details>',
 '<details class="v45-disclosure" id="v45HardwareDetails"><summary>Configuration avancée et diagnostic matériel</summary><p class="v45-note">Les fonctions existantes de schéma, export, firmware universel et commandes manuelles sont conservées ici.</p><div id="v45LegacyHost"></div></details>'
 ].join('');
 var intro=screen.querySelector('.screen-intro');if(intro){var lead=intro.querySelector('p');if(lead)lead.textContent='Conçois ton montage, vérifie le schéma, puis connecte une carte lorsque tu veux tester le matériel.';intro.insertAdjacentElement('afterend',panel);}else screen.prepend(panel);
 var boardSelect=$('v27BoardSelect'),boardLabel=boardSelect&&boardSelect.closest('label');
 if(boardLabel){boardLabel.classList.add('v45-board-label');$('v45BoardSlot').append(boardLabel);}
 var connectCard=$('v14SerialConnect')&&$('v14SerialConnect').closest('article');
 if(connectCard){$('v45ConnectSlot').append(connectCard);var title=connectCard.querySelector('h3');if(title)title.textContent='Connecter USB ou Bluetooth LE';}
 var planPanel=$('arduinoPlanPanel');if(planPanel){$('v45PlanSlot').append(planPanel);planPanel.hidden=true;}
 var deviceGrid=screen.querySelector('.device-grid');
 var cameraCard=$('v14Camera')&&$('v14Camera').closest('article');
 if(cameraCard){$('v45CameraSlot').append(cameraCard);cameraCard.querySelectorAll('button,textarea,img,pre').forEach(function(n){n.hidden=true;});var video=$('v14Camera');if(video){video.hidden=false;video.classList.add('v45-camera-preview');}}
 var legacy=$('v45LegacyHost');
 var designer=$('v27ArduinoDesigner');if(designer)legacy.append(designer);
 if(deviceGrid){legacy.append(deviceGrid);var bridgePanel=$('v25BridgePanel');if(bridgePanel){bridgePanel.hidden=false;bridgePanel.setAttribute('aria-hidden','false');}}
 var consoleCard=$('v14SerialConsole')&&$('v14SerialConsole').closest('article');if(consoleCard)legacy.append(consoleCard);
 var warning=screen.querySelector('.device-warning:not(.v45-safety-note)');if(warning)warning.remove();
 renderTasks();renderModules([]);bindArduino();updateHardwareOptions();
}
function commandLine(c){switch(c.type){case 'stop':return 'STOP';case 'pin_write':return 'PIN:'+c.pin+':'+c.value;case 'pwm_write':return 'PWM:'+c.pin+':'+c.value;case 'servo_write':return 'SERVO:'+c.pin+':'+c.angle;case 'motor':return 'MOTOR:'+c.pwmPin+':'+c.dirPin+':'+c.speed;case 'stepper':return 'STEPPER:'+c.stepPin+':'+c.dirPin+':'+c.steps+':'+c.direction+':'+c.delayUs;case 'digital_read':return 'READ:'+c.pin;case 'analog_read':return 'ADC:'+(c.channel!==undefined?'A'+c.channel:c.pin);default:throw new Error('Commande non autorisée.');}}
function parseJSON(text){text=String(text||'').trim();try{return JSON.parse(text);}catch(e){}var a=text.indexOf('{'),b=text.lastIndexOf('}');if(a>=0&&b>a)try{return JSON.parse(text.slice(a,b+1));}catch(e){}return null;}
async 
function boardCandidates(objective){
 var select=$('v27BoardSelect');if(!select)return [];
 var words=String(objective||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 var tokens=words.match(/[a-z0-9]{3,}/g)||[];
 var options=Array.from(select.options||[]).filter(function(option){return option.value&&option.value.trim();});
 var current=select.value;
 var rows=options.map(function(option){
  var name=String(option.dataset.boardName||option.textContent||'').trim();
  var text=(name+' '+String(option.dataset.package||'')+' '+String(option.dataset.architecture||'')+' '+String(option.dataset.platform||'')).toLowerCase();
  var score=option.value===current?1000:0;
  tokens.forEach(function(token){if(text.indexOf(token)>=0)score+=3;});
  if(/wifi|wi-fi|bluetooth|ble|camera|robot|t[eé]l[eé]commande|t[eé]l[eé]m[eé]trie/.test(words)){
   if(/esp32/.test(text))score+=12;
   if(/rp2040|pico/.test(text))score+=5;
  }
  if(/simple|d[eé]but|led|bouton|uno|petit projet/.test(words)&&/uno/.test(text))score+=8;
  if(/compact|portable|nano/.test(words)&&/nano/.test(text))score+=7;
  return {id:option.value,name:name,platform:option.dataset.platform||'',architecture:option.dataset.architecture||'',score:score};
 });
 rows.sort(function(a,b){return b.score-a.score||a.name.localeCompare(b.name);});
 return rows.slice(0,100).map(function(row){return {id:row.id,name:row.name,platform:row.platform,architecture:row.architecture};});
}
function applyExactSelect(id,value){
 var select=$(id);if(!select||value===undefined||value===null||value==='')return false;
 var target=String(value),option=Array.from(select.options||[]).find(function(item){return item.value===target;});
 if(!option)return false;
 select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));return true;
}
function applyNumber(id,value,min,max){
 var input=$(id),number=Number(value);if(!input||value===undefined||value===null||!Number.isFinite(number))return false;
 if(min!==undefined)number=Math.max(min,number);if(max!==undefined)number=Math.min(max,number);
 input.value=String(number);input.dispatchEvent(new Event('input',{bubbles:true}));return true;
}
function applyClosestSelect(id,value){
 var select=$(id),number=Number(value);if(!select||!Number.isFinite(number))return false;
 var options=Array.from(select.options||[]).filter(function(option){return option.value!=='';});
 if(!options.length)return false;
 options.sort(function(a,b){return Math.abs(Number(a.value)-number)-Math.abs(Number(b.value)-number);});
 select.value=options[0].value;select.dispatchEvent(new Event('change',{bubbles:true}));return true;
}
function containsPin(items,value){
 if(value===undefined||value===null||String(value).trim()==='')return false;
 var pin=Number(value);return Number.isInteger(pin)&&items.some(function(item){return Number(item.value)===pin;});
}
function uniquePins(values){
 var clean=values.map(Number);return clean.every(function(value){return Number.isInteger(value);})&&new Set(clean).size===clean.length;
}
function normalizeBoardName(value){
 return String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
function chooseAiBoard(data,connected){
 var select=$('v27BoardSelect');if(!select)return null;
 var options=Array.from(select.options||[]).filter(function(option){return option.value;});
 var current=select.selectedOptions&&select.selectedOptions[0];
 if(connected){
  var actual=board().caps&&board().caps.board||'';
  var actualNorm=normalizeBoardName(actual);
  return options.find(function(option){return normalizeBoardName(option.dataset.boardName||option.textContent)===actualNorm;})||current||null;
 }
 var id=String(data.boardId||data.board_id||data.fqbn||'');
 var name=String(data.boardName||data.board_name||data.board||'');
 var exact=options.find(function(option){return id&&option.value===id;});
 if(!exact&&name){
  var wanted=normalizeBoardName(name);
  exact=options.find(function(option){return normalizeBoardName(option.dataset.boardName||option.textContent)===wanted;});
 }
 return exact||null;
}
function hasVerifiedAnswer(result){
 return !!result&&['cross_checked','reviewed_with_caveats'].includes(result.verification&&result.verification.status);
}
function requireVerifiedChatText(result,purpose){
 if(!hasVerifiedAnswer(result)||!String(result.text||'').trim())throw new Error((result&&result.verification&&result.verification.note)||'Contrôle obligatoire incomplet : aucune réponse non vérifiée ne sera utilisée pour '+purpose+'.');
 return String(result.text).trim();
}
function analysisText(result){
 if(!hasVerifiedAnswer(result)||!result.synthesis)throw new Error((result&&result.verification&&result.verification.note)||'Contrôle obligatoire incomplet : aucune synthèse non vérifiée ne sera utilisée.');
 if(typeof result.synthesis==='string')return result.synthesis.trim();
 if(typeof result.synthesis==='object')return JSON.stringify(result.synthesis);
 throw new Error('La synthèse contrôlée est vide ou invalide.');
}
function applyAiHardwareSettings(settings,caps,applied,waiting){
 settings=settings&&typeof settings==='object'?settings:{};
 var pins=pinRows(caps),commands=caps&&Array.isArray(caps.commands)?caps.commands:[];
 var has=function(command){return commands.indexOf(command)>=0;};
 var mode=String(settings.telemetryMode||'').toUpperCase();
 if(mode==='A'||mode==='D'){
  if(applyExactSelect('v45TelemetryMode',mode)){applied.push('type de mesure');updateTelemetryPins();}
  if(settings.telemetryIntervalMs!==undefined&&settings.telemetryIntervalMs!==null&&applyClosestSelect('v45TelemetryRate',settings.telemetryIntervalMs))applied.push('période de télémétrie');
  var telemetryPins=mode==='A'?pins.analog:pins.digital;
  if(settings.telemetryPin!==undefined&&settings.telemetryPin!==null){
   if(has('STREAM')&&containsPin(telemetryPins,settings.telemetryPin)&&applyExactSelect('v45TelemetryPin',settings.telemetryPin))applied.push('entrée de télémétrie');
   else waiting.push('entrée de télémétrie : connecte une carte qui annonce STREAM et cette broche');
  }
 }
 var condition=String(settings.reactionCondition||'');
 if(condition==='above'||condition==='below'){
  if(applyExactSelect('v45RuleCondition',condition))applied.push('condition de réaction');
 }
 if(settings.reactionThreshold!==undefined&&applyNumber('v45RuleThreshold',settings.reactionThreshold,-1000000,1000000))applied.push('seuil');
 if(settings.stepperSpeed!==undefined&&has('STEPPER_V')&&applyNumber('v45RuleSpeed',settings.stepperSpeed,-200,200))applied.push('vitesse de l’axe');
 var step=Number(settings.stepPin),dir=Number(settings.dirPin);
 if((settings.stepPin!==undefined&&settings.stepPin!==null)||(settings.dirPin!==undefined&&settings.dirPin!==null)){
  if(settings.stepPin!==undefined&&settings.stepPin!==null&&settings.dirPin!==undefined&&settings.dirPin!==null&&has('STEPPER_V')&&containsPin(pins.digital,step)&&containsPin(pins.digital,dir)&&step!==dir&&applyExactSelect('v45RuleStep',step)&&applyExactSelect('v45RuleDir',dir))applied.push('broches STEP/DIR');
  else waiting.push('broches STEP/DIR : vérification nécessaire avec une carte connectée et compatible STEPPER_V');
 }
 var drive=[settings.leftPwmPin,settings.leftDirPin,settings.rightPwmPin,settings.rightDirPin];
 if(drive.some(function(value){return value!==undefined&&value!==null;})){
  var valid=drive.every(function(value){return value!==undefined&&value!==null;})&&has('MOTOR')&&containsPin(pins.pwm,drive[0])&&containsPin(pins.digital,drive[1])&&containsPin(pins.pwm,drive[2])&&containsPin(pins.digital,drive[3])&&uniquePins(drive);
  if(valid&&applyExactSelect('v45LeftPwm',drive[0])&&applyExactSelect('v45LeftDir',drive[1])&&applyExactSelect('v45RightPwm',drive[2])&&applyExactSelect('v45RightDir',drive[3]))applied.push('broches des deux moteurs');
  else waiting.push('broches moteurs : connecte une carte compatible MOTOR pour valider quatre broches distinctes');
 }
 if(settings.driveSpeedPercent!==undefined&&applyNumber('v45DriveSpeed',settings.driveSpeedPercent,5,30))applied.push('vitesse maximale du robot');
}
async function autoConfigureArduino(){
 var button=$('v45AutoFill'),status=$('v45AutoFillStatus');
 var objective=String(($('v45FreeProject')&&$('v45FreeProject').value)||'').trim()||(tasks.find(function(item){return item.id===state.task;})||{}).prompt||'';
 if(!objective)throw new Error('Décris d’abord ton projet dans le champ principal.');
 if(!button||!status)throw new Error('Le bouton de configuration IA est indisponible.');
 button.disabled=true;button.textContent='L’IA prépare les champs…';status.textContent='Analyse du projet, de la carte et des broches disponibles…';
 var before=board(),caps=before.caps,pins=pinRows(caps),select=$('v27BoardSelect'),selected=select&&select.selectedOptions&&select.selectedOptions[0];
 var context={
  currentBoard:selected?{id:selected.value,name:selected.dataset.boardName||selected.textContent}:null,
  connected:before.connected,
  connectedBoard:caps?{name:caps.board,architecture:caps.architecture,commands:caps.commands||[],transports:caps.transports||[]}:null,
  boardCandidates:boardCandidates(objective),
  validPinOptions:{digital:pins.digital,pwm:pins.pwm,analog:pins.analog},
  modules:modules().map(function(item){return {id:item.id,name:item.name,type:item.type,ports:item.ports||[],notes:item.notes||''};}).slice(0,80)
 };
 try{
  var result=await api()({
   action:'analysis',providerPreference:'auto',freeOnly:true,
   system:'Tu es le configurateur matériel intelligent d’Elunea. Analyse le projet puis renvoie UNIQUEMENT un objet JSON valide, sans Markdown ni commentaire hors JSON. Schéma obligatoire : {"boardId":string|null,"boardName":string,"projectSummary":string,"moduleIds":string[],"components":[{"id":string,"type":string,"name":string,"pins":object,"notes":string}],"connections":[{"from":{"component":string,"pin":string},"to":{"component":string,"pin":string},"signal":string,"wireColor":string,"note":string}],"settings":{"telemetryMode":"A"|"D"|null,"telemetryPin":number|null,"telemetryIntervalMs":number|null,"reactionCondition":"above"|"below"|null,"reactionThreshold":number|null,"stepPin":number|null,"dirPin":number|null,"stepperSpeed":number|null,"leftPwmPin":number|null,"leftDirPin":number|null,"rightPwmPin":number|null,"rightDirPin":number|null,"driveSpeedPercent":number|null},"warnings":string[],"missingInfo":string[]}. Règles impératives : boardId doit être exactement l’un des id du catalogue fourni, sinon null. Si une carte est déjà connectée, conserve-la et n’en propose pas une autre. Préfère la carte déjà sélectionnée lorsque le projet est compatible. N’invente jamais une broche destinée à remplir un sélecteur : les pins de settings doivent être null sauf si elles figurent exactement dans validPinOptions ET si la commande nécessaire est annoncée dans connectedBoard.commands. Télémétrie seulement si STREAM existe ; STEP/DIR seulement si STEPPER_V existe ; moteurs seulement si MOTOR existe. Les quatre broches moteur doivent être distinctes, les deux broches STEP/DIR aussi. Si la carte n’est pas connectée, propose un schéma et des composants, mais laisse les broches settings à null et indique les raccordements à vérifier. Les pins dans le schéma sont des propositions et doivent porter une note de vérification si elles ne sont pas confirmées. N’ajoute aucune action exécutable. N’active jamais une case, ne démarre pas un flux et ne commande aucun moteur : tu ne fais que préparer les champs. Pour un équilibre rapide, la boucle PID doit tourner localement sur la carte avec IMU/encodeur ; ne confie pas la stabilisation à la caméra ou au cloud. Réponds en français dans les textes.',
   messages:[{role:'user',content:'Projet à configurer :\n'+objective+'\n\nContexte matériel réel et catalogue autorisé :\n'+JSON.stringify(context)+'\\n\\nConstruis un schéma utile et choisis les réglages uniquement lorsque les capacités sont prouvées.'}]
  });
  var raw=analysisText(result),data=parseJSON(raw);
  if(!data||typeof data!=='object')throw new Error('La réponse IA n’est pas un JSON exploitable. Réessaie ou précise le projet.');
  var applied=[],waiting=[],warnings=[];
  var chosen=chooseAiBoard(data,before.connected);
  if(chosen){
   if(select.value!==chosen.value){select.value=chosen.value;select.dispatchEvent(new Event('change',{bubbles:true}));}
   updateHardwareOptions();applied.push('carte cible : '+(chosen.dataset.boardName||chosen.textContent));
  }else if(data.boardName||data.board_name){
   waiting.push('carte recommandée : '+String(data.boardName||data.board_name)+' (absente du catalogue chargé ou non correspondante)');
  }else waiting.push('carte cible : catalogue Arduino à charger ou carte à choisir');
  var ids=Array.isArray(data.moduleIds)?data.moduleIds:[];
  var knownModules=modules(),validIds=ids.filter(function(id){return knownModules.some(function(item){return item.id===id;});});
  if(validIds.length){renderModules(validIds);applied.push(validIds.length+' extension(s) cochée(s)');}
  var currentCaps=capabilities();
  applyAiHardwareSettings(data.settings,currentCaps,applied,waiting);
  var components=Array.isArray(data.components)?data.components.slice(0,24):[];
  var connections=Array.isArray(data.connections)?data.connections.slice(0,96):[];
  if(typeof window.eluneaSetRobotPlan==='function'&&(components.length||connections.length)){
   window.eluneaSetRobotPlan({
    board:chosen?(chosen.dataset.boardName||chosen.textContent):(data.boardName||data.board_name||'Carte à préciser'),
    goal:String(data.projectSummary||objective).slice(0,260),
    components:components,
    connections:connections,
    actions:[],
    warnings:(Array.isArray(data.warnings)?data.warnings:[]).concat(Array.isArray(data.missingInfo)?data.missingInfo:[]).map(String).slice(0,12)
   },'assistant');
   if(window.eluneaV28Arduino&&typeof window.eluneaV28Arduino.refresh==='function')window.eluneaV28Arduino.refresh();
   applied.push('schéma et composants');
   if($('v45PlanHint'))$('v45PlanHint').hidden=true;
   if($('v45PlanCard'))$('v45PlanCard').hidden=false;
   if($('arduinoPlanPanel'))$('arduinoPlanPanel').hidden=false;
   if($('v45FirmwareCard'))$('v45FirmwareCard').hidden=false;
   if($('v45PlanCard'))$('v45PlanCard').scrollIntoView({behavior:'smooth',block:'start'});
  }else waiting.push('schéma : le moteur de schéma Elunea est indisponible ou l’IA n’a fourni aucun composant');
  (Array.isArray(data.warnings)?data.warnings:[]).concat(Array.isArray(data.missingInfo)?data.missingInfo:[]).slice(0,8).forEach(function(item){warnings.push(String(item));});
  var message='IA : '+applied.length+' réglage(s) préparé(s). '+(applied.join(' · ')||'Aucun champ matériel validé.')+'.';
  if(waiting.length)message+=' À compléter après connexion : '+waiting.join(' · ')+'.';
  if(warnings.length)message+=' À vérifier : '+warnings.join(' · ')+'.';
  message+=' Aucune sortie physique n’a été activée.';message+=' '+(result.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.');
  status.textContent=message;
  $('v45ArduinoStatus').textContent='Le projet a été analysé et préparé par l’IA. Vérifie le schéma, la carte, les tensions et les broches avant de générer ou téléverser le firmware. Aucune commande physique n’a été envoyée. '+(result.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.');
 }finally{
  button.disabled=false;button.textContent='Laisser l’IA remplir les champs';
 }
}

function cameraFrame(){var v=$('v14Camera');if(!v||!v.srcObject||v.readyState<2||!v.videoWidth)throw new Error('Active la caméra et attends son image.');var c=document.createElement('canvas'),scale=Math.min(1,1280/v.videoWidth);c.width=Math.round(v.videoWidth*scale);c.height=Math.round(v.videoHeight*scale);c.getContext('2d').drawImage(v,0,0,c.width,c.height);var url=c.toDataURL('image/jpeg',.72);if(url.length>4500000)url=c.toDataURL('image/jpeg',.55);if(url.length>4900000)throw new Error('Image de caméra trop volumineuse.');return url;}
function renderCommands(list){var root=$('v45Commands');root.replaceChildren();(Array.isArray(list)?list.slice(0,8):[]).forEach(function(item){var c=item.command||item,validator=window.eluneaV28Arduino&&window.eluneaV28Arduino.commandReason,reason=validator?validator(c):'Validateur matériel indisponible.',row=document.createElement('div');row.className='v45-command';var label=document.createElement('span'),line='commande inconnue';try{line=commandLine(c);}catch(e){}label.textContent=String(item.description||c.type)+' · '+line+(reason?' · '+reason:'');var button=document.createElement('button');button.type='button';button.className='btn secondary';button.textContent='Confirmer et envoyer';button.disabled=!!reason||!window.eluneaHardware||!window.eluneaHardware.isConnected();button.onclick=async function(){try{var latest=validator&&validator(c);if(latest)throw new Error(latest);if(!confirm('Envoyer à la carte : '+line+' ? Vérifie driver, alimentation, zone dégagée et arrêt d’urgence matériel.'))return;await window.eluneaHardware.write(line);button.disabled=true;button.textContent='Envoyée';$('v45VisionStatus').textContent='Commande confirmée et envoyée : '+line;}catch(e){$('v45VisionStatus').textContent=e.message;}};row.append(label,button);root.append(row);});}
async function analyzeVision(periodic){if(state.vision)return;state.vision=true;$('v45VisionStatus').textContent='Analyse visuelle…';try{var image=await cameraFrame(),b=board(),plan=window.eluneaGetRobotPlan?window.eluneaGetRobotPlan():null,result=await api()({action:'analysis',providerPreference:'auto',freeOnly:true,system:'Tu es le module de perception d’Elunea. Décris uniquement ce qui est visible. Distingue observations, incertitudes et conseils. La caméra et la carte sont deux appareils distincts. Retourne un JSON français avec summary, observations, recommendations, proposedCommands. Chaque commande a description et command. Types permis : pin_write, pwm_write, servo_write, motor, stepper, digital_read, analog_read, stop. N’invente jamais les broches ; ne propose aucune sortie si le plan ou le firmware ne l’autorise pas. Aucune commande ne part automatiquement. Moteurs et pompes exigent driver, alimentation séparée, zone dégagée et arrêt d’urgence.',messages:[{role:'user',content:[{type:'text',text:'Carte : '+b.name+'. Capacités : '+(b.caps?JSON.stringify(b.caps):'non confirmées')+'. Plan : '+(plan?JSON.stringify(plan).slice(0,7000):'aucun')+'. Analyse la scène sans inventer des branchements.'},{type:'image_url',image_url:{url:image}}]}]});var visionText=analysisText(result),parsed=parseJSON(visionText);$('v45VisionOutput').textContent=(parsed&&parsed.summary||visionText.slice(0,2000)||'Analyse reçue.')+'\n\n'+(parsed&&Array.isArray(parsed.observations)?parsed.observations.join('\n'):'')+'\n\n'+(parsed&&Array.isArray(parsed.recommendations)?parsed.recommendations.join('\n'):'');renderCommands(parsed&&parsed.proposedCommands||[]);$('v45VisionStatus').textContent='Analyse terminée. Les propositions restent à confirmer individuellement. '+(result.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.');}catch(e){$('v45VisionStatus').textContent='Vision : '+e.message;if(!periodic)throw e;}finally{state.vision=false;}}
function stopMonitor(){if(state.timer)clearInterval(state.timer);state.timer=null;if($('v45Monitor'))$('v45Monitor').checked=false;}
function bindArduino(){
 $('v45Tasks').onclick=function(e){
  var btn=e.target.closest('[data-task]');if(!btn)return;var t=tasks.find(function(x){return x.id===btn.dataset.task;});if(!t)return;
  state.task=t.id;document.querySelectorAll('#v45Tasks [data-task]').forEach(function(x){x.setAttribute('aria-pressed',String(x===btn));});
  $('v45FreeProject').value=t.prompt;renderModules(t.mods);$('v45SetupDetails').open=true;$('v45FreeProject').focus();$('v45PromptCard').scrollIntoView({behavior:'smooth',block:'start'});
 };
 $('v45AddModules').onclick=function(){try{$('v45ArduinoStatus').textContent=addModules(selectedModules())+' extension(s) ajoutée(s) au plan. Vérifie le brochage et les tensions.';}catch(e){$('v45ArduinoStatus').textContent=e.message;}};
 $('v45AutoFill').onclick=function(){autoConfigureArduino().catch(function(e){$('v45AutoFillStatus').textContent='Configuration IA impossible : '+e.message;});};
 $('v45ShowExample').onclick=function(){
  var plan=$('v45PlanCard'),diagram=$('arduinoPlanPanel');
  if(plan)plan.hidden=false;if(diagram)diagram.hidden=false;
  if($('v27ArduinoDemo'))$('v27ArduinoDemo').click();
  if(plan)plan.scrollIntoView({behavior:'smooth',block:'start'});
 };
 $('v45FreeProject').addEventListener('keydown',function(event){if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();autoConfigureArduino().catch(function(e){$('v45AutoFillStatus').textContent='Configuration IA impossible : '+e.message;});}});
 $('v45GenerateFirmware').onclick=function(){generateFirmware().catch(function(e){$('v45FirmwareStatus').textContent='Génération impossible : '+e.message;});};
 $('v45CamStart').onclick=function(){if($('v14CameraStart'))$('v14CameraStart').click();};
 $('v45CamStop').onclick=function(){stopMonitor();if($('v14CameraStop'))$('v14CameraStop').click();$('v45VisionStatus').textContent='Caméra arrêtée.';};
 $('v45Vision').onclick=function(){analyzeVision(false).catch(function(e){$('v45VisionStatus').textContent=e.message;});};
 $('v45TelemetryMode').onchange=updateTelemetryPins;
 $('v45TelemetryStart').onclick=function(){startTelemetry().catch(function(e){$('v45TelemetryStatus').textContent=e.message;});};
 $('v45TelemetryStop').onclick=function(){stopTelemetry().catch(function(e){$('v45TelemetryStatus').textContent=e.message;});};
 $('v45RuleEnable').onchange=function(){if($('v45RuleEnable').checked)armReactiveRule().catch(function(e){$('v45RuleEnable').checked=false;$('v45RuleStatus').textContent=e.message;});else disarmReactiveRule();};
 $('v45RuleStop').onclick=function(){disarmReactiveRule();};
 bindDriveControls();
 $('v45RefreshAI').onclick=refreshAI;
 window.addEventListener('elunea:device-capabilities',updateHardwareOptions);
 window.addEventListener('elunea:device-status',updateHardwareOptions);
 window.addEventListener('elunea:device-response',onDeviceResponse);
 if($('v27BoardSelect'))$('v27BoardSelect').addEventListener('change',updateHardwareOptions);
 if($('v14BoardInfo')&&typeof MutationObserver!=='undefined'){
  var obs=new MutationObserver(updateHardwareOptions);obs.observe($('v14BoardInfo'),{childList:true,subtree:true,characterData:true});
  window.addEventListener('pagehide',function(){obs.disconnect();},{once:true});
 }
 refreshAI();updateHardwareOptions();
}
async function refreshAI(){var root=$('v45AIProviders');if(!root)return;root.textContent='Lecture des moteurs gratuits actifs…';try{var d=await api()({action:'providers'}),items=[['OpenRouter Free',d.providers&&d.providers.openrouter],['AI Horde',d.providers&&d.providers.aihorde]];if(d.geminiFreeMedia&&d.geminiFreeMedia.transcription)items.push(['Gemini · transcription audio uniquement',true]);root.replaceChildren();items.forEach(function(x){var card=document.createElement('div');card.className='v45-provider';var name=document.createElement('b'),status=document.createElement('small');name.textContent=x[0];status.textContent=x[1]?'Configuré':'Non configuré / indisponible';card.append(name,status);root.append(card);});(d.providerUsage||[]).filter(function(x){return x.remaining===0;}).forEach(function(x){var card=document.createElement('div');card.className='v45-provider';card.textContent='Quota épuisé aujourd’hui : '+x.provider;root.append(card);});}catch(e){root.textContent='État des moteurs indisponible : '+e.message;}}

function optionList(select,items,selected){
 if(!select)return;select.replaceChildren();
 items.forEach(function(item){var option=document.createElement('option');option.value=String(item.value);option.textContent=String(item.label);select.append(option);});
 if(selected!==undefined&&items.some(function(x){return String(x.value)===String(selected);}))select.value=String(selected);
}
function capabilities(){return board().caps||null;}
function pinRows(caps){
 var digital=(caps&&Array.isArray(caps.digitalPins)?caps.digitalPins:[]).map(function(pin){return {value:Number(pin),label:'D'+pin};});
 var pwm=(caps&&Array.isArray(caps.pwmPins)?caps.pwmPins:[]).map(function(pin){return {value:Number(pin),label:'D'+pin};});
 var analog=(caps&&Array.isArray(caps.analogPins)?caps.analogPins:[]).map(function(item){return typeof item==='object'?{value:Number(item.pin),label:'A'+item.channel+' · D'+item.pin}:{value:Number(item),label:'A'+item};});
 return {digital:digital,pwm:pwm,analog:analog};
}
function updateTelemetryPins(){
 var caps=capabilities(),pins=pinRows(caps),mode=$('v45TelemetryMode')&&$('v45TelemetryMode').value||'A',items=mode==='A'?pins.analog:pins.digital;
 optionList($('v45TelemetryPin'),items,items.length?items[0].value:undefined);
 if(!items.length&&$('v45TelemetryStatus'))$('v45TelemetryStatus').textContent=mode==='A'?'Aucune entrée analogique annoncée par cette carte.':'Aucune broche numérique annoncée par cette carte.';
}
function updateHardwareOptions(){
 var caps=capabilities(),connected=!!(window.eluneaHardware&&window.eluneaHardware.isConnected()),pins=pinRows(caps);
 optionList($('v45RuleStep'),pins.digital);
 optionList($('v45RuleDir'),pins.digital,pins.digital.length>1?pins.digital[1].value:undefined);
 optionList($('v45LeftPwm'),pins.pwm);optionList($('v45RightPwm'),pins.pwm,pins.pwm.length>1?pins.pwm[1].value:undefined);
 optionList($('v45LeftDir'),pins.digital);optionList($('v45RightDir'),pins.digital,pins.digital.length>1?pins.digital[1].value:undefined);
 updateTelemetryPins();
 var status=$('v45BoardStatus');
 if(status)status.textContent=connected&&caps?'Connectée : '+(caps.board||board().name)+' · '+pins.digital.length+' broches numériques · '+pins.pwm.length+' PWM · '+pins.analog.length+' analogiques.':'Choisis le modèle puis connecte la carte en USB ou Bluetooth LE pour lire ses vraies capacités.';
 var driveStatus=$('v45DriveStatus');
 var motorReady=!!(connected&&caps&&(caps.commands||[]).indexOf('MOTOR')>=0&&pins.pwm.length>=2&&pins.digital.length>=2);
 if(driveStatus)driveStatus.textContent=motorReady?'Carte prête. Sélectionne les broches PWM/DIR correspondant à tes deux drivers.':'Connecte une carte ELUNEA/2 qui annonce MOTOR et au moins deux PWM et deux broches numériques.';
 if($('v45TelemetryStart'))$('v45TelemetryStart').disabled=!(connected&&caps&&(caps.commands||[]).indexOf('STREAM')>=0);
 if($('v45RuleEnable'))$('v45RuleEnable').disabled=!(connected&&caps&&(caps.commands||[]).indexOf('STEPPER_V')>=0);
 document.querySelectorAll('[data-drive]').forEach(function(button){button.disabled=!motorReady;});
 if($('v45DriveStop'))$('v45DriveStop').disabled=!connected;
}
function drawTelemetry(){
 var canvas=$('v45TelemetryChart');if(!canvas)return;
 var rect=canvas.getBoundingClientRect(),width=Math.max(300,Math.round(rect.width*(window.devicePixelRatio||1))),height=Math.max(120,Math.round((rect.height||150)*(window.devicePixelRatio||1)));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 var ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.clearRect(0,0,width,height);ctx.lineWidth=1;ctx.strokeStyle='rgba(145,160,185,.22)';
 for(var y=1;y<4;y++){ctx.beginPath();ctx.moveTo(0,height*y/4);ctx.lineTo(width,height*y/4);ctx.stroke();}
 var values=state.telemetry.history;if(values.length<2)return;
 var min=Math.min.apply(null,values.map(function(x){return x.value;})),max=Math.max.apply(null,values.map(function(x){return x.value;}));
 if(max===min){max+=1;min-=1;}
 ctx.lineWidth=2;ctx.strokeStyle='#8b7cff';ctx.beginPath();
 values.forEach(function(item,index){var x=index/(Math.max(1,values.length-1))*width,y=height-(item.value-min)/(max-min)*height;if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();
}
async function startTelemetry(){
 if(!window.eluneaHardware||!window.eluneaHardware.isConnected())throw new Error('Connecte d’abord la carte.');
 if(state.telemetry.active)await stopTelemetry();
 var caps=capabilities();if(!caps||(caps.commands||[]).indexOf('STREAM')<0)throw new Error('Le firmware ne prend pas en charge les flux STREAM. Téléverse le firmware universel Elunea V28 ou plus récent.');
 var pin=Number($('v45TelemetryPin').value),mode=$('v45TelemetryMode').value,interval=Number($('v45TelemetryRate').value);
 if(!Number.isInteger(pin)||interval<50||interval>2000)throw new Error('Choix d’entrée ou période invalide.');
 await window.eluneaHardware.streamSensor(pin,mode,interval);
 state.telemetry={active:true,pin:pin,mode:mode,interval:interval,history:[],lastAt:0};
 $('v45TelemetryStart').disabled=true;$('v45TelemetryStop').disabled=false;
 $('v45TelemetryValue').textContent='—';
 $('v45TelemetryStatus').textContent='Flux actif · '+(mode==='A'?'analogique':'numérique')+' · broche '+pin+' · période demandée '+interval+' ms.';
}
async function stopTelemetry(){
 if(state.rule.armed)await disarmReactiveRule();
 if(window.eluneaHardware&&window.eluneaHardware.isConnected())await window.eluneaHardware.stopSensorStream();
 state.telemetry.active=false;
 if($('v45TelemetryStart'))$('v45TelemetryStart').disabled=!window.eluneaHardware?.isConnected?.();
 if($('v45TelemetryStop'))$('v45TelemetryStop').disabled=true;
 if($('v45TelemetryStatus'))$('v45TelemetryStatus').textContent='Flux arrêté.';
}
function onDeviceResponse(event){
 var p=event&&event.detail;if(!p||p.type!=='sensor')return;
 if(state.telemetry.active&&Number(p.pin)===state.telemetry.pin&&p.mode===(state.telemetry.mode==='A'?'analog':'digital')){
  var now=performance.now();state.telemetry.history.push({value:Number(p.value),at:now,deviceTime:p.timeMs});
  if(state.telemetry.history.length>100)state.telemetry.history.shift();
  var value=$('v45TelemetryValue'),meta=$('v45TelemetryMeta');
  if(value)value.textContent=String(p.value);
  if(meta){var hz=state.telemetry.lastAt?1000/(now-state.telemetry.lastAt):0;meta.textContent=(p.mode==='analog'?'Analogique':'Numérique')+' · broche '+p.pin+' · '+(hz?hz.toFixed(1)+' mesures/s':'mesure reçue')+(Number.isFinite(p.timeMs)?' · carte '+p.timeMs+' ms':'');}
  state.telemetry.lastAt=now;drawTelemetry();
  if(state.rule.armed){
   if(state.rule.watchdog)clearTimeout(state.rule.watchdog);
   state.rule.watchdog=setTimeout(function(){disarmReactiveRule().catch(function(){});},350);
   processReactiveRule(Number(p.value),now);
  }
 }
}
async function armReactiveRule(){
 if(!state.telemetry.active)throw new Error('Démarre d’abord le flux d’un capteur.');
 if(state.telemetry.interval>100)throw new Error('Pour une réaction plus suivie, règle le flux capteur sur 50 ou 100 ms. Cela reste une automatisation non déterministe de navigateur, pas une boucle d’équilibrage.');
 if(!window.eluneaHardware||!window.eluneaHardware.isConnected())throw new Error('Aucune carte connectée.');
 var caps=capabilities(),step=Number($('v45RuleStep').value),dir=Number($('v45RuleDir').value),speed=Number($('v45RuleSpeed').value),threshold=Number($('v45RuleThreshold').value);
 if(!caps||(caps.commands||[]).indexOf('STEPPER_V')<0)throw new Error('Ce firmware ne prend pas en charge le pilotage continu du pas à pas.');
 if(!Number.isInteger(step)||!Number.isInteger(dir)||step===dir||!Number.isInteger(speed)||speed===0||Math.abs(speed)>200||!Number.isFinite(threshold))throw new Error('Vérifie les broches STEP/DIR, la vitesse et le seuil.');
 if(!confirm('Armer cette règle locale ? Quand le capteur franchira le seuil, Elunea commandera le moteur pas à pas. La réaction dépend du flux USB/BLE et du navigateur. Le watchdog firmware coupe le pas à pas si les rafraîchissements cessent. Garde la zone dégagée et un arrêt d’urgence matériel.'))throw new Error('Activation annulée.');
 state.rule={armed:true,running:false,busy:false,lastSent:0,watchdog:null};
 $('v45RuleStatus').textContent='Règle armée · en attente du seuil.';
}
async function disarmReactiveRule(){
 state.rule.armed=false;
 if(state.rule.watchdog)clearTimeout(state.rule.watchdog);
 var step=Number($('v45RuleStep')&&$('v45RuleStep').value),dir=Number($('v45RuleDir')&&$('v45RuleDir').value);
 if(state.rule.running&&window.eluneaHardware&&window.eluneaHardware.isConnected()&&Number.isInteger(step)&&Number.isInteger(dir)){
  try{await window.eluneaHardware.setStepperVelocity(step,dir,0);}catch(_){}
 }
 state.rule.running=false;state.rule.busy=false;
 if($('v45RuleEnable'))$('v45RuleEnable').checked=false;
 if($('v45RuleStatus'))$('v45RuleStatus').textContent='Règle désarmée ; axe arrêté si une commande était active.';
}
async function processReactiveRule(value,now){
 var condition=$('v45RuleCondition').value==='above'?value>=Number($('v45RuleThreshold').value):value<=Number($('v45RuleThreshold').value);
 if(!condition){
  if(state.rule.running&&!state.rule.busy){state.rule.busy=true;try{await window.eluneaHardware.setStepperVelocity(Number($('v45RuleStep').value),Number($('v45RuleDir').value),0);}catch(e){$('v45RuleStatus').textContent='Arrêt demandé : '+e.message;}finally{state.rule.running=false;state.rule.busy=false;}}
  if($('v45RuleStatus'))$('v45RuleStatus').textContent='Règle armée · seuil non atteint.';
  return;
 }
 if(state.rule.busy||now-state.rule.lastSent<160)return;
 state.rule.busy=true;
 try{
  await window.eluneaHardware.setStepperVelocity(Number($('v45RuleStep').value),Number($('v45RuleDir').value),Number($('v45RuleSpeed').value));
  state.rule.running=true;state.rule.lastSent=now;
  $('v45RuleStatus').textContent='Seuil atteint · correction pas à pas active. Le watchdog arrête l’axe si les mesures cessent.';
 }catch(e){await disarmReactiveRule();$('v45RuleStatus').textContent='Règle arrêtée : '+e.message;}
 finally{state.rule.busy=false;}
}
function drivePins(){return {lp:Number($('v45LeftPwm').value),ld:Number($('v45LeftDir').value),rp:Number($('v45RightPwm').value),rd:Number($('v45RightDir').value)};}
async function sendDrive(left,right){
 var p=drivePins();if(!window.eluneaHardware||!window.eluneaHardware.isConnected())throw new Error('Carte déconnectée.');
 if(![p.lp,p.ld,p.rp,p.rd].every(Number.isInteger)||new Set([p.lp,p.ld,p.rp,p.rd]).size!==4)throw new Error('Choisis quatre broches distinctes compatibles avec tes drivers.');
 await window.eluneaHardware.write('MOTOR:'+p.lp+':'+p.ld+':'+left);
 await window.eluneaHardware.write('MOTOR:'+p.rp+':'+p.rd+':'+right);
}
function vectorFor(direction){
 var speed=Math.max(5,Math.min(30,Number($('v45DriveSpeed').value)||15));
 if(direction==='forward')return {left:speed,right:speed};if(direction==='backward')return {left:-speed,right:-speed};
 if(direction==='left')return {left:-speed,right:speed};if(direction==='right')return {left:speed,right:-speed};return {left:0,right:0};
}
async function updateDrive(){
 if(!state.drive.armed||!state.drive.held||state.drive.busy)return;state.drive.busy=true;
 try{var v=vectorFor(state.drive.held);await sendDrive(v.left,v.right);state.drive.lastVector=v;$('v45DriveStatus').textContent='Commande en direct · gauche '+v.left+' % · droite '+v.right+' %. Relâche pour arrêter.';}
 catch(e){await stopDrive();$('v45DriveStatus').textContent='Télécommande arrêtée : '+e.message;}
 finally{state.drive.busy=false;}
}
async function stopDrive(){
 var wasArmed=state.drive.armed;
 if(state.drive.timer)clearInterval(state.drive.timer);state.drive.timer=null;state.drive.held=null;
 if(wasArmed&&window.eluneaHardware&&window.eluneaHardware.isConnected()){try{await sendDrive(0,0);}catch(_){try{await window.eluneaHardware.stop();}catch(__){}}}
 state.drive.armed=false;state.drive.busy=false;if($('v45DriveStatus'))$('v45DriveStatus').textContent='Télécommande relâchée · moteurs arrêtés.';
}
function bindDriveControls(){
 var buttons=document.querySelectorAll('[data-drive]');
 buttons.forEach(function(button){
  button.addEventListener('pointerdown',async function(event){
   event.preventDefault();
   if(state.rule.armed){$('v45DriveStatus').textContent='Désarmer d’abord la règle de réaction.';return;}
   if(!window.eluneaHardware||!window.eluneaHardware.isConnected()){$('v45DriveStatus').textContent='Connecte d’abord la carte.';return;}
   if(!state.drive.armed){
    var caps=capabilities();if(!caps||(caps.commands||[]).indexOf('MOTOR')<0){$('v45DriveStatus').textContent='Le firmware ne permet pas la commande MOTOR.';return;}
    if(!confirm('Activer la télécommande ? Elle attend deux drivers compatibles PWM + DIR. Les moteurs sont limités à 30 % et leur watchdog coupe après 2,5 s sans commande. Vérifie la zone et l’arrêt d’urgence.'))return;
    state.drive.armed=true;
   }
   state.drive.held=button.dataset.drive;try{button.setPointerCapture(event.pointerId);}catch(_){}
   await updateDrive();if(!state.drive.timer)state.drive.timer=setInterval(function(){if(state.drive.held)updateDrive();},400);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(type){button.addEventListener(type,function(){if(state.drive.held)stopDrive();});});
 });
 document.addEventListener('pointerup',function(){if(state.drive.held)stopDrive();});
 $('v45DriveStop').onclick=function(){stopDrive();if(window.eluneaHardware&&window.eluneaHardware.isConnected())window.eluneaHardware.stop().catch(function(){});};
}
async function generateFirmware(){
 var task=tasks.find(function(x){return x.id===state.task;}),items=selectedModules(),b=board();
 var objective=String($('v45FreeProject').value||'').trim()||(task&&task.prompt)||'';
 if(!objective)throw new Error('Décris d’abord le projet que tu veux programmer.');
 if(!$('v27BoardSelect')||!$('v27BoardSelect').value)throw new Error('Choisis d’abord le modèle exact de ta carte cible.');
 var caps=b.caps?JSON.stringify({board:b.caps.board,architecture:b.caps.architecture,digitalPins:b.caps.digitalPins,pwmPins:b.caps.pwmPins,analogPins:b.caps.analogPins,commands:b.caps.commands}):'Carte sélectionnée mais non connectée ; broches à confirmer.';
 var modulesText=items.map(function(x){return x.name+' : '+(x.ports||[]).join(', ')+' — '+x.notes;}).join('\n')||'Extensions à identifier dans la description.';
 $('v45FirmwareStatus').textContent='Les IA gratuites préparent et croisent le firmware…';$('v45GenerateFirmware').disabled=true;
 try{
  var result=await api()({action:'analysis',providerPreference:'auto',freeOnly:true,system:'Tu es une équipe d’ingénieurs embarqués Arduino/C++. Génère un firmware autonome complet pour le projet décrit. Retourne une seule synthèse finale en français contenant exactement un bloc de code .ino (cpp) complet prêt à enregistrer, puis une liste très courte des bibliothèques et branchements. Cible : '+b.name+'. Capacités de carte connues : '+caps+'. Extensions : '+modulesText+'. Contraintes obligatoires : ne jamais inventer une broche ou une bibliothèque non justifiée ; les ports manquants doivent être des constantes clairement identifiées et signalées. Pour le contrôle rapide d’un pendule/robot, la boucle PD/PID doit s’exécuter localement dans le microcontrôleur à période fixe, avec capteur de retour (IMU/encodeur) ; n’utilise ni API cloud ni caméra du navigateur dans la boucle critique. Ajoute calibration, butées, limite de commande, watchdog, arrêt sûr si capteur perdu ou angle dangereux, et commentaires. Pour un moteur pas à pas, génère les impulsions depuis le microcontrôleur à l’aide d’une méthode non bloquante ou d’un timer adapté à la carte. N’affirme pas que le code a été compilé ou testé physiquement. Si une information essentielle manque, indique-la explicitement avant le code et n’invente pas la valeur.',messages:[{role:'user',content:'Projet à programmer librement :\n'+objective+'\n\nGénère le firmware adapté et explique le câblage sûr.'}]});
  var raw=analysisText(result);
  var fence=String.fromCharCode(96).repeat(3),pattern=new RegExp(fence+'(?:cpp|c\\+\\+|ino|arduino)?\\s*([\\s\\S]*?)'+fence,'i'),match=raw.match(pattern),code=match?match[1].trim():'';
  if(!code||!/void\s+setup\s*\(/.test(code)||!/void\s+loop\s*\(/.test(code)){
   $('v45FirmwareResult').hidden=false;$('v45FirmwareResult').textContent=raw.slice(0,6000);
   throw new Error('Le résultat ne contient pas un sketch .ino complet avec setup() et loop(). Consulte le résultat affiché et précise les éléments manquants dans ta demande.');
  }
  var blob=new Blob([code+'\n'],{type:'text/x-arduino; charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='elunea-projet-personnalise.ino';document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);
  $('v45FirmwareStatus').textContent='Firmware .ino téléchargé. Il reste à vérifier les broches, les bibliothèques et à compiler dans Arduino IDE avant le téléversement. '+(result.verification?.note?'Contrôle qualité : '+result.verification.note:'Contrôle qualité final non confirmé.');
  $('v45FirmwareResult').hidden=false;$('v45FirmwareResult').textContent=raw.slice(0,6000);
 }finally{$('v45GenerateFirmware').disabled=false;}
}
function addMobileNavigation(){
 if($('v45MobileNav'))return;var nav=document.createElement('nav');nav.id='v45MobileNav';nav.setAttribute('aria-label','Navigation rapide');
 [['chat','✧','Chat'],['devices','⌘','Arduino'],['atelier','▧','Atelier'],['providers','◉','IA']].forEach(function(item){
  var button=document.createElement('button');button.type='button';button.className='nav-item';button.dataset.view=item[0];
  var icon=document.createElement('span'),label=document.createElement('b');icon.textContent=item[1];label.textContent=item[2];button.append(icon,label);
  nav.append(button);
 });document.body.append(nav);
}
function simplifyNavigation(){
 var start=document.querySelector('[data-nav-group="start"] .nav-group-label');
 var create=document.querySelector('[data-nav-group="create"] .nav-group-label');
 var more=document.querySelector('[data-nav-group="more"] .nav-group-label');
 if(start)start.textContent='Démarrer';
 if(create)create.textContent='Créer & organiser';
 if(more)more.textContent='Plus';
 var labels=document.querySelectorAll('[data-view="devices"],[data-view="atelier"]');
 labels.forEach(function(item){
  var text=item.querySelector('span:last-child');
  if(item.dataset.view==='devices'&&text)text.textContent='Arduino';
  if(item.dataset.view==='atelier'&&text)text.textContent='Atelier intelligent';
 });
}
async function cleanupRealtime(){
 stopMonitor();
 try{await disarmReactiveRule();}catch(_){}
 try{await stopTelemetry();}catch(_){}
 try{await stopDrive();}catch(_){}
 if(window.eluneaHardware&&window.eluneaHardware.isConnected()){try{await window.eluneaHardware.stop();}catch(_){}}
}

function buildStudio(){var screen=$('screen-atelier');if(!screen||$('v45StudioTools'))return;screen.querySelectorAll('.v14-module-grid,.v14-workbench-grid').forEach(function(node){node.hidden=true;});var panel=document.createElement('section');panel.id='v45StudioTools';panel.className='panel v45-panel';panel.innerHTML='<span class="eyebrow">V45 · STUDIO MULTI‑IA</span><h2>Outils spécialisés et coordinateur</h2><div class="v45-cols"><section><h3>Améliorateur de prompts</h3><p class="v45-note">Une IA gratuite reformule ton prompt selon le domaine ; tu valides avant de l’utiliser.</p><label>Objectif<select id="v45PromptType" class="select-control"><option value="general">Assistant général</option><option value="arduino">Arduino / robotique</option><option value="3d">Modèle 3D</option><option value="research">Recherche</option><option value="file">Gros fichier</option></select></label><textarea id="v45PromptInput" rows="4" placeholder="Colle ton prompt…"></textarea><div class="v45-actions"><button class="btn primary" id="v45Improve" type="button">Améliorer</button><button class="btn secondary" id="v45Apply" type="button">Utiliser ce prompt</button></div><pre id="v45PromptOutput" class="v45-out">Le prompt amélioré apparaîtra ici.</pre></section><section><h3>Recherche Google</h3><p class="v45-note">Ouvre Google dans un nouvel onglet. Cette version ne récupère pas automatiquement les pages dans Elunea.</p><input id="v45Google" class="text-control" maxlength="400" placeholder="Recherche Google…"><div class="v45-actions"><button id="v45GoogleGo" class="btn primary" type="button">Rechercher sur Google</button><button id="v45GoogleChat" class="btn secondary" type="button">Analyser cette requête</button></div></section></div><hr><div class="v45-cols"><section><h3>Analyse de gros documents</h3><p class="v45-note">Extraction locale PDF et texte/code. Limite V45 : 30 Mo et 20 segments. Le texte n’est transmis aux IA qu’après confirmation. PDF scannés sans texte non reconnus.</p><input type="file" id="v45File" accept=".pdf,.txt,.md,.csv,.json,.xml,.log,.ino,.c,.cpp,.h,.js,.ts,.py,.sql,.html,.css,.docx,.xlsx,.pptx,.odt,.ods,.odp"><p id="v45FileInfo" class="v45-note">Aucun document.</p><div class="v45-progress"><i id="v45FileBar"></i></div><div class="v45-actions"><button id="v45FileRun" class="btn primary" type="button" disabled>Analyser le document</button><button id="v45FileStop" class="btn secondary" type="button" disabled>Arrêter</button></div><p id="v45FileStatus" class="v45-status">Extraction locale puis routage gratuit multi‑IA.</p><pre id="v45FileOutput" class="v45-out">Résumé du document…</pre></section><section><h3>Modèles et outils 3D</h3><p class="v45-note">Statut des fournisseurs réellement configurés. Les services 3D facturés ne sont jamais activés automatiquement.</p><button id="v45Refresh3D" class="btn secondary" type="button">Actualiser les moteurs 3D</button><label>Importer pour analyse <input type="file" id="v45ThreeFile" accept=".glb,.gltf,.obj,.stl,.ply,.fbx,.3mf"></label><p class="v45-note">Le fichier est chargé dans le visualiseur puis sa capture et ses métadonnées peuvent être envoyées à l’IA.</p><div id="v45ThreeProviders" class="v45-providers">Chargement…</div><div class="v45-actions"><button id="v45Open3D" class="btn primary" type="button">Ouvrir le visualiseur 3D</button><button id="v45Analyze3D" class="btn secondary" type="button">Analyser le modèle chargé</button><button id="v45Improve3D" class="btn secondary" type="button">Améliorer le prompt 3D</button></div><p id="v45ThreeStatus" class="v45-status">Aucun modèle analysé.</p><pre id="v45ThreeOutput" class="v45-out">Résultat 3D…</pre><p class="v45-note">L’IA voit les métadonnées et une capture du visualiseur si accessible ; elle ne prétend pas avoir analysé les polygones ou dimensions sans données géométriques.</p></section></div>';var intro=screen.querySelector('.screen-intro');if(intro)intro.insertAdjacentElement('afterend',panel);else screen.prepend(panel);bindStudio();}
function loadV45Library(name,url,ready){
 if(ready())return Promise.resolve();
 var existing=document.querySelector('script[data-v45-lib="'+name+'"]');
 if(existing)return new Promise(function(resolve,reject){
  if(ready())return resolve();
  existing.addEventListener('load',function(){ready()?resolve():reject(new Error('La bibliothèque '+name+' n’a pas exposé son API.'));},{once:true});
  existing.addEventListener('error',function(){reject(new Error('Impossible de charger la bibliothèque '+name+'.'));},{once:true});
 });
 return new Promise(function(resolve,reject){
  var script=document.createElement('script');
  script.async=true;
  script.dataset.v45Lib=name;
  script.src=url;
  script.crossOrigin='anonymous';
  script.onload=function(){ready()?resolve():reject(new Error('La bibliothèque '+name+' n’a pas exposé son API.'));};
  script.onerror=function(){reject(new Error('Échec du téléchargement de '+name+'. Vérifie la connexion internet.'));};
  document.head.appendChild(script);
 });
}
async function readDocumentText(file,limit){
 var max=Number(limit)||230000,out='';
 if(typeof file.stream!=='function'||typeof TextDecoder==='undefined')return String(await file.text()).slice(0,max);
 var reader=file.stream().getReader(),decoder=new TextDecoder('utf-8'),truncated=false;
 try{
  while(out.length<max){
   var item=await reader.read();
   if(item.done)break;
   out+=decoder.decode(item.value,{stream:true}).slice(0,max-out.length);
  }
  if(out.length>=max){truncated=true;await reader.cancel();}
  else out+=decoder.decode();
 }finally{try{reader.releaseLock();}catch(_){}}
 return out.slice(0,max)+(truncated?'\n[Extraction interrompue au plafond de 230 000 caractères.]':'');
}
async function extractFile(file){
 var ext=String(file.name||'').split('.').pop().toLowerCase(),MAX_TEXT=230000;
 if(file.size>30*1024*1024)throw new Error('Taille maximale pour l’analyse documentaire : 30 Mo par fichier.');
 if(ext==='pdf'){
  await loadV45Library('pdfjs','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',function(){return !!(window.pdfjsLib&&window.pdfjsLib.getDocument);});
  var pdfjs=window.pdfjsLib;
  pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise,text='',pageCount=0;
  for(var i=1;i<=pdf.numPages&&i<=1000&&text.length<MAX_TEXT;i++){
   var page=await pdf.getPage(i),data=await page.getTextContent();
   text+='\n[Page '+i+'] '+data.items.map(function(x){return x.str||'';}).join(' ');
   pageCount=i;
  }
  if(pdf.numPages>pageCount)text+='\n[Document tronqué : '+pageCount+' pages parcourues sur '+pdf.numPages+' ; limite de texte extraite atteinte.]';
  if(!text.trim())throw new Error('Aucun texte PDF extractible (document probablement numérisé). Une analyse visuelle OCR distincte est nécessaire.');
  return text.slice(0,MAX_TEXT);
 }
 if(['docx','xlsx','pptx','odt','ods','odp','zip','epub'].indexOf(ext)>=0){
  await loadV45Library('jszip','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',function(){return !!window.JSZip;});
  var zip=await window.JSZip.loadAsync(file),paths=Object.keys(zip.files).filter(function(n){return !zip.files[n].dir;});
  if(paths.length>1200)throw new Error('Archive contenant trop de fichiers internes ; refusée par sécurité.');
  var uncompressed=0;
  paths.forEach(function(n){var meta=zip.files[n]._data;if(meta&&Number.isFinite(meta.uncompressedSize))uncompressed+=meta.uncompressedSize;});
  if(uncompressed>120000000)throw new Error('Archive décompressée trop volumineuse (limite 120 Mo).');
  var output=[];
  if(ext==='zip'||ext==='epub'){
   var textExtensions=['txt','md','markdown','rst','csv','tsv','json','jsonl','xml','log','ini','env','toml','yaml','yml','js','mjs','cjs','ts','tsx','jsx','py','ipynb','r','rmd','jl','sql','graphql','gql','proto','html','htm','xhtml','opf','ncx','css','scss','sass','less','svg','ino','pde','c','h','hh','cpp','hpp','cc','java','kt','kts','rs','go','php','rb','swift','dart','lua','pl','ex','exs','clj','scala','vue','svelte','astro','sh','bash','bat','ps1','rtf','tex','bib','scad','gcode'];
   var entries=paths.filter(function(path){return textExtensions.indexOf(String(path).split('.').pop().toLowerCase())>=0;}).slice(0,200);
   for(var zi=0;zi<entries.length&&output.join('\n').length<MAX_TEXT;zi++){
    var zipText=await zip.file(entries[zi]).async('text');
    if(String(entries[zi]).toLowerCase().endsWith('.rtf'))zipText=zipText.replace(/\\[a-z]+-?\d* ?|[{}]/gi,' ').replace(/\s+/g,' ');
    var current=output.join('\n').length;
    output.push('--- '+entries[zi]+' ---\n'+zipText.slice(0,Math.max(0,MAX_TEXT-current)));
   }
  }else if(ext==='xlsx'){
   var shared=[],sharedFile=zip.file('xl/sharedStrings.xml');
   if(sharedFile){
    var sharedDoc=new DOMParser().parseFromString(await sharedFile.async('string'),'application/xml');
    shared=Array.from(sharedDoc.getElementsByTagName('*')).filter(function(n){return n.localName==='si';}).map(function(si){return Array.from(si.getElementsByTagName('*')).filter(function(n){return n.localName==='t';}).map(function(n){return n.textContent||'';}).join('');});
   }
   var sheets=paths.filter(function(n){return /^xl\/worksheets\/sheet\d+\.xml$/.test(n);}).sort();
   for(var si=0;si<sheets.slice(0,100).length&&output.join('\n').length<MAX_TEXT;si++){
    var sheetName=sheets[si],sheetDoc=new DOMParser().parseFromString(await zip.file(sheetName).async('string'),'application/xml');
    var rows=Array.from(sheetDoc.getElementsByTagName('*')).filter(function(n){return n.localName==='row';}),rowLines=[];
    rows.forEach(function(row){var cells=Array.from(row.getElementsByTagName('*')).filter(function(n){return n.localName==='c';}),values=[];cells.forEach(function(cell){var v=Array.from(cell.getElementsByTagName('*')).find(function(n){return n.localName==='v';}),value=v?(v.textContent||''):'';if(cell.getAttribute('t')==='s')value=shared[Number(value)]||value;else if(cell.getAttribute('t')==='inlineStr')value=Array.from(cell.getElementsByTagName('*')).filter(function(n){return n.localName==='t';}).map(function(n){return n.textContent||'';}).join('');if(value!=='')values.push((cell.getAttribute('r')||'')+': '+value);});if(values.length)rowLines.push(values.join(' | '));});
    if(rowLines.length)output.push('['+sheetName+']\n'+rowLines.join('\n'));
   }
  }else{
   var wanted=ext==='docx'?paths.filter(function(n){return n==='word/document.xml'||/^word\/(header|footer)\d*\.xml$/.test(n);}).sort():ext==='pptx'?paths.filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);}).sort():paths.filter(function(n){return n==='content.xml';});
   for(var j=0;j<wanted.slice(0,120).length&&output.join('\n').length<MAX_TEXT;j++){
    var name=wanted[j],doc=new DOMParser().parseFromString(await zip.file(name).async('string'),'application/xml');
    if(doc.querySelector('parsererror'))continue;
    var tags=Array.from(doc.getElementsByTagName('*')),values=[];
    if(ext==='docx'||ext==='pptx')values=tags.filter(function(n){return n.localName==='t';}).map(function(n){return (n.textContent||'').trim();}).filter(Boolean);
    else values=tags.filter(function(n){return (n.localName==='p'||n.localName==='h')&&String(n.namespaceURI||'').indexOf('opendocument:xmlns:text')>=0;}).map(function(n){return (n.textContent||'').trim();}).filter(Boolean);
    if(values.length)output.push('['+name+']\n'+values.join(' '));
   }
  }
  if(!output.length)throw new Error('Aucun texte extractible dans ce document ou cette archive.');
  return output.join('\n\n').slice(0,MAX_TEXT);
 }
 var textExtensions=['txt','text','md','markdown','rst','csv','tsv','json','jsonl','ndjson','ipynb','xml','log','ino','pde','c','h','hh','cpp','hpp','cc','js','mjs','cjs','ts','tsx','jsx','py','pyw','r','rmd','jl','sql','graphql','gql','proto','html','htm','xhtml','css','yaml','yml','ini','env','toml','sh','bash','bat','ps1','java','kt','kts','rs','go','php','rb','swift','dart','lua','pl','pm','ex','exs','clj','scala','vue','svelte','astro','scss','sass','less','svg','tex','bib','rtf','scad','gcode','tf','hcl','prisma','gradle','mk','make','dockerfile'];
 if(textExtensions.indexOf(ext)>=0||String(file.type||'').indexOf('text/')===0){
  var text=await readDocumentText(file,MAX_TEXT);
  if(ext==='rtf')text=text.replace(/\\[a-z]+-?\d* ?|[{}]/gi,' ').replace(/\s+/g,' ');
  return text;
 }
 throw new Error('Format non pris en charge pour l’extraction documentaire : .'+ext+'. Le fichier peut être conservé, mais il n’est pas encore interprétable par le moteur de texte.');
}
function splitChunks(text){var out=[],offset=0,size=11500;while(offset<text.length&&out.length<20){var end=Math.min(text.length,offset+size);if(end<text.length){var boundary=Math.max(text.lastIndexOf('\n\n',end),text.lastIndexOf('\n',end));if(boundary>offset+size*.55)end=boundary;}out.push(text.slice(offset,end).trim());offset=end;}return out.filter(Boolean);}
async function analyzeFile(fileOverride, onProgress){
  if(state.fileBusy)throw new Error('Une autre analyse de document est déjà en cours.');
  var file=fileOverride||$('v45File').files[0];
  if(!file)return '';
  state.fileBusy=true;state.stopFile=false;
  if($('v45FileRun'))$('v45FileRun').disabled=true;
  if($('v45FileStop'))$('v45FileStop').disabled=false;
  var report=function(message,progress){
    if($('v45FileStatus'))$('v45FileStatus').textContent=message;
    if(Number.isFinite(progress)&&$('v45FileBar'))$('v45FileBar').style.width=Math.max(0,Math.min(100,progress))+'%';
    if(typeof onProgress==='function'){try{onProgress(message,progress);}catch(_){}}
  };
  try{
    report('Extraction locale de '+file.name+'…',0);
    var text=await extractFile(file);
    if(!text.trim())throw new Error('Aucun texte extractible ; le PDF peut être un scan image.');
    var maxChars=230000;
    if(text.length>maxChars)text=text.slice(0,maxChars-100)+'\n[Extrait limité à 230 000 caractères pour préserver les quotas et la mémoire.]';
    var parts=splitChunks(text);
    if(!parts.length||parts.length>20||text.length>parts.length*11500)throw new Error('Le document dépasse la capacité de traitement par segments (20 segments maximum).');
    if(!confirm('Analyser '+file.name+' : '+parts.length+' segments. Le texte extrait sera transmis aux fournisseurs IA gratuits configurés. Continuer ?'))return '';
    var summaries=[];
    for(var i=0;i<parts.length;i++){
      if(state.stopFile)break;
      report('Analyse du segment '+(i+1)+'/'+parts.length+' · '+file.name,Math.round(i/parts.length*100));
      var result=await api()({action:'chat',providerPreference:'auto',freeOnly:true,system:'Résume fidèlement ce segment en français. Préserve chiffres, dates, noms, étapes et limites. N’invente rien. Signale les références de section ou de page quand elles sont présentes.',messages:[{role:'user',content:'Fichier '+file.name+' · segment '+(i+1)+'/'+parts.length+'\n\n'+parts[i]}]});
      var summary=requireVerifiedChatText(result,'le résumé du segment'),summaryExcerpt=summary.slice(0,1000);
      summaries.push('Segment '+(i+1)+' · '+(result.providerLabel||result.provider||'IA')+'\n'+(summaryExcerpt||'Aucun résultat retourné.')+(summary.length>summaryExcerpt.length?' [résumé de segment abrégé]':''));
      report('Segment '+(i+1)+'/'+parts.length+' terminé · '+file.name,Math.round((i+1)/parts.length*90));
    }
    if(state.stopFile){report('Analyse interrompue : '+summaries.length+'/'+parts.length+' segments traités.',100);return '';}
    if(!summaries.length)throw new Error('Aucun segment n’a pu être analysé.');
    report('Synthèse croisée du document…',92);
    var final=await api()({action:'analysis',providerPreference:'auto',freeOnly:true,system:'Tu es le coordinateur documentaire d’Elunea. Produis une synthèse fidèle et exploitable : résumé, informations clés, chiffres et dates, décisions, tâches, risques, ambiguïtés et contradictions. Cite les numéros de segments lorsque cela aide à retrouver la source. Distingue clairement les éléments présents dans le document des déductions. N’invente rien.',messages:[{role:'user',content:'Document '+file.name+'\n\n'+summaries.join('\n\n')}]});
    var successfulModels=(final.outputs||[]).filter(function(x){return x.text;}).length;
    var reviewedModels=Number(final.modelsConsulted)||successfulModels;
    var finalText=analysisText(final).trim();
    if(!finalText)throw new Error('La synthèse finale est vide.');
    if(reviewedModels)finalText+='\n\nContrôle croisé : '+reviewedModels+' modèle(s) IA ont contribué à la synthèse du document.';finalText+='\n\n'+(final.verification?.note?'Contrôle qualité final : '+final.verification.note:'Contrôle qualité final non confirmé.');
    if($('v45FileOutput')){$('v45FileOutput').hidden=false;$('v45FileOutput').textContent=finalText;}
    report('Analyse terminée : '+summaries.length+'/'+parts.length+' segments · '+file.name,100);
    return finalText;
  }catch(e){
    report('Erreur : '+String(e&&e.message||e),0);
    if(fileOverride)throw e;
    return '';
  }finally{
    state.fileBusy=false;
    if($('v45FileRun'))$('v45FileRun').disabled=!$('v45File')?.files?.length;
    if($('v45FileStop'))$('v45FileStop').disabled=true;
  }
}
async function refresh3D(){var root=$('v45ThreeProviders');if(!root)return;root.textContent='Chargement…';try{var d=await api()({action:'providers'}),rows=[['Tripo · texte vers 3D',d.tripo3d&&d.tripo3d.ready,d.tripo3d&&d.tripo3d.model],['Meshy · maillages',d.meshy3d&&d.meshy3d.ready,d.meshy3d&&d.meshy3d.model],['Runway · 3D',d.runwayMedia&&d.runwayMedia.ready,d.runwayMedia&&d.runwayMedia.models&&d.runwayMedia.models.mesh],['fal.ai · 3D',d.falMedia&&d.falMedia.ready,d.falMedia&&d.falMedia.models&&d.falMedia.models.mesh],['Replicate · 3D',d.replicateMedia&&d.replicateMedia.ready,d.replicateMedia&&d.replicateMedia.models&&d.replicateMedia.models.mesh]];root.replaceChildren();rows.forEach(function(x){var card=document.createElement('div');card.className='v45-provider';var b=document.createElement('b'),s=document.createElement('small'),m=document.createElement('small');b.textContent=x[0];s.textContent=x[1]?'Configuré pour ce compte':'Non configuré / désactivé';m.textContent=String(x[2]||'Aucun modèle attribué');card.append(b,s,m);root.append(card);});}catch(e){root.textContent='Catalogue 3D indisponible : '+e.message;}}
async function analyze3D(){var file=$('v45ThreeFile')&&$('v45ThreeFile').files[0];if(!file)throw new Error('Importe un fichier 3D dans le module V45.');var canvas=$('eluneaUniversal3DViewer')&&$('eluneaUniversal3DViewer').querySelector('canvas'),image=null;try{if(canvas)image=canvas.toDataURL('image/jpeg',.7);}catch(e){}var content=[{type:'text',text:'Fichier : '+file.name+'\nFormat : '+file.name.split('.').pop()+'\nTaille : '+(file.size/1048576).toFixed(2)+' Mo\nCapture accessible : '+!!image+'. Analyse les métadonnées et la capture si elle existe. N’affirme pas avoir inspecté topologie, polygones ou dimensions si non visibles. Donne des pistes pour le maillage, la fabrication et le prompt.'}];if(image)content.push({type:'image_url',image_url:{url:image}});$('v45ThreeStatus').textContent='Analyse du modèle…';var r=await api()({action:'analysis',providerPreference:'auto',freeOnly:true,system:'Tu es spécialiste 3D, CAO et fabrication additive. Distingue faits et hypothèses. Donne des améliorations concrètes et signale les mesures manquantes.',messages:[{role:'user',content:content}]});$('v45ThreeOutput').textContent=analysisText(r);$('v45ThreeStatus').textContent='Analyse terminée. Les dimensions et la topologie non extraites restent à mesurer dans un outil de CAO. '+(r.verification?.note?'Contrôle qualité : '+r.verification.note:'Contrôle qualité final non confirmé.');}
async function improvePrompt(){var input=$('v45PromptInput').value.trim();if(!input)throw new Error('Colle d’abord un prompt.');$('v45PromptOutput').textContent='Amélioration…';var type=$('v45PromptType').value,r=await api()({action:'chat',providerPreference:'auto',freeOnly:true,system:'Tu es ingénieur de prompts. Améliore ce texte pour la tâche '+type+'. Conserve l’intention. Clarifie objectifs, contraintes, format, critères de réussite et inconnues. N’invente rien. Retourne uniquement le prompt final en français.',messages:[{role:'user',content:input}]});state.improved=requireVerifiedChatText(r,'l’amélioration du prompt');if(!state.improved)throw new Error('Aucun prompt amélioré reçu.');$('v45PromptOutput').textContent=state.improved+'\n\n'+(r.verification?.note?'Contrôle qualité : '+r.verification.note:'Contrôle qualité final non confirmé.');}
function bindStudio(){$('v45Improve').onclick=function(){improvePrompt().catch(function(e){$('v45PromptOutput').textContent=e.message;});};$('v45Apply').onclick=function(){if(!state.improved)return;var type=$('v45PromptType').value,target=type==='arduino'?$ ('arduinoAiBrief'):type==='3d'?$ ('tripo3dPrompt'):$ ('chatInput');if(!target)return;target.value=state.improved;target.dispatchEvent(new Event('input',{bubbles:true}));if(type==='arduino')window.showView('devices');else window.showView('chat');};$('v45GoogleGo').onclick=function(){var q=$('v45Google').value.trim();if(q)window.open('https://www.google.com/search?q='+encodeURIComponent(q),'_blank','noopener');};$('v45GoogleChat').onclick=function(){var q=$('v45Google').value.trim();if(q){$('chatInput').value='Aide-moi à analyser cette recherche. Compare des sources récentes, vérifie les dates et distingue faits et hypothèses : '+q;window.showView('chat');}};$('v45File').onchange=function(){$('v45FileInfo').textContent=$('v45File').files[0]?$('v45File').files[0].name:'Aucun document';$('v45FileRun').disabled=!$('v45File').files.length;};$('v45FileRun').onclick=analyzeFile;$('v45FileStop').onclick=function(){state.stopFile=true;$('v45FileStatus').textContent='Arrêt demandé.';};$('v45ThreeFile').onchange=async function(){
 var file=$('v45ThreeFile').files[0];if(!file)return;
 var tab=document.querySelector('.studio-tab[data-studio="three"]');
 if(tab)tab.click();
 var ext=file.name.split('.').pop().toLowerCase();
 try{
  if(!window.eluneaV42Performance)throw new Error('Chargeur différé 3D V42 indisponible.');
  if(['glb','gltf'].indexOf(ext)>=0){
   await window.eluneaV42Performance.ensureModelViewer();
   var url=URL.createObjectURL(file);
   $('modelViewer').hidden=false;$('eluneaUniversal3DViewer').hidden=true;
   $('modelViewer').src=url;
   $('modelStatus').textContent='Modèle V45 chargé : '+file.name;
  }else{
   await window.eluneaV42Performance.ensureUniversalViewer();
   if(!window.EluneaV22Viewer||!window.EluneaV22Viewer.loadFile)throw new Error('Module du visualiseur universel non chargé.');
   $('modelViewer').hidden=true;$('eluneaUniversal3DViewer').hidden=false;
   await window.EluneaV22Viewer.loadFile(file,$('eluneaUniversal3DViewer'));
   $('modelStatus').textContent='Modèle V45 chargé : '+file.name;
  }
 }catch(e){$('v45ThreeStatus').textContent='Aperçu impossible : '+e.message;}
};$('v45Refresh3D').onclick=refresh3D;$('v45Analyze3D').onclick=function(){analyze3D().catch(function(e){$('v45ThreeStatus').textContent=e.message;});};$('v45Open3D').onclick=function(){var tab=document.querySelector('.studio-tab[data-studio="three"]');if(tab)tab.click();};$('v45Improve3D').onclick=function(){$('v45PromptType').value='3d';$('v45PromptInput').value=$('tripo3dPrompt')?$('tripo3dPrompt').value:'';$('v45PromptInput').focus();};refresh3D();}
function shouldThink(prompt,files){
 var text=String(prompt||'').trim();
 var connectors=(text.match(/\b(et|puis|ensuite|également|plusieurs|chaque|tous|toutes|si|alors|d'abord|enfin)\b/gi)||[]).length;
 var questions=(text.match(/[?？]/g)||[]).length;
 var listItems=(text.match(/(?:^|\n)\s*(?:[-*•]|\d+[.)])\s+/g)||[]).length;
 var technical=(text.match(/\b(api|sql|typescript|javascript|python|html|css|supabase|arduino|esp32|gpio|firmware|database|base de données|authentification|sécurité|configuration|déploiement|pipeline|architecture)\b/gi)||[]).length;
 var hasFiles=Array.isArray(files)&&files.length>0;
 var multiPart=questions>=2||listItems>=2;
 return text.length>700||connectors>=6||multiPart||(technical>=2&&text.length>220)||hasFiles||/(analyse approfondie|raisonnement|architecture|conception complète|plan détaillé|comparaison|audit|débog|sécurité|multi.?agent|plusieurs étapes|recherche approfondie|preuve|optimis|stratégie|intégration|orchestration|vérifie|vérification|précis|fiabilité|diagnostic|compatibilité|calcul complexe|étape par étape|exhaustif|sources fiables|migration|test de régression|analyse de risques|plusieurs livrables)/i.test(text);
}
function init(){styles();buildArduino();buildStudio();simplifyNavigation();addMobileNavigation();document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')cleanupRealtime();});window.addEventListener('pagehide',cleanupRealtime);}
window.eluneaV45Orchestrator={shouldThink:shouldThink,refreshAI:refreshAI,analyzeVision:analyzeVision,improvePrompt:improvePrompt,analyzeLargeFile:analyzeFile,applyHardwareSettings:applyAiHardwareSettings,autoConfigureArduino:autoConfigureArduino,generateFirmware:generateFirmware,stopFileAnalysis:function(){state.stopFile=true;},tasks:function(){return tasks.map(function(x){return x.title;});},getStatus:function(){return {visionBusy:state.vision,monitoring:!!state.timer,fileBusy:state.fileBusy,telemetryActive:state.telemetry.active,reactiveRuleArmed:state.rule.armed,teleoperationActive:state.drive.armed};}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();