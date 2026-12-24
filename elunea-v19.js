/* Elunea V19 — expérience responsive, logo circulaire, Parler au maintien et schéma depuis le chat. */
(() => {
  const V19_BUILD_ID = '19.2';
  if (window.__eluneaV19Build === V19_BUILD_ID) return;
  window.__eluneaV19Build = V19_BUILD_ID;
  window.__eluneaV19Initialized = true;
  const $ = id => document.getElementById(id);
  const viewGroup = {parler:'start',chat:'start',team:'create',studio:'create',library:'create',projects:'create',tasks:'create',devices:'arduino',atelier:'arduino',overview:'more',providers:'more',settings:'more'};
  const safeText = (value, limit=120) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit);
  const robotWords = /\b(arduino|esp32|esp8266|robot|robotique|moteur|servo|capteur|gpio|broche|driver|stepper)\b/i;
  let activePlan = null;
  let animationTimer = null;

  function activeView() {
    return Object.keys(viewGroup).find(name => $('screen-'+name)?.classList.contains('active')) || 'parler';
  }

  function buildToolbar() {
    const bars=document.querySelectorAll('#sectionToolbar');
    for(let index=1;index<bars.length;index++) bars[index].remove();
    const bar=bars[0] || $('sectionToolbar'); if(!bar)return;
    document.querySelectorAll('select[aria-label="Autres espaces de Chat"],select[aria-label="Espaces Arduino"],select[aria-label="Pages des paramètres"]').forEach(node=>node.remove());
    const chatItems=$('nav-group-chat');
    const chatGroup=document.querySelector('[data-nav-group="chat"]');
    const advanced=document.querySelector('.chat-advanced-panel');
    const mode=$('chatMode'),create=$('newChatBtn'),history=document.querySelector('.history-section');
    if(mode&&advanced&&!advanced.contains(mode))advanced.append(mode);
    if(create&&chatItems&&!chatItems.contains(create))chatItems.prepend(create);
    if(history&&chatGroup&&!chatGroup.contains(history))chatGroup.append(history);
    bar.replaceChildren();
    const current=activeView();

    if(current==='chat') {
      if(mode) {
        mode.setAttribute('aria-label','Mode de réponse IA');
        const modeLabel=document.createElement('span');modeLabel.className='v20-toolbar-label';modeLabel.textContent='RÉPONSE';
        bar.append(modeLabel,mode);
      }
      const resource=document.createElement('select');
      resource.className='select-control v19-resource-select';
      resource.id='v19ChatSpaces';
      resource.setAttribute('aria-label','Espaces et outils du Chat');
      resource.innerHTML='<option value="chat">Discussion</option><option value="team">Atelier d’équipe</option><option value="studio">Studio</option><option value="library">Bibliothèque</option><option value="projects">Projets</option><option value="tasks">Historique</option>';
      const spaceLabel=document.createElement('span');spaceLabel.className='v20-toolbar-label';spaceLabel.textContent='ESPACE';
      bar.append(spaceLabel);
      resource.value=['team','studio','library','projects','tasks'].includes(current)?current:'chat';
      resource.addEventListener('change',()=>window.showView?.(resource.value));
      bar.append(resource);
      if(create){create.classList.add('v18-toolbar-button');bar.append(create);}
      if(history){
        const details=document.createElement('details');details.className='v18-history-disclosure';
        const summary=document.createElement('summary');summary.textContent='Conversations';
        details.append(summary,history);bar.append(details);
      }
    } else if(current==='devices' || current==='atelier') {
      const select=document.createElement('select');select.id='v19ArduinoPages';select.className='select-control';select.setAttribute('aria-label','Espaces Arduino');
      select.innerHTML='<option value="devices">Cartes & schémas</option><option value="atelier">Atelier intelligent</option>';
      select.value=current==='atelier'?'atelier':'devices';
      select.addEventListener('change',()=>window.showView?.(select.value));bar.append(select);
    } else if(current==='overview' || current==='providers' || current==='settings') {
      const select=document.createElement('select');select.id='v19SettingsPages';select.className='select-control';select.setAttribute('aria-label','Pages des paramètres');
      select.innerHTML='<option value="settings">Réglages</option><option value="overview">Vue d’ensemble</option><option value="providers">Centre des IA</option>';
      select.value=['overview','providers'].includes(current)?current:'settings';
      select.addEventListener('change',()=>window.showView?.(select.value));bar.append(select);
    }
  }

  function selectGroup(group) {
    const groups=Array.from(document.querySelectorAll('[data-nav-group]'));
    const selected=groups.find(node=>node.dataset.navGroup===group);
    if(!selected)return;
    const shouldOpen=!selected.classList.contains('is-open');
    groups.forEach(node=>{
      const isOpen=shouldOpen && node===selected;
      node.classList.toggle('is-open',isOpen);
      const button=node.querySelector('[data-nav-toggle]');
      if(button)button.setAttribute('aria-expanded',String(isOpen));
    });
  }

  function makeSvgElement(tag, attributes={}, text='') {
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attributes).forEach(([key,value])=>node.setAttribute(key,String(value)));
    if(text)node.textContent=text;
    return node;
  }

  function normalizePlan(raw, source='chat') {
    const safeId=(value,fallback)=>{
      const id=safeText(value||fallback,36).replace(/[^A-Za-z0-9_-]/g,'-');
      return id || fallback;
    };
    const components=(Array.isArray(raw?.components)?raw.components:[]).slice(0,24).map((item,index)=>{
      const pins={};
      if(item?.pins&&typeof item.pins==='object'&&!Array.isArray(item.pins)){
        Object.entries(item.pins).slice(0,12).forEach(([key,value])=>{pins[safeText(key,22)]=safeText(value,28)||'à définir';});
      }
      return {
        id:safeId(item?.id,'component-'+(index+1)),
        type:safeText(item?.type||'component',28).toLowerCase(),
        name:safeText(item?.name||item?.label||'Composant '+(index+1),52),
        pins,
        notes:safeText(item?.notes||'',180)
      };
    });
    const connections=(Array.isArray(raw?.connections)?raw.connections:[]).slice(0,96).map(item=>{
      const endpoint=value=>({
        component:safeId(value?.component||value?.componentId||'','unknown'),
        pin:safeText(value?.pin||'à définir',30)
      });
      const from=endpoint(item?.from||{}),to=endpoint(item?.to||{});
      return {
        from,to,
        signal:safeText(item?.signal||'signal',24),
        wireColor:['red','orange','yellow','green','blue','purple','black','white'].includes(String(item?.wireColor||'').toLowerCase())?String(item.wireColor).toLowerCase():'green',
        note:safeText(item?.note||'',100)
      };
    }).filter(item=>item.from.component!=='unknown'&&item.to.component!=='unknown');
    const actions=(Array.isArray(raw?.actions)?raw.actions:[]).slice(0,12).map(item=>{
      const sourceCommand=item?.command&&typeof item.command==='object'&&!Array.isArray(item.command)?item.command:null;
      let command=null;
      if(sourceCommand){
        const type=String(sourceCommand.type||'');
        const numeric=(key)=>Number.isFinite(Number(sourceCommand[key]))?Number(sourceCommand[key]):null;
        const allowed=['pin_write','pwm_write','servo_write','motor','stepper','digital_read','analog_read','stop'];
        if(allowed.includes(type)){
          command={type,requiresConfirmation:true};
          for(const key of ['pin','value','angle','pwmPin','dirPin','speed','stepPin','steps','direction','delayUs','channel']){
            const value=numeric(key);
            if(value!==null)command[key]=value;
          }
          if(sourceCommand.pin!==undefined&&typeof sourceCommand.pin==='string')command.pin=safeText(sourceCommand.pin,12);
        }
      }
      return {
        type:safeText(item?.type||'action',24).toLowerCase(),
        target:safeText(item?.target||'',48),
        description:safeText(item?.description||item?.action||'Action à préciser',160),
        command
      };
    });
    return {
      board:safeText(raw?.board||'Carte à préciser',64),
      goal:safeText(raw?.goal||'Plan de montage issu de la conversation',260),
      components,
      connections,
      actions,
      warnings:(Array.isArray(raw?.warnings)?raw.warnings:[]).slice(0,12).map(item=>safeText(item,200)),
      source
    };
  }

  function draftPlanFromText(text) {
    const value=String(text||'');
    const board=/\besp32\b/i.test(value)?'ESP32':/\besp8266\b/i.test(value)?'ESP8266':/\bmega\b/i.test(value)?'Arduino Mega':/\bnano\b/i.test(value)?'Arduino Nano':/\buno\b/i.test(value)?'Arduino Uno':'Carte à préciser';
    const components=[];
    const stepPin=value.match(/\bSTEP\s*[:=]?\s*(?:D)?(\d{1,2})/i);
    const dirPin=value.match(/\bDIR\s*[:=]?\s*(?:D)?(\d{1,2})/i);
    if(/pas.?à.?pas|stepper/i.test(value)||/moteur/i.test(value)){
      components.push({type:/pas.?à.?pas|stepper/i.test(value)?'stepper_motor':'motor',name:/pas.?à.?pas|stepper/i.test(value)?'Moteur pas à pas':'Moteur à piloter',pins:{...(stepPin?{STEP:'D'+stepPin[1]}:{}),...(dirPin?{DIR:'D'+dirPin[1]}:{})},notes:'Driver et alimentation à préciser'});
    }
    const servoPin=value.match(/servo[\s\S]{0,40}?(?:broche|pin)\s*(?:D)?(\d{1,2})/i)||value.match(/(?:broche|pin)\s*(?:D)?(\d{1,2})[\s\S]{0,20}?servo/i);
    if(/servo/i.test(value))components.push({type:'servo',name:'Servomoteur',pins:{signal:servoPin?'D'+servoPin[1]:'à définir'},notes:'Alimentation selon le modèle'});
    if(/led|diode lumineuse/i.test(value))components.push({type:'led',name:'LED',pins:{signal:(value.match(/(?:broche|pin)\s*(?:D)?(\d{1,2})/i)||[])[1]?'D'+value.match(/(?:broche|pin)\s*(?:D)?(\d{1,2})/i)[1]:'à définir'},notes:'Résistance série à prévoir'});
    if(/ultrason|distance|hc.?sr04|capteur/i.test(value))components.push({type:'sensor',name:/ultrason|hc.?sr04/i.test(value)?'Capteur ultrason':'Capteur',pins:{signal:'à définir'},notes:'Modèle et brochage à confirmer'});
    if(!components.length)components.push({type:'component',name:'Composants à préciser',pins:{connexion:'à définir'},notes:'Elunea complètera le schéma à partir des détails de la conversation'});
    return normalizePlan({board,goal:value.slice(0,220),components,actions:[],warnings:['Esquisse tirée du texte utilisateur : les éléments et les broches non cités restent à définir.']},'message');
  }

  function canAnimatePlan(plan) {
    if (!plan || plan.source !== 'assistant') return false;
    const hasMotionAction = plan.actions.some(action =>
      /motor|stepper|servo|rotate|move|moteur|tourner|avancer/i.test(
        action.type + ' ' + action.description + ' ' + action.target
      )
    );
    const hasMovingComponent = plan.components.some(component =>
      /motor|stepper|servo|moteur/i.test(component.type + ' ' + component.name)
    );
    return hasMotionAction && hasMovingComponent;
  }

  function enforceAnimationDisabled(button) {
    if (!button) return;
    button.disabled = true;
    button.setAttribute('disabled', 'disabled');
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Animer le scénario';
  }

  function panelSafeStopAnimation() {
    const panel=$('arduinoPlanPanel');
    panel?.classList.remove('is-animating');
    if(animationTimer){clearInterval(animationTimer);animationTimer=null;}
  }

  function renderPlan(plan) {
    const root=$('arduinoSchematic');if(!root)return;
    root.replaceChildren();
    const svg=makeSvgElement('svg',{viewBox:'0 0 920 430',role:'img','aria-label':'Schéma logique de la carte et des composants décrits dans le chat'});
    svg.append(makeSvgElement('rect',{x:24,y:34,width:360,height:350,rx:22,class:'v18-board'}));
    svg.append(makeSvgElement('rect',{x:45,y:52,width:64,height:28,rx:5,class:'v18-usb'}));
    svg.append(makeSvgElement('text',{x:77,y:71,'text-anchor':'middle',class:'v18-small'},'USB'));
    svg.append(makeSvgElement('text',{x:205,y:82,'text-anchor':'middle',class:'v18-board-title'},plan.board.toUpperCase()));
    svg.append(makeSvgElement('rect',{x:135,y:142,width:150,height:105,rx:12,class:'v18-chip'}));
    svg.append(makeSvgElement('text',{x:210,y:190,'text-anchor':'middle',class:'v18-chip-label'},'MICROCONTRÔLEUR'));
    svg.append(makeSvgElement('text',{x:210,y:211,'text-anchor':'middle',class:'v18-small'},'APERÇU LOGIQUE'));
    svg.append(makeSvgElement('text',{x:204,y:350,'text-anchor':'middle',class:'v18-small'},'SCHÉMA DÉCRIT DANS LE CHAT'));

    const components=plan.components.length?plan.components:[{type:'none',name:'Aucun composant décrit',pins:{},notes:'Décris le montage dans Chat pour construire le schéma.'}];
    components.forEach((component,index)=>{
      const y=65+index*96;
      const isMotion=/motor|stepper|servo|moteur/i.test(component.type+' '+component.name);
      const hasAction=plan.actions.some(action=>!action.target||action.target.toLowerCase().includes(component.name.toLowerCase().split(' ')[0])||component.name.toLowerCase().includes(action.target.toLowerCase()));
      const wireY=100+index*42;
      svg.append(makeSvgElement('circle',{cx:384,cy:wireY,r:6,class:'v18-pad'}));
      svg.append(makeSvgElement('path',{d:`M 384 ${wireY} C 450 ${wireY}, 470 ${y+38}, 526 ${y+38}`,class:'v18-wire'}));
      svg.append(makeSvgElement('rect',{x:526,y,width:355,height:76,rx:12,class:'v18-component'}));
      const title=svg.appendChild(makeSvgElement('text',{x:548,y:y+25,class:'v18-component-title'},component.name));
      const type=svg.appendChild(makeSvgElement('text',{x:548,y:y+45,class:'v18-small'},component.type.replace(/_/g,' ').toUpperCase()));
      const pins=Object.entries(component.pins).map(([key,val])=>key+': '+val).join(' · ')||'Broches à définir';
      svg.append(makeSvgElement('text',{x:548,y:y+63,class:'v18-pin-label'},safeText(pins,62)));
      if(isMotion){
        const wheel=makeSvgElement('g',{transform:`translate(835 ${y+38})`,class:'v18-motor-wheel'+(hasAction?' has-action':'')});
        wheel.append(makeSvgElement('circle',{cx:0,cy:0,r:15,class:'v18-wheel-ring'}));
        wheel.append(makeSvgElement('path',{d:'M -9 0 H 9 M 0 -9 V 9',class:'v18-wheel-cross'}));
        svg.append(wheel);
      } else {
        svg.append(makeSvgElement('circle',{cx:835,cy:y+38,r:10,class:'v18-status-dot'}));
      }
    });
    root.append(svg);
    const meta=$('arduinoPlanMeta');if(meta)meta.textContent=plan.source==='assistant'?'Plan structuré par Elunea depuis le chat · montage à vérifier avant câblage.':'Esquisse issue de ton message · Elunea peut la préciser dans sa réponse.';
    const goal=$('arduinoPlanGoal');if(goal)goal.textContent=plan.goal;
    const actions=$('arduinoPlanActions');if(actions){
      actions.replaceChildren();
      if(plan.actions.length){
        plan.actions.forEach(action=>{const li=document.createElement('li');li.textContent=(action.target?action.target+' : ':'')+action.description;actions.append(li);});
      } else {
        const li=document.createElement('li');li.textContent='Aucun mouvement détaillé pour le moment. Précise le comportement souhaité dans le Chat.';actions.append(li);
      }
    }
    const warnings=$('arduinoPlanWarnings');if(warnings){
      warnings.replaceChildren();
      plan.warnings.forEach(warning=>{const li=document.createElement('li');li.textContent=warning;warnings.append(li);});
    }
    const canAnimate = canAnimatePlan(plan);
    const play=$('arduinoPlanPlay');
    if(play){
      play.disabled=!canAnimate;
      if(canAnimate){
        play.removeAttribute('disabled');
        play.setAttribute('aria-disabled','false');
      } else {
        enforceAnimationDisabled(play);
        panelSafeStopAnimation();
      }
    }
  }

  function readChatMessage(role, content) {
    if(role==='user' && robotWords.test(content||'')){
      activePlan=draftPlanFromText(content);
      renderPlan(activePlan);
      window.dispatchEvent(new CustomEvent('elunea:robot-plan-updated',{detail:{source:activePlan.source}}));
      return;
    }
    if(role==='assistant'){
      const match=String(content||'').match(/```elunea-robot-plan\s*([\s\S]*?)```/i);
      if(match){
        try {
          const parsed=JSON.parse(match[1]);
          activePlan=normalizePlan(parsed,'assistant');
          renderPlan(activePlan);
          window.dispatchEvent(new CustomEvent('elunea:robot-plan-updated',{detail:{source:activePlan.source}}));
        } catch(error) {
          const meta=$('arduinoPlanMeta');if(meta)meta.textContent='Elunea a répondu, mais le bloc de schéma n’a pas pu être lu. Continue dans le Chat pour préciser le montage.';
        }
      }
    }
  }


  function resetPlanPanel() {
    activePlan=null;
    panelSafeStopAnimation();
    const schematic=$('arduinoSchematic');if(schematic)schematic.replaceChildren();
    const meta=$('arduinoPlanMeta');if(meta)meta.textContent='Aucun montage dans cette conversation. Décris le projet dans le Chat pour afficher le schéma.';
    const goal=$('arduinoPlanGoal');if(goal)goal.textContent='Aucune consigne robotique reçue dans la conversation actuelle.';
    const actions=$('arduinoPlanActions');
    if(actions){actions.replaceChildren();const li=document.createElement('li');li.textContent='Les composants et mouvements de cette conversation apparaîtront ici.';actions.append(li);}
    const warnings=$('arduinoPlanWarnings');
    if(warnings){warnings.replaceChildren();const li=document.createElement('li');li.textContent='Aucune détection automatique : seules les informations écrites dans le Chat sont utilisées.';warnings.append(li);}
    enforceAnimationDisabled($('arduinoPlanPlay'));
  }

  function rebuildPlanFromCurrentChat() {
    resetPlanPanel();
    const messages=typeof currentChat==='function'?(currentChat()?.messages||[]):[];
    for(const message of messages) readChatMessage(message.role,message.content||'');
    if(!activePlan) resetPlanPanel();
  }


  function installArduinoPanel() {
    const root=$('screen-devices');
    if(!root)return;
    let panel=$('arduinoPlanPanel');
    if(!panel){
      panel=document.createElement('article');
      panel.className='panel arduino-visual-panel';
      panel.id='arduinoPlanPanel';
      panel.innerHTML=
        '<div class="panel-head"><div><span class="eyebrow">SCHÉMA LIÉ À LA CONVERSATION</span><h3>Le montage imaginé avec Elunea</h3><p class="tiny-note" id="arduinoPlanMeta">Décris ta carte et ton projet dans le Chat : ce schéma se mettra à jour avec le plan d’Elunea.</p></div><button type="button" class="btn secondary" id="arduinoPlanPlay" disabled="disabled" aria-disabled="true">Animer le scénario</button></div>'+
        '<p class="arduino-plan-goal" id="arduinoPlanGoal">Aucune consigne robotique reçue.</p>'+
        '<div class="arduino-schematic-wrap"><div class="arduino-schematic" id="arduinoSchematic"></div></div>'+
        '<div class="arduino-plan-foot"><div><b>Actions prévues</b><ul id="arduinoPlanActions"><li>Les mouvements apparaîtront à partir de la conversation.</li></ul></div><div><b>À vérifier</b><ul id="arduinoPlanWarnings"><li>Les broches non précisées restent à définir.</li></ul></div></div>'+
        '<p class="tiny-note">Ce dessin est une représentation du plan discuté, pas une détection de composants ni une télémétrie réelle. L’animation est visuelle : elle n’envoie aucune commande à la carte.</p>';
      const grid=root.querySelector('.device-grid');
      if(grid)root.insertBefore(panel,grid);else root.append(panel);
    }

    const play=$('arduinoPlanPlay');
    if(play && play.dataset.v19Bound!=='true'){
      play.dataset.v19Bound='true';
      play.addEventListener('click',()=>{
        if(!activePlan || !canAnimatePlan(activePlan) || play.disabled)return;
        const running=panel.classList.toggle('is-animating');
        play.textContent=running?'Arrêter l’animation':'Animer le scénario';
        const meta=$('arduinoPlanMeta');
        if(meta)meta.textContent=running?'Simulation visuelle des mouvements décrits dans le chat. Aucun signal physique envoyé.':'Animation arrêtée. Le plan du chat reste affiché.';
        if(animationTimer){clearInterval(animationTimer);animationTimer=null;}
        if(running)animationTimer=setInterval(()=>{
          panel.querySelectorAll('.v18-motor-wheel').forEach((node,index)=>node.style.rotate=((Date.now()/8+index*43)%360)+'deg');
        },35);
      });
    }

    if(activePlan)renderPlan(activePlan);
    else enforceAnimationDisabled(play);
  }

  document.addEventListener('click',event=>{
    const toggle=event.target.closest('[data-nav-toggle]');
    if(toggle){event.preventDefault();event.stopImmediatePropagation();selectGroup(toggle.dataset.navToggle);}
  },true);

  const originalShowView=window.showView;
  if(typeof originalShowView==='function'){
    window.showView=function(name){
      originalShowView(name);
      const group=viewGroup[name];
      if(group)document.querySelectorAll('[data-nav-group]').forEach(node=>{
        const isCurrent=node.dataset.navGroup===group;
        node.classList.toggle('is-current',isCurrent);
        node.classList.toggle('is-open',isCurrent);
        const button=node.querySelector('[data-nav-toggle]');
        if(button)button.setAttribute('aria-expanded',String(isCurrent));
      });
      buildToolbar();
    };
  }

  window.eluneaReceiveChatMessage=readChatMessage;
  window.eluneaGetRobotPlan=()=>activePlan?JSON.parse(JSON.stringify(activePlan)):null;
  window.eluneaSetRobotPlan=(raw,source='extension')=>{
    activePlan=normalizePlan(raw,source);
    renderPlan(activePlan);
    window.dispatchEvent(new CustomEvent('elunea:robot-plan-updated',{detail:{source:activePlan.source}}));
    return JSON.parse(JSON.stringify(activePlan));
  };

  document.addEventListener('DOMContentLoaded',()=>{
    document.documentElement.classList.add('elunea-v19');
    const write=$('quickWriteToggle'),composer=$('quickComposer'),input=$('quickInput');
    write?.addEventListener('click',()=>{
      const open=composer.hidden;composer.hidden=!open;
      write.setAttribute('aria-expanded',String(open));write.textContent=open?'Fermer':'Écrire';
      if(open)input?.focus();
    });
    const provider=$('v14ProviderPreference');
    if(provider){
      const advanced=document.querySelector('.chat-advanced-panel');
      if(advanced&&!advanced.querySelector('.v18-provider-note')){const note=document.createElement('p');note.className='tiny-note v18-provider-note';note.textContent='Le fournisseur et les options avancées restent accessibles à la demande.';advanced.prepend(note);}
    }
    buildToolbar();
    installArduinoPanel();
    const chatTitle=$('chatTitle');
    if(chatTitle && typeof MutationObserver!=='undefined'){
      let planSyncPending=false;
      const planObserver=new MutationObserver(()=>{
        if(planSyncPending)return;
        planSyncPending=true;
        Promise.resolve().then(()=>{
          planSyncPending=false;
          rebuildPlanFromCurrentChat();
        });
      });
      planObserver.observe(chatTitle,{childList:true,characterData:true,subtree:true});
      window.addEventListener('pagehide',()=>planObserver.disconnect(),{once:true});
    }
    rebuildPlanFromCurrentChat();
  });

  window.addEventListener('pagehide',()=>{
    if(animationTimer)clearInterval(animationTimer);
    animationTimer=null;
  });
})();
