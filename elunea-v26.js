(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const state = { runway:false, meshy:false, elevenlabs:false, falai:false, replicate:false, falModels:{}, replicateModels:{}, busy:false, audioUrl:'' };
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const gateway = async payload => {
    if(typeof window.gateway!=='function') throw new Error('La passerelle Elunea ne répond pas. Recharge la page et reconnecte-toi.');
    return window.gateway(payload);
  };
  function statusTag(id,ready,label){
    const node=$(id);if(!node)return;
    node.textContent=ready?'Prêt · '+label:'À configurer';
    node.className='state-tag '+(ready?'active':'pending');
  }
  function providerReady(provider,kind){
    if(provider==='runway')return state.runway&&kind!=='audio';
    if(provider==='meshy')return state.meshy&&kind==='mesh';
    if(provider==='falai')return state.falai&&Boolean(state.falModels[kind]);
    if(provider==='replicate')return state.replicate&&Boolean(state.replicateModels[kind]);
    return false;
  }
  function updateControls(){
    const kind=$('mediaKind')?.value||'image';
    const selector=$('mediaProvider');
    if($('mediaRatioWrap'))$('mediaRatioWrap').hidden=kind!=='video';
    if($('mediaDurationWrap'))$('mediaDurationWrap').hidden=kind!=='video';
    if(selector){
      for(const option of selector.options)option.disabled=!providerReady(option.value,kind);
      if(!providerReady(selector.value,kind)){
        const available=[...selector.options].find(option=>!option.disabled);
        if(available)selector.value=available.value;
      }
    }
    const ready=providerReady(selector?.value||'runway',kind);
    if($('mediaGenerate'))$('mediaGenerate').disabled=!ready||state.busy;
    const anyReady=state.runway||state.meshy||state.falai||state.replicate;
    if($('mediaGatewayStatus')){
      $('mediaGatewayStatus').textContent=anyReady?'Connecteurs vérifiés pour le compte':'À configurer';
      $('mediaGatewayStatus').className='state-tag '+(anyReady?'active':'pending');
    }
    if($('elevenTtsGenerate'))$('elevenTtsGenerate').disabled=!state.elevenlabs||state.busy;
    if($('elevenSttRun'))$('elevenSttRun').disabled=!state.elevenlabs||state.busy||!$('elevenSttFile')?.files?.length;
  }
  async function refreshStatus(){
    try{
      const data=await gateway({action:'providers'});
      state.runway=data.runwayMedia?.ready===true;
      state.meshy=data.meshy3d?.ready===true;
      state.elevenlabs=data.elevenlabsVoice?.ready===true;
      state.falai=data.falMedia?.ready===true;
      state.replicate=data.replicateMedia?.ready===true;
      state.falModels=data.falMedia?.models||{};
      state.replicateModels=data.replicateMedia?.models||{};
      statusTag('mediaImageStatus',providerReady('runway','image')||providerReady('falai','image')||providerReady('replicate','image'),'Runway / fal.ai / Replicate');
      statusTag('mediaVideoStatus',providerReady('runway','video')||providerReady('falai','video')||providerReady('replicate','video'),'Runway / fal.ai / Replicate');
      statusTag('mediaMeshStatus',providerReady('runway','mesh')||providerReady('meshy','mesh')||providerReady('falai','mesh')||providerReady('replicate','mesh'),'Runway / Meshy / fal.ai / Replicate');
      if($('elevenTtsStatus'))$('elevenTtsStatus').textContent=state.elevenlabs?'ElevenLabs prêt · '+(data.elevenlabsVoice?.ttsModel||'modèle configuré')+' · coût selon le compte':'Ajoute les secrets ElevenLabs et l’UUID propriétaire dans Supabase.';
      if($('elevenSttStatus'))$('elevenSttStatus').textContent=state.elevenlabs?'Scribe prêt · fichier audio/vidéo ≤ 5 Mo':'Transcription non configurée.';
      if($('mediaGenerationProgress'))$('mediaGenerationProgress').textContent=state.runway||state.meshy||state.falai||state.replicate?'Choisis une capacité et un moteur disponible. Le tarif dépend du modèle choisi et du compte fournisseur.':'Aucun moteur de création n’est activé pour ce compte. Configure Runway, Meshy, fal.ai ou Replicate dans les secrets Supabase.';
    }catch(error){
      if($('mediaGatewayStatus')){$('mediaGatewayStatus').textContent='Connexion requise';$('mediaGatewayStatus').className='state-tag pending';}
      if($('mediaGenerationProgress'))$('mediaGenerationProgress').textContent=error?.message||'Connecte-toi pour vérifier les moteurs multimédias.';
    }
    updateControls();
  }
  function setBusy(busy){
    state.busy=busy;
    if($('mediaGenerate'))$('mediaGenerate').textContent=busy?'Génération en cours…':'Générer';
    if($('elevenTtsGenerate'))$('elevenTtsGenerate').textContent=busy?'Traitement…':'Générer la voix';
    if($('elevenSttRun'))$('elevenSttRun').textContent=busy?'Transcription…':'Transcrire le fichier';
    updateControls();
  }
  function showResult(kind,url,provider,model,taskId){
    const root=$('mediaGenerationResult');
    $('mediaImageResult').hidden=true;$('mediaVideoResult').hidden=true;$('mediaAudioResult').hidden=true;$('mediaMeshResult').hidden=true;
    const image=$('mediaImageResult'),video=$('mediaVideoResult'),audio=$('mediaAudioResult'),mesh=$('mediaMeshResult');
    if(kind==='image'){image.src=url;image.hidden=false;}
    else if(kind==='video'){video.src=url;video.hidden=false;video.load();}
    else if(kind==='audio'){audio.src=url;audio.hidden=false;audio.load();}
    else {mesh.src=url;mesh.hidden=false;}
    $('mediaDownload').href=url;
    $('mediaDownload').download=kind==='image'?'elunea-image':kind==='video'?'elunea-video':kind==='audio'?'elunea-audio':'elunea-modele-3d.glb';
    $('mediaResultNote').textContent=provider+' · '+model+' · tâche '+taskId+'. Le lien distant peut expirer ; télécharge le résultat pour le conserver. Le format audio dépend du modèle.';
    root.hidden=false;
  }
  async function generateMedia(){
    if(state.busy)return;
    const kind=$('mediaKind').value,provider=$('mediaProvider').value,prompt=$('mediaPrompt').value.trim();
    if(prompt.length<8){$('mediaGenerationProgress').textContent='Décris ton résultat en au moins huit caractères.';return;}
    if(!providerReady(provider,kind)){$('mediaGenerationProgress').textContent='Ce moteur ne propose pas de modèle configuré pour cette capacité. Vérifie les secrets Supabase.';return;}
    const providerLabels={runway:'Runway Dev',meshy:'Meshy',falai:'fal.ai',replicate:'Replicate'};
    const providerLabel=providerLabels[provider]||provider;
    const prefix=provider==='meshy'?'meshy':provider==='runway'?'runway':provider==='falai'?'fal':'replicate';
    const createAction=prefix+'_create',taskAction=prefix+'_task';
    if(!window.confirm('Confirmer la génération '+kind+' avec '+providerLabel+' ? Cette tâche peut débiter des crédits ou le solde API du compte fournisseur. Le coût dépend du modèle sélectionné et de son fournisseur.'))return;
    setBusy(true);$('mediaGenerationResult').hidden=true;$('mediaGenerationProgress').textContent='Envoi de la demande à '+providerLabel+'…';
    try{
      const created=await gateway({action:createAction,kind,prompt,duration:Number($('mediaDuration')?.value||5),ratio:$('mediaRatio')?.value||'1280:720',confirmCost:true});
      const taskId=created.taskId;
      if(!taskId)throw new Error('Le fournisseur n’a pas retourné d’identifiant de tâche.');
      $('mediaGenerationProgress').textContent='Tâche '+taskId+' créée. Attente du rendu…';
      let result=null,done=false;
      for(let attempt=0;attempt<100;attempt++){
        await wait(3000);
        result=await gateway({action:taskAction,taskId,kind,model:created.model});
        const normalized=String(result.status||'').toLowerCase();
        $('mediaGenerationProgress').textContent=providerLabel+' · '+(result.status||'traitement')+' · vérification '+(attempt+1)+'/100';
        if(['succeeded','successful','success','completed'].includes(normalized)){done=true;break;}
        if(['failed','cancelled','canceled','aborted','error'].includes(normalized))throw new Error('La génération a échoué. Vérifie les détails et le solde dans le tableau de bord '+providerLabel+'.');
      }
      if(!done)throw new Error('La tâche existe toujours, mais le rendu n’est pas disponible dans cette session. Ne relance pas une nouvelle génération ; consulte le portail '+providerLabel+'.');
      if(!result?.outputUrl)throw new Error('Le fournisseur a terminé la tâche sans exposer de fichier de sortie exploitable.');
      showResult(kind,result.outputUrl,providerLabel,created.model||'modèle configuré',taskId);
      $('mediaGenerationProgress').textContent='Rendu terminé. Télécharge le fichier maintenant : les URL du fournisseur sont temporaires.';
      if(typeof toast==='function')toast('Création multimodale terminée.');
    }catch(error){
      $('mediaGenerationProgress').textContent='Création non terminée : '+(error?.message||'erreur inconnue');
      if(typeof toast==='function')toast(error?.message||'Erreur de génération.');
    }finally{setBusy(false);}
  }
  function base64ToBlob(base64,mime){
    const binary=atob(base64),chunks=[];
    for(let i=0;i<binary.length;i+=0x8000){
      const slice=binary.slice(i,i+0x8000),bytes=new Uint8Array(slice.length);
      for(let j=0;j<slice.length;j++)bytes[j]=slice.charCodeAt(j);
      chunks.push(bytes);
    }
    return new Blob(chunks,{type:mime});
  }
  async function generateSpeech(){
    if(state.busy)return;
    const text=$('elevenTtsText').value.trim();
    if(!text)return;
    if(!window.confirm('Confirmer la synthèse vocale ElevenLabs ? Cette opération peut consommer des caractères ou crédits payants selon le forfait.'))return;
    setBusy(true);$('elevenTtsStatus').textContent='Génération audio…';
    try{
      const result=await gateway({action:'elevenlabs_tts',text,confirmCost:true});
      const blob=base64ToBlob(result.audioBase64,result.contentType||'audio/mpeg');
      if(state.audioUrl)URL.revokeObjectURL(state.audioUrl);
      state.audioUrl=URL.createObjectURL(blob);
      $('elevenTtsAudio').src=state.audioUrl;$('elevenTtsAudio').hidden=false;
      $('elevenTtsDownload').href=state.audioUrl;$('elevenTtsDownload').download='elunea-voix.mp3';$('elevenTtsDownload').hidden=false;
      $('elevenTtsStatus').textContent='Audio prêt · '+result.characters+' caractères · '+result.model;
    }catch(error){$('elevenTtsStatus').textContent='Échec : '+(error?.message||'erreur inconnue');}
    finally{setBusy(false);}
  }
  function fileToDataUrl(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('Lecture du fichier impossible.'));reader.readAsDataURL(file);
    });
  }
  async function transcribe(){
    if(state.busy)return;
    const file=$('elevenSttFile')?.files?.[0];if(!file)return;
    if(file.size>5*1024*1024){$('elevenSttStatus').textContent='Fichier trop volumineux : limite 5 Mo.';return;}
    if(!window.confirm('Confirmer la transcription avec ElevenLabs Scribe ? Le fournisseur peut facturer la durée du fichier.'))return;
    setBusy(true);$('elevenSttStatus').textContent='Envoi et transcription…';
    try{
      const dataUrl=await fileToDataUrl(file);
      const result=await gateway({action:'elevenlabs_stt',audioBase64:dataUrl.split(',')[1],mimeType:file.type||'audio/mpeg',fileName:file.name,confirmCost:true});
      $('elevenSttText').value=result.text||'';
      $('elevenSttStatus').textContent='Transcription terminée · '+(result.languageCode||'langue détectée')+' · '+result.model;
    }catch(error){$('elevenSttStatus').textContent='Échec : '+(error?.message||'erreur inconnue');}
    finally{setBusy(false);}
  }
  function init(){
    $('mediaKind')?.addEventListener('change',updateControls);
    $('mediaProvider')?.addEventListener('change',updateControls);
    $('mediaGenerate')?.addEventListener('click',generateMedia);
    $('mediaReset')?.addEventListener('click',()=>{
      $('mediaPrompt').value='';$('mediaGenerationResult').hidden=true;$('mediaGenerationProgress').textContent='';
    });
    $('elevenTtsGenerate')?.addEventListener('click',generateSpeech);
    $('elevenSttRun')?.addEventListener('click',transcribe);
    $('elevenSttFile')?.addEventListener('change',updateControls);
    refreshStatus();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.addEventListener('pagehide',()=>{if(state.audioUrl)URL.revokeObjectURL(state.audioUrl);});
  window.EluneaV26={refreshStatus,updateControls};
})();