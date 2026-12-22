/* Elunea V18 — interactions de navigation et aperçu robotique */
(() => {
  const $ = id => document.getElementById(id);
  const groupViews = {parler:'parler',chat:'chat',arduino:'devices',settings:'settings'};
  const titles = {parler:'Parler',chat:'Chat',arduino:'Arduino',settings:'Paramètres'};
  function buildToolbar(){
    const bar=$('sectionToolbar'); if(!bar)return;
    const chatItems=$('nav-group-chat');
    const chatGroup=document.querySelector('[data-nav-group="chat"]');
    const advanced=document.querySelector('.chat-advanced-panel');
    const mode=$('chatMode'),create=$('newChatBtn'),history=document.querySelector('.history-section');
    if(mode&&advanced&&!advanced.contains(mode))advanced.append(mode);
    if(create&&chatItems&&!chatItems.contains(create))chatItems.prepend(create);
    if(history&&chatGroup&&!chatGroup.contains(history))chatGroup.append(history);
    bar.replaceChildren();
    const active=document.querySelector('[data-nav-group].is-current')?.dataset.navGroup;
    if(active==='chat'){
      const source=$('chatMode');
      if(source){source.closest('details')?.removeAttribute('open');bar.append(source);}
      if(source)source.setAttribute('aria-label','Mode de conversation');
      const create=$('newChatBtn');if(create){create.classList.add('v18-toolbar-button');bar.append(create);}
      const history=document.querySelector('.history-section');
      if(history){const details=document.createElement('details');details.className='v18-history-disclosure';const summary=document.createElement('summary');summary.textContent='Conversations';details.append(summary,history);bar.append(details);}
    } else if(active==='arduino'){
      const select=document.createElement('select');select.className='select-control';select.setAttribute('aria-label','Outils Arduino');
      select.innerHTML='<option value="devices">Cartes et appareils</option><option value="atelier">Atelier intelligent</option>';
      select.value=document.getElementById('screen-atelier')?.classList.contains('active')?'atelier':'devices';
      select.addEventListener('change',()=>window.showView?.(select.value));bar.append(select);
    } else if(active==='settings'){
      const select=document.createElement('select');select.className='select-control';select.setAttribute('aria-label','Pages des paramètres');
      select.innerHTML='<option value="settings">Réglages détaillés</option><option value="overview">Vue d’ensemble</option><option value="providers">Centre des IA</option>';
      const current=['overview','providers'].find(name=>$('screen-'+name)?.classList.contains('active'))||'settings';select.value=current;
      select.addEventListener('change',()=>window.showView?.(select.value));bar.append(select);
    }
  }
  function selectGroup(group){
    const view=groupViews[group];if(!view)return;
    window.showView(view);
    document.querySelectorAll('[data-nav-group]').forEach(node=>node.classList.toggle('is-current',node.dataset.navGroup===group));
    buildToolbar();
  }
  document.addEventListener('click',event=>{
    const toggle=event.target.closest('[data-nav-toggle]');
    if(toggle){event.preventDefault();event.stopImmediatePropagation();selectGroup(toggle.dataset.navToggle);}
  },true);
  const original=window.showView;
  if(typeof original==='function'){
    window.showView=function(name){original(name);const group={parler:'parler',chat:'chat',team:'chat',studio:'chat',library:'chat',projects:'chat',tasks:'chat',devices:'arduino',atelier:'arduino',overview:'settings',providers:'settings',settings:'settings'}[name];if(group)document.querySelectorAll('[data-nav-group]').forEach(node=>node.classList.toggle('is-current',node.dataset.navGroup===group));buildToolbar();};
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const write=$('quickWriteToggle'),composer=$('quickComposer'),input=$('quickInput');
    write?.addEventListener('click',()=>{const open=composer.hidden;composer.hidden=!open;write.setAttribute('aria-expanded',String(open));write.textContent=open?'Fermer':'Écrire';if(open)input?.focus();});
    const oldChatMode=$('chatMode');
    if(oldChatMode){oldChatMode.addEventListener('change',()=>{const label=oldChatMode.options[oldChatMode.selectedIndex]?.text||'Mode choisi';const title=$('pageTitle');if(title?.textContent==='Chat intelligent')title.textContent='Chat · '+label;});}
    buildToolbar();
    const root=$('screen-devices');if(!root)return;
    const panel=document.createElement('article');panel.className='panel arduino-visual-panel';panel.innerHTML=
      '<div class="panel-head"><div><span class="eyebrow">APERÇU DE CÂBLAGE</span><h3>Carte et actionneurs</h3><p class="tiny-note">Schéma de préparation : les moteurs et broches sont configurés manuellement. La détection physique automatique dépend du firmware.</p></div><button type="button" class="btn secondary" id="arduinoPreviewToggle">Lancer l’animation</button></div>'+
      '<div class="arduino-visual-layout"><div class="arduino-board" id="arduinoBoard"><div class="board-usb">USB</div><b>ARDUINO · APERÇU</b><div class="board-chip">MCU</div><div class="board-pins"><span>D2</span><span>D3</span><span>D4</span><span>D5</span><span>D6</span><span>D7</span><span>GND</span><span>5V</span></div></div>'+
      '<div class="arduino-motors"><div class="motor-node" data-motor="a"><span class="motor-icon">⚙</span><b>Moteur A</b><small>STEP 4 · DIR 5</small><i></i></div><div class="motor-node" data-motor="b"><span class="motor-icon">⚙</span><b>Moteur B</b><small>À configurer</small><i></i></div><p class="tiny-note" id="arduinoPreviewStatus">Animation de prévisualisation inactive. Aucun mouvement physique ne sera envoyé.</p></div></div>'+
      '<div class="arduino-visual-controls"><label>Carte<select id="arduinoBoardType" class="select-control"><option>Arduino Uno</option><option>Arduino Nano</option><option>Arduino Mega</option><option>ESP32</option></select></label><label>STEP moteur A<input id="arduinoMotorStep" class="text-control" type="number" min="2" max="48" value="4"></label><label>DIR moteur A<input id="arduinoMotorDir" class="text-control" type="number" min="2" max="48" value="5"></label><label>Nombre de pas<input id="arduinoMotorSteps" class="text-control" type="number" min="1" max="400" value="100"></label></div>';
    const deviceGrid=root.querySelector('.device-grid');if(deviceGrid)root.insertBefore(panel,deviceGrid);
    let running=false,timer=null;
    $('arduinoPreviewToggle')?.addEventListener('click',()=>{running=!running;panel.classList.toggle('is-animating',running);$('arduinoPreviewToggle').textContent=running?'Arrêter l’animation':'Lancer l’animation';$('arduinoPreviewStatus').textContent=running?'Mouvement simulé à l’écran uniquement.':'Animation arrêtée. Aucun mouvement physique envoyé.';if(timer)clearInterval(timer);if(running){let phase=0;timer=setInterval(()=>{phase=(phase+1)%360;panel.style.setProperty('--motor-angle',phase+'deg');},30);}});
    ['arduinoMotorStep','arduinoMotorDir','arduinoMotorSteps','arduinoBoardType'].forEach(id=>$(id)?.addEventListener('change',()=>{const s=$('arduinoMotorStep').value,d=$('arduinoMotorDir').value,n=$('arduinoMotorSteps').value;const motor=panel.querySelector('[data-motor="a"] small');if(motor)motor.textContent='STEP '+s+' · DIR '+d+' · '+n+' pas';}));
  });
})();
