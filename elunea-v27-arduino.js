/* Elunea V28 — real wiring graph, live board-capability checks, and human-confirmed AI actions. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const WIRE_COLORS = {
    red:'#f36b71',orange:'#f2a45d',yellow:'#e9cf69',green:'#56d39a',
    blue:'#65b8f5',purple:'#b79cff',black:'#667080',white:'#e5edf5'
  };
  let boardCatalog = [];
  let boardPorts = [];
  let capabilities = null;
  let actualConnected = false;
  let currentPlanSignature = '';

  const text = value => String(value ?? '');
  const svgEl = (tag, attrs = {}, content = '') => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (content !== '') node.textContent = text(content);
    return node;
  };
  const cleanPin = value => text(value).trim().toUpperCase().replace(/\s+/g,'');
  const boardEndpoint = endpoint => {
    const name=cleanPin(endpoint?.component);
    return ['BOARD','ARDUINO','MICROCONTROLLER','CARTE','CONTROLLER'].includes(name);
  };
  const findComponent = (plan,id) => {
    const key=text(id).toLowerCase();
    if (boardEndpoint({component:id})) return null;
    return (plan.components||[]).find(item =>
      text(item.id).toLowerCase()===key || text(item.name).toLowerCase()===key
    ) || null;
  };
  const safeLine = (root, x1,y1,x2,y2, color, label) => {
    const bend = x1 <= x2 ? 70 : -70;
    const path=svgEl('path',{d:'M '+x1+' '+y1+' C '+(x1+bend)+' '+y1+', '+(x2-bend)+' '+y2+', '+x2+' '+y2,
      fill:'none',stroke:color,'stroke-width':3,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'});
    root.append(path);
    root.append(svgEl('circle',{cx:x1,cy:y1,r:5,fill:color,stroke:'#101827','stroke-width':2}));
    root.append(svgEl('circle',{cx:x2,cy:y2,r:5,fill:color,stroke:'#101827','stroke-width':2}));
    if(label){
      const x=(x1+x2)/2, y=(y1+y2)/2-8;
      root.append(svgEl('rect',{x:x-58,y:y-12,width:116,height:20,rx:7,fill:'#131e31',stroke:color,'stroke-width':0.8}));
      root.append(svgEl('text',{x,y:y+2,'text-anchor':'middle',class:'v27-wire-label'},label.slice(0,30)));
    }
  };

  function pinNumber(value) {
    const match=cleanPin(value).match(/^(?:D|GPIO)?(\d{1,3})$/);
    return match?Number(match[1]):null;
  }
  function capabilitiesReady() {
    return !!(capabilities && Array.isArray(capabilities.digitalPins) &&
      Array.isArray(capabilities.pwmPins) && Array.isArray(capabilities.analogPins) &&
      Array.isArray(capabilities.commands));
  }
  function pinSet(key) {
    const value=capabilities?.[key];
    return Array.isArray(value)?new Set(value.map(Number).filter(Number.isInteger)):new Set();
  }
  function hasDigital(pin) {
    const n=pinNumber(pin);
    return n!==null && pinSet('digitalPins').has(n);
  }
  function hasPwm(pin) {
    const n=pinNumber(pin);
    return n!==null && pinSet('pwmPins').has(n);
  }
  function analogPin(pin) {
    const value=cleanPin(pin);
    const match=value.match(/^A(\d{1,2})$/);
    if(match){
      const channel=Number(match[1]);
      return (capabilities?.analogPins||[]).find(item=>Number(item.channel)===channel)||null;
    }
    const n=pinNumber(value);
    return n===null?null:(capabilities?.analogPins||[]).find(item=>Number(item.pin)===n)||null;
  }
  function syncPhysicalControls() {
    const ready=actualConnected&&capabilitiesReady();
    const supports=key=>(capabilities?.commands||[]).includes(key);
    const set=(id,enabled)=>{
      const node=$(id);
      if(node){node.disabled=!enabled;node.setAttribute('aria-disabled',enabled?'false':'true');}
    };
    const number=id=>Number($(id)?.value);
    const digital=pin=>Number.isInteger(pin)&&hasDigital(pin);
    const pwm=pin=>Number.isInteger(pin)&&hasPwm(pin);
    const pin=number('v14Pin');
    const pwmPin=number('v14PwmPin');
    const servoPin=number('v14ServoPin');
    const motorPwm=number('v14MotorPwm'),motorDir=number('v14MotorDir'),motorSpeed=number('v14MotorSpeed');
    const stepPin=number('v14StepPin'),dirPin=number('v14DirPin');
    const steps=number('v14Steps'),delay=number('v14Delay');
    const sensor=text($('v14SensorPin')?.value).trim().toUpperCase();
    const sensorNumber=pinNumber(sensor);
    set('v14PinSend',ready&&supports('PIN')&&digital(pin)&&[0,1].includes(number('v14PinValue')));
    set('v14PwmSend',ready&&supports('PWM')&&pwm(pwmPin)&&Number.isInteger(number('v14PwmValue'))&&number('v14PwmValue')>=0&&number('v14PwmValue')<=255);
    set('v14ServoSend',ready&&supports('SERVO')&&capabilities.servo===true&&digital(servoPin)&&Number.isInteger(number('v14ServoAngle'))&&number('v14ServoAngle')>=0&&number('v14ServoAngle')<=180);
    set('v14MotorSend',ready&&supports('MOTOR')&&pwm(motorPwm)&&digital(motorDir)&&motorPwm!==motorDir&&Number.isInteger(motorSpeed)&&motorSpeed>=-30&&motorSpeed<=30);
    set('v14StepperSend',ready&&supports('STEPPER')&&digital(stepPin)&&digital(dirPin)&&stepPin!==dirPin&&Number.isInteger(steps)&&steps>=1&&steps<=400&&Number.isInteger(delay)&&delay>=800&&delay<=3000);
    set('v14Stop',actualConnected&&!!(capabilities?.commands||[]).includes('STOP'));
    set('v14ReadDigital',ready&&supports('READ')&&digital(sensorNumber));
    set('v14ReadAnalog',ready&&supports('ADC')&&!!analogPin(sensor));
    const note=$('v14SensorStatus');
    if(note&&!ready)note.textContent='Connecte une carte avec le firmware universel Elunea V28 pour activer les lectures et vérifier ses broches.';
    else if(note&&ready)note.textContent='Carte vérifiée · broches numériques et analogiques contrôlées par le firmware connecté.';
  }
  function bindPhysicalControlRefresh() {
    ['v14Pin','v14PinValue','v14PwmPin','v14PwmValue','v14ServoPin','v14ServoAngle',
     'v14MotorPwm','v14MotorDir','v14MotorSpeed','v14StepPin','v14DirPin','v14Steps','v14Delay','v14SensorPin']
      .forEach(id=>{
        const node=$(id);
        if(node&&!node.dataset.v28SafetyRefresh){
          node.dataset.v28SafetyRefresh='true';
          node.addEventListener('input',syncPhysicalControls);
          node.addEventListener('change',syncPhysicalControls);
        }
      });
    syncPhysicalControls();
  }

  function commandReason(command) {
    if(!command || typeof command!=='object')return 'Aucune commande structurée n’a été proposée par l’IA.';
    if(!actualConnected)return 'Connecte une carte en USB ou Bluetooth LE.';
    if(!capabilitiesReady())return 'La carte ne fournit pas encore la liste des broches réelles. Téléverse le firmware universel Elunea V28 puis reconnecte-la.';
    const supports=key=>(capabilities.commands||[]).includes(key);
    if(command.type==='stop')return supports('STOP')?null:'Le firmware ne prend pas en charge STOP.';
    if(command.type==='pin_write'){
      if(!Number.isInteger(command.pin)||![0,1].includes(command.value))return 'Paramètres PIN invalides.';
      if(!supports('PIN')||!hasDigital(command.pin))return 'La broche D'+command.pin+' n’est pas une sortie numérique annoncée par cette carte.';
      return null;
    }
    if(command.type==='pwm_write'){
      if(!Number.isInteger(command.pin)||!Number.isInteger(command.value)||command.value<0||command.value>255)return 'Paramètres PWM invalides.';
      if(!supports('PWM')||!hasPwm(command.pin))return 'La broche D'+command.pin+' n’est pas une sortie PWM annoncée par cette carte.';
      return null;
    }
    if(command.type==='servo_write'){
      if(!Number.isInteger(command.pin)||!Number.isInteger(command.angle)||command.angle<0||command.angle>180)return 'Paramètres servo invalides.';
      if(!supports('SERVO')||capabilities.servo!==true||!hasDigital(command.pin))return 'Servo non pris en charge sur cette broche ou par ce firmware.';
      return null;
    }
    if(command.type==='motor'){
      if(!Number.isInteger(command.pwmPin)||!Number.isInteger(command.dirPin)||command.pwmPin===command.dirPin||
        !Number.isInteger(command.speed)||command.speed < -30||command.speed>30)return 'Commande moteur invalide : vitesse limitée à ±30 %.';
      if(!supports('MOTOR')||!hasPwm(command.pwmPin)||!hasDigital(command.dirPin))return 'Les broches PWM/DIR du moteur ne sont pas annoncées comme compatibles.';
      return null;
    }
    if(command.type==='stepper'){
      if(!Number.isInteger(command.stepPin)||!Number.isInteger(command.dirPin)||command.stepPin===command.dirPin||
        !Number.isInteger(command.steps)||command.steps<1||command.steps>400||
        ![-1,1].includes(command.direction)||!Number.isInteger(command.delayUs)||command.delayUs<800||command.delayUs>3000)return 'Paramètres STEP/DIR hors limites.';
      if(!supports('STEPPER')||!hasDigital(command.stepPin)||!hasDigital(command.dirPin))return 'Les broches STEP/DIR ne sont pas annoncées comme compatibles.';
      return null;
    }
    if(command.type==='digital_read'){
      if(!Number.isInteger(command.pin)||!supports('READ')||!hasDigital(command.pin))return 'Lecture numérique impossible sur cette broche.';
      return null;
    }
    if(command.type==='analog_read'){
      if(!supports('ADC'))return 'Le firmware ne prend pas en charge la lecture analogique.';
      if(command.channel!==undefined && (!Number.isInteger(command.channel)||!analogPin('A'+command.channel)))return 'Canal analogique absent de la carte.';
      if(command.pin!==undefined && !analogPin(command.pin))return 'Broche analogique absente de la carte.';
      if(command.channel===undefined && command.pin===undefined)return 'Précise le canal analogique ou la broche.';
      return null;
    }
    return 'Type de commande inconnu ou non autorisé.';
  }
  function commandLine(command) {
    switch(command.type){
      case 'stop':return 'STOP';
      case 'pin_write':return 'PIN:'+command.pin+':'+command.value;
      case 'pwm_write':return 'PWM:'+command.pin+':'+command.value;
      case 'servo_write':return 'SERVO:'+command.pin+':'+command.angle;
      case 'motor':return 'MOTOR:'+command.pwmPin+':'+command.dirPin+':'+command.speed;
      case 'stepper':return 'STEPPER:'+command.stepPin+':'+command.dirPin+':'+command.steps+':'+command.direction+':'+command.delayUs;
      case 'digital_read':return 'READ:'+command.pin;
      case 'analog_read':return 'ADC:'+(command.channel!==undefined?'A'+command.channel:command.pin);
      default:throw new Error('Type de commande non autorisé.');
    }
  }
  function confirmationText(command,target,description){
    const header='Action proposée pour '+(target||'la carte')+' : '+(description||command.type)+'.';
    const electrical=command.type==='motor'
      ? '\nATTENTION : driver H-bridge externe, alimentation moteur séparée, masse commune, zone dégagée et arrêt d’urgence matériel sont obligatoires. Vitesse plafonnée à 30 %, arrêt firmware à 2,5 s.'
      : command.type==='stepper'
        ? '\nATTENTION : driver STEP/DIR dédié, alimentation adaptée, masse commune et zone dégagée sont obligatoires. Le mouvement est limité à 400 pas.'
        : command.type==='servo'
          ? '\nATTENTION : utilise une alimentation adaptée au servo et une masse commune.'
          : '';
    return header+'\nCommande exacte : '+commandLine(command)+electrical+'\nElunea n’enverra rien avant ta confirmation.';
  }
  async function executeCommand(command,target,description){
    const reason=commandReason(command);
    if(reason)throw new Error(reason);
    if(command.type!=='stop'&&!window.confirm(confirmationText(command,target,description)))return false;
    await window.eluneaHardware.write(commandLine(command));
    setStatus('Commande transmise à la carte. Vérifie la réponse dans la console série.', 'success');
    return true;
  }
  function setStatus(message,tone='info'){
    const node=$('v27ArduinoStatus');
    if(node){node.textContent=message;node.dataset.tone=tone;}
  }

  function renderCommandList(plan){
    const root=$('v27ArduinoActions'); if(!root)return;
    root.replaceChildren();
    const header=document.createElement('div');
    header.className='v27-command-heading';
    const title=document.createElement('b');
    title.textContent='Actions IA proposées';
    const stop=document.createElement('button');
    stop.type='button';stop.className='btn danger v27-stop-now';stop.textContent='■ STOP logiciel immédiat';
    stop.disabled=!actualConnected || !capabilities?.commands?.includes('STOP');
    stop.addEventListener('click',async()=>{
      try{
        await window.eluneaHardware.stop();
        setStatus('STOP envoyé. Les sorties de mouvement sont arrêtées par le firmware.', 'success');
      }catch(error){setStatus(error.message,'error');}
    });
    header.append(title,stop);root.append(header);
    const actions=Array.isArray(plan?.actions)?plan.actions:[];
    if(!actions.length){
      const empty=document.createElement('p');empty.className='tiny-note';
      empty.textContent='Aucune action structurée pour le moment. Demande à Elunea de proposer une commande après le schéma.';
      root.append(empty);return;
    }
    actions.forEach(action=>{
      const row=document.createElement('article');row.className='v27-command-item';
      const copy=document.createElement('div');
      const name=document.createElement('b');name.textContent=action.target||action.type||'Action';
      const desc=document.createElement('p');desc.textContent=action.description||'Description non fournie.';
      const command=action.command;
      const preview=document.createElement('code');
      preview.textContent=command?(()=>{try{return commandLine(command);}catch{return 'Paramètres incomplets';}})():'Aucune commande exécutable fournie.';
      const reason=commandReason(command);
      const note=document.createElement('small');note.textContent=reason||'Broches vérifiées sur le firmware de la carte connectée. Confirmation manuelle obligatoire.';
      note.className=reason?'v27-command-blocked':'v27-command-ready';
      copy.append(name,desc,preview,note);
      const run=document.createElement('button');
      run.type='button';run.className='btn secondary';run.textContent=command?.type==='stop'?'Arrêter':'Confirmer et envoyer';
      run.disabled=!!reason || !command || command.type==='stop';
      run.addEventListener('click',async()=>{
        run.disabled=true;
        try{await executeCommand(command,action.target,action.description);}
        catch(error){setStatus(error.message,'error');}
        finally{run.disabled=!!commandReason(command);}
      });
      row.append(copy,run);root.append(row);
    });
  }

  function renderSchematic(plan){
    const root=$('arduinoSchematic'); if(!root)return;
    root.replaceChildren();
    if(!plan){
      const empty=document.createElement('p');empty.className='v27-schematic-empty';
      empty.textContent='Décris ton montage dans le Chat pour obtenir un schéma électrique avec les broches et les liaisons proposées.';
      root.append(empty);return;
    }
    const components=Array.isArray(plan.components)?plan.components:[];
    const connections=Array.isArray(plan.connections)?plan.connections:[];
    const boardTitle=plan.board||'Carte à préciser';
    const compMap=new Map(components.map((item,index)=>[text(item.id||('component-'+(index+1))),{item,index}]));
    const validConnections=[];
    const unresolved=[];
    for(const connection of connections){
      const fromBoard=boardEndpoint(connection.from),toBoard=boardEndpoint(connection.to);
      const from=fromBoard?null:findComponent(plan,connection.from?.component);
      const to=toBoard?null:findComponent(plan,connection.to?.component);
      if((!fromBoard&&!from)||(!toBoard&&!to)){
        unresolved.push(connection);continue;
      }
      validConnections.push({connection,fromBoard,toBoard,from,to});
    }
    const boardPins=[...new Set(validConnections.flatMap(entry=>[
      entry.fromBoard?cleanPin(entry.connection.from.pin):null,
      entry.toBoard?cleanPin(entry.connection.to.pin):null
    ]).filter(Boolean))];
    const componentPins=new Map();
    components.forEach(component=>componentPins.set(text(component.id),[...new Set(validConnections.flatMap(entry=>[
      entry.from===component?cleanPin(entry.connection.from.pin):null,
      entry.to===component?cleanPin(entry.connection.to.pin):null
    ]).filter(Boolean))]));
    const width=960;
    const cardHeight=86;
    const gap=26;
    const boardHeight=Math.max(160,boardPins.length*34+58);
    const itemCount=Math.max(1,components.length);
    const height=Math.max(boardHeight,itemCount*(cardHeight+gap)+42,190);
    const svg=svgEl('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Schéma électrique Elunea avec connexions explicites'});
    svg.append(svgEl('rect',{x:18,y:22,width:310,height:boardHeight,rx:18,class:'v27-board-card'}));
    svg.append(svgEl('text',{x:40,y:52,class:'v27-board-title'},boardTitle));
    svg.append(svgEl('text',{x:40,y:73,class:'v27-board-subtitle'},actualConnected&&capabilities?'Carte connectée : '+(capabilities.board||'ELUNEA/2'):'Carte cible · capacités réelles non encore lues'));
    const boardPinY=new Map();
    boardPins.forEach((pin,index)=>{
      const y=108+index*34;boardPinY.set(pin,y);
      const numeric=pinNumber(pin);
      let pinStatus='à vérifier';
      if(capabilitiesReady()&&numeric!==null)pinStatus=hasDigital(numeric)?(hasPwm(numeric)?'D · PWM':'D · GPIO'):'non annoncé';
      if(capabilitiesReady()&&/^A\d+$/.test(pin))pinStatus=analogPin(pin)?'ANALOGIQUE':'non annoncé';
      svg.append(svgEl('circle',{cx:328,cy:y,r:5,class:'v27-board-port'}));
      svg.append(svgEl('text',{x:42,y:y+4,class:'v27-pin-text'},pin));
      svg.append(svgEl('text',{x:300,y:y+4,'text-anchor':'end',class:'v27-pin-status'},pinStatus));
    });
    const cardPositions=new Map();
    components.forEach((component,index)=>{
      const y=36+index*(cardHeight+gap),x=620,w=320;
      cardPositions.set(text(component.id),{x,y,w,h:cardHeight,index});
      svg.append(svgEl('rect',{x,y,width:w,height:cardHeight,rx:13,class:'v27-component-card'}));
      svg.append(svgEl('text',{x:x+16,y:y+24,class:'v27-component-title'},text(component.name||component.id).slice(0,42)));
      svg.append(svgEl('text',{x:x+16,y:y+44,class:'v27-component-type'},text(component.type||'composant').replace(/_/g,' ').toUpperCase().slice(0,34)));
      const pins=componentPins.get(text(component.id))||[];
      svg.append(svgEl('text',{x:x+16,y:y+67,class:'v27-component-pins'},pins.length?pins.join(' · ').slice(0,50):'Aucune liaison explicite'));
    });
    const endpointY=(entry,side)=>{
      const board=side==='from'?entry.fromBoard:entry.toBoard;
      const component=side==='from'?entry.from:entry.to;
      const pin=cleanPin(entry.connection[side]?.pin);
      if(board)return boardPinY.get(pin)||null;
      const list=componentPins.get(text(component?.id))||[];
      const idx=Math.max(0,list.indexOf(pin));
      const pos=cardPositions.get(text(component?.id));
      return pos?pos.y+44+(idx-list.length/2)*10:null;
    };
    validConnections.forEach(entry=>{
      const fromY=endpointY(entry,'from'),toY=endpointY(entry,'to');
      if(fromY===null||toY===null)return;
      const fromPos=entry.fromBoard?null:cardPositions.get(text(entry.from?.id));
      const toPos=entry.toBoard?null:cardPositions.get(text(entry.to?.id));
      let fromX=entry.fromBoard?328:(fromPos&&toPos&&fromPos.index>toPos.index?620:940);
      let toX=entry.toBoard?328:(fromPos&&toPos&&fromPos.index>toPos.index?940:620);
      if(!entry.fromBoard&&!entry.toBoard){
        fromX=fromPos?.index<toPos?.index?940:620;
        toX=fromX===940?620:940;
      }
      if(fromX===toX)return;
      const color=WIRE_COLORS[entry.connection.wireColor]||WIRE_COLORS.green;
      safeLine(svg,fromX,fromY,toX,toY,color,text(entry.connection.signal||entry.connection.note||''));
    });
    root.append(svg);
    const legend=document.createElement('div');legend.className='v27-schematic-legend';
    const items=[['red','Alimentation +'],['black','GND / masse'],['green','Signal / PWM'],['blue','Données / capteur']];
    items.forEach(([color,label])=>{
      const span=document.createElement('span');
      const mark=document.createElement('i');mark.style.background=WIRE_COLORS[color];
      span.append(mark,document.createTextNode(label));legend.append(span);
    });
    root.append(legend);
    const coverage=document.createElement('p');coverage.className='v27-wiring-status';
    coverage.textContent=connections.length
      ? validConnections.length+' liaison(s) dessinée(s) sur '+connections.length+' décrite(s). Les extrémités non reconnues ne sont pas reliées visuellement.'
      : 'Aucune liaison explicite fournie par l’IA : le schéma reste volontairement incomplet, aucun fil n’est inventé.';
    root.append(coverage);
    if(unresolved.length){
      const warning=document.createElement('p');warning.className='v27-command-blocked';
      warning.textContent=unresolved.length+' liaison(s) ignorée(s) : identifiant de composant inconnu.';
      root.append(warning);
    }
    const planWarnings=document.createElement('ul');planWarnings.className='v27-schematic-warnings';
    const boardPinsUsed=validConnections.flatMap(entry=>[
      entry.fromBoard?entry.connection.from.pin:null,
      entry.toBoard?entry.connection.to.pin:null
    ]).filter(Boolean);
    const unknownPins=capabilitiesReady()?boardPinsUsed.filter(pin=>{
      const value=cleanPin(pin),n=pinNumber(value);
      if(/^A\d+$/.test(value))return !analogPin(value);
      return n!==null&&!hasDigital(n)&&!hasPwm(n);
    }):boardPinsUsed;
    const warnings=[...(plan.warnings||[])];
    if(!actualConnected)warnings.unshift('Connecte une carte pour vérifier les broches contre le firmware réel.');
    if(actualConnected&&!capabilitiesReady())warnings.unshift('Firmware ancien ou capacités incomplètes : téléverse le firmware universel Elunea V28 puis reconnecte la carte.');
    if(unknownPins.length)warnings.push('Broches non confirmées par le firmware connecté : '+unknownPins.join(', ')+'.');
    warnings.slice(0,12).forEach(message=>{
      const li=document.createElement('li');li.textContent=text(message);planWarnings.append(li);
    });
    if(planWarnings.childElementCount)root.append(planWarnings);
  }

  function render(plan){
    if(!plan)return;
    renderSchematic(plan);
    renderCommandList(plan);
    const board=$('v27BoardSelect');
    if(board&&plan.board&&!board.value&&plan.board!=='Carte à préciser'){
      const option=[...board.options].find(item=>item.textContent.toLowerCase().includes(text(plan.board).toLowerCase()));
      if(option){
        board.value=option.value;
        const fqbnInput=$('v25BridgeFqbn');
        if(fqbnInput)fqbnInput.value=option.value;
        const compile=$('v27FirmwareCompile');
        if(compile)compile.disabled=!(window.eluneaBridge?.isConnected?.()&&!!option.value);
      }
    }
    const meta=$('arduinoPlanMeta');
    if(meta)meta.textContent='Schéma IA · '+(plan.components?.length||0)+' composant(s) · '+(plan.connections?.length||0)+' liaison(s) explicite(s) · les broches sont comparées à la carte si elle est connectée.';
  }
  function currentPlan(){
    try{return typeof window.eluneaGetRobotPlan==='function'?window.eluneaGetRobotPlan():null;}catch{return null;}
  }
  function scheduleRender(){
    const plan=currentPlan();
    if(!plan){renderSchematic(null);renderCommandList(null);return;}
    const signature=JSON.stringify(plan);
    if(signature===currentPlanSignature)return;
    currentPlanSignature=signature;
    render(plan);
  }
  function populateBoards(){
    const select=$('v27BoardSelect');if(!select)return;
    const previous=select.value;
    const options=[...select.options].slice(0,1);
    boardCatalog.forEach(item=>{
      if(!item?.fqbn)return;
      const option=document.createElement('option');
      option.value=item.fqbn;
      option.textContent=(item.name||item.fqbn)+' · '+item.fqbn;
      options.push(option);
    });
    select.replaceChildren(...options);
    if(previous&&[...select.options].some(option=>option.value===previous))select.value=previous;
    else if(previous&&$('v25BridgeFqbn'))$('v25BridgeFqbn').value=previous;
    const compile=$('v27FirmwareCompile');
    if(compile)compile.disabled=!(window.eluneaBridge?.isConnected?.()&&!!$('v25BridgeFqbn')?.value.trim());
  }
  function handleBoards(event){
    boardCatalog=Array.isArray(event.detail?.boards)?event.detail.boards:[];
    boardPorts=Array.isArray(event.detail?.ports)?event.detail.ports:[];
    populateBoards();
    const compile=$('v27FirmwareCompile');
    if(compile)compile.disabled=!(window.eluneaBridge?.isConnected?.()&&boardCatalog.length>0);
  }
  function handleCapabilities(event){
    capabilities=event.detail||null;
    actualConnected=!!(capabilities&&capabilities.protocol==='ELUNEA/2');
    currentPlanSignature='';
    syncPhysicalControls();
    scheduleRender();
  }
  function handleDeviceStatus(event){
    actualConnected=event.detail?.connected===true;
    if(!actualConnected)capabilities=null;
    currentPlanSignature='';
    syncPhysicalControls();
    scheduleRender();
  }
  function bindDesigner(){
    const select=$('v27BoardSelect'),fqbn=$('v25BridgeFqbn');
    if(select&&!select.dataset.v28Bound){
      select.dataset.v28Bound='true';
      select.addEventListener('change',()=>{
        if(fqbn)fqbn.value=select.value;
        const compile=$('v27FirmwareCompile');
        if(compile)compile.disabled=!(window.eluneaBridge?.isConnected?.()&&!!select.value);
      });
    }
    const fqbnInput=$('v25BridgeFqbn');
    const syncCompile=()=>{
      const compile=$('v27FirmwareCompile');
      if(compile)compile.disabled=!(window.eluneaBridge?.isConnected?.()&&!!fqbnInput?.value.trim());
    };
    fqbnInput?.addEventListener('input',syncCompile);
    fqbnInput?.addEventListener('change',syncCompile);
    const design=$('arduinoAiDesign');
    if(design&&!design.dataset.v28Bound){
      design.dataset.v28Bound='true';
      design.addEventListener('click',()=>{
        const brief=$('arduinoAiBrief')?.value.trim();
        if(!brief){setStatus('Décris le montage souhaité avant de demander le schéma.','error');return;}
        const target=$('v27BoardSelect')?.selectedOptions?.[0]?.textContent||$('v25BridgeFqbn')?.value||'Carte à préciser';
        const prompt='Conçois ou mets à jour le schéma électrique cumulatif pour ce montage.\nCarte cible : '+target+'.\nDemande : '+brief+'\nDétaille les composants, les broches, les liaisons explicites, les résistances/diodes/drivers et alimentations nécessaires. Ajoute des commandes candidates structurées uniquement si leurs broches sont certaines, et laisse toute information non confirmée "à définir". Ne commande pas la carte et ne téléverse aucun code.';
        const input=$('chatInput');
        if(!input||typeof window.sendChat!=='function'){
          setStatus('Le module Chat IA n’est pas disponible sur cette page.','error');return;
        }
        if(typeof showView==='function')showView('chat');
        else document.querySelector('[data-view="chat"]')?.click();
        input.value=prompt;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        setStatus('Demande envoyée au Chat IA. Le schéma sera mis à jour avec son bloc elunea-robot-plan.','success');
        window.sendChat();
      });
    }
  }
  function init(){
    bindDesigner();
    bindPhysicalControlRefresh();
    window.addEventListener('elunea:boards-detected',handleBoards);
    window.addEventListener('elunea:device-capabilities',handleCapabilities);
    window.addEventListener('elunea:device-status',handleDeviceStatus);
    const originalReceive=window.eluneaReceiveChatMessage;
    if(typeof originalReceive==='function'&&!originalReceive.__v28Wrapped){
      const wrapped=function(role,content){
        const result=originalReceive.call(this,role,content);
        currentPlanSignature='';
        scheduleRender();
        return result;
      };
      wrapped.__v28Wrapped=true;
      window.eluneaReceiveChatMessage=wrapped;
    }
    const chatTitle=$('chatTitle');
    if(chatTitle&&typeof MutationObserver!=='undefined'){
      const observer=new MutationObserver(()=>{
        setTimeout(()=>{
          currentPlanSignature='';
          scheduleRender();
        },0);
      });
      observer.observe(chatTitle,{childList:true,characterData:true,subtree:true});
      window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    }
    scheduleRender();
    populateBoards();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.eluneaV28Arduino={refresh:scheduleRender,commandReason};
})();