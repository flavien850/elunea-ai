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

  function cp1252Byte(char) {
    const code=char.codePointAt(0);
    const map={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
    if(map[char]!==undefined)return map[char];
    if(code>=32&&code<=126)return code;
    if(code>=160&&code<=255)return code;
    return 63;
  }
  function pdfHex(value) {
    return Array.from(String(value)).map(char=>cp1252Byte(char).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function buildPdfBytes(source) {
    const lines=[];
    for(const raw of String(source||'').replace(/\r/g,'').split('\n')){
      let line=raw.trimEnd();
      if(!line){lines.push('');continue;}
      while(line.length>92){
        let cut=line.lastIndexOf(' ',92);
        if(cut<30)cut=92;
        lines.push(line.slice(0,cut));
        line=line.slice(cut).trimStart();
      }
      lines.push(line);
    }
    const limited=lines.slice(0,54*40),pages=[];
    for(let i=0;i<limited.length;i+=54)pages.push(limited.slice(i,i+54));
    if(!pages.length)pages.push(['Document Elunea vide.']);
    const kids=pages.map((_,i)=>(4+i*2)+' 0 R').join(' ');
    const objects=[];
    objects[1]='<< /Type /Catalog /Pages 2 0 R >>';
    objects[2]='<< /Type /Pages /Kids ['+kids+'] /Count '+pages.length+' >>';
    objects[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    pages.forEach((page,i)=>{
      const pageId=4+i*2,streamId=pageId+1;
      let stream='BT /F1 10 Tf 48 790 Td 13 TL\n';
      page.forEach(line=>{stream+='<'+pdfHex(line)+'> Tj T*\n';});
      stream+='ET\nBT /F1 8 Tf 48 28 Td <'+pdfHex('Elunea · '+(i+1)+' / '+pages.length)+'> Tj ET';
      objects[pageId]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+streamId+' 0 R >>';
      objects[streamId]='<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream';
    });
    let pdf='%PDF-1.4\n% Elunea document\n';
    const offsets=[0];
    for(let id=1;id<objects.length;id++){
      offsets[id]=pdf.length;
      pdf+=id+' 0 obj\n'+objects[id]+'\nendobj\n';
    }
    const xref=pdf.length;
    pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
    for(let id=1;id<objects.length;id++)pdf+=String(offsets[id]).padStart(10,'0')+' 00000 n \n';
    pdf+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';
    return new TextEncoder().encode(pdf);
  }

  function xmlEscape(value) {
    return String(value===undefined||value===null?'':value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  }
  function wordParagraphs(source) {
    return String(source||'').replace(/\r/g,'').split('\n').map(line=>{
      const text=line.trim();
      if(!text)return '<w:p/>';
      const heading=text.match(/^(#{1,3})\s+(.*)$/);
      const body=heading?heading[2]:(/^[-*+]\s+/.test(text)?'• '+text.replace(/^[-*+]\s+/,''):text.replace(/^\d+[.)]\s+/,'• '));
      const style=heading?'<w:pPr><w:pStyle w:val="Heading'+heading[1].length+'"/></w:pPr>':'';
      return '<w:p>'+style+'<w:r><w:t xml:space="preserve">'+xmlEscape(body)+'</w:t></w:r></w:p>';
    }).join('');
  }
  async function buildDocxBlob(source) {
    const Zip=window.JSZip;
    if(!Zip)throw new Error('Le générateur DOCX ne s’est pas chargé.');
    const zip=new Zip();
    zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
    zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('word/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="22"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style></w:styles>');
    zip.file('word/document.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+wordParagraphs(source)+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>');
    return zip.generateAsync({type:'blob',mimeType:MIME.docx});
  }
  function tableData(source) {
    const trimmed=String(source||'').trim();
    if(trimmed.startsWith('[')||trimmed.startsWith('{')){
      try{
        const parsed=JSON.parse(trimmed);
        const rows=Array.isArray(parsed)?parsed:(Array.isArray(parsed.rows)?parsed.rows:null);
        if(rows&&rows.length){
          if(rows.every(item=>item&&typeof item==='object'&&!Array.isArray(item))){
            const headers=Array.from(new Set(rows.flatMap(item=>Object.keys(item))));
            return [headers,...rows.map(item=>headers.map(key=>item[key]===undefined?'':item[key]))];
          }
          return rows.map(item=>Array.isArray(item)?item:[item]);
        }
      }catch(_){}
    }
    const text=String(source||'').replace(/\r/g,'');
    const first=text.split('\n',1)[0]||'';
    const delimiter=[',',';','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
    const rows=[[]];let field='',quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'&&quoted&&text[i+1]==='"'){field+='"';i++;continue;}
      if(ch==='"'){quoted=!quoted;continue;}
      if(ch===delimiter&&!quoted){rows[rows.length-1].push(field);field='';continue;}
      if(ch==='\n'&&!quoted){rows[rows.length-1].push(field);field='';rows.push([]);continue;}
      field+=ch;
    }
    rows[rows.length-1].push(field);
    return rows.filter(row=>row.some(cell=>String(cell).trim()!==''));
  }
  function excelColumn(index) {
    let n=index+1,out='';
    while(n){const rem=(n-1)%26;out=String.fromCharCode(65+rem)+out;n=Math.floor((n-1)/26);}
    return out;
  }
  async function buildXlsxBlob(source) {
    const Zip=window.JSZip;
    if(!Zip)throw new Error('Le générateur XLSX ne s’est pas chargé.');
    const rows=tableData(source);
    if(!rows.length)throw new Error('Pour créer un XLSX, fournis un tableau CSV, TSV ou JSON.');
    const zip=new Zip();
    const sheet=rows.slice(0,20000).map((row,r)=>{
      const cells=row.slice(0,100).map((value,c)=>{
        const ref=excelColumn(c)+(r+1),text=String(value===undefined||value===null?'':value);
        if(text.trim()!==''&&Number.isFinite(Number(text))&&/^[-+]?\d+(?:[.,]\d+)?$/.test(text.trim()))return '<c r="'+ref+'"><v>'+String(Number(text.replace(',','.')) )+'</v></c>';
        return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEscape(text)+'</t></is></c>';
      }).join('');
      return '<row r="'+(r+1)+'">'+cells+'</row>';
    }).join('');
    zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    zip.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Données" sheetId="1" r:id="rId1"/></sheets></workbook>');
    zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    zip.file('xl/worksheets/sheet1.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+sheet+'</sheetData></worksheet>');
    return zip.generateAsync({type:'blob',mimeType:MIME.xlsx});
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