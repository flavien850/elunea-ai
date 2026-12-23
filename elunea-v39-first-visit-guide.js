/* Elunea V39 — first-visit guide for the primary Parler journey. */
(() => {
  'use strict';
  const KEY = 'elunea_v39_start_guide_collapsed';
  const $ = id => document.getElementById(id);

  const steps = [
    {id:'account',title:'1. Connecter mon compte',description:'La connexion Elunea est nécessaire pour envoyer des demandes aux IA et retrouver les projets synchronisés.'},
    {id:'providers',title:'2. Vérifier les IA gratuites',description:'Ouvre le Centre des IA : seuls les fournisseurs réellement configurés sont utilisables. Les quotas gratuits peuvent varier.'},
    {id:'write',title:'3. Poser ma première question',description:'Tu peux écrire au lieu de parler. Le bouton vocal reste facultatif.'},
    {id:'arduino',title:'4. Créer un projet Arduino',description:'Choisis un exemple, une carte et les broches ; télécharge ensuite un sketch .ino.'}
  ];

  function addStyles() {
    if ($('v39StartStyles')) return;
    const style=document.createElement('style');
    style.id='v39StartStyles';
    style.textContent=[
      '.v39-start{max-width:1040px;margin:12px auto 16px;padding:clamp(14px,2.2vw,20px);border:1px solid var(--line,#30394d);border-radius:16px;background:var(--panel,rgba(100,120,160,.06))}',
      '.v39-start summary{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none}',
      '.v39-start summary::-webkit-details-marker{display:none}',
      '.v39-start-title{min-width:0}.v39-start-title small{display:block;color:var(--muted,#aab4c8);font-size:.72rem;letter-spacing:.08em;font-weight:750}',
      '.v39-start-title b{display:block;font-size:clamp(1.05rem,2vw,1.3rem);margin-top:4px}',
      '.v39-start-chevron{flex:0 0 auto;color:var(--muted,#aab4c8);font-size:1.15rem}',
      '.v39-start-content{padding-top:12px}',
      '.v39-start-lead{margin:0 0 12px;color:var(--muted,#aab4c8);font-size:.88rem;line-height:1.5}',
      '.v39-start-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}',
      '.v39-start-step{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-width:0;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;background:var(--panel-soft,rgba(100,120,160,.06))}',
      '.v39-start-step b{font-size:.9rem}.v39-start-step p{flex:1;margin:0;color:var(--muted,#aab4c8);font-size:.8rem;line-height:1.45}',
      '.v39-start-step button{width:100%;min-height:40px;white-space:normal}',
      '.v39-start-state{display:block;font-size:.74rem;color:var(--muted,#aab4c8);line-height:1.4}',
      '.v39-start-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}',
      '.v39-start-foot small{color:var(--muted,#aab4c8);font-size:.76rem;line-height:1.4}',
      '.v39-start-foot button{font-size:.78rem}',
      '@media(max-width:620px){.v39-start{margin:8px 0 14px;padding:13px}.v39-start-grid{grid-template-columns:1fr}.v39-start-step{padding:11px}}'
    ].join('');
    document.head.append(style);
  }

  function signedIn() {
    return $('authDot')?.classList.contains('ok') === true;
  }

  function updateState(root) {
    const account=$('v39AccountState');
    if(account) account.textContent=signedIn()?'Compte connecté':'Connexion nécessaire pour utiliser les IA et synchroniser les projets';
    const provider=$('v39ProviderState');
    if(provider) provider.textContent=signedIn()
      ? 'Vérifie les fournisseurs actifs et leurs quotas dans le Centre des IA.'
      : 'Connecte-toi d’abord, puis vérifie les fournisseurs gratuits configurés.';
    root.dataset.accountConnected=String(signedIn());
  }

  function openAccount() {
    if(window.eluneaOnboarding?.openAccount) window.eluneaOnboarding.openAccount();
    else {
      window.showView?.('settings');
      $('[data-settings-tab="account"]')?.click();
    }
  }

  function openProviders() {
    if(window.eluneaOnboarding?.openProviders) window.eluneaOnboarding.openProviders();
    else window.showView?.('providers');
  }

  function showArduino() {
    window.showView?.('devices');
    window.setTimeout(()=>($('v37Wizard')||$('v27ArduinoDesigner'))?.scrollIntoView({behavior:'smooth',block:'start'}),180);
  }

  function startWriting() {
    window.showView?.('parler');
    window.setTimeout(()=>{
      const toggle=$('quickWriteToggle');
      const input=$('quickInput');
      if(toggle?.getAttribute('aria-expanded')!=='true') toggle?.click();
      input?.focus();
      input?.scrollIntoView({behavior:'smooth',block:'center'});
    },120);
  }

  function init() {
    const screen=$('screen-parler');
    const voice=$('quickVoiceCard');
    if(!screen||!voice||$('v39StartGuide')) return;
    addStyles();
    $('v35ParlerGuide')?.remove();

    const guide=document.createElement('details');
    guide.className='v39-start';
    guide.id='v39StartGuide';
    guide.open=true;
    try { guide.open=localStorage.getItem(KEY)!=='collapsed'; } catch (_) {}
    guide.innerHTML =
      '<summary><span class="v39-start-title"><small>PRISE EN MAIN · 2 MINUTES</small><b>Bienvenue sur Elunea : par où commencer ?</b></span><span class="v39-start-chevron" aria-hidden="true">⌄</span></summary>'+
      '<div class="v39-start-content">'+
        '<p class="v39-start-lead">Pas besoin de tout configurer. Suis ces étapes dans l’ordre ; tu peux aussi commencer directement par un message écrit.</p>'+
        '<div class="v39-start-grid">'+
          '<article class="v39-start-step"><b>1. Connecter mon compte</b><p>La connexion est nécessaire pour envoyer des demandes IA et retrouver tes projets sur tes appareils.</p><span class="v39-start-state" id="v39AccountState"></span><button type="button" class="btn secondary" data-v39-action="account">Ouvrir mon compte</button></article>'+
          '<article class="v39-start-step"><b>2. Vérifier les IA gratuites</b><p>Les modèles gratuits ont des quotas et des disponibilités qui peuvent changer. Elunea n’utilise pas de route payante automatiquement.</p><span class="v39-start-state" id="v39ProviderState"></span><button type="button" class="btn secondary" data-v39-action="providers">Voir les IA disponibles</button></article>'+
          '<article class="v39-start-step"><b>3. Poser une question</b><p>Écris ta demande si tu ne souhaites pas utiliser le micro. La voix est facultative.</p><span class="v39-start-state">Tu peux commencer sans brancher de matériel.</span><button type="button" class="btn primary" data-v39-action="write">Écrire ma première question</button></article>'+
          '<article class="v39-start-step"><b>4. Créer un projet Arduino</b><p>Choisis un modèle prêt à l’emploi, sélectionne ta carte et télécharge ton programme.</p><span class="v39-start-state">Arduino IDE reste nécessaire pour compiler et téléverser.</span><button type="button" class="btn secondary" data-v39-action="arduino">Démarrer un projet Arduino</button></article>'+
        '</div>'+
        '<div class="v39-start-foot"><small>Conseil : explore d’abord le mode simple ; les outils avancés restent disponibles dans le menu.</small><button type="button" class="text-btn" data-v39-action="collapse">Réduire ce guide</button></div>'+
      '</div>';
    voice.insertAdjacentElement('beforebegin',guide);
    guide.addEventListener('toggle',()=>{try{localStorage.setItem(KEY,guide.open?'open':'collapsed');}catch(_){}});
    guide.addEventListener('click',event=>{
      const button=event.target.closest('[data-v39-action]');
      if(!button)return;
      const action=button.dataset.v39Action;
      if(action==='account')openAccount();
      else if(action==='providers')openProviders();
      else if(action==='write')startWriting();
      else if(action==='arduino')showArduino();
      else if(action==='collapse'){guide.open=false;try{localStorage.setItem(KEY,'collapsed');}catch(_){}}
    });
    updateState(guide);
    const auth=$('authDot');
    if(auth&&typeof MutationObserver!=='undefined'){
      const observer=new MutationObserver(()=>updateState(guide));
      observer.observe(auth,{attributes:true,attributeFilter:['class']});
      window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    }
  }

  if(typeof document!=='undefined'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
    else init();
  }
  if(typeof window!=='undefined') window.eluneaV39Onboarding={steps:signedInSafeSteps(),isSignedIn:signedIn};
  function signedInSafeSteps(){return steps.map(step=>({id:step.id,title:step.title,description:step.description}));}
})();
