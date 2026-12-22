/* Elunea V24 — French natural voice selection and private-session controls. */
(() => {
  'use strict';
  let cartesiaReady=false;
  const $=id=>document.getElementById(id);
  const preferenceKey='elunea.quick.voice-character';
  function savedCharacter(){
    try{return localStorage.getItem(preferenceKey)||'ines';}catch{return 'ines';}
  }
  function updateVoiceUI(){
    const select=$('quickVoiceType');
    const option=select?.querySelector('option[value="cartesia"]');
    const choices=$('cartesiaVoiceChoices');
    const character=$('quickVoiceCharacter');
    const status=$('quickVoiceStatus');
    if(option)option.disabled=!cartesiaReady;
    if(!cartesiaReady&&select?.value==='cartesia')select.value='browser';
    if(character&&character.value!==savedCharacter())character.value=savedCharacter();
    if(choices)choices.hidden=!cartesiaReady||select?.value!=='cartesia';
    if(status){
      status.textContent=cartesiaReady
        ? 'Cartesia Sonic 3.6 · voix françaises naturelles. Forfait Free : 20 000 crédits/mois (environ 27 minutes de voix). Usage commercial non inclus. Si le quota est atteint, Elunea repasse à la voix du téléphone.'
        : 'Voix du téléphone active. Pour activer la voix naturelle : CARTESIA_API_KEY, CARTESIA_ALLOWED_USER_ID et CARTESIA_FREE_TIER_CONFIRMED=true dans les secrets Supabase.';
    }
    window.eluneaCartesiaTtsReady=cartesiaReady;
  }
  function installGateway(){
    if(typeof window.gateway!=='function'||window.gateway.__v24)return false;
    const base=window.gateway;
    const wrapped=async payload=>{
      const result=await base(payload);
      if(payload?.action==='providers'){
        cartesiaReady=result?.cartesiaTts?.ready===true&&result?.cartesiaTts?.freeTierConfirmed===true;
        updateVoiceUI();
      }
      return result;
    };
    wrapped.__v24=true;
    window.gateway=wrapped;
    return true;
  }
  function init(){
    installGateway();
    const select=$('quickVoiceType');
    const character=$('quickVoiceCharacter');
    if(character){
      character.value=savedCharacter();
      character.addEventListener('change',()=>{
        const value=['ines','etienne'].includes(character.value)?character.value:'ines';
        character.value=value;
        try{localStorage.setItem(preferenceKey,value);}catch{}
      });
    }
    if(select)select.addEventListener('change',()=>{
      if(select.value==='cartesia'&&!cartesiaReady){select.value='browser';updateVoiceUI();return;}
      updateVoiceUI();
    });
    updateVoiceUI();
    let attempts=0;
    const timer=setInterval(()=>{
      attempts++;
      if(installGateway()||attempts>40)clearInterval(timer);
    },100);
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible')updateVoiceUI();
    });
    window.addEventListener('pagehide',()=>{
      cartesiaReady=false;
      window.eluneaCartesiaTtsReady=false;
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.eluneaV24={updateVoiceUI};
})();