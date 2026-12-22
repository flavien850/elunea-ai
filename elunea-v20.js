/* Elunea V21 — accessibilité progressive, sans modifier les flux métier. */
(() => {
  const activate = () => {
    document.documentElement.classList.add('elunea-v20','elunea-v21');
    const warning=document.querySelector('.device-warning');
    if(warning)warning.innerHTML=warning.innerHTML.replace('nNe branche jamais','Ne branche jamais');
    const summary=document.getElementById('providerSummary');
    const grid=document.getElementById('providerGrid');
    const status=document.getElementById('quotaTrackStatus');
    if(summary){summary.setAttribute('role','status');summary.setAttribute('aria-live','polite');summary.setAttribute('aria-atomic','true');}
    if(grid){grid.setAttribute('aria-live','polite');grid.setAttribute('aria-relevant','additions text');}
    if(status){status.setAttribute('role','status');status.setAttribute('aria-live','polite');}
    document.querySelectorAll('[data-provider-filter]').forEach(button=>{
      if(!button.hasAttribute('aria-pressed'))button.setAttribute('aria-pressed',String(button.classList.contains('active')));
      button.addEventListener('click',()=>{
        document.querySelectorAll('[data-provider-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      });
    });
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',activate,{once:true});
  else activate();
})();
