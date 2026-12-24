/* Elunea V46 — clear, local-first getting-started guide. */
(() => {
  'use strict';
  const KEY = 'elunea_v46_start_guide_collapsed';
  const $ = id => document.getElementById(id);
  const steps = [
    {id:'studio',title:'1. Créer un fichier',description:'Utiliser le Studio local sans compte.'},
    {id:'arduino',title:'2. Découvrir Arduino',description:'Parcourir les cartes et préparer un projet.'},
    {id:'account',title:'3. Activer les réponses IA',description:'Se connecter pour utiliser les moteurs IA et synchroniser.'},
    {id:'providers',title:'4. Voir les IA disponibles',description:'Vérifier les connecteurs actifs et leurs quotas.'}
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
      '.v39-start-lead{margin:0 0 12px;color:var(--muted,#aab4c8);font-size:.9rem;line-height:1.55}',
      '.v39-start-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}',
      '.v39-start-step{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-width:0;padding:12px;border:1px solid var(--line,#30394d);border-radius:12px;background:var(--panel-soft,rgba(100,120,160,.06))}',
      '.v39-start-step b{font-size:.9rem}.v39-start-step p{flex:1;margin:0;color:var(--muted,#aab4c8);font-size:.82rem;line-height:1.5}',
      '.v39-start-step button{width:100%;min-height:42px;white-space:normal}',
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
    if(account) account.textContent=signedIn()
      ? 'Compte connecté · synchronisation disponible'
      : 'Mode local · tes créations restent sur cet appareil';
    const provider=$('v39ProviderState');
    if(provider) provider.textContent=signedIn()
      ? 'Consulte les fournisseurs réellement actifs et leurs quotas.'
      : 'Les réponses IA et la synchronisation demandent un compte pour le moment.';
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
    window.showView?.('providers');
  }

  function showArduino() {
    window.showView?.('devices');
    window.setTimeout(()=>($('v45ArduinoWorkspace')||$('v37Wizard')||$('v27ArduinoDesigner'))?.scrollIntoView({behavior:'smooth',block:'start'}),180);
  }

  function openStudio() {
    window.showView?.('studio');
    window.setTimeout(()=>$('artifactEditor')?.focus({preventScroll:true}),120);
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
      '<summary><span class="v39-start-title"><small>PRISE EN MAIN · 2 MINUTES</small><b>Bienvenue sur Elunea : commence simplement</b></span><span class="v39-start-chevron" aria-hidden="true">⌄</span></summary>'+
      '<div class="v39-start-content">'+
        '<p class="v39-start-lead">Tu peux explorer les outils locaux sans créer de compte. Pour recevoir les réponses des IA et synchroniser tes projets, un compte Elunea est nécessaire pour le moment.</p>'+
        '<div class="v39-start-grid">'+
          '<article class="v39-start-step"><b>1. Créer un fichier</b><p>Écris du texte ou du code, prévisualise-le et enregistre-le sur cet appareil. Aucun compte n’est nécessaire pour ce parcours local.</p><span class="v39-start-state">Disponible sans connexion</span><button type="button" class="btn primary" data-v39-action="studio">Ouvrir le Studio</button></article>'+
          '<article class="v39-start-step"><b>2. Découvrir Arduino</b><p>Parcours les cartes et ouvre l’atelier. La configuration automatique par IA nécessite une session connectée.</p><span class="v39-start-state">La connexion physique exige le matériel et le pont local adaptés.</span><button type="button" class="btn secondary" data-v39-action="arduino">Explorer Arduino</button></article>'+
          '<article class="v39-start-step"><b>3. Activer les réponses IA</b><p>Connecte ton compte pour envoyer des demandes aux moteurs IA et retrouver tes projets sur plusieurs appareils.</p><span class="v39-start-state" id="v39AccountState"></span><button type="button" class="btn secondary" data-v39-action="account">Ouvrir mon compte</button></article>'+
          '<article class="v39-start-step"><b>4. Voir les IA disponibles</b><p>Les statuts distinguent les connecteurs prêts, ceux à configurer et les modèles simplement référencés. Aucun fournisseur payant n’est activé automatiquement.</p><span class="v39-start-state" id="v39ProviderState"></span><button type="button" class="btn secondary" data-v39-action="providers">Voir les IA</button></article>'+
        '</div>'+
        '<div class="v39-start-foot"><small>Conseil : commence par le Studio ou une seule rubrique. Les réglages techniques sont facultatifs tant que tu explores.</small><button type="button" class="text-btn" data-v39-action="collapse">Réduire ce guide</button></div>'+
      '</div>';
    voice.insertAdjacentElement('beforebegin',guide);
    guide.addEventListener('toggle',()=>{try{localStorage.setItem(KEY,guide.open?'open':'collapsed');}catch(_){}});
    guide.addEventListener('click',event=>{
      const button=event.target.closest('[data-v39-action]');
      if(!button)return;
      const action=button.dataset.v39Action;
      if(action==='account')openAccount();
      else if(action==='providers')openProviders();
      else if(action==='write')window.showView?.('parler');
      else if(action==='studio')openStudio();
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
  if(typeof window!=='undefined') window.eluneaV39Onboarding={steps:steps.map(step=>({...step})),isSignedIn:signedIn};
})();
