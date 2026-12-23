/* Elunea V37 — Arduino quick-start wizard for beginners. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORE = 'elunea_v37_arduino_quickstart';
  const recipes = {
    led: {
      title: 'Faire clignoter une LED', short: 'Le meilleur premier essai.', icon: '💡',
      pins: [{key:'led',label:'Broche de la LED',value:'13',kind:'digital'}],
      wiring: ['Broche choisie → résistance de 220 à 330 Ω → anode (+) de la LED.','Cathode (−) de la LED → GND.'],
      notes: ['Vérifie que la broche existe sur ta carte.'],
      code: p => '// Elunea — faire clignoter une LED\nconst uint8_t LED_PIN = '+p.led+';\n\nvoid setup() {\n  pinMode(LED_PIN, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED_PIN, HIGH);\n  delay(1000);\n  digitalWrite(LED_PIN, LOW);\n  delay(1000);\n}\n'
    },
    button: {
      title: 'Allumer une LED avec un bouton', short: 'La LED s’allume quand tu appuies.', icon: '🔘',
      pins: [{key:'button',label:'Broche du bouton',value:'2',kind:'digital'},{key:'led',label:'Broche de la LED',value:'13',kind:'digital'}],
      wiring: ['Une borne du bouton → broche choisie ; l’autre borne → GND. Le programme active INPUT_PULLUP.','Broche LED → résistance de 220 à 330 Ω → anode (+) ; cathode (−) → GND.'],
      notes: ['Les deux broches doivent être différentes.','Bouton appuyé = LOW ; relâché = HIGH.'],
      code: p => '// Elunea — bouton et LED\nconst uint8_t BUTTON_PIN = '+p.button+';\nconst uint8_t LED_PIN = '+p.led+';\n\nvoid setup() {\n  pinMode(BUTTON_PIN, INPUT_PULLUP);\n  pinMode(LED_PIN, OUTPUT);\n}\n\nvoid loop() {\n  const bool pressed = (digitalRead(BUTTON_PIN) == LOW);\n  digitalWrite(LED_PIN, pressed ? HIGH : LOW);\n}\n'
    },
    distance: {
      title: 'Mesurer une distance', short: 'Avec un capteur ultrason HC-SR04.', icon: '📏',
      pins: [{key:'trig',label:'Broche TRIG du HC-SR04',value:'9',kind:'digital'},{key:'echo',label:'Broche ECHO du HC-SR04',value:'10',kind:'digital'}],
      wiring: ['VCC du HC-SR04 → alimentation compatible ; GND → GND commun.','TRIG → broche choisie ; ECHO → broche choisie.'],
      notes: ['ECHO peut délivrer 5 V. Sur une carte à entrées 3,3 V (ESP32, par exemple), ajoute un diviseur de tension ou un convertisseur de niveau.','Ouvre le moniteur série à 9600 bauds pour lire les distances.'],
      code: p => '// Elunea — capteur ultrason HC-SR04\nconst uint8_t TRIG_PIN = '+p.trig+';\nconst uint8_t ECHO_PIN = '+p.echo+';\n\nvoid setup() {\n  pinMode(TRIG_PIN, OUTPUT);\n  pinMode(ECHO_PIN, INPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  digitalWrite(TRIG_PIN, LOW);\n  delayMicroseconds(2);\n  digitalWrite(TRIG_PIN, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(TRIG_PIN, LOW);\n  const unsigned long duration = pulseIn(ECHO_PIN, HIGH, 30000UL);\n  if (duration == 0) {\n    Serial.println("Aucun echo - verifier le capteur et le cablage");\n  } else {\n    const float cm = duration * 0.0343f / 2.0f;\n    Serial.print("Distance : ");\n    Serial.print(cm, 1);\n    Serial.println(" cm");\n  }\n  delay(250);\n}\n'
    },
    potentiometer: {
      title: 'Lire un potentiomètre', short: 'Afficher une valeur qui change.', icon: '🎚️',
      pins: [{key:'analog',label:'Entrée analogique (ex. A0)',value:'A0',kind:'analog'}],
      wiring: ['Une extrémité du potentiomètre → GND ; l’autre → tension de référence autorisée par la carte.','La borne centrale (curseur) → entrée analogique choisie.'],
      notes: ['Ne dépasse jamais la tension maximale de l’entrée de ta carte.','Ouvre le moniteur série à 9600 bauds.'],
      code: p => '// Elunea — lecture d’un potentiometre\nconst uint8_t POT_PIN = '+p.analog+';\n\nvoid setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  const int value = analogRead(POT_PIN);\n  Serial.print("Valeur analogique : ");\n  Serial.println(value);\n  delay(200);\n}\n'
    },
    buzzer: {
      title: 'Faire biper un buzzer', short: 'Créer un son régulier.', icon: '🔔',
      pins: [{key:'buzzer',label:'Broche du buzzer passif',value:'8',kind:'digital'}],
      wiring: ['Borne + du buzzer passif → broche choisie ; borne − → GND.','Utilise un transistor ou un driver si le buzzer réclame plus de courant que la broche ne peut fournir.'],
      notes: ['Ce programme utilise tone() pour un buzzer passif. Un buzzer actif peut fonctionner différemment.'],
      code: p => '// Elunea — buzzer passif\nconst uint8_t BUZZER_PIN = '+p.buzzer+';\n\nvoid setup() {\n  pinMode(BUZZER_PIN, OUTPUT);\n}\n\nvoid loop() {\n  tone(BUZZER_PIN, 1000);\n  delay(250);\n  noTone(BUZZER_PIN);\n  delay(750);\n}\n'
    }
  };
  let selected = 'led', latestCode = '', downloadUrl = '';
  const safeFile = s => String(s || 'projet-arduino').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48) || 'projet-arduino';
  const boardName = () => { const s=$('v27BoardSelect'),o=s?.selectedOptions?.[0]; return s?.value && o ? String(o.dataset.boardName || o.textContent || s.value).trim() : ''; };
  function clearGenerated(){latestCode='';const result=$('v37Result');if(result)result.hidden=true;if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl='';}}
  function sketch(id,pins,board) {
    const r=recipes[id]; if(!r) throw Error('Modèle inconnu.');
    if(!board) throw Error('Choisis d’abord le modèle exact de ta carte.');
    for(const pin of r.pins){const v=String(pins?.[pin.key]||'').trim().toUpperCase();const ok=pin.kind==='analog'?/^(A\d{1,2}|\d{1,3})$/.test(v):/^\d{1,3}$/.test(v);if(!ok)throw Error('Broche invalide : '+pin.label+'.');const number=/^\d+$/.test(v)?Number(v):null;if(number!==null&&number>255)throw Error('Numéro de broche hors limites : '+pin.label+'.');}
    const vals=r.pins.map(x=>String(pins[x.key]).trim().toUpperCase());
    if(new Set(vals).size!==vals.length)throw Error('Deux fonctions utilisent la même broche. Choisis des broches différentes.');
    return '// Carte selectionnee dans Elunea : '+String(board).replace(/[^a-zA-Z0-9 _.:/-]/g,' ').replace(/[\r\n]/g,' ').slice(0,100)+'\n'+r.code(pins);
  }
  function style(){
    if($('v37Styles'))return; const s=document.createElement('style');s.id='v37Styles';s.textContent=''
    +'.v37-wizard{margin:0 0 18px;padding:clamp(16px,2.4vw,24px)}.v37-wizard h2{margin:4px 0 8px;font-size:clamp(1.25rem,2vw,1.65rem)}.v37-lead,.v37-note{max-width:780px;color:var(--muted,#aab4c8);line-height:1.55}.v37-step{display:block;margin:16px 0 9px;font-size:.76rem;letter-spacing:.07em;color:var(--muted,#aab4c8);font-weight:750}.v37-recipes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px}.v37-card{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:105px;padding:12px;border:1px solid var(--line,#30394d);border-radius:13px;background:var(--panel-soft,rgba(100,120,160,.06));color:inherit;text-align:left;cursor:pointer}.v37-card[aria-pressed=true]{border-color:var(--accent,#8b7cff);box-shadow:0 0 0 1px var(--accent,#8b7cff) inset}.v37-card b{font-size:.9rem;line-height:1.3}.v37-card small{color:var(--muted,#aab4c8);font-size:.76rem;line-height:1.4}.v37-board-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:end}.v37-board-row label{display:block;min-width:0}.v37-board-row select{width:100%}.v37-pin-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.v37-pin-grid label{display:block}.v37-pin-grid input{width:100%;margin-top:5px}.v37-wiring{padding:12px 14px;border:1px solid var(--line,#30394d);border-radius:12px;margin:12px 0;background:var(--panel-soft,rgba(100,120,160,.06))}.v37-wiring li{margin:5px 0;line-height:1.45;font-size:.87rem}.v37-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:12px}.v37-result{margin-top:14px;padding:14px;border:1px solid var(--line,#30394d);border-radius:13px}.v37-result[hidden]{display:none}.v37-result pre{max-height:340px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;border-radius:10px;background:rgba(0,0,0,.2);font-size:.8rem;line-height:1.5}.v37-status{font-size:.87rem;line-height:1.5;margin:9px 0}.v37-advanced{margin-top:12px}html.elunea-simple-mode #screen-devices #arduinoPlanPanel,html.elunea-simple-mode #screen-devices #v27ArduinoDesigner,html.elunea-simple-mode #screen-devices .device-grid,html.elunea-simple-mode #screen-devices .device-warning{display:none!important}@media(max-width:900px){.v37-recipes{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:620px){.v37-recipes{grid-template-columns:repeat(2,minmax(0,1fr))}.v37-board-row,.v37-pin-grid{grid-template-columns:1fr}.v37-card{min-height:90px;padding:10px}}';document.head.append(s);
  }
  function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
  function render(){
    clearGenerated();
    const r=recipes[selected];document.querySelectorAll('[data-v37-recipe]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v37Recipe===selected)));
    $('v37Description').textContent=r.short;const host=$('v37Pins');host.replaceChildren();
    r.pins.forEach(p=>{const l=node('label',p.label),i=node('input');i.id='v37Pin_'+p.key;i.className='text-control';i.value=p.value;i.maxLength=4;i.autocomplete='off';i.addEventListener('input',()=>{save();clearGenerated();});l.append(i);host.append(l);});
    const w=$('v37Wiring');w.replaceChildren(node('b','Branchement à réaliser'));const ol=node('ol');r.wiring.forEach(t=>ol.append(node('li',t)));w.append(ol);if(r.notes.length){const ul=node('ul');r.notes.forEach(t=>ul.append(node('li',t)));w.append(ul);}const safety=node('p','Contrôle automatique : format des broches, valeurs et doublons. Elunea ne peut pas confirmer que chaque broche existe sur toutes les variantes de cette carte. Vérifie la sérigraphie et la documentation de ton modèle avant de brancher.');safety.className='v37-note';w.append(safety); $('v37Result').hidden=true;save();
  }
  function save(){try{const pins={};recipes[selected].pins.forEach(p=>pins[p.key]=$('v37Pin_'+p.key)?.value||p.value);localStorage.setItem(STORE,JSON.stringify({selected,pins}));}catch(_){}}
  function init(){
    // The old fixed five-recipe wizard and its "advanced tools" button were
    // replaced by the free-form V45 AI workbench. Keep the recipe API for
    // backward compatibility, but never render the obsolete wizard.
    const oldWizard=$('v37Wizard');
    if(oldWizard)oldWizard.remove();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.addEventListener('pagehide',()=>{if(downloadUrl)URL.revokeObjectURL(downloadUrl);},{once:true});
  window.eluneaV37ArduinoWizard={recipes:Object.keys(recipes),buildSketch:sketch,getRecipe:id=>recipes[id]||null};
})();