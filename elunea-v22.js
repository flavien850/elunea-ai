/* Elunea V22 — multimodal files, previews and pay-per-generation 3D. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const objectUrls = new Set();
    let geminiMediaReady = false;
  let geminiSttReady = false;
  let tripoReady = false;
  let tripoBusy = false;
  const MAX_FILES = 5, MAX_FILE_BYTES = 30 * 1024 * 1024, MAX_TOTAL_FILE_BYTES = 50 * 1024 * 1024, MAX_NATIVE_BYTES = 3 * 1024 * 1024;
  const MAX_CLOUD_ARCHIVE_BYTES = 25 * 1024 * 1024;
  const TEXT_LIMIT = 24000;
  window.__eluneaV22PendingMedia = [];

  const extOf = name => String(name || '').split('.').pop().toLowerCase();
  const safeMime = file => file.type || ({
    pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',odt:'application/vnd.oasis.opendocument.text',ods:'application/vnd.oasis.opendocument.spreadsheet',odp:'application/vnd.oasis.opendocument.presentation',
    glb:'model/gltf-binary',gltf:'model/gltf+json',obj:'model/obj',stl:'model/stl',ply:'application/octet-stream',
    fbx:'application/octet-stream','3mf':'model/3mf','step':'model/step','stp':'model/step','iges':'model/iges','igs':'model/iges',
    avif:'image/avif',tif:'image/tiff',tiff:'image/tiff',heic:'image/heic',
    mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',oga:'audio/ogg',flac:'audio/flac',opus:'audio/ogg',aiff:'audio/aiff',
    mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',mkv:'video/x-matroska',avi:'video/x-msvideo',mpeg:'video/mpeg',mpg:'video/mpeg','3gp':'video/3gpp'
  })[extOf(file.name)] || 'application/octet-stream';
  const toastV22 = message => { if(typeof toast==='function')toast(message); else console.info(message); };
  const makeUrl = blob => { const url=URL.createObjectURL(blob); objectUrls.add(url); return url; };
  const dataUrl = blob => new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('Lecture du fichier impossible.'));reader.readAsDataURL(blob);});
  const base64 = value => String(value).split(',')[1] || '';
  const queuedBytes = () => (window.__eluneaV22PendingMedia||[]).reduce((sum,part)=>sum+(part.type==='image_url'?Math.ceil(String(part.image_url?.url||'').length*.75):Math.ceil(String(part.data||'').length*.75)),0);
  const isTextLike = ext => ['txt','text','md','markdown','rst','csv','tsv','json','jsonl','ndjson','ipynb','html','htm','xhtml','css','scss','sass','less','js','mjs','cjs','ts','tsx','jsx','py','pyw','r','rmd','jl','sql','graphql','gql','proto','xml','yaml','yml','toml','ini','env','log','sh','bash','bat','ps1','c','h','hh','hpp','cc','cpp','ino','pde','java','kt','kts','rs','go','php','rb','swift','dart','lua','pl','pm','ex','exs','clj','scala','vue','svelte','astro','svg','tex','bib','rtf','eml','ics','vcf','diff','patch','properties','conf','config','scad','gcode','tf','hcl','prisma','gradle','mk','make','dockerfile'].includes(ext);
  const decodeXml = value => {const doc=new DOMParser().parseFromString(value,'application/xml');return [...doc.getElementsByTagName('*')].filter(n=>n.localName==='t').map(n=>n.textContent||'').join(' ');};
  async function extractOffice(file,ext) {
    if(!window.JSZip)throw new Error('Le lecteur Office ne s’est pas chargé.');
    const zip=await JSZip.loadAsync(file), paths=Object.keys(zip.files).filter(p=>!zip.files[p].dir);
    const unpacked=paths.reduce((sum,path)=>sum+Number(zip.files[path]?._data?.uncompressedSize||0),0);
    if(unpacked>4*1024*1024)throw new Error('Document Office trop volumineux après décompression (limite 4 Mo).');
    let targets=[];
    if(ext==='docx')targets=paths.filter(p=>p==='word/document.xml'||/^word\/(header|footer)\d*\.xml$/.test(p));
    if(ext==='pptx')targets=paths.filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p)).sort();
    if(ext==='xlsx')targets=paths.filter(p=>p==='xl/sharedStrings.xml'||/^xl\/worksheets\/sheet\d+\.xml$/.test(p)).sort();
    if(['odt','ods','odp'].includes(ext))targets=paths.filter(p=>p==='content.xml');
    if(!targets.length)throw new Error('Aucun texte Office standard détecté dans ce fichier.');
    if(ext==='xlsx'){
      const sharedPath=paths.find(p=>p==='xl/sharedStrings.xml');
      let shared=[];
      if(sharedPath){
        const sharedDoc=new DOMParser().parseFromString(await zip.file(sharedPath).async('text'),'application/xml');
        shared=Array.from(sharedDoc.getElementsByTagName('*')).filter(node=>node.localName==='si').map(node=>Array.from(node.getElementsByTagName('*')).filter(child=>child.localName==='t').map(child=>child.textContent||'').join(''));
      }
      let sheetOutput='';
      for(const path of targets.filter(p=>/^xl\/worksheets\/sheet\d+\.xml$/.test(p)).slice(0,40)){
        const doc=new DOMParser().parseFromString(await zip.file(path).async('text'),'application/xml');
        const rows=Array.from(doc.getElementsByTagName('*')).filter(node=>node.localName==='row');
        sheetOutput+='\n'+path+':\n';
        for(const row of rows){
          const values=Array.from(row.children||[]).filter(cell=>cell.localName==='c').map(cell=>{
            const valueNode=Array.from(cell.children||[]).find(node=>node.localName==='v');
            const inlineNode=Array.from(cell.children||[]).find(node=>node.localName==='is');
            let value=valueNode?.textContent||'';
            if(cell.getAttribute('t')==='s')value=shared[Number(value)]||'';
            if(cell.getAttribute('t')==='inlineStr'&&inlineNode)value=Array.from(inlineNode.getElementsByTagName('*')).filter(node=>node.localName==='t').map(node=>node.textContent||'').join('');
            return String(cell.getAttribute('r')||'?')+'='+String(value).replace(/\s+/g,' ').slice(0,300);
          });
          if(values.length)sheetOutput+=values.join(' | ')+'\n';
          if(sheetOutput.length>=TEXT_LIMIT)break;
        }
        if(sheetOutput.length>=TEXT_LIMIT)break;
      }
      if(shared.length)sheetOutput='Chaînes partagées : '+shared.length+'\n'+sheetOutput;
      return sheetOutput.slice(0,TEXT_LIMIT)+(sheetOutput.length>=TEXT_LIMIT?'\n[Feuille Excel tronquée.]':'');
    }
    let output='',truncated=targets.length>40;
    for(const path of targets.slice(0,40)){
      const xml=await zip.file(path).async('text');
      const text=decodeXml(xml) || xml.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      output+='\n'+path+':\n'+text;
      if(output.length>=TEXT_LIMIT){truncated=true;break;}
    }
    return output.slice(0,TEXT_LIMIT)+(truncated?'\n[Document Office tronqué : analyse complète par segments nécessaire.]':'');
  }
  async function extractPdf(file) {
    if(!window.pdfjsLib)throw new Error('Le lecteur PDF ne s’est pas chargé.');
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    const pages=Math.min(pdf.numPages,1000);let text='',processedPages=0,truncated=pdf.numPages>pages;
    for(let i=1;i<=pages;i++){
      const page=await pdf.getPage(i),content=await page.getTextContent();
      text+='\n[Page '+i+'] '+content.items.map(item=>item.str||'').join(' ');
      processedPages=i;
      if(text.length>=TEXT_LIMIT){truncated=true;break;}
    }
    if(!text.trim())throw new Error('Aucun texte PDF extractible (document probablement numérisé). Une analyse multimodale est requise.');
    return text.slice(0,TEXT_LIMIT)+(truncated?'\n[Document PDF tronqué : '+processedPages+' pages parcourues sur '+pdf.numPages+'.]':'');
  }
  async function extractPdfVisualPages(file) {
    if(!window.pdfjsLib)throw new Error('Le lecteur PDF ne s’est pas chargé.');
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    const count=pdf.numPages,indices=[...new Set([1,Math.max(1,Math.round(count/2)),count])],frames=[];
    for(const pageNumber of indices){
      const page=await pdf.getPage(pageNumber),base=page.getViewport({scale:1});
      const scale=Math.min(1.35,1500/Math.max(base.width,base.height));
      const viewport=page.getViewport({scale}),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(viewport.width));canvas.height=Math.max(1,Math.round(viewport.height));
      const context=canvas.getContext('2d',{alpha:false});
      await page.render({canvasContext:context,viewport}).promise;
      const data=canvas.toDataURL('image/jpeg',.76);
      frames.push({page:pageNumber,data});
      canvas.width=0;canvas.height=0;
    }
    return {count,frames};
  }
  async function extractVideoFrames(file,url) {
    const video=document.createElement('video');
    video.preload='auto';video.muted=true;video.playsInline=true;
    const wait=(event,timeout=18000)=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{cleanup();reject(new Error('Délai dépassé pendant la lecture de la vidéo.'));},timeout);
      const cleanup=()=>{clearTimeout(timer);video.removeEventListener(event,onReady);video.removeEventListener('error',onError);};
      const onReady=()=>{cleanup();resolve();},onError=()=>{cleanup();reject(new Error('Format vidéo ou codec non pris en charge par ce navigateur.'));};
      video.addEventListener(event,onReady,{once:true});video.addEventListener('error',onError,{once:true});
    });
    try{
      const metadata=wait('loadedmetadata');
      video.src=url;
      await metadata;
      const duration=Number.isFinite(video.duration)?video.duration:0;
      if(!duration||!video.videoWidth||!video.videoHeight)throw new Error('La durée ou les dimensions de la vidéo ne sont pas lisibles.');
      const ratios=duration<8?[.08,.5,.92]:[.06,.28,.5,.72,.94],frames=[];
      for(const ratio of ratios){
        const timestamp=Math.max(0,Math.min(duration-.05,duration*ratio));
        const seek=wait('seeked',12000);video.currentTime=timestamp;await seek;
        const scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
        const context=canvas.getContext('2d',{alpha:false});context.drawImage(video,0,0,canvas.width,canvas.height);
        const data=canvas.toDataURL('image/jpeg',.72);
        frames.push({timestamp:Number(timestamp.toFixed(2)),data});
        canvas.width=0;canvas.height=0;
      }
      return {duration,width:video.videoWidth,height:video.videoHeight,frames};
    }finally{video.pause();video.removeAttribute('src');video.load();}
  }
  async function parseModelFile(file,ext) {
    const size=(file.size/1048576).toFixed(2)+' Mo';
    const fmt=n=>Number.isFinite(n)?Number(n.toFixed(3)):n;
    const bounds=(mins,maxs)=>mins.every(Number.isFinite)&&maxs.every(Number.isFinite)
      ?'\nBoîte englobante échantillonnée : X '+fmt(mins[0])+' à '+fmt(maxs[0])+', Y '+fmt(mins[1])+' à '+fmt(maxs[1])+', Z '+fmt(mins[2])+' à '+fmt(maxs[2])+' (unités du fichier).':'';
    if(ext==='glb'||ext==='gltf'){
      let json=null,external=[];
      if(ext==='gltf')json=JSON.parse(await file.text());
      else{
        const buffer=await file.arrayBuffer(),view=new DataView(buffer);
        if(buffer.byteLength<20||view.getUint32(0,true)!==0x46546c67)throw new Error('En-tête GLB invalide.');
        const length=view.getUint32(8,true);let offset=12;
        while(offset+8<=Math.min(length,buffer.byteLength)){
          const chunkLength=view.getUint32(offset,true),chunkType=view.getUint32(offset+4,true);offset+=8;
          if(chunkLength>buffer.byteLength-offset)break;
          if(chunkType===0x4e4f534a){json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset,chunkLength)).replace(/\0+$/g,''));break;}
          offset+=chunkLength;
        }
      }
      if(!json)throw new Error('Le bloc JSON du GLB est absent.');
      external=(json.buffers||[]).map(b=>b.uri||'buffer embarqué').filter(Boolean);
      const accessors=json.accessors||[],vec3=accessors.filter(a=>a.type==='VEC3'&&Array.isArray(a.min)&&Array.isArray(a.max));
      let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      vec3.forEach(a=>{for(let i=0;i<3;i++){min[i]=Math.min(min[i],Number(a.min[i]));max[i]=Math.max(max[i],Number(a.max[i]));}});
      const meshes=(json.meshes||[]).length,primitives=(json.meshes||[]).reduce((n,m)=>n+(m.primitives||[]).length,0);
      return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat : '+ext.toUpperCase()+'\nNœuds : '+(json.nodes||[]).length+' · maillages : '+meshes+' · primitives : '+primitives+' · matériaux : '+(json.materials||[]).length+' · textures : '+(json.textures||[]).length+' · accesseurs : '+accessors.length+bounds(min,max)+'\nBuffers externes : '+(external.length?external.join(', '):'aucun URI externe déclaré')+'\nLimite : les maillages complets, textures et dimensions physiques ne sont pas envoyés aux IA ; cette analyse repose sur les métadonnées glTF/GLB.';
    }
    if(ext==='obj'){
      const partial=file.size>15*1024*1024,source=await file.slice(0,15*1024*1024).text(),lines=source.split(/\r?\n/);let vertices=0,faces=0,normals=0,uv=0,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],objects=[];
      for(const line of lines){const t=line.trim();if(t.startsWith('v ')){const p=t.split(/\s+/).slice(1,4).map(Number);if(p.length===3&&p.every(Number.isFinite)){vertices++;for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}}}else if(t.startsWith('f '))faces++;else if(t.startsWith('vn '))normals++;else if(t.startsWith('vt '))uv++;else if(/^(o|g)\s+/.test(t)&&objects.length<30)objects.push(t.slice(2));}
      return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat OBJ · sommets : '+vertices+' · faces : '+faces+' · normales : '+normals+' · coordonnées UV : '+uv+(partial?' · échantillon des 15 premiers Mo':'')+'\nObjets/groupes : '+(objects.join(', ')||'non nommés')+bounds(min,max)+'\nLimite : les textures externes .mtl et images liées doivent être jointes séparément.';
    }
    if(ext==='stl'){
      const buffer=await file.arrayBuffer(),view=new DataView(buffer);
      if(buffer.byteLength>=84){
        const triangles=view.getUint32(80,true),isBinary=triangles>0&&84+triangles*50<=buffer.byteLength;
        if(isBinary){
          let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],sample=Math.min(triangles,100000);
          for(let t=0;t<sample;t++){const base=84+t*50+12;for(let v=0;v<3;v++)for(let axis=0;axis<3;axis++){const n=view.getFloat32(base+(v*3+axis)*4,true);if(Number.isFinite(n)){min[axis]=Math.min(min[axis],n);max[axis]=Math.max(max[axis],n);}}}
          return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat STL binaire · triangles : '+triangles+(sample<triangles?' · échantillon de '+sample+' triangles':'')+bounds(min,max)+'\nLimite : les normales et le maillage complet ne sont pas transmis aux IA.';
        }
      }
      const text=await file.text(),vertices=[...text.matchAll(/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/gi)];
      let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      vertices.forEach(m=>{for(let i=0;i<3;i++){const n=Number(m[i+1]);if(Number.isFinite(n)){min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n);}}});
      return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat STL ASCII · facettes : '+(text.match(/\bfacet\s+normal\b/gi)||[]).length+' · sommets : '+vertices.length+bounds(min,max);
    }
    if(ext==='ply'){
      const buffer=await file.arrayBuffer(),head=new TextDecoder().decode(new Uint8Array(buffer,0,Math.min(buffer.byteLength,8192))),end=head.indexOf('end_header');
      if(end<0)throw new Error('En-tête PLY invalide ou trop long.');
      const vertexCount=Number(head.match(/element\s+vertex\s+(\d+)/)?.[1]||0),faceCount=Number(head.match(/element\s+face\s+(\d+)/)?.[1]||0),format=head.match(/format\s+(\S+)/)?.[1]||'inconnu';
      return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat PLY '+format+' · sommets déclarés : '+vertexCount+' · faces déclarées : '+faceCount+'\nLimite : les propriétés personnalisées et le maillage ne sont pas transmis aux IA.';
    }
    if(ext==='3mf'){
      if(!window.JSZip)throw new Error('Le lecteur 3MF ne s’est pas chargé.');
      const zip=await JSZip.loadAsync(file),paths=Object.keys(zip.files).filter(p=>!zip.files[p].dir);
      const unpacked=paths.reduce((sum,p)=>sum+Number(zip.files[p]?._data?.uncompressedSize||0),0);
      if(unpacked>8*1024*1024)throw new Error('Modèle 3MF trop volumineux après décompression (limite 8 Mo).');
      const entry=zip.file('3D/3dmodel.model');
      if(!entry)throw new Error('Le modèle 3MF ne contient pas 3D/3dmodel.model.');
      const xml=await entry.async('text'),vertices=[...xml.matchAll(/<vertex\b[^>]*\bx="([-+\d.eE]+)"[^>]*\by="([-+\d.eE]+)"[^>]*\bz="([-+\d.eE]+)"/gi)];
      let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      vertices.forEach(m=>{for(let i=0;i<3;i++){const n=Number(m[i+1]);if(Number.isFinite(n)){min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n);}}});
      return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat 3MF · sommets : '+vertices.length+' · triangles : '+(xml.match(/<triangle\b/gi)||[]).length+bounds(min,max);
    }
    if(['step','stp','iges','igs'].includes(ext)){
      const partial=file.size>10*1024*1024,text=await file.slice(0,10*1024*1024).text(),types=['CARTESIAN_POINT','ADVANCED_FACE','EDGE_CURVE','CIRCLE','CYLINDRICAL_SURFACE','SPHERICAL_SURFACE','B_SPLINE_SURFACE','MANIFOLD_SOLID_BREP','CLOSED_SHELL','OPEN_SHELL','PRODUCT'];
      const counts=types.map(name=>name+': '+(text.match(new RegExp('\\b'+name+'\\b','gi'))||[]).length).filter(x=>!x.endsWith(': 0'));
      const names=[...text.matchAll(/PRODUCT\s*\(\s*'([^']{1,100})'/gi)].slice(0,12).map(m=>m[1]);
      return 'MODÈLE CAO '+file.name+' · '+size+'\nFormat '+ext.toUpperCase()+' · entités : '+counts.join(' · ')+(partial?' · échantillon des 10 premiers Mo':'')+'\nProduits : '+(names.join(', ')||'noms non détectés')+'\nLimite : analyse de la structure textuelle STEP/IGES, pas un calcul de solide ni une validation géométrique.';
    }
    if(ext==='fbx'){
      const head=new TextDecoder().decode(await file.slice(0,Math.min(file.size,2000000)).arrayBuffer());
      if(head.startsWith('Kaydara FBX Binary'))return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat FBX binaire · signature reconnue. Le nombre de sommets, la topologie et les matériaux ne sont pas extraits dans ce navigateur ; convertis en GLB/OBJ/STL pour une analyse structurelle.';
      return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat FBX texte · objets : '+(head.match(/Geometry::/g)||[]).length+' · sommets : '+(head.match(/Vertices:\s*\*/g)||[]).length+'\nLimite : résumé textuel, pas reconstruction du maillage.';
    }
    return 'MODÈLE 3D '+file.name+' · '+size+'\nFormat '+ext.toUpperCase()+' · taille et format reconnus, structure détaillée non prise en charge.';
  }
  async function extractZip(file) {
    if(!window.JSZip)throw new Error('Le lecteur ZIP ne s’est pas chargé.');
    const zip=await JSZip.loadAsync(file), paths=Object.keys(zip.files).filter(p=>!zip.files[p].dir);
    const unpacked=paths.reduce((sum,path)=>sum+Number(zip.files[path]?._data?.uncompressedSize||0),0);
    if(unpacked>8*1024*1024)throw new Error('Archive ZIP trop volumineuse après décompression (limite 8 Mo).');
    const candidates=paths.filter(p=>isTextLike(extOf(p))),allowed=candidates.slice(0,12);
    let output='',truncated=candidates.length>allowed.length;
    for(const path of allowed){
      const entry=zip.file(path);if(!entry)continue;
      const text=await entry.async('text');
      output+='\n--- '+path+' ---\n'+text.slice(0,Math.max(0,TEXT_LIMIT-output.length));
      if(output.length>=TEXT_LIMIT){truncated=true;break;}
    }
    if(!output.trim())throw new Error('Aucun fichier texte reconnu dans cette archive ZIP.');
    return output.slice(0,TEXT_LIMIT)+(truncated?'\n[Archive ZIP tronquée : analyse complète par segments nécessaire.]':'');
  }
  async function compressImage(file) {
    const bitmap=await createImageBitmap(file);
    if(bitmap.width*bitmap.height>40000000){bitmap.close?.();throw new Error('Image de trop grande résolution : réduis-la avant de la joindre.');}
    const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d');context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    return canvas.toDataURL('image/jpeg',.82);
  }
  function kindFor(file,ext,mime) {
    if(mime.startsWith('image/'))return 'image';
    if(mime.startsWith('video/'))return 'video';
    if(mime.startsWith('audio/'))return 'audio';
    if(ext==='pdf')return 'pdf';
    if(['glb','gltf','obj','stl','ply','fbx','3mf','step','stp','iges','igs'].includes(ext))return 'model';
    if(['docx','xlsx','pptx','odt','ods','odp','rtf'].includes(ext))return 'document';
    if(['zip','epub'].includes(ext))return 'archive';
    if(isTextLike(ext))return 'code';
    return 'file';
  }
  function libraryKind(kind) {
    return kind==='document'||kind==='archive'?'file':kind;
  }
  function showAttached(files) {
    const root=$('attachedFiles');if(!root)return;
    root.replaceChildren();
    for(const item of files){
      const chip=document.createElement('span');chip.className='v22-attachment-chip';
      const states = {
        'multi-segments':'texte analysé par segments',
        'text-extracted':'texte extrait',
        'office-extracted':'texte bureautique extrait',
        'pdf-text':'texte PDF extrait',
        'image-vision':'image préparée pour les IA compatibles',
        'image-not-transferred':'image conservée, non transmise',
        'audio-not-transcribed':'audio joint, non transcrit',
        'audio-too-large':'audio trop volumineux pour la transcription',
        'audio-transcribed':'transcription disponible',
        'video-frames':'images-clés extraites · audio non analysé',
        'scanned-pdf-visual':'pages scannées extraites',
        'model-geometry':'métadonnées 3D résumées',
        'not-decoded':'fichier conservé · contenu non décodé',
        'read-error':'lecture impossible'
      };
      const state = item.transcribed ? 'transcription disponible' : (states[item.analysisMode] || (item.previewText ? 'contenu lu' : 'lecture non confirmée'));
      chip.textContent=item.name+' · '+item.kind+' · '+state;
      chip.title=state;
      if(item.url){
        const view=document.createElement('button');view.type='button';view.textContent='Voir';
        view.addEventListener('click',()=>openAsset(item.name,item.mime,item.url,item.previewText||''));
        chip.append(' ',view);
      }
      root.append(chip);
    }
  }
  function isSegmentableDocument(ext,mime){
    return isTextLike(ext)||['pdf','docx','xlsx','pptx','odt','ods','odp','zip','epub'].includes(ext)||String(mime||'').startsWith('text/');
  }
  async function analyzeDocumentInSegments(file){
    const analyzer=window.eluneaV45Orchestrator?.analyzeLargeFile;
    if(typeof analyzer!=='function')throw new Error('Le moteur d’analyse documentaire approfondie n’est pas chargé.');
    const stopButton=$('chatStopFileAnalysis');
    if(stopButton)stopButton.hidden=false;
    try{
      const summary=await analyzer(file,message=>{
        const status=$('chatStatus');
        if(status)status.textContent=message;
      });
      if(!summary){const cancelled=new Error('Analyse annulée ou interrompue avant la synthèse finale.');cancelled.name='AbortError';throw cancelled;}
      return String(summary).slice(0,16000);
    }finally{
      if(stopButton)stopButton.hidden=true;
    }
  }
  async function processChatFiles(files) {
    if(!Array.isArray(files)||!files.length)return;
    if(!Array.isArray(window.__eluneaV22PendingMedia))window.__eluneaV22PendingMedia=[];
    const existing=Array.isArray(attachments)?attachments.length:0;
    let used=attachments.reduce((sum,item)=>sum+Number(item.size||0),0);
    const processed=[],archiveSkipped=[],rejected=[];
    if(files.length>MAX_FILES)rejected.push(...files.slice(MAX_FILES).map(file=>file.name+' : cinq fichiers maximum par message'));

    for(const file of files.slice(0,MAX_FILES)){
      if(existing+processed.length>=MAX_FILES){rejected.push(file.name+' : cinq fichiers maximum par message');continue;}
      if(file.size>MAX_FILE_BYTES){rejected.push(file.name+' : dépasse 30 Mo, limite actuelle par fichier');continue;}
      if(used+file.size>MAX_TOTAL_FILE_BYTES){rejected.push(file.name+' : lot supérieur à 50 Mo');continue;}
      used+=file.size;
      const ext=extOf(file.name),mime=safeMime(file),kind=kindFor(file,ext,mime),url=makeUrl(file);
      let previewText='',content='[Fichier joint : '+file.name+' · '+mime+']',analysisMode='',transcribed=false;
      const segmentable=isSegmentableDocument(ext,mime);
      const shouldAnalyzeBySegments=segmentable&&(file.size>8*1024*1024||(isTextLike(ext)&&file.size>TEXT_LIMIT));
      try{
        if(shouldAnalyzeBySegments){
          previewText=await analyzeDocumentInSegments(file);
          content='DOCUMENT '+file.name+' · analyse multi-segments\n'+previewText;
          analysisMode='multi-segments';
        }else if(isTextLike(ext)||String(mime).startsWith('text/')){
          const rawText=await file.text();
          if(rawText.length>TEXT_LIMIT){
            previewText=await analyzeDocumentInSegments(file);
            content='DOCUMENT '+file.name+' · analyse multi-segments\n'+previewText;
            analysisMode='multi-segments';
          }else{
            previewText=rawText;
            if(ext==='rtf')previewText=previewText.replace(/\\[a-z]+-?\d* ?|[{}]/gi,' ').replace(/\s+/g,' ');
            content='FICHIER '+file.name+'\n'+previewText;
            analysisMode='text-extracted';
          }
        }else if(['docx','xlsx','pptx','odt','ods','odp'].includes(ext)){
          try{
            previewText=await extractOffice(file,ext);
            if(previewText.length>=TEXT_LIMIT||previewText.includes('[Document Office tronqué')){
              previewText=await analyzeDocumentInSegments(file);
              content='DOCUMENT '+file.name+' · analyse multi-segments\n'+previewText;
              analysisMode='multi-segments';
            }else {content='DOCUMENT '+file.name+'\n'+previewText;analysisMode='office-extracted';}
          }catch(error){
            if(segmentable){
              previewText=await analyzeDocumentInSegments(file);
              content='DOCUMENT '+file.name+' · analyse multi-segments\n'+previewText;
              analysisMode='multi-segments';
            }else throw error;
          }
        }else if(ext==='pdf'){
          try{
            previewText=await extractPdf(file);
            if(previewText.length>=TEXT_LIMIT||previewText.includes('[Document PDF tronqué')){
              previewText=await analyzeDocumentInSegments(file);
              content='DOCUMENT PDF '+file.name+' · analyse multi-segments\n'+previewText;
              analysisMode='multi-segments';
            }else {content='DOCUMENT PDF '+file.name+'\n'+previewText;analysisMode='pdf-text';}
          }catch(error){
            if(String(error?.message||'').includes('Aucun texte PDF extractible')){
              const visual=await extractPdfVisualPages(file),sent=[];
              for(const frame of visual.frames){
                const bytes=Math.ceil(frame.data.length*.75);
                if(queuedBytes()+bytes>MAX_NATIVE_BYTES)break;
                window.__eluneaV22PendingMedia.push({type:'image_url',image_url:{url:frame.data}});
                sent.push(frame.page);
              }
              if(!sent.length)throw new Error('PDF scanné détecté, mais les pages rendues dépassent la limite d’images. Divise le document ou joins des pages séparément.');
              previewText='PDF scanné : '+visual.count+' pages. Images transmises aux IA : '+sent.join(', ')+'. Les autres pages ne sont pas visibles dans ce lot.';
              content='DOCUMENT PDF SCANNÉ '+file.name+'\n'+previewText;
              analysisMode='scanned-pdf-visual';
            }else if(segmentable){
              previewText=await analyzeDocumentInSegments(file);
              content='DOCUMENT PDF '+file.name+' · analyse multi-segments\n'+previewText;
              analysisMode='multi-segments';
            }else throw error;
          }
        }else if(mime.startsWith('image/')){
          const imageData=await compressImage(file);
          const imageBytes=Math.ceil(imageData.length*.75);
          if(imageData.length<=5000000&&queuedBytes()+imageBytes<=MAX_NATIVE_BYTES){
            window.__eluneaV22PendingMedia.push({type:'image_url',image_url:{url:imageData}});
            analysisMode='image-vision';
          }else{
            content+=' [Image conservée, mais le lot multimodal dépasse la limite de transfert direct de 3 Mo.]';
            analysisMode='image-not-transferred';
          }
        }else if(mime.startsWith('audio/')){
          if(!geminiSttReady){
            analysisMode='audio-not-transcribed';
            content='FICHIER AUDIO '+file.name+' : transcription automatique indisponible. Le Free Tier Gemini Transcribe 1 doit être confirmé dans Supabase ; aucun fournisseur payant ne sera appelé automatiquement.';
          }else if(file.size>5*1024*1024){
            analysisMode='audio-too-large';
            content='FICHIER AUDIO '+file.name+' : dépasse la limite de transcription de 5 Mo. Réduis le fichier ou utilise Studio multimédia avec un fichier compatible.';
          }else if(!window.confirm('Transcrire '+file.name+' avec Gemini Transcribe 1 ? Seul le modèle dédié Free Tier sera utilisé, sans repli payant. Le fichier est envoyé temporairement à Google puis supprimé par Elunea après le traitement. Selon les conditions du Free Tier Google, les données peuvent être utilisées par Google pour améliorer ses produits.')){
            content='FICHIER AUDIO '+file.name+' : transcription non lancée. Aucun envoi à Gemini n’a été effectué.';
            analysisMode='audio-not-transcribed';
          }else{
            if($('chatStatus'))$('chatStatus').textContent='Transcription audio en cours · '+file.name+'…';
            const result=await window.gateway({action:'gemini_stt',audioBase64:base64(await dataUrl(file)),mimeType:mime,fileName:file.name});
            const rawTranscript=String(result.text||'').trim();
            if(!rawTranscript)throw new Error('Gemini Transcribe 1 n’a retourné aucune transcription.');
            transcribed=true;
            previewText=rawTranscript.length>TEXT_LIMIT?rawTranscript.slice(0,TEXT_LIMIT)+'\n[Transcription limitée à 24 000 caractères dans le chat.]':rawTranscript;
            content='TRANSCRIPTION AUDIO '+file.name+' · '+(result.model||'Gemini Transcribe 1')+'\n'+previewText;
            analysisMode='audio-transcribed';
          }
        }else if(mime.startsWith('video/')){
          const visual=await extractVideoFrames(file,url),sent=[];
          for(const frame of visual.frames){
            const bytes=Math.ceil(frame.data.length*.75);
            if(queuedBytes()+bytes>MAX_NATIVE_BYTES)break;
            window.__eluneaV22PendingMedia.push({type:'image_url',image_url:{url:frame.data}});
            sent.push(frame.timestamp+' s');
          }
          if(!sent.length)throw new Error('Aucune image vidéo ne tient dans la limite multimodale de 3 Mo.');
          previewText='Vidéo '+visual.duration.toFixed(1)+' s · '+visual.width+'×'+visual.height+' px. Images extraites : '+sent.join(', ')+'. La piste audio n’est pas comprise dans cette analyse visuelle.';
          content='VIDÉO '+file.name+'\n'+previewText;
          analysisMode='video-frames';
        }else if(['zip','epub'].includes(ext)){
          try{
            previewText=await extractZip(file);
            if(previewText.length>=TEXT_LIMIT||previewText.includes('[Archive ZIP tronquée')){
              previewText=await analyzeDocumentInSegments(file);
              analysisMode='multi-segments';
            }
            content=(ext==='epub'?'LIVRE NUMÉRIQUE ':'ARCHIVE ')+file.name+(analysisMode?' · analyse multi-segments':'')+'\n'+previewText;
          }catch(error){
            if(segmentable){
              previewText=await analyzeDocumentInSegments(file);
              content=(ext==='epub'?'LIVRE NUMÉRIQUE ':'ARCHIVE ')+file.name+' · analyse multi-segments\n'+previewText;
              analysisMode='multi-segments';
            }else throw error;
          }
        }else if(['glb','gltf','obj','stl','ply','fbx','3mf','step','stp','iges','igs'].includes(ext)){
          previewText=await parseModelFile(file,ext);
          content=previewText;
          analysisMode='model-geometry';
        }else{
          analysisMode='not-decoded';
          content+=' Le fichier original est conservé et téléchargeable, mais ce format binaire n’a pas été décodé ni transmis au moteur IA. Ne déduis aucun contenu à partir du seul nom du fichier ; demande une exportation dans un format lisible si une analyse du contenu est nécessaire.';
        }
      }catch(error){
        if(error?.name==='AbortError'){
          URL.revokeObjectURL(url);
          used-=file.size;
          rejected.push(file.name+' : analyse interrompue, fichier non joint au message');
          continue;
        }
        analysisMode=analysisMode||'read-error';
        content+=' Analyse du fichier impossible : '+String(error?.message||'erreur de lecture');
        previewText=previewText||'';
      }
      const record={name:file.name,kind,mime,url,previewText,analysisMode,transcribed};
      processed.push(record);
      if(Array.isArray(attachments))attachments.push({name:file.name,content,size:file.size,previewText,analysisMode});
      try{
        if(typeof saveCreation==='function'&&user&&file.size<=MAX_CLOUD_ARCHIVE_BYTES){
          await saveCreation({title:file.name,kind:libraryKind(kind),blob:file,fileName:file.name,mimeType:mime,previewText});
        }else if(typeof saveCreation==='function'&&!user&&file.size<=2500000){
          await saveCreation({title:file.name,kind:libraryKind(kind),blob:file,fileName:file.name,mimeType:mime,previewText});
        }else if(file.size>MAX_CLOUD_ARCHIVE_BYTES||(!user&&file.size>2500000)){
          archiveSkipped.push(file.name);
        }
      }catch(error){console.warn('V22 library save:',error);}
    }
    if(processed.length){
      showAttached([...(window.__eluneaV22CurrentFiles||[]),...processed]);
      window.__eluneaV22CurrentFiles=[...(window.__eluneaV22CurrentFiles||[]),...processed];
    }
    const audioSkipped=processed.filter(item=>item.kind==='audio'&&!item.transcribed);
    if(audioSkipped.length)toastV22('Les fichiers audio doivent passer par Studio multimédia → Transcription audio.');
    const videoNotAnalyzed=processed.filter(item=>item.kind==='video'&&item.analysisMode!=='video-frames');
    const pdfNotAnalyzed=processed.filter(item=>item.kind==='pdf'&&!item.previewText&&item.analysisMode!=='scanned-pdf-visual');
    if(videoNotAnalyzed.length)toastV22('Certaines vidéos restent jointes mais aucune image exploitable n’a pu être extraite. Vérifie le codec ou convertis la vidéo en MP4/WebM compatible.');
    if(pdfNotAnalyzed.length)toastV22('Certains PDF sont joints, mais leur texte ou leurs pages n’ont pas pu être lus. Essaie une version OCR ou exporte les pages en images.');
    if(rejected.length)toastV22('Fichiers refusés : '+rejected.join(' ; '));
    if(archiveSkipped.length)toastV22('Fichier(s) analysé(s), mais non archivé(s) dans la bibliothèque : '+archiveSkipped.join(', ')+'. La limite de stockage actuelle est de 25 Mo par fichier connecté et 2,5 Mo en local.');
    const decodedModes=['multi-segments','text-extracted','office-extracted','pdf-text','image-vision','audio-transcribed','video-frames','scanned-pdf-visual','model-geometry'];
    const decodedCount=processed.filter(item=>decodedModes.includes(item.analysisMode)).length;
    const retainedCount=processed.length-decodedCount;
    if($('chatStatus'))$('chatStatus').textContent=processed.length+' fichier(s) prêt(s) · '+decodedCount+' lu(s) ou préparé(s) pour analyse'+(retainedCount?' · '+retainedCount+' conservé(s) sans analyse':'')+'.';
    if(user&&typeof loadLibrary==='function')loadLibrary();
  }
  function openAsset(name,mime,url,previewText='') {
    const root=$('eluneaAssetViewer'),body=$('eluneaAssetBody'),title=$('eluneaAssetTitle'),download=$('eluneaAssetDownload');
    if(!root||!body)return;
    title.textContent=name;download.href=url||'#';download.download=name;body.replaceChildren();
    const ext=extOf(name);
    if(mime.startsWith('image/')){const node=document.createElement('img');node.src=url;node.alt=name;body.append(node);}
    else if(mime.startsWith('video/')){const node=document.createElement('video');node.src=url;node.controls=true;node.playsInline=true;body.append(node);}
    else if(mime.startsWith('audio/')){const node=document.createElement('audio');node.src=url;node.controls=true;body.append(node);}
    else if(mime==='application/pdf'||ext==='pdf'){const node=document.createElement('iframe');node.src=url;node.title=name;body.append(node);}
    else if(['glb','gltf','obj','stl','ply','fbx','3mf'].includes(ext)){
      const host=document.createElement('div');host.className='v22-modal-3d';body.append(host);
      if(window.EluneaV22Viewer?.loadUrl)window.EluneaV22Viewer.loadUrl(url,name,host).catch(error=>{host.textContent='Aperçu 3D impossible : '+error.message;});
      else host.textContent='Le visualiseur 3D est en cours de chargement.';
    }else if(previewText){
      const pre=document.createElement('pre');pre.textContent=previewText;body.append(pre);
    }else{
      const info=document.createElement('p');info.textContent='Aperçu intégré indisponible pour ce type de fichier. Utilise le bouton Télécharger pour l’ouvrir dans une application compatible.';body.append(info);
    }
    root.hidden=false;document.body.classList.add('v22-viewer-open');
    $('eluneaAssetClose')?.focus();
  }
  function closeAsset(){const root=$('eluneaAssetViewer');if(root)root.hidden=true;document.body.classList.remove('v22-viewer-open');$('eluneaAssetBody')?.replaceChildren();}
  function tripoPrice(model,texture){return model==='v3.5-20261108'?(texture?0.40:0.30):(texture?0.20:0.10);}
  function updateTripoUi(){
    const status=$('tripo3dStatus'),badge=$('tripo3dBadge'),button=$('tripo3dGenerate');
    if(button)button.disabled=!tripoReady||tripoBusy;
    if(status)status.textContent=tripoReady?'Connecteur 3D prêt · une confirmation est requise avant chaque génération.':'Connecteur non configuré · renseigne TRIPO_API_KEY et TRIPO_ALLOWED_USER_ID dans Supabase.';
    if(badge){badge.textContent=tripoReady?'Prêt · paiement à la tâche':'À configurer';badge.className='state-tag '+(tripoReady?'active':'pending');}
  }
  function refreshTripoCost(){
    const model=$('tripo3dModel')?.value||'v3.1-20260211',texture=$('tripo3dTexture')?.value==='true';
    const price=tripoPrice(model,texture);
    if($('tripo3dCost'))$('tripo3dCost').textContent='$'+price.toFixed(2)+' USD';
    return price;
  }
  async function generateTripo(){
    if(tripoBusy||!tripoReady||!user)return;
    const prompt=$('tripo3dPrompt')?.value.trim()||'';
    if(prompt.length<8)return toastV22('Décris ton modèle en au moins huit caractères.');
    const model=$('tripo3dModel').value,texture=$('tripo3dTexture').value==='true',price=refreshTripoCost();
    const modelName=model==='v3.5-20261108'?'H3.5 (Preview)':'H3.1';
    const message='Confirmer la génération 3D avec Tripo ?\n\nModèle : '+modelName+'\nTextures : '+(texture?'oui':'non')+'\nCoût estimé : $'+price.toFixed(2)+' USD\n\nCette somme sera débitée du solde API Tripo, pas du quota IA gratuit d’Elunea.';
    if(!window.confirm(message))return;
    tripoBusy=true;updateTripoUi();
    $('tripo3dResult').hidden=true;$('tripo3dProgress').textContent='Envoi de la demande…';
    try{
      const created=await gateway({action:'tripo_create',prompt,model,texture,confirmCost:true,confirmedCostUsd:price});
      $('tripo3dProgress').textContent='Tâche Tripo créée · suivi en cours…';
      let result=null;
      for(let attempt=0;attempt<90;attempt++){
        await new Promise(resolve=>setTimeout(resolve,3000));
        result=await gateway({action:'tripo_task',taskId:created.taskId});
        $('tripo3dProgress').textContent='Tripo · '+result.status+' · '+Math.min(100,Math.max(0,result.progress||0))+' %';
        if(result.status==='success')break;
        if(['failed','cancelled','canceled'].includes(result.status))throw new Error(result.error||'La génération 3D a échoué.');
      }
      if(!result?.modelUrl)throw new Error('Le rendu Tripo n’est pas arrivé dans le délai de suivi. Consulte la tâche Tripo et réessaie sans recréer de génération.');
      $('tripo3dDownload').href=result.modelUrl;
      $('tripo3dResultMeta').textContent=modelName+' · '+(texture?'avec texture':'sans texture')+' · tâche '+created.taskId;
      $('tripo3dModelViewer').src=result.modelUrl;
      if(result.renderedImageUrl){$('tripo3dRender').src=result.renderedImageUrl;$('tripo3dRender').hidden=false;}
      $('tripo3dResult').hidden=false;$('tripo3dProgress').textContent='Modèle généré. Télécharge le GLB pour le conserver : le lien du fournisseur est temporaire.';
      try{
        const response=await fetch(result.modelUrl);if(response.ok){const blob=await response.blob();await saveCreation({title:'Modele-3D-Elunea-'+Date.now()+'.glb',kind:'model',blob,fileName:'modele-elunea.glb',mimeType:'model/gltf-binary'});if(typeof loadLibrary==='function')loadLibrary();}
      }catch(error){console.warn('Tripo archive:',error);}
      addTask?.('Modèle 3D généré',modelName+' · $'+price.toFixed(2)+' USD','Réussie');
    }catch(error){$('tripo3dProgress').textContent='Génération non terminée : '+(error?.message||'erreur inconnue');toastV22('Tripo : '+(error?.message||'erreur inconnue'));}
    finally{tripoBusy=false;updateTripoUi();}
  }

  const CODE_EXTENSIONS={html:'html',htm:'html',css:'css',scss:'scss',js:'js',javascript:'js',ts:'ts',typescript:'ts',jsx:'jsx',tsx:'tsx',py:'py',python:'py',json:'json',csv:'csv',sql:'sql',xml:'xml',svg:'svg',scad:'scad',yaml:'yaml',yml:'yaml',toml:'toml',bash:'sh',sh:'sh',md:'md',markdown:'md',text:'txt',txt:'txt'};
  async function saveAssistantOutput(message,extension='md',name='reponse-elunea'){
    const ext=CODE_EXTENSIONS[String(extension||'').toLowerCase()]||'md';
    const filename=(typeof safeFilename==='function'?safeFilename(name):'reponse-elunea')+'.'+ext;
    const mime=({html:'text/html',css:'text/css',js:'text/javascript',ts:'text/plain',py:'text/x-python',json:'application/json',csv:'text/csv',sql:'text/plain',xml:'application/xml',svg:'image/svg+xml',md:'text/markdown',yaml:'text/yaml',toml:'text/plain',sh:'text/plain',txt:'text/plain',scad:'text/plain'})[ext]||'text/plain';
    const blob=new Blob([message],{type:mime+';charset=utf-8'});
    await saveCreation({title:filename,kind:ext==='svg'?'image':'file',blob,fileName:filename,mimeType:mime,previewText:String(message).slice(0,TEXT_LIMIT)});
    if(typeof loadLibrary==='function')await loadLibrary();
    toastV22(filename+' enregistré dans la Bibliothèque.');
  }
  function installAssistantExport(){
    if(typeof window.renderMessages!=='function'||window.renderMessages.__v22)return false;
    const base=window.renderMessages;
    const wrapped=function(){
      base();
      const chat=typeof currentChat==='function'?currentChat():null;
      const root=$('chatMessages');
      if(!root||!chat)return;
      const assistant=chat.messages.map((message,index)=>({message,index})).filter(entry=>entry.message.role==='assistant');
      const nodes=root.querySelectorAll('.message:not(.user)');
      nodes.forEach((node,position)=>{
        const entry=assistant[position];if(!entry||node.querySelector('.v22-output-actions'))return;
        const actions=document.createElement('div');actions.className='v22-output-actions';
        const save=document.createElement('button');save.type='button';save.className='btn secondary';save.textContent='Enregistrer la réponse (.md)';
        save.addEventListener('click',()=>saveAssistantOutput(entry.message.content||'','md','elunea-reponse-'+(position+1)).catch(error=>toastV22('Enregistrement impossible : '+error.message)));
        actions.append(save);
        const blocks=[...String(entry.message.content||'').matchAll(/[\u0060]{3}([a-zA-Z0-9_+#.-]*)[^\S\r\n]*\r?\n([\s\S]*?)[\u0060]{3}/g)];
        blocks.slice(0,8).forEach((match,index)=>{
          const ext=CODE_EXTENSIONS[String(match[1]||'txt').toLowerCase()]||'txt';
          const button=document.createElement('button');button.type='button';button.className='btn secondary';button.textContent='Sauver '+ext.toUpperCase();
          button.addEventListener('click',()=>saveAssistantOutput(match[2],ext,'elunea-fichier-'+(index+1)).catch(error=>toastV22('Enregistrement impossible : '+error.message)));
          actions.append(button);
        });
        node.append(actions);
      });
    };
    wrapped.__v22=true;window.renderMessages=wrapped;return true;
  }
  function attachGateway(){
    if(typeof window.gateway!=='function'||window.gateway.__v22)return false;
    const base=window.gateway;
    const wrapped=async payload=>{
      const action=payload?.action;
      let next=payload;
      if(['chat','analysis','team','pingpong'].includes(action)&&window.__eluneaV22PendingMedia.length){
        const messages=(payload.messages||[]).map(message=>({...message}));
        let index=-1;for(let i=messages.length-1;i>=0;i--)if(messages[i].role==='user'){index=i;break;}
        if(index>=0){
          const current=messages[index].content;
          const parts=typeof current==='string'?[{type:'text',text:current}]:Array.isArray(current)?[...current]:[{type:'text',text:''}];
          messages[index]={...messages[index],content:[...parts,...window.__eluneaV22PendingMedia]};
          next={...payload,messages};
        }
        window.__eluneaV22PendingMedia=[];
      }
      const result=await base(next);
      if(action==='providers'){
        geminiMediaReady=result.geminiMultimodal===true;
        geminiSttReady=result.geminiFreeMedia?.transcription===true;
        tripoReady=result.tripo3d?.ready===true;
        updateTripoUi();
        const note=$('studioStatus');
        if(note&&geminiMediaReady)note.textContent='Analyse multimodale Gemini activée : PDF, images, audio et vidéo compatibles.';
      }
      return result;
    };
    wrapped.__v22=true;window.gateway=wrapped;return true;
  }
  function init() {
    installAssistantExport();
    attachGateway();
    const chatInput=$('chatFileInput');
    if(chatInput)chatInput.onchange=async event=>{
      await processChatFiles([...event.target.files]);event.target.value='';
      const box=$('chatInput');if(box)box.focus();
    };
    $('chatStopFileAnalysis')?.addEventListener('click',()=>{
      if(typeof window.eluneaV45Orchestrator?.stopFileAnalysis==='function'){
        window.eluneaV45Orchestrator.stopFileAnalysis();
        toastV22('Arrêt demandé. Le segment en cours se terminera avant l’interruption.');
      }
    });
    $('eluneaAssetClose')?.addEventListener('click',closeAsset);
    $('eluneaAssetViewer')?.addEventListener('click',event=>{if(event.target.id==='eluneaAssetViewer')closeAsset();});
    window.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('eluneaAssetViewer')?.hidden)closeAsset();});
    $('libraryGrid')?.addEventListener('click',event=>{
      const button=event.target.closest('[data-elunea-preview]');if(!button)return;
      const card=button.closest('.library-card');if(!card)return;
      openAsset(card.dataset.fileName||'Fichier',card.dataset.mime||'',card.dataset.previewUrl||'',card.dataset.previewText||'');
    });
    const mediaUpload=$('mediaUpload');
    if(mediaUpload)mediaUpload.onchange=async event=>{
      $('mediaPreview')?.replaceChildren();
      for(const file of [...event.target.files]){
        const mime=safeMime(file),ext=extOf(file.name),kind=kindFor(file,ext,mime),url=makeUrl(file);
        let previewText='';
        try{
          if(isTextLike(ext))previewText=(await file.text()).slice(0,TEXT_LIMIT);
          else if(['docx','xlsx','pptx','odt','ods','odp'].includes(ext))previewText=await extractOffice(file,ext);
          else if(ext==='pdf')previewText=await extractPdf(file);
        }catch(error){previewText='Aperçu du texte indisponible : '+error.message;}
        if(user&&typeof saveCreation==='function')await saveCreation({title:file.name,kind:libraryKind(kind),blob:file,fileName:file.name,mimeType:mime,previewText});
        const card=document.createElement('div');card.className='media-file v22-media-file';
        const label=document.createElement('span');label.textContent=file.name+' · '+kind;
        const view=document.createElement('button');view.type='button';view.className='btn secondary';view.textContent='Visualiser';view.addEventListener('click',()=>openAsset(file.name,mime,url,previewText));
        card.append(label,view);$('mediaPreview')?.append(card);
      }
      if(typeof loadLibrary==='function')loadLibrary();
      event.target.value='';
    };
    const modelUpload=$('modelUpload');
    if(modelUpload)modelUpload.onchange=event=>{
      const file=event.target.files[0];if(file){showStudioTab('three');if(['glb','gltf'].includes(extOf(file.name))&&$('modelViewer')){$('modelViewer').hidden=false;$('eluneaUniversal3DViewer').hidden=true;const url=makeUrl(file);$('modelViewer').src=url;$('modelStatus').textContent='Modèle chargé : '+file.name+'.';}else if(window.EluneaV22Viewer?.loadFile){$('modelViewer').hidden=true;$('eluneaUniversal3DViewer').hidden=false;window.EluneaV22Viewer.loadFile(file,$('eluneaUniversal3DViewer')).then(()=>{$('modelStatus').textContent='Modèle chargé : '+file.name+'. Rotation, zoom et déplacement activés.';}).catch(error=>{$('modelStatus').textContent='Aperçu impossible : '+error.message;});}}
      event.target.value='';
    };
    $('tripo3dGenerate')?.addEventListener('click',generateTripo);
    $('tripo3dModel')?.addEventListener('change',refreshTripoCost);
    $('tripo3dTexture')?.addEventListener('change',refreshTripoCost);
    $('tripo3dReset')?.addEventListener('click',()=>{$('tripo3dPrompt').value='';$('tripo3dProgress').textContent='';$('tripo3dResult').hidden=true;});
    refreshTripoCost();updateTripoUi();
    const settingsNote=$('studioStatus');
    if(settingsNote)settingsNote.textContent='Chat : textes, PDF, bureautique et archives ZIP analysés par segments jusqu’à 30 Mo par fichier ; images et médias natifs selon les capacités du fournisseur. Cinq fichiers et 50 Mo maximum par lot ; les fichiers binaires non interprétables restent téléchargeables.';
    if(window.gateway?.__v22!==true){
      let attempts=0;const timer=setInterval(()=>{attempts++;if(attachGateway()||attempts>30)clearInterval(timer);},100);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.addEventListener('pagehide',()=>{for(const url of objectUrls)URL.revokeObjectURL(url);objectUrls.clear();});
  window.EluneaV22={openAsset,closeAsset,processChatFiles};
})();