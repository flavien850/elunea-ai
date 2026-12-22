/* Elunea V23 — private Parler lifecycle and Cartesia readiness. */
(() => {
  'use strict';
  let cartesiaReady=false;
  const $=id=>document.getElementById(id);
  function setVoiceMode(mode){
    const select=$('quickVoiceType');
    const status=$('quickVoiceStatus');
    const naturalOption=select?.querySelector('option[value="cartesia"]');
    if(naturalOption)naturalOption.disabled=!cartesiaReady;
    if(!cartesiaReady&&select?.value==='cartesia')select.value='browser';
    let savedVoice='';try{savedVoice=localStorage.getItem('elunea.quick.voice-type')||'';}catch{}
    if(cartesiaReady&&select&&!savedVoice)select.value='cartesia';
    if(status){
      status.textContent=cartesiaReady
        ? 'Cartesia Sonic 3.6 disponible · environ 27 minutes par mois avec le forfait gratuit. Si le quota gratuit est atteint, la voix du téléphone prend le relais.'
        : 'Voix du téléphone active. Pour activer Cartesia Free : CARTESIA_API_KEY, CARTESIA_ALLOWED_USER_ID et CARTESIA_FREE_TIER_CONFIRMED=true dans Supabase.';
    }
    window.eluneaCartesiaTtsReady=cartesiaReady;
    if(select&&mode&&select.value!==mode&&!(mode==='cartesia'&&!cartesiaReady))select.value=mode;
  }
  window.eluneaSetVoiceMode=setVoiceMode;
  function installGateway(){
    if(typeof window.gateway!=='function'||window.gateway.__v23)return false;
    const base=window.gateway;
    const wrapped=async payload=>{
      const result=await base(payload);
      if(payload?.action==='providers'){
        cartesiaReady=result?.cartesiaTts?.ready===true&&result?.cartesiaTts?.freeTierConfirmed===true;
        setVoiceMode();
      }
      return result;
    };
    wrapped.__v23=true;window.gateway=wrapped;return true;
  }
  function init(){
    installGateway();
    const select=$('quickVoiceType');
    if(select){
      select.addEventListener('change',()=>{
        if(select.value==='cartesia'&&!cartesiaReady){select.value='browser';return;}
        try{localStorage.setItem('elunea.quick.voice-type',select.value);}catch{}
        setVoiceMode(select.value);
      });
    }
    setVoiceMode();
    let attempts=0;
    const timer=setInterval(()=>{
      attempts++;
      if(installGateway()||attempts>30)clearInterval(timer);
    },100);
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible')setVoiceMode();
    });
    window.addEventListener('pagehide',()=>{
      cartesiaReady=false;window.eluneaCartesiaTtsReady=false;
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();