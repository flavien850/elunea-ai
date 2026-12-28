/* Elunea V91 — collective creation workshop, free-only research and file export. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const state = { images: [], selected: new Map(), busy: false, lastMarkdown: '', lastArtifacts: [] };
  const API = 'https://api.openverse.org/v1/images/';
  const COMMONS = 'https://commons.wikimedia.org/w/api.php';
  const MAX_IMAGES = 8;
  const FENCE = String.fromCharCode(96).repeat(3);

  function status(message, error) {
    const node = $('creationLabStatus');
    if (!node) return;
    node.textContent = message;
    node.dataset.state = error ? 'error' : 'normal';
  }
  function cleanText(value, max) {
    return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max || 600);
  }
  function safeHttps(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' ? url.href : '';
    } catch (_) { return ''; }
  }
  function licenseText(value) {
    return cleanText(String(value || '').replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|amp);/gi, ' '), 180) || 'Licence à vérifier sur la page source';
  }
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function makeLink(url, label) {
    const link = node('a', 'creation-lab-link', label);
    link.href = safeHttps(url) || '#';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function searchLinks(query) {
    const q = encodeURIComponent(query);
    const google = $('creationGoogleImages');
    const bing = $('creationBingImages');
    const webGoogle = $('creationGoogleWeb');
    const webBing = $('creationBingWeb');
    if (google) google.href = 'https://www.google.com/search?tbm=isch&q=' + q;
    if (bing) bing.href = 'https://www.bing.com/images/search?q=' + q;
    if (webGoogle) webGoogle.href = 'https://www.google.com/search?q=' + q;
    if (webBing) webBing.href = 'https://www.bing.com/search?q=' + q;
  }
  function normalizeOpenverse(item) {
    const id = cleanText(item && item.id, 100);
    const landing = safeHttps(item && item.foreign_landing_url);
    const url = safeHttps(item && item.url);
    const thumb = id ? 'https://api.openverse.org/v1/images/' + encodeURIComponent(id) + '/thumb/' : safeHttps(item && item.thumbnail);
    if (!landing || !url || !thumb) return null;
    return {
      id: 'openverse:' + id,
      source: 'Openverse',
      title: cleanText(item.title, 180) || 'Image sans titre',
      thumbnail: thumb,
      url,
      landing,
      creator: cleanText(item.creator, 120) || 'Auteur non précisé',
      creatorUrl: safeHttps(item.creator_url),
      license: cleanText(item.license, 50).toUpperCase() || 'À vérifier',
      licenseVersion: cleanText(item.license_version, 20),
      licenseUrl: safeHttps(item.license_url),
      attribution: cleanText(item.attribution, 500)
    };
  }
  function normalizeCommons(page) {
    const info = page && page.imageinfo && page.imageinfo[0];
    if (!info) return null;
    const ext = info.extmetadata || {};
    const thumb = safeHttps(info.thumburl || info.url);
    const url = safeHttps(info.url);
    const landing = safeHttps(info.descriptionurl);
    if (!thumb || !url || !landing) return null;
    return {
      id: 'commons:' + cleanText(page.pageid, 40),
      source: 'Wikimedia Commons',
      title: cleanText(page.title, 180).replace(/^File:/, '') || 'Fichier sans titre',
      thumbnail: thumb,
      url,
      landing,
      creator: licenseText(ext.Artist && ext.Artist.value) || cleanText(info.user, 120),
      creatorUrl: '',
      license: licenseText(ext.LicenseShortName && ext.LicenseShortName.value),
      licenseVersion: '',
      licenseUrl: safeHttps(ext.LicenseUrl && ext.LicenseUrl.value),
      attribution: licenseText(ext.Attribution && ext.Attribution.value)
    };
  }
  async function fetchJson(url, label) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(18000) });
    if (!response.ok) throw new Error(label + ' HTTP ' + response.status);
    return response.json();
  }
  async function searchOpenverse(query) {
    const url = new URL(API);
    url.searchParams.set('q', query);
    url.searchParams.set('page_size', '8');
    url.searchParams.set('filter_dead', 'true');
    const data = await fetchJson(url.href, 'Openverse');
    return (Array.isArray(data.results) ? data.results : []).map(normalizeOpenverse).filter(Boolean);
  }
  async function searchCommons(query) {
    const url = new URL(COMMONS);
    const params = {
      action: 'query',
      generator: 'search',
      gsrsearch: query,
      gsrnamespace: '6',
      gsrlimit: '8',
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: '480',
      format: 'json',
      origin: '*'
    };
    Object.keys(params).forEach(key => url.searchParams.set(key, params[key]));
    const data = await fetchJson(url.href, 'Wikimedia Commons');
    return Object.values((data.query && data.query.pages) || {}).map(normalizeCommons).filter(Boolean);
  }
  function mergeImages(openverse, commons) {
    const results = [];
    const seen = new Set();
    [...openverse, ...commons].forEach(item => {
      const key = item.landing || item.url;
      if (!key || seen.has(key) || results.length >= 16) return;
      seen.add(key);
      results.push(item);
    });
    return results;
  }
  function renderSelected() {
    const root = $('creationSelectedImages');
    if (!root) return;
    root.replaceChildren();
    const images = Array.from(state.selected.values());
    if (!images.length) {
      root.append(node('p', 'creation-lab-muted', 'Aucune image sélectionnée. L’atelier pourra en rechercher automatiquement.'));
      return;
    }
    images.forEach(item => {
      const chip = node('span', 'creation-lab-chip', item.title + ' · ' + item.source);
      const remove = node('button', 'creation-lab-chip-remove', 'Retirer');
      remove.type = 'button';
      remove.addEventListener('click', () => { state.selected.delete(item.id); renderSelected(); renderImages(); });
      chip.append(remove);
      root.append(chip);
    });
  }
  function renderImages() {
    const root = $('creationImageResults');
    if (!root) return;
    root.replaceChildren();
    if (!state.images.length) {
      root.append(node('p', 'creation-lab-muted', 'Aucun résultat pour le moment.'));
      return;
    }
    state.images.forEach(item => {
      const card = node('article', 'creation-image-card');
      const img = node('img', 'creation-image-thumb');
      img.src = item.thumbnail;
      img.alt = item.title;
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => { img.hidden = true; });
      const body = node('div', 'creation-image-body');
      body.append(node('strong', '', item.title));
      body.append(node('small', '', item.source + ' · ' + item.creator));
      body.append(node('small', '', item.license + (item.licenseVersion ? ' ' + item.licenseVersion : '')));
      const actions = node('div', 'creation-image-actions');
      const add = node('button', 'btn secondary', state.selected.has(item.id) ? 'Retirer' : 'Inclure');
      add.type = 'button';
      add.addEventListener('click', () => {
        if (state.selected.has(item.id)) state.selected.delete(item.id);
        else if (state.selected.size < MAX_IMAGES) state.selected.set(item.id, item);
        else status('Limite de ' + MAX_IMAGES + ' références visuelles atteinte.', true);
        renderSelected();
        renderImages();
      });
      actions.append(add, makeLink(item.landing, 'Voir la source'), makeLink(item.licenseUrl, 'Licence'));
      body.append(actions);
      card.append(img, body);
      root.append(card);
    });
  }
  async function searchImages(options) {
    const opts = options || {};
    const input = $('creationImageQuery');
    const query = cleanText(input && input.value, 180) || cleanText($('creationBrief') && $('creationBrief').value, 180);
    if (!query) { status('Entre un thème ou décris ton projet pour rechercher des images.', true); return []; }
    if (!opts.silent) status('Recherche d’images libres dans Openverse et Wikimedia Commons…');
    searchLinks(query);
    const results = await Promise.allSettled([searchOpenverse(query), searchCommons(query)]);
    const ov = results[0].status === 'fulfilled' ? results[0].value : [];
    const wc = results[1].status === 'fulfilled' ? results[1].value : [];
    state.images = mergeImages(ov, wc);
    renderImages();
    if (opts.autoSelect) state.images.slice(0, Math.min(4, MAX_IMAGES)).forEach(item => state.selected.set(item.id, item));
    renderSelected();
    if (!state.images.length) {
      const reasons = results.filter(x => x.status === 'rejected').map(x => String(x.reason && x.reason.message || 'service indisponible'));
      status('Aucune image récupérée.' + (reasons.length ? ' ' + reasons.join(' · ') : ' Essaie un lien Google Images ou Bing Images.'), true);
    } else {
      status(state.images.length + ' références trouvées (' + ov.length + ' Openverse, ' + wc.length + ' Wikimedia Commons). Vérifie les conditions de chaque licence avant publication.');
    }
    return state.images;
  }
  function referenceContext() {
    return Array.from(state.selected.values()).map((item, index) => {
      return [
        'IMAGE ' + (index + 1) + ' — ' + item.title,
        'Source : ' + item.source,
        'Aperçu : ' + item.thumbnail,
        'Fichier : ' + item.url,
        'Page d’origine : ' + item.landing,
        'Auteur : ' + item.creator,
        'Licence catalogue : ' + item.license + (item.licenseVersion ? ' ' + item.licenseVersion : ''),
        'Lien de licence : ' + (item.licenseUrl || 'non fourni'),
        'Attribution : ' + (item.attribution || 'consulter la page d’origine')
      ].join('\n');
    }).join('\n\n');
  }
  function formatInstruction(format) {
    const instructions = {
      bundle: 'Produis un petit projet complet de 2 à 5 fichiers cohérents, chacun dans un bloc de code distinct avec le nom de fichier après le langage.',
      auto: 'Choisis le ou les formats les plus adaptés et fournis 1 à 4 fichiers complets, chaque fichier dans son propre bloc de code.',
      md: 'Fournis un fichier Markdown autonome et structuré, dans un bloc de code md nommé document.md.',
      html: 'Fournis un document HTML autonome et responsive dans un bloc de code html nommé index.html. Si tu utilises des images, intègre seulement les URLs sources fournies et les attributions visibles.',
      docx: 'Fournis le contenu structuré du document Word dans un bloc de code docx nommé document.docx. Utilise des titres Markdown, paragraphes, listes et tableaux simples ; il sera converti en DOCX localement.',
      pdf: 'Fournis le contenu texte complet dans un bloc de code pdf nommé document.pdf. Le convertisseur PDF local est volontairement simple ; privilégie titres, paragraphes et listes sans mise en page complexe.',
      xlsx: 'Fournis un tableau de données valide en JSON (tableau d’objets ou objet avec rows) dans un bloc de code xlsx nommé donnees.xlsx. La première ligne sera utilisée comme en-têtes.',
      pptx: 'Fournis les diapositives en texte avec un titre par diapositive séparé par une ligne horizontale de trois tirets dans un bloc de code pptx nommé presentation.pptx.',
      svg: 'Fournis un SVG complet et autonome dans un bloc de code svg nommé illustration.svg. N’intègre aucune image sans source et attribution.',
      scad: 'Fournis un script OpenSCAD paramétrique complet dans un bloc de code scad nommé modele.scad. Donne les dimensions en mm, paramètres modifiables, tolérances, trous et avertissements. Ne prétends pas avoir rendu un STL.',
      py: 'Fournis un programme Python complet dans un bloc de code py nommé outil.py.',
      js: 'Fournis un programme JavaScript complet dans un bloc de code js nommé outil.js.',
      json: 'Fournis un JSON strictement valide (sans commentaires ni virgule finale) dans un bloc de code json nommé donnees.json.',
      csv: 'Fournis un CSV avec en-têtes et séparateur virgule dans un bloc de code csv nommé donnees.csv.',
      txt: 'Fournis le texte final prêt à l’emploi dans un bloc de code txt nommé document.txt.'
    };
    return instructions[format] || instructions.auto;
  }
  function selectedFormat() {
    const select = $('creationFormat');
    return select && select.value || 'auto';
  }
  function selectedRoleNames(result) {
    return (Array.isArray(result.outputs) ? result.outputs : [])
      .filter(item => String(item.text || '').trim())
      .map(item => cleanText(item.roleName, 100) + ' — ' + cleanText(item.providerLabel || item.provider, 80));
  }
  function renderOutputs(markdown, roles, result) {
    const root = $('creationOutput');
    if (!root) return;
    root.replaceChildren();
    root.append(node('h3', '', 'Livrables préparés'));
    const artifacts = window.eluneaV50Workspace && window.eluneaV50Workspace.extractArtifacts(markdown) || [];
    state.lastArtifacts = artifacts;
    if (!artifacts.length) {
      root.append(node('p', 'creation-lab-muted', 'La synthèse contrôlée ne contient pas encore de bloc fichier téléchargeable. Aucun fichier n’a été inventé à partir d’un texte incomplet.'));
      return;
    }
    artifacts.forEach(item => {
      const row = node('article', 'creation-output-file');
      row.append(node('strong', '', item.filename));
      row.append(node('small', '', item.ext.toUpperCase() + ' · ' + (item.content.length.toLocaleString('fr-FR') + ' caractères')));
      root.append(row);
    });
    root.append(node('p', 'creation-lab-muted', roles.length + ' contributions de spécialistes · ' + new Set(roles.map(x => x.split(' — ').pop())).size + ' fournisseur(s) représenté(s).'));
    if (result.quotaNotice) root.append(node('p', 'creation-lab-muted', result.quotaNotice));
  }
  function setBusy(busy) {
    state.busy = busy;
    const button = $('creationRun');
    if (button) { button.disabled = busy; button.textContent = busy ? 'Les IA collaborent…' : 'Créer avec le collectif IA'; }
    ['creationSearchImages','creationFormat','creationBrief','creationImageQuery'].forEach(id => { if ($(id)) $(id).disabled = busy; });
  }
  function promptForTeam(brief, format, images) {
    return [
      'DEMANDE DU CRÉATEUR :\n' + brief,
      'FORMAT ATTENDU :\n' + formatInstruction(format),
      'RÉFÉRENCES VISUELLES RÉELLES :\n' + (images || 'Aucune image sélectionnée. Ne fabrique aucune référence visuelle.'),
      'CONSIGNES DE LIVRAISON :',
      '- Fais collaborer les rôles spécialisés et confronte leurs propositions avant la synthèse.',
      '- Le rendu final doit contenir de vrais blocs de fichiers téléchargeables, pas seulement une description.',
      '- Chaque bloc doit commencer exactement par ' + FENCE + 'EXTENSION espace nom-de-fichier.ext, puis le contenu intégral, puis ' + FENCE + '.',
      '- N’invente jamais qu’un fichier a été compilé, ouvert, exécuté ou testé. Indique les étapes de vérification encore nécessaires.',
      '- Ne mets jamais une clé, un mot de passe, un jeton, une donnée privée ou un secret dans un livrable.',
      '- Les images retenues doivent utiliser les liens https fournis et afficher une attribution ainsi qu’un lien de licence. Respecte les conditions propres à chaque fichier.',
      '- N’intègre pas de logos ou d’images propriétaires si la source ne donne pas une licence qui autorise l’usage demandé.',
      '- Pour la 3D, livre du code paramétrique OpenSCAD ; indique clairement que l’export STL doit être effectué dans OpenSCAD et validé avant impression.',
      '- Pour un site web, livre HTML/CSS/JS cohérents et accessibles ; n’ajoute pas de dépendance payante.',
      '- Pour un document, le contenu doit être finalisé, lisible, sans texte factice ni données inventées.',
      '- Limite les fichiers au besoin réel. Privilégie un petit livrable complet à un gros squelette incomplet.'
    ].join('\n\n');
  }
  function buildRoles() {
    return [
      { roleKey: 'director', roleName: 'Architecte du projet', rolePrompt: 'Transforme le brief en plan d’exécution, exigences, structure des livrables, critères d’acceptation et arbitrages.' },
      { roleKey: 'research', roleName: 'Chercheur et documentaliste', rolePrompt: 'Examine les références effectivement fournies, vérifie leur pertinence, distingue faits et hypothèses, recommande les informations manquantes. Ne prétends pas avoir fait une recherche Web si aucun lien/source n’est fourni.' },
      { roleKey: 'assets', roleName: 'Chercheur d’images et directeur artistique', rolePrompt: 'Choisis les références images réellement fournies, vérifie licences et attributions indiquées, propose leur placement et un texte alternatif. N’invente aucune URL, image ni licence.' },
      { roleKey: 'writer', roleName: 'Rédacteur et concepteur de contenu', rolePrompt: 'Rédige les textes finaux, la structure, les titres, exemples et microtextes en français naturel, sans contenu factice.' },
      { roleKey: 'engineer', roleName: 'Ingénieur de format et développeur', rolePrompt: 'Produit des fichiers complets, syntaxiquement cohérents, dans le format demandé. Vérifie les liens entre fichiers, conventions, dépendances et chemins.' },
      { roleKey: 'visual3d', roleName: 'Designer graphique et 3D', rolePrompt: 'Conçois l’identité visuelle, les SVG ou la géométrie paramétrique OpenSCAD selon la demande. Vérifie unités, dimensions, supports et contraintes.' },
      { roleKey: 'integrator', roleName: 'Intégrateur de projet', rolePrompt: 'Assemble les livrables, fichiers complémentaires, données et documentation. Contrôle les noms et la cohérence du paquet.' },
      { roleKey: 'qa', roleName: 'Auditeur indépendant et contrôle qualité', rolePrompt: 'Cherche erreurs, liens manquants, fausses promesses, incompatibilités, problèmes d’accessibilité, licences et risques de sécurité. Propose les vérifications reproductibles.' }
    ];
  }
  async function runCreation() {
    if (state.busy) return;
    const brief = cleanText($('creationBrief') && $('creationBrief').value, 7000);
    if (brief.length < 12) { status('Décris ton projet en quelques phrases avant de lancer les IA.', true); return; }
    const gateway = window.eluneaV44Gateway;
    if (typeof gateway !== 'function') { status('La passerelle IA Elunea n’est pas disponible. Connecte-toi puis recharge la page.', true); return; }
    if (!window.eluneaV50Workspace || typeof window.eluneaV50Workspace.downloadGeneratedArtifacts !== 'function') {
      status('Le générateur de fichiers n’est pas chargé. Recharge Elunea.', true); return;
    }
    setBusy(true);
    $('creationOutput').replaceChildren();
    $('creationPreview').textContent = 'Préparation des références et distribution des rôles…';
    try {
      let images = Array.from(state.selected.values());
      if ($('creationAutoImages') && $('creationAutoImages').checked && !images.length) {
        $('creationImageQuery').value = $('creationImageQuery').value || brief.slice(0, 150);
        await searchImages({ silent: true, autoSelect: true });
        images = Array.from(state.selected.values());
      }
      const imageContext = referenceContext();
      const format = selectedFormat();
      searchLinks($('creationImageQuery').value || brief);
      status('Les rôles spécialisés travaillent sur le brief et les références sélectionnées…');
      const result = await gateway({
        action: 'team',
        providerPreference: 'auto',
        freeOnly: true,
        messages: [{ role: 'user', content: promptForTeam(brief, format, imageContext) }],
        system: 'Tu es Elunea, atelier de création collectif. Les spécialistes collaborent réellement, critiquent le travail des autres et livrent des fichiers exploitables. Préserve la confidentialité, respecte les licences et n’invente aucun résultat de recherche. Ne révèle pas de raisonnement privé détaillé. La synthèse doit être en français.',
        team: buildRoles(),
        synthesize: true
      });
      const verified = !!result.synthesis && ['cross_checked', 'reviewed_with_caveats'].includes(result.verification && result.verification.status);
      const roles = selectedRoleNames(result);
      const contributors = (result.outputs || []).filter(item => String(item.text || '').trim()).length;
      const providers = Array.from(new Set((result.outputs || []).filter(item => item.text).map(item => item.providerLabel || item.provider)));
      if (!verified) {
        $('creationPreview').textContent = 'Création suspendue : la synthèse n’a pas passé la relecture indépendante. Aucun livrable non vérifié n’est exporté.\n\n' + String(result.verification && result.verification.note || 'Contrôle qualité incomplet.');
        status('Contrôle indépendant incomplet. Réessaie avec un brief plus précis ou moins de livrables.', true);
        return;
      }
      state.lastMarkdown = String(result.synthesis);
      $('creationPreview').textContent = state.lastMarkdown;
      renderOutputs(state.lastMarkdown, roles, result);
      const files = window.eluneaV50Workspace.extractArtifacts(state.lastMarkdown);
      if (!files.length) {
        status('La synthèse a passé le contrôle, mais aucun bloc de fichier n’a été retourné. Demande une version plus petite ou un format unique.', true);
        return;
      }
      $('creationDownload').hidden = false;
      $('creationDownloadOne').hidden = false;
      status('Création relue et prête : ' + files.length + ' fichier(s), ' + contributors + ' rôle(s) ayant répondu, ' + providers.length + ' fournisseur(s) distinct(s). ' + (result.verification.note || ''));
      $('creationDownload').onclick = async () => {
        try {
          const output = await window.eluneaV50Workspace.downloadGeneratedArtifacts(state.lastMarkdown, 'elunea-creation');
          status(output.message || 'Téléchargement préparé.');
        } catch (error) { status('Export impossible : ' + error.message, true); }
      };
      $('creationDownloadOne').onclick = async () => {
        try {
          await window.eluneaV50Workspace.downloadGeneratedArtifact(state.lastMarkdown, 0);
          status('Téléchargement du premier livrable lancé.');
        } catch (error) { status('Export impossible : ' + error.message, true); }
      };
    } catch (error) {
      status('Création non terminée : ' + (error && error.message || 'erreur inconnue'), true);
    } finally {
      setBusy(false);
    }
  }
  function bind() {
    $('creationSearchImages')?.addEventListener('click', () => searchImages().catch(error => status('Recherche impossible : ' + error.message, true)));
    $('creationImageQuery')?.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); searchImages().catch(error => status(error.message, true)); } });
    $('creationRun')?.addEventListener('click', runCreation);
    $('creationFormat')?.addEventListener('change', () => {
      const format = selectedFormat();
      const note = $('creationFormatNote');
      if (note) note.textContent = format === 'scad'
        ? 'Elunea produit un script OpenSCAD paramétrique. Pour obtenir un STL/3MF, ouvre-le ensuite dans OpenSCAD et exporte le maillage ; aucune conversion locale n’est prétendue ici.'
        : format === 'pdf' || format === 'docx' || format === 'xlsx' || format === 'pptx'
          ? 'Le document est assemblé localement à partir du contenu structuré renvoyé par les IA.'
          : 'Les fichiers texte et sources sont créés localement ; les formats binaires propriétaires nécessitent parfois un logiciel compatible.';
    });
    $('creationBrief')?.addEventListener('input', () => {
      if (!$('creationImageQuery').value.trim()) searchLinks($('creationBrief').value);
    });
    searchLinks('');
    renderSelected();
  }
  function init() {
    if (!$('creationLab')) return;
    bind();
    status('Prêt. Les moteurs configurés collaboreront en mode strictement gratuit.');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  window.eluneaV91CreationLab = Object.freeze({ searchImages, runCreation, getSelectedImages: () => Array.from(state.selected.values()) });
})();