/* Elunea V73 — voice-first entry, clearer creation/project roles, beginner Arduino flow. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const once = (fn) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
    else fn();
  };
  function addStyles() {
    if ($('v73Styles')) return;
    const style=document.createElement('style'); style.id='v73Styles';
    style.textContent=[
      '.v73-purpose{display:flex;gap:14px;align-items:flex-start;margin:12px 0 18px;padding:16px;border:1px solid var(--line,#30394d);border-radius:15px;background:var(--panel-soft,rgba(100,120,160,.06))}',
      '.v73-purpose-icon{font-size:1.6rem;line-height:1}.v73-purpose p{margin:5px 0 0;color:var(--muted,#aab4c8);line-height:1.5}',
      '.v73-purpose b{font-size:1rem}.v73-purpose .btn{margin-top:10px}',
      '.v73-arduino-intro{margin:12px 0;padding:16px;border:1px solid var(--accent,#8b7cff);border-radius:15px;background:rgba(139,124,255,.08)}',
      '.v73-arduino-intro h2{margin:0 0 6px}.v73-arduino-intro p{margin:5px 0;color:var(--muted,#aab4c8);line-height:1.5}',
      '.v73-examples{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.v73-example{border:1px solid var(--line,#30394d);border-radius:999px;padding:8px 12px;background:var(--panel,#151c2d);color:inherit;cursor:pointer}',
      '#screen-parler .parler-minimal{min-height:min(72vh,720px)}#screen-parler .parler-orb{width:clamp(150px,24vw,220px);height:clamp(150px,24vw,220px)}',
      'html.elunea-simple-mode #screen-devices .v73-arduino-intro{display:block}',
      '@media(max-width:600px){.v73-purpose{padding:13px}.v73-examples{display:grid;grid-template-columns:1fr}.v73-example{text-align:left}}'
    ].join('');
    document.head.append(style);
  }
  function go(view){ if(typeof window.showView==='function') window.showView(view); else document.querySelector('[data-view="'+view+'"]')?.click(); }
  function clarifyCreationAndProjects(){
    const projects=$('screen-projects'),studio=$('screen-studio');
    if(projects&&!$('v73ProjectsPurpose')){
      const intro=projects.querySelector('.screen-intro');
      const panel=document.createElement('article');panel.id='v73ProjectsPurpose';panel.className='v73-purpose';
      panel.innerHTML='<span class="v73-purpose-icon" aria-hidden="true">🗂️</span><div><b>Projets = organiser et suivre</b><p>Un projet est un dossier de travail qui rassemble ton objectif, son avancement, ses décisions et les créations liées. Ici, tu retrouves ce que tu as commencé et tu reprends là où tu en étais.</p></div>';
      intro?.insertAdjacentElement('afterend',panel);
      const input=$('newProjectName');if(input)input.placeholder='Ex. Robot jardinier, maison connectée…';
    }
    if(studio&&!$('v73StudioPurpose')){
      const intro=studio.querySelector('.screen-intro');
      const panel=document.createElement('article');panel.id='v73StudioPurpose';panel.className='v73-purpose';
      panel.innerHTML='<span class="v73-purpose-icon" aria-hidden="true">🛠️</span><div><b>Créer = fabriquer un résultat</b><p>Le Studio sert à produire un fichier concret : texte, document, page HTML, code ou archive. Une fois créé, tu peux l’enregistrer dans la Bibliothèque puis l’associer à un projet.</p></div>';
      intro?.insertAdjacentElement('afterend',panel);
      const h=intro?.querySelector('h1');if(h)h.textContent='Créer quelque chose de concret';
      const p=intro?.querySelector('p');if(p)p.textContent='Choisis un format, décris le résultat attendu et fabrique un fichier que tu pourras prévisualiser, enregistrer ou télécharger.';
    }
  }
  function simplifyArduino(){
    const screen=$('screen-devices'),designer=$('v27ArduinoDesigner');
    if(!screen||$('v73ArduinoIntro'))return;
    const panel=document.createElement('section');panel.id='v73ArduinoIntro';panel.className='v73-arduino-intro';
    panel.innerHTML='<h2>Explique simplement ce que tu veux construire</h2><p>Pas besoin de connaître les cartes, les broches ou les composants. Écris ton idée comme tu l’expliquerais à quelqu’un. Elunea commencera par clarifier ton besoin, puis préparera une proposition étape par étape.</p><p><b>Exemples :</b></p><div class="v73-examples"><button type="button" class="v73-example" data-v73-example="Je veux allumer une lumière automatiquement quand quelqu’un entre dans une pièce.">💡 Une lumière automatique</button><button type="button" class="v73-example" data-v73-example="Je veux fabriquer un robot qui évite les obstacles.">🤖 Un robot qui évite les obstacles</button><button type="button" class="v73-example" data-v73-example="Je veux arroser mes plantes automatiquement quand la terre est sèche.">🌱 Arroser mes plantes</button></div><p>Tu peux laisser la carte et les composants inconnus : Elunea te demandera seulement les informations indispensables, une par une.</p>';
    const intro=screen.querySelector('.screen-intro');intro?.insertAdjacentElement('afterend',panel);
    const prompt=$('v45FreeProject');
    if(prompt){
      prompt.placeholder='Raconte ton idée avec tes mots. Exemple : je voudrais une petite serre qui surveille mes plantes et les arrose quand la terre est sèche. Je ne connais pas les composants, aide-moi à choisir.';
      const label=prompt.closest('label');const step=label?.querySelector('.v45-step-label');if(step)step.textContent='ÉTAPE 1 · DÉCRIS TON IDÉE, SANS JARGON';
    }
    panel.addEventListener('click',e=>{
      const btn=e.target.closest('[data-v73-example]');if(!btn)return;
      if(prompt){prompt.value=btn.dataset.v73Example;prompt.focus();prompt.dispatchEvent(new Event('input',{bubbles:true}));}
      $('v45PromptCard')?.scrollIntoView({behavior:'smooth',block:'center'});
    });
    const warning=screen.querySelector('.device-warning');if(warning)warning.textContent='Sécurité : Elunea expliquera les précautions au bon moment. Ne branche jamais un moteur directement sur une broche ; aucune action physique ne sera lancée sans confirmation.';
    const heading=designer?.querySelector('h3');if(heading)heading.textContent='Ton idée devient un projet, pas à pas';
  }
  function voiceFirst(){
    const voice=$('screen-parler');if(!voice)return;
    const home=$('screen-overview');
    if(home){
      const homeButton=document.querySelector('.home-nav-item');
      if(homeButton){homeButton.dataset.view='parler';homeButton.setAttribute('aria-label','Revenir au chat vocal');homeButton.innerHTML='<span aria-hidden="true">◉</span> Parler';}
      const brand=document.querySelector('.brand');if(brand){brand.setAttribute('href','#screen-parler');brand.dataset.go='parler';}
    }
    // The browser must ask permission after an explicit user gesture; only switch the landing screen.
    go('parler');
    const status=$('quickStatus');
    if(status)status.textContent='Bienvenue. Appuie sur le bouton central pour autoriser le micro et parler à Elunea.';
    const mic=$('quickMic');if(mic)mic.setAttribute('aria-label','Appuyer pour autoriser le micro et parler à Elunea');
  }
  function init(){addStyles();clarifyCreationAndProjects();simplifyArduino();voiceFirst();}
  once(init);
  window.eluneaV73={version:'v73-voice-first-simple-arduino',go};
})();