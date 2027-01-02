/* Elunea V98 — local music player and phone media-session bridge for GEKO WATCH 2 PRO. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const state = { tracks: [], urls: [], index: -1, lastCommand: 'Aucune commande multimédia reçue pour le moment.' };
  let mounted = false;
  let mediaSession = null;

  function setStatus(message, kind='info') {
    const node=$('v98MusicStatus');
    if(!node)return;
    node.textContent=message;
    node.dataset.kind=kind;
  }

  function currentTrack() {
    return state.index>=0 ? state.tracks[state.index] || null : null;
  }

  function formatTime(value) {
    if(!Number.isFinite(value)||value<0)return '0:00';
    const seconds=Math.floor(value);
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  }

  function renderQueue() {
    const list=$('v98MusicQueue');
    if(!list)return;
    list.replaceChildren();
    state.tracks.forEach((track,index)=>{
      const item=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.className='v98-track'+(index===state.index?' active':'');
      button.setAttribute('aria-current',index===state.index?'true':'false');
      const number=document.createElement('span');
      number.className='v98-track-number';
      number.textContent=String(index+1).padStart(2,'0');
      const name=document.createElement('span');
      name.className='v98-track-name';
      name.textContent=track.name;
      const duration=document.createElement('span');
      duration.className='v98-track-duration';
      duration.textContent=track.duration||'Audio local';
      button.append(number,name,duration);
      button.addEventListener('click',()=>loadTrack(index,true));
      item.append(button);
      list.append(item);
    });
    const count=$('v98QueueCount');
    if(count)count.textContent=state.tracks.length+' titre'+(state.tracks.length>1?'s':'');
    const empty=$('v98QueueEmpty');
    if(empty)empty.hidden=state.tracks.length>0;
    const clear=$('v98Clear');if(clear)clear.disabled=state.tracks.length===0;
    ['v98Prev','v98Next','v98Play','v98Stop'].forEach(id=>{const el=$(id);if(el)el.disabled=state.tracks.length===0;});
  }

  function updateMetadata() {
    const track=currentTrack();
    if(!mediaSession)return;
    try {
      if(track&&'MediaMetadata' in window) {
        mediaSession.metadata=new MediaMetadata({
          title:track.name,
          artist:'Bibliothèque locale · ELUNEA',
          album:'Lecture sur cet appareil'
        });
      } else {
        mediaSession.metadata=null;
      }
    } catch(_) {}
  }

  function updatePlaybackState() {
    const playing=!!$('v98Audio')&&!$('v98Audio').paused;
    const play=$('v98Play');
    if(play) {
      play.textContent=playing?'Ⅱ Pause':'▶ Lire';
      play.setAttribute('aria-label',playing?'Mettre en pause':'Lire la musique');
    }
    if(mediaSession) {
      try { mediaSession.playbackState=playing?'playing':(currentTrack()?'paused':'none'); } catch(_) {}
    }
  }

  function updateProgress() {
    const audio=$('v98Audio');
    if(!audio)return;
    const seek=$('v98Seek');
    const duration=Number.isFinite(audio.duration)?audio.duration:0;
    if(seek) {
      seek.max=String(Math.max(duration,1));
      if(document.activeElement!==seek)seek.value=String(Math.min(audio.currentTime,duration||0));
      seek.disabled=!duration;
    }
    const time=$('v98Time');
    if(time)time.textContent=formatTime(audio.currentTime)+' / '+formatTime(duration);
    if(mediaSession&&duration>0&&typeof mediaSession.setPositionState==='function') {
      try { mediaSession.setPositionState({duration,playbackRate:audio.playbackRate,position:Math.min(audio.currentTime,duration)}); } catch(_) {}
    }
  }

  function markCommand(label) {
    state.lastCommand=label;
    const node=$('v98WatchCommand');
    if(node)node.textContent=label;
    setStatus('Commande multimédia reçue : '+label+'.','success');
  }

  function loadTrack(index, autoplay=false) {
    const audio=$('v98Audio');
    if(!audio||!state.tracks.length)return;
    state.index=(index+state.tracks.length)%state.tracks.length;
    const track=currentTrack();
    audio.pause();
    audio.src=track.url;
    audio.load();
    const title=$('v98TrackTitle'),subtitle=$('v98TrackSubtitle');
    if(title)title.textContent=track.name;
    if(subtitle)subtitle.textContent='Fichier local · conservé dans ce navigateur';
    updateMetadata();
    renderQueue();
    updatePlaybackState();
    updateProgress();
    setStatus('Titre prêt. Appuie sur Lire pour démarrer la musique.','info');
    if(autoplay)play();
  }

  async function play() {
    const audio=$('v98Audio');
    if(!audio)return;
    if(!currentTrack()&&state.tracks.length)loadTrack(0,false);
    if(!currentTrack()) {
      setStatus('Ajoute un fichier audio avant de démarrer la lecture.','warning');
      return;
    }
    try {
      await audio.play();
      updatePlaybackState();
      setStatus('Lecture en cours sur le téléphone. Les commandes multimédias du système sont publiées.','success');
    } catch(error) {
      setStatus('Lecture impossible : '+String(error?.message||error)+' · Vérifie le format du fichier et réessaie avec le bouton Lire.','error');
    }
  }

  function pause() {
    const audio=$('v98Audio');
    if(audio)audio.pause();
    updatePlaybackState();
    setStatus('Lecture en pause.','info');
  }

  function next(autoplay=true) {
    if(!state.tracks.length)return;
    markCommand('Piste suivante');
    loadTrack(state.index+1,autoplay);
  }

  function previous(autoplay=true) {
    const audio=$('v98Audio');
    if(!state.tracks.length)return;
    markCommand('Piste précédente');
    if(audio&&audio.currentTime>3) {
      audio.currentTime=0;
      if(autoplay)play();
      return;
    }
    loadTrack(state.index<=0?state.tracks.length-1:state.index-1,autoplay);
  }

  function registerMediaSession() {
    if(!('mediaSession' in navigator)) {
      setStatus('Ce navigateur ne propose pas les commandes multimédias système. La lecture locale reste disponible, mais le pilotage par la montre ne peut pas être garanti ici.','warning');
      return;
    }
    mediaSession=navigator.mediaSession;
    const handlers={
      play:()=>{markCommand('Lecture');play();},
      pause:()=>{markCommand('Pause');pause();},
      nexttrack:()=>next(true),
      previoustrack:()=>previous(true),
      seekto:event=>{const audio=$('v98Audio');if(audio&&Number.isFinite(event.seekTime))audio.currentTime=Math.max(0,event.seekTime);updateProgress();markCommand('Déplacement dans la piste');},
      seekbackward:event=>{const audio=$('v98Audio');if(audio)audio.currentTime=Math.max(0,audio.currentTime-(event.seekOffset||10));updateProgress();markCommand('Retour arrière');},
      seekforward:event=>{const audio=$('v98Audio');if(audio&&Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+(event.seekOffset||10));updateProgress();markCommand('Avance rapide');}
    };
    Object.entries(handlers).forEach(([name,handler])=>{
      try { mediaSession.setActionHandler(name,handler); } catch(_) {}
    });
    updateMetadata();
    updatePlaybackState();
    const support=$('v98MediaSupport');
    if(support)support.textContent='Commandes multimédias du téléphone disponibles dans ce navigateur. La réception des boutons de la GEKO WATCH 2 PRO dépend de l’association GloryFIT et du système du téléphone.';
  }

  function addFiles(fileList) {
    const files=[...(fileList||[])].filter(file=>file&&(/^audio\//i.test(file.type)||/\.(mp3|m4a|aac|ogg|oga|wav|flac|opus|aiff?)$/i.test(file.name)));
    if(!files.length) {
      setStatus('Aucun fichier audio reconnu. Choisis un MP3, M4A, AAC, OGG, WAV, FLAC ou OPUS.','warning');
      return;
    }
    files.forEach(file=>{
      const url=URL.createObjectURL(file);
      state.urls.push(url);
      const track={name:file.name.replace(/\.[^.]+$/,'')||file.name,url,duration:'Audio local'};
      state.tracks.push(track);
    });
    if(state.index<0)loadTrack(0,false);
    else renderQueue();
    setStatus(files.length+' titre(s) ajouté(s). Les fichiers restent sur cet appareil et ne sont pas envoyés à Elunea.','success');
  }

  function cleanup() {
    const audio=$('v98Audio');
    if(audio)audio.pause();
    state.urls.forEach(url=>{try{URL.revokeObjectURL(url);}catch(_){}});
    state.urls=[];
    if(mediaSession) {
      ['play','pause','nexttrack','previoustrack','seekto','seekbackward','seekforward'].forEach(name=>{
        try {mediaSession.setActionHandler(name,null);}catch(_){}
      });
    }
  }

  function mount() {
    if(mounted)return;
    const host=$('v97WorkspacePanels');
    if(!host)return;
    if($('screen-music')){mounted=true;return;}
    const panel=document.createElement('section');
    panel.id='screen-music';
    panel.className='v97-work-panel v98-music-panel';
    panel.hidden=true;
    panel.innerHTML=[
      '<div class="screen-intro"><span class="eyebrow">LECTURE LOCALE · CONTRÔLES MULTIMÉDIAS</span><h1>Musique & montre</h1><p>Écoute tes fichiers sur ton téléphone et transmets les commandes lecture, pause et piste suivante aux contrôles multimédias du système.</p></div>',
      '<div class="v98-first-test"><span>PREMIER TEST</span><p>Commence par vérifier qu’Elunea te répond dans Discuter, puis reviens ici pour préparer la montre et la musique.</p><button type="button" class="btn secondary" id="v98OpenChat">① Tester une réponse dans Discuter</button></div>',
      '<div class="v98-music-layout">
      '<section class="panel v98-player-panel" aria-label="Lecteur de musique ELUNEA">',
      '<div class="v98-now-playing"><div class="v98-record" aria-hidden="true">♫</div><div class="v98-now-copy"><span class="eyebrow">EN COURS DE LECTURE</span><h2 id="v98TrackTitle">Aucun titre sélectionné</h2><p id="v98TrackSubtitle">Ajoute des fichiers audio depuis cet appareil.</p></div></div>',
      '<div class="v98-controls"><button type="button" class="btn secondary" id="v98Prev" disabled aria-label="Piste précédente">|◀</button><button type="button" class="btn primary" id="v98Play" disabled>▶ Lire</button><button type="button" class="btn secondary" id="v98Next" disabled aria-label="Piste suivante">▶|</button><button type="button" class="btn secondary" id="v98Stop" disabled>■ Arrêter</button></div>',
      '<div class="v98-progress"><input id="v98Seek" type="range" min="0" max="1" value="0" step="0.1" disabled aria-label="Position dans le titre"><span id="v98Time">0:00 / 0:00</span></div>',
      '<div class="v98-add-files"><label for="v98Files" class="btn secondary">＋ Ajouter des morceaux</label><input id="v98Files" type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.flac,.opus" multiple><span id="v98QueueCount">0 titre</span></div>',
      '<div class="v98-queue-heading"><h3>File de lecture</h3><button type="button" id="v98Clear" class="v98-text-button" disabled>Vider</button></div>',
      '<p id="v98QueueEmpty" class="v98-empty-queue">Aucun fichier ajouté pour le moment.</p><ol id="v98MusicQueue" class="v98-music-queue"></ol>',
      '<audio id="v98Audio" preload="metadata"></audio>',
      '<p id="v98MusicStatus" class="v98-status" data-kind="info" role="status" aria-live="polite">Prêt. Ajoute un fichier audio local pour commencer.</p>',
      '</section>',
      '<aside class="panel v98-watch-panel">',
      '<span class="eyebrow">MONTRE DÉTECTÉE PAR LE PARCOURS</span><h2>CGV GEKO WATCH 2 PRO</h2><p>Cette montre se connecte au téléphone avec l’application GloryFIT. Sa fonction musique pilote le lecteur du smartphone : elle ne remplace pas le téléphone comme source audio.</p>',
      '<div class="v98-watch-status"><span class="v98-status-dot"></span><span id="v98WatchCommand">Aucune commande de la montre reçue pour le moment.</span></div>',
      '<h3>Préparer la connexion Bluetooth</h3><ol class="v98-setup-steps">',
      '<li><b>Teste d’abord une réponse</b> : ouvre Discuter et envoie « Réponds uniquement : ELUNEA fonctionne. » Vérifie que la réponse apparaît.</li>',
      '<li><b>Autorise le Bluetooth</b> dans les réglages du téléphone. Un site web ne peut pas allumer la radio Bluetooth à ta place.</li>',
      '<li><b>Ouvre GloryFIT</b> et associe la GEKO WATCH 2 PRO depuis « Ajouter un appareil ». Autorise les demandes Bluetooth et les permissions proposées par le téléphone.</li>',
      '<li><b>Ouvre la fonction Musique</b> sur la montre et démarre d’abord un titre dans le lecteur ELUNEA ci-contre.</li>',
      '<li><b>Teste les boutons</b> Lecture/Pause et Piste suivante sur la montre. Le statut ci-dessus se mettra à jour si le navigateur reçoit la commande multimédia.</li>',
      '</ol>',
      '<p id="v98MediaSupport" class="v98-support-note">Vérification des commandes multimédias du navigateur…</p>',
      '<p class="tiny-note">Le site ne tente pas de prendre la connexion BLE propriétaire utilisée par GloryFIT. Cela évite de perturber l’association de la montre. La confirmation finale nécessite un essai sur ton téléphone et ta montre.</p>',
      '</aside></div>'
    ].join('');
    host.append(panel);
    mounted=true;

    $('v98OpenChat')?.addEventListener('click',()=>window.showView?.('chat'));
    $('v98Files')?.addEventListener('change',event=>{
      addFiles(event.target.files);
      event.target.value='';
    });
    $('v98Play')?.addEventListener('click',()=>currentTrack()&&!$('v98Audio').paused?pause():play());
    $('v98Prev')?.addEventListener('click',()=>previous(true));
    $('v98Next')?.addEventListener('click',()=>next(true));
    $('v98Stop')?.addEventListener('click',()=>{
      const audio=$('v98Audio');if(audio){audio.pause();audio.currentTime=0;}
      updatePlaybackState();updateProgress();setStatus('Lecture arrêtée.','info');
    });
    $('v98Clear')?.addEventListener('click',()=>{
      const audio=$('v98Audio');if(audio){audio.pause();audio.removeAttribute('src');audio.load();}
      state.urls.forEach(url=>{try{URL.revokeObjectURL(url);}catch(_){}});
      state.urls=[];state.tracks=[];state.index=-1;
      $('v98TrackTitle').textContent='Aucun titre sélectionné';
      $('v98TrackSubtitle').textContent='Ajoute des fichiers audio depuis cet appareil.';
      updateMetadata();renderQueue();updatePlaybackState();updateProgress();setStatus('File de lecture vidée.','info');
    });
    $('v98Seek')?.addEventListener('input',event=>{
      const audio=$('v98Audio');if(audio&&Number.isFinite(audio.duration))audio.currentTime=Number(event.target.value)||0;
    });
    const audio=$('v98Audio');
    audio?.addEventListener('loadedmetadata',()=>{
      const track=currentTrack();if(track)track.duration=formatTime(audio.duration);
      renderQueue();updateProgress();
    });
    audio?.addEventListener('timeupdate',updateProgress);
    audio?.addEventListener('play',updatePlaybackState);
    audio?.addEventListener('pause',updatePlaybackState);
    audio?.addEventListener('ended',()=>next(true));
    audio?.addEventListener('error',()=>{
      if(audio.error)setStatus('Le navigateur ne peut pas lire ce fichier audio. Essaie un format MP3, M4A ou WAV.','error');
    });
    $('v98Clear').disabled=true;
    registerMediaSession();
    renderQueue();
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
  window.EluneaV98Music=Object.freeze({
    version:'98.0',
    addFiles,
    play,
    pause,
    next,
    previous,
    getState:()=>({trackCount:state.tracks.length,index:state.index,lastCommand:state.lastCommand,mediaSessionSupported:!!mediaSession})
  });
  window.addEventListener('pagehide',cleanup,{once:true});
})();