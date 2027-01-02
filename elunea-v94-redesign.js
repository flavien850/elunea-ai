/* Elunea V94 — three clear spaces, conversational defaults and personal session controls. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const STORE = Object.freeze({
    deep: 'elunea_v94_deep_analysis',
    theme: 'elunea_v94_theme',
    accent: 'elunea_v94_accent',
    text: 'elunea_v94_text',
    motion: 'elunea_v94_motion',
    voiceReply: 'elunea_v94_voice_reply',
    sendSound: 'elunea_v94_send_sound'
  });
  const read = (key, fallback = '') => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch (_) { return fallback; }
  };
  const write = (key, value) => { try { localStorage.setItem(key, String(value)); } catch (_) {} };
  const once = fn => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
    else fn();
  };
  function go(view) {
    const button = document.querySelector('.main-nav [data-view="' + view + '"],.elunea-mobile-nav [data-view="' + view + '"]') || document.querySelector('[data-view="' + view + '"]');
    if (button) button.click();
  }

  function applyPreferences() {
    const root = document.documentElement;
    const body = document.body;
    root.classList.add('elunea-redesign');
    body.classList.add('elunea-redesign');
    root.classList.toggle('elunea-light', read(STORE.theme, 'light') === 'light');
    root.classList.toggle('elunea-accent-blue', read(STORE.accent, 'violet') === 'blue');
    root.classList.toggle('elunea-accent-mint', read(STORE.accent, 'violet') === 'mint');
    root.classList.toggle('elunea-text-large', read(STORE.text, 'normal') === 'large');
    root.classList.toggle('elunea-reduce-motion', read(STORE.motion, 'normal') === 'reduce');
  }

  function buildNavigation() {
    const host = document.querySelector('.main-nav');
    const sidebar = document.querySelector('.sidebar');
    const topbar = document.querySelector('.topbar');
    if (!host || !topbar) return;

    const brand = document.querySelector('.brand');
    if (brand) {
      brand.href = '#screen-chat';
      brand.dataset.go = 'chat';
      brand.dataset.view = 'chat';
      brand.setAttribute('aria-label', 'Elunea — accueil');
      brand.classList.add('e94-top-brand');
      topbar.prepend(brand);
    }

    const oldToggle = $('sidebarToggle');
    if (oldToggle) oldToggle.remove();

    const nav = document.createElement('nav');
    nav.className = 'e94-top-nav';
    nav.setAttribute('aria-label','Navigation');
    const atelier = document.createElement('button');
    atelier.type='button';
    atelier.className='e94-top-link';
    atelier.dataset.view='devices';
    atelier.textContent='Atelier';
    nav.append(atelier);

    const history = document.querySelector('.history-section');
    const newChat = $('newChatBtn');
    if (history || newChat) {
      const details=document.createElement('details');
      details.className='e94-history-menu';
      const summary=document.createElement('summary');
      summary.textContent='Historique';
      details.append(summary);
      if(newChat){newChat.textContent='＋ Nouvelle discussion';newChat.classList.add('e94-new-chat');details.append(newChat);}
      if(history)details.append(history);
      nav.append(details);
    }

    const settings = $('topSettings');
    if (settings) {
      settings.textContent='Paramètres';
      settings.title='Personnaliser Elunea';
      settings.setAttribute('aria-label','Paramètres');
      settings.className='e94-top-link';
      settings.dataset.view='settings';
      nav.append(settings);
    } else {
      const button=document.createElement('button');
      button.type='button';button.className='e94-top-link';button.dataset.view='settings';button.textContent='Paramètres';
      nav.append(button);
    }

    const login=document.createElement('button');
    login.type='button';
    login.className='e94-login';
    login.id='e94Login';
    login.dataset.view='settings';
    login.textContent='Connexion';
    login.addEventListener('click',()=>{
      window.showView?.('settings');
      document.querySelector('[data-settings-tab="account"]')?.click();
    });
    nav.append(login);

    const topActions=document.querySelector('.top-actions');
    const sectionToolbar=$('sectionToolbar');
    if(sectionToolbar)sectionToolbar.remove();
    if(topActions)topActions.replaceChildren();
    topbar.append(nav);
    if(sidebar)sidebar.setAttribute('aria-hidden','true');
    host.replaceChildren();
    document.querySelectorAll('#v71SimpleNav,#v45MobileNav,.elunea-mobile-nav').forEach(node=>node.remove());
    syncNavigation();
  }

  function syncNavigation() {
    const active = document.querySelector('.screen.active')?.id?.replace('screen-', '') || 'chat';
    document.querySelectorAll('.e94-top-nav [data-view]').forEach(button => {
      const selected = button.dataset.view === active;
      button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const titles = {chat:'Elunea',devices:'Atelier de projets',settings:'Paramètres'};
    if ($('pageTitle') && titles[active]) $('pageTitle').textContent = titles[active];
  }

  function buildChat() {
    const layout = document.querySelector('#screen-chat .chat-layout');
    const composerWrap = document.querySelector('#screen-chat .composer-wrap');
    const composer = document.querySelector('#screen-chat .composer');
    const tools = composer?.querySelector('.composer-tools');
    const messages = $('chatMessages');
    if (!layout || !composerWrap || !composer || !tools || !messages) return;

    const mode = $('chatMode');
    if (mode) { mode.value='analysis'; mode.dispatchEvent(new Event('change',{bubbles:true})); }
    const provider = $('v14ProviderPreference');
    if (provider) provider.value='auto';

    const disclosure=document.querySelector('.chat-advanced-disclosure');
    if(disclosure)disclosure.hidden=true;

    const hero=document.createElement('section');
    hero.className='e94-search-hero';
    hero.setAttribute('aria-label','Accueil Elunea');
    const logo=document.createElement('div');
    logo.className='e94-search-logo';
    const img=document.createElement('img');
    img.src='./elunea-icon-192.png';img.alt='Logo Elunea';
    logo.append(img);
    const wordmark=document.createElement('div');
    wordmark.className='e94-search-wordmark';
    wordmark.textContent='Elunea';
    const tagline=document.createElement('p');
    tagline.textContent='Que souhaites-tu savoir ?';
    hero.append(logo,wordmark,tagline);

    const tabs=document.createElement('nav');
    tabs.className='e94-search-tabs';
    const modeLabel=document.createElement('span');modeLabel.className='e94-search-mode-label';modeLabel.textContent='Mode IA';tabs.append(modeLabel);
    tabs.setAttribute('aria-label','Types de recherche');
    const modeItems=[
      {id:'all',label:'Tous'},
      {id:'videos',label:'Vidéos'},
      {id:'images',label:'Images'},
      {id:'news',label:'Actualités'}
    ];
    modeItems.forEach((item,index)=>{
      const button=document.createElement('button');
      button.type='button';button.className='e94-search-tab'+(index===0?' active':'');
      button.dataset.searchMode=item.id;
      button.setAttribute('aria-pressed',String(index===0));
      button.textContent=item.label;
      tabs.append(button);
    });
    const more=document.createElement('details');
    more.className='e94-search-more';
    const moreSummary=document.createElement('summary');
    moreSummary.textContent='Plus';
    more.append(moreSummary);
    const moreMenu=document.createElement('div');
    moreMenu.className='e94-search-more-menu';
    [
      {id:'files',label:'Fichiers'},
      {id:'code',label:'Code & programmation'},
      {id:'3d',label:'Création 3D'},
      {id:'audio',label:'Audio & voix'}
    ].forEach(item=>{
      const button=document.createElement('button');
      button.type='button';button.dataset.searchMode=item.id;button.textContent=item.label;
      moreMenu.append(button);
    });
    more.append(moreMenu);tabs.append(more);

    const deepRow=document.createElement('label');
    deepRow.className='elunea-deep-toggle e94-deep-toggle';
    deepRow.htmlFor='chatDeepAnalysis';
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';checkbox.id='chatDeepAnalysis';
    checkbox.checked=read(STORE.deep,'false')==='true';
    const deepLabel=document.createElement('span');
    deepLabel.textContent='Analyse approfondie';
    deepRow.append(checkbox,deepLabel);
    const existing=$('chatDeepAnalysis');
    if(existing)existing.closest('.elunea-deep-toggle')?.remove();
    composer.insertBefore(deepRow,tools);

    checkbox.addEventListener('change',()=>{
      write(STORE.deep,checkbox.checked);
      const note=$('chatStatus');
      if(note)note.textContent=checkbox.checked
        ?'Analyse approfondie : Elunea répartit davantage de missions et de vérifications, selon les IA disponibles.'
        :'Mode rapide : Elunea choisit les IA disponibles et prépare une synthèse vérifiée.';
    });

    const input=$('chatInput');
    if(input)input.placeholder='Pose une question ou écris ce que tu recherches…';

    const voice=$('v14VoiceStart');
    if(voice){voice.textContent='Parler';voice.title='Dicter ta demande dans le champ';voice.setAttribute('aria-label','Parler et dicter une demande');}
    const stop=$('v14VoiceStop');
    if(stop){stop.textContent='Arrêter';stop.title='Arrêter la dictée';}
    const send=$('sendMessage');
    if(send){send.title='Rechercher avec Elunea';send.setAttribute('aria-label','Envoyer la demande');}
    const status=$('chatProviderAvailability');
    if(status)status.textContent='Les IA disponibles sont choisies automatiquement.';

    const accountNotice=$('chatAccountNotice');
    if(accountNotice)accountNotice.classList.add('e94-compact-hidden');

    composerWrap.classList.add('e94-search-composer');
    layout.insertBefore(hero,composerWrap);
    layout.insertBefore(composerWrap,messages);
    layout.insertBefore(tabs,messages);
    const capability=document.createElement('p');
    capability.className='e94-search-capability';
    capability.hidden=true;
    capability.setAttribute('role','status');
    capability.setAttribute('aria-live','polite');
    const imageResults=document.createElement('section');
    imageResults.className='e94-image-results';
    imageResults.hidden=true;
    imageResults.setAttribute('aria-label','Résultats de recherche d’images');
    const imageStatus=document.createElement('p');
    imageStatus.className='e94-image-status';
    imageStatus.setAttribute('role','status');
    const imageGrid=document.createElement('div');
    imageGrid.className='e94-image-grid';
    imageResults.append(imageStatus,imageGrid);
    layout.insertBefore(capability,messages);
    layout.insertBefore(imageResults,messages);
    layout.append(messages);
    const footnote=document.createElement('p');
    footnote.className='e94-search-footnote';
    footnote.innerHTML='Les réponses de l’IA peuvent contenir des erreurs. Vérifie les informations importantes. <a href="./aide.html">En savoir plus</a>.';
    layout.append(footnote);

    window.EluneaV94SearchMode='all';
    const safeHttps=value=>{try{const url=new URL(String(value||''));return url.protocol==='https:'?url.href:'';}catch(_){return '';}};
    const requestJson=async(url,label)=>{
      const response=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(18000)});
      if(!response.ok)throw new Error(label+' HTTP '+response.status);
      return response.json();
    };
    async function searchOpenverse(query){
      const url=new URL('https://api.openverse.org/v1/images/');
      url.searchParams.set('q',query);url.searchParams.set('page_size','8');url.searchParams.set('filter_dead','true');
      const data=await requestJson(url.href,'Openverse');
      return (Array.isArray(data.results)?data.results:[]).map(item=>{
        const landing=safeHttps(item.foreign_landing_url),thumb=item.id?'https://api.openverse.org/v1/images/'+encodeURIComponent(String(item.id))+'/thumb/':safeHttps(item.thumbnail);
        if(!landing||!safeHttps(item.url)||!thumb)return null;
        return {source:'Openverse',title:String(item.title||'Image sans titre').replace(/<[^>]*>/g,'').slice(0,180),landing,thumbnail:thumb,creator:String(item.creator||'Auteur non précisé').slice(0,120),license:String(item.license||'À vérifier').toUpperCase()};
      }).filter(Boolean);
    }
    async function searchCommons(query){
      const url=new URL('https://commons.wikimedia.org/w/api.php');
      const params={action:'query',generator:'search',gsrsearch:query,gsrnamespace:'6',gsrlimit:'8',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'480',format:'json',origin:'*'};
      Object.keys(params).forEach(key=>url.searchParams.set(key,params[key]));
      const data=await requestJson(url.href,'Wikimedia Commons');
      return Object.values(data.query?.pages||{}).map(page=>{
        const info=page.imageinfo?.[0];if(!info)return null;
        const landing=safeHttps(info.descriptionurl),thumbnail=safeHttps(info.thumburl||info.url);
        if(!landing||!thumbnail)return null;
        const metadata=info.extmetadata||{};
        const clean=value=>String(value||'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp);/gi,' ').replace(/\s+/g,' ').trim().slice(0,180);
        return {source:'Wikimedia Commons',title:String(page.title||'Fichier sans titre').replace(/^File:/,'').slice(0,180),landing,thumbnail,creator:clean(metadata.Artist?.value||info.user||'Auteur non précisé'),license:clean(metadata.LicenseShortName?.value||'Licence à vérifier')};
      }).filter(Boolean);
    }
    function renderImageCards(items){
      imageGrid.replaceChildren();
      items.forEach(item=>{
        const article=document.createElement('article');article.className='e94-image-card';
        const link=document.createElement('a');link.href=item.landing;link.target='_blank';link.rel='noopener noreferrer';
        const img=document.createElement('img');img.src=item.thumbnail;img.alt=item.title;img.loading='lazy';img.decoding='async';
        const title=document.createElement('span');title.className='e94-image-title';title.textContent=item.title;
        const credit=document.createElement('small');credit.textContent=[item.source,item.creator,item.license].filter(Boolean).join(' · ');
        const text=document.createElement('span');text.className='e94-image-credit';text.append(credit);
        link.append(img,title,text);article.append(link);imageGrid.append(article);
      });
    }
    async function runImageSearch(){
      const query=String(input?.value||'').trim().slice(0,180);
      imageResults.hidden=false;imageGrid.replaceChildren();
      if(query.length<2){imageStatus.textContent='Décris brièvement l’image que tu recherches.';input?.focus();return;}
      imageStatus.textContent='Recherche dans Openverse et Wikimedia Commons…';
      capability.hidden=false;
      capability.textContent='Vérifie toujours la licence et les conditions de réutilisation sur la page source de chaque image.';
      try{
        const results=await Promise.allSettled([searchOpenverse(query),searchCommons(query)]);
        const openverse=results[0].status==='fulfilled'?results[0].value:[];
        const commons=results[1].status==='fulfilled'?results[1].value:[];
        const seen=new Set(),merged=[];
        [...openverse,...commons].forEach(item=>{if(!seen.has(item.landing)&&merged.length<16){seen.add(item.landing);merged.push(item);}});
        renderImageCards(merged);
        if(!merged.length){
          const errors=results.filter(item=>item.status==='rejected').map(item=>String(item.reason?.message||'service indisponible'));
          imageStatus.textContent='Aucune image récupérée.'+(errors.length?' '+errors.join(' · '):' Réessaie avec une autre description.');
        }else imageStatus.textContent=merged.length+' images trouvées · '+openverse.length+' Openverse · '+commons.length+' Wikimedia Commons. Ouvre une image pour vérifier sa licence.';
      }catch(error){imageStatus.textContent='Recherche d’images indisponible : '+String(error?.message||error).slice(0,180);}
    }
    const submitImageSearch=event=>{
      if(window.EluneaV94SearchMode!=='images')return;
      if(event.type==='keydown'&&(event.key!=='Enter'||event.shiftKey||event.isComposing))return;
      event.preventDefault();event.stopImmediatePropagation();runImageSearch();
    };
    input?.addEventListener('keydown',submitImageSearch,true);
    $('sendMessage')?.addEventListener('click',submitImageSearch,true);
    tabs.addEventListener('click',event=>{
      const button=event.target.closest('[data-search-mode]');
      if(!button)return;
      window.EluneaV94SearchMode=button.dataset.searchMode;
      tabs.querySelectorAll('[data-search-mode]').forEach(item=>{
        const active=item===button;
        item.classList.toggle('active',active);
        item.setAttribute('aria-pressed',String(active));
      });
      more.open=false;
      const placeholders={
        all:'Pose une question ou écris ce que tu recherches…',
        videos:'Que souhaites-tu trouver comme vidéos ?',
        images:'Quelle image ou inspiration visuelle recherches-tu ?',
        news:'Quel sujet d’actualité veux-tu vérifier ?',
        files:'Quel fichier souhaites-tu analyser ou créer ?',
        code:'Que souhaites-tu programmer ?',
        '3d':'Quel objet souhaites-tu créer en 3D ?',
        audio:'Que souhaites-tu faire avec la voix ou l’audio ?'
      };
      if(input)input.placeholder=placeholders[button.dataset.searchMode]||placeholders.all;
      const mode=button.dataset.searchMode;
      imageResults.hidden=mode!=='images';
      capability.hidden=!['videos','news','images'].includes(mode);
      capability.textContent=mode==='videos'
        ?'Aucun fournisseur de recherche vidéo n’est actuellement connecté. Elunea ne fabriquera pas de titres ni de liens vidéo.'
        :mode==='news'
          ?'Le mode Actualités demande des sources Web vérifiables. Si la recherche gratuite n’est pas configurée, Elunea le signalera au lieu d’inventer des références.'
          :mode==='images'
            ?'Recherche réelle dans Openverse et Wikimedia Commons. Chaque résultat affiche sa source et sa licence.'
            :'';
      if(mode==='images'){imageGrid.replaceChildren();imageStatus.textContent='Saisis une description, puis lance la recherche.';}
      input?.focus();
    });
    const observer=new MutationObserver(()=>{
      const hasResults=!!messages.querySelector('.message');
      layout.classList.toggle('has-results',hasResults);
    });
    observer.observe(messages,{childList:true,subtree:true});
    layout.classList.toggle('has-results',!!messages.querySelector('.message'));
    window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
  }

    function wrapProjectCamera() {
    const panel = document.querySelector('#v75ArduinoConversation .v75-camera-panel');
    if (!panel || $('e94CameraDisclosure')) return;
    const details = document.createElement('details');
    details.id = 'e94CameraDisclosure';
    details.className = 'v75-camera-details';
    const summary = document.createElement('summary');
    summary.textContent = 'Autoriser la caméra pour observer le projet';
    details.append(summary);
    panel.parentNode.insertBefore(details, panel);
    details.append(panel);
  }

  function addProjectVoice() {
    const row = document.querySelector('#v75ArduinoConversation .v75-input-row');
    const input = $('v75ArduinoInput');
    if (!row || !input || $('e94ProjectMic')) return;
    const button = document.createElement('button');
    button.id = 'e94ProjectMic';
    button.type = 'button';
    button.className = 'btn secondary';
    button.textContent = '🎙 Dicter';
    button.title = 'Dicter une réponse à la question d’Elunea';
    row.append(button);

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    button.addEventListener('click', () => {
      if (recognition) {
        try { recognition.stop(); } catch (_) {}
        recognition = null;
        button.textContent = '🎙 Dicter';
        return;
      }
      if (!Recognition) {
        const status = $('v75ArduinoStatus');
        if (status) status.textContent = 'La dictée vocale n’est pas prise en charge par ce navigateur. Tu peux écrire ta réponse.';
        return;
      }
      recognition = new Recognition();
      recognition.lang = 'fr-FR';
      recognition.continuous = false;
      recognition.interimResults = true;
      button.textContent = '■ Arrêter';
      const original = input.value;
      recognition.onresult = event => {
        const transcript = Array.from(event.results).map(result => result[0]?.transcript || '').join(' ');
        input.value = (original ? original + ' ' : '') + transcript;
        input.dispatchEvent(new Event('input', {bubbles:true}));
      };
      recognition.onerror = () => {
        const status = $('v75ArduinoStatus');
        if (status) status.textContent = 'La dictée a été interrompue. Vérifie l’autorisation du micro.';
      };
      recognition.onend = () => {
        recognition = null;
        button.textContent = '🎙 Dicter';
        input.focus();
      };
      try { recognition.start(); }
      catch (_) {
        recognition = null;
        button.textContent = '🎙 Dicter';
      }
    });
  }

  function addProjectSafety() {
    const head = document.querySelector('#v75ArduinoConversation .v75-conversation-head');
    if (!head || $('e94ProjectSafety')) return;
    const note = document.createElement('p');
    note.id = 'e94ProjectSafety';
    note.className = 'elunea-safety-note';
    note.textContent = 'Les propositions matérielles restent des plans jusqu’à validation. Les moteurs nécessitent un driver adapté, une alimentation protégée, un arrêt d’urgence matériel et des limites vérifiées. La caméra ne s’active qu’après ton autorisation.';
    head.insertAdjacentElement('afterend', note);
  }

  function buildSettings() {
    const host = document.querySelector('#screen-settings .settings-subnav');
    const grid = document.querySelector('#screen-settings .settings-grid');
    if (!host || !grid) return;

    const originals = Array.from(host.querySelectorAll('[data-settings-tab]'));
    const labels = {
      account:'Compte',
      ai:'IA',
      policy:'Fonctionnement',
      agents:'Équipe',
      data:'Données'
    };
    originals.forEach(button => { if (labels[button.dataset.settingsTab]) button.textContent = labels[button.dataset.settingsTab]; });

    const addTab = (name, label) => {
      if (host.querySelector('[data-settings-tab="' + name + '"]')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'settings-subnav-item';
      button.dataset.settingsTab = name;
      button.setAttribute('role','tab');
      button.setAttribute('aria-selected','false');
      button.textContent = label;
      host.append(button);
      button.addEventListener('click', () => activateSettings(name));
    };
    addTab('appearance','Apparence');
    addTab('session','Conversation');
    addTab('hardware','Matériel & caméra');

    const appearance = document.createElement('article');
    appearance.className = 'panel settings-panel';
    appearance.dataset.settingsPanel = 'appearance';
    appearance.hidden = true;
    appearance.innerHTML = [
      '<h3>Apparence de ta session</h3>',
      '<p>Ces préférences sont enregistrées sur cet appareil.</p>',
      '<div class="elunea-session-controls">',
      '<label class="elunea-setting-row"><span><b>Thème</b><small>Choisis un affichage sombre ou clair.</small></span><select id="e94Theme" class="select-control"><option value="dark">Sombre</option><option value="light">Clair</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Couleur d’accent</b><small>Change la couleur des éléments principaux.</small></span><select id="e94Accent" class="select-control"><option value="violet">Violet</option><option value="blue">Bleu</option><option value="mint">Menthe</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Taille du texte</b><small>Augmente la lisibilité des conversations.</small></span><select id="e94Text" class="select-control"><option value="normal">Normale</option><option value="large">Plus grande</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Animations</b><small>Réduis les mouvements si tu préfères une interface calme.</small></span><select id="e94Motion" class="select-control"><option value="normal">Animations normales</option><option value="reduce">Réduire les animations</option></select></label>',
      '</div>',
      '<p class="tiny-note" id="e94AppearanceStatus" role="status">Préférences enregistrées localement.</p>'
    ].join('');
    grid.append(appearance);

    const session = document.createElement('article');
    session.className = 'panel settings-panel';
    session.dataset.settingsPanel = 'session';
    session.hidden = true;
    session.innerHTML = [
      '<h3>Comportement du chat</h3>',
      '<p>Elunea choisit les IA gratuites automatiquement. Tu n’as pas à sélectionner les modèles.</p>',
      '<div class="elunea-session-controls">',
      '<label class="elunea-setting-row"><span><b>Longueur des réponses vocales</b><small>Réglage repris par l’assistant vocal lorsque disponible.</small></span><select id="e94VoiceLength" class="select-control"><option value="short">Courte</option><option value="normal">Équilibrée</option><option value="detailed">Détaillée</option></select></label>',
      '<label class="elunea-setting-row"><span><b>Lire les réponses à voix haute</b><small>Utilise la synthèse vocale disponible dans le navigateur ou l’application.</small></span><input id="e94VoiceReply" type="checkbox"></label>',
      '<label class="elunea-setting-row"><span><b>Son discret à l’envoi</b><small>Active ou coupe le signal de confirmation.</small></span><input id="e94SendSound" type="checkbox"></label>',
      '<label class="elunea-setting-row"><span><b>Analyse approfondie par défaut</b><small>Plus de perspectives et de vérifications ; les traitements restent soumis aux limites gratuites.</small></span><input id="e94DeepDefault" type="checkbox"></label>',
      '</div>',
      '<p class="tiny-note" id="e94SessionStatus" role="status">Les préférences de cette session sont enregistrées sur cet appareil.</p>'
    ].join('');
    grid.append(session);

    const hardware = document.createElement('article');
    hardware.className = 'panel settings-panel';
    hardware.dataset.settingsPanel = 'hardware';
    hardware.hidden = true;
    hardware.innerHTML = [
      '<h3>Matériel, caméra et autorisations</h3>',
      '<p>Tu peux demander à Elunea d’observer un projet avec la caméra ou de préparer une action sur une carte Arduino. Les autorisations du navigateur restent nécessaires.</p>',
      '<div class="elunea-safety-note"><b>Protection matérielle obligatoire</b><br>Elunea ne doit jamais envoyer une commande GPIO arbitraire. Une action physique doit correspondre à une commande explicitement validée, à des broches réellement annoncées par le firmware, à une limite de durée/vitesse et à un arrêt d’urgence indépendant. Pour équilibrer un bâton, la boucle PID doit tourner localement sur la carte, pas dans le navigateur ou une IA distante.</div>',
      '<div class="button-row" style="margin-top:14px"><button class="btn primary" type="button" id="e94OpenProjects">Ouvrir l’atelier de projets</button><button class="btn secondary" type="button" id="e94OpenCamera">Ouvrir les options caméra</button></div>',
      '<p class="tiny-note">L’observation caméra est désactivée par défaut. Les images ne sont envoyées aux IA que lorsque tu demandes une analyse ou actives explicitement le suivi.</p>',
      '<p class="tiny-note">Les commandes préautorisées par scénario ne sont pas encore un système d’autorisation autonome complet : les commandes existantes restent confirmées et contrôlées par le firmware connecté.</p>'
    ].join('');
    const legacyHardware = $('v45HardwareDetails');
    if (legacyHardware) {
      const summary = legacyHardware.querySelector('summary');
      if (summary) summary.textContent = 'Options techniques : connexion, carte, diagnostic et commandes manuelles';
      hardware.append(legacyHardware);
    }
    grid.append(hardware);

    $('e94Theme').value = read(STORE.theme, 'light');
    $('e94Accent').value = read(STORE.accent, 'violet');
    $('e94Text').value = read(STORE.text, 'normal');
    $('e94Motion').value = read(STORE.motion, 'normal');
    $('e94VoiceLength').value = $('quickResponseLength')?.value || 'short';
    $('e94VoiceReply').checked = read(STORE.voiceReply, $('quickVoiceReplyDefault')?.checked ? 'true' : 'false') === 'true';
    $('e94SendSound').checked = read(STORE.sendSound, $('quickSendSound')?.checked ? 'true' : 'false') === 'true';
    $('e94DeepDefault').checked = read(STORE.deep, $('chatDeepAnalysis')?.checked ? 'true' : 'false') === 'true';

    $('e94Theme').addEventListener('change', event => { write(STORE.theme,event.target.value);applyPreferences(); });
    $('e94Accent').addEventListener('change', event => { write(STORE.accent,event.target.value);applyPreferences(); });
    $('e94Text').addEventListener('change', event => { write(STORE.text,event.target.value);applyPreferences(); });
    $('e94Motion').addEventListener('change', event => { write(STORE.motion,event.target.value);applyPreferences(); });
    $('e94VoiceLength').addEventListener('change', event => {
      write('elunea_v94_voice_length', event.target.value);
      if ($('quickResponseLength')) { $('quickResponseLength').value = event.target.value; $('quickResponseLength').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94VoiceReply').addEventListener('change', event => {
      write(STORE.voiceReply,event.target.checked);
      if ($('quickVoiceReplyDefault')) { $('quickVoiceReplyDefault').checked = event.target.checked; $('quickVoiceReplyDefault').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94SendSound').addEventListener('change', event => {
      write(STORE.sendSound,event.target.checked);
      if ($('quickSendSound')) { $('quickSendSound').checked = event.target.checked; $('quickSendSound').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94DeepDefault').addEventListener('change', event => {
      write(STORE.deep,event.target.checked);
      if ($('chatDeepAnalysis')) { $('chatDeepAnalysis').checked = event.target.checked; $('chatDeepAnalysis').dispatchEvent(new Event('change',{bubbles:true})); }
    });
    $('e94OpenProjects')?.addEventListener('click', () => go('devices'));
    $('e94OpenCamera')?.addEventListener('click', () => {
      go('devices');
      $('e94CameraDisclosure')?.setAttribute('open','');
      $('e94CameraDisclosure')?.scrollIntoView({behavior:'smooth',block:'center'});
    });
  }

  function activateSettings(name) {
    document.querySelectorAll('#screen-settings [data-settings-tab]').forEach(button => {
      const active = button.dataset.settingsTab === name;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('#screen-settings [data-settings-panel]').forEach(panel => {
      panel.hidden = panel.dataset.settingsPanel !== name;
    });
  }

  function addSplash() {
    try {
      if (sessionStorage.getItem('elunea_v94_splash_seen') === '1') return;
      sessionStorage.setItem('elunea_v94_splash_seen','1');
    } catch (_) {}
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const splash = document.createElement('div');
    splash.className = 'elunea-v94-splash';
    splash.setAttribute('role','status');
    splash.setAttribute('aria-label','Elunea démarre');
    splash.innerHTML = '<div class="elunea-v94-splash-mark"><span></span><img src="./elunea-icon-192.png" alt=""></div><strong>ELUNEA</strong><small>À ton écoute.</small>';
    document.body.append(splash);
    window.setTimeout(() => {
      splash.classList.add('is-leaving');
      window.setTimeout(() => splash.remove(), 520);
    }, 1120);
  }

  function simplifySettingsDefaults() {
    const provider = $('settingsDefaultProvider');
    if (provider) provider.value = 'auto';
    const mode = $('settingsDefaultChatMode');
    if (mode) mode.value = 'analysis';
    document.querySelectorAll('#settings-panel [data-settings-tab]').forEach(() => {});
    const ai = document.querySelector('[data-settings-panel="ai"]');
    if (ai) {
      const legacyControls = ['settingsDefaultProvider','settingsDefaultChatMode','quickResponseLength','quickVoiceReplyDefault','quickSendSound'];
      legacyControls.forEach(id => {
        const label = $(id)?.closest('label');
        if (label) label.hidden = true;
      });
    }
  }

  function init() {
    applyPreferences();
    buildNavigation();
    buildChat();
    wrapProjectCamera();
    addProjectVoice();
    addProjectSafety();
    buildSettings();
    simplifySettingsDefaults();
    const observer = new MutationObserver(syncNavigation);
    const title = $('pageTitle');
    if (title) observer.observe(title,{childList:true,subtree:true,characterData:true});
    window.addEventListener('pagehide',() => observer.disconnect(),{once:true});
    go('chat');
    syncNavigation();
    addSplash();
  }

  once(init);
  window.EluneaV94 = Object.freeze({version:'v94-three-space-redesign',activateSettings});
})();
