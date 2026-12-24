(function () {
  'use strict';
  const FENCE = String.fromCharCode(96).repeat(3);
  const CODE_BLOCK = new RegExp(FENCE + '([a-zA-Z0-9_+#.-]*)(?:[ \\t]+(?:filename=)?([A-Za-z0-9_.-]+))?[ \\t]*\\r?\\n([\\s\\S]*?)' + FENCE, 'g');
  const LANG_EXT = {
    html:'html', htm:'html', svg:'svg', xml:'xml', css:'css', scss:'scss', less:'less',
    js:'js', javascript:'js', mjs:'js', ts:'ts', typescript:'ts', jsx:'jsx', tsx:'tsx',
    json:'json', jsonc:'json', md:'md', markdown:'md', csv:'csv', tsv:'tsv',
    py:'py', python:'py', sql:'sql', sh:'sh', bash:'sh', yaml:'yaml', yml:'yaml',
    toml:'toml', scad:'scad', mermaid:'mmd', diff:'diff', patch:'patch', text:'txt', txt:'txt',
    pdf:'pdf', docx:'docx', word:'docx', xlsx:'xlsx', excel:'xlsx', pptx:'pptx', powerpoint:'pptx', zip:'zip', odt:'odt', ods:'ods', odp:'odp'
  };
  const MIME = {
    html:'text/html;charset=utf-8', svg:'image/svg+xml;charset=utf-8', xml:'application/xml;charset=utf-8',
    css:'text/css;charset=utf-8', scss:'text/plain;charset=utf-8', less:'text/plain;charset=utf-8',
    js:'text/javascript;charset=utf-8', ts:'text/plain;charset=utf-8', jsx:'text/plain;charset=utf-8',
    tsx:'text/plain;charset=utf-8', json:'application/json;charset=utf-8', md:'text/markdown;charset=utf-8',
    csv:'text/csv;charset=utf-8', tsv:'text/tab-separated-values;charset=utf-8', py:'text/x-python;charset=utf-8',
    sql:'text/plain;charset=utf-8', sh:'text/plain;charset=utf-8', yaml:'text/yaml;charset=utf-8',
    toml:'text/plain;charset=utf-8', scad:'text/plain;charset=utf-8', mmd:'text/plain;charset=utf-8',
    diff:'text/plain;charset=utf-8', patch:'text/plain;charset=utf-8', txt:'text/plain;charset=utf-8',
    pdf:'application/pdf', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    zip:'application/zip', odt:'application/vnd.oasis.opendocument.text', ods:'application/vnd.oasis.opendocument.spreadsheet', odp:'application/vnd.oasis.opendocument.presentation'
  };
  const PREVIEWABLE = new Set(['html', 'svg']);

  function normalizeExtension(language) {
    const key = String(language || '').trim().toLowerCase().replace(/^language-/, '');
    return LANG_EXT[key] || (/^[a-z0-9]{1,8}$/.test(key) ? key : 'txt');
  }

  function extractArtifacts(markdown) {
    const pattern = new RegExp(CODE_BLOCK.source, 'g');
    const source = String(markdown || '');
    const blocks = [];
    let match;
    while ((match = pattern.exec(source)) !== null) {
      const language = String(match[1] || '').toLowerCase();
      const requestedName = String(match[2] || '').trim();
      const content = String(match[3] || '').replace(/\s+$/, '');
      if (!content.trim()) continue;
      const ext = normalizeExtension(language);
      const number = blocks.length + 1;
      blocks.push({
        id: 'artifact-' + number,
        language: language || ext,
        ext,
        content,
        previewable: PREVIEWABLE.has(ext),
        filename: safeFilename(requestedName || 'creation-' + number, ext)
      });
      if (blocks.length >= 12) break;
    }
    return blocks;
  }

  function safeStyle(css) {
    return String(css || '').replace(/<\/style/gi, '<\\/style');
  }

  function buildPreviewDocument(artifact, relatedArtifacts) {
    const selected = artifact || { ext: 'txt', content: '' };
    const related = Array.isArray(relatedArtifacts) ? relatedArtifacts : [];
    const css = related.filter(item => item.ext === 'css').map(item => item.content).join('\n\n');
    const security = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src \'none\'; object-src \'none\'; frame-src \'none\'; form-action \'none\'; base-uri \'none\'">';
    const style = '<style>html,body{min-height:100%;margin:0}body{box-sizing:border-box;padding:18px;font:14px/1.55 system-ui,sans-serif;color:#172033;background:#fff}img,video,svg{max-width:100%;height:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere}' + safeStyle(css) + '</style>';
    const ext = String(selected.ext || '').toLowerCase();
    const raw = String(selected.content || '');
    if (ext === 'svg') {
      const svg = /<svg[\s>]/i.test(raw) ? raw : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">' + raw + '</svg>';
      return '<!doctype html><html lang="fr"><head><meta charset="utf-8">' + security + '<meta name="viewport" content="width=device-width,initial-scale=1">' + style + '</head><body><main>' + svg + '</main></body></html>';
    }
    if (ext === 'html') {
      const head = '<meta charset="utf-8">' + security + '<meta name="viewport" content="width=device-width,initial-scale=1">' + style;
      if (/<html[\s>]/i.test(raw)) {
        if (/<head[\s>]/i.test(raw)) return raw.replace(/<head([^>]*)>/i, '<head$1>' + head);
        return raw.replace(/<html([^>]*)>/i, '<html$1><head>' + head + '</head>');
      }
      return '<!doctype html><html lang="fr"><head>' + head + '</head><body>' + raw + '</body></html>';
    }
    const escaped = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<!doctype html><html lang="fr"><head><meta charset="utf-8">' + security + style + '</head><body><pre>' + escaped + '</pre></body></html>';
  }

  function safeFilename(name, ext) {
    const base = String(name || 'creation').replace(/\.[^.]+$/, '').normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '').slice(0, 64) || 'creation';
    return base + '.' + String(ext || 'txt').replace(/[^a-z0-9]/gi, '').slice(0, 8);
  }

  if (typeof window !== 'undefined') {
    window.eluneaV50ChatWorkspace = {
      extractArtifacts,
      buildPreviewDocument,
      normalizeExtension,
      safeFilename,
      isPreviewable: extension => PREVIEWABLE.has(String(extension || '').toLowerCase())
    };
  }
  if (typeof document === 'undefined') return;

  let artifacts = [];
  let activeIndex = 0;
  let activeTab = 'preview';
  let currentSignature = '';
  let dismissedSignature = '';
  let panel, workspace, toggleButton, artifactSelect, iframe, codeView, previewView, codeNode;

  function element(tag, attributes, text) {
    const node = document.createElement(tag);
    Object.entries(attributes || {}).forEach(([key, value]) => {
      if (key === 'className') node.className = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value);
    });
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function currentArtifact() {
    return artifacts[activeIndex] || artifacts[0] || null;
  }

  function updateOpenState(open) {
    if (!panel || !workspace) return;
    panel.hidden = !open;
    workspace.classList.toggle('has-preview', !!open);
    toggleButton?.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggleButton?.classList.toggle('is-active', !!open);
    toggleButton?.setAttribute('aria-label', open ? 'Masquer le panneau d’aperçu' : 'Afficher le panneau d’aperçu');
  }

  function downloadArtifact() {
    const artifact = currentArtifact();
    if (!artifact) return;
    const blob = new Blob([artifact.content], { type: MIME[artifact.ext] || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = element('a', { href: url, download: safeFilename(artifact.filename || 'creation', artifact.ext) });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  async function saveArtifact() {
    const artifact = currentArtifact();
    if (!artifact) return;
    const save = typeof window.saveCreation === 'function' ? window.saveCreation :
      (typeof saveCreation === 'function' ? saveCreation : null);
    if (!save) {
      window.toast?.('La Bibliothèque n’est pas encore prête.');
      return;
    }
    const filename = safeFilename(artifact.filename || 'creation', artifact.ext);
    const blob = new Blob([artifact.content], { type: MIME[artifact.ext] || 'text/plain;charset=utf-8' });
    try {
      await save({
        title: filename,
        kind: artifact.ext === 'html' ? 'html' : artifact.ext === 'svg' ? 'image' : 'code',
        blob,
        fileName: filename,
        mimeType: MIME[artifact.ext] || 'text/plain;charset=utf-8',
        previewText: artifact.content.slice(0, 24000)
      });
    } catch (error) {
      window.toast?.('Enregistrement impossible : ' + (error?.message || 'erreur inconnue'));
    }
  }

  async function copyArtifact() {
    const artifact = currentArtifact();
    if (!artifact) return;
    try {
      await navigator.clipboard.writeText(artifact.content);
      window.toast?.('Code copié.');
    } catch (_) {
      window.toast?.('Copie indisponible dans ce navigateur.');
    }
  }

  function renderArtifact() {
    const artifact = currentArtifact();
    if (!artifact || !panel) return;
    artifactSelect.value = String(activeIndex);
    const canPreview = artifact.previewable;
    panel.querySelector('[data-tab="preview"]').disabled = !canPreview;
    panel.querySelector('[data-tab="preview"]').setAttribute('aria-pressed', activeTab === 'preview' && canPreview ? 'true' : 'false');
    panel.querySelector('[data-tab="code"]').setAttribute('aria-pressed', activeTab === 'code' || !canPreview ? 'true' : 'false');
    previewView.hidden = activeTab !== 'preview' || !canPreview;
    codeView.hidden = !previewView.hidden;
    codeNode.textContent = artifact.content;
    if (canPreview && !previewView.hidden) {
      iframe.srcdoc = buildPreviewDocument(artifact, artifacts);
      iframe.title = 'Aperçu isolé de ' + artifact.filename;
    } else {
      iframe.srcdoc = 'about:blank';
    }
    panel.querySelector('[data-preview-kind]').textContent = canPreview
      ? 'Aperçu isolé · scripts et réseau bloqués'
      : 'Source du fichier · aperçu direct non disponible pour ce format';
  }

  function openPanel() {
    if (!artifacts.length) return;
    updateOpenState(true);
    renderArtifact();
  }

  function closePanel() {
    dismissedSignature = currentSignature;
    updateOpenState(false);
  }

  function renderArtifacts(nextArtifacts, signature) {
    artifacts = nextArtifacts;
    currentSignature = signature;
    activeIndex = 0;
    const previewIndex = artifacts.findIndex(item => item.previewable);
    activeTab = previewIndex >= 0 ? 'preview' : 'code';
    if (previewIndex >= 0) activeIndex = previewIndex;
    artifactSelect.replaceChildren();
    artifacts.forEach((artifact, index) => {
      artifactSelect.append(element('option', { value: String(index), text: artifact.filename + ' · ' + artifact.ext.toUpperCase() }));
    });
    toggleButton.disabled = !artifacts.length;
    toggleButton.hidden = !artifacts.length;
    if (!artifacts.length) {
      updateOpenState(false);
      return;
    }
    renderArtifact();
    if (signature !== dismissedSignature) openPanel();
    else updateOpenState(false);
  }

  function syncFromConversation() {
    if (typeof currentChat !== 'function') return;
    const chat = currentChat();
    const last = [...(chat?.messages || [])].reverse().find(message => message.role === 'assistant');
    if (!last) {
      renderArtifacts([], '');
      return;
    }
    const signature = String(chat.id || '') + '|' + String(last.at || '') + '|' + String(last.content || '').length + '|' + String(last.content || '').slice(-80);
    if (signature === currentSignature) return;
    renderArtifacts(extractArtifacts(last.content || ''), signature);
  }

  function buildPanel() {
    const layout = document.querySelector('#screen-chat .chat-layout');
    const messages = layout?.querySelector('#chatMessages');
    const composer = layout?.querySelector('.composer-wrap');
    if (!layout || !messages || !composer) return false;

    workspace = element('div', { id: 'eluneaChatWorkspace', className: 'elunea-chat-workspace' });
    const thread = element('section', { className: 'elunea-chat-thread', 'aria-label': 'Fil de conversation' });
    panel = element('aside', { id: 'eluneaChatPreview', className: 'elunea-chat-preview', 'aria-label': 'Aperçu de la création', hidden: '' });
    panel.innerHTML =
      '<header class="elunea-chat-preview-head">' +
        '<div class="elunea-chat-preview-title"><span class="eyebrow">ESPACE DE CRÉATION</span><strong>Aperçu de la réponse</strong><small data-preview-kind></small></div>' +
        '<div class="elunea-chat-preview-actions">' +
          '<button type="button" class="elunea-chat-preview-icon" data-action="copy" aria-label="Copier le code" title="Copier le code">⧉</button>' +
          '<button type="button" class="elunea-chat-preview-icon" data-action="save" aria-label="Enregistrer dans la bibliothèque" title="Enregistrer dans la bibliothèque">▣</button>' +
          '<button type="button" class="elunea-chat-preview-icon" data-action="download" aria-label="Télécharger le fichier" title="Télécharger le fichier">⇩</button>' +
          '<button type="button" class="elunea-chat-preview-icon" data-action="close" aria-label="Fermer l’aperçu" title="Fermer l’aperçu">×</button>' +
        '</div>' +
      '</header>' +
      '<div class="elunea-chat-preview-controls"><select aria-label="Fichier généré" data-artifact-select></select><div class="elunea-chat-preview-tabs"><button type="button" data-tab="preview" aria-pressed="true">Aperçu</button><button type="button" data-tab="code" aria-pressed="false">Code</button></div></div>' +
      '<div class="elunea-chat-preview-stage"><div class="elunea-chat-preview-frame" data-preview-view><iframe title="Aperçu de la création" sandbox=""></iframe></div><div class="elunea-chat-preview-code" data-code-view hidden><pre><code></code></pre></div></div>';

    const headerControls = layout.querySelector('.chat-head-actions');
    toggleButton = element('button', { type: 'button', className: 'elunea-preview-toggle', 'aria-expanded': 'false', text: 'Aperçu', title: 'Afficher les créations générées' });
    toggleButton.hidden = true;
    headerControls?.prepend(toggleButton);

    layout.insertBefore(workspace, messages);
    workspace.append(thread, panel);
    thread.append(messages, composer);
    artifactSelect = panel.querySelector('[data-artifact-select]');
    previewView = panel.querySelector('[data-preview-view]');
    iframe = previewView.querySelector('iframe');
    codeView = panel.querySelector('[data-code-view]');
    codeNode = codeView.querySelector('code');

    toggleButton.addEventListener('click', () => {
      if (panel.hidden) openPanel();
      else updateOpenState(false);
    });
    artifactSelect.addEventListener('change', () => {
      activeIndex = Math.max(0, Math.min(artifacts.length - 1, Number(artifactSelect.value) || 0));
      activeTab = currentArtifact()?.previewable ? 'preview' : 'code';
      renderArtifact();
    });
    panel.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
      activeTab = button.dataset.tab;
      renderArtifact();
    }));
    panel.querySelector('[data-action="copy"]').addEventListener('click', copyArtifact);
    panel.querySelector('[data-action="save"]').addEventListener('click', saveArtifact);
    panel.querySelector('[data-action="download"]').addEventListener('click', downloadArtifact);
    panel.querySelector('[data-action="close"]').addEventListener('click', closePanel);
    return true;
  }

  function installRendererHook() {
    if (typeof window.renderMessages !== 'function' || window.renderMessages.__v50ChatWorkspace) return false;
    const original = window.renderMessages;
    const wrapped = function () {
      const result = original.apply(this, arguments);
      syncFromConversation();
      return result;
    };
    wrapped.__v50ChatWorkspace = true;
    window.renderMessages = wrapped;
    return true;
  }

  function init() {
    if (!buildPanel()) return;
    installRendererHook();
    syncFromConversation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();