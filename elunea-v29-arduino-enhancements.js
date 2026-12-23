/* Elunea V29 — multi-model Arduino design, starter schematic and downloadable build sheet. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const demo = {
    board: 'Arduino Uno R3',
    goal: 'Faire varier doucement la luminosité d’une LED rouge avec une résistance de 220 Ω.',
    components: [
      {id:'r220',type:'resistor',name:'Résistance 220 Ω',pins:{entrée:'A',sortie:'B'},notes:'En série avec la LED pour limiter le courant.'},
      {id:'led1',type:'led',name:'LED rouge',pins:{anode:'A',cathode:'K'},notes:'Respecter la polarité : anode côté résistance, cathode vers GND.'}
    ],
    connections: [
      {from:{component:'board',pin:'D9'},to:{component:'r220',pin:'entrée'},signal:'PWM · sortie',wireColor:'green',note:'D9 vers résistance série'},
      {from:{component:'r220',pin:'sortie'},to:{component:'led1',pin:'anode'},signal:'Courant limité',wireColor:'red',note:'Résistance vers anode'},
      {from:{component:'led1',pin:'cathode'},to:{component:'board',pin:'GND'},signal:'Masse',wireColor:'black',note:'Cathode vers GND'}
    ],
    actions: [
      {type:'pwm',target:'LED rouge',description:'Allumer doucement à environ 31 % de puissance.',command:{type:'pwm_write',pin:9,value:80,requiresConfirmation:true}}
    ],
    warnings: [
      'Exemple visuel uniquement : aucune carte n’est connectée et aucune commande n’est envoyée.',
      'Vérifie la polarité de la LED et la valeur de la résistance avant alimentation.',
      'Le brochage D9/PWM doit être confirmé par le firmware de la carte réellement utilisée.'
    ]
  };
  const colors = {red:'#f36b71',green:'#56d39a',black:'#667080',blue:'#65b8f5'};
  function livePlan() {
    try { return typeof window.eluneaGetRobotPlan === 'function' ? window.eluneaGetRobotPlan() : null; }
    catch (_) { return null; }
  }
  function el(tag, attrs, value) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([key,val]) => node.setAttribute(key, String(val)));
    if (value !== undefined) node.textContent = String(value);
    return node;
  }
  function drawDemo() {
    const root = $('arduinoSchematic');
    if (!root || livePlan()) return;
    root.replaceChildren();
    const svg = el('svg',{viewBox:'0 0 940 455',role:'img','aria-label':'Exemple de câblage Arduino Uno, résistance et LED'});
    svg.append(el('rect',{x:28,y:38,width:330,height:370,rx:18,fill:'#172b44',stroke:'#6593c5','stroke-width':2}));
    svg.append(el('text',{x:52,y:78,fill:'#eff6ff','font-size':21,'font-weight':750},'ARDUINO UNO R3'));
    svg.append(el('text',{x:52,y:103,fill:'#9db7d2','font-size':12},'Exemple de câblage · simulation visuelle'));
    svg.append(el('rect',{x:96,y:142,width:185,height:145,rx:14,fill:'#203b5d',stroke:'#507ca9'}));
    svg.append(el('text',{x:188,y:204,'text-anchor':'middle',fill:'#e5eefb','font-size':16,'font-weight':700},'ATmega'));
    svg.append(el('text',{x:188,y:229,'text-anchor':'middle',fill:'#a9c2de','font-size':11},'Carte non connectée'));
    svg.append(el('circle',{cx:358,cy:160,r:6,fill:'#56d39a'}));
    svg.append(el('text',{x:314,y:151,'text-anchor':'end',fill:'#e2edfa','font-size':13,'font-weight':700},'D9 · PWM'));
    svg.append(el('circle',{cx:358,cy:337,r:6,fill:'#667080'}));
    svg.append(el('text',{x:314,y:342,'text-anchor':'end',fill:'#e2edfa','font-size':13,'font-weight':700},'GND'));
    svg.append(el('rect',{x:560,y:112,width:320,height:96,rx:13,fill:'#202d42',stroke:'#7387a2'}));
    svg.append(el('text',{x:582,y:148,fill:'#f1f5fb','font-size':16,'font-weight':700},'Résistance 220 Ω'));
    svg.append(el('text',{x:582,y:177,fill:'#c0d0e4','font-size':12},'A · entrée  →  B · sortie'));
    svg.append(el('rect',{x:560,y:284,width:320,height:96,rx:13,fill:'#202d42',stroke:'#7387a2'}));
    svg.append(el('text',{x:582,y:320,fill:'#f1f5fb','font-size':16,'font-weight':700},'LED rouge'));
    svg.append(el('text',{x:582,y:349,fill:'#c0d0e4','font-size':12},'Anode A  →  Cathode K'));
    svg.append(el('path',{d:'M358 160 C430 160 476 160 560 160',fill:'none',stroke:colors.green,'stroke-width':4,'stroke-linecap':'round'}));
    svg.append(el('path',{d:'M880 160 C920 160 920 332 880 332',fill:'none',stroke:colors.red,'stroke-width':4,'stroke-linecap':'round'}));
    svg.append(el('path',{d:'M560 332 C478 332 435 337 358 337',fill:'none',stroke:colors.black,'stroke-width':4,'stroke-linecap':'round'}));
    svg.append(el('text',{x:454,y:145,'text-anchor':'middle',fill:'#8ce1b6','font-size':11,'font-weight':700},'D9 → A'));
    svg.append(el('text',{x:902,y:246,'text-anchor':'end',fill:'#f49aa0','font-size':11,'font-weight':700},'B → anode'));
    svg.append(el('text',{x:454,y:320,'text-anchor':'middle',fill:'#b7c2d0','font-size':11,'font-weight':700},'cathode → GND'));
    svg.append(el('rect',{x:384,y:378,width:468,height:40,rx:9,fill:'#18273a',stroke:'#48627d'}));
    svg.append(el('text',{x:618,y:403,'text-anchor':'middle',fill:'#f1d49a','font-size':12},'Démo uniquement · valider les broches avant câblage réel'));
    root.append(svg);
    const legend = document.createElement('div');
    legend.className = 'v27-schematic-legend';
    [['green','Signal PWM'],['red','Chemin LED'],['black','Masse GND']].forEach(([color,label]) => {
      const item = document.createElement('span');
      const mark = document.createElement('i'); mark.style.background = colors[color];
      item.append(mark,document.createTextNode(label)); legend.append(item);
    });
    root.append(legend);
    const note = document.createElement('p');
    note.className='v27-wiring-status';
    note.textContent='Exemple prêt à consulter. Aucun composant physique n’est détecté et aucun fil n’est piloté.';
    root.append(note);
    const meta=$('arduinoPlanMeta');
    if(meta)meta.textContent='Exemple de schéma · 2 composants · 3 liaisons · remplace cette démo par ton propre montage avec la conception IA.';
    const goal=$('arduinoPlanGoal'); if(goal)goal.textContent=demo.goal;
    const actions=$('arduinoPlanActions');
    if(actions){actions.replaceChildren();demo.actions.forEach(a=>{const li=document.createElement('li');li.textContent=a.target+' : '+a.description;actions.append(li);});}
    const warnings=$('arduinoPlanWarnings');
    if(warnings){warnings.replaceChildren();demo.warnings.forEach(w=>{const li=document.createElement('li');li.textContent=w;warnings.append(li);});}
  }
  function fileName(value) {
    return String(value || 'montage').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42) || 'montage';
  }
  let exportDownloadUrl=null;
  function download(name, content, mime) {
    if(exportDownloadUrl)URL.revokeObjectURL(exportDownloadUrl);
    exportDownloadUrl=URL.createObjectURL(new Blob([content],{type:mime}));
    let anchor=$('v29ExportDownloadLink');
    if(!anchor){
      anchor=document.createElement('a');
      anchor.id='v29ExportDownloadLink';
      anchor.className='btn secondary';
      anchor.style.display='inline-flex';
      anchor.style.margin='8px 0';
      $('v27ArduinoStatus')?.insertAdjacentElement('afterend',anchor);
    }
    anchor.href=exportDownloadUrl;
    anchor.download=name;
    anchor.textContent='Télécharger le dernier export ('+name+')';
    anchor.hidden=false;
    try{anchor.click();}catch(_){}
    return anchor;
  }
  function exportSvg() {
    const source=$('arduinoSchematic')?.querySelector('svg');
    if(!source)throw new Error('Aucun schéma à exporter.');
    const clone=source.cloneNode(true);
    clone.setAttribute('width','1200');
    clone.setAttribute('height','580');
    const style=el('style',{},'.v27-board-card{fill:#172b44;stroke:#6593c5}.v27-board-title{fill:#eff6ff}.v27-component-card{fill:#202d42;stroke:#7387a2}.v27-component-title{fill:#f1f5fb}.v27-pin-text{fill:#e2edfa}.v27-wire-label{fill:#e7eefb}');
    clone.insertBefore(style,clone.firstChild);
    download('elunea-schema-'+fileName(livePlan()?.board || demo.board)+'.svg','<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(clone),'image/svg+xml;charset=utf-8');
    setStatus('Schéma SVG téléchargé. Vérifie le câblage réel avant toute alimentation.','success');
  }
  function exportBom() {
    const plan=livePlan() || demo;
    const rows=[['Catégorie','Élément','Broches / connexion','Détails']];
    rows.push(['Carte',plan.board || 'À définir','','Confirmer le modèle et la tension logique.']);
    (plan.components || []).forEach(component => rows.push(['Composant',component.name || component.id || 'À définir',
      Object.entries(component.pins || {}).map(([pin,value])=>pin+': '+value).join(' | '),component.notes || 'Référence et quantité à confirmer.']));
    (plan.connections || []).forEach(connection => {
      const from=connection.from || {},to=connection.to || {};
      rows.push(['Câblage',String(from.component||'')+'.'+String(from.pin||'')+' → '+String(to.component||'')+'.'+String(to.pin||''),
        connection.signal || '',connection.note || '']);
    });
    (plan.warnings || []).forEach(warning=>rows.push(['Vérification',warning,'','']));
    const csv='\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value ?? '').replace(/"/g,'""')+'"').join(';')).join('\r\n');
    download('elunea-nomenclature-'+fileName(plan.board)+'.csv',csv,'text/csv;charset=utf-8');
    setStatus('Nomenclature CSV téléchargée. Les quantités, références et prix restent à confirmer.','success');
  }
  function setStatus(message,tone) {
    const node=$('v27ArduinoStatus');
    if(node){node.textContent=message;node.dataset.tone=tone || 'info';}
  }
  function bind() {
    const design=$('arduinoAiDesign'),mode=$('chatMode'),multi=$('arduinoMultiAi');
    if(design&&!design.dataset.v29MultiAi){
      design.dataset.v29MultiAi='true';
      design.addEventListener('click',()=>{
        if(!multi?.checked || !mode)return;
        const previous=mode.value;
        const preference=$('v14ProviderPreference');
        const previousPreference=preference?.value;
        const analysisOption=Array.from(mode.options).find(option=>option.value==='analysis');
        if(!analysisOption){setStatus('Le mode Analyse structurée multi-IA n’est pas disponible.','error');return;}
        mode.value='analysis';
        if(preference&&Array.from(preference.options).some(option=>option.value==='auto'))preference.value='auto';
        window.eluneaArduinoFreeOnly=true;
        setStatus('Analyse multi-IA gratuite demandée. Elunea compare les fournisseurs gratuits configurés, sans appeler les routes payantes.','info');
        window.setTimeout(()=>{
          window.eluneaArduinoFreeOnly=false;
          if(mode.value==='analysis')mode.value=previous;
          if(preference&&previousPreference!==undefined)preference.value=previousPreference;
        },0);
      },true);
    }
    const demoButton=$('v27ArduinoDemo');
    if(demoButton&&!demoButton.dataset.v29Bound){demoButton.dataset.v29Bound='true';demoButton.addEventListener('click',()=>{
      if(livePlan()){setStatus('Un plan IA est déjà affiché. La démonstration ne remplace pas ton projet.','info');return;}
      drawDemo();setStatus('Exemple de câblage affiché. Aucune carte ni sortie n’est commandée.','success');
    });}
    const svgButton=$('v27ArduinoExportSvg');
    if(svgButton&&!svgButton.dataset.v29Bound){svgButton.dataset.v29Bound='true';svgButton.addEventListener('click',()=>{try{exportSvg();}catch(error){setStatus(error.message,'error');}});}
    const bomButton=$('v27ArduinoExportBom');
    if(bomButton&&!bomButton.dataset.v29Bound){bomButton.dataset.v29Bound='true';bomButton.addEventListener('click',()=>{try{exportBom();}catch(error){setStatus(error.message,'error');}});}
    const root=$('arduinoSchematic');
    if(root&&!root.dataset.v29Observed&&typeof MutationObserver!=='undefined'){
      root.dataset.v29Observed='true';
      const observer=new MutationObserver(()=>{
        if(!livePlan()&&!root.querySelector('svg'))window.setTimeout(drawDemo,0);
      });
      observer.observe(root,{childList:true});
    }
    if(!livePlan())drawDemo();
  }
  window.addEventListener('pagehide',()=>{if(exportDownloadUrl)URL.revokeObjectURL(exportDownloadUrl);},{once:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});
  else bind();
  window.eluneaV29Arduino={exportSvg,exportBom,showDemo:drawDemo};
})();